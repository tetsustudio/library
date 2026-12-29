# Tetsu library: six directions

For the designers and the reviewer. Built on `baseline.md`, `main-jobs.md`, `references.md`, the screenshots in `before/` and the code of `apps/site`.
Direction names are in Spanish, because the owner reads them. Text on screen stays in English, as on the site today. Hex values, fonts and sizes are starting points; layout, navigation and signature are not.

| | Name | Home, in grey | How you move | Density | Hero object | Signature | Favors | Build cost |
|---|---|---|---|---|---|---|---|---|
| **a** concept | Espécimen | One printed sheet: 24 parts without boxes, in uneven columns, large to small | On a small drawing of the same sheet | High | The whole sheet | The sheet in small | Job 2: judge a style on every part at once | High: composed by hand for four widths, map drawn from it |
| **b** concept | Despiece | Two app screens pulled apart, each part next to its place | By where a part lives in an app, in four numbered steps | Medium | The two screens in pieces | The part and its gap | Job 3, and job 1 when you know how a part looks but not its name | Highest: two scenes, lines, put together and pull apart |
| **c** concept | Abanico | 25 upright strips, one of them open | Sideways between styles, with the part held still | Low per screen | The open leaf | The strips in the real colors and letters of each style | Job 2: choose a style | Medium-high: color table, letters for 23 names, phone version |
| **d** functional, minimalist | Seis frases | One column of six large sentences | The sentences are the index; back returns to them | Lowest | The names of the parts | The sentence that answers as you type | Job 1: the fewest steps to a command | Low |
| **e** functional | Catálogo | Six wide bands with parts standing on them and labels below | Six words on top, and a page per part | Medium | The part, on its own page | The row of 23 swatches | Job 1 at an easy pace, with job 2 on the same page | Medium |
| **f** functional | Renglones | One table from edge to edge, with a live column down the middle | One page, a fixed bar, type to filter | Highest | The full list | The other name | Job 1 many times a day, by keyboard | Low-medium |


## Review of the samples and recommendation

**Recommended: c, Abanico.** The same part in 23 styles is what only this library has. In c that is the navigation, the signature and the look at once, so no other app could take its place. Installing a part stays at two steps.

**With two changes, for the flow stage:**
1. The name list takes typing and other names, from f: "modal" finds `dialog`. This covers c's weak side, the daily search by someone who does not know the name.
2. The leaves keep a fixed order and open in place, instead of turning like a ring. People can then learn where `papel` is. The part would move sideways between styles, which has to be tried before deciding.

**If c is not the choice:** f for daily speed, d for the least of everything.

**What can be combined**

| Take | From | Into | Note |
|---|---|---|---|
| Other names in the search | f | a, b, c, e (d now has it) | Fits all; it is only content and a filter |
| Row of 23 swatches | e | d, f, b | Gives them job 2 without a list. Not into c: the leaves already do it |
| All parts in one live column | f | d | As a page "All"; d is then less minimal |
| Arrow keys and Enter to copy | f | c, e | No visual change |
| The gap "what it is for" | b | None | Needs b's two scenes |
| The small sheet | a | None | Only works where nothing moves |

**Structure test: passed.** In grey the six are a centred sheet in uneven columns, two apps pulled apart, upright strips, one column of sentences, wide bands with a label rail, and a table under a bar. None repeats today's page of boxes in pairs. The concept navigations are a map, a place in an app, and a style.

**Swap test.** a, b, c and f hold; e holds only by its swatches and is the nearest to a known site. d was the closest to generic, so its signature was strengthened: the sentences now answer to uses and other names, not only to the exact name.

**Functional test.** d, e and f are usable without explanation, and d is the minimalist one: one column, four type sizes, no bar. e failed in one thing, now fixed: "Open", "Move" and "Read" in a menu read as commands. **Its sections are now Actions, Fields, Choices, Overlays, Navigation and Display**, and `command` is in Overlays. This replaces the six verbs in the text of e below.

**Also fixed in the samples.** a: the faded parts can be made out (opacity .13 to .32; they stay faded on purpose). b: `/#calendar` opens in `papel`, as in the others, and the strip labels are 12 px. No sideways page scroll at 1440, 390 or 360 in any of the six.

**Low contrast that comes from the library.** `Delete` (2.8:1), today's date (4.1:1) and the days of other months (2.6:1) in `tetsu` light are the library's own tokens. They were not changed, because other apps use them. Worth raising apart from this redesign.

---

## The two key screens

Draw both at 390x844 and 1440x900, the same in all six:

1. **Home**, `/`, as someone sees it on the first visit: style `tetsu`, light. How a part is found.
2. **One part open**, `/#calendar`, after changing the style to `papel`, light: trying it and copying its command. This is job 1, the most frequent, and it shows job 2 by the way.

One extra check per direction, not a third screen: open the home in `bloque` light and in `tetsu` dark. If the design needs its default style to work, it fails.

## Rules for all six

**The frame belongs to the site, the parts belong to the style.** This is what gives the site a face of its own, and no change of style can erase it.

- The frame (name, navigation, captions, commands, notes) has its own type and color, set in the CSS of `apps/site` with `--site-*` variables. It has a light and a dark version and follows the same light/dark button.
- The parts stand on the ground of the chosen style (`--background`) and use its tokens. They are shown as they are: no scaling, no recoloring, no added shadows.
- Overlays (dialog, drawer, popover, menu, toast) open over the page in the chosen style.
- Styles reach into any page: 12 of them change the headings (`bloque` sets them in capitals), and `recto`, `consola` and `escritorio` change the root font size to 87.5 or 93.75 %. The frame must reset both. Its buttons use UI SDK primitives or native elements with their own slot names, not the library `Button`, or they would change with the style.

**What stays**

- The name "Tetsu library". There is no logo mark to keep (see "To settle"); do not draw one.
- `/`, the 24 anchors, `/app-shell`, `/r/*`, `/themes/*`, the two storage keys and the script that applies them before paint.
- The accessible names `Style`, `Shell`, `Copy command` / `Copied`, `Switch to light mode` / `Switch to dark mode`, `Open the live demo`, `Back to the library`, and the headings `Start`, `Packages`, `Components`, `App shell`.
- Every demo with its working state, content and labels, and every control listed in `baseline.md` as added by the library.

**What every direction must solve**

- The first screen shows real parts or their names, never a slogan with a paragraph.
- `Style` and light/dark are reachable while looking at any part. The style is written with its id (`papel`), because that is what goes in `data-style`.
- A command never ends in "…". It may wrap, or show the part that changes. Copying always copies the whole line.
- Copy targets are 24 px or more on desktop and 44 px on phones. Several copy buttons on one page keep the name `Copy command` and are told apart by the heading or description of their part.
- An anchor opens the part inside the visible area, clear of fixed bars, with its command in sight.
- No sideways page scroll at 390 or 360. Anything that scrolls inside shows its last item clearly cut.
- `skeleton` is almost invisible in some styles because of the tokens. The caption must make clear that something is there.
- With reduced motion, changes are immediate.

**What not to draw**: a sidebar with an article, equal bordered cards, a terminal window, invented figures, star counts, users.

## Same content in all samples

Headline: "Components and tokens for every Tetsu app." The frame words are: Start, Components, App shell, Packages, Style.

**The 24 parts, grouped by what you do with them.** The groups replace today's order in d, e and f. In a the order is size; in b, place.

| Group | Part | Use, one line | Also called | Needs |
|---|---|---|---|---|
| Press | `button` | Do something | CTA | |
| | `dropdown-menu` | Offer a few actions | menu, context menu | |
| | `command` | Run a command by typing | command palette | dialog |
| Write | `label` | Name a field | field name | |
| | `input` | Write one line | text field | |
| | `input-group` | Add an icon to a field | search field, addon | button, input, textarea |
| | `textarea` | Write several lines | multiline field | |
| | `number-field` | Set a quantity | stepper, spinbutton | |
| Choose | `checkbox` | Mark any number of things | tick box | |
| | `switch` | Turn something on or off | toggle | |
| | `radio-group` | Choose one, all in sight | radio buttons | |
| | `toggle-group` | Mark several in a row | segmented control | |
| | `select` | Choose one from a list | picker, dropdown | |
| | `calendar` | Choose a day | month view | button |
| Open | `dialog` | Ask before going on | modal | button |
| | `drawer` | Open a sheet from below | bottom sheet | |
| | `popover` | Show a detail in place | floating panel | |
| Move | `tabs` | Change view | | |
| | `pagination` | Change page | pager | button |
| Read | `table` | Compare rows | data table | |
| | `progress` | Show how much is done | progress bar | |
| | `meter` | Show a level | gauge | |
| | `skeleton` | Hold the place while loading | placeholder | |
| | `toast` | Say what just happened | notification, snackbar | |

"Needs" comes from the registry (`public/r/registry.json`). Uses and other names are new short copy for this redesign; the owner can edit them. No other name may be the name of a part that has no demo (`combobox`, `date-picker`, `tooltip`...).

**Start.** Theme: `npx shadcn@latest add https://library.tetsustudio.com/r/tetsu-theme.json`. Style: `<html data-style="tetsu" class="dark">`. First component: the same line with `button.json`. Gallery theme: `@import '@tetsustudio/tokens/themes/vidrio.css';`

**App shell.** `docked`, `floating`, `inset`, `bare`, `rail`, `dock`, `topnav`, the command with `app-shell.json`, and "Open the live demo".

**Packages.** `@tetsustudio/tokens`, `data-grid`, `reader`, `editor`, each with its npm link, today's description and `npm install` line.

**Styles, 23.** bloque, brasa, caramelo, chicle, consola, dock, escritorio, hambre, isla, laca, lamina, mosaico, musgo, origami, original, papel, plano, recto, revista, riel, tetsu, vidrio, zen. Their real colors are in `packages/tokens/themes/*.css` (14) and `COLOR_THEME_PRESETS` (the other 9). Read them; do not guess.

**Part open.** `calendar`, "Choose a day", December 2026 with the 24th as today, needs `button`, `/r/calendar.json`, `npx shadcn@latest add https://library.tetsustudio.com/r/calendar.json`.

---

# Concept set

## a. Espécimen

**Idea.** A type founder shows the whole stock on one sheet, so that you compare cuts at a glance. Here the stock is 24 parts, and choosing a style prints the sheet again.

**Reference.** William Caslon's specimen sheet (`references.md`, 2A): columns of uneven width, sizes stepping down, the name small and centred above each sample.

**Navigation.** The sheet is the site. There is no menu: a small drawing of the same sheet, always at the lower right, shows where you are and takes you anywhere. Opened, it grows and the names appear in it.

**Home, 1440.** A sheet on the style's ground, inside a 28 px margin in the site's red. Head, across the sheet: "Tetsu library" at 88 px, the headline on one line, and at the right "Printed in `tetsu`, light", which is the style control. Then the parts without boxes, in columns of 3, 5 and 4 twelfths: `calendar`, `table` and `command` take the large spots, fields and choices pack around them, `label`, `skeleton` and `switch` close the columns. About two screens high. At the foot, as ornaments close the original: Start, the seven app shells as small plans, the four packages, license, GitHub and registry.

**Part open, 1440.** The sheet moves to `calendar`, which keeps its spot. The others fade back. A caption opens under it across its column: use, needs, the whole command in two lines, `Copy command` and the file link. Escape or a click outside closes it.

**Phone.** The sheet in one column, with small parts side by side where they fit. The small sheet becomes a 56 px button in the lower right corner that opens it at full width with the 24 names.

**Signature: the sheet in small.** Drawn from the real layout, each part as its bare outline in its real spot. What is on screen is filled with ink. It is index, position and scroll bar at once, and it can be learned because nothing on the sheet ever moves.

**Look.**
- Type: Libre Caslon Display for the head, Libre Caslon Text for names and captions. No style of the library uses them, so a caption is never mistaken for a sample.
- Color: the ground is the style's. The site adds one margin, the red of the primer that protects iron: `#8E3324` with `#F6EDEA` text (6.9:1); dark `#4A1C14` (12.4:1).
- Shape: no boxes and no rules between parts. Order comes from alignment and white space.
- Density: high, uneven on purpose. Motion: a new style is printed from top to bottom in 240 ms.

**Favors** job 2. **Costs** high: the composition is made by hand for 1440, 1024, 768 and 390, and the small drawing must come from it.

**Watch.** It is the direction where the style covers the most, so it depends on composition alone; test `chicle` against the red margin. Finding a part by name takes one step more than in d or f. No cream paper, stains or old ornaments.

---

## b. Despiece

**Idea.** People often know how a part looks and where it goes, but not its name. So the index is an app taken apart: you find the part in its place and pull it out. Today's demos already belong to two small apps, one of habits and one of projects; nothing has to be invented.

**Reference.** The tool shadow board (`references.md`, 2E), where each tool leaves its outline and a missing one shows; tweakcn, which judges a theme on whole screens; and from `plano`, only the numbered set of drawings. The exploded drawing of assembly leaflets is general knowledge, not a source opened for this file.

**Navigation.** Four steps, in the order an app is built: **1 Start, 2 Components, 3 App shell, 4 Packages**. They run down one page with very large numerals, and a small strip with the four numbers stays at the bottom. Inside step 2 you move by place.

**Home, 1440.** Step 1 is a low band: the theme command, the style line, and the style and light/dark controls. Step 2 fills the rest: two screens on the style's ground, 620 px each, pulled apart. Every part floats 16 to 40 px off its place, joined to it by a thin line, with its name on a yellow tag.
- **Habits**: `tabs` (Today, Week, Month), `toggle-group` (days), `checkbox` (Drink water), `progress`, `meter`, `number-field`, `radio-group` (Habit type), `textarea`, `calendar`, `drawer` (New habit).
- **Project**: `command`, `dropdown-menu`, `input-group`, `label` with `input` (Name), `select` (Role), `switch` (Email me when something changes), `table` (storage, mail), `skeleton` as the row still loading, `pagination`, `popover` (Deploy), `dialog` (Archive project), `toast` (Saved), and the `button` row.

"Put together" closes every gap and leaves two ordinary screens that work; "Take apart" opens them again.

**Part open, 1440.** `calendar` slides out to a white box at the right of its screen: name, use, "You also need: 1 `button`", the whole command, `Copy command`, the file link. Its place in Habits keeps a dashed outline, joined by a line to the box.

**Phone.** One app per screen with a switch between Habits and Project, parts stacked in the order of the app, tag above each. The open part and its box fill the screen, with the small dashed gap at the top to go back to its place.

**Signature: the part and its gap.** Always two things on screen: what you take and the hole it leaves. The gap answers "what is this for" without a paragraph. The tag is a button, and the part itself keeps working, so trying and choosing are never confused.

**Look.**
- Type: Overpass, from road signs, heavy in the numerals; Overpass Mono in commands.
- Color: the pale blue of a leaflet, `#DCE9F2`, ink `#16232E` (12.9:1), second text `#42586A` (6:1), tags `#FFD02E` with ink (10.9:1). Dark: `#13202B`, `#E4EEF5`, the same yellow.
- Shape: 2 px lines, square tags, one white box at a time.
- Density: medium. Motion: 280 ms to take apart or put together, 200 ms for a part to leave its place.

**Favors** job 3 and part of job 1. **Costs** the most: two composed scenes, lines that follow the layout at each width, and two states that must both work.

**Watch.** Someone who already knows the name wants to type: the browser's own search works because all names are visible, but there is no field. `label` and `skeleton` are small and need a clear tag. Do not add a revenue chart or people who do not exist. Do not draw a blueprint or toy bricks.

---

## c. Abanico

**Idea.** What this library has and others do not is the same part in 23 styles. A sample book does exactly that: you hold it, and pass the leaves with a thumb. The part stays still, the style passes.

**Reference.** The Takeo mini sample books (`references.md`, 2C): narrow leaves with the name on the lip, index pages first, one fixed caption for each sample. From `muda`, only the fixed subject.

**Navigation.** One row of 25 leaves fills the window: a front cover, the 23 styles, a back cover. Left and right change the style; a line of names inside the open leaf changes the part. The front cover holds Start; the back cover holds App shell, Packages, license, GitHub and registry.

**Home, 1440.** The window is divided into upright strips from top to bottom. Two covers of 56 px, 22 closed leaves of 32 px, one open leaf of 624 px. Each closed leaf has the real ground of its style and its id written upwards in its own letters and ink, with a small mark in its accent. The open leaf, `tetsu`: its name and description on top; the 24 parts below, stacked with room and scrolling inside the leaf; the 24 names in their six groups fixed at the foot.

**Part open, 1440.** `calendar` alone in the middle of the leaf `papel`, with its name marked at the foot, and one line under it: `calendar | needs button | /r/calendar.json`, the whole command and `Copy command`. Another leaf opens at the point where this one was, with the same part at the same height.

**Phone.** The open leaf takes the screen. The other leaves stand along the bottom as 44 px lips, seven whole and one clearly cut, and slide sideways. The names of the parts open from the caption.

**Signature: the strips.** The only screen in the ecosystem that shows the 23 styles at once, with their real colors and letters, before choosing. It is also the control: a leaf is a button, and the group is named `Style`. The light/dark button turns all the leaves at the same time.

**Look.**
- Type: Golos Text for captions and covers, plain on purpose; each lip in the heading font of its style.
- Color: covers `#F1F1EF` with `#141414` (16.3:1), second text `#5A5A58` (6.1:1); dark covers `#141414`. The site adds no color of its own: the 23 grounds are its color.
- Shape: full height, straight edges, no gaps, no shadows and no rounded leaves.
- Density: low in the leaf, many options at the edges. Motion: one leaf closes while the next opens, 220 ms, and the part does not move.

**Favors** job 2, and keeps job 1 to two steps. **Costs** medium-high: a color table read at build time from the tokens package, and the letters of 23 names (Google Fonts can send only the letters used).

**Watch.** Below 1200 px the closed leaves go down to 24 px; below 900 px the phone version starts. Drawer and toast use the window, not the leaf. The leaf is 624 px wide, enough for `table` and `command`, and too narrow for two parts side by side. Show one style in the open leaf, never two.

---

# Functional set

No metaphors, no invented gestures, nothing that needs explaining.

## d. Seis frases (the minimalist one)

**Idea.** The job is to find a name and take a command. So the home is only the names, large, in six sentences that say what each one is for.

**Reference.** The component index of shadcn/ui (`references.md`, 1): plain names scan fast, without previews. For taste, the apps of Mitch Koko: one action on screen, soft grey surfaces, large type.

**Navigation.** The sentences are the index. A name opens its part; the site name, Escape or the browser's back returns. A field above the sentences accepts typing from the start. No bar, no rail, no icons except light/dark.

**Home, 1440.** A 760 px column. Top line: "Tetsu library" at the left, the current style as one word, `tetsu`, and light/dark at the right. "Find a component", a soft grey field. Then, at 34 px:

> Press `button`, `dropdown-menu`, `command`.
> Write `label`, `input`, `input-group`, `textarea`, `number-field`.
> Choose `checkbox`, `switch`, `radio-group`, `toggle-group`, `select`, `calendar`.
> Open `dialog`, `drawer`, `popover`.
> Move `tabs`, `pagination`.
> Read `table`, `progress`, `meter`, `skeleton`, `toast`.

The verbs are grey, the names black. Below, small: Start, App shell, Packages, GitHub, Registry, each opening its own short page in the same column. Everything fits without scrolling.

**Part open, 1440.** The same column. `calendar` at 56 px and "Choose a day" in grey. The live part on one large rounded surface with the style's ground. One filled button: `Copy command`. The whole line below, small, then "Needs button" and the file link. At the foot, the previous and the next name of its sentence.

**Phone.** The same, with the sentences at 26 px and the button fixed at the bottom, full width.

**Signature: the sentence that answers.** While you type, the names that do not match fade and the ones that do stay dark, each in its place. Nothing is reordered and no list drops down. With one left, Enter opens it. On copying, the button fills and says "Copied".

**Style.** The word `papel` opens the 23 names in one large column over the page, and the arrow keys change the part behind it at once.

**Look.**
- Type: Reddit Sans alone, 500 and 600, in four sizes: 56, 34, 18 and 15. The command uses the system monospaced font.
- Color: ground `#E9E9EA`, surface `#F6F6F7`, ink `#1D1D1F` (13.9:1), second text `#5E5E63` (5.3:1), one accent `#2846C8` for the button and the chosen name (7.5:1 with white). Dark: `#1B1B1D`, `#EDEDEF`, accent `#A9B8FF` with dark text (9.6:1).
- Shape: surfaces told apart by tone, no lines, 28 px radius, full round button.
- Density: the lowest. Motion: 150 ms fades; the button presses to 0.98.

**Favors** job 1. **Costs** the least. **Watch.** Seeing all parts together in a style (job 2) is one by one here. If the owner values that, d needs one more page, "All", and stops being so small.

---

## e. Catálogo

**Idea.** A good shop already solved this: a few sections, things you recognize by looking, and a page for each with its variants beside the picture. Here the variants are the 23 styles.

**Reference.** Base UI (`references.md`, 1), for the order name, one line, live part before anything else. The everyday pattern is the product page of any online shop, with color swatches next to the photo; no shop was opened for this file.

**Navigation.** A top bar with the name, six words (Press, Write, Choose, Open, Move, Read), then Start, App shell and Packages, and light/dark. Each part has its page, with a link back to its group. On phones the six words are a row under the bar, clearly cut, and the rest goes under "More".

**Home, 1440.** Title "Components and tokens for every Tetsu app." at 40 px, and under it "Style: `tetsu`" with the row of swatches. Then six bands across the window, one per group, on the style's ground. Parts stand on the band at their real width, on a common base line, with no boxes around them. Under each band, a light rail with the label of each part exactly below it: name, use, and `Copy command`. A band takes two lines when it does not fit; it never scrolls sideways.

**Part open, 1440.** Two halves. Left, 60 %: the live part, centred on the style's ground, from bar to foot. Right: "Choose", `calendar` at 44 px, "Choose a day", the 23 swatches with "Style: `papel`", "Needs `button`, which installs with it", a full-width `Copy command`, the whole line, the file link. Below, "Also in Choose" with the other five.

**Phone.** Part on top, about 45 % of the height; name, swatches and command under it; the copy button stays at the bottom.

**Signature: the row of swatches.** 23 discs split in two, ground and accent of each style, with a ring on the chosen one and its id in words. Always the same row in the same order, on the home and beside each part, so trying a part in another style is one press and nobody needs to be told. The group is named `Style`, and each disc has its id as name.

**Look.**
- Type: Gantari alone, 700 for names and titles, 400 and 500 for the rest. Clear, a little friendly.
- Color: white, ink `#1B1719`, second text `#665E61` (6.3:1), rails `#F3EFF0`, and one cherry `#B0103A` for the copy button and the chosen section (7:1 with white). Dark: `#1A1517`, `#F3ECEE`, cherry turns `#FF9DB2` with dark text (9.7:1).
- Shape: 10 px radius on what you press; bands and halves are straight and reach the edges.
- Density: medium. Motion: only a 120 ms color change and the button's "Copied".

**Favors** job 1 for someone browsing, with job 2 on the same page. **Costs** medium. **Watch.** It becomes a stock shop if the bands turn into a grid of cards: keep the common base line, the real widths and the label rail. On phones the swatches take three rows of 44 px; show the first two and a clear "All 23".

---

## f. Renglones

**Idea.** For someone who comes ten times a day with the editor open: everything on one page, one line per part, the name at the left, the part working in the middle, the command at the right.

**Reference.** The Component Gallery (`references.md`, 1), for its ruled entries and its other names in italics; Radix Themes playground, for parts laid in rows with the control always next to the result.

**Navigation.** One page and one fixed bar. The field in the bar filters the rows. Next to it, the six groups, Start, App shell and Packages jump to their rows and mark where you are. The arrow keys move from row to row, and Enter copies.

**Home, 1440.** A 56 px petrol bar: "Tetsu library", the field "Name, or what you call it", the jumps, `‹ tetsu ›` and light/dark. Under it the table, from edge to edge, starting at once with `button`. Four columns: name with use and other names (280 px); the live part (660 px); needs (150 px); copy, with the end of the line, `r/button.json`, and `Copy command`. Rows are as high as their part: 64 px for a switch, 330 for the calendar. The column of live parts is one continuous strip of the style's ground, from the bar to the end of the page. Start, App shell and Packages are rows of the same table, in their own sections.

**Part open, 1440.** The user typed "month": the rows reduce to `calendar`, "also **month view**", with the match marked. The row opens: whole command, file link, `Copy command`. With `/#calendar` and no typing, the page stands at that row, marked in the same way, with its neighbours in view.

**Phone.** Each row becomes three lines: name and copy button, the live part across the whole width, other names. The bar keeps the field and the style; the jumps go in a row below it, clearly cut.

**Signature: the other name.** You type the word you use, "modal", and the row that answers is `dialog`, with "also modal" marked so that you see why. Every row prints its other names, so the page teaches the library's own words. If nothing matches: "No part called that. See all 24."

**Style.** `‹ tetsu ›` passes to the previous or next style without opening anything, and the id opens the list of 23. As the whole strip changes in one go, the page also serves job 2.

**Look.**
- Type: Spline Sans at 15 px, names at 20; Spline Sans Mono only for commands and file names.
- Color: ground `#F3F6F5`, ink `#0F1F1D` (15.7:1), second text `#4F6361` (5.9:1), petrol `#0B4F5E` for the bar with white text (9.2:1), and mint `#BFEAD9` for the match and the chosen row (13:1 with ink). Dark: `#0E1A1B`, `#E3ECEA`, bar `#0A3A45`.
- Shape: thin lines between rows only, square corners, 3 px on what you press.
- Density: the highest. Motion: none on filtering; the match appears at once.

**Favors** job 1, repeated. **Costs** low-medium: nearly all demos go in as they are. **Watch.** Do not turn the live column into 24 bordered boxes. Rows of very different height are part of the look. It is the plainest of the three to describe, so the strip and the other names have to be done well.

---

## Every feature has a place

| Feature | a Espécimen | b Despiece | c Abanico | d Seis frases | e Catálogo | f Renglones |
|---|---|---|---|---|---|---|
| 24 live demos | On the sheet | In the two screens | In the open leaf | One per page | On the bands and on their pages | One per row |
| Deep link `/#name` | Moves to it and opens its caption | Pulls it out | Holds it in the last style used | Opens its page | Opens its page | Stands at its row |
| Copy command, `Copied` | Caption | White box | Line under the part | The one button | Rail and part page | Each row |
| `/r/<name>.json` link | Caption | White box | Line under the part | Under the command | Part page | Open row |
| Style | "Printed in" on the head | Step 1, and a button in the bottom strip | The leaves | The word at the top | Swatches | `‹ ›` in the bar |
| Light/dark | Next to the style | Next to the style | Front of the row, always visible | Top | Bar | Bar |
| Start, 4 commands | Foot of the sheet | Step 1 | Front cover | Own short page | Own page | Rows |
| App shell: text, command, demo link | Seven small plans at the foot | Step 3, the Project screen beside the seven plans | Back cover | Own short page | A band and its page | Rows |
| Packages, 4 | Foot | Step 4 | Back cover | Own short page | A band without demos | Rows |
| style.tetsustudio.com link | Next to the style | Step 1 | Front cover | Style list | Next to the swatches | Style list |
| GitHub, license, registry | Last line | Last line | Back cover | Last line | Foot | Last row |
| Page not found | An empty sheet with the small one to choose from | A gap with no part | A blank leaf | "Nothing here." and the six sentences | "Not here" and the six sections | The empty filter message |

`/` stays one page in all six. The "pages" in d and e are views of `/` that follow the anchor, so today's links keep working; Start, App shell and Packages get anchors of their own.

**`/app-shell`** is the library's own block filling the window, so its shells are shown as they are. What each direction changes is the content of the sample page, which today is three lines: the shell and style controls and "Back to the library" in the site's frame, and real demos instead of blank space (b uses its Project screen, a its table and calendar, c to f the parts of the group Read). On phones the two pickers move out of the header to the page, so they no longer squeeze the brand.

## To settle after the choice

None of these blocks the samples. Each has a default.

1. **First visit in light.** Today it starts in `tetsu`, dark. A dark first screen is the look of every app of the ecosystem. Default taken here: start in `tetsu`, light; a saved choice still wins. Owner's yes needed.
2. **The five parts without a demo** (`combobox`, `date-picker`, `labeled-switch`, `skeleton-text`, `tooltip`). Default: not shown, as today. Recommended: add them; without them f's filter says "No part called that" for something the registry does have. It is new content. The same goes for the packages `feedback-widget` and `wiki`.
3. **Opening the demo with a shell already chosen.** The seven plans in a and b invite it, and `/app-shell` does not accept it. Default: all open the demo as today.
4. **Start commands stay fixed.** They do not follow the chosen style. If the owner wants the style line to follow it, it is a small change of behavior.
5. **Copy that is wrong today**: "14 styles" when there are 23, and the demo's "the styles that declare a shell set it too", which does not happen. Recommended: correct both.
6. **`vidrio` without its fonts, and nine requests that end in 404.** Not caused by the redesign. c makes the first one visible, because each lip uses the letters of its style.
7. **No logo mark.** The goals ask to keep it and the site has none. Default: the name in letters, and no new mark.
8. **A failed copy says nothing.** Default: as today. Recommended: say so and leave the line selected.

## Check that they differ

- **Main screen in grey.** a: uneven columns without boxes, inside a margin. b: two screens with parts floating around them. c: upright strips, one wide. d: a column of sentences and much empty space. e: six wide bands with a label rail. f: a full table under a dark bar. None has today's centred column with two columns of equal boxes.
- **Navigation.** Concept: a by a drawing of the page, b by place in an app, c by style. The three leave the current model, one long page with nothing to move by. Functional: d an index and a page, e sections and pages, f one page with a filter.
- **Swap test.** a, b, c and e's swatches need parts that exist in many styles. d is the closest to generic: the six verbs and their names are what makes it ours. f passes by its live strip and its other names. Watch d and f when reviewing the samples.
- **Against the other redesigns.** Checked against consola, events, hambre, microLearn, qr, vermut, workflows and write. The nearest are write's **Canto** and microLearn's **Argolla** to c, which also use edges: here the edges are full strips and carry the styles, not records. workflows' **Una lista** is near d: here the names run in sentences, and the part opens on its own page. No typeface is repeated.

## Limits of this file

Written from the baseline, the code and the screenshots; the site was not run and no website was opened. The contrast of every pair that gives a ratio was calculated. All nine font families are in the list Next.js carries for Google Fonts; none was tried on screen. How often each job happens is still a judgment, as `main-jobs.md` says. Widths and heights are estimates until the samples are drawn.
