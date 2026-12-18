// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineTetsuFeedback, TetsuFeedbackElement } from '../src/index.ts';
import { styles } from '../src/styles.ts';

vi.mock('../src/capture.ts', () => ({
  capturePage: vi.fn(),
  imageToCanvas: vi.fn(async () => document.createElement('canvas')),
  canvasToUpload: vi.fn(async () => new Blob(['x'], { type: 'image/png' })),
}));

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
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({})),
    );
    const el = mount();
    await flush();
    expect(el.shadowRoot?.querySelector('button')).toBeNull();
  });

  it('renders the button with a ticket, labelled in the page locale', async () => {
    const expires = new Date(Date.now() + 15 * 60_000).toISOString();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ ticket: 'tkt_1', expires_at: expires })),
    );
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
    const provider = vi.fn(async () => ({
      ticket: 'tkt_p',
      expires_at: expires,
    }));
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
    for (const provider of [
      async () => null,
      async () => ({ ticket: '', expires_at: '' }),
      async () => {
        throw new Error('offline');
      },
    ]) {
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

describe('inline form', () => {
  async function mountForm(locale = 'es-AR', fetchImpl?: (url: string) => Promise<Response>) {
    const expires = new Date(Date.now() + 15 * 60_000).toISOString();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => (fetchImpl ? fetchImpl(String(url)) : Response.json({ ticket: 'tkt_1', expires_at: expires }))),
    );
    const el = document.createElement('tetsu-feedback') as TetsuFeedbackElement;
    el.setAttribute('service', 'https://feedback.example.com');
    el.setAttribute('mode', 'form');
    el.setAttribute('locale', locale);
    el.ticketProvider = async () => ({ ticket: 'tkt_1', expires_at: expires });
    document.body.append(el);
    await flush();
    return el;
  }
  const q = <T extends Element>(el: Element, sel: string) => el.shadowRoot!.querySelector<T>(sel)!;

  it('F1: text on the accent comes from --tetsu-feedback-accent-fg, white by default', () => {
    expect(styles).toContain('--_accent-fg: var(--tetsu-feedback-accent-fg, #fff)');
    expect(styles).toMatch(/button\.primary \{[^}]*color: var\(--_accent-fg\)/);
    expect(styles).toMatch(/\.fab \{[^}]*color: var\(--_accent-fg\)/);
    expect(styles).not.toMatch(/button\.primary \{[^}]*#fff/);
  });

  it('F3: a pill kind control with real radios, a styled attach button, and parts', async () => {
    const el = await mountForm();
    const radios = el.shadowRoot!.querySelectorAll('.kinds input[type="radio"]');
    expect(radios).toHaveLength(2);
    expect(q(el, '.kinds').getAttribute('part')).toBe('kinds');
    const attach = q<HTMLElement>(el, 'label.attach-button');
    expect(attach.getAttribute('part')).toBe('attach');
    expect(attach.textContent).toContain('Adjuntar una imagen');
    expect(attach.querySelector('input[type="file"]')?.classList.contains('visually-hidden')).toBe(true);
    for (const [sel, part] of [
      ['.panel', 'panel'],
      ['textarea', 'textarea'],
      ['.send', 'send'],
      ['.status', 'status'],
    ] as const) {
      expect(q(el, sel).getAttribute('part')).toContain(part);
    }
    expect(styles).toContain('--tetsu-feedback-control-radius');
    expect(styles).not.toMatch(/border: 1px solid (#000|black)/);
  });

  it('F3: shows the chosen file name and clears it on remove', async () => {
    const el = await mountForm();
    const input = q<HTMLInputElement>(el, '.file');
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'phone.png', { type: 'image/png' })],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(q(el, '.file-name').textContent).toBe('phone.png');
    q<HTMLButtonElement>(el, '.remove').click();
    expect(q(el, '.file-name').textContent).toBe('');
  });

  it('F4: empty send shows the error under the textarea, marks it invalid and focuses it', async () => {
    const el = await mountForm();
    q<HTMLButtonElement>(el, '.send').click();
    await flush();
    const area = q<HTMLTextAreaElement>(el, 'textarea');
    const error = q<HTMLElement>(el, '.field-error');
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe('Escribí unas palabras primero.');
    expect(area.getAttribute('aria-invalid')).toBe('true');
    expect(area.getAttribute('aria-describedby')).toBe(error.id);
    expect(el.shadowRoot!.activeElement).toBe(area);
    area.value = 'hola';
    area.dispatchEvent(new Event('input'));
    expect(error.hidden).toBe(true);
    expect(area.hasAttribute('aria-invalid')).toBe(false);
    expect(area.hasAttribute('aria-describedby')).toBe(false);
  });

  it('F5: label and placeholder follow the kind, in es and en', async () => {
    const es = await mountForm('es-AR');
    expect(q(es, 'label[for="tf-text"]').textContent).toBe('¿Qué pasó?');
    q<HTMLInputElement>(es, 'input[value="comment"]').click();
    expect(q(es, 'label[for="tf-text"]').textContent).toBe('¿Qué te gustaría?');
    expect(q(es, 'textarea').getAttribute('placeholder')).toBe('Contanos tu idea o qué te falta.');
    q<HTMLInputElement>(es, 'input[value="bug"]').click();
    expect(q(es, 'label[for="tf-text"]').textContent).toBe('¿Qué pasó?');
    document.body.innerHTML = '';
    const en = await mountForm('en');
    q<HTMLInputElement>(en, 'input[value="comment"]').click();
    expect(q(en, 'label[for="tf-text"]').textContent).toBe('What would you like?');
    expect(q(en, 'textarea').getAttribute('placeholder')).toBe('Tell us your idea or what is missing.');
  });

  it('F6: success is announced as a status, failure is an alert, and the text stays', async () => {
    let fail = false;
    const el = await mountForm('es-AR', async (url) => {
      if (url.endsWith('/v1/reports')) return fail ? new Response('{}', { status: 500 }) : Response.json({ id: 'r1' });
      return Response.json({
        ticket: 'tkt_1',
        expires_at: new Date(Date.now() + 9e5).toISOString(),
      });
    });
    const area = q<HTMLTextAreaElement>(el, 'textarea');
    const status = q<HTMLElement>(el, '.status');
    fail = true;
    area.value = 'algo falló';
    q<HTMLButtonElement>(el, '.send').click();
    await flush();
    expect(status.getAttribute('role')).toBe('alert');
    expect(status.classList.contains('error')).toBe(true);
    expect(status.textContent).toBe('No se pudo enviar el reporte. Probá de nuevo.');
    expect(area.value).toBe('algo falló');
    fail = false;
    q<HTMLButtonElement>(el, '.send').click();
    await flush();
    expect(status.getAttribute('role')).toBe('status');
    expect(status.classList.contains('success')).toBe(true);
    expect(status.classList.contains('error')).toBe(false);
    expect(status.textContent).toBe('¡Gracias! Tu reporte se envió.');
  });

  it('F6: a failure while uploading the image says so', async () => {
    const el = await mountForm('es-AR', async (url) => {
      if (url.endsWith('/v1/uploads')) return new Response('{}', { status: 500 });
      return Response.json({
        ticket: 'tkt_1',
        expires_at: new Date(Date.now() + 9e5).toISOString(),
      });
    });
    const input = q<HTMLInputElement>(el, '.file');
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'a.png', { type: 'image/png' })],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await flush();
    q<HTMLTextAreaElement>(el, 'textarea').value = 'con imagen';
    q<HTMLButtonElement>(el, '.send').click();
    await flush();
    expect(q(el, '.status').textContent).toBe('No se pudo subir la imagen. Probá de nuevo.');
    expect(q(el, '.status').getAttribute('role')).toBe('alert');
    expect(q<HTMLTextAreaElement>(el, 'textarea').value).toBe('con imagen');
  });

  it('F16: placeholder uses an explicit colour that clears 4.5:1', () => {
    expect(styles).toMatch(/::placeholder \{[^}]*color: color-mix\(in srgb, var\(--_muted\)/);
    expect(styles).toMatch(/::placeholder \{[^}]*opacity: 1/);
  });

  it('names the radio group on its own', async () => {
    const es = await mountForm('es-AR');
    const group = q(es, '.kinds');
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('Tipo de mensaje');
    expect(group.hasAttribute('aria-labelledby')).toBe(false);
    document.body.innerHTML = '';
    const en = await mountForm('en');
    expect(q(en, '.kinds').getAttribute('aria-label')).toBe('Message type');
  });
});
