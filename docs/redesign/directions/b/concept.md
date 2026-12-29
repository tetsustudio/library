# b. Despiece

**Idea.** You often know how a part looks and where it goes, but not its name. So the index is an app taken apart: find the part in its place and pull it out.

**Navigation.** One page in the order an app is built: 1 Start, 2 Components, 3 App shell, 4 Packages. A dark strip fixed at the bottom holds the four numbers. Once Start is out of view, or a part is open, the strip also holds Style and light/dark. Inside step 2 you move by place. `/#calendar` opens a part directly.

**Layout, 1440.** A low band (theme, style line, gallery theme), then two 620 px apps, Habits and Project, with the numeral 2 and "Put together" fixed in the 120 px between them. The style is chosen inside the line you copy: `<html data-style="[tetsu]" class="[light]">`. With a part open, the other app slides aside and stays visible at the edge.
**Phone.** One app per screen with a switch. An open part fills the screen, with its dashed gap on top as the way back.

**Signature.** The part and its gap. Each part floats 16 to 40 px off a dashed hole cut through the app, joined to it by lines at the corners, as in an assembly leaflet. Taken out, it leaves the whole hole, which says what the part is for ("Choose a day"). The yellow tag selects; the part keeps working.

**Visual system.** Overpass 900 for numerals and names, Overpass Mono for commands. Ground #DCE9F2, ink #16232E, yellow #FFD02E only for what you can take, the current step and the main copy button. Dark: #13202B, #E4EEF5. 2 px lines, no radius, no shadows. The frame never reads the style's tokens; the parts read nothing else. Checked in `tetsu`, `papel` and `bloque` light, and `tetsu` dark.

**Main jobs.**
1. Install a part: see it, press its tag, copy. Two presses; the command is whole and names what comes with it.
2. See a style: both apps change at once, and "Put together" shows them as ordinary screens.
3. Set up an app: the four steps are the page, in order.

**Cost and risk.** The highest of the six.
- Two scenes composed by hand, for desktop and phone; a new part needs a place in one of them.
- `drawer`, `popover`, `dropdown-menu`, `dialog` and `toast` are drawn open, because closed they are five equal buttons. Popover accepts a container in UI SDK; the others are not checked. If the library cannot do it from `apps/site`, the trigger stays and the gap explains it.
- `button`, `toast` and `popover` moved within the scenes to balance the two heights.
- In the sample, parts are redrawn in CSS and 9 of the 23 styles are listed but disabled. Some second examples (such as the email `input-group`) are not drawn.

**Weakest point.** Someone who already knows the name has to look for it: there is no search field, and on a phone the part may be in the other app. All those lines also make the first look busy, and in `bloque` the tags stand out less because its ground is yellow too.
