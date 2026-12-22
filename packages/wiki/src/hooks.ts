import { useCallback, useEffect, useRef, useState } from 'react';
import type { ListArticlesParams, WikiArticle, WikiArticleSummary, WikiClient } from './client.ts';

export type WikiStatus = 'loading' | 'ready' | 'error';

export interface UseWikiArticles {
  status: WikiStatus;
  articles: WikiArticleSummary[];
  error: Error | null;
  hasMore: boolean;
  loadingMore: boolean;
  loadMore: () => void;
  reload: () => void;
}

const asError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

/** Lists published articles; refetches when the client or any parameter changes. */
export function useWikiArticles(client: WikiClient, params: Omit<ListArticlesParams, 'cursor'> = {}): UseWikiArticles {
  const [state, setState] = useState<{ status: WikiStatus; articles: WikiArticleSummary[]; cursor: string | null; error: Error | null }>({
    status: 'loading',
    articles: [],
    cursor: null,
    error: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [nonce, setNonce] = useState(0);
  const run = useRef(0);
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const key = JSON.stringify([params.locale, params.category, params.q, params.mode, params.audience, params.limit]);

  useEffect(() => {
    const id = ++run.current;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    client.listArticles(paramsRef.current).then(
      (page) => id === run.current && setState({ status: 'ready', articles: page.data, cursor: page.next_cursor, error: null }),
      (e) => id === run.current && setState({ status: 'error', articles: [], cursor: null, error: asError(e) }),
    );
    return () => {
      run.current++;
    };
  }, [client, key, nonce]);

  const { cursor } = state;
  const loadMore = useCallback(() => {
    if (!cursor) return;
    const id = run.current;
    setLoadingMore(true);
    client.listArticles({ ...paramsRef.current, cursor }).then(
      (page) => {
        if (id !== run.current) return;
        setState((s) => ({ ...s, articles: [...s.articles, ...page.data], cursor: page.next_cursor }));
        setLoadingMore(false);
      },
      (e) => {
        if (id !== run.current) return;
        setState((s) => ({ ...s, status: 'error', error: asError(e) }));
        setLoadingMore(false);
      },
    );
  }, [client, cursor]);

  return { status: state.status, articles: state.articles, error: state.error, hasMore: cursor !== null, loadingMore, loadMore, reload: () => setNonce((n) => n + 1) };
}

export interface UseWikiArticle {
  status: WikiStatus;
  article: WikiArticle | null;
  error: Error | null;
  reload: () => void;
}

/** Loads one published article; refetches when the client, slug or locale changes. */
export function useWikiArticle(client: WikiClient, slug: string, locale?: string): UseWikiArticle {
  const [state, setState] = useState<{ status: WikiStatus; article: WikiArticle | null; error: Error | null }>({ status: 'loading', article: null, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ status: 'loading', article: null, error: null });
    client.getArticle(slug, { locale }).then(
      (article) => live && setState({ status: 'ready', article, error: null }),
      (e) => live && setState({ status: 'error', article: null, error: asError(e) }),
    );
    return () => {
      live = false;
    };
  }, [client, slug, locale, nonce]);

  return { ...state, reload: () => setNonce((n) => n + 1) };
}
