# c. Abanico (concept)

**Idea.** What only this library has is the same part in 23 styles. As in a paper sample book, the part stays still and the style passes under it.

**Navigation.** One row of 25 leaves: front cover (name, light/dark, Start), 23 styles, back cover (App shell, Packages, GitHub).
- A leaf changes the style, with a press or the arrow keys. The 24 names at the foot change the part. `All parts` returns to the home.
- Phone: name, Start and light/dark on top; `Find a component` opens the names; the styles are lips along the bottom, seven whole and one cut.

**Layout.** 1440: covers 56 px, 22 closed leaves of 32 px, open leaf 624 px in the exact middle.
- Home: the 24 parts in one column, each on the ground of the style, with a paper band below it: name, use, `Copy command`.
- Part: alone in the leaf; below, what it needs, the whole command and a full-width `Copy command`.

**Signature.** The leaves: real ground, id in the heading font of the style, and a mark with its accent and its button corners. Each one is also the button that picks that style.

**Visual system.** Golos Text for the site, commands included; no monospaced type outside the parts. Covers and captions `#F1F1EF` / `#141414`, reversed in dark. No color of its own. Straight edges, hairlines between leaves, no shadows. 220 ms, off with reduced motion.

**Main jobs**
1. Install a part: name, then `Copy command`; from the home, one press if the part is in view.
2. See everything in a style: one press, from any part, with all 23 in sight on desktop.
3. Set up an app: Start on the front cover, App shell and Packages on the back one. Not drawn here.

**Decisions to know.** To keep the part still, the row turns like a ring: the open leaf is always in the middle and `bloque` follows `zen`. On the phone the lips keep a fixed order, and the open one stands taller instead of leaving the row.

**Cost and risk: medium-high.** Color table from the tokens package at build time; a 23-name font subset (about 85 KB as embedded here); a separate phone version; new tests for style, focus and anchors. The site puts styles on `<html>`, so closed leaves need site-only colors, as the token contract cannot change.

**Weakest point.** Names on the leaves read sideways, and each leaf moves when another opens, so nobody learns where `papel` is. On the phone only a third of the styles show at once. `consola`, `escritorio` and `recto` draw parts smaller, so there the part changes size, not place.

**Sample limits.** Parts are HTML copies on the real tokens; menus, dialogs, drawers and toasts do not open. Start, App shell, Packages, GitHub and `/r/` do nothing.
