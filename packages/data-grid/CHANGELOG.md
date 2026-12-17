# @tetsustudio/data-grid

## 0.3.0

### Minor Changes

- `DataTable` stacks its rows as label/value lines below 640px of its own width instead of scrolling sideways (`stack`, default on). Columns take an optional plain-text `label` for it. The table keeps its roles when CSS changes its display.

## 0.2.1

### Patch Changes

- The sheet keeps the editor open when Enter or Tab confirms a value that does not parse: the text stays and the error shows under the input (Glide closed the editor and dropped what was typed). Text, number and enum columns now use the library's own single-line text box (Shift+Enter no longer inserts a line break). The table view's search box is named by its placeholder.

## 0.2.0

### Minor Changes

- ce7a99a: Lock a table to its views, text ids and English defaults.
  
  - `DataView` takes `views` (`['table']`, `['sheet']` or both, the default). With one view the switch is not rendered, and a `view` outside the lock falls back to the first allowed one. `view` and `onViewChange` are now optional: without `view` the component keeps its own state.
  - Row, option, scope and presence user ids are `Id` (`string | number`), so uuid keys work. Multi-select values sort with `compareIds`.
  - **Breaking:** default text is English. The Spanish text the package shipped before is exported as `ES_TABLE_LABELS`, `ES_GRID_LABELS`, `ES_VIEW_LABELS`, `ES_GRID_MESSAGES` and `ES_CELL_MESSAGES`.
  - Cell validation text is configurable: `parseCellInput` and `planPaste` take a `CellMessages` (`GridLabels.cell` in the sheet and `GridMessages.cell` in the store).
  - **Breaking (types):** transport and realtime callbacks (`fetchAll`, `batch`, `delete`, `subscribe`) now receive `Id`; annotate their parameters as `Id` or narrow inside.

## 0.1.0

### Minor Changes

- First release: table and spreadsheet views (Glide Data Grid) for one data set, a DataView switch, and createGridStore with transport, realtime and notify adapters. Ported from chefdesk.
