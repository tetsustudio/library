# @tetsustudio/wiki

Reader for the Tetsu wiki service: a framework-free client and React components that list and render the service's published Markdown articles. Reading only; articles are written in the service's console.

## Install

```sh
npm install @tetsustudio/wiki
```

React 19 is a peer dependency (the `/client` entry does not need it). `@tetsustudio/tokens` is an optional peer: the styles read its CSS variables and fall back to neutral values.

## Quick path

1. On your server, mint a ticket for the signed-in user (`POST /v1/tickets` with your key, see the service README) and expose it from your own endpoint. The browser never holds a key.
2. Create a client with a `ticketProvider` and render the components:

```tsx
import { createWikiClient } from '@tetsustudio/wiki/client';
import { WikiIndex, WikiArticle, esLabels } from '@tetsustudio/wiki';
import '@tetsustudio/wiki/styles.css';

const client = createWikiClient({
  baseUrl: 'https://wiki.example.com',
  ticketProvider: async () => (await fetch('/api/wiki-ticket', { method: 'POST' })).json(), // { ticket, expires_at }
});

<WikiIndex client={client} locale="es" labels={esLabels} hrefFor={(slug) => `/help/${slug}`} />
<WikiArticle client={client} slug="open-a-shift" locale="es" labels={esLabels} />
```

Create the client once (module scope or `useMemo`): the hooks refetch when its identity changes.

## Client

`createWikiClient({ baseUrl, apiKey?, ticketProvider?, fetch? })` needs exactly one of:

| Option | Use |
|---|---|
| `apiKey` | Node and Next server code. Sent as `Authorization: Bearer <key>`. Never ship it to a browser. |
| `ticketProvider` | Browser. Returns `{ ticket, expires_at }` (or `null`). Called again one minute before `expires_at`, and once more after a `401`. |

| Method | Calls |
|---|---|
| `listArticles({ locale, category, q, mode, audience, cursor, limit })` | `GET /v1/articles`. `mode` is how `q` matches: `text` (the service default), `semantic` (by meaning) or `hybrid` (both); it is sent only with `q`, and the service falls back to `text` when semantic search is off. `audience` is an array sent as a repeated parameter; it only narrows results for a key, a ticket's audiences come from the ticket. |
| `getArticle(slug, { locale })` | `GET /v1/articles/{slug}`. Includes `media`. |

Failures throw `WikiApiError` with `status`, `code` and `requestId` from the service's `{ error: { code, message, request_id } }` envelope (`http_error` when the body is not an envelope, `no_ticket` when the provider returns none). An article the caller cannot see is a `not_found`.

## Components

| Component | Props |
|---|---|
| `WikiIndex` | `client`, `locale`, `audience`, `category`, `hrefFor(slug)`, `onSelect(slug)`, `labels`, `debounceMs` (300), `searchMode` (`text`, `semantic` or `hybrid`), `limit`, `className` |
| `WikiArticle` | `client`, `slug`, `locale`, `labels`, `className` |

- `WikiIndex` groups articles by category in the service's order. While the search box has text, results come ordered by relevance and are not grouped. Titles link through `hrefFor`; `onSelect` is called on click (and prevents navigation when there is no `hrefFor`).
- `WikiArticle` shows the title as `h1` and shifts body headings down one level so the page keeps a single `h1`.
- The hooks `useWikiArticles(client, params)` and `useWikiArticle(client, slug, locale)` sit behind the components and return `{ status, ... , reload }`.

## Markdown and media

GitHub-flavored Markdown (tables, task lists, strikethrough) through `react-markdown`. **Raw HTML is never rendered**, so `<script>` or `onerror` in a body stay inert, and `javascript:` links are dropped. Links to other articles are plain anchors.

An image whose URL matches a `media` entry of kind `video` renders as `<video controls preload="metadata">` with the alt text as `aria-label`. Other images use `loading="lazy"` and get `width` and `height` when the entry has them.

## Labels

Every string is a label. Pass `labels` (partial) to override; `esLabels` and `enLabels` are exported (default: English).

| Key | Default (en) |
|---|---|
| `searchLabel`, `searchPlaceholder` | Search articles, Search… |
| `loading`, `empty`, `noResults` | Loading…, There are no articles yet., No articles match your search. |
| `error`, `retry`, `loadMore`, `uncategorized` | The articles could not be loaded., Try again, Load more, Other |

## Styling

`@tetsustudio/wiki/styles.css` is plain CSS (`wiki-` classes). It reads `--background`, `--foreground`, `--surface`, `--border`, `--muted-foreground`, `--brand`, `--destructive`, `--radius`, `--font-sans` and `--font-mono` from `@tetsustudio/tokens`, with fallbacks.

## Accessibility

The search input has a visible label, article and list headings are in order, videos have controls, and loading and error states use `role="status"` and `role="alert"`.
