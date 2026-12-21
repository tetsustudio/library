// Ships dist/styles.css: plain CSS (wiki- classes) that reads @tetsustudio/tokens variables.
import { copyFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const url = (p) => fileURLToPath(new URL(p, import.meta.url));
mkdirSync(url('../dist'), { recursive: true });
copyFileSync(url('../src/styles.css'), url('../dist/styles.css'));
