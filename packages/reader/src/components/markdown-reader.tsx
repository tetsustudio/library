'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { ReaderProvider, useReaderContext, useTranslation } from '../context.js'
import type { ReaderProps } from '../types.js'
import { EpubReaderView } from './epub-reader.js'
import { Button } from './ui/button.js'

/**
 * What a book does not need: the reader gives everything the book's font and
 * background, which flattens code and tables. Backgrounds are translucent so
 * they work on every reading theme. No vh or vw: see `injectStyles`.
 */
const MARKDOWN_CSS = `
  pre, pre *, code, kbd {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
    font-size: 0.9em !important;
    text-align: left !important;
  }
  pre * { font-size: 1em !important; }
  pre {
    overflow-x: auto !important;
    padding: 0.8em 1em !important;
    border-radius: 8px !important;
    background: rgba(128, 128, 128, 0.16) !important;
  }
  :not(pre) > code {
    padding: 0.1em 0.3em !important;
    border-radius: 4px !important;
    background: rgba(128, 128, 128, 0.16) !important;
    overflow-wrap: anywhere;
  }
  pre code { background: transparent !important; }
  table {
    display: block !important;
    max-width: 100% !important;
    overflow-x: auto !important;
    border-collapse: collapse !important;
    margin: 1em 0 !important;
  }
  th, td { border: 1px solid rgba(128, 128, 128, 0.45) !important; padding: 0.4em 0.7em !important; text-align: left !important; }
  th { font-weight: 700 !important; }
  blockquote { margin: 1em 0 !important; padding-left: 1em !important; border-left: 3px solid rgba(128, 128, 128, 0.6) !important; }
  hr { border: 0 !important; border-top: 1px solid rgba(128, 128, 128, 0.45) !important; }
  /* Sections of one document, not chapters: no chapter-sized gap between them. */
  body:has(> section[data-continued]) { padding-top: 0.5rem !important; }
  body:has(> section) { padding-bottom: 0.5rem !important; }
  /* The floating header covers what the index jumps to. */
  h1, h2, h3, h4, h5, h6 { scroll-margin-top: 4.5rem; }
  mi { text-transform: none !important; }
  mi.math-letter { font-style: italic !important; }
  math[display="block"] { overflow-x: auto; overflow-y: hidden; padding: 0.3em 0; }
  a[href] { overflow-wrap: anywhere; }
`

/** Markdown reader: the file becomes an EPUB in memory and the EPUB reader opens it. */
export function MarkdownReaderView(props: ReaderProps) {
  const { src, bookId, title, onExit } = props
  const context = useReaderContext()
  const { t } = useTranslation()
  const { storage } = context
  const [epub, setEpub] = useState<{ of: string; url: string } | null>(null)

  useEffect(() => {
    const abort = new AbortController()
    let url = ''
    async function build() {
      try {
        const stored = await storage?.getFile(bookId).catch(() => null)
        if (abort.signal.aborted) return
        let markdown: string
        if (stored) {
          markdown = await stored.text()
        } else {
          const res = await fetch(src, { signal: abort.signal })
          if (!res.ok) throw new Error(`${src}: ${res.status}`)
          markdown = await res.text()
        }
        const { markdownToEpub } = await import('../lib/markdown-epub.js')
        const bytes = await markdownToEpub({ markdown, title, baseUrl: new URL(src, document.baseURI).href })
        if (abort.signal.aborted) return
        url = URL.createObjectURL(new Blob([bytes], { type: 'application/epub+zip' }))
      } catch (err) {
        if (abort.signal.aborted) return
        console.error('Could not open the markdown file:', err)
      }
      // Without a URL the EPUB reader shows its "not available" screen.
      setEpub({ of: src, url })
    }
    void build()
    return () => {
      abort.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [src, bookId, title, storage])

  // The offline copy is the Markdown: the EPUB reader must not open it as an EPUB.
  const inner = useMemo(() => ({ ...context, storage: undefined }), [context])

  if (!epub || epub.of !== src) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-background text-foreground">
        {onExit && (
          <Button
            variant="ghost"
            className="absolute left-4 top-[calc(0.875rem+env(safe-area-inset-top,0px))] h-9 w-9 p-0"
            aria-label={t('back')}
            title={t('back')}
            onClick={onExit}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t('loadingBook')}
        </div>
      </div>
    )
  }

  return (
    <ReaderProvider value={inner}>
      <EpubReaderView {...props} src={epub.url} contentCss={MARKDOWN_CSS} />
    </ReaderProvider>
  )
}
