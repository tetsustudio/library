/**
 * Turns a Markdown file into an EPUB, so the EPUB reader opens it and its
 * index, search, read aloud, themes and positions work without a second reader.
 *
 * GFM, footnotes and `$…$` math (as MathML). Raw HTML is kept but sanitized:
 * no scripts, handlers or `javascript:` links survive.
 *
 * Loaded on demand: apps that only open PDF and EPUB do not download it.
 */
import JSZip from 'jszip'
import rehypeKatex from 'rehype-katex'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'

export interface MarkdownEpubInput {
  markdown: string
  title: string
  /** Where the file came from: relative links and images resolve against it. */
  baseUrl?: string
}

/** Characters XML does not allow, not even escaped. */
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g

// The sanitizer would strip the classes remark-math leaves for KaTeX.
const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-./, 'math-inline', 'math-display'] as [string, ...(string | RegExp)[]]],
  },
}

const escapeXml = (text: string) =>
  text.replace(NOT_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const depthOf = (el: Element) => Number(/^H([1-6])$/.exec(el.tagName)?.[1] ?? 0)

/** The shallowest heading level used more than once among the top-level blocks. */
function sectionDepth(blocks: Element[]): number {
  for (let depth = 1; depth <= 6; depth++) {
    if (blocks.filter((el) => depthOf(el) === depth).length > 1) return depth
  }
  return 0
}

/** The double-struck letters that Unicode has outside the math block, so any font draws them. */
const DOUBLE_STRUCK: Record<string, string> = { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }

/**
 * Browsers draw `<mi>x</mi>` with a math italic character that phones without
 * a math font leave blank. Marked here, the reader's CSS uses a plain italic.
 */
function plainMathLetters(doc: Document) {
  for (const el of doc.getElementsByTagName('mi')) {
    const text = el.textContent ?? ''
    const variant = el.getAttribute('mathvariant')
    if (variant === 'double-struck' && DOUBLE_STRUCK[text]) {
      el.textContent = DOUBLE_STRUCK[text]
      el.setAttribute('mathvariant', 'normal')
    } else if (!variant && [...text].length === 1) {
      el.setAttribute('class', 'math-letter')
    }
  }
}

/** GitHub-style ids (`Two words` is `two-words`), which is what in-page links are written against. */
function addHeadingIds(doc: Document, headings: Element[]) {
  for (const heading of headings) {
    if (heading.id) continue
    const base =
      (heading.textContent ?? '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') || 'section'
    let id = base
    for (let n = 1; doc.getElementById(id); n++) id = `${base}-${n}`
    heading.id = id
  }
}

function absolute(doc: Document, baseUrl: string) {
  for (const [selector, attribute] of [['a[href]', 'href'], ['img[src]', 'src']] as const) {
    for (const el of doc.querySelectorAll(selector)) {
      const value = el.getAttribute(attribute)!
      if (value.startsWith('#')) continue
      try {
        el.setAttribute(attribute, new URL(value, baseUrl).href)
      } catch {
        el.removeAttribute(attribute)
      }
    }
  }
}

const fragmentId = (hash: string) => {
  try {
    return decodeURIComponent(hash.slice(1))
  } catch {
    return hash.slice(1)
  }
}

export async function markdownToEpub({ markdown, title, baseUrl }: MarkdownEpubInput): Promise<Uint8Array<ArrayBuffer>> {
  const html = String(
    await unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      // The sanitizer prefixes ids; a second prefix here would break the footnote links.
      .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: '' })
      .use(rehypeRaw)
      .use(rehypeSanitize, schema)
      // MathML: the reader drops the book's stylesheets, so KaTeX's HTML output would be unreadable.
      .use(rehypeKatex, { output: 'mathml' })
      .use(rehypeStringify)
      .process(markdown.replace(NOT_XML, '')),
  )

  const doc = new DOMParser().parseFromString(html, 'text/html')
  // The TeX source inside the MathML: invisible, but search and read aloud would find it.
  for (const el of doc.querySelectorAll('annotation')) el.remove()
  plainMathLetters(doc)
  if (baseUrl) absolute(doc, baseUrl)

  const blocks = [...doc.body.children]
  const headings = blocks.filter((el) => depthOf(el) > 0)
  addHeadingIds(doc, headings)

  // One file per section: epubjs loads them as they come into view.
  const split = sectionDepth(blocks)
  const sections: Element[] = []
  const newSection = () => {
    const section = doc.createElement('section')
    if (sections.length > 0) section.setAttribute('data-continued', '')
    sections.push(section)
    return section
  }
  let current = newSection()
  for (const block of blocks) {
    const depth = depthOf(block)
    if (split && depth > 0 && depth <= split && current.childElementCount > 0) current = newSection()
    current.append(block)
  }

  const fileName = (index: number) => `section-${index + 1}.xhtml`
  const fileOf = new Map<string, string>()
  sections.forEach((section, index) => {
    for (const el of section.querySelectorAll('[id]')) fileOf.set(el.id, fileName(index))
  })
  for (const section of sections) {
    for (const link of section.querySelectorAll('a[href^="#"]')) {
      const id = fragmentId(link.getAttribute('href')!)
      // Ids written in raw HTML carry the sanitizer's prefix; links to them do not.
      const target = [id, `user-content-${id}`].find((candidate) => fileOf.has(candidate))
      if (target) link.setAttribute('href', `${fileOf.get(target)}#${target}`)
      else link.removeAttribute('href')
    }
  }

  const indexDepth = split ? split + 1 : 6
  const toc = headings
    .filter((el) => depthOf(el) <= indexDepth)
    .map((el) => ({ href: `${fileOf.get(el.id)}#${el.id}`, label: (el.textContent ?? '').trim() }))
  if (toc.length === 0) toc.push({ href: fileName(0), label: title })

  const xhtml = (body: string) =>
    `<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>${escapeXml(title)}</title></head><body>${body}</body></html>`
  const serializer = new XMLSerializer()

  const zip = new JSZip()
  // The format asks for this one first and uncompressed.
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file(
    'META-INF/container.xml',
    '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  )
  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">markdown</dc:identifier><dc:title>${escapeXml(title)}</dc:title></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${sections.map((_, i) => `<item id="s${i + 1}" href="${fileName(i)}" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${sections.map((_, i) => `<itemref idref="s${i + 1}"/>`).join('')}</spine></package>`,
  )
  zip.file(
    'OEBPS/nav.xhtml',
    xhtml(`<nav epub:type="toc"><ol>${toc.map((t) => `<li><a href="${escapeXml(t.href)}">${escapeXml(t.label)}</a></li>`).join('')}</ol></nav>`),
  )
  sections.forEach((section, index) => {
    zip.file(`OEBPS/${fileName(index)}`, xhtml(serializer.serializeToString(section)))
  })
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }) as Promise<Uint8Array<ArrayBuffer>>
}
