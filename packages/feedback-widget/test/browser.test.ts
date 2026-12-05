// Real-browser check of S3: static page, masked password in the capture, sanitised context, no ticket → no button.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(pkg, 'package.json'));
const CHROME = '/usr/bin/google-chrome';

interface Received {
  path: string;
  headers: IncomingMessage['headers'];
  body: Buffer;
}

let outDir: string;
let server: Server;
let base: string;
let browser: Browser;
let received: Received[] = [];

const page = (ticketPath: string, extra = '') => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Checkout</title>
<script type="importmap">{ "imports": { "modern-screenshot": "/vendor/modern-screenshot.js" } }</script>
<style>
  body { margin: 0; background: #ffffff; font: 16px sans-serif; }
  #pw { position: absolute; left: 40px; top: 40px; width: 240px; height: 40px; font-size: 28px; color: #ff0000; background: #00ff00; border: 0; }
  #secret { position: absolute; left: 40px; top: 120px; width: 240px; height: 60px; background: #ffff00; color: #ff00ff; font-size: 28px; }
  #paint { position: absolute; left: 40px; top: 220px; width: 120px; height: 60px; background: #00ffff; }
</style></head>
<body>
  <input id="pw" type="password" value="HUNTER2HUNTER2">
  <div id="secret" data-feedback-mask>4111 1111 1111</div>
  <div id="paint"></div>
  <tetsu-feedback service="${base}" ticket-url="${ticketPath}" app-version="1.4.2" locale="en-US" console-errors ${extra}></tetsu-feedback>
  <script type="module">
    import '/widget/index.js';
    await customElements.whenDefined('tetsu-feedback');
    console.error('boom from page');
  </script>
</body></html>`;

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), 'tetsu-feedback-widget-'));
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.build.json', '--outDir', outDir, '--declaration', 'false'], {
    cwd: pkg,
  });
  const vendor = readFileSync(join(dirname(require.resolve('modern-screenshot')), 'index.mjs'));
  let uploads = 0;

  server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', base);
    const body = await readBody(req);
    const json = (status: number, data: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (url.pathname === '/form') {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end(page('/api/ticket-ok', 'mode="form" source-url="/orders/42?tab=items&token=SECRET"'));
    }
    if (url.pathname === '/page' || url.pathname === '/noticket') {
      res.writeHead(200, { 'content-type': 'text/html' });
      return res.end(page(url.pathname === '/page' ? '/api/ticket-ok' : '/api/ticket-401'));
    }
    if (url.pathname === '/vendor/modern-screenshot.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      return res.end(vendor);
    }
    if (url.pathname.startsWith('/widget/')) {
      const file = normalize(join(outDir, url.pathname.slice('/widget/'.length)));
      if (!file.startsWith(outDir)) return json(404, {});
      res.writeHead(200, { 'content-type': 'text/javascript' });
      return res.end(readFileSync(file));
    }
    received.push({ path: `${req.method} ${url.pathname}`, headers: req.headers, body });
    if (url.pathname === '/api/ticket-ok') return json(200, { ticket: 'tkt_test', expires_at: new Date(Date.now() + 900_000).toISOString() });
    if (url.pathname === '/api/ticket-401') return json(401, { error: { code: 'unauthorized', message: 'no', request_id: 'r' } });
    if (req.headers.authorization !== 'Bearer tkt_test') return json(401, { error: { code: 'unauthorized', message: 'no', request_id: 'r' } });
    if (req.method === 'POST' && url.pathname === '/v1/uploads') {
      const id = `upl_${++uploads}`;
      return json(201, { id, upload_url: `${base}/v1/uploads/${id}/content`, expires_at: new Date(Date.now() + 600_000).toISOString() });
    }
    if (req.method === 'PUT' && url.pathname.startsWith('/v1/uploads/')) return json(200, { id: url.pathname.split('/')[3], bytes: body.length });
    if (req.method === 'POST' && url.pathname === '/v1/reports') return json(201, { id: 'rep_1', status: 'new' });
    return json(404, { error: { code: 'not_found', message: 'no', request_id: 'r' } });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  browser = await chromium.launch({ executablePath: CHROME, headless: true });
});

afterAll(async () => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  received = [];
});

async function open(path: string): Promise<Page> {
  const p = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await p.goto(`${base}${path}`);
  return p;
}

const waitFor = async (predicate: () => boolean, ms = 10_000) => {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error('timed out');
    await new Promise((r) => setTimeout(r, 50));
  }
};

/** Decodes an image in the browser and returns RGBA pixels of a box (inset to skip edge blending). */
async function pixels(p: Page, image: Buffer, contentType: string, box: { x: number; y: number; width: number; height: number }) {
  return p.evaluate(
    async ({ b64, contentType, box }) => {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: contentType }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      const inset = 3;
      return Array.from(ctx.getImageData(box.x + inset, box.y + inset, box.width - 2 * inset, box.height - 2 * inset).data);
    },
    { b64: image.toString('base64'), contentType, box },
  );
}

const isMask = (data: number[]) => {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i]! > 8 || data[i + 1]! > 8 || data[i + 2]! > 8) return false;
  }
  return true;
};

describe('<tetsu-feedback> in Chrome', () => {
  it('sends a bug with a masked screenshot and sanitised context', async () => {
    const p = await open('/page?fb=SECRET&step=2#frag');
    const boxes = await p.evaluate(() =>
      Object.fromEntries(
        ['pw', 'secret', 'paint'].map((id) => {
          const r = document.getElementById(id)!.getBoundingClientRect();
          return [id, { x: r.x, y: r.y, width: r.width, height: r.height }];
        }),
      ),
    );
    await p.getByRole('button', { name: 'Send feedback' }).click();
    await expect.poll(() => p.locator('tetsu-feedback canvas').count()).toBe(1);
    await expect.poll(() => p.evaluate(() => document.activeElement?.tagName)).toBe('TETSU-FEEDBACK');

    // Cover the #paint box in the preview by dragging over it (preview is scaled).
    const preview = p.locator('tetsu-feedback canvas');
    const pr = (await preview.boundingBox())!;
    // The preview fits the panel, however wide the page is.
    const panel = (await p.locator('tetsu-feedback .panel').boundingBox())!;
    expect(pr.x + pr.width).toBeLessThanOrEqual(panel.x + panel.width);
    // Scaled, never stretched: a box drawn on the preview lands on the same spot of the capture.
    const size = await preview.evaluate((c) => ({ width: (c as HTMLCanvasElement).width, height: (c as HTMLCanvasElement).height }));
    expect(Math.abs(pr.height - (pr.width * size.height) / size.width)).toBeLessThanOrEqual(1);
    const width = size.width;
    const k = pr.width / width;
    const paint = boxes.paint!;
    await p.mouse.move(pr.x + (paint.x - 2) * k, pr.y + (paint.y - 2) * k);
    await p.mouse.down();
    await p.mouse.move(pr.x + (paint.x + paint.width + 2) * k, pr.y + (paint.y + paint.height + 2) * k, { steps: 5 });
    await p.mouse.up();

    await p.locator('tetsu-feedback textarea').fill('The total is wrong');
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    await waitFor(() => received.some((r) => r.path === 'POST /v1/reports'));

    const put = received.find((r) => r.path.startsWith('PUT /v1/uploads/'))!;
    const created = JSON.parse(received.find((r) => r.path === 'POST /v1/uploads')!.body.toString());
    expect(created).toEqual({ purpose: 'screenshot', content_type: 'image/webp' });
    expect(put.headers['content-type']).toBe('image/webp');

    const reportReq = received.find((r) => r.path === 'POST /v1/reports')!;
    expect(reportReq.headers['idempotency-key']).toMatch(/^[0-9a-f-]{36}$/);
    const report = JSON.parse(reportReq.body.toString());
    expect(report).toMatchObject({
      kind: 'bug',
      text: 'The total is wrong',
      screenshot_upload_id: 'upl_1',
      context: { url: `${base}/page`, screen: 'Checkout', app_version: '1.4.2', viewport: '800x600', locale: 'en-US' },
    });
    expect(report.context.user_agent).toContain('Chrome');
    expect(report.context.console_errors).toEqual([{ message: 'boom from page', at: expect.any(String) }]);
    expect('subject' in report).toBe(false);

    for (const id of ['pw', 'secret', 'paint']) {
      expect(isMask(await pixels(p, put.body, 'image/webp', boxes[id]!)), id).toBe(true);
    }
    // Control: an unmasked area is not black.
    expect(isMask(await pixels(p, put.body, 'image/webp', { x: 400, y: 300, width: 40, height: 40 }))).toBe(false);
    await p.close();
  });

  it('sends a comment without a screenshot by default and closes on Escape', async () => {
    const p = await open('/page');
    await p.getByRole('button', { name: 'Send feedback' }).click();
    await p.getByRole('radio', { name: 'Comment' }).check();
    await expect.poll(() => p.locator('tetsu-feedback canvas').count()).toBe(0);
    expect(await p.getByRole('checkbox', { name: 'Include a screenshot' }).isChecked()).toBe(false);
    await p.locator('tetsu-feedback textarea').fill('Nice page');
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    await waitFor(() => received.some((r) => r.path === 'POST /v1/reports'));
    const report = JSON.parse(received.find((r) => r.path === 'POST /v1/reports')!.body.toString());
    expect(report.kind).toBe('comment');
    expect('screenshot_upload_id' in report).toBe(false);
    expect(received.some((r) => r.path === 'POST /v1/uploads')).toBe(false);

    await p.getByRole('button', { name: 'Send feedback' }).click();
    await expect.poll(() => p.getByRole('dialog').isVisible()).toBe(true);
    await p.keyboard.press('Escape');
    await expect.poll(() => p.getByRole('dialog').isVisible()).toBe(false);
    await p.close();
  });

  it('opens as a full-width bottom sheet on a phone, with Send reachable', async () => {
    const p = await browser.newPage({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    await p.goto(`${base}/page`);
    await p.getByRole('button', { name: 'Send feedback' }).click();
    // A bug takes a screenshot by default, which makes the panel as tall as it gets.
    await expect.poll(() => p.locator('tetsu-feedback canvas').count()).toBe(1);

    const panel = (await p.locator('tetsu-feedback .panel').boundingBox())!;
    expect(panel.x).toBe(0);
    expect(panel.width).toBe(375);
    expect(Math.round(panel.y + panel.height)).toBe(667);
    expect(panel.y).toBeGreaterThan(0);

    const send = (await p.getByRole('button', { name: 'Send', exact: true }).boundingBox())!;
    expect(send.y + send.height).toBeLessThanOrEqual(667);
    expect(send.height).toBeGreaterThanOrEqual(44);
    // Under 16px, iOS zooms the page when the textarea takes focus.
    const fontSize = await p.locator('tetsu-feedback textarea').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);
    await p.close();
  });

  it('keeps the floating card on a wide screen', async () => {
    const p = await open('/page');
    await p.getByRole('button', { name: 'Send feedback' }).click();
    await expect.poll(() => p.getByRole('dialog').isVisible()).toBe(true);
    const panel = (await p.locator('tetsu-feedback .panel').boundingBox())!;
    expect(panel.width).toBe(380);
    expect(panel.x + panel.width).toBe(800 - 16);
    await p.close();
  });

  it('renders as an inline form that sends an attached image, masked where the user drew', async () => {
    const p = await open('/form');
    const form = p.getByRole('form', { name: 'Send feedback' });
    await expect.poll(() => form.isVisible()).toBe(true);
    // No floating button, no dialog, no page capture: the form sits in the page flow.
    expect(await p.getByRole('button', { name: 'Send feedback' }).count()).toBe(0);
    expect(await p.getByRole('dialog').count()).toBe(0);
    expect(await p.locator('tetsu-feedback .panel').evaluate((el) => getComputedStyle(el).position)).toBe('static');
    expect(await p.getByRole('checkbox', { name: 'Include a screenshot' }).count()).toBe(0);
    expect(await p.locator('tetsu-feedback canvas').count()).toBe(0);
    expect(await p.getByRole('button', { name: 'Cancel' }).count()).toBe(0);

    // A 200x100 image: left half red, right half blue.
    const png = Buffer.from(
      await p.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 200;
        c.height = 100;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(0, 0, 100, 100);
        ctx.fillStyle = '#0000ff';
        ctx.fillRect(100, 0, 100, 100);
        return c.toDataURL('image/png').split(',')[1]!;
      }),
      'base64',
    );
    await p.getByLabel('Attach an image').setInputFiles({ name: 'phone.png', mimeType: 'image/png', buffer: png });
    await expect.poll(() => p.locator('tetsu-feedback canvas').count()).toBe(1);

    // Cover the red half.
    const preview = (await p.locator('tetsu-feedback canvas').boundingBox())!;
    await p.mouse.move(preview.x + 1, preview.y + 1);
    await p.mouse.down();
    await p.mouse.move(preview.x + preview.width / 2 - 1, preview.y + preview.height - 1, { steps: 5 });
    await p.mouse.up();

    await p.locator('tetsu-feedback textarea').fill('The order total is wrong');
    await p.getByRole('button', { name: 'Send', exact: true }).click();
    await waitFor(() => received.some((r) => r.path === 'POST /v1/reports'));

    const put = received.find((r) => r.path.startsWith('PUT /v1/uploads/'))!;
    expect(put.headers['content-type']).toBe('image/webp');
    expect(isMask(await pixels(p, put.body, 'image/webp', { x: 10, y: 10, width: 70, height: 80 }))).toBe(true);
    expect(isMask(await pixels(p, put.body, 'image/webp', { x: 120, y: 10, width: 70, height: 80 }))).toBe(false);

    const report = JSON.parse(received.find((r) => r.path === 'POST /v1/reports')!.body.toString());
    expect(report).toMatchObject({ kind: 'bug', text: 'The order total is wrong', screenshot_upload_id: put.path.split('/')[3] });
    // The page the user came from, not the form page, with its query stripped.
    expect(report.context.url).toBe(`${base}/orders/42`);

    // The form stays, emptied, and says it was sent.
    await expect.poll(() => p.locator('tetsu-feedback .status').textContent()).toBe('Thanks! Your report was sent.');
    expect(await form.isVisible()).toBe(true);
    expect(await p.locator('tetsu-feedback textarea').inputValue()).toBe('');
    expect(await p.locator('tetsu-feedback canvas').count()).toBe(0);
    await p.close();
  });

  it('rejects a file that is not an image in the inline form', async () => {
    const p = await open('/form');
    await expect.poll(() => p.getByRole('form', { name: 'Send feedback' }).isVisible()).toBe(true);
    await p.getByLabel('Attach an image').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect.poll(() => p.locator('tetsu-feedback .status').textContent()).toBe('Could not read that image.');
    expect(await p.locator('tetsu-feedback canvas').count()).toBe(0);
    await p.close();
  });

  it('shows no button when the ticket endpoint answers 401', async () => {
    const p = await open('/noticket');
    await waitFor(() => received.some((r) => r.path === 'POST /api/ticket-401'));
    await p.waitForTimeout(300);
    expect(await p.locator('tetsu-feedback button').count()).toBe(0);
    await p.close();
  });
});
