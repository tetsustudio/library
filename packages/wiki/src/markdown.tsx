import { createElement, type ComponentProps, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { WikiMedia } from './client.ts';

const stripQuery = (url: string) => url.split(/[?#]/)[0];

const headings = ['h2', 'h3', 'h4', 'h5', 'h6', 'h6'] as const;
const shifted = (level: number) => ({ node: _node, ...rest }: ComponentProps<'h1'> & { node?: unknown }) => createElement(headings[level]!, rest);

/**
 * Renders article Markdown (GFM). Raw HTML is never parsed: react-markdown only
 * renders HTML when `rehype-raw` is added, and it is not, so `<script>` or
 * `<img onerror>` in a body stay inert text. Unsafe URL protocols are dropped by
 * react-markdown's default `urlTransform`.
 */
export function WikiMarkdown({ body, media }: { body: string; media: WikiMedia[] }): ReactNode {
  const find = (src: string) => media.find((m) => m.url === src) ?? media.find((m) => stripQuery(m.url) === stripQuery(src));

  const components: Components = {
    // The article title is the page's h1, so body headings start at h2.
    h1: shifted(0),
    h2: shifted(1),
    h3: shifted(2),
    h4: shifted(3),
    h5: shifted(4),
    h6: shifted(5),
    img({ node: _node, src, alt, ...rest }) {
      if (typeof src !== 'string') return null;
      const entry = find(src);
      if (entry?.kind === 'video') {
        return <video className="wiki-video" controls preload="metadata" src={src} aria-label={alt || entry.alt || undefined} />;
      }
      return (
        <img
          {...rest}
          className="wiki-image"
          src={src}
          alt={alt ?? entry?.alt ?? ''}
          loading="lazy"
          decoding="async"
          width={entry?.width ?? undefined}
          height={entry?.height ?? undefined}
        />
      );
    },
  };

  return (
    <Markdown remarkPlugins={[remarkGfm]} components={components}>
      {body}
    </Markdown>
  );
}
