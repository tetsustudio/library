export const MASK_SELECTOR = 'input[type="password"], [data-feedback-mask]';
export const MASK_COLOR = '#000000';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Boxes of every element that must never show in a capture, relative to `root`'s top-left corner. */
export function collectMaskRects(root: Element): Rect[] {
  const origin = root.getBoundingClientRect();
  const rects: Rect[] = [];
  for (const el of root.querySelectorAll(MASK_SELECTOR)) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    rects.push({ x: r.left - origin.left, y: r.top - origin.top, width: r.width, height: r.height });
  }
  return rects;
}

/** Paints opaque rectangles; `scale` maps CSS pixels to canvas pixels. A 1px margin covers anti-aliased edges. */
export function paintRects(canvas: HTMLCanvasElement, rects: readonly Rect[], scale = 1): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d context unavailable');
  ctx.fillStyle = MASK_COLOR;
  for (const r of rects) {
    ctx.fillRect(
      Math.floor((r.x - 1) * scale),
      Math.floor((r.y - 1) * scale),
      Math.ceil((r.width + 2) * scale),
      Math.ceil((r.height + 2) * scale),
    );
  }
}
