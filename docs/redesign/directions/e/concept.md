# e. Catálogo (functional)

**Idea.** A shop for parts: six sections, parts recognized by looking, one page per part with its variants beside it. The variants are the 23 styles.

**Navigation.** Top bar: name, Actions, Fields, Choices, Overlays, Navigation, Display, then Start, App shell, Packages and light/dark. A part page links back to its section and shows "Also in Choices" below. On phones the six words fill a row under the bar and the rest is under "More".

**Layout.**
- Home: title, row of swatches, then six bands across the window on the style's ground. Parts stand on one base line, without boxes. A rail below holds name, use and `Copy command`. Bands take two lines when needed (Choices) and never scroll sideways.
- Part: live part on 60 %; on the right name, use, swatches, needs, copy button, whole line and file link. On phones the part is on top and the copy button stays at the bottom.

**Signature.** The row of swatches: 23 discs, half ground and half accent, a ring on the chosen one and its id in words. Same order on the home and beside every part. Pressing one repaints every part; the frame does not change.

**Visual system.** Gantari 400, 500, 700. White, ink `#1B1719`, second text `#665E61`, rails `#F3EFF0`, cherry `#B0103A` for copying, the chosen section and the way back. Dark: `#1A1517`, cherry `#FF9DB2`. 10 px radius on what you press, straight bands. 120 ms color change and "Copied", nothing else.

**Main jobs.**
1. Install a part: section word, look, `Copy command`; two presses from the home, one once the band is in sight.
2. See everything in a style: one press on a swatch. Good on a part page; on the home the row scrolls away with the title.
3. Set up an app: Start, App shell and Packages are plain words in the bar. This sample does not draw them.

**Cost and risk.** Medium. The 24 demos move into a list with group, use and needs; each needs its own page view that still answers to `/#name`. The frame needs its own `--site-*` colors and must resist the styles that change headings and root size. Risk: it turns into a stock shop if the bands become cards.

**Changed from the plan.** All 23 swatches show on phones (three rows), not two rows and "All 23", because `tetsu` would be hidden. The six sections are nouns, because "Open" or "Move" in a menu read as commands; on phones their row scrolls, with the fifth word clearly cut. `command` moved to Overlays, so the first band has no hole.

**Sample notes.** Demos are redrawn in HTML with the real tokens of the 23 styles, not the library code. Open the second screen from `calendar`, in Choices. It starts in `papel` until a swatch is pressed. Overlays do not open.

**Weakest point.** Tall parts (command, calendar) leave empty ground above their neighbors, and Overlays shows three plain buttons, so those parts are not recognized by looking.
