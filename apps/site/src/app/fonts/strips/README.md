# Fonts of the strips

Each strip shows the name of its style in the heading font of that style. These files hold only the letters of the
23 names (`a-e g-i k-v z`), in one weight, so that the 20 families together weigh about 60 KB.

They were cut from Google Fonts and are used under the name `Lip <family>`, declared in `src/app/strips.css`. The other
name matters: with the real one, a file with few letters could hide the complete font that a style loads.

All of them are under the [SIL Open Font License 1.1](https://openfontlicense.org), with the copyright of their authors:

| File | Family | Weight |
|---|---|---|
| `anybody.woff2` | Anybody, width 115 % | 800 |
| `archivo.woff2` | Archivo | 500 |
| `archivo-black.woff2` | Archivo Black | 400 |
| `big-shoulders-display.woff2` | Big Shoulders Display | 800 |
| `bodoni-moda.woff2` | Bodoni Moda | 600 |
| `bricolage-grotesque.woff2` | Bricolage Grotesque | 700 |
| `fredoka.woff2` | Fredoka | 600 |
| `funnel-display.woff2` | Funnel Display | 500 |
| `geist.woff2` | Geist | 600 |
| `ibm-plex-sans.woff2` | IBM Plex Sans | 600 |
| `instrument-serif.woff2` | Instrument Serif | 400 |
| `inter.woff2` | Inter | 600 |
| `jetbrains-mono.woff2` | JetBrains Mono | 700 |
| `m-plus-rounded-1c.woff2` | M PLUS Rounded 1c | 900 |
| `manrope.woff2` | Manrope | 700 |
| `newsreader.woff2` | Newsreader | 500 |
| `nunito.woff2` | Nunito | 700 |
| `piazzolla.woff2` | Piazzolla | 500 |
| `plus-jakarta-sans.woff2` | Plus Jakarta Sans | 800 |
| `silkscreen.woff2` | Silkscreen | 400 |

A new style with other letters or another family needs its own file here and its line in `HEADINGS` of `scripts/strips.mjs`.
