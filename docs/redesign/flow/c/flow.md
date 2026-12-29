# c. Abanico: the flow

Prototype: `index.html` in this folder. Open it from disk; it needs no server.
It loads the site fonts from Google Fonts and nothing else.
Shots: `shots/<story>-<step>-<width>.png`, at 1440x900 and 390x844. The control to press is outlined in blue.

## What changed from the sample

- **Search by other names, from f.** `Find a component` sits above the 24 names. "modal" finds `dialog` and the line below says "dialog, also modal". Names never move: the ones that do not match go to grey. Enter opens the best match.
- **Leaves in a fixed order.** The 23 styles stay in alphabetical order and each one keeps its place. The chosen one stands taller, has its accent across its full width, its name in an inverted block and a check mark. The middle takes its style.
- The same rule holds for the phone lips and for the style row of the shell demo.

## The three stories, as walked

The steps are the same on phone and desktop.

### s1. Install a component (starts at `/`)

| Step | Press or type | What happens |
|---|---|---|
| 1 | `Find a component` | Desktop: the field above the names. Phone: the bar above the lips opens the names |
| 2 | Type "combobox", press `See all 24` | **Empty state**: Nothing here called "combobox" |
| 3 | Type "modal", press `dialog` or Enter | "dialog, also modal"; the part opens |
| 4 | `Open dialog` | The dialog opens in the current style |
| 5 | `Archive` | The dialog closes |
| 6 | `Copy command` | The button says `Copied` |
| end | | `npx shadcn@latest add https://library.tetsustudio.com/r/dialog.json` is on the clipboard |

### s2. See the parts in a style (starts at the link `/#calendar`)

| Step | Press | What happens |
|---|---|---|
| 1 | Day 17 | It is selected |
| 2 | Leaf `papel` | The calendar changes style and stays where it was, day 17 still selected |
| 3 | The light/dark button | Everything goes dark |
| 4 | Leaf `plano` | Same part, another style |
| 5 | `Tetsu library` or `All parts` | Home |
| end | | The 24 parts in `plano`, dark, day 17 still selected |

### s3. Set up a new app (starts at a wrong address, `/shells`)

| Step | Press | What happens |
|---|---|---|
| 1 | `Start` | Leaves the **error**: "There is no page here." |
| 2 | Copy the theme command | `Copied` |
| 3 | Copy the style line | `Copied` |
| 4 | Copy the first component | `Copied` |
| 5 | `App shell` | Its description and command |
| 6 | Copy the app-shell command | `Copied` |
| 7 | `Open the live demo` | The demo, in docked |
| 8 | Shell `dock` | The menu moves to a bar at the bottom |
| 9 | `Reports` in that bar | The demo shows it as the current page |
| end | | The demo in dock, on reports |

To see the error by hand, open `index.html#/anything`.

## Other screens

Packages, GitHub, the `/r/` files and the style gallery are reachable from the covers and the parts.
On a phone, App shell and Packages are at the end of the names panel and at the end of the lips.
Two small links are new: `App shell` at the end of Start, and `All parts` on the error page.

## What was checked

- Each story was walked with Playwright at both sizes, comparing the clipboard with the exact command.
- All 24 parts open by their name and by every other name.
- The leaves stay in the same place in all 23 styles.
- `Copy command` is in view without scrolling for calendar, table, command and dialog, from 360x740 to 1440x900.
- Site text has at least 4.5:1 contrast in the 23 styles, light and dark. Text inside the parts keeps the library's own colors, which were not measured against that limit.
- Site targets are at least 44 px at 390 wide. Controls inside the parts keep the library's sizes.
- Keyboard: covers and leaves, then the field and the names, then the parts. Arrow keys change the style.

## Changed in the flow review

- Phone lips: the row now shows a cut lip on both sides (about 7 whole). Before, it began flush at "original" and hid the 13 styles to its left. All phone shots were retaken.
- The group words no longer touch the first name on desktop ("Choose checkbox").
- Added shots `s3-home` (Start pressed from the home) and `packages`.
- Presses counted from the home, trying the part: s1 is 4 by name or 5 by typing (5 on phone); s2 is 4 for one day, two styles and dark; s3 is 8. Today they are 3, 6 and 7 plus long scrolls. So s1 and s3 cost one or two more presses. The s1 and s3 walks above also include the empty search, the error page and `Reports`.

## What is not drawn

- The parts and the seven shells are HTML copies, not library code. Tooltips, dragging the drawer and some animations are missing.
- The style and light/dark are kept in the address. The real site keeps them in the browser.
- Links to npm, GitHub, the gallery and `/r/` open the real public pages. They were not opened in the tests.
- The real 404 response, slow or failed fonts, and the moment before the page paints.
- A failed copy shows nothing, as today.
- Not tried on a real phone or with an on-screen keyboard.

## Cost and risk: medium-high

- **Site-only styles.** The site puts the style on `<html>`, so closed leaves need their own color table, built from the tokens package, and a font subset with the 23 names (about 85 KB here).
- **Styles leak into the site.** Some change the headings and the base size. The site's own text has to be protected from them.
- **`consola`, `escritorio` and `recto` draw parts smaller.** The part keeps its centre but changes width.
- **24 live parts at once.** They stay mounted so a selected day or typed text survives. This is the cost to measure first.
- **First paint.** The early script must read the anchor, or `/#calendar` shows the home for an instant.
- **Menus and dialogs** must open above the leaves, and the pagination demo's links must not change the page.
- **New tests**: the 24 anchors, the copied commands, the search names, focus when changing style, `Copy command` in view.
- **Weak points that stay.** Names on the leaves read sideways. A phone shows about seven of the 23 styles at once. The Start commands, now one press away, are no longer on the home.

## Decisions for the owner

The prototype takes the first option in each one. Only the first changes what the site does today.

1. Does the first visit open in light, or stay dark as today? A saved choice wins either way.
2. Do these stay out, as today, or get listed? Five pieces without a demo (`combobox`, `date-picker`, `labeled-switch`, `skeleton-text`, `tooltip`) and two packages (`feedback-widget`, `wiki`).
3. Does the shell demo always open in docked, or can it be opened with another shell already chosen?
4. Does the style line in Start always say `tetsu`, or the chosen style?
5. Does a failed copy stay silent, or say so?

The new short texts also need a yes. "Above" and "in the header" changed because they were no longer true. New: the use of each part, the other names, the hint "Other names work too, like “modal”." and "There is no page here."
