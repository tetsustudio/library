# Progress: library.tetsustudio.com redesign

Rules: [design-brief.md](design-brief.md). Mockup: `approved/index.html` and `approved/shots/` (on disk, never committed).

Before a slice, read `git log`, `git status` and this file: the previous run may have finished part of it.
Tick a slice only after its checks were seen passing, and write its commits next to it.

## Slices

- [x] s1 Fixes that ship alone: loading and text (F1 to F7). Commits 6871caa, 71a9b33, 2087f74, b3b4804, 8be63c9, a4c936c, c837729. Evidence: 23 styles on both routes in a production build, no failed request; see Log
- [x] s2 Fixes that ship alone: parts, packages, copy and phone width (F8 to F11), base measurements, docs commit. Commits a88de9b, 3d32d34, 154fb62, eb61282, 3872278 and the docs commit. Evidence: 15 of 15 browser checks, 22 of 22 site tests; see Log
- [x] s3 Foundation: frame tokens, fonts, covers, strips, phone lips, views by address. Commit 836f72d. Evidence: 56 of 56 browser checks twice, 33 of 33 site tests; see Log
- [x] s4 All parts, one part and the finder. Commit 9464a8c. Evidence: the 29 parts open by every name and copy their exact command, 84 of 84 browser checks and 37 of 37 site tests; see Log
- [x] s5 Start, App shell and Packages covers, and Not found. Commit 87b6237. Evidence: every line of the three covers copies its exact text, an unknown address answers 404 inside the fan, 111 of 111 browser checks and 38 of 38 site tests; see Log
- [x] s6 Shell demo. Commit b159d37. Evidence: in the seven shells every entry opens and "Acme" is whole at eight sizes, 133 of 133 browser checks and 38 of 38 site tests; see Log
- [x] s7 Remove the old shell, full checks and defect report. Commit "chore(site): remove what the old page left and record the final checks". Evidence: 552 loads with a clean console, 133 of 133 browser checks, 38 of 38 site tests, F1 to F20 fixed; see Log

## Faults

State is one of: open, fixed (commit), not reproduced, pending (reason). Reproduce first, with a failing test when it can be deterministic.
Paths are relative to `apps/site/src/`.

| Id | Fault | Where | Slice | State |
|---|---|---|---|---|
| F1 | Nine styles ask for `/themes/<id>.css`, which does not exist (404) | `lib/styles.ts:21`, `components/theme-picker.tsx` | s1 | fixed (6871caa) |
| F2 | `vidrio` never loads its fonts. Also check that the font requests bring the weights each style uses | `components/theme-picker.tsx:24-26` | s1 | fixed (71a9b33) |
| F3 | "14 styles" in the tokens entry and in the page metadata; the list has 23 | `app/page.tsx:9`, `app/layout.tsx:18` | s1 | fixed (2087f74) |
| F4 | The shell demo says a style also sets the shell; it does not | `app/app-shell/page.tsx:91-94` | s1 | fixed (b3b4804) |
| F5 | The shell demo's title is the raw path, "home" | `app/app-shell/page.tsx:90` | s1 | fixed (8be63c9) |
| F6 | Choosing a style fails when browser storage is blocked | `components/theme-picker.tsx:46` | s1 | fixed (c837729) |
| F7 | `/favicon.ico` answers 404 on every visit | `app/layout.tsx` | s1 | fixed (a4c936c) |
| F8 | Components is 628 px wide on a 390 px phone; buttons and dialogs fall outside | `components/showcase.tsx:80` | s2 | fixed (a88de9b) |
| F9 | A failed copy says nothing | `components/copy-command.tsx:16` | s2 | fixed (3d32d34) |
| F10 | Five components have no demo: `combobox`, `date-picker`, `labeled-switch`, `skeleton-text`, `tooltip` | `components/showcase.tsx` | s2 | fixed (154fb62) |
| F11 | Two packages are not listed: `feedback-widget`, `wiki` | `app/page.tsx` | s2 | fixed (eb61282) |
| F12 | The style picker scrolls away and shows only ids | `app/page.tsx:28-33` | s3 | fixed (836f72d) |
| F13 | The home has no `main` landmark | `app/page.tsx:27` | s3 | fixed (836f72d) |
| F14 | No index and no search | `app/page.tsx` | s4 | fixed (9464a8c) |
| F15 | 23 of 33 commands are cut before the component's name | `components/copy-command.tsx:10` | s4, s5 | fixed (9464a8c the parts, 87b6237 the covers) |
| F16 | Copy buttons are 16 px and do not say what they copy | `components/copy-command.tsx:11-14` | s4, s5 | fixed (9464a8c the parts, 87b6237 the covers) |
| F17 | Not found is Next.js's own page, without a way back | no `app/not-found.tsx` | s5 | fixed (87b6237) |
| F18 | Footer links look like plain text | `app/page.tsx:105-108` | s5 | fixed (87b6237) |
| F19 | The shell demo is empty, so shells cannot be compared | `app/app-shell/page.tsx:89-98` | s6 | fixed (b159d37) |
| F20 | On a phone the demo's lists squeeze "Acme" to "Ac..." | `app/app-shell/page.tsx:68-86` | s6 | fixed (b159d37) |

None is pending and all of them were reproduced.

Two faults of the redesign itself, found in the critique and in the closing checks:

| Id | Fault | Where | State |
|---|---|---|---|
| R1 | On a phone, choosing `escritorio` moved the open part 15 px, and `consola` too at 375 px wide | `app/frame.css` | fixed (98dfca2) |
| R2 | A link pressed before React starts changed the address and not the view | `lib/view-store.ts` | fixed (981a1f1) |

Reported, not fixed (DSN-71): contrast inside parts (the text of the destructive button, the calendar's days of other months and today's date, and the
second text of some styles), the almost invisible `skeleton`, the 1.38:1 outlines of the default style, and the calendar's `h2`.
They live in `packages/` or `registry/`.

## Measurements

Filled by s2 before the first redesign commit, then by s3 and s7 (DSN-82).

Run `node test/browser/measure.mjs` in `apps/site` on a production build. Median of 5 first visits: 390x844, 1.6 Mbps, 150 ms, processor 4 times slower.

| Commit | Route | Transfer | Largest paint |
|---|---|---|---|
| eb61282, before the redesign | `/` | 702 KB in 23 requests (scripts 309, fonts 358) | 1.04 s (1.03 to 1.12) |
| eb61282, before the redesign | `/app-shell` | 610 KB in 21 requests (scripts 228, fonts 358) | 0.93 s (0.93 to 0.95) |
| s3, the frame | `/` | 648 KB in 39 requests (scripts 312, fonts 294) | 0.88 s (0.86 to 0.90) |
| s3, the frame | `/app-shell` | 484 KB in 17 requests (scripts 228, fonts 227) | 0.78 s (0.77 to 0.79) |
| s4, the parts | `/` | 653 KB in 40 requests (scripts 313, fonts 294) | 1.00 s (0.92 to 1.01) |
| s4, the parts | `/app-shell` | 485 KB in 18 requests (scripts 228, fonts 227) | 0.77 s (0.76 to 0.78) |
| s5, the covers | `/` | 654 KB in 41 requests (scripts 314, fonts 294) | 0.86 s (0.85 to 0.87) |
| s5, the covers | `/app-shell` | 496 KB in 21 requests (scripts 237, fonts 227) | 0.76 s (0.76 to 0.77) |
| s6, the shell demo | `/` | 655 KB in 41 requests (scripts 315, fonts 294) | 0.92 s (0.87 to 1.01) |
| s6, the shell demo | `/app-shell` | 571 KB in 41 requests (scripts 243, fonts 294) | 0.78 s (0.76 to 0.85) |
| s7, final | `/` | 655 KB in 41 requests (scripts 315, fonts 294) | 1.00 s (0.91 to 1.07) |
| s7, final | `/app-shell` | 571 KB in 41 requests (scripts 243, fonts 294) | 1.00 s (0.84 to 1.11) |
| 981a1f1, closing | `/` | 655 KB in 41 requests (scripts 315, fonts 294) | 0.96 s (0.87 to 1.03) |
| 981a1f1, closing | `/app-shell` | 572 KB in 41 requests (scripts 243, fonts 294) | 0.78 s (0.76 to 0.84) |

s3 makes more requests on `/`: the 20 small font files of the strips, one per family. The page still weighs 8 % less,
because only Golos Text and Inter are preloaded now, and it paints sooner. s6 brings the same 20 files to `/app-shell`, which weighs 6 % less than before the redesign.

The limits of 15 % are then 807 KB and 1.20 s for `/`, and 702 KB and 1.07 s for `/app-shell`. The machine was busy with other builds, so repeat a slow result before explaining it.

Against the base, `/` ends 7 % lighter and paints 4 % sooner, and `/app-shell` ends 6 % lighter and paints 8 % later. Both are under the limits.
The paint of s7 was measured once, on a machine with a load of about 10. s6 measured 0.78 s for `/app-shell` with the same weight.

## Log

### Base, commit f2bdd55 (before any change)

- `npm run build -w @tetsustudio/tokens`: passes. Site tests: 12 of 12. Site typecheck: passes. Site production build: passes, no warnings.
- Browser, production build, 23 saved styles on `/` and `/app-shell`: 57 problems. The nine styles of F1 got a 404 on both routes.

### s1, 2026-12-29

Each fault was reproduced on the base build and with a test that failed before its fix (`test/styles.test.mjs`, `test/pages.test.mjs`).

- F2 was wider than reported. Requests without a weight list brought only 400, so bold text was faked in `isla`, `lamina`, `dock`,
  `mosaico`, `revista`, `zen` and `escritorio`. `riel` asked for "Ibm Plex Sans", which failed, so it had no font of its own.
  `consola` needs no request: JetBrains Mono comes from the layout. The list is `STYLE_FONTS` in `src/lib/styles.ts`.
- F6 was worse than reported: with storage blocked the whole page was replaced by an error, not only the picker.
- After: 23 styles saved and picked, on both routes, with 0 failed requests and 0 console errors. `vidrio` shows Funnel Display and Funnel Sans.
  With storage blocked, picking `papel`, light and `zen` works on both routes with a clean console.
- Site tests 20 of 20 and site build pass; typecheck and tests of the whole repo pass. Nothing changed in `packages/` or `registry/`.

For the next slices:

- `test/pages.test.mjs` reads the HTML of the last `npm run build`. Build before running the tests, or they check an old page.
- s6 changes the sentence of the shell demo to "Pick another one above"; the test only pins its second half.
- `/favicon.ico` still answers 404 if someone opens it by hand. No page asks for it.
- A saved style that no longer exists still leaves the page without a style (DSN-56). s3 should make it `tetsu`.
- A screenshot taken right after `document.fonts.ready` can still show the fallback font. Wait a little before the shot.
- To report, in `packages/tokens/themes`: `musgo` asks for Piazzolla up to weight 500 and `papel` for Newsreader up to 500, while titles and
  strong text in the site use 600, so the browser fakes or lightens them.

### s2, 2026-12-29

Each fault was reproduced on the build of c837729 with the checks that are now in `test/browser/`: 14 of 15 failed, and the copy that works passed.
The two coverage tests in `test/pages.test.mjs` failed before F10 and F11, naming the five components and the two packages.

- F8: the page was 628 px wide at 390, as reported. The packages grid had the same fault waiting for a longer name, so it got the same fix.
- F9: the old button also left the error of the clipboard uncaught (seen in the code, not in a console). The note also appears without `navigator.clipboard`, as in a page without https.
- F10: the two buttons of `tooltip` have no `aria-label`; the component names them, and the check reads that name. They do nothing when pressed.
- After: no sideways scroll and a clean console on both routes in the 23 styles at 390x844 and 360x740, and in `tetsu` at 390x664, 1280x720 and 1366x657.
- Typecheck and tests of the whole repo pass, and so does the site build. The repo has no lint script. Nothing changed in `packages/` or `registry/`.

For the next slices:

- `npm run build && npm run test:browser` starts and stops its own server on port 3600 and stops if the port is taken. `PORT` and `CHROME` change the defaults.
  It is run by hand; CI does not run it. `test/browser/site.mjs` opens the site for new checks and for screenshots.
- Test phones with `isMobile`. In a narrow window without it the dialogs looked fine while they were off-screen on a phone.
- `[role=option]` also matches the lists of closed demos. Look inside the open layer, like `[data-slot=combobox-content]`.
- The coverage test finds the demos by `<section id="...">`, and the packages by `npm install` inside a `<code>`. s4 and s5 may change that markup: update how the test looks, not what it compares.
- s4 and s5 replace the copy button (F15, F16). Today a second failed copy leaves the first note on screen, which still says that its command is selected.

### s3, 2026-12-29

- The page is one fixed fan (`src/app/frame.css`): covers, 23 strips and the open leaf. Today's demos, commands, packages and links are all in it.
- `npm run strips` writes `src/app/strips.css` from the tokens package. The test fails if the file is old, or if a new style has no heading font.
- `src/lib/parts.ts` says what each address shows, `view-store.ts` changes the view, `style-store.ts` is the one style and mode for both routes,
  and `focus.ts` moves the focus. Nothing is unmounted when the view changes, so what was typed in a demo stays.
- Checked at the seven sizes of the plan and at 320x568, and by eye up to 2560 px, on a wide touch screen and on a phone lying down:
  no sideways scroll, no strip moves with any of the 23 styles, and strips are at least 44 px wide under 1144 px.
- Strip colors equal the computed tokens of all 23 styles in both modes. Screenshots compared with `home`, `home-dark`, `home-papel` and `small/home-*`:
  the frame matches. The captions, the finder and the covers still hold today's content; s4 and s5 change them.
- Bugs found and fixed on the way: the title of a part was wrong on a direct load, because the metadata of Next.js wrote over it; the fallback
  fonts of the strips downloaded five families for nothing; with the text at 200% a phone hid the open part and cut names.
- Style names in Inter look slightly wider than in the mockup, which used the Inter installed in the machine. The site uses the one it already served.
- Typecheck and tests of the whole repo pass, and so does the site build. The repo has no lint script. Nothing changed in `packages/` or `registry/`.

Tests changed because the design moved what they look for:

- `test/browser/home.test.mjs`: the tooltip check starts from the leaf, as the caption is now under the demo; the packages are looked for at `/#packages`.
- `test/styles.test.mjs`: the first visit is light. `readSaved` is gone, so reading a saved choice is checked through the script of the page head.

For the next slices:

- Text of the frame goes inside `.site`, with sizes in `calc(var(--site-rem) * n)`. Never `rem` or `px`: three styles change the root size.
- A view needs three things: its entry in `parts.ts`, an element with that `id`, and a `[data-view-title]` inside that takes the focus.
- Back closes an open layer by sending Escape to the document. A new kind of layer must close with Escape too; add it to `LAYERS` in `test/browser/frame.test.mjs`.
- Chrome drops the focus for some milliseconds on Back, after `popstate`. Read it in a check once settled.
- The caption (`Item` in `showcase.tsx`, `.caption` and `.command` in `frame.css`) is a bridge until s4, and `/app-shell` keeps its page and lists until s6.

### s4, 2026-12-29

- `src/lib/parts.ts` holds the six groups, the use and the other names of each part, and `findParts`. `finder.tsx` replaces `names.tsx`,
  `part.tsx` is the demo with its caption, and `copy-command.tsx` is the button with its three states.
- `test/browser/parts.test.mjs`: each part opens by its name and by every other name, and the 29 commands copied are the ones of the registry.
  "modal" finds dialog, "accordion" says there is nothing and offers `See all 29`, and no name moves while typing.
- In all the parts at 1440x900, 1366x657, 1280x720, 1144x720, 390x844, 390x664 and 360x740, and on calendar with the 23 styles too: the button, the file
  and the whole command are in sight, and so are all the names on a laptop. On a phone each name can be reached, and the last row in sight is cut by the middle.
- A failed copy shows and selects the command on the home and on a part, on each try. The seven layers open whole, and Escape closes only the top one.
- Screenshots compared by eye with the approved ones at 1440x900 and 390x844. They differ in the date of today, in Inter and serif style names a little
  wider or narrower (see s3), and in the layers of combobox, date-picker and tooltip, which the approved shots show open: the browser checks open the first two.
- The names panel hides what is under it, but the buttons of the demos hide with their own transition of 150 ms.
- Typecheck and tests of the whole repo pass, and so does the site build. Nothing changed in `packages/` or `registry/`.

Tests changed: `test/parts.test.mjs` has the new unit tests. `test/browser/frame.test.mjs` checks the same; its page opener and helpers moved to `site.mjs`.

For the next slices:

- `CommandLine` and `.line` already give the pages of the covers a whole command and a text button. s5 sets their final place.
- The route announcer of Next.js has `role="alert"` too: look for `.note` to count failed copies.

### s5, 2026-12-29

- `src/components/fan.tsx` is the frame (covers, strips, finder and the scripts before paint), `covers.tsx` holds the pages of Start, App shell and
  Packages, and `page.tsx` and `not-found.tsx` only fill the fan. In `frame.css`, `.wide` and `.alone .copy` share the full-width button of a part.
- `test/browser/covers.test.mjs` ran first on the build of s4: 17 of 27 failed. Now each cover opens by its address, by its links and with Back,
  each command is whole and copies the text of commit f2bdd55, and a failed copy says so on each line, at 1440x900, 390x844 and 390x664.
- Not found: status 404, its own title, 23 styles in light and dark at the six sizes, and seven ways out, by press, by search and without JavaScript.
  A strip there changes the style and stays, because there is nothing to go back to. A saved style and dark mode are there from the first paint.
- Bug found and fixed: with the list scrolled, a strip pressed on a cover came back to another place when the style changed the height of the parts.
- Screenshots compared with `start`, `copy-failed-start`, `app-shell`, `packages` and `not-found` at both sizes: the leaf is the same. What differs is the
  vertical text of the frame by a pixel or a few (see s3), the ground of the failed button on a phone, which the approved shot shows as if a mouse were
  over it, and MIT, which on a phone is now in line with its links.
- Typecheck and tests of the whole repo pass, and so does the site build. Nothing changed in `packages/` or `registry/`.

Tests changed:

- `test/browser/home.test.mjs` failed once in a full run: a toast spends its first frame above the window, and the check read it then. `assertInside`
  now waits until the box stops, with `settled`, which moved from `parts.test.mjs` to `site.mjs`. What it asserts is the same.
- `openPage` has `missing`, for an address whose own 404 is the only error allowed in the console.

For the next slices:

- Links to a view are now `/#calendar`, not `#calendar`, so they also work outside of `/`. `goTo` loads the page when it is not on `/`.
- `viewOf` only speaks of `/`. Any other address with this frame is `LOST`. The shell demo does not use the view store: if s6 does, look at `atHome`.

### s6, 2026-12-29

- `src/components/shell-demo.tsx` is the sample app with the band, `app/app-shell/page.tsx` only gives it a title and the script before paint, and
  `samples.tsx` has the four demos that are now in two places. `theme-picker.tsx` is gone. `frame.css` starts from the row of lips, and the strips of
  the laptop are the exception, so the fan on a phone and the band at any width share the same rules. The band measures itself, not the window.
- F19 and F20 are in the captures of `before/` (`app-shell-*`), taken before any change.
- Some shells put the content in another place of the tree, and React builds the band again there. The picker gives the focus back to the chosen shell;
  the content goes back to its top.
- A sidebar that opens beside the lips, or a phone that turns, could leave the chosen one out of sight. The strips now look at their own width, also on `/`.
- `test/browser/shell.test.mjs`: the seven shells with every entry, "More", the menus and the sidebar button; a style and a shell never change each other;
  a reload opens in `docked` with the saved style and mode; one Tab stop each, with a ring; the end of the content over the `dock` bar; text at 200 %.
- Screenshots compared by eye with `shell-docked`, `shell-dock` and `shell-topnav-dark` at both sizes. The band is the same. The rows of the table and the
  space over the bars are smaller, because they are the real parts. In `consola` the header of the block is 49 px and not 56 px.
- Typecheck and tests of the whole repo pass, and so does the site build. Nothing changed in `packages/` or `registry/`.

Tests changed: in `test/browser/frame.test.mjs`, the check of the controls of `/app-shell` presses the radio buttons instead of the two lists.

To report, not fixed: `recto`, `consola` and `escritorio` make the header and the sidebar of the block smaller, so the band goes up by 3.5 to 7 px, and its lips
move up to 2 px sideways in `docked`, when one of them is chosen (measured in `recto` and `consola`). The block sizes them in `rem` and is not edited. The menu
button of the block is 36 px on a phone.

### s7, 2026-12-29

- Little was left of the old page: s3 to s6 had already removed the picker, the boxes and the copy row. Removed now: the `pre` rule of `globals.css`,
  because no page has a `pre`, and the `export` of four names that only their own file uses. A search of exports, imports, files, classes and variables found nothing else.
- `git diff f2bdd55 -- packages apps/site/registry .github apps/site/test/registry.test.mjs package-lock.json` is empty.
  `/r/*.json` (33) and `/themes/*.css` (14) have the same content as a registry build of f2bdd55. That build used today's compiled tokens; their source has no change.
- 23 styles, light and dark, `/` and `/app-shell`, at the six sizes, with the real fonts: 552 loads, 0 console errors or warnings, 0 failed requests and
  0 sideways scroll.
- The three main jobs were walked with the keyboard alone at 1440x900, 1366x657 and 1280x720, and with taps at 390x844, 390x664 and 360x740.
  The mouse is covered by the clicks of the browser checks.
- Text at 200 %, blocked storage and no JavaScript pass in the browser checks, and text at 200 % and no JavaScript were also looked at in screenshots at 1440x900 and 390x844.
  With reduced motion, choosing a style only fades colors; the height of the strips and the entry of the leaf do not move.
- The 27 approved screens were compared by eye at 1440x900 and 390x844, and `home` and `part-calendar` at 1366x657, 1280x720 and 390x664.
  They match, with the differences already written in s3 to s6. New screenshots are in `after/`, next to `before/`, on disk only.
- 16 screens and states of `before/` were put beside the new ones at both sizes: every command, link, text and layer that was there is still there.
- Typecheck and tests of the whole repo pass, and so does the site build. No test changed.

To report, not fixed: the weights of `musgo` and `papel` (see s1), the block sizes of `recto`, `consola` and `escritorio` (see s6), the 36 px menu button
of the block on a phone, and `/favicon.ico`, which answers 404 if opened by hand. No real phone was used.

### Closing, 2026-12-29

- Critique of 5119c5a: fidelity 9, use and accessibility 10, regressions 10. No blockers and one major, R1, fixed here with the rule the mockup already had.
- R2 made one browser check fail once under load: it changed the address before the page had started. The check was right. The new ones hold the scripts
  back to reproduce it every time.
- On 981a1f1: typecheck, build and tests of the whole repo pass, and the browser checks are 143 of 143. The critics did not score these two fixes.
- `after/` was taken again on 981a1f1. Report for the owner: [report.md](report.md), and `report.html` with the screenshots. `DESIGN.md` describes the site as it is now.
