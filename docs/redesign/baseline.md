# Baseline: how library.tetsustudio.com looks today

Site: `apps/site` at commit `f2bdd55` (Next.js 16.4.6, React 19, Tailwind v4, UI SDK 0.1.0-beta.5).
Paths are relative to `apps/site/` unless they start with `packages/`. Screenshots are in
[`before/`](before/) and end in `-390` (390x844) or `-1440` (1440x900).

**In short**

- The whole site is one long page plus one demo page. There is no navigation, search or index.
- On a phone the Components section is 628 px wide, so the page scrolls sideways and demos are cut off.
- The page wears the same default style as the apps built on this library, so nothing says "this is the library".
- The style picker, the most distinctive feature, is a plain dropdown that scrolls out of view before the first component.

## How it was run

- No sign-in, database or saved data. No env file is needed, and there is nothing to seed.
- `npm run build -w @tetsustudio/tokens`, then `npm run build -w site`, then `next start -H 127.0.0.1 -p 3600` from `apps/site`.
  The tokens build is required: `dist/` is not committed.
- Captured with the repo's own `playwright-core` and headless Chromium, reduced motion on. The repo has no Playwright config or browser tests.
- The build and the pages load Google Fonts, as the live site does. No other remote service was used.
- Site tests: 12 of 12 pass. Typecheck passes.

## Screens

| Route | Purpose | Main action | Content | Screenshots |
| --- | --- | --- | --- | --- |
| `/` | Present the library, show every piece live, give install commands | Copy a command | 4 start commands, 4 packages, 24 live demos, app shell block | `home-01-top`, `home-02-full`, `home-03-start`, `home-04-packages`, `home-05-components`, `home-06-app-shell` |
| `/#<component>` | Deep link to one demo (24 ids) | Copy that command | The same page, scrolled | `home-07-deeplink-dialog-1440` |
| `/app-shell` | Try the seven app structures in a sample app, "Acme" | Pick a shell | 6 fake nav entries that change the title only | `app-shell-<shell>` for all 7; plus `-docked-reports`, `-docked-closed`, `-dock-more`, `-topnav-menu-open`, `-topnav-group-open` |
| any other | Not found | None | Next.js default page | `not-found` |

Not screens, but public URLs that must keep working: `/r/*.json` (the registry, open to any origin) and
`/themes/<id>.css`.

**States captured:** copied (`state-copied`); dialog, drawer, popover, menu, select, toast and error toast
(`overlay-*`); 7 of the 23 styles (`style-*`).

**Empty states:** the site has no user data, so no screen can be empty. The only one is the command demo
with no match (`overlay-command-empty`).

**Not captured:** the other 16 styles; "More" in the desktop dock; calendar on another month; hover and focus; real phones.

## Page order of `/`

Total height is 4,865 px on desktop (5.4 screens) and 8,658 px on a phone (10.3 screens).

| Block | Starts at, desktop | Starts at, phone | Code |
| --- | --- | --- | --- |
| Header: name, style picker, light/dark | 32 | 32 | `src/app/page.tsx:28-33` |
| Headline and intro | 132 | 132 | `src/app/page.tsx:35-48` |
| Start: 3 steps | 424 | 560 | `src/app/page.tsx:50-67` |
| Packages: 4 boxes | 792 | 948 | `src/app/page.tsx:69-85` |
| Components: 24 boxes | 1,240 | 1,824 | `src/app/page.tsx:87-90`, `src/components/showcase.tsx:80-363` |
| App shell: text, command, link to the demo | 4,530 | 8,232 | `src/app/page.tsx:92-103` |
| Footer: license, GitHub, registry index | end | end | `src/app/page.tsx:105-108` |

Component order: button, input, input-group, textarea, label, switch, checkbox, toggle-group, radio-group,
tabs, progress, meter, number-field, drawer, select, popover, dialog, dropdown-menu, command, calendar,
table, pagination, skeleton, toast. It is neither alphabetical nor grouped.

## Navigation today

- **Home:** the site name links to `/`. There is no menu, table of contents, search or "back to top".
- **To the demo:** one text link near the bottom of the page. It is the 100th Tab stop.
- **Back from the demo:** one text link in the demo's body, "Back to the library".
- **Deep links:** the 24 ids work, but nothing on the page shows or links to them.
- **Outside links:** style.tetsustudio.com, npm (4), GitHub, `/r/registry.json` and one `/r/<name>.json` per demo.

## Visual problems

### High

1. **Phone layout breaks in Components.** The boxes grow to 608 px and the page to 628 px, at 390 and at 360 wide.
   Copy buttons, the `/r/` links and two of the five button variants fall outside the screen. The dialog's buttons
   and close control, the drawer's button and the toasts are also off-centre or out of reach.
   Cause: the grid has no column limit below `md`, so the unbroken command sets its width
   (`src/components/showcase.tsx:80`, `src/components/copy-command.tsx:9-10`).
   See `home-05-components-390`, `overlay-dialog-390`, `overlay-toast-390`.
2. **No way to find a piece.** 24 demos in one column pair, with no index or search (`src/app/page.tsx:25-111`).
3. **The style picker is far from what it changes.** The header scrolls away and the first component starts at
   1,240 px, so nobody can switch style while looking at a component (`src/app/page.tsx:28-33`).
4. **It looks like every other app.** Default `tetsu` style (near-black, orange, Inter), pill buttons and
   same-size outlined boxes (`src/app/layout.tsx:25`, `src/components/showcase.tsx:61`, `src/app/page.tsx:73`).

### Medium

5. **Every demo has equal weight.** Most boxes are 230 px high with a minimum demo area (`src/components/showcase.tsx:68`),
   so a calendar and a label get the same treatment and many boxes are mostly empty.
6. **Commands are cut off.** On desktop 23 of 33 end in "…", hiding the component name, which is the only part that differs
   (`src/components/copy-command.tsx:10`). The same long prefix repeats in every box (`src/components/showcase.tsx:69`).
7. **Copy buttons are 16x16 px** and all 33 share the name "Copy command" (`src/components/copy-command.tsx:11-14`).
   A failed copy shows nothing (`:16`).
8. **The picker does not show styles.** A native dropdown lists 23 lowercase ids with no name, group or preview, though
   the tokens package has labels, descriptions and samples (`src/components/theme-picker.tsx:64-75`, `packages/tokens/src/styles.ts`).
9. **Weak separation.** In the default style, box outlines have 1.38:1 contrast with the page and raised areas 1.05:1.
   The skeleton demo is almost invisible. These values come from the tokens, which cannot change; the site relies on them alone.
10. **The shell demo is empty.** Three lines of text on a blank page do not show how each structure handles real content
    (`src/app/app-shell/page.tsx:89-98`). At 390 px the pickers squeeze the brand to "Ac…" in `floating` (`:68-86`).

### Low

11. The 404 page is Next.js's own white page, with no link back. There is no `src/app/not-found.tsx`.
12. Headings: the calendar's month is an `h2` inside the `h3` of its box (`registry/ui/calendar.tsx`, library code). Home has no
    `main` landmark (`src/app/page.tsx:27`).
13. Footer links look like plain text (`src/app/page.tsx:105-108`).
14. The demo's title is the raw path in lowercase, "home" (`src/app/app-shell/page.tsx:90`).

## Faults that are not visual

Reported, not changed. Fixing any of them is the owner's decision.

- **The shell demo promises something it does not do.** It says styles that declare a shell also set it
  (`src/app/app-shell/page.tsx:91-94`). Picking `zen` leaves the shell unchanged (`src/components/theme-picker.tsx:9-22`).
- **The style count disagrees.** Intro: 23 (`src/app/page.tsx:46`). Tokens entry and page metadata: 14
  (`src/app/page.tsx:9`, `src/app/layout.tsx:18`). The package has 17 app styles, and 23 with the gallery themes.
- **`vidrio` never loads its fonts.** The picker assumes gallery themes import their own (`src/components/theme-picker.tsx:24-26`),
  but `packages/tokens/themes/vidrio.css` has no import. The page falls back to a system font (`style-vidrio-light-1440`).
- **Nine styles ask for a missing file** on every load: isla, lamina, riel, dock, consola, revista, mosaico, zen and escritorio
  request `/themes/<id>.css` and get a 404 (`src/lib/styles.ts:21`). They still look right.
- **Pieces missing from the site:** the registry items `combobox`, `date-picker`, `labeled-switch`, `skeleton-text`,
  `tooltip` and `field-trigger`, and the packages `feedback-widget` and `wiki`.

## Stock parts and this site's own parts

| Part | Origin | Can change? |
| --- | --- | --- |
| Buttons, fields, overlays, calendar, toast: shape and states | Library, `registry/ui/*`, on UI SDK | No. Show as they are |
| The seven shells and their navigation | Library, `registry/blocks/app-shell/*` | No. Show as they are |
| Colors, radius and fonts of the 23 styles | `packages/tokens` | No |
| Command, npm and registry URLs | Public contract | No |
| 404 page | Next.js default | Yes |
| Page layout, header, order and grouping | This site, `src/app/page.tsx` | Yes |
| Demo boxes and demo content | This site, `src/components/showcase.tsx` | Yes, keeping every demo |
| Style picker and copy row | This site, `src/components/{theme-picker,copy-command}.tsx` | Yes, keeping what they do |
| Sample app "Acme" around the shell | This site, `src/app/app-shell/page.tsx` | Yes, keeping the seven shells |

This repo is not a boilerplate fork: it is where the boilerplate's look comes from. The site has no design of its own beyond
an ordinary centred page.

**Controls the library adds by itself**, which the new design must not lose:

- Dialog: close button. Drawer: drag handle.
- Calendar: previous and next month. Number field: one less, one more. Pagination: previous, next.
- Command: filtering, "No results.", and a toast on choosing an entry.
- Shell: menu button (phone), sidebar toggle (desktop), close button, "More", tooltips, backdrop, Escape to close.

## Limits the design must respect

- **A style applies to the whole document.** Theme rules target `html[data-style]`, and `dark` is a class on `<html>`.
  Two styles side by side, or site chrome in one style and demos in another, need an iframe per style or
  site-only CSS for the chrome. The token contract cannot change for this.
- **The shell does too.** `AppShell` follows `<html data-shell>` unless it gets a `shell` prop, and fills the full window height
  (`registry/blocks/app-shell/use-shell.ts:8-29`, `app-shell.tsx:312-349`). A small preview needs an iframe.
- **There is no logo mark.** The brand is the text "Tetsu library" in the heading font (`src/app/page.tsx:29-31`), and
  `/favicon.ico` is a 404. The goal to keep the logo mark can only apply to the name.
- **Keep** the storage keys `library-style` and `library-mode` and the script that applies them before paint (`src/lib/styles.ts:7-24`).

## Files that define the look

- **Shell and layout:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/app-shell/page.tsx`
- **Shared pieces:** `src/components/showcase.tsx`, `src/components/copy-command.tsx`, `src/components/theme-picker.tsx`
- **Fonts:** `src/app/layout.tsx:7-13` loads seven families on every page; picked styles add theirs at
  `src/components/theme-picker.tsx:25-39`
- **CSS:** `src/app/globals.css` (imports, body, toast position)
- **Tokens, read only:** `packages/tokens/src/css/{base,styles,tailwind}.css`, `packages/tokens/themes/*.css`, `packages/tokens/src/styles.ts`
- **Library, read only:** `registry/ui/*`, `registry/lib/*`, `registry/blocks/app-shell/*`

## Tests that depend on layout, roles or labels

- **None cover the site's pages.** `test/registry.test.mjs` is the only site test. It reads the registry files and the built
  `public/r/*.json`, so it fails only if `registry/` or its build changes. The redesign should not touch it.
- No component or browser tests exist, so nothing would catch a lost demo, command or id.
- CI (`.github/workflows/ci.yml`) runs build, typecheck and tests on every pull request.

Names and ids in use today, worth pinning with tests before the redesign:

- `Copy command` / `Copied`; `Style` (`#style-picker`); `Switch to light mode` / `Switch to dark mode`; `Shell` (`#shell-picker`)
- The 24 section ids and their `/r/<name>.json` links
- Headings `Start`, `Packages`, `Components`, `App shell`; links `Open the live demo` and `Back to the library`
