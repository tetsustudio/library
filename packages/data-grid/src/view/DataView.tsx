'use client';
import { useState, type ReactNode } from 'react';

export type DataViewMode = 'table' | 'sheet';

export interface DataViewLabels {
    table: string;
    sheet: string;
    /** Accessible name of the switch. */
    switcher: string;
}

export const DEFAULT_VIEW_LABELS: DataViewLabels = { table: 'Table', sheet: 'Sheet', switcher: 'View' };
/** Spanish (es-AR) text of the switch. */
export const ES_VIEW_LABELS: DataViewLabels = { table: 'Tabla', sheet: 'Planilla', switcher: 'Vista' };

const ALL_VIEWS: readonly DataViewMode[] = ['table', 'sheet'];

export interface DataViewProps {
    /**
     * The views this instance allows, in switch order. Default both. With one view
     * the switch is not rendered and only that view mounts.
     */
    views?: readonly DataViewMode[];
    /** Controlled view (e.g. mapped to `?view=sheet`). Omit it and the component keeps its own. */
    view?: DataViewMode;
    onViewChange?: (view: DataViewMode) => void;
    /** Rendered in table mode (usually a `<DataTable>`). */
    table: ReactNode;
    /** Rendered in sheet mode (usually a `<GridSheet>` or `<DataGrid>`). */
    sheet: ReactNode;
    labels?: Partial<DataViewLabels>;
    /** Extra content next to the switch. */
    toolbar?: ReactNode;
    className?: string;
}

/**
 * Table / spreadsheet switch for one data set. It has no router coupling: pass `view`
 * to control it, so the app decides where it lives (URL, state, storage). Only the
 * active view is mounted, so leaving the sheet closes its realtime session. A view
 * outside `views` is never shown: the first allowed one is used instead.
 */
export function DataView({ views = ALL_VIEWS, view, onViewChange, table, sheet, labels, toolbar, className }: DataViewProps) {
    const allowed = views.length ? views : ALL_VIEWS;
    const [own, setOwn] = useState<DataViewMode>(allowed[0]!);
    const requested = view ?? own;
    const active = allowed.includes(requested) ? requested : allowed[0]!;
    const text = { ...DEFAULT_VIEW_LABELS, ...labels };
    const choose = (next: DataViewMode) => {
        if (next === active) return;
        setOwn(next);
        onViewChange?.(next);
    };
    const showSwitch = allowed.length > 1;
    return (
        <div className={className ? `tds-view ${className}` : 'tds-view'}>
            {(showSwitch || toolbar) && (
                <div className="tds-view__bar">
                    {showSwitch && (
                        <div className="tds-segmented" role="radiogroup" aria-label={text.switcher}>
                            {allowed.map((value) => (
                                <button key={value} type="button" role="radio" aria-checked={active === value}
                                    className={active === value ? 'tds-segmented__item is-active' : 'tds-segmented__item'}
                                    onClick={() => choose(value)}>
                                    {value === 'table' ? text.table : text.sheet}
                                </button>
                            ))}
                        </div>
                    )}
                    {toolbar}
                </div>
            )}
            <div className="tds-view__body">{active === 'sheet' ? sheet : table}</div>
        </div>
    );
}
