# @tetsustudio/feedback-widget

`<tetsu-feedback>`: a framework-free Web Component (Shadow DOM) that lets users of an app send a bug report or a comment to the feedback service, with an optional masked image and dictation.

It has two modes:

- **Form** (`mode="form"`): an inline form for a page of the app, such as a "Feedback and bugs" page. The user can attach an image from the device (a screenshot taken on the phone, for example). This is the stable mode.
- **Floating button** (default, beta): a button in the corner opens a dialog that captures the current page.

## Install

```sh
npm install @tetsustudio/feedback-widget
```

## Use

Import the package once in client code. Importing registers the element; `defineTetsuFeedback()` does the same explicitly. The import is safe in a server render (no `window` or `customElements` needed); in Next, import it from a client component.

```ts
import '@tetsustudio/feedback-widget';
```

```html
<tetsu-feedback service="https://feedback.example.com" ticket-url="/api/feedback-ticket"
  app-version="1.4.2" locale="es-AR" console-errors></tetsu-feedback>
```

| Attribute | Meaning |
|---|---|
| `service` | Base URL of the feedback service. |
| `ticket-url` | The app's own endpoint that returns a ticket (see below). Without a ticket, the button does not appear. |
| `app-version` | Sent as `context.app_version`. |
| `locale` | UI language (`es-*` shows Spanish, anything else English) and dictation language. Defaults to the browser language. |
| `console-errors` | When present, the last 20 console errors (500 characters each) go with the report. |
| `url-params` | Comma list of query params allowed in `context.url`, for example `url-params="step"`. By default the URL has no query and never a hash. |
| `screen` | Screen name. Defaults to `document.title`. |
| `mode` | `form` renders the inline form; anything else, or no value, the floating button. Read when the element connects. |
| `source-url` | Form mode: the page the user came from (absolute, or a path of this app), sent as `context.url` instead of the form page. The same `url-params` rule applies. |

Two properties and one method complete the attributes:

| API | Meaning |
|---|---|
| `ticketProvider` | Property: an async function returning `{ ticket, expires_at }` or `null`, used instead of `ticket-url`. Use it when the ticket endpoint needs the app's own auth or transport (a bearer token, a relay). A throw or an empty ticket counts as no ticket. Setting it on a connected element starts over with the new provider. |
| `open()` | Opens the dialog, or focuses the form. Returns `false` while there is no ticket. Use it to open feedback from a menu. |

```ts
const el = document.querySelector('tetsu-feedback')!;
el.ticketProvider = () => api.feedbackTicket(); // the app's own authenticated call
menuItem.onclick = () => el.open();
```

A feedback page in form mode, opened from a menu with `?from=<path>`:

```html
<tetsu-feedback mode="form" service="https://feedback.example.com" ticket-url="/api/feedback-ticket"
  source-url="/orders/42" locale="es-AR"></tetsu-feedback>
```

### What the user sees

- The kind (something is wrong / comment) is a pill control over real radio buttons with its own accessible name, and the label and placeholder of the text box follow it. An empty send shows the error under the box (`aria-invalid`, focus moves there) and clears when the person types. A sent report shows a success state; a failure is an alert, says so when the image upload failed, and keeps the text.
- Form mode shows the fields in the page flow: kind (something is wrong / comment), text, dictation and an image to attach. The image is decoded in the browser, shown with the same preview to cover parts of it, and re-encoded before upload, which drops its metadata (EXIF location, camera). After sending, the form empties and stays.
- A floating button opens a dialog: kind (something is wrong / comment), text, dictation, screenshot.
- On screens up to 600px wide the dialog opens as a full-width bottom sheet. It stays above the on-screen keyboard, keeps Cancel and Send pinned at its bottom, respects the safe areas (notch, home indicator) and uses 44px touch targets. The page needs the usual `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- The screenshot is drawn from the page (no screen-sharing prompt). It is on by default for bugs and off for comments, always previewed. The user can drag rectangles to cover parts of it, or remove it.
- Every `input[type=password]` and every element with `data-feedback-mask` is always covered with an opaque rectangle. The widget never appears in its own screenshot.
- Dictation records up to 3 minutes and puts the text in the box for the user to correct; it never sends the report. If the service answers `501 not_configured`, the widget falls back to the browser's speech recognition where it exists, otherwise hides the microphone.
- The element fires `tetsu-feedback:sent` after a report is created.

### Styling

All styles live in the shadow root. Theme with CSS custom properties on the element or an ancestor:

```css
tetsu-feedback {
  --tetsu-feedback-accent: #e11d48;
  --tetsu-feedback-accent-fg: #ffffff; /* text and icons on the accent: set it when the accent is light */
  --tetsu-feedback-bg: #ffffff;
  --tetsu-feedback-fg: #111827;
  --tetsu-feedback-muted: #6b7280;
  --tetsu-feedback-radius: 12px;
  --tetsu-feedback-control-radius: 999px; /* buttons and the kind pills */
  --tetsu-feedback-error: #b91c1c;
  --tetsu-feedback-success: #15803d;
  --tetsu-feedback-font: system-ui, sans-serif;
  --tetsu-feedback-z: 2147483000;
  --tetsu-feedback-bottom: 16px; /* distance of the button from the bottom edge; the dialog opens above it */
}
```

Raise `--tetsu-feedback-bottom` to keep the button off something fixed at the bottom of the page, such as a chat composer. On screens up to 600px wide the dialog is a bottom sheet and ignores it.

The parts `button`, `panel`, `kinds`, `textarea`, `attach`, `file-name`, `error`, `send` and `status` are exposed for `::part()`. Borders and the placeholder derive from `--tetsu-feedback-fg` and `--tetsu-feedback-muted`, so both light and dark themes work.

### Content Security Policy

If the app sends a CSP, allow the service in `connect-src`, for example `connect-src 'self' https://feedback.example.com`. The screenshot is rendered through an SVG `data:` image, so `img-src` must allow `data:` too.

## The ticket endpoint

The widget never holds the app's API key. It calls `POST <ticket-url>` (same origin, with cookies) and expects `{ "ticket": "tkt_...", "expires_at": "<ISO>" }`. The app checks its own session and mints a ticket with its API key:

```ts
// app/api/feedback-ticket/route.ts (Next example)
export async function POST() {
  const user = await currentUser(); // the app's own login
  if (!user) return new Response(null, { status: 401 });
  const res = await fetch(`${process.env.FEEDBACK_URL}/v1/tickets`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.FEEDBACK_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ scopes: ['reports:write', 'uploads:write', 'dictations:write'], subject: user.id }),
  });
  if (!res.ok) return new Response(null, { status: 502 });
  const { ticket, expires_at } = await res.json();
  return Response.json({ ticket, expires_at });
}
```

The ticket binds the subject, so the widget never sends one. It refreshes the ticket a minute before it expires, and once on a `401`.

## Development

```sh
npm test            # unit tests (happy-dom) and a real headless Chrome test (/usr/bin/google-chrome)
npm run typecheck
npm run build       # dist/ with declarations
```

The package moved here from tetsu-services at 0.2.0 (versions up to 0.2.0 are on GitHub Packages only). From 0.3.0 it is on npm.
