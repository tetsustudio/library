// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import JSZip from 'jszip'

const opened = vi.hoisted(() => ({ urls: [] as string[] }))
vi.mock('epubjs', () => ({
  default: (url: string) => {
    opened.urls.push(url)
    const rendition = {
      hooks: { content: { register: () => {} } },
      on: () => {}, off: () => {}, resize: () => {}, destroy: () => {}, prev: () => {},
      annotations: { highlight: () => {}, remove: () => {} },
      themes: { register: () => {}, select: () => {}, default: () => {}, _themes: {} },
      getContents: () => [], currentLocation: () => null,
      display: () => Promise.resolve(), next: () => Promise.resolve(),
    }
    return {
      renderTo: () => rendition,
      ready: Promise.resolve(),
      loaded: { navigation: Promise.resolve({ toc: [] }) },
      locations: { generate: () => Promise.resolve(), total: 0 },
      destroy: () => {},
    }
  },
}))

import { MarkdownReader, Reader, detectFormat } from '../src/index.js'
import { markdownToEpub } from '../src/lib/markdown-epub.js'

const unpack = async (markdown: string, baseUrl?: string) => {
  const zip = await JSZip.loadAsync(await markdownToEpub({ markdown, title: 'A & B', baseUrl }))
  const names = Object.keys(zip.files).filter((n) => /section-\d+\.xhtml$/.test(n)).sort()
  const sections = await Promise.all(names.map((n) => zip.file(n)!.async('string')))
  const read = (n: string) => zip.file(n)!.async('string')
  return { zip, sections, all: sections.join('\n'), read }
}
const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xhtml+xml')

describe('markdownToEpub', () => {
  it('is an EPUB: mimetype first and stored, container, package and well-formed sections', async () => {
    const bytes = await markdownToEpub({ markdown: '# Hi\n\na<br>b & c', title: 'A & B' })
    expect(new TextDecoder().decode(bytes.slice(30, 58))).toBe('mimetypeapplication/epub+zip')
    const { read, sections } = await unpack('# Hi\n\na<br>b & c\n\n- [x] done')
    expect(await read('META-INF/container.xml')).toContain('OEBPS/content.opf')
    for (const xml of [await read('OEBPS/content.opf'), await read('OEBPS/nav.xhtml'), ...sections])
      expect(parse(xml).querySelector('parsererror')).toBeNull()
    expect(await read('OEBPS/content.opf')).toContain('A &amp; B')
  })

  it('makes one section per heading of the shallowest repeated level, with an index', async () => {
    const { sections, read } = await unpack('# Title\n\nintro\n\n## One\n\n### Deep\n\n## Two\n\ntext')
    expect(sections).toHaveLength(3)
    expect(sections[0]).toContain('intro')
    expect(sections[2]).toContain('text')
    const links = [...parse(await read('OEBPS/nav.xhtml')).querySelectorAll('a')]
    expect(links.map((a) => a.textContent)).toEqual(['Title', 'One', 'Deep', 'Two'])
    for (const a of links) {
      const [file, id] = a.getAttribute('href')!.split('#')
      expect(await read(`OEBPS/${file}`)).toContain(`id="${id}"`)
    }
  })

  it('does not split on a # inside a code block, and keeps the code', async () => {
    const { sections } = await unpack('intro\n\n```bash\n# one\n# two\na < b && c\n```')
    expect(sections).toHaveLength(1)
    expect(parse(sections[0]).querySelector('pre code')!.textContent).toBe('# one\n# two\na < b && c\n')
  })

  it('renders tables and math as MathML, without the TeX source as text', async () => {
    const { all } = await unpack('| a | b |\n|---|---|\n| 1 | 2 |\n\n$x^2$\n\n$$\n\\frac{1}{2}\n$$')
    const doc = parse(all)
    expect(doc.querySelectorAll('td')).toHaveLength(2)
    expect(doc.getElementsByTagName('math')).toHaveLength(2)
    expect(doc.documentElement.textContent).not.toContain('\\frac')
  })

  it('keeps math letters readable without a math font', async () => {
    const { all } = await unpack('$x \\in \\mathbb{R}, \\sin y$')
    const letters = [...parse(all).getElementsByTagName('mi')].map((el) => [el.textContent, el.getAttribute('class')])
    expect(letters).toEqual(expect.arrayContaining([['x', 'math-letter'], ['ℝ', null], ['sin', null], ['y', 'math-letter']]))
  })

  it('marks the sections that follow another one, so they are not spaced like chapters', async () => {
    const { sections } = await unpack('## A\n\n## B')
    expect(sections.map((xml) => parse(xml).querySelector('section')!.hasAttribute('data-continued'))).toEqual([false, true])
  })

  it('drops scripts, handlers and javascript: links', async () => {
    const { all } = await unpack(
      '<script>alert(1)</script><img src="x.png" onerror="alert(1)">\n\n[x](javascript:alert(1))\n\n<iframe src="https://e.com"></iframe>',
      'https://app.test/files/doc.md',
    )
    expect(all).not.toMatch(/<script|onerror|javascript:|<iframe/i)
  })

  it('resolves relative links and images against the file, and in-page links to their section', async () => {
    const { all } = await unpack('## A\n\n![i](img/x.png) [o](../other) [b](#b)\n\n## B', 'https://app.test/files/doc.md')
    expect(all).toContain('https://app.test/files/img/x.png')
    expect(all).toContain('https://app.test/other')
    expect(all).toMatch(/href="section-2\.xhtml#b"/)
  })

  it('links footnotes to their notes', async () => {
    const { sections } = await unpack('Text[^1]\n\n[^1]: The note')
    const doc = parse(sections[0])
    const id = doc.querySelector('sup a')!.getAttribute('href')!.split('#')[1]
    expect(doc.getElementById(id)).not.toBeNull()
  })

  it('opens an empty file and one with control characters', async () => {
    for (const text of ['', 'a\u0000b\u000Bc￾']) {
      const { sections } = await unpack(text)
      expect(sections).toHaveLength(1)
      expect(parse(sections[0]).querySelector('parsererror')).toBeNull()
    }
  })
})

describe('detectFormat', () => {
  it('knows markdown, and keeps PDF and EPUB', () => {
    expect(detectFormat('/a/notes.md?x=1')).toBe('markdown')
    expect(detectFormat('/a/NOTES.Markdown')).toBe('markdown')
    expect(detectFormat('/a/b.pdf')).toBe('pdf')
    expect(detectFormat('/a/b')).toBe('epub')
  })
})

describe('MarkdownReader', () => {
  let blobs: Blob[]
  beforeEach(() => {
    blobs = []
    opened.urls.length = 0
    localStorage.clear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    URL.createObjectURL = vi.fn((b: any) => `blob:${blobs.push(b)}`)
    URL.revokeObjectURL = vi.fn()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('# Hi', { status: 200 })))
  })
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
  const base = { src: '/api/doc?raw=1', bookId: 'd', title: 'Doc', googleFonts: false }

  it('opens the file as an EPUB, also through Reader', async () => {
    render(<Reader {...base} format="markdown" />)
    await waitFor(() => expect(opened.urls).toEqual(['blob:1']))
    expect(blobs[0].type).toBe('application/epub+zip')
  })

  it('uses the offline copy of the text', async () => {
    const storage = { getFile: vi.fn(async () => ({ text: async () => '# Off' }) as Blob) /* jsdom's Blob has no text() */ }
    render(<MarkdownReader {...base} storage={storage} />)
    await waitFor(() => expect(opened.urls).toHaveLength(1))
    expect((fetch as any).mock.calls.filter(([u]: any) => u === base.src)).toEqual([])
    expect(storage.getFile).toHaveBeenCalledTimes(1)
  })

  it('says the file is not available when it fails, and the way back works', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 502 })))
    const onExit = vi.fn()
    render(<MarkdownReader {...base} onExit={onExit} />)
    expect(await screen.findByText('Book not available')).toBeTruthy()
    fireEvent.click(screen.getByText('Back'))
    expect(onExit).toHaveBeenCalledOnce()
    expect(opened.urls).toEqual([])
  })

  it('can be closed while it loads', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const onExit = vi.fn()
    render(<MarkdownReader {...base} onExit={onExit} />)
    fireEvent.click(screen.getByLabelText('Back'))
    expect(onExit).toHaveBeenCalledOnce()
  })
})
