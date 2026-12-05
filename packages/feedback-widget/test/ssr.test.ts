import { expect, it } from 'vitest';

it('imports in a server environment without window or customElements', async () => {
  expect(typeof (globalThis as { window?: unknown }).window).toBe('undefined');
  expect(typeof (globalThis as { customElements?: unknown }).customElements).toBe('undefined');
  const mod = await import('../src/index.ts');
  expect(typeof mod.defineTetsuFeedback).toBe('function');
  expect(() => mod.defineTetsuFeedback()).not.toThrow();
});
