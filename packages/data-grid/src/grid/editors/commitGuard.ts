import { parseCellInput, type CellMessages, type GridColumnDef, type GridOptions } from '../../model/gridModel.js';

/** The parts of a keyboard event the guard reads and stops. */
export interface CommitKey {
    key: string;
    shiftKey: boolean;
    preventDefault(): void;
    stopPropagation(): void;
}

/**
 * Glide's overlay commits on Enter (without Shift) and Tab, and closes the editor even when
 * the value is invalid, so what was typed is lost. Called from the editor's own keydown, before
 * the overlay sees the key: an invalid value stops the key and returns the error to show, and
 * the editor stays open with the text. Any other key, or a valid value, goes through (null).
 */
export function guardCommit(
    event: CommitKey,
    col: GridColumnDef,
    text: string,
    options: GridOptions,
    messages?: CellMessages
): string | null {
    const commits = (event.key === 'Enter' && !event.shiftKey) || event.key === 'Tab';
    if (!commits) return null;
    const parsed = parseCellInput(col, text, options, messages);
    if (!('error' in parsed)) return null;
    event.preventDefault();
    event.stopPropagation();
    return parsed.error;
}
