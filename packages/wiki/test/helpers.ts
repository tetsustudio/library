import { vi } from 'vitest';
import type { WikiArticle, WikiArticleSummary, WikiClient, WikiArticleList } from '../src/client.ts';

export const summary = (over: Partial<WikiArticleSummary> = {}): WikiArticleSummary => ({
  slug: 'a',
  category: 'Start',
  sort_order: 0,
  locale: 'en',
  title: 'Article A',
  summary: 'About A',
  updated_at: '2026-01-01T00:00:00Z',
  ...over,
});

export const article = (over: Partial<WikiArticle> = {}): WikiArticle => ({
  ...summary(),
  audience: [],
  body: 'Hello **world**',
  media: [],
  published_at: '2026-01-01T00:00:00Z',
  revision: 1,
  ...over,
});

export function fakeClient(opts: { list?: (p: unknown) => Promise<WikiArticleList>; get?: (slug: string, p: unknown) => Promise<WikiArticle> } = {}) {
  const listArticles = vi.fn(opts.list ?? (async () => ({ data: [], next_cursor: null })));
  const getArticle = vi.fn(opts.get ?? (async () => article()));
  return { client: { listArticles, getArticle } as unknown as WikiClient, listArticles, getArticle };
}
