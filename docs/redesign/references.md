# References: Tetsu library site (`apps/site`)

What could give library.tetsustudio.com a look of its own. Seen on 2026-12-24.
"Seen" is what the page or image showed; "Could become" is a proposal for this site.
Product notes come from the first screen at 1440x900 plus the page text; nothing was clicked, so menus, search and phone layouts were not checked.

## What makes this app particular

- It is a catalogue of small working parts (24 live demos, 32 registry items, 4 packages listed) and a place to try **the same parts in 23 styles**. The second half is the rare one, and today it is a small select in the header.
- Tetsu means iron. The app is closer to a hardware counter or a type foundry than to a manual.
- Today: one centred column, a headline, then a two-column grid of identical bordered cards. There is no index or search (`before/home-01-top-1440.png`, `before/home-05-components-1440.png`).

**Two facts that limit any direction**

1. Every style repaints the whole site, because tokens hang from `html[data-style]`. Color, radius and font will change under the design, so the site's identity has to live in **structure, proportion, order and the signature component**. It must still be recognisable in `bloque`, `papel` and `tetsu`.
2. For the same reason, one document can show only one style at a time. A side-by-side view of real components in several styles needs one iframe per style, or a change to the token contract, which is out of scope. Prefer one style at a time with a fast, visible switch; use iframes only for two or three at once, and measure them.

## 1. Products of the same domain

### shadcn/ui: https://ui.shadcn.com/docs/components
- **Seen:** top bar with eight links, search, GitHub count and theme toggle; left sidebar with section and component lists; "On this page" on the right. The index is about 60 plain names in three columns, A to Z, with no preview or description.
- **Works:** names alone scan fast. "Copy Page" serves people working with agents.
- **Cliche:** the three-column docs shell. It is the default this site must not fall into.

### Radix Themes playground: https://www.radix-ui.com/themes/playground
- **Seen:** no sidebar. One long page, A to Z, each component laid straight on the ground without a card, in rows of size, variant and state. A floating Theme panel (accent, gray, appearance, radius, scaling) stays over it and ends in "Copy Theme".
- **Works:** closest to our job 2. The control stays next to the result, and the matrix shows range without prose.
- **Cliche:** the floating settings panel with color dots. It also covers content.

### The Component Gallery: https://component.gallery/components/
- **Seen:** ruled paper-like page, condensed serif, header split into ruled cells. Four columns of entries: line drawing, name, example count, aliases in italics, one-line description. Sort by name or count.
- **Works:** the one with a face of its own, and it comes from ruled structure and type. **Aliases** help people who know the part by another name.
- **Cliche:** pale grid fading behind a big centred title; drawings stand in for the real thing, which we can show live.

### Base UI: https://base-ui.com/react/components/accordion
- **Seen:** sidebar, article and page contents. Order: name, one line, "View as Markdown", "View source", demo, code, anatomy, examples, API tables.
- **Works:** the live demo comes before any explanation, and the page has a plain-text twin.
- **Cliche:** same shell again; demo box joined to a code box with file tabs.

### tweakcn: https://tweakcn.com/editor/theme
- **Seen:** editor layout: token controls on the left, preview on the right with tabs (Custom, Cards, Dashboard, Application, Marketing).
- **Works:** judges a theme on whole screens, which says more than loose buttons.
- **Cliche:** the invented revenue dashboard and sign-up card as proof.

**Open space:** four of the five sort by alphabet and three put their list or controls in a left column. None of the first screens lets you hold one part still and move through styles as the main gesture. That is this library's own strength.

## 2. References from outside software

### A. Type founder's specimen sheet
Source: https://commons.wikimedia.org/wiki/File:A_Specimen_by_William_Caslon.jpg
- **Seen:** one sheet holds the whole stock. A spaced title and the maker's address on top, four columns, sizes stepping down from huge capitals to tiny text. The name of each cut sits small and centred above its sample, the same Latin phrase repeats so cuts can be compared, and ornaments close the foot.
- **Could become:** the home as **one sheet with every component on it**, unboxed, in columns of uneven width. Large pieces (calendar, table, command) take the big spots and small ones pack in below. Name above, sample below. The same sample words everywhere ("Save", "Ada Lovelace") make styles comparable. The foot holds registry, license and GitHub.
- **Gesture:** changing style "reprints" the sheet; positions never move.

### B. Hardware salesman's sample board
Source: https://www.thepreservationstation.com/?p=529782
- **Seen:** a real lock plate and knob screwed to a narrow polished board, 3 1/2 by 12 inches, with the maker's small plate at the top. The part is real and can be handled.
- **Could become:** the signature component, a **sample board**: a tall narrow panel with a name plate on top, the live part mounted in the middle at true size, and the install command at the foot where the order code goes. Boards stand side by side on a rail that moves sideways, so home is a counter and not a grid.
- **Watch:** take the proportion and the mounting. No wood texture or drawn screws.

### C. Takeo mini paper sample book
Source: https://2014.takeo.co.jp/en/finder/minisamplebooks/
- **Seen (from the page text):** front and spine carry the brands included, texture, number and type; index pages come first; each sample carries an item code and one fixed caption, "Product name | color | size / grain / weight".
- **Could become:** the **style switch as a fan of 23 narrow leaves** along one edge, each with its name on the lip, in place of the select. And a fixed one-line caption for every part: `name | kind | needs`, with "needs" read from the registry dependencies.
- **Gesture:** run along the edge to flip styles, with arrow keys too. On a phone it is a bottom strip whose last visible leaf is clearly cut.
- **Watch:** the leaves can show only name and mode unless their colors come from the tokens package.

### D. Gerstner's morphological box ("Designing Programmes")
Source: https://openlab.citytech.cuny.edu/langecomd3504sp2021/files/2018/10/Gerstner_DesigningProgrammes-1.pdf (second page)
- **Seen:** four ruled tables, a to d. Parameters at the left of a heavy vertical line, numbered options to the right, empty cells left empty. A solution is one choice per row, written as a code such as "a 11".
- **Could become:** the **setup of a new app as one ruled table**: rows Style, Mode, Shell, First parts; options across; one choice per row. The three commands under it are the reading of the table. It replaces the numbered list and gives the seven shells a place next to style.
- **Watch:** needs small new behavior (commands that follow the choice). The brief must say so and the current fixed commands must remain the starting state.

### E. Tool shadow board
Source: https://hackaday.com/2022/06/21/no-tool-left-behind-with-the-help-of-homemade-shadow-boards
- **Seen:** each tool has a cut outline, grouped by logic and packed to fit the board, so a missing tool shows at a glance.
- **Could become:** the **navigation as a small wall of outlines**: every part drawn as its bare silhouette (pill, field, box with tick, month grid), grouped by what you do with it: press, write, choose, open, read. It is index and position marker at once; the part on screen is filled in.
- **Watch:** outlines need the name in text and as accessible name. Five parts have no demo today (`combobox`, `date-picker`, `labeled-switch`, `skeleton-text`, `tooltip`), so an honest wall would show empty places. Adding them is the owner's decision.

## 3. Candidates from the style gallery

Source: https://style.tetsustudio.com/api/styles.json (22 styles, read through `useFor` and `avoidFor`).
Take structure and habits. The colors already reach the site through the style switch, so copying a palette adds nothing. No WebGL: the avoid lists tie it to slow loading, and this is a page people consult.

| Style | Why it fits | What it warns against | Take |
| --- | --- | --- | --- |
| `recto` | Technical products, density | Soft consumer apps | Zero radius, hairlines, mono only for table headings and codes. Base for a functional direction. |
| `vidrio` | Developer tools, SDKs, CLIs | Warm or illustrated brands | A visible 12-column grid with registration marks that really aligns parts. Leave the glass and the cobalt. |
| `plano` | Precision; a set of drawings as navigation | Products with no physical object, "pure SaaS" | Sheet numbers, a title block at the foot, weight of line for importance. Conflict: the avoid list fits us, so use the idea, never the blueprint look. |
| `colofon` | A typographic index with real specs | Data-heavy pages, light corporate brands | Running head and page number in place of a nav bar; spec rows; a true colophon as footer. |
| `papel` | Documentation is in its use list | Technical developer tools | Long text measure and quiet hierarchy for the minimalist direction. |
| `original` | Content carries the identity, chrome stays out | Pages needing a strong visual idea | One rule only: scarce accent. It is the boilerplate look, so it cannot be the base. |
| `tetsu` | Tetsu Studio pages, service catalogues | Documentation sites | The iron idea and the existing brand. Its scroll scene is ruled out by its own avoid list. |
| `muda` | None (fashion shops) | Software and documentation | One idea only: a fixed subject whose halves are swiped apart. Here, the part stays and the style slides past. |

Discarded because their use or avoid lists point elsewhere: `acta`, `brasa`, `caramelo`, `chicle`, `hambre`, `laca`, `magnesio`, `mosto`, `musgo`, `ochava`, `origami`, `ramo`, `resalto`. `bloque` is kept only as a stress test: heavy borders and offset shadows break any layout that depends on thin lines.

## 4. Habits to avoid

What makes the boilerplate apps, and most component sites, look alike:

1. **The docs shell**: sidebar, article, "On this page". Also the boilerplate shell: sidebar plus top bar.
2. **The equal card grid**: one bordered, rounded box per item, title left, link right, whatever the size of the content. A calendar and a switch should not get the same space.
3. **The landing opening**: big claim, grey paragraph, then content. Here the first screen should already show parts working.
4. **The style switch hidden in a select** in the top right corner next to a sun icon. It is the main show.
5. **Inter on near-black with one orange accent**, or any fix that is only a new palette or font. In this app the style switch would erase it.
6. **A command bar under every item**, repeated 24 times and cut with an ellipsis. The prefix never changes; show the part name and copy the full line.
7. **Alphabet as the only order.** People arrive with a task ("let them choose one") more often than with a name.
8. **Developer-tool props**: terminal window with three dots, faded grid behind a title, glowing gradient, bento tiles, uppercase mono labels over every heading.
9. **Fake proof**: revenue cards, invented people counts. Use the real parts, versions and dependencies.
10. **Literal costume**: wood grain, screws, paper noise. The outside references give proportion, order and gesture only.

## 5. Seeds for the six directions

Different structures, for the next stage to accept or replace.

| Kind | Seed | Main screen | Navigation | Signature |
| --- | --- | --- | --- | --- |
| Concept | Specimen sheet (A) | Everything on one composed sheet | The sheet itself | Same words "reprinted" per style |
| Concept | Sample counter (B) | Rail of tall boards, sideways | Along the rail | The mounted board |
| Concept | Swatch book (C) | One part, full screen | Fan of styles on one edge, parts on the other | The fan |
| Functional | Tool wall (E) | Outline wall fixed, part beside it | Wall grouped by task | The filled outline |
| Functional | Programme table (D) | Choices table with live result | Rows of the table | Line of choices that reads as a command |
| Functional, minimalist | Plain index (`papel`, shadcn names) | One column of names; the open one shows its live part in place | The list, filter by typing | A line that opens into the part |

Checks for every seed: the look survives `bloque`, `papel` and `tetsu`, light and dark; `/#button` and the other ids still land on the part; phone layout has no hidden sideways content without a visible cut; no change to `packages/*`, `apps/site/registry` or `/r/*`.
