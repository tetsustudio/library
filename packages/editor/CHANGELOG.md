# @tetsustudio/editor

## 0.2.0

### Minor Changes

- 5625f15: `EditorToolbar` shows table buttons while the cursor is in a table: add a row below, add a column to the right, delete the row and delete the column. The header row, the last body row and the last column cannot be deleted. New labels: `addRowBelow`, `addColumnRight`, `deleteRow`, `deleteColumn` (also in `esLabels`).

## 0.1.0

### Minor Changes

- First release of `@tetsustudio/editor`, extracted from forge: `CollaborativeEditor` (Milkdown on a Y.Doc and awareness the app provides), `MarkdownEditor`, `PlainTextEditor`, `EditorToolbar`, `SearchBar`, `SpellcheckSettings` and `ImageLightbox`, with `uploadImage`, `storage`, `dictionaryBaseUrl` and `labels` adapters (English defaults, `esLabels`), the `tetsu-editor-dictionaries` bin, and a headless `@tetsustudio/editor/server` entry for the schema, markdown codec and Y.Doc helpers.
