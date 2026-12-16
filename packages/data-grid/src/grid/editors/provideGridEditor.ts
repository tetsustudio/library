import type { GridCell, ProvideEditorCallback } from '@glideapps/glide-data-grid';
import type { GridColumnDef } from '../../model/gridModel.js';
import { makeDateEditor } from './DateEditor.js';
import { makeMultiSelectEditor } from './MultiSelectEditor.js';
import { makeSelectEditor } from './SelectEditor.js';
import { makeTextEditor } from './TextEditor.js';

type Provided = ReturnType<ProvideEditorCallback<GridCell>>;

/**
 * One editor per editable column: text, number and enum get a text box that keeps an invalid
 * value open instead of committing it; date, select and multi their own. Built once per column
 * list: a new component identity would remount an open editor and drop what was typed.
 */
export const buildColumnEditors = (columns: GridColumnDef[]): Provided[] =>
    columns.map((col): Provided => {
        if (col.kind === 'date') return { editor: makeDateEditor(col), disablePadding: false };
        if (col.kind === 'select') return { editor: makeSelectEditor(col), disablePadding: true };
        if (col.kind === 'multi') return { editor: makeMultiSelectEditor(col), disablePadding: true };
        return { editor: makeTextEditor(col), disablePadding: false };
    });
