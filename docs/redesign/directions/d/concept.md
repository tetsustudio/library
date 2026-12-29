# Direction d: Seis frases (functional, minimalist)

**Idea.** Someone comes to find a name and take a command. So the home is only the 24 names, large, inside six plain sentences that say what each is for: Press, Write, Choose, Open, Move, Read.

**Navigation.** The sentences are the index. A name opens its part at the same deep link as today (`/#calendar`). The site name (with a back arrow), Escape or the browser's back returns. A field above filters. Start, App shell, Packages and the outside links are small words at the bottom. The style's name opens the 23 names in one large column (not drawn). No bar, no rail.

**Layout.** One 760 px column that fits 1440x900 without scrolling. Home: one line of name, style and light/dark; one line of purpose; field; sentences. Part: name, live part on one large surface, one filled button, the whole command, previous and next. At 390 the name rows are 44 px high and the copy button is fixed at the bottom.

**Signature: the sentence that answers.** The field takes a name, what people call it or what they want it for: "modal" lights up `dialog`, "date" `calendar`. While you type, names that do not match fade and matches stay dark in their place; the count shows in the field. When one is left, or the name is exact, it turns blue and Enter opens it. Nothing moves and no list drops down. See `shots/extra-filter-*.png` and `shots/extra-one-left-*.png` and `shots/extra-other-name-*.png`.

**Visual system.** Reddit Sans alone, 500 and 600, four sizes (56, 34, 17, 15; on phones 44 and 25 for the two large ones). Tones #F6F6F7 and #E9E9EA, ink #1D1D1F, one accent #2846C8; dark #1B1B1D and #A9B8FF. No lines, 28 px radius, 150 ms fades, buttons press to 0.98. The site keeps this look in every style; only the live part changes.

**Main jobs**
1. Install a piece: type or click a name, then Copy command. Two actions, no scrolling.
2. See everything in a style: weakest here. The style control is on every screen, but parts are seen one at a time with previous and next.
3. Set up a new app: Start and App shell are one click away, as small words.

**Cost.** The lowest: one index, one part view, the existing demos moved one by one. New content: a short list of other names and uses.

**Risks**
- A style repaints the whole document today. To keep the site's look fixed, its chrome needs its own CSS variables, or the live part an iframe. Neither changes the token contract.
- The brief's single surface became two tones: a grey tray around the style's own ground. Without it, a near-white style disappears into the page.
- Faded names are under 4.5:1 on purpose, only while filtering. They leave the Tab order and return when the field is cleared.
- The sentences grow by hand: each new part needs a place in one.

**Weakest point.** Nobody sees the parts until they open one, so the home does not sell the library, and comparing a whole style takes many clicks.

**In this sample** only the two key screens, the filter, light/dark, copy and the calendar work. The calendar is a stand-in for the library's own, with a day already picked.
