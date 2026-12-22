import { useEffect, useId, useState, type MouseEvent, type ReactNode } from 'react';
import type { WikiArticleSummary, WikiClient, WikiSearchMode } from './client.ts';
import { useWikiArticles } from './hooks.ts';
import { enLabels, type WikiLabels } from './labels.ts';

export interface WikiIndexProps {
  client: WikiClient;
  locale?: string;
  /** Restricts the list to articles visible to these audiences (key access only). */
  audience?: string[];
  category?: string;
  /** Builds the link of an article. Without it (and without `onSelect`) titles render as plain text. */
  hrefFor?: (slug: string) => string;
  /** Called on click; the default navigation is prevented only when `hrefFor` is absent. */
  onSelect?: (slug: string) => void;
  labels?: Partial<WikiLabels>;
  /** Search debounce in milliseconds. */
  debounceMs?: number;
  /** How the search box matches: `text` (default), `semantic` or `hybrid`. Needs semantic search on in the service. */
  searchMode?: WikiSearchMode;
  limit?: number;
  className?: string;
}

function groupByCategory(articles: WikiArticleSummary[]): Array<{ category: string | null; items: WikiArticleSummary[] }> {
  const groups: Array<{ category: string | null; items: WikiArticleSummary[] }> = [];
  for (const a of articles) {
    const last = groups.find((g) => g.category === a.category);
    if (last) last.items.push(a);
    else groups.push({ category: a.category, items: [a] });
  }
  return groups;
}

export function WikiIndex(props: WikiIndexProps): ReactNode {
  const { client, locale, audience, category, hrefFor, onSelect, debounceMs = 300, searchMode, limit, className } = props;
  const labels = { ...enLabels, ...props.labels };
  const inputId = useId();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), debounceMs);
    return () => clearTimeout(t);
  }, [text, debounceMs]);

  const list = useWikiArticles(client, { locale, category, audience, limit, q: q || undefined, mode: q ? searchMode : undefined });

  const open = (slug: string) => (e: MouseEvent) => {
    if (!onSelect) return;
    if (!hrefFor) e.preventDefault();
    onSelect(slug);
  };

  const item = (a: WikiArticleSummary) => (
    <li key={`${a.locale}:${a.slug}`} className="wiki-item">
      {hrefFor || onSelect ? (
        <a className="wiki-item-title" href={hrefFor ? hrefFor(a.slug) : '#'} onClick={open(a.slug)}>
          {a.title}
        </a>
      ) : (
        <span className="wiki-item-title">{a.title}</span>
      )}
      {a.summary ? <p className="wiki-item-summary">{a.summary}</p> : null}
    </li>
  );

  let content: ReactNode;
  if (list.status === 'loading' && list.articles.length === 0) {
    content = (
      <p className="wiki-state" role="status">
        {labels.loading}
      </p>
    );
  } else if (list.status === 'error') {
    content = (
      <div className="wiki-state wiki-error" role="alert">
        <p>{labels.error}</p>
        <button type="button" className="wiki-button" onClick={list.reload}>
          {labels.retry}
        </button>
      </div>
    );
  } else if (list.articles.length === 0) {
    content = <p className="wiki-state">{q ? labels.noResults : labels.empty}</p>;
  } else if (q) {
    // Search results keep the service's relevance order, so they are not regrouped.
    content = <ul className="wiki-list">{list.articles.map(item)}</ul>;
  } else {
    content = groupByCategory(list.articles).map((g) => (
      <section key={g.category ?? '\u0000'} className="wiki-group">
        <h2 className="wiki-group-title">{g.category ?? labels.uncategorized}</h2>
        <ul className="wiki-list">{g.items.map(item)}</ul>
      </section>
    ));
  }

  return (
    <div className={['wiki', 'wiki-index', className].filter(Boolean).join(' ')}>
      <div className="wiki-search">
        <label htmlFor={inputId} className="wiki-search-label">
          {labels.searchLabel}
        </label>
        <input id={inputId} type="search" className="wiki-search-input" value={text} placeholder={labels.searchPlaceholder} onChange={(e) => setText(e.target.value)} />
      </div>
      {content}
      {list.status === 'ready' && list.hasMore ? (
        <button type="button" className="wiki-button" onClick={list.loadMore} disabled={list.loadingMore}>
          {labels.loadMore}
        </button>
      ) : null}
    </div>
  );
}
