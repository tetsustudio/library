import { useContext, useId, useState } from 'react';
import { plainTitle, type GridColumnDef } from '../../model/gridModel.js';
import { useEditorFocus } from '../hooks/useEditorFocus.js';
import { guardCommit } from './commitGuard.js';
import { GridEditorContext } from './GridEditorContext.js';
import { ERROR_STYLE, INPUT_STYLE, textOf, withText, type EditorProps } from './editorTypes.js';

/**
 * Text, number and enum cells. Same as Glide's text box, except that Enter or Tab with a
 * value that does not parse keeps the editor open with the text and says why (`guardCommit`).
 * Esc still cancels.
 */
export function makeTextEditor(col: GridColumnDef) {
    function TextEditor({ value, initialValue, onChange }: EditorProps) {
        const inputRef = useEditorFocus(initialValue);
        const { options, labels } = useContext(GridEditorContext);
        const [error, setError] = useState<string | null>(null);
        const errorId = useId();
        return (
            <div>
                <input
                    ref={inputRef}
                    className="gdg-input"
                    style={INPUT_STYLE}
                    type="text"
                    inputMode={col.kind === 'number' ? (col.decimals ? 'decimal' : 'numeric') : undefined}
                    aria-label={plainTitle(col)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    value={textOf(value)}
                    onChange={(e) => { setError(null); onChange(withText(value, e.target.value)); }}
                    onKeyDown={(e) => setError(guardCommit(e, col, e.currentTarget.value, options, labels.cell))}
                />
                {error && <div id={errorId} role="alert" style={ERROR_STYLE}>{error}</div>}
            </div>
        );
    }
    return TextEditor;
}
