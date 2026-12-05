import { describe, expect, it, vi } from 'vitest';
import {
  buildContext,
  captureDefault,
  createConsoleBuffer,
  installConsoleCapture,
  sanitizeUrl,
} from '../src/index.ts';

describe('sanitizeUrl', () => {
  it('drops query and hash by default', () => {
    expect(sanitizeUrl('https://app.example.com/review/42?fb=SECRET&step=2#top')).toBe(
      'https://app.example.com/review/42',
    );
  });

  it('keeps only the allowed params, never the hash', () => {
    expect(sanitizeUrl('https://app.example.com/x?fb=SECRET&step=2&tab=a#top', ['step', 'tab'])).toBe(
      'https://app.example.com/x?step=2&tab=a',
    );
    expect(sanitizeUrl('https://app.example.com/x?fb=SECRET#top', ['step'])).toBe('https://app.example.com/x');
  });
});

describe('console buffer', () => {
  it('keeps the last 20 entries, each cut to 500 characters', () => {
    const buffer = createConsoleBuffer();
    for (let i = 0; i < 25; i++) buffer.push(`error ${i} ${'x'.repeat(600)}`, new Date('2026-11-15T10:00:00Z'));
    const list = buffer.list();
    expect(list).toHaveLength(20);
    expect(list[0]?.message.startsWith('error 5 ')).toBe(true);
    expect(list[19]?.message.startsWith('error 24 ')).toBe(true);
    expect(list.every((e) => e.message.length === 500)).toBe(true);
    expect(list[0]?.at).toBe('2026-11-15T10:00:00.000Z');
  });

  it('captures console.error, window errors and unhandled rejections', () => {
    const target = new EventTarget();
    const original = vi.fn();
    const fakeConsole = { error: original };
    const buffer = createConsoleBuffer();
    const uninstall = installConsoleCapture(buffer, target, fakeConsole);

    fakeConsole.error('boom', new Error('inner'));
    target.dispatchEvent(Object.assign(new Event('error'), { message: 'window boom' }));
    target.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: new Error('rejected boom') }));

    expect(original).toHaveBeenCalledOnce();
    expect(buffer.list().map((e) => e.message)).toEqual(['boom Error: inner', 'window boom', 'Error: rejected boom']);

    uninstall();
    fakeConsole.error('after');
    expect(buffer.list()).toHaveLength(3);
    expect(fakeConsole.error).toBe(original);
  });
});

describe('buildContext', () => {
  const base = {
    href: 'https://app.example.com/a?fb=SECRET#x',
    title: 'Checkout',
    userAgent: 'UA/1.0',
    width: 390,
    height: 844,
    locale: 'es-AR',
  };

  it('builds the report context', () => {
    expect(
      buildContext({ ...base, urlParams: [], appVersion: '1.4.2', consoleErrors: [{ message: 'm', at: 't' }] }),
    ).toEqual({
      url: 'https://app.example.com/a',
      screen: 'Checkout',
      app_version: '1.4.2',
      user_agent: 'UA/1.0',
      viewport: '390x844',
      locale: 'es-AR',
      console_errors: [{ message: 'm', at: 't' }],
    });
  });

  it('prefers the screen attribute and omits what the app did not give', () => {
    const ctx = buildContext({ ...base, urlParams: [], screen: 'Pago' });
    expect(ctx.screen).toBe('Pago');
    expect('app_version' in ctx).toBe(false);
    expect('console_errors' in ctx).toBe(false);
  });
});

describe('captureDefault', () => {
  it('is on for bugs and off for comments', () => {
    expect(captureDefault('bug')).toBe(true);
    expect(captureDefault('comment')).toBe(false);
  });
});
