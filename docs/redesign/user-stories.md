# User stories: Tetsu library site, style c "Abanico"

Written for the style the owner chose: **c, Abanico**, plus the search by other names from f, with the leaves in a fixed place.
Screens and rules are in [app-flow.md](app-flow.md).

The site has no sign-in, no permissions and no analytics, so a role here is a situation, not an account.
**How often, device and situation are assumptions** (from `main-jobs.md`). Everything else comes from the code.
Paths are relative to `apps/site/` unless they start with `README` or `packages/`.

| | Story | How often | Today | In Abanico |
|---|---|---|---|---|
| ★ **s1** | Install a component | Often | Scroll and look through up to 24 boxes, then copy | Name, copy: 2 presses |
| ★ **s2** | See the parts in a style | Sometimes | Each new style: scroll up, open a list, pick, scroll down | Each new style: 1 press, without moving |
| ★ **s3** | Set up a new app | Once per app | Two ends of a page 5.4 screens tall, then the demo | Front cover, back cover, then the demo |

## The three that matter most

### ★ s1. Install a component

**As an app developer, I want to find a component, try it and copy its command so that it is in my app.**

- **When:** several times per app being built, on a laptop, with editor and terminal beside the site.
- **Exists today:** 24 live demos (`src/components/showcase.tsx:81-362`), one command each (`:69`), "Copied" for 1.4 s (`src/components/copy-command.tsx:13-18`).

**Today, 1 screen, 3 steps**
1. Open `/`. The first component starts at 1,240 px on a laptop and 1,824 px on a phone.
2. Scroll and look for the box. The order is neither alphabetical nor grouped, and there is no index or search (`src/app/page.tsx:25-110`).
3. Try it, then press the 16x16 px copy icon. On a phone that icon is outside the screen.

**In Abanico, 1 screen, 2 steps**
1. Choose the name in the list at the foot of the open leaf, or type it. "modal" finds `dialog`, and Enter opens it.
2. Try it, then press `Copy command`, with the whole command written above it.

- If the part is already in view on the home, it is one press: `Copy command` in its caption.
- Phone: `Find a component`, the name, `Copy command`. Three presses, no scrolling to search.
- With a link such as `/#calendar`, only step 2 is left.

**Done when:** every one of the 24 parts opens by its name and by each of its other names, and the copied text is exactly today's line.

### ★ s2. See the parts in a style

**As the person who decides how an app looks, I want to see the same parts change from one style to another, in light and dark, so that I can choose the `data-style` to use.**

- **When:** for a new app or a restyle, on a laptop, with a quick check on a phone.
- **Exists today:** 23 styles and light/dark (`src/components/theme-picker.tsx:59-84`, `src/lib/styles.ts:5`), remembered in the browser (`theme-picker.tsx:51-57`).

**Today, 1 screen, 4 steps for each style after the first**
1. Scroll back to the top, because the picker scrolls away (`src/app/page.tsx:28-33`).
2. Open a plain list of 23 ids, with no color, letter or description.
3. Pick one.
4. Scroll down again to the part being compared.

**In Abanico, 1 screen, 1 step for each style**
1. Press a leaf, or use the arrow keys on the leaves. The part stays where it is, with what was typed or chosen in it, and the style passes under it.

- The 23 leaves show ground, letters and accent before choosing. Each keeps its place, so `papel` is always in the same spot.
- Works with one part open or with all 24 in the leaf, which keeps its scroll position.
- Light/dark is always in view on the front cover and turns all the leaves at once.
- Phone: one press on a lip. Seven are whole at a time, and the rest are reached by sliding the row.

**Done when:** changing style never moves the reader, closes the part or clears what was done in it, and the choice is still there after a reload.

### ★ s3. Set up a new app

**As a developer starting an app, I want the theme, the style line, a first component and a shell so that the app starts on the shared tokens and with a chosen structure.**

- **When:** once per app, on a laptop, in one sitting.
- **Exists today:** 4 Start commands (`src/app/page.tsx:50-67`), the shell command and demo link (`:92-103`), the demo with seven shells (`src/app/app-shell/page.tsx:34-101`).

**Today, 2 screens, 7 steps**
1. On `/`, copy the theme command.
2. Copy the style line.
3. Copy the first component, or the import line of a gallery theme.
4. Scroll to App shell, at 4,530 px of 4,865.
5. Copy the shell command.
6. Open the live demo. Its link is the 100th Tab stop.
7. Try shells in a list that must be opened each time (`src/app/app-shell/page.tsx:73-84`).

**In Abanico, 2 screens, the same 7 steps, without the long scroll in the middle**
1. Open `Start` on the front cover and copy the theme command.
2. Copy the style line.
3. Copy the first component, or the import line.
4. Open `App shell` on the back cover.
5. Copy the shell command.
6. Open the live demo.
7. Try the seven shells, all in sight, one press each.

**Done when:** the 5 lines of this job copy exactly as today, and the demo shows the seven shells with every navigation entry.

## Other stories

### App developer

**s4. As an app developer, I want to open one component from a link so that I land on it and not on a long page.**
Sometimes; laptop or phone; from a message, a review or a note. The 24 anchors exist (`src/components/showcase.tsx:61`), but nothing on the page shows them today. In Abanico the name of each part is its link, the address changes with it, and the browser's Back returns.

**s5. As an app developer, I want to install a package (tokens, data-grid, reader, editor) so that my app has the heavy pieces.**
Rarely; laptop. Four entries with description, npm link and command (`src/app/page.tsx:6-23`, `:69-85`). In Abanico: `Packages` on the back cover, then `Copy command`.

**s6. As an app developer, I want to read the registry file of a component so that I know what the command will add.**
Rarely; laptop, before installing. One `/r/<name>.json` link per demo (`src/components/showcase.tsx:64-66`). In Abanico it is beside the command of the open part, next to what the part needs, such as `needs button`. That fact is already in the registry (`scripts/registry.mjs:84`).

### Person who decides the look

**s7. As the person who decides the look, I want to use a gallery theme so that the app has a style made outside the library.**
Rarely; laptop. Link to style.tetsustudio.com (`src/app/page.tsx:43-45`) and a line to import (`:64`). In Abanico both are in Start.

**s8. As the person who decides the look, I want to find the style and mode I left so that I can go on comparing another day.**
Sometimes; laptop and phone. Saved as `library-style` and `library-mode`, applied before the page is drawn (`src/lib/styles.ts:7-24`). Unchanged. The open part is in the address and is not saved.

### Developer choosing a structure

**s9. As a developer choosing a structure, I want to move through a sample app in each shell and style so that I see how its navigation behaves.**
Once per app; laptop, then a phone, because the shells change on small screens. Sample app "Acme" with six entries (`src/app/app-shell/page.tsx:9-30`). Same page and address in Abanico; the controls move into the page, so on phones they stop squeezing the brand.

### Tool, without a screen

**s10. As the shadcn CLI or another Tetsu app, I want `/r/*.json` and `/themes/<id>.css` at the same addresses so that installs and themes keep working.**
Often, automatic. Open to any origin (`next.config.ts:5-14`), built by `scripts/registry.mjs` and `scripts/copy-themes.mjs`. The redesign does not touch them.

## Not a story, because the site does not do it today

- Finding `combobox`, `date-picker`, `labeled-switch`, `skeleton-text` or `tooltip`: in the registry, with no demo.
- Finding the packages `feedback-widget` and `wiki`: in `README.md:12-13`, not on the site.
- Opening the demo with a shell already chosen.
- Start lines that follow the chosen style.
- Being told that a copy failed.

They stay out. The ones that need the owner are in [app-flow.md](app-flow.md#questions-for-the-owner).
