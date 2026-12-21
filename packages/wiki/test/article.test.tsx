import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { WikiArticle, enLabels } from '../src/index.ts';
import { article, fakeClient } from './helpers.ts';

afterEach(cleanup);

const show = async (over: Parameters<typeof article>[0], props: Record<string, unknown> = {}) => {
  const f = fakeClient({ get: async () => article(over) });
  const view = render(<WikiArticle client={f.client} slug="a" {...props} />);
  await screen.findByRole('heading', { level: 1 });
  return { ...f, view };
};

describe('WikiArticle', () => {
  it('requests the slug and locale and renders title, summary and body', async () => {
    const { getArticle } = await show({ title: 'Open a shift', summary: 'Start the day', body: 'Hello **world**' }, { locale: 'es' });
    expect(getArticle).toHaveBeenCalledWith('a', { locale: 'es' });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Open a shift');
    expect(screen.getByText('Start the day')).toBeTruthy();
    expect(screen.getByText('world').tagName).toBe('STRONG');
  });

  it('renders GFM tables, task lists and strikethrough', async () => {
    await show({ body: '| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n\n~~gone~~' });
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((c) => c.textContent)).toEqual(['a', 'b']);
    expect(document.querySelector('input[type="checkbox"]')).toBeTruthy();
    expect(document.querySelector('del')?.textContent).toBe('gone');
  });

  it('does not render raw HTML', async () => {
    const { view } = await show({ body: 'Hi\n\n<script>window.pwned = 1</script>\n\n<img src="x" onerror="window.pwned = 2">\n\n<div onclick="x()">raw</div>' });
    expect(view.container.querySelector('script')).toBeNull();
    expect(view.container.querySelector('img')).toBeNull();
    expect(view.container.querySelector('[onclick]')).toBeNull();
    expect(view.container.querySelector('[onerror]')).toBeNull();
    expect((window as unknown as { pwned?: number }).pwned).toBeUndefined();
  });

  it('blocks javascript: links but keeps article links as plain anchors', async () => {
    await show({ body: '[bad](javascript:alert(1)) and [other](/wiki/other-article)' });
    const other = screen.getByRole('link', { name: 'other' });
    expect(other.getAttribute('href')).toBe('/wiki/other-article');
    expect(other.getAttribute('target')).toBeNull();
    expect(screen.queryByRole('link', { name: 'bad' })?.getAttribute('href') ?? '').not.toMatch(/javascript:/);
  });

  it('renders a video media entry as a video with controls', async () => {
    const url = 'https://files.test/p/c/f/demo.mp4';
    const { view } = await show({
      body: `![Opening the shift](${url})`,
      media: [{ id: 'med_1', url, kind: 'video', content_type: 'video/mp4', alt: 'Opening the shift', width: null, height: null }],
    });
    const video = view.container.querySelector('video')!;
    expect(video.hasAttribute('controls')).toBe(true);
    expect(video.getAttribute('preload')).toBe('metadata');
    expect(video.getAttribute('src')).toBe(url);
    expect(video.getAttribute('aria-label')).toBe('Opening the shift');
    expect(view.container.querySelector('img')).toBeNull();
  });

  it('lazy-loads images and sets width and height when known', async () => {
    const url = 'https://files.test/p/c/f/shot.webp';
    const { view } = await show({
      body: `![Shot](${url}) ![Other](https://files.test/other.png)`,
      media: [{ id: 'med_2', url, kind: 'image', content_type: 'image/webp', alt: 'Shot', width: 800, height: 600 }],
    });
    const [known, unknown] = Array.from(view.container.querySelectorAll('img'));
    expect(known!.getAttribute('loading')).toBe('lazy');
    expect(known!.getAttribute('width')).toBe('800');
    expect(known!.getAttribute('height')).toBe('600');
    expect(known!.getAttribute('alt')).toBe('Shot');
    expect(unknown!.getAttribute('loading')).toBe('lazy');
    expect(unknown!.hasAttribute('width')).toBe(false);
  });

  it('keeps headings in order by shifting body headings below the title', async () => {
    await show({ body: '# One\n\n## Two' });
    expect(screen.getAllByRole('heading').map((h) => h.tagName)).toEqual(['H1', 'H2', 'H3']);
  });

  it('shows loading and error states, with overridable labels', async () => {
    const bad = fakeClient({ get: async () => Promise.reject(new Error('boom')) });
    render(<WikiArticle client={bad.client} slug="a" labels={{ error: 'It broke' }} />);
    expect(screen.getByRole('status').textContent).toBe(enLabels.loading);
    expect((await screen.findByRole('alert')).textContent).toContain('It broke');
  });

  it('reloads when the slug changes', async () => {
    const f = fakeClient({ get: async (slug) => article({ slug, title: `T ${slug}` }) });
    const { rerender } = render(<WikiArticle client={f.client} slug="a" />);
    await screen.findByText('T a');
    rerender(<WikiArticle client={f.client} slug="b" />);
    await waitFor(() => expect(screen.getByText('T b')).toBeTruthy());
  });
});
