export interface WikiMedia {
  id: string;
  url: string;
  kind: 'image' | 'video';
  content_type: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface WikiArticleSummary {
  slug: string;
  category: string | null;
  sort_order: number;
  locale: string;
  title: string;
  summary: string;
  updated_at: string;
}

export interface WikiArticle extends WikiArticleSummary {
  audience: string[];
  body: string;
  media: WikiMedia[];
  published_at: string;
  revision: number;
}

export interface WikiArticleList {
  data: WikiArticleSummary[];
  next_cursor: string | null;
}

export type WikiSearchMode = 'text' | 'semantic' | 'hybrid';

export interface ListArticlesParams {
  locale?: string;
  category?: string;
  q?: string;
  /** How `q` is matched: `text` (full-text, the service default), `semantic` or `hybrid`. Ignored without `q`. */
  mode?: WikiSearchMode;
  audience?: string[];
  cursor?: string;
  limit?: number;
}

export interface WikiTicket {
  ticket: string;
  expires_at: string;
}

/** Returns a fresh ticket from the app's own backend, or `null` when there is none. */
export type TicketProvider = () => Promise<WikiTicket | null>;

export interface WikiClientOptions {
  baseUrl: string;
  /** Server-side only: the key must never reach a browser. */
  apiKey?: string;
  /** Browser use: tickets are minted by the app's backend with `POST /v1/tickets`. */
  ticketProvider?: TicketProvider;
  fetch?: typeof fetch;
}

export interface WikiClient {
  listArticles(params?: ListArticlesParams): Promise<WikiArticleList>;
  getArticle(slug: string, params?: { locale?: string }): Promise<WikiArticle>;
}

/** The service's `{ error: { code, message, request_id } }` envelope. */
export class WikiApiError extends Error {
  override readonly name = 'WikiApiError';
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId: string | null = null,
  ) {
    super(message);
  }
}

/** A ticket is refreshed this long before it expires. */
const REFRESH_MARGIN_MS = 60_000;

export function createWikiClient(options: WikiClientOptions): WikiClient {
  const { apiKey, ticketProvider } = options;
  if (apiKey && ticketProvider) throw new Error('createWikiClient: pass only one of apiKey or ticketProvider.');
  if (!apiKey && !ticketProvider) throw new Error('createWikiClient: apiKey or ticketProvider is required.');
  const base = options.baseUrl.replace(/\/+$/, '');
  const doFetch = (...args: Parameters<typeof fetch>) => (options.fetch ?? globalThis.fetch)(...args);

  let current: WikiTicket | null = null;
  let pending: Promise<WikiTicket | null> | null = null;

  const isFresh = (t: WikiTicket) => {
    const exp = Date.parse(t.expires_at);
    return !Number.isNaN(exp) && exp - Date.now() > REFRESH_MARGIN_MS;
  };

  async function refresh(): Promise<WikiTicket | null> {
    pending ??= ticketProvider!()
      .then((t) => (current = t))
      .finally(() => {
        pending = null;
      });
    return pending;
  }

  async function bearer(force: boolean): Promise<string> {
    if (apiKey) return apiKey;
    const ticket = !force && current && isFresh(current) ? current : await refresh();
    if (!ticket) throw new WikiApiError(0, 'no_ticket', 'The ticket provider returned no ticket.');
    return ticket.ticket;
  }

  async function request<T>(path: string, query: URLSearchParams): Promise<T> {
    const qs = query.toString();
    const url = `${base}${path}${qs ? `?${qs}` : ''}`;
    const call = async (force: boolean) =>
      doFetch(url, { method: 'GET', headers: { accept: 'application/json', authorization: `Bearer ${await bearer(force)}` } });
    let res = await call(false);
    if (res.status === 401 && ticketProvider) res = await call(true);
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string; request_id?: string } } | null;
      throw new WikiApiError(res.status, body?.error?.code ?? 'http_error', body?.error?.message ?? `HTTP ${res.status}`, body?.error?.request_id ?? null);
    }
    return (await res.json()) as T;
  }

  return {
    listArticles(params = {}) {
      const q = new URLSearchParams();
      if (params.locale) q.set('locale', params.locale);
      if (params.category) q.set('category', params.category);
      if (params.q) q.set('q', params.q);
      if (params.q && params.mode) q.set('mode', params.mode);
      for (const a of params.audience ?? []) q.append('audience', a);
      if (params.cursor) q.set('cursor', params.cursor);
      if (params.limit !== undefined) q.set('limit', String(params.limit));
      return request<WikiArticleList>('/v1/articles', q);
    },
    getArticle(slug, params = {}) {
      const q = new URLSearchParams();
      if (params.locale) q.set('locale', params.locale);
      return request<WikiArticle>(`/v1/articles/${encodeURIComponent(slug)}`, q);
    },
  };
}
