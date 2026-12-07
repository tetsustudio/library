/**
 * Buscar texto en todo el libro.
 *
 * epubjs solo sabe buscar dentro de una seccion **ya cargada**
 * (`section.find()` necesita `section.document`), asi que buscar en el libro
 * entero es cargar cada seccion, buscar, y descargarla. Es caro y por eso hay
 * tope de resultados, corte por cancelacion y aviso de progreso: en un libro de
 * 600 secciones, sin nada de eso, la pestaña se congela sin decir por que.
 *
 * Se descarga cada seccion apenas se termina de buscar en ella. Sin el
 * `unload()`, buscar en un libro grande deja el libro entero en memoria.
 */

export interface BookSearchHit {
  /** CFI exacto de la coincidencia: es lo que se le pasa a `rendition.display`. */
  cfi: string
  /** El texto alrededor, como lo arma epubjs. */
  excerpt: string
  /** Titulo de la seccion, para agrupar visualmente. */
  section: string
  /**
   * Posicion de la seccion entre las lineales del spine (0 la primera). Las no
   * lineales (notas, tapas sueltas) llevan la de la ultima lineal anterior.
   * Es como cuenta las secciones el indice de la app (ver `initialSearch`).
   */
  sectionIndex: number
}

export interface BookSearchOptions {
  /** Tope de resultados. Mas que esto no se lee, se refina la busqueda. */
  limit?: number
  /** Para cortar cuando el usuario cierra el panel o escribe otra cosa. */
  signal?: { cancelled: boolean }
  onProgress?: (done: number, total: number) => void
  /**
   * Buscar por palabras y no por texto literal: palabras enteras, en orden,
   * sin importar mayusculas ni la puntuacion o los espacios entre ellas. Es
   * el criterio del indice de la app (`phraseto_tsquery`), que encuentra
   * "la Mancha, de cuyo" buscando "mancha de cuyo": la busqueda inicial lo
   * usa para no quedarse sin resultados donde la app si encontro la frase.
   */
  loose?: boolean
}

/** Menos de esto devuelve medio libro y no sirve de nada. */
export const MIN_QUERY_LENGTH = 3

export async function searchBook(
  book: any,
  query: string,
  options: BookSearchOptions = {}
): Promise<BookSearchHit[]> {
  const term = query.trim()
  if (term.length < MIN_QUERY_LENGTH) return []

  const { limit = 80, signal, onProgress, loose = false } = options
  const words = loose ? phraseWords(term) : []
  if (loose && words.length === 0) return []
  const items: any[] = book?.spine?.spineItems ?? []
  const hits: BookSearchHit[] = []

  // El indice, para poder decir en que capitulo cayo cada resultado. Los href
  // del indice llevan fragmento y los del spine no, asi que se compara por
  // archivo.
  const labels = new Map<string, string>()
  try {
    const navigation = await book.loaded.navigation
    for (const entry of navigation?.toc ?? []) {
      const file = String(entry.href ?? '').split('#')[0]
      if (file && !labels.has(file)) labels.set(file, String(entry.label ?? '').trim())
    }
  } catch {
    // Sin indice se muestra el resultado sin titulo de seccion.
  }

  // Cuantas secciones lineales van: los items `linear="no"` no suman.
  let linear = -1
  for (let i = 0; i < items.length; i++) {
    if (signal?.cancelled || hits.length >= limit) break

    const item = items[i]
    if (item?.linear !== false) linear++
    const sectionIndex = Math.max(0, linear)
    try {
      await item.load(book.load.bind(book))
      const found: { cfi: string; excerpt: string }[] = (loose ? findLoose(item, words) : item.find(term)) ?? []
      const section = labels.get(item.href) ?? ''

      for (const match of found) {
        hits.push({ cfi: match.cfi, excerpt: match.excerpt.trim(), section, sectionIndex })
        if (hits.length >= limit) break
      }
    } catch (error) {
      // Una seccion que no carga no puede tumbar la busqueda entera.
      console.warn('Busqueda: no se pudo leer una seccion', item?.href, error)
    } finally {
      // Sin esto, buscar en un libro grande lo deja entero en memoria.
      try {
        item.unload()
      } catch {
        // Ya descargada.
      }
    }

    onProgress?.(i + 1, items.length)
  }

  return hits
}

// ------------------------------------------------------ busqueda por palabras

/** Las palabras de la frase: lo que no es letra ni numero separa. */
export function phraseWords(query: string): string[] {
  return query.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Donde aparecen las palabras en `text`: enteras, en orden, con cualquier
 * cosa que no sea letra ni numero entre ellas, sin importar mayusculas.
 */
export function findWordsInText(text: string, words: string[]): { start: number; end: number }[] {
  if (words.length === 0) return []
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${words.map(escapeRegExp).join('[^\\p{L}\\p{N}]+')}(?![\\p{L}\\p{N}])`,
    'giu'
  )
  const found: { start: number; end: number }[] = []
  for (const m of text.matchAll(pattern)) {
    if (m.index !== undefined) found.push({ start: m.index, end: m.index + m[0].length })
  }
  return found
}

const EXCERPT_LIMIT = 150

/**
 * `section.find()` por palabras: recorre los nodos de texto de la seccion ya
 * cargada, como hace epubjs, y arma el CFI de cada coincidencia con
 * `section.cfiFromRange`. Igual que `find()`, no encuentra una frase partida
 * entre dos elementos.
 */
export function findLoose(section: any, words: string[]): { cfi: string; excerpt: string }[] {
  const doc = section?.document
  if (!doc) return []
  const matches: { cfi: string; excerpt: string }[] = []
  const visit = (node: any) => {
    if (node.nodeType === 3) {
      const text: string = node.textContent ?? ''
      for (const { start, end } of findWordsInText(text, words)) {
        const range = doc.createRange()
        range.setStart(node, start)
        range.setEnd(node, end)
        const excerpt = text.length < EXCERPT_LIMIT
          ? text
          : '...' + text.substring(Math.max(0, start - EXCERPT_LIMIT / 2), start + EXCERPT_LIMIT / 2) + '...'
        matches.push({ cfi: section.cfiFromRange(range), excerpt })
      }
      return
    }
    for (const child of Array.from(node.childNodes ?? [])) visit(child)
  }
  visit(doc.body ?? doc.documentElement ?? doc)
  return matches
}
