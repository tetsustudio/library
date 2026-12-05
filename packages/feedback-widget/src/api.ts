import type { Kind, ReportContext } from './context.ts';

export interface Ticket {
  ticket: string;
  expires_at: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export type UploadPurpose = 'screenshot' | 'dictation';

export interface ReportInput {
  kind: Kind;
  text: string;
  screenshot_upload_id?: string;
  context: ReportContext;
}

export type DictationResult = { status: 'completed'; text: string } | { status: 'failed' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetches a ticket from the app's own endpoint; `null` when there is none. */
export async function fetchTicket(ticketUrl: string): Promise<Ticket | null> {
  try {
    const res = await fetch(ticketUrl, { method: 'POST', credentials: 'same-origin' });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<Ticket>;
    return typeof body.ticket === 'string' && body.ticket ? { ticket: body.ticket, expires_at: String(body.expires_at ?? '') } : null;
  } catch {
    return null;
  }
}

export class FeedbackApi {
  private readonly service: string;

  constructor(
    service: string,
    private ticket: Ticket,
    private readonly refresh: () => Promise<Ticket | null>,
  ) {
    this.service = service.replace(/\/+$/, '');
  }

  setTicket(ticket: Ticket): void {
    this.ticket = ticket;
  }

  private async send(url: string, init: RequestInit, auth: boolean): Promise<Response> {
    const call = () => {
      const headers = new Headers(init.headers);
      if (auth) headers.set('authorization', `Bearer ${this.ticket.ticket}`);
      return fetch(url, { ...init, headers });
    };
    let res = await call();
    if (res.status === 401 && auth) {
      const fresh = await this.refresh();
      if (fresh) {
        this.ticket = fresh;
        res = await call();
      }
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
      throw new ApiError(res.status, body?.error?.code ?? 'http_error', body?.error?.message ?? `HTTP ${res.status}`);
    }
    return res;
  }

  private async json<T>(path: string, body: unknown, headers: Record<string, string> = {}): Promise<{ status: number; data: T }> {
    const res = await this.send(
      `${this.service}${path}`,
      { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) },
      true,
    );
    return { status: res.status, data: (await res.json()) as T };
  }

  /** Creates an upload and PUTs the bytes; the ticket only travels to the service's own origin. */
  async upload(purpose: UploadPurpose, blob: Blob, contentType: string): Promise<string> {
    const { data } = await this.json<{ id: string; upload_url: string }>('/v1/uploads', { purpose, content_type: contentType });
    const sameOrigin = new URL(data.upload_url).origin === new URL(this.service).origin;
    await this.send(data.upload_url, { method: 'PUT', headers: { 'content-type': contentType }, body: blob }, sameOrigin);
    return data.id;
  }

  async dictate(uploadId: string, language: string): Promise<DictationResult> {
    type D = { id: string; status: string; text?: string };
    let { data } = await this.json<D>('/v1/dictations', { upload_id: uploadId, language }, { prefer: 'wait=8' });
    for (let i = 0; i < 60 && (data.status === 'queued' || data.status === 'running'); i++) {
      await sleep(2000);
      const res = await this.send(`${this.service}/v1/dictations/${encodeURIComponent(data.id)}`, {}, true);
      data = (await res.json()) as D;
    }
    return data.status === 'completed' ? { status: 'completed', text: data.text ?? '' } : { status: 'failed' };
  }

  async report(input: ReportInput): Promise<unknown> {
    const { data } = await this.json('/v1/reports', input, { 'idempotency-key': crypto.randomUUID() });
    return data;
  }
}
