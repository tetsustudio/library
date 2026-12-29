# Tetsu library

Components and tokens for Tetsu Studio apps, documented at
[library.tetsustudio.com](https://library.tetsustudio.com).

| Package | What |
| --- | --- |
| [`@tetsustudio/tokens`](packages/tokens) | CSS variable contract, visual styles, palettes, theme validator |
| [`@tetsustudio/data-grid`](packages/data-grid) | Table and spreadsheet views of one data set, with a store driven by transport/realtime/notify adapters |
| [`@tetsustudio/reader`](packages/reader) | PDF, EPUB and Markdown reader: OCR, translation, read aloud, EPUB highlights and notes, progress sync and annotations adapters |
| [`@tetsustudio/editor`](packages/editor) | Collaborative markdown editor (Milkdown + Yjs) with plain-text mode, spellcheck and uploadImage/storage/dictionaryBaseUrl/labels adapters; headless `/server` entry |
| [`@tetsustudio/feedback-widget`](packages/feedback-widget) | `<tetsu-feedback>`: bug reports and comments with a masked screenshot and dictation, sent to the Tetsu feedback service |
| [`@tetsustudio/wiki`](packages/wiki) | Reader for the Tetsu wiki service: `createWikiClient` and `WikiIndex`/`WikiArticle` React components that render published Markdown articles (GFM, no raw HTML, video support) |

Basic components (button, dialog, select, checkbox, toggle-group, radio-group, tabs, progress, meter, number-field, drawer…) and a few composed ones (`combobox`,
`date-picker`, `labeled-switch`, `skeleton-text`, which share the `field-trigger`
lib item installed at `lib/field-trigger.ts`) are a shadcn registry at
`https://library.tetsustudio.com/r`, built from `apps/site/registry/{ui,lib}`; heavy
components ship as npm packages. `apps/site` is library.tetsustudio.com: the
registry and every component live, with one strip for each of the 23 styles, a search
by name or other names, and a page for each component at `/#<name>`. How it is
designed is in [DESIGN.md](DESIGN.md).

```sh
npx shadcn@latest add https://library.tetsustudio.com/r/tetsu-theme.json
npx shadcn@latest add https://library.tetsustudio.com/r/button.json
npx shadcn@latest add https://library.tetsustudio.com/r/app-shell.json
```

### `app-shell` block

A `registry:block` (installs under `components/app-shell/`, plus the `button` and
`dropdown-menu` items and `@tetsustudio/tokens`) with the seven app structures:
`docked`, `floating`, `inset`, `bare`, `rail`, `dock`, `topnav`. It has no
imports from `next/*` or app code; everything comes in as props.

In `topnav`, group menus show each item's icon and a brand dot on the current page.
Entries that do not fit in the header move under "More" (`labels.more`), measured on a
hidden copy of the bar, so the navigation never runs over `headerEnd`.

A group with `collapsible: true` gets a toggle heading in the sidebar. The section that
holds the current page opens by itself, and the others remember their state in localStorage
under `sectionsStorageKey` (default `app-shell-sections`).

```tsx
<AppShell
  groups={[{ id: 'work', label: 'Work', items: [{ href: '/inbox', label: 'Inbox', icon: InboxIcon }] }]}
  bottom={[{ href: '/settings', label: 'Settings', icon: SettingsIcon }]}
  pathname={pathname}              // active item gets aria-current="page"
  renderLink={(props) => <Link {...props} />}  // default is <a>
  brand="Acme"
  headerEnd={<UserMenu />}         // right side of the header
  labels={{ menu: 'Abrir menú' }}  // menu, sidebar, close, more, main, navigation, groups
  sidebarFooter={<a href="https://acme.com">acme.com</a>}  // under the bottom items
  sidebarOpen={open} onSidebarOpenChange={setOpen}  // optional: control (and persist) the desktop sidebar
>
  {page}
</AppShell>
```

- **Which shell:** the `shell` prop wins; otherwise it follows `<html data-shell>`
  live. A style's shell is `styleShell(VISUAL_STYLES[id])` from `@tetsustudio/tokens`
  (`docked` when the style declares none); set it on `<html>` next to `data-style`.
- **Colors** come only from token variables. A style may set the optional
  `--shell-header`, `--shell-header-foreground`, `--shell-active` and
  `--shell-active-foreground` to color the topnav band and the active item.
- A group without `label` is a flat list. `dock` shows at most 4 items on mobile
  (6 from md) and puts the rest, plus `bottom`, under "More"; `rail` shows groups
  as icons and a panel with the selected group. Live demo: `/app-shell` on the site.

## Develop

```sh
npm install
npm run build && npm test
npm run test:browser -w site   # the site in Chrome, after a build; not in CI
npx changeset   # describe a change to a published package
```

Before merging a PR that changes a published package, run
`npx changeset version` in it. On `main`, the release workflow publishes every
version not yet on npm (trusted publishing) and mirrors it to GitHub Packages.

MIT © Tetsu Studio
