export interface WikiLabels {
  searchLabel: string;
  searchPlaceholder: string;
  loading: string;
  empty: string;
  noResults: string;
  error: string;
  retry: string;
  loadMore: string;
  uncategorized: string;
}

export const enLabels: WikiLabels = {
  searchLabel: 'Search articles',
  searchPlaceholder: 'Search…',
  loading: 'Loading…',
  empty: 'There are no articles yet.',
  noResults: 'No articles match your search.',
  error: 'The articles could not be loaded.',
  retry: 'Try again',
  loadMore: 'Load more',
  uncategorized: 'Other',
};

export const esLabels: WikiLabels = {
  searchLabel: 'Buscar artículos',
  searchPlaceholder: 'Buscar…',
  loading: 'Cargando…',
  empty: 'Todavía no hay artículos.',
  noResults: 'Ningún artículo coincide con la búsqueda.',
  error: 'No se pudieron cargar los artículos.',
  retry: 'Reintentar',
  loadMore: 'Ver más',
  uncategorized: 'Otros',
};
