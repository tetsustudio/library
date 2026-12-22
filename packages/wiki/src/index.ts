export { WikiIndex, type WikiIndexProps } from './WikiIndex.tsx';
export { WikiArticle, type WikiArticleProps } from './WikiArticle.tsx';
export { useWikiArticles, useWikiArticle, type UseWikiArticles, type UseWikiArticle, type WikiStatus } from './hooks.ts';
export { enLabels, esLabels, type WikiLabels } from './labels.ts';
export {
  createWikiClient,
  WikiApiError,
  type WikiClient,
  type WikiClientOptions,
  type TicketProvider,
  type WikiTicket,
  type WikiSearchMode,
  type WikiArticle as WikiArticleData,
  type WikiArticleSummary,
  type WikiArticleList,
  type WikiMedia,
  type ListArticlesParams,
} from './client.ts';
