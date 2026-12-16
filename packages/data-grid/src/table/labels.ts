/** User-facing text of the table view. Defaults are English; `ES_TABLE_LABELS` is the Spanish set. */
export interface TableLabels {
    search: string;
    clear: string;
    create: string;
    showFilters: string;
    columns: string;
    density: string;
    refreshing: string;
    emptyTitle: string;
    empty: string;
    selectAll: string;
    selectRow: string;
    edit: string;
    delete: string;
    restore: string;
    selected: (count: number) => string;
    selectable: (count: number) => string;
    hiddenColumns: (count: number) => string;
    pagination: string;
    previous: string;
    next: string;
    page: (current: number, total: number) => string;
    range: (from: number, to: number, total: number) => string;
}

export const DEFAULT_TABLE_LABELS: TableLabels = {
    search: 'Search…',
    clear: 'Clear',
    create: 'New',
    showFilters: 'Show filters',
    columns: 'Show/hide columns',
    density: 'Change density',
    refreshing: 'Refreshing data…',
    emptyTitle: 'Nothing to show',
    empty: 'No data found',
    selectAll: 'Select all',
    selectRow: 'Select row',
    edit: 'Edit',
    delete: 'Delete',
    restore: 'Restore',
    selected: (n) => `${n} selected`,
    selectable: (n) => `${n} selectable`,
    hiddenColumns: (n) => `${n} hidden ${n === 1 ? 'column' : 'columns'}`,
    pagination: 'Pagination',
    previous: 'Previous',
    next: 'Next',
    page: (c, t) => `Page ${c} of ${t}`,
    range: (from, to, total) => `${from}–${to} of ${total}`,
};

/** Spanish (es-AR) text of the table view. */
export const ES_TABLE_LABELS: TableLabels = {
    search: 'Buscar…',
    clear: 'Limpiar',
    create: 'Nuevo',
    showFilters: 'Mostrar filtros',
    columns: 'Mostrar/ocultar columnas',
    density: 'Cambiar densidad',
    refreshing: 'Actualizando datos…',
    emptyTitle: 'Nada para mostrar',
    empty: 'No se encontraron datos',
    selectAll: 'Seleccionar todo',
    selectRow: 'Seleccionar fila',
    edit: 'Editar',
    delete: 'Eliminar',
    restore: 'Activar',
    selected: (n) => `${n} seleccionadas`,
    selectable: (n) => `${n} seleccionables`,
    hiddenColumns: (n) => `${n} columnas ocultas`,
    pagination: 'Paginación',
    previous: 'Anterior',
    next: 'Siguiente',
    page: (c, t) => `Página ${c} de ${t}`,
    range: (from, to, total) => `${from}–${to} de ${total}`,
};
