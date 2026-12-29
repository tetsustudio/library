# a. Espécimen

Sample: `index.html` (home, `tetsu` light) and `index.html#calendar` (part open, `papel` light). Pressing `calendar` on the home opens it in the style in use; `Close` or Escape goes back. For checks: `?style=bloque`, `?dark`.

**Idea.** A type founder shows the whole stock on one sheet so cuts can be compared. Here the stock is the 24 live parts, and choosing a style prints the sheet again, top to bottom, in 240 ms.

**Navigation.** No menu. The sheet in small, at the lower right, goes to any part. Opened, it shows the 24 names plus Start, App shell and Packages. Pressing a name opens that part.

**Layout.** One sheet inside a red margin (28 px; 10 px on phones). Centred head, then columns of 3, 5 and 4 twelfths with names stepping down from 38 to 18 px. On phones, one column with small parts in pairs. A 180 px strip at the right is kept free on desktop so the small sheet never covers a part.

**Signature.** The sheet in small is measured from the real layout: outline when off screen, filled when on screen. On phones it is condensed to 17 rows, one per row of parts, because the real proportion would be unreadable at 56 px; opened, each row is 44 px.

**Visual system.** Libre Caslon Display for the name, Libre Caslon Text for the rest, JetBrains Mono only for commands. Ground and parts come from the style; the site adds only red `#8E3324` / `#F6EDEA` (dark `#4A1C14`). The caption of an open part is that red coming forward. No boxes or rules between parts.

**Main jobs**
1. Install: press the name, `Copy command`. Two presses, plus one if you look it up in the small sheet.
2. Judge a style: the style control is in the head, and moves beside the small sheet when the head scrolls away. All 24 parts change in their places.
3. Set up an app: Start, the seven shells and the packages close the sheet, and the small sheet links to them.

**Checked.** Copying, Escape, style change without movement, and all 24 captions clear of the edges and the small sheet at 390 and 1440. No sideways scroll at 390 or 360. Seen in `bloque`, `chicle` and `tetsu` dark.

**Limits of the sample.** Parts are plain copies of the registry ones with the real tokens. Dialog, drawer, popover, menu, select and toast buttons do nothing. Outside links and "Open the live demo" stay on the page.

**Cost and risk.** High. The composition is made by hand per width (only 1440 and phone are drawn here; 768 and 1024 are pending) and each new part means placing it again. Phone order differs from the desktop columns, so the keyboard order needs care. The caption covers the part below while open.

**Weakest point.** Finding a part by name: there is no search and the order is by size, so a newcomer must scan the sheet or open the small one. The faded parts are below reading contrast on purpose, and strong styles such as `chicle` compete with the red margin.
