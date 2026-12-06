'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  highlightStyles,
  isRangeCfi,
  normalizeNote,
  quoteFromSelection,
  upsertAnnotation,
  withoutAnnotation,
} from '../lib/annotations.js'
import type { ReaderLabelKey } from '../labels.js'
import type { ReaderAnnotation, ReaderAnnotations } from '../types.js'

/** La clase del rectangulo SVG de cada subrayado. */
export const ANNOTATION_HIGHLIGHT_CLASS = 'trd-annotation'

/** Lo que el usuario selecciono y todavia no subrayo. */
export interface PendingSelection {
  locator: string
  quote: string
}

interface UseAnnotationsOptions {
  bookId: string
  adapter: ReaderAnnotations | undefined
  /** La rendition de epubjs (o null mientras no existe). */
  rendition: any
  /** Que la rendition ya este lista para pintar. */
  ready: boolean
  /** El tema de lectura: el color del subrayado depende de el. */
  theme: string
  /**
   * Si una seleccion se puede subrayar ahora. Con la traduccion prendida el
   * texto del documento no es el del archivo: la cita y los offsets del CFI
   * saldrian del texto traducido.
   */
  canHighlight: boolean
  /** Clase de un elemento que el lector mete en el documento (el resaltado del TTS). */
  foreignClass: string
}

/**
 * Subrayados y notas del EPUB, guardados por la app (`annotations`).
 *
 * Se pintan con `rendition.annotations.highlight`: un SVG encima del iframe,
 * en el documento padre. Asi el documento del libro no se toca —ni sus CFI, ni
 * su texto— y sigue sin scripts (`allowScriptedContent: false`).
 *
 * La lista que manda es la que devolvio la app: nada se pinta antes de que
 * `save` confirme, para que lo que se ve sea lo que quedo guardado.
 */
export function useAnnotations({ bookId, adapter, rendition, ready, theme, canHighlight, foreignClass }: UseAnnotationsOptions) {
  const [annotations, setAnnotations] = useState<ReaderAnnotation[]>([])
  const [selection, setSelection] = useState<PendingSelection | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReaderLabelKey | null>(null)
  const selectionWindowRef = useRef<Window | null>(null)
  const canHighlightRef = useRef(canHighlight)
  canHighlightRef.current = canHighlight
  const enabled = !!adapter

  // Cargar. Si falla (sin conexion), el libro se lee igual, sin subrayados.
  useEffect(() => {
    if (!adapter || !ready) return
    let alive = true
    adapter
      .load(bookId)
      .then(list => {
        if (alive) setAnnotations(list.filter(a => isRangeCfi(a.locator)))
      })
      .catch((err: unknown) => {
        console.warn('No se pudieron cargar los subrayados:', err)
        if (alive) setError('highlightsLoadError')
      })
    return () => {
      alive = false
    }
    // El adapter suele ser un objeto armado en cada render: alcanza con cargar una vez por libro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, enabled, ready])

  // Escuchar la seleccion. epubjs la emite ya con su CFI de rango.
  useEffect(() => {
    if (!enabled || !ready || !rendition) return
    const onSelected = (cfiRange: string, contents: any) => {
      if (!canHighlightRef.current) return
      const doc: Document | undefined = contents?.document
      // Con el resaltado del TTS montado, el DOM tiene un span que el archivo
      // no tiene y el CFI saldria corrido.
      if (doc?.querySelector('.' + foreignClass)) return
      const win: Window | undefined = contents?.window
      const quote = quoteFromSelection(win?.getSelection()?.toString())
      if (!quote || typeof cfiRange !== 'string' || !isRangeCfi(cfiRange)) return
      selectionWindowRef.current = win ?? null
      setActiveId(null)
      setSelection({ locator: cfiRange, quote })
    }
    rendition.on('selected', onSelected)
    return () => {
      rendition.off?.('selected', onSelected)
    }
  }, [enabled, ready, rendition, foreignClass])

  // Pintar. Se repinta todo al cambiar la lista o el tema: el color sale del tema.
  const activeRef = useRef(setActiveId)
  activeRef.current = setActiveId
  useEffect(() => {
    const layer = rendition?.annotations
    if (!enabled || !ready || !layer?.highlight) return
    const styles = highlightStyles(theme)
    const painted: string[] = []
    for (const a of annotations) {
      try {
        layer.highlight(a.locator, { id: a.id }, () => activeRef.current(a.id), ANNOTATION_HIGHLIGHT_CLASS, styles)
        painted.push(a.locator)
      } catch (err) {
        console.warn('No se pudo pintar un subrayado:', a.id, err)
      }
    }
    return () => {
      for (const locator of painted) {
        try {
          layer.remove(locator, 'highlight')
        } catch (err) {
          console.warn('No se pudo despintar un subrayado:', err)
        }
      }
    }
  }, [annotations, theme, enabled, ready, rendition])

  const clearSelection = useCallback(() => {
    selectionWindowRef.current?.getSelection()?.removeAllRanges()
    selectionWindowRef.current = null
    setSelection(null)
  }, [])

  const create = useCallback(async () => {
    if (!adapter || !selection || busy) return
    setBusy(true)
    try {
      const saved = await adapter.save({ bookId, locator: selection.locator, quote: selection.quote, note: null })
      setAnnotations(list => upsertAnnotation(list, saved))
      clearSelection()
      // Abre el panel para que la nota se escriba en el momento, si se quiere.
      setActiveId(saved.id)
    } catch (err) {
      console.warn('No se pudo guardar el subrayado:', err)
      setError('highlightSaveError')
    } finally {
      setBusy(false)
    }
  }, [adapter, selection, busy, bookId, clearSelection])

  const saveNote = useCallback(async (id: string, note: string) => {
    const current = annotations.find(a => a.id === id)
    if (!adapter || !current || busy) return
    setBusy(true)
    try {
      const saved = await adapter.save({ bookId, id, locator: current.locator, quote: current.quote, note: normalizeNote(note) })
      setAnnotations(list => upsertAnnotation(list, saved))
      setActiveId(null)
    } catch (err) {
      console.warn('No se pudo guardar la nota:', err)
      setError('noteSaveError')
    } finally {
      setBusy(false)
    }
  }, [adapter, annotations, busy, bookId])

  const remove = useCallback(async (id: string) => {
    if (!adapter || busy) return
    setBusy(true)
    try {
      await adapter.remove(id, bookId)
      setAnnotations(list => withoutAnnotation(list, id))
      setActiveId(null)
    } catch (err) {
      console.warn('No se pudo borrar el subrayado:', err)
      setError('highlightDeleteError')
    } finally {
      setBusy(false)
    }
  }, [adapter, busy, bookId])

  // Estable: el panel la usa en el efecto que escucha Escape.
  const close = useCallback(() => setActiveId(null), [])

  // El error se va solo: es un aviso, no un bloqueo.
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 4000)
    return () => clearTimeout(timer)
  }, [error])

  return {
    enabled,
    annotations,
    selection,
    active: annotations.find(a => a.id === activeId) ?? null,
    busy,
    error,
    create,
    saveNote,
    remove,
    clearSelection,
    close,
  }
}

export type AnnotationsState = ReturnType<typeof useAnnotations>
