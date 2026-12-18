import { ApiError, fetchTicket, FeedbackApi, type Ticket } from './api.ts';
import { canvasToUpload, capturePage, imageToCanvas } from './capture.ts';
import { buildContext, captureDefault, createConsoleBuffer, installConsoleCapture, type Kind, parseList } from './context.ts';
import { MAX_AUDIO_BYTES, recognizeSpeech, recordableAudioType, recordAudio, type Session, speechRecognitionCtor } from './dictation.ts';
import { paintRects } from './mask.ts';
import { stringsFor, type Strings } from './strings.ts';
import { styles } from './styles.ts';

export const TAG_NAME = 'tetsu-feedback';

// Server renders (Next) import this module where HTMLElement does not exist.
const Base = (typeof HTMLElement === 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;

const MIC_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>';
const ATTACH_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>';
const CHAT_ICON =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2Z"/></svg>';

/** Calls the app's ticket provider; a failure or an empty ticket means no ticket. */
async function fromProvider(provider: () => Promise<Ticket | null>): Promise<Ticket | null> {
  try {
    const t = await provider();
    return t && typeof t.ticket === 'string' && t.ticket ? { ticket: t.ticket, expires_at: String(t.expires_at ?? '') } : null;
  } catch {
    return null;
  }
}

export class TetsuFeedbackElement extends Base {
  #root: ShadowRoot | null = null;
  #api: FeedbackApi | null = null;
  #generation = 0;
  #refreshTimer: ReturnType<typeof setTimeout> | undefined;
  #consoleBuffer = createConsoleBuffer();
  #uninstallConsole: (() => void) | null = null;
  #t: Strings = stringsFor('en');
  #shot: HTMLCanvasElement | null = null;
  #dictation: Session | null = null;
  #voiceUnavailable = false;
  #sending = false;
  #viewportSync: (() => void) | null = null;
  #ticketProvider: (() => Promise<Ticket | null>) | null = null;

  /**
   * Gets tickets from the app instead of `ticket-url`, for apps whose ticket
   * endpoint needs its own auth or transport. Setting it on a connected
   * element starts over with the new provider.
   */
  get ticketProvider(): (() => Promise<Ticket | null>) | null {
    return this.#ticketProvider;
  }

  set ticketProvider(provider: (() => Promise<Ticket | null>) | null) {
    this.#ticketProvider = provider;
    if (this.isConnected && this.#root) void this.#start(++this.#generation);
  }

  /** Opens the dialog (or focuses the form). False while there is no ticket, so nothing to open. */
  open(): boolean {
    if (!this.#api || !this.#root?.querySelector('textarea')) return false;
    if (this.#isForm) this.#$<HTMLTextAreaElement>('textarea').focus();
    else this.#open();
    return true;
  }

  connectedCallback(): void {
    this.#root ??= this.attachShadow({ mode: 'open' });
    if (this.hasAttribute('console-errors') && !this.#uninstallConsole) {
      this.#uninstallConsole = installConsoleCapture(this.#consoleBuffer, window);
    }
    void this.#start(++this.#generation);
  }

  disconnectedCallback(): void {
    this.#generation++;
    clearTimeout(this.#refreshTimer);
    this.#uninstallConsole?.();
    this.#uninstallConsole = null;
    this.#dictation?.stop();
  }

  /** `mode="form"` renders an inline form for a page of the app; otherwise a floating button opens a dialog. */
  get #isForm(): boolean {
    return this.getAttribute('mode') === 'form';
  }

  get #locale(): string {
    return this.getAttribute('locale') || navigator.language || 'en';
  }

  async #start(generation: number): Promise<void> {
    const root = this.#root!;
    root.innerHTML = '';
    const service = this.getAttribute('service');
    const ticketUrl = this.getAttribute('ticket-url');
    const provider = this.#ticketProvider;
    this.#api = null;
    clearTimeout(this.#refreshTimer);
    if (!service || (!provider && !ticketUrl)) return;
    const getTicket = provider ? () => fromProvider(provider) : () => fetchTicket(ticketUrl!);
    const ticket = await getTicket();
    if (!ticket || generation !== this.#generation) return;
    const refresh = async () => {
      const fresh = await getTicket();
      if (fresh) this.#scheduleRefresh(fresh, refresh);
      return fresh;
    };
    this.#api = new FeedbackApi(service, ticket, refresh);
    this.#scheduleRefresh(ticket, refresh);
    this.#render();
  }

  #scheduleRefresh(ticket: Ticket, refresh: () => Promise<Ticket | null>): void {
    clearTimeout(this.#refreshTimer);
    const expires = Date.parse(ticket.expires_at);
    const delay = Number.isNaN(expires) ? 10 * 60_000 : Math.max(30_000, expires - Date.now() - 60_000);
    this.#refreshTimer = setTimeout(async () => {
      const fresh = await refresh();
      if (fresh) this.#api?.setTicket(fresh);
    }, delay);
  }

  #$<T extends Element>(selector: string): T {
    return this.#root!.querySelector<T>(selector)!;
  }

  #render(): void {
    const t = (this.#t = stringsFor(this.#locale));
    const form = this.#isForm;
    const opening = form
      ? `<section class="panel inline" part="panel" role="form" aria-labelledby="tf-title">`
      : `<button class="fab" part="button" type="button" aria-label="${t.open}" aria-haspopup="dialog" aria-expanded="false">${CHAT_ICON}</button>
      <div class="panel" part="panel" role="dialog" aria-modal="true" aria-labelledby="tf-title" hidden>`;
    // The form attaches an image from the device: on its own page, a capture would only show the form.
    const image = form
      ? `<div class="attach"><label class="attach-button" part="attach">${ATTACH_ICON}<span>${t.attachImage}</span><input type="file" class="file visually-hidden" accept="image/*"></label><span class="file-name" part="file-name"></span></div>`
      : `<label class="shot-label"><input type="checkbox" class="shot"> ${t.includeScreenshot}</label>`;
    this.#root!.innerHTML = `<style>${styles}</style>
      ${opening}
        <h2 id="tf-title">${t.title}</h2>
        <div class="kinds" part="kinds" role="radiogroup" aria-label="${t.kindGroup}">
          <label><input type="radio" name="kind" value="bug"><span>${t.bug}</span></label>
          <label><input type="radio" name="kind" value="comment"><span>${t.comment}</span></label>
        </div>
        <label for="tf-text" class="text-label">${t.text}</label>
        <div class="textwrap">
          <textarea id="tf-text" part="textarea" rows="4" placeholder="${t.placeholder}"></textarea>
          <button class="mic" type="button" aria-label="${t.dictate}" aria-pressed="false" hidden>${MIC_ICON}</button>
        </div>
        <p class="field-error" id="tf-error" part="error" hidden></p>
        ${image}
        <div class="preview" hidden>
          <p class="hint">${t.previewHint}</p>
          <div class="frame"></div>
          <button type="button" class="remove">${form ? t.removeImage : t.removeScreenshot}</button>
        </div>
        <p class="status" part="status" role="status" aria-live="polite"></p>
        <div class="actions">
          ${form ? '' : `<button type="button" class="secondary cancel">${t.cancel}</button>`}
          <button type="button" class="primary send" part="send">${t.send}</button>
        </div>
      ${form ? '</section>' : '</div>'}`;
    for (const radio of this.#root!.querySelectorAll<HTMLInputElement>('input[name="kind"]')) {
      radio.addEventListener('change', () => this.#setKind(radio.value as Kind));
    }
    this.#$('.remove').addEventListener('click', () => this.#removeShot());
    this.#$('textarea').addEventListener('input', () => this.#clearFieldError());
    this.#$('.send').addEventListener('click', () => void this.#send());
    this.#$('.mic').addEventListener('click', () => void this.#toggleDictation());
    this.#$<HTMLElement>('.mic').hidden = !this.#dictationMode();
    if (form) {
      this.#$('.file').addEventListener('change', (e) => void this.#attach(e.target as HTMLInputElement));
      this.#setKind('bug');
      return;
    }
    this.#$('.fab').addEventListener('click', () => (this.#$<HTMLElement>('.panel').hidden ? this.#open() : this.#close()));
    this.#$('.panel').addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Escape') this.#close();
    });
    this.#$('.shot').addEventListener('change', (e) => {
      if ((e.target as HTMLInputElement).checked) void this.#capture();
      else this.#removeShot();
    });
    this.#$('.cancel').addEventListener('click', () => this.#close());
  }

  /** Neutral progress by default; `success` is announced politely, `error` as an alert. */
  #status(text: string, tone: 'neutral' | 'success' | 'error' = 'neutral'): void {
    const el = this.#$<HTMLElement>('.status');
    el.className = tone === 'neutral' ? 'status' : `status ${tone}`;
    el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    el.setAttribute('aria-live', tone === 'error' ? 'assertive' : 'polite');
    el.textContent = text;
  }

  #fieldError(text: string): void {
    const area = this.#$<HTMLTextAreaElement>('textarea');
    const error = this.#$<HTMLElement>('.field-error');
    error.textContent = text;
    error.hidden = false;
    area.setAttribute('aria-invalid', 'true');
    area.setAttribute('aria-describedby', error.id);
    area.focus();
  }

  #clearFieldError(): void {
    const area = this.#$<HTMLTextAreaElement>('textarea');
    const error = this.#$<HTMLElement>('.field-error');
    error.hidden = true;
    error.textContent = '';
    area.removeAttribute('aria-invalid');
    area.removeAttribute('aria-describedby');
  }

  /** The label and placeholder ask what fits the kind of message. */
  #applyKindCopy(kind: Kind): void {
    const comment = kind === 'comment';
    this.#$('.text-label').textContent = comment ? this.#t.textComment : this.#t.text;
    this.#$('textarea').setAttribute('placeholder', comment ? this.#t.placeholderComment : this.#t.placeholder);
  }

  #open(): void {
    this.#$<HTMLTextAreaElement>('textarea').value = '';
    this.#status('');
    this.#clearFieldError();
    this.#$<HTMLElement>('.panel').hidden = false;
    this.#$('.fab').setAttribute('aria-expanded', 'true');
    this.#trackViewport();
    this.#setKind('bug');
    this.#$<HTMLTextAreaElement>('textarea').focus();
  }

  /** Keeps the phone sheet above the on-screen keyboard: --_kb is the covered height, --_vh the visible one. */
  #trackViewport(): void {
    const vv = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (!vv || this.#viewportSync) return;
    const sync = () => {
      this.style.setProperty('--_kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
      this.style.setProperty('--_vh', `${vv.height}px`);
    };
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    this.#viewportSync = sync;
    sync();
  }

  #untrackViewport(): void {
    const vv = typeof window === 'undefined' ? undefined : window.visualViewport;
    if (this.#viewportSync && vv) {
      vv.removeEventListener('resize', this.#viewportSync);
      vv.removeEventListener('scroll', this.#viewportSync);
    }
    this.#viewportSync = null;
    this.style.removeProperty('--_kb');
    this.style.removeProperty('--_vh');
  }

  #close(): void {
    this.#dictation?.stop();
    this.#removeShot();
    this.#$<HTMLElement>('.panel').hidden = true;
    this.#$('.fab').setAttribute('aria-expanded', 'false');
    this.#untrackViewport();
    this.#$<HTMLElement>('.fab').focus();
  }

  #setKind(kind: Kind): void {
    this.#$<HTMLInputElement>(`input[name="kind"][value="${kind}"]`).checked = true;
    this.#applyKindCopy(kind);
    if (this.#isForm) return;
    const on = captureDefault(kind);
    this.#$<HTMLInputElement>('.shot').checked = on;
    if (on && !this.#shot) void this.#capture();
    if (!on) this.#removeShot();
  }

  async #capture(): Promise<void> {
    this.#status(this.#t.capturing);
    try {
      const canvas = await capturePage(this);
      if (!this.#$<HTMLInputElement>('.shot').checked || this.#$<HTMLElement>('.panel').hidden) return;
      this.#showShot(canvas);
      this.#status('');
    } catch {
      this.#$<HTMLInputElement>('.shot').checked = false;
      this.#status(this.#t.captureFailed);
    }
  }

  async #attach(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    this.#status('');
    try {
      this.#showShot(await imageToCanvas(file));
      this.#$('.file-name').textContent = file.name;
    } catch {
      this.#removeShot();
      this.#status(this.#t.imageFailed);
    }
  }

  #showShot(canvas: HTMLCanvasElement): void {
    this.#shot = canvas;
    // modern-screenshot sizes the canvas inline in CSS pixels; drop it so the preview scales evenly to the panel.
    canvas.style.removeProperty('width');
    canvas.style.removeProperty('height');
    const frame = this.#$<HTMLElement>('.frame');
    frame.replaceChildren(canvas);
    this.#$<HTMLElement>('.preview').hidden = false;
    let start: { x: number; y: number } | null = null;
    const sel = document.createElement('div');
    sel.className = 'sel';
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.min(Math.max(e.clientX - r.left, 0), r.width),
        y: Math.min(Math.max(e.clientY - r.top, 0), r.height),
      };
    };
    const box = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    });
    canvas.addEventListener('pointerdown', (e) => {
      start = point(e);
      canvas.setPointerCapture?.(e.pointerId);
      frame.append(sel);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!start) return;
      const b = box(start, point(e));
      Object.assign(sel.style, {
        left: `${b.x}px`,
        top: `${b.y}px`,
        width: `${b.width}px`,
        height: `${b.height}px`,
      });
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!start) return;
      const b = box(start, point(e));
      start = null;
      sel.remove();
      if (b.width < 2 || b.height < 2) return;
      paintRects(canvas, [b], canvas.width / canvas.getBoundingClientRect().width);
    });
  }

  #removeShot(): void {
    this.#shot = null;
    if (!this.#root?.querySelector('.preview')) return;
    this.#$('.frame').replaceChildren();
    this.#$<HTMLElement>('.preview').hidden = true;
    const shot = this.#root.querySelector<HTMLInputElement>('.shot');
    if (shot) shot.checked = false;
    const file = this.#root.querySelector<HTMLInputElement>('.file');
    if (file) file.value = '';
    const name = this.#root.querySelector('.file-name');
    if (name) name.textContent = '';
  }

  /** The form's `source-url` (the page the user came from), else this page. */
  #sourceUrl(): string {
    const source = this.getAttribute('source-url');
    if (!source) return location.href;
    try {
      return new URL(source, location.href).href;
    } catch {
      return location.href;
    }
  }

  #reset(): void {
    this.#dictation?.stop();
    this.#$<HTMLTextAreaElement>('textarea').value = '';
    this.#removeShot();
    this.#setKind('bug');
  }

  #dictationMode(): 'service' | 'speech' | null {
    if (!this.#voiceUnavailable && recordableAudioType()) return 'service';
    return speechRecognitionCtor() ? 'speech' : null;
  }

  #appendText(text: string): void {
    const area = this.#$<HTMLTextAreaElement>('textarea');
    area.value = [area.value.trim(), text.trim()].filter(Boolean).join(' ');
    area.focus();
  }

  async #toggleDictation(): Promise<void> {
    if (this.#dictation) {
      this.#dictation.stop();
      return;
    }
    const mode = this.#dictationMode();
    const mic = this.#$<HTMLElement>('.mic');
    if (!mode) return;
    try {
      const audioType = recordableAudioType();
      this.#dictation =
        mode === 'service' && audioType ? await recordAudio(audioType) : recognizeSpeech(speechRecognitionCtor()!, this.#locale);
      mic.setAttribute('aria-pressed', 'true');
      mic.setAttribute('aria-label', this.#t.stopDictation);
      const result = await this.#dictation.done;
      this.#endDictation();
      if (typeof result === 'string') return this.#appendText(result);
      if (result.size === 0 || result.size > MAX_AUDIO_BYTES) return this.#status(this.#t.dictationFailed);
      this.#status(this.#t.transcribing);
      const uploadId = await this.#api!.upload('dictation', result, audioType!);
      const dictation = await this.#api!.dictate(uploadId, this.#locale);
      if (dictation.status === 'completed') {
        this.#status('');
        this.#appendText(dictation.text);
      } else this.#status(this.#t.dictationFailed);
    } catch (error) {
      this.#endDictation();
      if (error instanceof ApiError && error.status === 501 && error.code === 'not_configured') {
        this.#voiceUnavailable = true;
        const fallback = this.#dictationMode();
        mic.hidden = !fallback;
        this.#status(fallback ? this.#t.dictationRetry : this.#t.dictationFailed);
      } else this.#status(this.#t.dictationFailed);
    }
  }

  #endDictation(): void {
    this.#dictation = null;
    if (!this.#root?.querySelector('.mic')) return;
    const mic = this.#$<HTMLElement>('.mic');
    mic.setAttribute('aria-pressed', 'false');
    mic.setAttribute('aria-label', this.#t.dictate);
  }

  async #send(): Promise<void> {
    if (this.#sending || !this.#api) return;
    const text = this.#$<HTMLTextAreaElement>('textarea').value.trim();
    if (!text) {
      this.#status('');
      return this.#fieldError(this.#t.emptyText);
    }
    this.#clearFieldError();
    const kind = (this.#$<HTMLInputElement>('input[name="kind"]:checked').value as Kind) ?? 'bug';
    const button = this.#$<HTMLButtonElement>('.send');
    this.#sending = true;
    button.disabled = true;
    this.#status(this.#t.sending);
    let uploading = false;
    try {
      let screenshotId: string | undefined;
      if (this.#shot) {
        uploading = true;
        const blob = await canvasToUpload(this.#shot);
        screenshotId = await this.#api.upload('screenshot', blob, blob.type);
        uploading = false;
      }
      const context = buildContext({
        href: this.#sourceUrl(),
        urlParams: parseList(this.getAttribute('url-params')),
        screen: this.getAttribute('screen'),
        title: document.title,
        appVersion: this.getAttribute('app-version'),
        userAgent: navigator.userAgent,
        width: window.innerWidth,
        height: window.innerHeight,
        locale: this.#locale,
        consoleErrors: this.hasAttribute('console-errors') ? this.#consoleBuffer.list() : null,
      });
      await this.#api.report({
        kind,
        text,
        ...(screenshotId ? { screenshot_upload_id: screenshotId } : {}),
        context,
      });
      if (this.#isForm) this.#reset();
      else this.#close();
      this.#status(this.#t.sent, 'success');
      this.dispatchEvent(
        new CustomEvent('tetsu-feedback:sent', {
          bubbles: true,
          composed: true,
        }),
      );
    } catch {
      this.#status(uploading ? this.#t.uploadFailed : this.#t.sendFailed, 'error');
    } finally {
      this.#sending = false;
      button.disabled = false;
    }
  }
}

/** Registers `<tetsu-feedback>` once; a no-op on the server. */
export function defineTetsuFeedback(): void {
  if (typeof customElements === 'undefined' || customElements.get(TAG_NAME)) return;
  customElements.define(TAG_NAME, TetsuFeedbackElement);
}
