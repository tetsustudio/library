# Direction f: Renglones (functional)

**Idea.** The whole library as one ruled list: a line per part, for someone who comes back many times a day with the editor open.

**Navigation.** One page and one fixed bar: filter, jumps to six groups (Buttons, Fields, Choices, Overlays, Navigation, Display), Start, App shell, Packages, previous/next style with a direct list of the 23, light/dark. Up and Down move between the Copy buttons, so Enter copies by itself; in the filter, Enter copies the first match. `/#name` opens that row.

**Layout.** Four columns from edge to edge: name (280), live part (660), needs (150), install (350 at 1440). The bar follows the same columns. Rows are as high as their part. Each group's head line stays under the bar and repeats the style in use. The live column is one strip of the style's own ground. An open row has 3 px rules and the whole command. On phones: name and Copy, other names, part; open, the command sits right under the part.

**Signature.** The other name. Every row prints what else people call it ("also modal, popup, alert"). Type "modal" and `dialog` answers, with the word marked in mint.

**Visual system.** Spline Sans 15, names 20; Spline Sans Mono only for commands and files. Ground #F3F6F5, ink #0F1F1D, petrol #0B4F5E, mint #BFEAD9 for the match and the current group; dark #0E1A1B with bar #0A3A45. Thin rules, square corners, 3 px on what you press. No motion on filtering. The site uses its own variables in px, so no style can repaint it.

**Main jobs.**
1. Install a piece: type a word, press Enter. Or read down, try the part, press Copy on the same line.
2. See everything in a style: the arrows change the whole strip and the row you are reading stays in place.
3. Set up a new app: weakest here. Start, App shell and Packages are links in the bar and would be more rows below the parts.

**Cost: low-medium.** The demos go in as they are. New: the filter, the arrow keys, a list of uses and other names to write and maintain, and "needs" read from the built registry.

**Risks.** Site chrome must be isolated from the tokens (styles restyle every h2 and h3 and change the root font size). Light papel is close to the site ground, so the strip shows less. Other names must not claim parts that exist but have no demo (`combobox`, `date-picker`).

**Weakest point.** The first visit gets no welcome: the headline is only for screen readers here and would be seen in Start. It reads as a tool, not a showcase, and overlays look like a lone button until pressed.

**About the sample.** All 23 styles run on the real token CSS; the parts are redrawn from the registry classes. Overlay and toast buttons, Start, App shell, Packages and file links do nothing. It opens in light, as asked; the site opens in dark today. Library parts keep their own size, some under 44 px on phones.
