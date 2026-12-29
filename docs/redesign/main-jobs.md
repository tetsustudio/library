# Main jobs: Tetsu library site (`apps/site`)

The site has two pages (`/` and `/app-shell`), no sign-in, no saved data beyond the browser and no analytics.
Jobs and results come from the code and README. Frequency, device and situation are **assumptions** for the owner to confirm.
Paths are relative to `apps/site/src` unless they start with `apps/` or `packages/`.

## The three jobs

1. **Install a piece.** An app developer finds a component or package, tries it live and copies its command, so it is in their app. Often (several times per app being built); laptop, editor and terminal open beside the site.
2. **See everything in a style.** Whoever decides an app's look switches style and light/dark, and sees every live component change, so they can choose the `data-style` to use. Sometimes (new app or restyle); laptop, with a phone for a quick check.
3. **Set up a new app.** A developer starting an app copies the theme, style and first-component steps, and tries the seven shells in the demo, so the app starts on the shared tokens and a chosen structure. Rarely (once per app); laptop, in one sitting.

## Other features

- 24 live component demos, each with an id for deep links (`/#button`): `components/showcase.tsx:59-72`, `:81-362`
- Link from each demo to its raw registry file (`/r/<name>.json`): `components/showcase.tsx:64`
- Feedback after copying: the icon and its label change to "Copied" for 1.4 s: `components/copy-command.tsx:13-18`
- Four package entries with description, npm link and install command: `app/page.tsx:6-23`, `:72-83`
- Copyable import line for a gallery theme: `app/page.tsx:64`
- Style and mode remembered in the browser and applied before paint: `lib/styles.ts:7-24`, `components/theme-picker.tsx:51-57`
- Style fonts and gallery theme CSS loaded when picked: `components/theme-picker.tsx:9-39`
- Shell demo: sample app "Acme" with working navigation, a shell picker, the style picker and a link back: `app/app-shell/page.tsx:34-100`
- Toast messages from the toast and command demos: `app/layout.tsx:31`, `components/showcase.tsx:277`, `:356-359`
- Links to the style gallery, GitHub and the registry index: `app/page.tsx:43`, `:106-107`
- Public registry for the shadcn CLI and other apps (`/r/*`, open CORS, 5 min cache): `apps/site/next.config.ts:5-14`, `apps/site/scripts/registry.mjs:147`
- Theme CSS served at `/themes/<id>.css`: `apps/site/scripts/copy-themes.mjs:1-9`

## Gaps found (reported, not changed)

- Five registry components have no demo or command on the site: `combobox`, `date-picker`, `labeled-switch`, `skeleton-text`, `tooltip` (`apps/site/registry/ui/`).
- Two packages in the README are not listed: `feedback-widget` and `wiki` (`README.md:12-13`, `app/page.tsx:6`).
- The shell demo says a style that declares a shell also sets it, but the picker never writes `data-shell` (`app/app-shell/page.tsx:92-93`, `components/theme-picker.tsx:9-22`).
- There is no search, component index or section navigation today; finding a component means scrolling the page (`app/page.tsx:25-110`).
- The picker offers 23 styles (17 app styles plus 6 gallery-only themes), but the tokens entry and page metadata say 14 (`lib/styles.ts:5`, `app/page.tsx:9`, `app/layout.tsx:18`).
