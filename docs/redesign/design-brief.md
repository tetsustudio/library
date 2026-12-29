# Design brief: library.tetsustudio.com, style c "Abanico"

The rules for building the redesign of `apps/site`. The visual contract is [approved/index.html](approved/index.html)
and its screenshots in `approved/shots/` (`<name>-1440.png` at 1440x900, `<name>-390.png` at 390x844).

**In short**

- The window is a fan of 25 leaves: front cover, 23 styles, back cover. One content is open, in the centre.
- A strip changes the style. A name changes the part. Neither resets the other.
- 29 components and 6 packages: the real list, not a written number.
- Only `apps/site` changes, and never `apps/site/registry`. `packages/*` and the token contract are read only.

**When sources disagree**, the order is: the owner's answers (DSN-05), this file, the approved mockup, `app-flow.md`.
`directions.md`, `flow/` and `index.html` are history. Paths are relative to `apps/site/` unless they start with `packages/` or `docs/`.

---

## 1. Principles

**DSN-01. The part stays still and the style passes under it.** Changing style or light/dark never moves the reader, closes the part,
loses what was typed or chosen in a demo, or moves a strip.

**DSN-02. The frame belongs to the site; the leaf belongs to the style.** Covers, captions, commands, search and names use the
site's own type and color. The open leaf, the parts and everything the parts open use the chosen style, untouched.

**DSN-03. What the site must never look like.**

- A centred page with a header, a hero and a grid of equal outlined boxes: today's site and the boilerplate.
- A documentation site with a sidebar menu, or a dropdown list of styles.
- Anything with cards, shadows, rounded leaves, gradients or a site accent color. The 23 grounds are the only color.
- A new palette on the old layout.

**DSN-04. No fake parts.** Demos are the real components from `registry/`. The HTML copies in the mockup only show place and size.
If a real part looks different from the mockup, the real part is right.

**DSN-05. Owner's answers.**

1. The first visit opens in light. A saved choice wins.
2. The shell demo always opens in `docked`.
3. The style line in Start always says `tetsu`.
4. The five components and two packages that were missing are shown, with their search names. Counts come from the list.
5. A failed copy says so and leaves the command selectable.
6. The known faults are fixed (section 8). Low contrast inside a part is reported, not fixed: it lives in `packages/` or `registry/`.

No logo mark is drawn. The brand is the text "Tetsu library". Screen text is in English.

---

## 2. Tokens

**DSN-10. Frame tokens.** Site-only CSS variables in one plain stylesheet (suggested: `src/app/frame.css`), never in the token contract.

| Variable | Light | Dark (`html.dark`) | Use |
|---|---|---|---|
| `--site-paper` | `#F1F1EF` | `#141414` | Covers, captions, foot, bands, pages |
| `--site-ink` | `#141414` | `#F1F1EF` | Text, main button ground, marked name |
| `--site-ink-2` | `#5A5A58` (6.1:1) | `#A9A9A5` | Second text |
| `--site-rule` | `#D3D3CF` | `#363634` | Hairlines, 1 px |
| `--site-font` | Golos Text 400, 500, 600 | same | All frame text |
| `--site-t` | 220 ms; 0 ms with reduced motion | same | Leaf change, strip growth |

Inverted pairs (`--site-paper` on `--site-ink`) mark the main button, the current name, the current cover link and the chosen shell.

**DSN-11. Leaf tokens.** The open leaf uses the existing contract as it is: `--background`, `--foreground`, `--font-sans`, and so on, from
`html[data-style]`. No contract variable is redefined, renamed or added.

**DSN-12. Strip table.** A style applies to the whole document, so closed strips cannot read their own tokens. Generate a table from
`@tetsustudio/tokens`, for light and dark: ground, ink, accent, corner (`--shape-full`), heading font, weight and size factor.

- Effective values follow the real cascade: `themes/<id>.css` for the 14 gallery themes; the style's `defaultFamily` in `COLOR_THEME_PRESETS` for the other nine.
- Weight and size factors are the `--hw` and `--hs` values in the block that starts at `.leaf[data-style=bloque]{--lipfont` in the mockup.
- A test compares the table with the package, so a token update cannot leave a strip with an old color. Generated data is never edited by hand.

**DSN-13. Frame sizes follow the reader's text size, not the style.** `recto` sets the root to 93.75 %, `consola` and `escritorio` to 87.5 %
(`packages/tokens/src/css/styles.css:42,166,214`), so a plain `rem` would shrink the frame. Define `--site-rem` as `1rem`, divided by that factor
in those three styles, and write every frame font size as a multiple of it. No `px` font sizes in the frame; add a test for both facts.

**DSN-14. Keep styles out of the frame.**

- Styles restyle every `h1`, `h2`, `h3` with `html[data-style] :is(h1,h2,h3)` outside any layer: family, weight, letter spacing, and uppercase in `bloque`.
  Tailwind utilities cannot win. Frame headings need a stronger selector, such as `html[data-style] .site :is(h1,h2,h3)`.
- Frame controls are native `button` and `a` without `data-slot` or `data-variant`. Styles add shadows and movement to those.
- The registry primitives stay for the parts and for the shell demo's light/dark button.

**DSN-15. Type sizes** (at the default text size)

| Element | Desktop | Phone | Height ≤ 720, desktop |
|---|---|---|---|
| Style name, in its own heading font, times its size factor | 60 | 44 (34 in a part when height ≤ 740) | 34 (44 from 721 to 820) |
| Page title (Start, App shell, Packages) | 44 | 34 | 44 |
| Site name | 22 | 18 | 22 |
| Main button | 19 | 17 | 19 |
| Text, names, captions | 15 | 15 to 16; second line of a caption 14 | 15 |
| Command | 14.5 | 14.5 | 14.5 |
| Name on a strip, times its size factor | 19 | 16.5 (14 when height ≤ 740) | 19 |

**DSN-16. Fonts.**

- Golos Text through `next/font`. Preload only Golos Text and Inter, which the first view uses. Keep the variables of the other six families, without preload.
- Strips use subsets with only the letters of the 23 names, renamed `Lip <family>`, with a `unicode-range`. The mockup already has them embedded:
  take them from there into `src/app/fonts/strips/*.woff2`, with a short note of each family and its license. The rename matters: under the real name, a face with few letters could hide the full one.
- The leaf's fonts load when its style is chosen, as today. The site also loads the ones no stylesheet imports: `vidrio` and the nine non-gallery styles.
  Use the weights in the `font` fields of `DATA.styles` in the mockup.
- `font-display: swap`. Nothing waits for a font, and no strip changes width when one arrives.

**DSN-17. Shape and motion.** Straight edges, 1 px hairlines, no shadows, no radius in the frame. The new leaf enters from the side of its strip in 220 ms while the part stays.
Hover on a strip lengthens its mark. With reduced motion everything is immediate. Nothing else moves.

---

## 3. App shell

**DSN-20. Laptop, 1144 px or wider with a fine pointer.** Fixed, no page scroll, no sideways scroll.

| Zone | Size | Holds |
|---|---|---|
| Front cover | 56 px | Light/dark at the top; "Tetsu library" and the `h1` upwards; `Start` at the bottom |
| Strips 1 to 11 | 32 px each (24 px under 1408; up to 64 px on wide windows) | `bloque` to `lamina` |
| Open leaf | The rest: 592 px at 1440, 616 at 1280, never under 480 | Style name and description; content that scrolls; foot |
| Strips 12 to 23 | As above | `mosaico` to `zen` |
| Back cover | 56 px | `GitHub`, `Packages`, `App shell`, from top to bottom |

**DSN-21. Phone, touch, or under 1144 px.** `(max-width: 1143px), (pointer: coarse)`. From top to bottom:

1. A 52 px bar: site name, `Start`, light/dark. On the home the `h1` is under it.
2. The leaf, full width, the only thing that scrolls.
3. `Find a component`, 50 px.
4. The strips as a row of lips, 128 px high (98 px when height ≤ 740). `App shell` and `Packages` follow the last lip.

Lips are at least 44 px wide. The row must show a clearly cut lip at each side where there are more. It slides by itself only when the chosen lip is cut.

**DSN-22. Short windows.** At height ≤ 820 and again at ≤ 720 the head, the caption and the foot tighten, as in the mockup.
At 1366x657, 1280x720 and 390x664, `Copy command` and all six rows of names (names panel on phones) are reachable without moving the page.
If a part is taller than its space, the part scrolls and the button does not. See `approved/shots/small/`.

**DSN-23. Address and views.** The address decides the view.

| Address | View |
|---|---|
| `/`, or an unknown anchor | All parts |
| `/#<component>`, 29 ids | One part |
| `/#start`, `/#app-shell`, `/#packages` | Covers |
| `/app-shell` | Shell demo |
| Any other | Not found, still with status 404 |

- No redirects are needed: every address of today keeps working, and so do `/r/*` and `/themes/*`.
- The home address is `/`, without a loose `#`. Names, covers and `All parts` are links, so open in a new tab and Back work.
- A style change adds nothing to the history. Back to the home restores its scroll position.
- `/#calendar` must not flash the home. The server never sees the anchor, so the script that runs before paint reads it.
- Titles: "calendar · Tetsu library", "Start · Tetsu library", and so on; "Tetsu library" on the home.

**DSN-24. All 29 demos stay mounted** in every view of `/`, hidden when they are not shown. A style change or a view change never rebuilds them.
Changing view closes any open dialog, menu or list.

**DSN-25. Files replaced.**

| Today | Becomes |
|---|---|
| `src/app/page.tsx` | A thin page that mounts the fan |
| `src/components/theme-picker.tsx` | The strips and the light/dark button, over one shared style store |
| `src/components/showcase.tsx`, the grid and `Item` | The parts list, with captions; the demos move without changes |
| `src/components/copy-command.tsx` | The copy button and its states |
| `src/app/app-shell/page.tsx`, header selects | The demo's band |
| `src/app/layout.tsx`, fonts, `dark` by default, metadata | Fonts of DSN-16, light by default |
| Next.js's 404 page | `src/app/not-found.tsx` |

Kept: `src/lib/styles.ts` keys (`library-style`, `library-mode`) and the script before paint; the toast rules in `src/app/globals.css`; `next.config.ts`; `scripts/`; `registry/`.

---

## 4. Signature: the strips

**DSN-30. Anatomy.** Full-height upright strip on the real ground of its style, a hairline at its left, the id written upwards in its heading font and ink,
and a mark in its accent with the corners of its buttons.

**DSN-31. Fixed order.** Alphabetical, the same place always, in the three uses: laptop, phone lips, shell demo. Nothing reorders or moves when choosing.

**DSN-32. States.**

| State | Look |
|---|---|
| Rest | 20 px lower than the chosen one (14 px on phones) |
| Hover | The mark doubles its height |
| Focus | 3 px outline in the strip's ink, inside its edges |
| Chosen | Full height, accent across the full width at the top, name in an inverted block, check mark (no check on lips when height ≤ 740) |

The chosen strip must be recognisable without color, in light and dark, for `tetsu`, `recto` and `original`, whose light ground is the same white.

**DSN-33. Behavior.** One radio group named `Style`, 23 radios named with the id, one Tab stop. Arrows change the style and keep the focus there.
Choosing from a cover applies the style **and** returns to the last part or to all parts, also when the strip was already the chosen one.
Arrows inside a demo belong to the demo.

**DSN-34. Loading.** Ground and ink come from the table at once; letters change when the font arrives. No spinner. If a file does not arrive, the name and the chosen strip stay readable.

---

## 5. The other shared pieces

**DSN-40. Finder.** Field "Find a component" over the 29 names, always listed, in six groups.

| Group | Names, in order |
|---|---|
| Press | button, dropdown-menu, command |
| Write | label, input, input-group, textarea, number-field |
| Choose | checkbox, switch, **labeled-switch**, radio-group, toggle-group, select, **combobox**, calendar, **date-picker** |
| Open | dialog, drawer, popover, **tooltip** |
| Move | tabs, pagination |
| Read | table, progress, meter, skeleton, **skeleton-text**, toast |

- The uses and other names are `USE` and `ALSO` in the mockup. New ones:

| Name | Use | Also called |
|---|---|---|
| `combobox` | Find one in a long list | autocomplete, searchable select |
| `date-picker` | Type or choose a date | date field, date input |
| `labeled-switch` | Say the state in words | status switch |
| `skeleton-text` | Hold the place of a paragraph | text placeholder |
| `tooltip` | Name an icon on hover | hint |

- Match order: exact name, exact other name, start of a word, any part. Ties follow the list order.
- While typing, names stay in place. The ones that do not match go to the second ink and leave the Tab order. The best one is inverted and the line below says why: "dialog, also modal."
- Enter opens the best match. Escape clears the field; on a phone, a second Escape closes the panel and returns the focus to its button.
- No match: `Nothing here called “accordion”. See all 29`. The number is the length of the list. The result is announced (`role="status"`).
- One test checks that groups, uses and demos cover exactly the `registry:ui` items, so a new component cannot be forgotten again.

**DSN-41. Names panel on phones.** `Find a component` opens it over the leaf, from the bar to the button. Rows of 44 px; if they do not all fit, the last one is clearly cut.
`App shell` and `Packages` are fixed at its foot. Choosing a name closes it.

**DSN-42. Caption, on the home.** Under each part, on paper: name (link), use, `Copy command`. 44 px, 60 px on phones.

**DSN-43. Copy command.**

| State | Button | Around it |
|---|---|---|
| Rest | `Copy command` | |
| Copied | `Copied` and a check, 1.4 s | |
| Failed | `Could not copy`, until the next try or a change of view | The whole command, selected, and "Could not copy. The command is selected: copy it by hand." (`role="alert"`) |

On the home, where the caption does not print the command, a failure adds it. In an open part and on App shell it is a full-width inverted button; elsewhere, a text button.
Commands are always printed whole, never cut, and one press selects them all. Focus stays on the button.
`Copy command` and `Copied` keep being the accessible names; each button is described by its part or line.

**DSN-44. Layers.** Dialogs, drawers, menus, lists and toasts open over the whole window, over strips and covers, in the chosen style.
Escape closes only the top layer. Check a toast followed by a dialog at 390x844.

---

## 6. Screens

There is no login, settings or profile: the site has no accounts and no user data.

**DSN-50. All parts, `/`.** Shots: `home`, `home-dark`, `home-papel`, `find-names`, `find-modal`, `find-none`, `copy-failed-home`.

- Order: style name and description; the 29 parts in one column, centred, with air; names at the foot (the panel on phones).
- Main action: find a part. Second: `Copy command` in its caption.
- `h1` "Components and tokens for every Tetsu app."; `h2` "Components" over the names; each part has an `h3`. The leaf is the `main` landmark.
- Style descriptions come from the tokens package. The six gallery themes without one say "Gallery theme from style.tetsustudio.com."
- Never empty. Loading: see DSN-34. No match: see DSN-40.

**DSN-51. One part, `/#<component>`.** Shots: `part-*`, `copied`, `copy-failed-part`, `dialog-open`, `small/part-calendar-*`.

- The part alone in the middle; under it name, what it needs, `/r/<name>.json`, the whole command, `Copy command`; then the names with this one inverted, and `All parts`.
- "needs" is the item's `registryDependencies`; when it has none, its use. The CLI installs them by itself.
- Focus goes to the part's name after choosing it. The part keeps its centre in every style. In `recto`, `consola` and `escritorio` it is smaller, as they are.
- The pagination demo keeps its `#pagination` links, but pressing them changes nothing on the page.
- New demos: `combobox` with five services; `date-picker` empty, "Due date"; `labeled-switch` Published / Draft; `skeleton-text` with three lines; `tooltip` on two icon buttons, "Send by email" and "Copy the link". A tooltip needs hover or keyboard focus; on touch it does not open, as in the library.

**DSN-52. Start, `/#start`.** Shots: `start`, `copy-failed-start`. On paper: title, today's intro and gallery link, three numbered steps with their four lines, then `App shell`.
The intro says "Pick one of the 23 styles." with the number from the list.

**DSN-53. App shell and Packages, `/#app-shell` and `/#packages`.** Shots: `app-shell`, `packages`. One page with two sections; each address goes to its own.

- App shell: today's text, the whole command, `Copy command`, `Open the live demo`.
- Packages, six: today's four, with "23 styles" in the tokens entry, plus:
  - `@tetsustudio/feedback-widget`: "A form or a floating button for bug reports and comments, with a masked screenshot and dictation, sent to the Tetsu feedback service."
  - `@tetsustudio/wiki`: "A client and React components that list and show the Markdown articles of the Tetsu wiki service."
- Last line: MIT, GitHub, `/r/registry.json`, underlined like every link in text.

**DSN-54. Not found.** Shot: `not-found`. The leaf without parts: "There is no page here.", `All parts`, and the names. Strips and covers work. Status 404.

**DSN-55. Shell demo, `/app-shell`.** Shots: `shell-docked`, `shell-dock`, `shell-topnav-dark`.

- The real `AppShell` with "Acme" fills the window. Light/dark stays in its header slot.
- First thing in the content, a band on the site's paper: `Back to the library`, the seven shells as a radio group named `Shell` with a small plan of each, and the 23 lips.
- Under it: the entry's label as title ("Home", not "home"), one sentence, and `table`, `progress`, `meter` and `skeleton` with today's demo content.
- The sentence: "The `app-shell` block with the `docked` structure. Pick another one above, or pick a style: the structure stays the one you chose."
- Opens in `docked`, is not saved, and leaving removes `data-shell`, as today. All seven, with every entry, "More" and the sidebar button, must be usable at 390x844. The end of the content clears the `dock` bar.

**DSN-56. States that appear everywhere.**

| State | What happens |
|---|---|
| First visit | `tetsu`, light |
| Saved choice | Applied before paint, on both routes |
| Saved style that no longer exists | `tetsu`; the reader never sees a leaf without a style |
| Browser storage blocked | Everything works; the choice lasts until the page is closed |
| Without JavaScript | The 29 parts are listed in `tetsu`, with their names and `/r/` links |

---

## 7. Accessibility

**DSN-60.** Site text has at least 4.5:1 contrast in the 23 styles, light and dark, at rest, hover, focus and chosen; keep it as a test over the strip table and the frame tokens.

**DSN-61.** Frame targets are at least 44 px on phones. On laptops the strips are 24 px wide or more, and names keep 24 px rows. Library controls keep their sizes.

**DSN-62.** Tab order: front cover, strips (one stop), back cover, field, names, then the content of the leaf. Focus is always visible and never falls to the page body after copying, choosing or closing.

**DSN-63.** Landmarks: one `main`, one `nav` for the names, one `h1` on each view. State is never told by color alone.

**DSN-64.** At 200 % browser text size nothing is lost: strips keep their width, the name on a strip may be cut, and the foot scrolls if it does not fit.

**DSN-65. Names pinned by tests.** `Style`, `Shell`, `Copy command`, `Copied`, `Switch to light mode`, `Switch to dark mode`, `Open the live demo`, `Back to the library`, headings `Start`, `Packages`, `Components`, `App shell`, and the 29 ids.
`Style` and `Shell` change from a list to a radio group; no test reads them today.

---

## 8. Faults to fix

Reproduce each one before fixing it. Where each fix goes and its state are in [progress.md](progress.md).

**DSN-70.** Faults that do not depend on the new screens get their own `fix:` commit before any redesign commit. The rest are fixed with the screen that replaces them.

**DSN-71. Reported, not fixed here:** they live in `packages/` or `registry/`. Contrast was calculated in the mockup with the real token values.

- Text of the destructive button: under 4.5:1 in 21 of 23 styles in light, and in six in dark. Worst: `escritorio` light, 1.05:1; `chicle` light, 1.86:1.
- Days of other months in `calendar`: under 4.5:1 in every style, light and dark.
- Today's date in `calendar`: under 4.5:1 in 11 styles in light and 3 in dark. Worst: `chicle` light, 1.24:1.
- Second text: `brasa`, `chicle`, `laca` and `plano` in light; `chicle`, `musgo` and `origami` in dark.
- `skeleton` is almost invisible in `tetsu` light. The calendar's month is an `h2` wherever it is used.

---

## 9. Repo rules and checks

**DSN-80.** The repo has no `DESIGN.md`, `AGENTS.md` or `CLAUDE.md`, so no layout rule is replaced. These stay: `README.md` (shell and registry contracts) and the header of `packages/tokens/src/styles.ts`.

**DSN-81. Tests.** `test/registry.test.mjs` is not touched. New unit tests go in `test/*.test.mjs` with `node --test`, over plain data modules.
Browser checks go in `test/browser/`, run by hand with a new `test:browser` script against a production build, with the `playwright-core` already installed at the root and `/usr/bin/google-chrome`. No new dependency and no change to CI.

**DSN-82. Weight.** 29 live parts, 23 strips and a new family must not make the site slow. Measure transfer size and largest paint of `/` and `/app-shell` (production build, phone, slow network) before the first redesign commit, and compare after the foundation and at the end. A rise over 15 % is explained or fixed.

**DSN-83. Order of checks for a slice.** Unit tests and typecheck; production build; browser checks at 1440x900, 1366x657, 1280x720, 390x844, 390x664 and 360x740; screenshots against the approved ones; console without errors.
