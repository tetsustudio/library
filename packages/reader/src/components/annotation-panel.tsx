'use client'

import { useEffect, useRef, useState } from 'react'
import { Highlighter, Loader2, Trash2, X } from 'lucide-react'
import { useTranslation } from '../context.js'
import { ANNOTATION_NOTE_MAX } from '../lib/annotations.js'
import type { AnnotationsState } from '../hooks/use-annotations.js'

interface AnnotationPanelProps {
  state: AnnotationsState
  /** Tema de lectura, para que el panel no desentone con el libro. */
  theme: string
  customColors: { bg: string; text: string }
}

/**
 * Los colores del panel, por tema. Van en `style` y no en clases: el reset de
 * `dist/styles.css` (`.trd-root *{border:0 solid}`,
 * `.trd-root button{background-color:transparent}`) queda despues de las
 * utilidades y les gana, asi que `border` o `bg-foreground` no pintaban.
 */
function panelColors(theme: string, customColors: { bg: string; text: string }) {
  if (theme === 'custom') return { bg: customColors.bg, text: customColors.text, border: `${customColors.text}30` }
  if (theme === 'light' || theme === 'eink') return { bg: '#ffffff', text: '#0f172a', border: '#e2e8f0' }
  return { bg: '#252525', text: '#f1f5f9', border: '#3f3f46' }
}

/**
 * La barra para subrayar lo seleccionado y el panel de un subrayado (su nota,
 * borrarlo). Se monta solo con el adapter `annotations`.
 *
 * Los clicks no suben: el contenedor del lector usa el click para mostrar u
 * ocultar los controles y para pasar de pagina.
 */
export function AnnotationPanel({ state, theme, customColors }: AnnotationPanelProps) {
  const { t } = useTranslation()
  const { selection, active, busy, error } = state
  const [draft, setDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  // El borrador arranca con la nota del subrayado que se abrio.
  useEffect(() => {
    setDraft(active?.note ?? '')
  }, [active?.id, active?.note])

  // Al abrir un subrayado el foco va a la nota; al cerrarlo, vuelve adonde estaba.
  const activeId = active?.id ?? null
  useEffect(() => {
    setConfirmDelete(false)
    if (!activeId) return
    const previous = document.activeElement
    returnFocusRef.current = previous instanceof HTMLElement && previous !== document.body ? previous : null
    noteRef.current?.focus()
    return () => {
      const target = returnFocusRef.current
      returnFocusRef.current = null
      if (target?.isConnected) target.focus()
    }
  }, [activeId])

  // Escape cierra el panel, o descarta la seleccion si solo esta la barra.
  const hasSelection = !!selection
  const { close, clearSelection } = state
  useEffect(() => {
    if (!activeId && !hasSelection) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      if (activeId) close()
      else clearSelection()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [activeId, hasSelection, close, clearSelection])

  const colors = panelColors(theme, customColors)
  const surface = {
    backgroundColor: colors.bg,
    color: colors.text,
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: colors.border,
  } as const
  const fieldBorder = { borderStyle: 'solid', borderWidth: 1, borderColor: `${colors.text}33` } as const
  const primary = { backgroundColor: colors.text, color: colors.bg } as const
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <>
      {selection && !active && (
        <div
          role="toolbar"
          aria-label={t('highlight')}
          onClick={stop}
          onMouseDown={stop}
          className="absolute bottom-14 left-1/2 z-45 flex -translate-x-1/2 items-center gap-1 rounded-full p-1"
          style={surface}
        >
          <button
            type="button"
            onClick={() => state.create()}
            disabled={busy}
            className="flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors hover:bg-slate-500/15 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Highlighter className="h-4 w-4" />}
            {t('highlight')}
          </button>
          <button
            type="button"
            onClick={state.clearSelection}
            className="h-10 rounded-full px-4 text-sm opacity-70 transition-colors hover:bg-slate-500/15 hover:opacity-100"
          >
            {t('cancel')}
          </button>
        </div>
      )}

      {active && (
        <div
          role="dialog"
          aria-label={t('highlightTitle')}
          onClick={stop}
          onMouseDown={stop}
          className="absolute bottom-12 left-4 right-4 z-45 mx-auto max-w-md rounded-2xl p-5"
          style={surface}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold">
              <Highlighter className="h-4 w-4 opacity-60" />
              {t('highlightTitle')}
            </h3>
            <button
              type="button"
              onClick={state.close}
              aria-label={t('close')}
              title={t('close')}
              className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full opacity-70 transition-colors hover:bg-slate-500/15 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <blockquote
            className="mb-3 line-clamp-4 pl-3 text-xs italic opacity-80"
            style={{ borderLeftStyle: 'solid', borderLeftWidth: 2, borderLeftColor: `${colors.text}4d` }}
          >
            {active.quote}
          </blockquote>
          <label className="mb-1 block text-xs font-medium opacity-70" htmlFor="trd-annotation-note">
            {t('noteLabel')}
          </label>
          <textarea
            ref={noteRef}
            id="trd-annotation-note"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={ANNOTATION_NOTE_MAX}
            rows={3}
            placeholder={t('notePlaceholder')}
            className="w-full resize-y rounded-lg bg-transparent p-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-current/40"
            style={fieldBorder}
          />
          {confirmDelete ? (
            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <span role="status" className="mr-auto text-xs">
                {t('deleteHighlightConfirm')}
              </span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="h-10 rounded-lg px-3 text-xs font-medium opacity-70 transition-colors hover:bg-slate-500/15 hover:opacity-100"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={() => state.remove(active.id)}
                disabled={busy}
                autoFocus
                className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                {t('deleteHighlightYes')}
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={busy}
                className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t('deleteHighlight')}
              </button>
              <button
                type="button"
                onClick={() => state.saveNote(active.id, draft)}
                disabled={busy}
                className="flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold transition-opacity disabled:opacity-50"
                style={primary}
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {t('saveNote')}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 rounded-full bg-foreground px-4 py-2.5 text-xs font-semibold text-background"
        >
          {t(error)}
        </div>
      )}
    </>
  )
}
