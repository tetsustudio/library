import { describe, expect, it, vi } from 'vitest';
import { createWikiClient, WikiApiError } from '../src/client.ts';

type Call = { url: URL; init: RequestInit; headers: Headers };

function mockFetch(responder: (call: Call, n: number) => Response | Promise<Response>) {
  const calls: Call[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const call = { url: new URL(String(input)), init, headers: new Headers(init.headers) };
    calls.push(call);
    return responder(call, calls.length);
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const list = { data: [], next_cursor: null };
const inMinutes = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

describe('createWikiClient configuration', () => {
  it('requires exactly one of apiKey and ticketProvider', () => {
    expect(() => createWikiClient({ baseUrl: 'https://w.test' })).toThrow(/apiKey or ticketProvider/);
    expect(() =>
      createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', ticketProvider: async () => null }),
    ).toThrow(/only one/);
  });
});

describe('authentication', () => {
  it('sends the key as a bearer token', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test/', apiKey: 'wk_secret', fetch: fn });
    await client.listArticles();
    expect(calls[0]!.url.origin + calls[0]!.url.pathname).toBe('https://w.test/v1/articles');
    expect(calls[0]!.headers.get('authorization')).toBe('Bearer wk_secret');
  });

  it('sends the ticket as a bearer token', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({
      baseUrl: 'https://w.test',
      ticketProvider: async () => ({ ticket: 'tkt_1', expires_at: inMinutes(10) }),
      fetch: fn,
    });
    await client.listArticles();
    expect(calls[0]!.headers.get('authorization')).toBe('Bearer tkt_1');
  });

  it('reuses a ticket that is not near expiry', async () => {
    const provider = vi.fn(async () => ({ ticket: 'tkt_1', expires_at: inMinutes(10) }));
    const { fn } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: provider, fetch: fn });
    await client.listArticles();
    await client.listArticles();
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('refreshes the ticket one minute before expiry', async () => {
    let n = 0;
    const provider = vi.fn(async () => ({ ticket: `tkt_${++n}`, expires_at: inMinutes(n === 1 ? 0.5 : 10) }));
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: provider, fetch: fn });
    await client.listArticles();
    await client.listArticles();
    expect(provider).toHaveBeenCalledTimes(2);
    expect(calls[1]!.headers.get('authorization')).toBe('Bearer tkt_2');
  });

  it('treats a ticket with an unreadable expires_at as expired', async () => {
    let n = 0;
    const provider = vi.fn(async () => ({ ticket: `tkt_${++n}`, expires_at: n === 1 ? 'not a date' : inMinutes(10) }));
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: provider, fetch: fn });
    await client.listArticles();
    await client.listArticles();
    expect(provider).toHaveBeenCalledTimes(2);
    expect(calls[1]!.headers.get('authorization')).toBe('Bearer tkt_2');
  });

  it('retries once with a fresh ticket after a 401', async () => {
    let n = 0;
    const provider = vi.fn(async () => ({ ticket: `tkt_${++n}`, expires_at: inMinutes(10) }));
    const { fn, calls } = mockFetch((_c, i) => (i === 1 ? json({ error: { code: 'unauthorized', message: 'x', request_id: 'r1' } }, 401) : json(list)));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: provider, fetch: fn });
    await expect(client.listArticles()).resolves.toEqual(list);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.headers.get('authorization')).toBe('Bearer tkt_2');
  });

  it('does not retry more than once', async () => {
    let n = 0;
    const provider = async () => ({ ticket: `tkt_${++n}`, expires_at: inMinutes(10) });
    const { fn, calls } = mockFetch(() => json({ error: { code: 'unauthorized', message: 'no', request_id: 'r' } }, 401));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: provider, fetch: fn });
    await expect(client.listArticles()).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
    expect(calls).toHaveLength(2);
  });

  it('does not retry a 401 for a key', async () => {
    const { fn, calls } = mockFetch(() => json({ error: { code: 'unauthorized', message: 'no', request_id: 'r' } }, 401));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await expect(client.listArticles()).rejects.toBeInstanceOf(WikiApiError);
    expect(calls).toHaveLength(1);
  });

  it('fails when the ticket provider has no ticket', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', ticketProvider: async () => null, fetch: fn });
    await expect(client.listArticles()).rejects.toMatchObject({ code: 'no_ticket' });
    expect(calls).toHaveLength(0);
  });
});

describe('errors', () => {
  it('maps the service error envelope to WikiApiError', async () => {
    const { fn } = mockFetch(() => json({ error: { code: 'not_found', message: 'Article not found.', request_id: 'req_9' } }, 404));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    const err = await client.getArticle('missing').catch((e) => e);
    expect(err).toBeInstanceOf(WikiApiError);
    expect(err).toMatchObject({ status: 404, code: 'not_found', message: 'Article not found.', requestId: 'req_9' });
  });

  it('falls back to http_error when the body is not an envelope', async () => {
    const { fn } = mockFetch(() => new Response('<html>', { status: 502 }));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await expect(client.getArticle('x')).rejects.toMatchObject({ status: 502, code: 'http_error', requestId: null });
  });
});

describe('requests', () => {
  it('serializes list parameters with a repeatable audience', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await client.listArticles({ locale: 'es', category: 'Start', q: 'caja y turnos', audience: ['admin', 'cashier'], cursor: 'c1', limit: 20 });
    const p = calls[0]!.url.searchParams;
    expect(p.get('locale')).toBe('es');
    expect(p.get('category')).toBe('Start');
    expect(p.get('q')).toBe('caja y turnos');
    expect(p.getAll('audience')).toEqual(['admin', 'cashier']);
    expect(p.get('cursor')).toBe('c1');
    expect(p.get('limit')).toBe('20');
  });

  it('sends the search mode with q and leaves it out without q', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await client.listArticles({ q: 'cerrar el turno', mode: 'hybrid' });
    await client.listArticles({ mode: 'semantic' });
    expect(calls[0]!.url.searchParams.get('mode')).toBe('hybrid');
    expect(calls[1]!.url.search).toBe('');
  });

  it('omits empty parameters', async () => {
    const { fn, calls } = mockFetch(() => json(list));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await client.listArticles({ q: '', audience: [] });
    expect(calls[0]!.url.search).toBe('');
  });

  it('gets an article by encoded slug and locale', async () => {
    const article = { slug: 'a-b', locale: 'en', title: 'T', summary: '', body: '', media: [] };
    const { fn, calls } = mockFetch(() => json(article));
    const client = createWikiClient({ baseUrl: 'https://w.test', apiKey: 'k', fetch: fn });
    await expect(client.getArticle('a-b', { locale: 'en' })).resolves.toEqual(article);
    expect(calls[0]!.url.pathname).toBe('/v1/articles/a-b');
    expect(calls[0]!.url.searchParams.get('locale')).toBe('en');
  });
});
