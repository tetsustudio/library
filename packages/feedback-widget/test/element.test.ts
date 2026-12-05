// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineTetsuFeedback, TetsuFeedbackElement } from '../src/index.ts';

const flush = () => new Promise((r) => setTimeout(r, 20));

afterEach(() => {
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

function mount() {
  const el = document.createElement('tetsu-feedback');
  el.setAttribute('service', 'https://feedback.example.com');
  el.setAttribute('ticket-url', '/api/feedback-ticket');
  document.body.append(el);
  return el;
}

describe('<tetsu-feedback>', () => {
  it('registers once', () => {
    defineTetsuFeedback();
    defineTetsuFeedback();
    expect(customElements.get('tetsu-feedback')).toBe(TetsuFeedbackElement);
  });

  it('renders no button without a ticket', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetch);
    const el = mount();
    await flush();
    expect(fetch).toHaveBeenCalledWith('/api/feedback-ticket', expect.objectContaining({ method: 'POST', credentials: 'same-origin' }));
    expect(el.shadowRoot?.querySelector('button')).toBeNull();
  });

  it('renders no button when the ticket endpoint answers without a ticket', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({})));
    const el = mount();
    await flush();
    expect(el.shadowRoot?.querySelector('button')).toBeNull();
  });

  it('renders the button with a ticket, labelled in the page locale', async () => {
    const expires = new Date(Date.now() + 15 * 60_000).toISOString();
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ ticket: 'tkt_1', expires_at: expires })));
    const el = mount();
    el.setAttribute('locale', 'es-AR');
    await flush();
    const button = el.shadowRoot?.querySelector('button');
    expect(button).not.toBeNull();
    expect(button?.getAttribute('aria-label')).toBe('Enviar comentarios');
    el.remove();
  });

  it('gets its ticket from ticketProvider instead of ticket-url', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const expires = new Date(Date.now() + 15 * 60_000).toISOString();
    const el = document.createElement('tetsu-feedback') as TetsuFeedbackElement;
    el.setAttribute('service', 'https://feedback.example.com');
    const provider = vi.fn(async () => ({ ticket: 'tkt_p', expires_at: expires }));
    el.ticketProvider = provider;
    document.body.append(el);
    await flush();
    expect(provider).toHaveBeenCalledTimes(1);
    expect(fetch).not.toHaveBeenCalled();
    expect(el.shadowRoot?.querySelector('.fab')).not.toBeNull();
  });

  it('shows the button once a ticketProvider is set on a connected element', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const el = document.createElement('tetsu-feedback') as TetsuFeedbackElement;
    el.setAttribute('service', 'https://feedback.example.com');
    document.body.append(el);
    await flush();
    expect(el.shadowRoot?.querySelector('.fab')).toBeNull();
    el.ticketProvider = async () => ({ ticket: 'tkt_p', expires_at: '' });
    await flush();
    expect(el.shadowRoot?.querySelector('.fab')).not.toBeNull();
  });

  it('renders no button when ticketProvider gives no ticket or fails', async () => {
    vi.stubGlobal('fetch', vi.fn());
    for (const provider of [async () => null, async () => ({ ticket: '', expires_at: '' }), async () => { throw new Error('offline'); }]) {
      const el = document.createElement('tetsu-feedback') as TetsuFeedbackElement;
      el.setAttribute('service', 'https://feedback.example.com');
      el.ticketProvider = provider;
      document.body.append(el);
      await flush();
      expect(el.shadowRoot?.querySelector('.fab')).toBeNull();
      el.remove();
    }
  });

  it('open() opens the panel, and is false while there is no ticket', async () => {
    vi.stubGlobal('fetch', vi.fn());
    const el = document.createElement('tetsu-feedback') as TetsuFeedbackElement;
    el.setAttribute('service', 'https://feedback.example.com');
    let ticket: { ticket: string; expires_at: string } | null = null;
    el.ticketProvider = async () => ticket;
    document.body.append(el);
    await flush();
    expect(el.open()).toBe(false);
    ticket = { ticket: 'tkt_p', expires_at: '' };
    el.ticketProvider = async () => ticket;
    await flush();
    expect(el.open()).toBe(true);
    const panel = el.shadowRoot?.querySelector<HTMLElement>('.panel');
    expect(panel?.hidden).toBe(false);
    expect(el.shadowRoot?.querySelector('.fab')?.getAttribute('aria-expanded')).toBe('true');
  });
});
