# @tetsustudio/tokens

## 0.3.1

### Patch Changes

- Fix contrast in three of the new styles: escritorio's secondary text reaches AA on its light background (muted mix 78% → 85%), and the off switch thumb shows on its track in consola (light) and revista (both modes). Adds tests for secondary text and the off thumb across every palette.

## 0.3.0

### Minor Changes

- Add ten styles: `isla`, `lamina`, `riel`, `dock`, `chicle`, `consola`, `revista`, `mosaico`, `zen` and `escritorio`, each with a default light and dark palette that passes AA and a block in `styles.css` (radius, shapes, borders, fonts). `VisualStyle` gets an optional `shell` field with the app structure the style uses by default, read through `styleShell()` (`docked` when missing), and the package exports `SHELL_IDS`, `ShellId` and `isShellId` (`docked`, `floating`, `inset`, `bare`, `rail`, `dock`, `topnav`). The seven existing styles use `docked`. Optional `--shell-header`, `--shell-header-foreground`, `--shell-active` and `--shell-active-foreground` variables (set by chicle, isla, riel and escritorio) let an app shell paint its header band and active nav item.

## 0.2.1

### Patch Changes

- Publish through npm trusted publishing (OIDC) with provenance.

## 0.2.0

### Minor Changes

- Ship the style gallery themes (14) under @tetsustudio/tokens/themes/<id>.css and export GALLERY_THEMES.

## 0.1.0

### Minor Changes

- 3bfc3dd: First release: token contract, seven visual styles with palettes, Tailwind v4 mapping and theme validator.
