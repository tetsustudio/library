import { useContext, useId, useState } from 'react';
import { isoToDisplay, parseDateInput, shiftIsoDate, toIsoDate, type GridColumnDef } from '../../model/gridModel.js';
import { useEditorFocus } from '../hooks/useEditorFocus.js';
import { guardCommit } from './commitGuard.js';
import { GridEditorContext } from './GridEditorContext.js';
import { ERROR_STYLE, INPUT_STYLE, textOf, withText, type EditorProps } from './editorTypes.js';

const today = () => {
    const t = new Date();
    return toIsoDate(t.getFullYear(), t.getMonth() + 1, t.getDate())!;
};

/**
 * Date entry by keyboard: type `1/2/26`, `01022026` or `0102` (see `parseDateInput`),
 * ArrowUp / ArrowDown move the date by a day. Enter or Tab with a date that does not
 * parse keeps the editor open with the text and says why (`guardCommit`).
 */
export function makeDateEditor(col: GridColumnDef) {
    function DateEditor({ value, initialValue, onChange }: EditorProps) {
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
                    inputMode="numeric"
                    placeholder={labels.datePlaceholder}
                    aria-label={labels.dateLabel}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    value={textOf(value)}
                    onChange={(e) => { setError(null); onChange(withText(value, e.target.value)); }}
                    onKeyDown={(e) => {
                        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') {
                            setError(guardCommit(e, col, e.currentTarget.value, options, labels.cell));
                            return;
                        }
                        e.preventDefault();
                        e.stopPropagation();
                        setError(null);
                        const iso = parseDateInput(e.currentTarget.value) ?? today();
                        onChange(withText(value, isoToDisplay(shiftIsoDate(iso, e.key === 'ArrowUp' ? 1 : -1))));
                    }}
                />
                {error && <div id={errorId} role="alert" style={ERROR_STYLE}>{error}</div>}
            </div>
        );
    }
    return DateEditor;
}
