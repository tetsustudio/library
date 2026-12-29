# App flow: Tetsu library site, style c "Abanico"

For whoever builds the flow mockup, the design brief and the slices. Stories s1 to s10 are in [user-stories.md](user-stories.md).
Paths are relative to `apps/site/` unless they start with `packages/`.

**In short**

- Still two routes, `/` and `/app-shell`, and every address of today.
- `/` stops being one long page. It is a row of 25 leaves with **one content open at a time** in the middle.
- Choosing a leaf changes the **style**. Choosing a name changes the **part**. Neither resets the other.
- No feature is removed. Two additions: a list of the 24 names with search, and three short anchors.

## Two changes from the sample

**1. Fixed leaves.** `directions.md` and the owner's page describe this in two ways. This is the reading to build, because it keeps both promises made on the owner's page: "each strip always in the same place" and "the part stays still in the centre".

- Laptop: 11 strips, the open leaf, 12 strips, always in alphabetical order (`src/lib/styles.ts:5`). **No strip ever moves.**
- Choosing `papel` does not move its strip. The strip stays, clearly marked as chosen, and the centre takes its ground, letters and name.
- The mark must not be color alone. On phones the sample already solves it: the chosen lip stands taller.
- Rejected: opening each leaf where it stands. The part would jump up to 700 px, and every strip between the old and the new leaf would jump too.

**2. Search by other names, from f.** A field above the 24 names. See "Finding a part".

**Widths, to check in the mockup**

| Window | Strips | Open leaf |
|---|---|---|
| 1408 px or more | 23 of 32 px, covers of 56 px | 592 px at 1440 |
| 1144 to 1407 px | 23 of 24 px, covers of 56 px | 616 px at 1280, never under 480 |
| Under 1144 px, or any touch screen | Lips along the bottom, 44 px or more | Full width |

The sample switched at 900 px, where its open leaf would be only 260 px wide.

## Map

```mermaid
flowchart LR
  L["Link /#calendar"] --> P
  H["/ : all 24 parts"] -->|name, or typed word| P["/#name : one part"]
  P -->|another name| P
  P -->|All parts, site name, Back| H
  H -->|Start| S["/#start : front cover"]
  H -->|App shell| A["/#app-shell : back cover"]
  H -->|Packages| K["/#packages : back cover"]
  P --> S & A & K
  S & A & K -->|any leaf| H
  S & A & K -->|any name| P
  A -->|Open the live demo| D["/app-shell"]
  D -->|Back to the library| H
  N["Not found"] -->|name or All parts| P & H
```

Style and light/dark are not arrows: they work in every box and never change where you are, except from a cover.

## Where each screen goes

| Screen today (`baseline.md`) | In Abanico | Address | Change |
|---|---|---|---|
| `/`, header: name, style, light/dark (`src/app/page.tsx:28-33`) | Front cover: name, light/dark, Start. The style list becomes the leaves | every view | Always in view |
| `/`, headline (`:35-38`) | Front cover, beside the name; on phones under it, on the home | `/` | Same text, still the page's `h1` |
| `/`, intro and gallery link (`:39-47`) | Start, first lines | `/#start` | Moved |
| `/`, Start, 4 commands (`:50-67`) | Front cover, open | `/#start`, new | One press from anywhere |
| `/`, Components, 24 demos (`:87-90`) | Home: all parts in one column in the open leaf | `/` | Now the first thing seen; new order, by use |
| `/#<component>`, 24 anchors | One part alone in the leaf | same | Opens the part instead of scrolling to it |
| `/`, App shell (`:92-103`) | Back cover, open, first section | `/#app-shell`, new | One press |
| `/`, Packages (`:69-85`) | Back cover, open, second section | `/#packages`, new | One press |
| `/`, footer: license, GitHub, registry (`:105-108`) | Back cover, last line; GitHub also on the closed cover | `/#packages` | Moved |
| `/app-shell`, seven shells | Same page, controls inside it | same | See "Shell demo" |
| Not found | A blank leaf with the names | any | See "States" |
| `/r/*`, `/themes/*` | No screen | same | Untouched |

On phones: name, Start and light/dark on top; `Find a component` above the lips; App shell and Packages after the last lip **and** at the end of the `Find a component` panel, so nobody has to slide past 23 styles.

## The views of `/`

### Home, all parts

- The name of the style and its description, then the 24 parts in one column. Under each: name, use, `Copy command`.
- `h2` "Components" stays as the title of the list of names.
- Order: Press, Write, Choose, Open, Move, Read, as in `directions.md`. These words are row titles, not links.
- Descriptions come from the tokens package. Six gallery themes (`brasa`, `hambre`, `laca`, `musgo`, `origami`, `plano`) have none there: say "Gallery theme from style.tetsustudio.com.", as in the sample, and invent nothing.

### One part

- The part alone; then name, what it needs, the `/r/` link, the whole command and `Copy command`; then the names with this one marked, and `All parts`.
- `Copy command` stays in view at 1280x720 and at 390x664. If the part is taller than the space, the part scrolls and the button does not.

### Finding a part

- Field "Find a component", with the 24 names always listed under it. On phones both open in a panel over the leaf.
- It matches the name and the other names in `directions.md`, "Same content in all samples".
- While typing, **names stay in place**: those that do not match fade and leave the Tab order.
- The best match is marked and says why: "`dialog`, also modal". Enter opens it. Order: exact name, exact other name, start of a word, any part of it.
- Escape clears the field. The number of matches is announced to screen readers.

### Covers

- One open at a time, on the site's own paper, in the same centre as the parts.
- Choosing a leaf from a cover applies the style **and leaves the cover**, back to the last part or to all parts. This includes the leaf already chosen, which a normal radio button would ignore.

### Moving around

| Action | Result |
|---|---|
| Leaf, or arrows while a leaf has focus | Changes style; adds nothing to the browser history |
| Name | Changes the address; Back returns to the previous view |
| Back to the home | Returns to the scroll position it had |
| Arrows inside a demo | Belong to the demo. Never change style |
| Escape in a dialog, drawer or menu | Closes only that |

## Shell demo, `/app-shell`

The shells fill the whole window and are shown as they are (`registry/blocks/app-shell/app-shell.tsx:312-349`), so the row of leaves cannot surround them.

- Light/dark stays in the header, so the header slot of the block is still shown in use.
- `Shell` and `Style` move into the page, on a band of the site's paper: the seven shells in sight, the 23 styles as a row of lips. "Back to the library" is in the same band.
- Under the band, the title of the current entry, today's sentence, and four parts of the group Read (`table`, `progress`, `meter`, `skeleton`), so each structure is seen with content.
- The band must be reachable in all seven shells on a phone, including `dock`, whose bar covers the bottom.
- The shell is still not saved, and leaving the page still removes it (`src/app/app-shell/page.tsx:38-44`).

## Merged, reordered or faster, with the same behavior

- **Merged:** the page header and the style list become the covers and leaves; App shell, Packages and footer share the back cover.
- **Reordered:** components first, setup and packages one press away. The 24 parts go by use.
- **Faster:** component from "scroll and look" to 2 presses; each new style from 4 steps to 1; App shell from 4,530 px down to 1 press; a shell from 2 presses to 1.
- **Slower:** the Start commands were 424 px down on the first page; now they need one press.
- **Unchanged:** the 24 anchors, the 33 commands and their exact text, "Copied" for 1.4 s, both storage keys, fonts loaded on demand, every demo and every control the library adds (list in `baseline.md`).

## States

| State | Today | In Abanico |
|---|---|---|
| No user data | Never empty | The same: nothing can be empty |
| Search with no match | No search | "Nothing here called “xyz”. See all 24." The names stay, faded; "See all 24" clears the field |
| `command` demo with no match | "No results." | The same, from the library |
| Unknown anchor, `/#foo` | Top of the page | Home, without a message |
| Page not found | Next.js page with no link back | A blank leaf: "There is no page here.", the 24 names, `All parts`. Still answers 404 |
| First load | Style applied before the page is drawn (`src/lib/styles.ts:11-24`) | The same. `/#calendar` must not flash the home: the server never sees the anchor, so the same early script has to read it |
| Style still loading | 14 of the 23 load their own CSS file after being chosen, and most load fonts | The strips and the centre take the ground at once from the site's color table; letters change when they arrive. No spinner; nothing moves |
| Style CSS or font does not arrive | Falls back in silence | The same. The name and the chosen leaf remain readable |
| Copied | Icon and name change to "Copied", 1.4 s | The button says "Copied", 1.4 s |
| Copy fails | Nothing (`src/components/copy-command.tsx:16`) | The same: nothing. See question 5 |
| Browser storage blocked | The early script ignores it; the picker does not guard against it (`src/components/theme-picker.tsx:46`). Not tried | The same |
| Dialog, drawer, menu, toast open | Over the page, in the chosen style | The same, over the window, covering the leaves |
| Reduced motion | No rule for the page | All changes are immediate |

## Conflicts with "change no behavior"

1. **The pager demo links to `#pagination`** (`src/components/showcase.tsx:325-339`). Today that moves the page to its own box. With the new views, trying it on the home would open the part. Keep the links, but do not let them change the view.
2. **Demos live on one page today, so what you type in them stays** while you move around. Keep all 24 mounted and hide the ones not in view. Style changes must not rebuild them either.
3. **`Style` and `Shell` change from a list to a group of buttons.** The names stay; the role changes. No test covers them (`test/registry.test.mjs` reads only the registry).
4. **Two sentences give a position that will no longer be true:** "23 styles above" (`src/app/page.tsx:46`) and "Pick another one in the header" (`src/app/app-shell/page.tsx:92-93`). Change only "above" and "in the header".
5. **First visit in light.** The default in `directions.md` is light; the site starts in dark (`src/lib/styles.ts:14`, `src/components/theme-picker.tsx:43,47`, `src/app/layout.tsx:25`). It is followed here as part of the chosen look, and a saved choice still wins. It does change what a new visitor gets, so it is question 1.

## Existing faults that will still be seen

Handled separately. Not fixed here and not hidden: "14 styles" in the tokens entry; the demo's claim that a style also sets its shell; `vidrio` without its fonts, which its strip now makes easier to see; nine theme files that answer 404; low contrast in a few library colors.

## Questions for the owner

For the end of `flow/index.html`, in Spanish. Each has a default, so none blocks the mockup.

1. **La primera visita abre en claro.** Hoy abre en oscuro. Si alguien ya eligió, se respeta. ¿Va?
2. **Faltan cinco piezas y dos paquetes.** `combobox`, `date-picker`, `labeled-switch`, `skeleton-text` y `tooltip` se instalan pero no tienen demo; `feedback-widget` y `wiki` no figuran. Quedan afuera, como hoy. ¿Los sumamos?
3. **La demo de App shell abre siempre en `docked`.** ¿Querés poder abrirla con otra estructura ya elegida?
4. **La línea de estilo de Start dice siempre `tetsu`.** ¿Querés que siga al estilo elegido?
5. **Si falla la copia, el sitio no avisa.** Queda como hoy. ¿Querés un aviso?

There is no logo mark on the site, only the name in letters. The name stays and no mark is drawn.

## To prove before the flow is approved

- The chosen strip can be told apart without the name in the centre, in light and dark, for `tetsu`, `recto` and `original`, whose light ground is the same white, and for `bloque` and `chicle`.
- `/#calendar` in `papel`, `consola`, `recto` and `escritorio`: the last three draw parts smaller, so the part changes size but its place must hold.
- Typed in the field: "modal" and "pager" give one match, "dropdown" gives two (`select` and `dropdown-menu`), "combobox" gives none.
- Every lip row at 390 and 360 px ends in a lip that is clearly cut.
- 390x664 and 1280x720 with `calendar`, `table` and `command` open: `Copy command` in view.
- The seven shells at 390 px with the band of controls in reach.

Written from the code, the baseline and the sample. The site was not run at this stage, and the new widths are calculated, not drawn.
