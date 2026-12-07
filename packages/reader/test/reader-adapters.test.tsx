// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

// pdf.js and epubjs are loaded with dynamic import() by the readers; jsdom has
// no canvas or iframes worth rendering, so both are replaced by small fakes.
const fakePdf = {
  numPages: 3,
  getOutline: async () => [],
  getPage: async () => ({
    view: [0, 0, 600, 800],
    getViewport: () => ({ width: 600, height: 800, transform: [1, 0, 0, 1, 0, 0] }),
    render: () => ({ promise: Promise.resolve() }),
    getTextContent: async () => ({ items: [] }),
    getOperatorList: async () => ({ fnArray: [], argsArray: [] }),
  }),
}
const getDocument = vi.fn(() => ({ promise: Promise.resolve(fakePdf) }))
vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => ({ GlobalWorkerOptions: {}, getDocument, OPS: {} }))

// The fake rendition keeps its event handlers and the highlight layer, so the
// annotation tests can fire a selection and see what gets painted.
const epubFake = vi.hoisted(() => ({
  handlers: {} as Record<string, (...args: any[]) => void>,
  highlight: null as any,
  remove: null as any,
  display: null as any,
}))

vi.mock('epubjs', () => {
  epubFake.highlight = vi.fn()
  epubFake.remove = vi.fn()
  epubFake.display = vi.fn(() => Promise.resolve())
  const rendition = {
    hooks: { content: { register: () => {} } },
    on: (event: string, fn: (...args: any[]) => void) => { epubFake.handlers[event] = fn },
    off: (event: string) => { delete epubFake.handlers[event] },
    annotations: { highlight: (...args: any[]) => epubFake.highlight(...args), remove: (...args: any[]) => epubFake.remove(...args) },
    themes: { register: () => {}, select: () => {}, default: () => {}, _themes: {} },
    getContents: () => [],
    resize: () => {},
    destroy: () => {},
    display: (...args: any[]) => epubFake.display(...args),
    currentLocation: () => null,
    prev: () => {},
    next: () => Promise.resolve(),
  }
  const book = {
    renderTo: () => rendition,
    ready: Promise.resolve(),
    loaded: { navigation: Promise.resolve({ toc: [] }) },
    locations: { generate: () => Promise.resolve(), total: 0 },
    destroy: () => {},
  }
  return { default: () => book }
})

import { EpubReader, PdfReader, Reader } from '../src/index.js'

beforeEach(() => {
  getDocument.mockClear()
  localStorage.clear()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  // jsdom has no layout: the readers scroll pages into view.
  Element.prototype.scrollIntoView = () => {}
  Object.defineProperty(document.documentElement, 'requestFullscreen', { value: () => Promise.resolve(), configurable: true })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const base = { src: '/books/demo.pdf', bookId: 'demo', title: 'Demo book', googleFonts: false }

describe('PdfReader adapters', () => {
  it('calls onExit from the back button', async () => {
    const onExit = vi.fn()
    render(<PdfReader {...base} onExit={onExit} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('hides the back button without onExit', () => {
    render(<PdfReader {...base} />)
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
  })

  it('hides translation without a translate adapter and shows it with one', () => {
    const { unmount } = render(<PdfReader {...base} />)
    expect(screen.queryByTitle('Translate')).toBeNull()
    unmount()
    render(<PdfReader {...base} translate={async (text) => text} />)
    expect(screen.getByTitle('Translate')).toBeTruthy()
  })

  it('uses the labels it is given', async () => {
    render(<PdfReader {...base} onExit={() => {}} labels={{ back: 'Volver' }} />)
    expect(await screen.findByRole('button', { name: 'Volver' })).toBeTruthy()
  })

  it('loads pdf.js files from assetBaseUrl', async () => {
    render(<PdfReader {...base} assetBaseUrl="/static/reader" />)
    await waitFor(() => expect(getDocument).toHaveBeenCalled())
    expect(getDocument).toHaveBeenCalledWith(expect.objectContaining({
      url: '/books/demo.pdf',
      cMapUrl: '/static/reader/pdfjs/cmaps/',
      standardFontDataUrl: '/static/reader/pdfjs/standard_fonts/',
      wasmUrl: '/static/reader/pdfjs/wasm/',
    }))
  })

  it('opens the offline copy from storage instead of src', async () => {
    const storage = { getFile: vi.fn(async () => new Blob(['%PDF'])) }
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:offline-copy')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    render(<PdfReader {...base} storage={storage} />)
    await waitFor(() => expect(getDocument).toHaveBeenLastCalledWith(expect.objectContaining({ url: 'blob:offline-copy' })))
    expect(storage.getFile).toHaveBeenCalledWith('demo')
  })

  it('shows the missing-book screen on a 404 and exits from it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))
    const onExit = vi.fn()
    render(<PdfReader {...base} onExit={onExit} />)
    expect(await screen.findByText('Book not available')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(onExit).toHaveBeenCalled()
  })
})

describe('EpubReader adapters', () => {
  const epub = { ...base, src: '/books/demo.epub' }

  it('calls onExit from the back button', async () => {
    const onExit = vi.fn()
    render(<EpubReader {...epub} onExit={onExit} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it('lists translation in the menu only with a translate adapter', async () => {
    const { unmount } = render(<EpubReader {...epub} />)
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.queryByRole('menuitem', { name: 'Translate' })).toBeNull()
    expect(screen.getByRole('menuitem', { name: 'Contents' })).toBeTruthy()
    unmount()
    render(<EpubReader {...epub} translate={async (text) => text} />)
    fireEvent.click(screen.getByRole('button', { name: 'More options' }))
    expect(screen.getByRole('menuitem', { name: 'Translate' })).toBeTruthy()
  })
})

describe('EpubReader annotations', () => {
  const epub = { ...base, src: '/books/demo.epub' }
  const range = 'epubcfi(/6/4!/4,/2/1:0,/2/1:9)'
  const stored = { id: 'n1', locator: range, quote: 'Era una noche', note: 'ojo' }

  const adapter = () => ({
    load: vi.fn(async () => [stored]),
    save: vi.fn(async (draft: any) => ({ id: draft.id ?? 'n2', locator: draft.locator, quote: draft.quote, note: draft.note })),
    remove: vi.fn(async () => {}),
  })

  /** What epubjs hands to `selected`: the range CFI and the section contents. */
  const select = (text: string, cfi = range) => {
    const contents = {
      document: document.implementation.createHTMLDocument('x'),
      window: { getSelection: () => ({ toString: () => text, removeAllRanges: () => {} }) },
    }
    act(() => epubFake.handlers.selected?.(cfi, contents))
  }

  beforeEach(() => {
    for (const key of Object.keys(epubFake.handlers)) delete epubFake.handlers[key]
    epubFake.highlight.mockClear()
    epubFake.remove.mockClear()
    epubFake.display.mockClear()
  })

  it('without the adapter it never listens to the selection', async () => {
    render(<EpubReader {...epub} />)
    await waitFor(() => expect(epubFake.display).toHaveBeenCalled())
    expect(epubFake.handlers.selected).toBeUndefined()
    expect(epubFake.highlight).not.toHaveBeenCalled()
  })

  it('loads the stored highlights and paints them in verdigris', async () => {
    const annotations = adapter()
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.highlight).toHaveBeenCalled())
    expect(annotations.load).toHaveBeenCalledWith('demo')
    const [cfi, data, , className, styles] = epubFake.highlight.mock.calls[0]
    expect(cfi).toBe(range)
    expect(data).toEqual({ id: 'n1' })
    expect(className).toBe('trd-annotation')
    expect(styles.fill).toBe('#2a9d8f')
  })

  it('highlights a selection: saves it without dates and paints what came back', async () => {
    const annotations = adapter()
    annotations.load.mockResolvedValue([])
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.handlers.selected).toBeTypeOf('function'))

    select('  Era una\n   noche ')
    fireEvent.click(await screen.findByRole('button', { name: 'Highlight' }))

    await waitFor(() => expect(annotations.save).toHaveBeenCalledTimes(1))
    expect(annotations.save).toHaveBeenCalledWith({ bookId: 'demo', locator: range, quote: 'Era una noche', note: null })
    await waitFor(() => expect(epubFake.highlight).toHaveBeenCalledWith(range, { id: 'n2' }, expect.any(Function), 'trd-annotation', expect.any(Object)))
    // The note panel opens right away.
    expect(await screen.findByRole('dialog', { name: 'Highlight' })).toBeTruthy()
  })

  it('the note panel takes focus when it opens and Escape closes it', async () => {
    const annotations = adapter()
    annotations.load.mockResolvedValue([])
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.handlers.selected).toBeTypeOf('function'))

    select('Era una noche')
    const highlight = await screen.findByRole('button', { name: 'Highlight' })
    highlight.focus()
    fireEvent.click(highlight)

    await screen.findByRole('dialog', { name: 'Highlight' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Note')))
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Highlight' })).toBeNull())
  })

  it('Escape drops the pending selection', async () => {
    const annotations = adapter()
    annotations.load.mockResolvedValue([])
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.handlers.selected).toBeTypeOf('function'))

    select('Era una noche')
    await screen.findByRole('toolbar', { name: 'Highlight' })
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('toolbar', { name: 'Highlight' })).toBeNull())
    expect(annotations.save).not.toHaveBeenCalled()
  })

  it('a failed save shows an error and paints nothing', async () => {
    const annotations = adapter()
    annotations.load.mockResolvedValue([])
    annotations.save.mockRejectedValue(new Error('offline'))
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.handlers.selected).toBeTypeOf('function'))

    select('Era una noche')
    fireEvent.click(await screen.findByRole('button', { name: 'Highlight' }))

    expect((await screen.findByRole('alert')).textContent).toBe('The highlight could not be saved. Check your connection.')
    expect(epubFake.highlight).not.toHaveBeenCalled()
  })

  it('edits the note and deletes the highlight from its panel', async () => {
    const annotations = adapter()
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.highlight).toHaveBeenCalled())

    // Tapping the painted highlight opens it.
    act(() => epubFake.highlight.mock.calls[0][2]())
    const note = await screen.findByLabelText('Note')
    expect((note as HTMLTextAreaElement).value).toBe('ojo')
    fireEvent.change(note, { target: { value: '  nueva  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }))
    await waitFor(() => expect(annotations.save).toHaveBeenCalledWith({ bookId: 'demo', id: 'n1', locator: range, quote: 'Era una noche', note: 'nueva' }))

    act(() => epubFake.highlight.mock.calls.at(-1)[2]())
    fireEvent.click(await screen.findByRole('button', { name: 'Delete highlight' }))
    // Borrar pide confirmacion: el primer toque no borra nada.
    expect(annotations.remove).not.toHaveBeenCalled()
    expect(screen.getByText('Delete this highlight and its note?')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))
    await waitFor(() => expect(annotations.remove).toHaveBeenCalledWith('n1', 'demo'))
    await waitFor(() => expect(epubFake.remove).toHaveBeenCalledWith(range, 'highlight'))
  })

  it('ignores a selection that is not a range or has no text', async () => {
    const annotations = adapter()
    render(<EpubReader {...epub} annotations={annotations} />)
    await waitFor(() => expect(epubFake.handlers.selected).toBeTypeOf('function'))
    select('   ')
    select('texto', 'epubcfi(/6/4!/4/2/1:0)')
    expect(screen.queryByRole('button', { name: 'Highlight' })).toBeNull()
  })

  it('opens at initialLocator (the start of the range) instead of the stored position', async () => {
    render(
      <EpubReader {...epub} initialLocator={range} initialProgress={{ locator: 'epubcfi(/6/8!/4/2/1:0)', percent: 40 }} />
    )
    await waitFor(() => expect(epubFake.display).toHaveBeenCalled())
    expect(epubFake.display).toHaveBeenCalledWith('epubcfi(/6/4!/4/2/1:0)')
  })

  it('without initialLocator it still opens at the stored position', async () => {
    render(<EpubReader {...epub} initialProgress={{ locator: 'epubcfi(/6/8!/4/2/1:0)', percent: 40 }} />)
    await waitFor(() => expect(epubFake.display).toHaveBeenCalled())
    expect(epubFake.display).toHaveBeenCalledWith('epubcfi(/6/8!/4/2/1:0)')
  })
})

describe('Reader', () => {
  it('picks the PDF reader for .pdf and the EPUB reader otherwise', () => {
    const { unmount } = render(<Reader {...base} />)
    expect(screen.getByTitle('Adjustable Text View')).toBeTruthy() // PDF view-mode toggle
    unmount()
    render(<Reader {...base} src="/books/demo.epub" />)
    expect(screen.getByRole('button', { name: 'More options' })).toBeTruthy()
  })

  it('honors an explicit format', () => {
    render(<Reader {...base} src="/api/books/1/file" format="pdf" />)
    expect(screen.getByTitle('Adjustable Text View')).toBeTruthy()
  })

  it('scopes everything under .trd-root and applies the dark mode', () => {
    const { container } = render(<Reader {...base} mode="dark" />)
    const root = container.firstElementChild!
    expect(root.className).toBe('trd-root dark')
  })
})
