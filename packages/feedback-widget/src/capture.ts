import { collectMaskRects, MASK_SELECTOR, paintRects } from './mask.ts';

export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;

/**
 * Draws the page into a canvas (no screen-share permission). The widget host is left out, and every
 * password input and `[data-feedback-mask]` element is blanked in the clone and covered by an opaque
 * rectangle on the final pixels.
 */
export async function capturePage(exclude: Element): Promise<HTMLCanvasElement> {
  const { domToCanvas } = await import('modern-screenshot');
  const root = document.documentElement;
  const rects = collectMaskRects(root);
  // Absolutely positioned layouts can leave <html> with no height; render its full scroll area.
  const width = Math.max(root.scrollWidth, root.clientWidth);
  const height = Math.max(root.scrollHeight, root.clientHeight);
  const canvas = await domToCanvas(root, {
    width,
    height,
    scale: 1,
    backgroundColor: getComputedStyle(document.body).backgroundColor || '#ffffff',
    filter: (node) => node !== exclude,
    onCloneEachNode: (node) => {
      if (!(node instanceof Element) || !node.matches(MASK_SELECTOR)) return;
      if (node instanceof HTMLInputElement) {
        node.value = '';
        node.setAttribute('value', '');
      }
      (node as HTMLElement).style.visibility = 'hidden';
    },
  });
  paintRects(canvas, rects, canvas.width / width);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
}

/** WebP when the browser encodes it, PNG otherwise; halves the size until it fits in 5 MB. */
export async function canvasToUpload(canvas: HTMLCanvasElement): Promise<Blob> {
  let current = canvas;
  for (let i = 0; i < 4; i++) {
    const webp = await toBlob(current, 'image/webp');
    const blob = webp?.type === 'image/webp' ? webp : await toBlob(current, 'image/png');
    if (blob && blob.size <= MAX_SCREENSHOT_BYTES) return blob;
    const smaller = document.createElement('canvas');
    smaller.width = Math.max(1, Math.floor(current.width / 2));
    smaller.height = Math.max(1, Math.floor(current.height / 2));
    smaller.getContext('2d')?.drawImage(current, 0, 0, smaller.width, smaller.height);
    current = smaller;
  }
  throw new Error('screenshot too large');
}

/** Longest side of an attached image; larger photos are scaled down before the preview. */
export const MAX_IMAGE_SIDE = 2560;

/**
 * Decodes an image file from the device into a canvas. Re-encoding it later drops its metadata
 * (EXIF location, camera); anything that is not a decodable image is rejected.
 */
export async function imageToCanvas(file: Blob): Promise<HTMLCanvasElement> {
  if (!file.type.startsWith('image/')) throw new Error('not an image');
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}
