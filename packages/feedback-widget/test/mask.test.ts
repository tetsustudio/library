// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { collectMaskRects, MASK_SELECTOR } from '../src/index.ts';

describe('collectMaskRects', () => {
  it('collects password inputs and data-feedback-mask elements relative to the root', () => {
    document.body.innerHTML = `
      <input id="pw" type="password" value="hunter2">
      <input id="plain" type="text">
      <div id="m" data-feedback-mask>secret</div>`;
    const boxes: Record<string, DOMRect> = {
      pw: new DOMRect(10, 20, 100, 30),
      m: new DOMRect(50, 200, 80, 40),
      plain: new DOMRect(0, 0, 10, 10),
    };
    for (const [id, rect] of Object.entries(boxes)) {
      document.getElementById(id)!.getBoundingClientRect = () => rect;
    }
    document.documentElement.getBoundingClientRect = () => new DOMRect(0, -100, 1000, 2000);

    expect(MASK_SELECTOR).toBe('input[type="password"], [data-feedback-mask]');
    expect(collectMaskRects(document.documentElement)).toEqual([
      { x: 10, y: 120, width: 100, height: 30 },
      { x: 50, y: 300, width: 80, height: 40 },
    ]);
  });
});
