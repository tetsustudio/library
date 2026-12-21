import type { ReactNode } from 'react';
import type { WikiClient } from './client.ts';
import { useWikiArticle } from './hooks.ts';
import { enLabels, type WikiLabels } from './labels.ts';
import { WikiMarkdown } from './markdown.tsx';

export interface WikiArticleProps {
  client: WikiClient;
  slug: string;
  locale?: string;
  labels?: Partial<WikiLabels>;
  className?: string;
}

export function WikiArticle({ client, slug, locale, labels: custom, className }: WikiArticleProps): ReactNode {
  const labels = { ...enLabels, ...custom };
  const state = useWikiArticle(client, slug, locale);
  const cls = ['wiki', 'wiki-article', className].filter(Boolean).join(' ');

  if (state.status === 'loading') {
    return (
      <div className={cls}>
        <p className="wiki-state" role="status">
          {labels.loading}
        </p>
      </div>
    );
  }
  if (state.status === 'error' || !state.article) {
    return (
      <div className={cls}>
        <div className="wiki-state wiki-error" role="alert">
          <p>{labels.error}</p>
          <button type="button" className="wiki-button" onClick={state.reload}>
            {labels.retry}
          </button>
        </div>
      </div>
    );
  }
  const a = state.article;
  return (
    <article className={cls} lang={a.locale}>
      <h1 className="wiki-title">{a.title}</h1>
      {a.summary ? <p className="wiki-summary">{a.summary}</p> : null}
      <div className="wiki-body">
        <WikiMarkdown body={a.body} media={a.media} />
      </div>
    </article>
  );
}
