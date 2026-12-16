import { DEFAULT_CELL_MESSAGES, ES_CELL_MESSAGES, type CellMessages } from '../model/gridModel.js';

/** User-facing text of the sheet view. Defaults are English; `ES_GRID_LABELS` is the Spanish set. */
export interface GridLabels {
    newRow: string;
    saving: string;
    saved: string;
    reconnecting: string;
    readOnly: string;
    deleteHint: string;
    /** "Fila 3 · Nombre: Campo obligatorio" in the error list. */
    errorRow: (row: number, column: string, message: string) => string;
    deleteTitle: string;
    deleteMessage: (count: number) => string;
    deleteConfirm: string;
    cancel: string;
    presence: string;
    editing: (name: string) => string;
    datePlaceholder: string;
    dateLabel: string;
    search: string;
    searchPlaceholder: string;
    options: string;
    noResults: string;
    selectHint: string;
    multiHint: string;
    /** Validation text of a typed cell. */
    cell: CellMessages;
}

export const DEFAULT_GRID_LABELS: GridLabels = {
    newRow: 'New row',
    saving: 'Saving…',
    saved: 'All changes saved',
    reconnecting: 'Reconnecting…',
    readOnly: 'Read only: you are not allowed to edit',
    deleteHint: 'Ctrl+Del: delete rows',
    errorRow: (row, column, message) => `Row ${row} · ${column}: ${message}`,
    deleteTitle: 'Delete rows',
    deleteMessage: (count) => `Delete ${count} ${count === 1 ? 'row' : 'rows'}?`,
    deleteConfirm: 'Delete',
    cancel: 'Cancel',
    presence: 'People with the sheet open',
    editing: (name) => `${name} (editing)`,
    datePlaceholder: 'dd/mm/yyyy',
    dateLabel: 'Date',
    search: 'Search',
    searchPlaceholder: 'Type to search…',
    options: 'Options',
    noResults: 'No results',
    selectHint: 'Enter: choose · Tab: choose and move on · Esc: cancel',
    multiHint: 'Enter: tick · Tab: accept · Ctrl+Enter: accept and move down · Esc: cancel',
    cell: DEFAULT_CELL_MESSAGES,
};

/** Spanish (es-AR) text of the sheet view. */
export const ES_GRID_LABELS: GridLabels = {
    newRow: 'Nueva fila',
    saving: 'Guardando…',
    saved: 'Todos los cambios guardados',
    reconnecting: 'Reconectando…',
    readOnly: 'Solo lectura: no tenés permiso para editar',
    deleteHint: 'Ctrl+Supr: eliminar filas',
    errorRow: (row, column, message) => `Fila ${row} · ${column}: ${message}`,
    deleteTitle: 'Eliminar filas',
    deleteMessage: (count) => `¿Eliminar ${count} ${count === 1 ? 'fila' : 'filas'}?`,
    deleteConfirm: 'Eliminar',
    cancel: 'Cancelar',
    presence: 'Usuarios con la tabla abierta',
    editing: (name) => `${name} (editando)`,
    datePlaceholder: 'dd/mm/aaaa',
    dateLabel: 'Fecha',
    search: 'Buscar',
    searchPlaceholder: 'Escribí para buscar…',
    options: 'Opciones',
    noResults: 'Sin resultados',
    selectHint: 'Enter: elegir · Tab: elegir y seguir · Esc: cancelar',
    multiHint: 'Enter: marcar · Tab: aceptar · Ctrl+Enter: aceptar y bajar · Esc: cancelar',
    cell: ES_CELL_MESSAGES,
};
