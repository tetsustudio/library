# Design of library.tetsustudio.com

How the site in `apps/site` looks and moves, for whoever changes it next. It does not describe the components, the shells or
the tokens: those are the product, and the site shows them as they are. Paths are relative to `apps/site/` unless they start with `packages/`.

The design is called "Abanico" (a fan). The full rules it was built from are in
[docs/redesign/design-brief.md](docs/redesign/design-brief.md) (DSN-01 to DSN-83), and what changed is in [docs/redesign/report.md](docs/redesign/report.md).

## The idea

The window is a paper sample book: a front cover, one strip for each of the 23 styles, a back cover, and one open leaf.

- **The part stays still and the style passes under it.** Changing style or light/dark never closes the part, loses what was typed in a demo, or moves a strip.
- **The frame belongs to the site, the leaf belongs to the style.** Covers, captions, commands, search and names have their own type and colors. No style changes them.
- **The strips are the signature.** Each one shows the real ground, heading font, accent and button corners of its style, and is the button that chooses it.

Do not add cards, shadows, gradients, rounded leaves, a site accent color, a sidebar menu or a dropdown of styles.

## Where things are

| What | File |
|---|---|
| The fan: covers, strips, leaf | `src/components/fan.tsx` |
| Strips | `src/components/strips.tsx`, `src/app/strips.css` (generated), `src/lib/reach.ts` |
| Style name and description | `src/components/leaf-head.tsx` |
| The 29 demos | `src/components/showcase.tsx`, `src/components/samples.tsx` |
| A part and its caption | `src/components/part.tsx`, `src/components/copy-command.tsx` |
| Names and search | `src/components/finder.tsx`, `src/lib/parts.ts` |
| Start, App shell and Packages | `src/components/covers.tsx` |
| Not found | `src/app/not-found.tsx` |
| Shell demo | `src/app/app-shell/page.tsx`, `src/components/shell-demo.tsx` |
| Every rule of the frame | `src/app/frame.css` |
| Style and mode, view, focus | `src/lib/style-store.ts`, `src/lib/view-store.ts`, `src/lib/focus.ts` |

## Navigation

The address decides what the open leaf shows. A script reads it before paint, so no other view flashes first.

| Address | Leaf |
|---|---|
| `/`, or an unknown anchor | All the parts in one column |
| `/#calendar`, one per part | That part alone |
| `/#start`, `/#app-shell`, `/#packages` | The pages of the covers; the last two share one page |
| `/app-shell` | The shell demo |
| Any other | "There is no page here.", with status 404 |

- A strip changes the style and adds nothing to the history. On a cover it also goes back to the last part, or to all of them.
- A name changes the part and adds an entry to the history. Back to the home restores its scroll.
- The 29 demos stay mounted in every view and are only hidden. Never build them again on a change of view or style.
- Links to a view are real links (`/#calendar`). They must work before React starts, in a new tab, and from Not found.

## Layout

**Laptop** (1144 px or wider, with a fine pointer). Nothing scrolls but the leaf. Two covers of 56 px, 11 strips, the leaf, 12 strips.
Strips are 32 px at 1440, 24 px under 1408 and up to 64 px on wide windows.

**Phone, touch, or under 1144 px.** A bar of 52 px, the leaf, `Find a component`, and the strips as a row of lips of at least 44 px.
The row always shows a cut lip on a side where there are more.

**Short windows.** The head, the caption and the names tighten at 820 and 720 px of height, and the lips at 740. `Copy command` is always
reachable; if a part is too tall, the part scrolls.

**Shell demo.** The real `AppShell` fills the window. The site only adds a band of paper on top of its content, with the way back, the seven shells and the lips.

## Color

Four variables, only in `src/app/frame.css`. They are not part of the token contract.

| Variable | Light | Dark | Use |
|---|---|---|---|
| `--site-paper` | `#F1F1EF` | `#141414` | Covers, captions, pages |
| `--site-ink` | `#141414` | `#F1F1EF` | Text, main button |
| `--site-ink-2` | `#5A5A58` | `#A9A9A5` | Second text |
| `--site-rule` | `#D3D3CF` | `#363634` | Hairlines of 1 px |

Paper on ink marks the main button, the current name, the current cover and the chosen strip or shell. The only other color is that of the 23 styles.
Site text keeps at least 4.5:1 on every one of them; `test/strips.test.mjs` checks it.

## Type

Golos Text, in 400, 500 and 600. The name of a style and of its strip use the heading font of that style.

- Sizes are `calc(var(--site-rem) * n)`. Never `px` or plain `rem`: `recto`, `consola` and `escritorio` make the root smaller, and `--site-rem` undoes it.
- Text of the frame goes inside `.site`. Styles restyle `h1`, `h2`, `h3` and buttons outside any CSS layer, so a Tailwind class cannot win.
- The strips use small font files with only the letters of the names, in `src/app/fonts/strips/`.
- Only Golos Text and Inter are preloaded. The fonts of a style load when it is chosen; those that no stylesheet asks for are in `src/lib/styles.ts`.
- `escritorio` and `consola` have the widest letters. Their name or description is smaller on narrow leaves, so the head keeps its height and the part its place.

## Shape and motion

Straight edges, hairlines, no shadows, no radius. The ground of a new style enters from the side of its strip in 220 ms. The chosen strip grows
to full height, and a strip under the mouse makes its mark longer. With reduced motion all of it is immediate.

## Copying a command

The button says `Copy command`, then `Copied` for 1.4 s. If the browser refuses, it says `Could not copy`, and the whole command is shown and selected.
Commands are always printed whole. Focus stays on the button.

## Accessibility

- `Style` and `Shell` are radio groups with one Tab stop. Arrows choose, in a circle.
- One `main`, one `nav` for the names, one `h1` in each view.
- Targets of the frame are at least 44 px on a phone, 24 px on a laptop. Library controls keep their own sizes.
- Focus never falls to the page body after choosing, copying, closing or going back. Use `moveFocus`.
- Escape closes the top layer only, and Back closes any open one.
- It works with storage blocked, at 200 % text, and without JavaScript, where all the parts are listed.

## When something is added

- **A component in `registry/`:** its demo in `src/components/showcase.tsx`, and its group, use and other names in `src/lib/parts.ts`. The tests fail until all are there.
- **A package that is published:** its entry in `src/components/covers.tsx`. A test compares the list.
- **A style, or a change of tokens:** build the tokens package, then `npm run strips`. A style that is not listed needs its heading font in `scripts/strips.mjs`
  and a font file for its strip. Texts take the number of styles from the list.

## Checks

```sh
npm run build -w @tetsustudio/tokens
npm run build -w site
npm test -w site                 # reads the pages of the last build
npm run test:browser -w site     # its own server on port 3600 and Chrome; not in CI
```

Look at 1440x900, 1366x657, 1280x720, 390x844, 390x664 and 360x740, in `tetsu`, `papel` and `escritorio`, light and dark.
