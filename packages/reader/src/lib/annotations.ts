import type { ReaderAnnotation } from '../types.js'

/**
 * Subrayados del EPUB: lo puro. El pintado y la seleccion viven en
 * `hooks/use-annotations.ts`; aca solo lo que se puede probar sin epubjs ni DOM.
 */

/** Topes de la cita y de la nota. Son los mismos que pone la base de la app (glimpse). */
export const ANNOTATION_QUOTE_MAX = 4000
export const ANNOTATION_NOTE_MAX = 5000

/** El color del subrayado: verdigris, el acento de la app. Uno solo en esta version. */
export const HIGHLIGHT_COLOR = '#2a9d8f'

/**
 * La cita de una seleccion. El texto del EPUB viene con los saltos y las
 * sangrias del HTML; se colapsan como los colapsa el render, y se corta en el
 * tope de la base para que guardar nunca falle por largo.
 */
export function quoteFromSelection(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim().slice(0, ANNOTATION_QUOTE_MAX)
}

/** La nota que se guarda: sin bordes, acotada, y `null` si quedo vacia. */
export function normalizeNote(note: string | null | undefined): string | null {
  const limpia = (note ?? '').trim().slice(0, ANNOTATION_NOTE_MAX)
  return limpia ? limpia : null
}

/** `epubcfi(base,inicio,fin)`: el CFI de un rango, que es lo unico que se subraya. */
export function isRangeCfi(cfi: string): boolean {
  return /^epubcfi\([^,()]+,[^,()]+,[^,()]+\)$/.test(cfi)
}

/**
 * El punto donde empieza un rango: la base mas el primer tramo. Para abrir el
 * libro en un subrayado: `display()` con el punto no depende de como resuelva
 * epubjs un rango entero.
 */
export function rangeStartCfi(cfi: string): string {
  if (!isRangeCfi(cfi)) return cfi
  const [base, start] = cfi.slice('epubcfi('.length, -1).split(',')
  return `epubcfi(${base}${start})`
}

/** Agrega `annotation` o reemplaza la del mismo id, en su lugar. */
export function upsertAnnotation(list: ReaderAnnotation[], annotation: ReaderAnnotation): ReaderAnnotation[] {
  const at = list.findIndex(a => a.id === annotation.id)
  if (at === -1) return [...list, annotation]
  const next = list.slice()
  next[at] = annotation
  return next
}

export function withoutAnnotation(list: ReaderAnnotation[], id: string): ReaderAnnotation[] {
  return list.filter(a => a.id !== id)
}

/**
 * Los estilos del rectangulo SVG que epubjs pone sobre el pasaje, por tema.
 *
 * `multiply` tiñe el fondo sin tapar la letra, pero sobre un fondo oscuro
 * multiplicar da casi negro y el subrayado no se ve: ahi va `normal` con algo
 * mas de opacidad. E-ink no tiene color, asi que es gris.
 */
export function highlightStyles(theme: string): Record<string, string> {
  if (theme === 'eink') return { fill: '#000000', 'fill-opacity': '0.18', 'mix-blend-mode': 'multiply' }
  if (theme === 'dark') return { fill: HIGHLIGHT_COLOR, 'fill-opacity': '0.4', 'mix-blend-mode': 'normal' }
  if (theme === 'custom') return { fill: HIGHLIGHT_COLOR, 'fill-opacity': '0.35', 'mix-blend-mode': 'normal' }
  return { fill: HIGHLIGHT_COLOR, 'fill-opacity': '0.3', 'mix-blend-mode': 'multiply' }
}
