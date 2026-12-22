import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WikiIndex, enLabels, esLabels } from '../src/index.ts';
import { fakeClient, summary } from './helpers.ts';

afterEach(cleanup);

const three = [
  summary({ slug: 'a', category: 'Start', title: 'First steps' }),
  summary({ slug: 'b', category: 'Start', title: 'Sign in' }),
  summary({ slug: 'c', category: 'Sales', title: 'Open a shift' }),
];

describe('WikiIndex', () => {
  it('groups articles by category in service order', async () => {
    const { client } = fakeClient({ list: async () => ({ data: three, next_cursor: null }) });
    render(<WikiIndex client={client} hrefFor={(s) => `/wiki/${s}`} />);
    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual(['Start', 'Sales']);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/wiki/a', '/wiki/b', '/wiki/c']);
    expect(screen.getAllByText('About A', { selector: 'p' })).toHaveLength(3);
  });

  it('calls onSelect instead of navigating', async () => {
    const onSelect = vi.fn();
    const { client } = fakeClient({ list: async () => ({ data: three, next_cursor: null }) });
    render(<WikiIndex client={client} onSelect={onSelect} />);
    fireEvent.click(await screen.findByText('Sign in'));
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('passes locale and audience to the client', async () => {
    const { client, listArticles } = fakeClient();
    render(<WikiIndex client={client} locale="es" audience={['admin']} />);
    await waitFor(() => expect(listArticles).toHaveBeenCalled());
    expect(listArticles.mock.calls[0]![0]).toMatchObject({ locale: 'es', audience: ['admin'] });
  });

  it('has a labelled search box that calls q after a debounce', async () => {
    const { client, listArticles } = fakeClient({ list: async (p) => ({ data: (p as { q?: string }).q ? [three[2]!] : three, next_cursor: null }) });
    render(<WikiIndex client={client} debounceMs={20} />);
    await screen.findByText('First steps');
    const box = screen.getByLabelText(enLabels.searchLabel);
    fireEvent.change(box, { target: { value: 'sh' } });
    fireEvent.change(box, { target: { value: 'shift' } });
    expect(listArticles).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(listArticles).toHaveBeenCalledTimes(2));
    expect(listArticles.mock.calls[1]![0]).toMatchObject({ q: 'shift' });
    expect(await screen.findByText('Open a shift')).toBeTruthy();
    expect(screen.queryByText('First steps')).toBeNull();
    // Search results keep the service's relevance order, so they are not grouped.
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0);
  });

  it('searches with searchMode only while there is a query', async () => {
    const { client, listArticles } = fakeClient({ list: async () => ({ data: three, next_cursor: null }) });
    render(<WikiIndex client={client} debounceMs={20} searchMode="hybrid" />);
    await screen.findByText('First steps');
    expect(listArticles.mock.calls[0]![0]).not.toHaveProperty('mode', 'hybrid');
    fireEvent.change(screen.getByLabelText(enLabels.searchLabel), { target: { value: 'plata' } });
    await waitFor(() => expect(listArticles).toHaveBeenCalledTimes(2));
    expect(listArticles.mock.calls[1]![0]).toMatchObject({ q: 'plata', mode: 'hybrid' });
  });

  it('shows loading, empty and error states', async () => {
    let resolve!: (v: { data: never[]; next_cursor: null }) => void;
    const slow = fakeClient({ list: () => new Promise((r) => (resolve = r)) });
    render(<WikiIndex client={slow.client} />);
    expect(screen.getByRole('status').textContent).toBe(enLabels.loading);
    resolve({ data: [], next_cursor: null });
    expect(await screen.findByText(enLabels.empty)).toBeTruthy();
    cleanup();

    const bad = fakeClient({ list: async () => Promise.reject(new Error('boom')) });
    render(<WikiIndex client={bad.client} />);
    expect((await screen.findByRole('alert')).textContent).toContain(enLabels.error);
    fireEvent.click(screen.getByRole('button', { name: enLabels.retry }));
    await waitFor(() => expect(bad.listArticles).toHaveBeenCalledTimes(2));
  });

  it('loads more with the cursor', async () => {
    const { client, listArticles } = fakeClient({
      list: async (p) => ((p as { cursor?: string }).cursor ? { data: [summary({ slug: 'z', category: 'Start', title: 'Last' })], next_cursor: null } : { data: [three[0]!], next_cursor: 'c1' }),
    });
    render(<WikiIndex client={client} />);
    fireEvent.click(await screen.findByRole('button', { name: enLabels.loadMore }));
    expect(await screen.findByText('Last')).toBeTruthy();
    expect(listArticles.mock.calls[1]![0]).toMatchObject({ cursor: 'c1' });
    expect(screen.getByText('First steps')).toBeTruthy();
  });

  it('overrides labels and ships Spanish and English sets', async () => {
    expect(esLabels.searchLabel).not.toBe(enLabels.searchLabel);
    const { client } = fakeClient();
    render(<WikiIndex client={client} labels={{ empty: 'Nothing here yet' }} />);
    expect(await screen.findByText('Nothing here yet')).toBeTruthy();
    cleanup();
    render(<WikiIndex client={client} labels={esLabels} />);
    expect(screen.getByLabelText(esLabels.searchLabel)).toBeTruthy();
  });
});
