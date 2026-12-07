import { describe, it, expect, vi } from 'vitest'
import { createProgressHold, normalizeInitialSearch, pickSearchHit } from '../src/lib/initial-search.js'
import { searchBook, findWordsInText, findLoose, phraseWords, type BookSearchHit } from '../src/lib/book-search.js'

/**
 * Abrir el libro con una busqueda ya cargada (`initialSearch`): la app llega
 * desde una busqueda en toda la biblioteca y sabe en que seccion cayo la
 * frase. El indice de la app cuenta solo las secciones lineales del spine.
 */

describe('normalizeInitialSearch', () => {
  it('recorta la frase y conserva la seccion', () => {
    expect(normalizeInitialSearch({ query: '  la frase  ', sectionIndex: 3 })).toEqual({ query: 'la frase', sectionIndex: 3 })
  })

  it('sin frase o con menos de 3 caracteres no hay busqueda', () => {
    expect(normalizeInitialSearch(undefined)).toBeNull()
    expect(normalizeInitialSearch(null)).toBeNull()
    expect(normalizeInitialSearch({ query: ' ab ' })).toBeNull()
  })

  it('corta la frase en 200 caracteres', () => {
    expect(normalizeInitialSearch({ query: 'x'.repeat(500) })?.query).toHaveLength(200)
  })

  it('una seccion que no es un entero no negativo se descarta', () => {
    expect(normalizeInitialSearch({ query: 'hola', sectionIndex: -1 })).toEqual({ query: 'hola' })
    expect(normalizeInitialSearch({ query: 'hola', sectionIndex: 1.5 })).toEqual({ query: 'hola' })
    expect(normalizeInitialSearch({ query: 'hola', sectionIndex: Number.NaN })).toEqual({ query: 'hola' })
  })
})

const hit = (sectionIndex: number, cfi: string): BookSearchHit => ({ cfi, excerpt: '', section: '', sectionIndex })

describe('pickSearchHit', () => {
  it('sin resultados no hay a donde ir', () => {
    expect(pickSearchHit([], 2)).toBeNull()
  })

  it('sin seccion va al primer resultado', () => {
    expect(pickSearchHit([hit(0, 'a'), hit(4, 'b')])?.cfi).toBe('a')
  })

  it('va al primer resultado de la seccion pedida', () => {
    expect(pickSearchHit([hit(0, 'a'), hit(2, 'b'), hit(2, 'c'), hit(5, 'd')], 2)?.cfi).toBe('b')
  })

  it('si la seccion no tiene resultados va al primero que sigue', () => {
    // El indice de la app saltea capitulos sin texto: su numero puede quedar
    // por debajo del real, nunca por encima.
    expect(pickSearchHit([hit(0, 'a'), hit(3, 'b')], 2)?.cfi).toBe('b')
  })

  it('si no hay nada desde esa seccion vuelve al primer resultado', () => {
    expect(pickSearchHit([hit(0, 'a'), hit(1, 'b')], 9)?.cfi).toBe('a')
  })
})

/** Un libro de epubjs de mentira: solo lo que usa `searchBook`. */
function fakeBook(sections: { href: string; linear?: boolean; hits: string[] }[]) {
  return {
    loaded: { navigation: Promise.resolve({ toc: [] }) },
    load: () => Promise.resolve(),
    spine: {
      spineItems: sections.map(s => ({
        href: s.href,
        linear: s.linear ?? true,
        load: () => Promise.resolve(),
        unload: () => {},
        find: () => s.hits.map(cfi => ({ cfi, excerpt: ` ${cfi} ` })),
      })),
    },
  }
}

describe('searchBook: sectionIndex', () => {
  it('numera los resultados por seccion lineal, como el indice de la app', async () => {
    const book = fakeBook([
      { href: 'tapa.xhtml', linear: false, hits: ['t'] },
      { href: 'uno.xhtml', hits: ['u1', 'u2'] },
      { href: 'notas.xhtml', linear: false, hits: ['n'] },
      { href: 'dos.xhtml', hits: ['d'] },
    ])
    const hits = await searchBook(book, 'frase')
    expect(hits.map(h => [h.cfi, h.sectionIndex])).toEqual([
      ['t', 0],
      ['u1', 0],
      ['u2', 0],
      ['n', 0],
      ['d', 1],
    ])
  })

  it('conserva el resto del resultado como antes', async () => {
    const hits = await searchBook(fakeBook([{ href: 'uno.xhtml', hits: ['u1'] }]), 'frase')
    expect(hits).toEqual([{ cfi: 'u1', excerpt: 'u1', section: '', sectionIndex: 0 }])
  })

  it('menos de 3 caracteres sigue sin buscar', async () => {
    expect(await searchBook(fakeBook([{ href: 'uno.xhtml', hits: ['u1'] }]), 'ab')).toEqual([])
  })
})

describe('busqueda por palabras (loose)', () => {
  it('ignora la puntuacion y los espacios entre palabras, como el indice de la app', () => {
    const texto = 'En un lugar de la Mancha, de cuyo nombre no quiero acordarme'
    const [m] = findWordsInText(texto, phraseWords('mancha de cuyo'))
    expect(texto.slice(m.start, m.end)).toBe('Mancha, de cuyo')
  })

  it('la frase que la app normalizo encuentra el apostrofo', () => {
    const texto = "Don't   panic, he said."
    const [m] = findWordsInText(texto, phraseWords('don t panic'))
    expect(texto.slice(m.start, m.end)).toBe("Don't   panic")
  })

  it('solo palabras enteras y en orden', () => {
    expect(findWordsInText('mancharon de cuyo', phraseWords('mancha de cuyo'))).toEqual([])
    expect(findWordsInText('cuyo de mancha', phraseWords('mancha de cuyo'))).toEqual([])
  })

  it('encuentra todas las apariciones de un nodo', () => {
    expect(findWordsInText('ab cd. AB, CD', phraseWords('ab cd'))).toHaveLength(2)
  })

  it('arma el CFI de cada coincidencia con la seccion cargada', () => {
    const nodo = { nodeType: 3, textContent: 'la Mancha, de cuyo nombre' }
    const section = {
      document: {
        body: { nodeType: 1, childNodes: [{ nodeType: 1, childNodes: [nodo] }] },
        createRange: () => {
          const r: any = {}
          r.setStart = (_n: unknown, i: number) => { r.start = i }
          r.setEnd = (_n: unknown, i: number) => { r.end = i }
          return r
        },
      },
      cfiFromRange: (r: any) => `cfi(${r.start},${r.end})`,
    }
    expect(findLoose(section, phraseWords('mancha de cuyo'))).toEqual([
      { cfi: 'cfi(3,18)', excerpt: 'la Mancha, de cuyo nombre' },
    ])
  })

  it('searchBook con loose usa la busqueda por palabras y no find()', async () => {
    const nodo = { nodeType: 3, textContent: 'la Mancha, de cuyo' }
    const book = {
      loaded: { navigation: Promise.resolve({ toc: [] }) },
      load: () => Promise.resolve(),
      spine: {
        spineItems: [{
          href: 'uno.xhtml',
          linear: true,
          load: () => Promise.resolve(),
          unload: () => {},
          find: () => [],
          document: {
            body: { nodeType: 1, childNodes: [nodo] },
            createRange: () => ({ setStart() {}, setEnd() {} }),
          },
          cfiFromRange: () => 'x',
        }],
      },
    }
    expect(await searchBook(book, 'mancha de cuyo')).toEqual([])
    expect((await searchBook(book, 'mancha de cuyo', { loose: true })).map(h => h.cfi)).toEqual(['x'])
  })
})

describe('createProgressHold: el salto de initialSearch no se guarda', () => {
  /** Lo mismo que hace el lector en `relocated`: reporta solo si no esta retenido. */
  const relocatedCon = (hold: ReturnType<typeof createProgressHold>, onProgress: (cfi: string) => void) => (cfi: string) => {
    if (!hold.held) onProgress(cfi)
  }

  it('despues del salto, un relocated sin gesto de la persona nunca llama a onProgress', () => {
    const hold = createProgressHold()
    const libro = new EventTarget()
    hold.listen(libro)
    const onProgress = vi.fn()
    const relocated = relocatedCon(hold, onProgress)

    hold.hold()
    relocated('epubcfi(/6/8!/4/2)')
    relocated('epubcfi(/6/8!/4/10)')
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('un pointerdown y despues un relocated si llama a onProgress', () => {
    const hold = createProgressHold()
    const libro = new EventTarget()
    hold.listen(libro)
    const onProgress = vi.fn()
    const relocated = relocatedCon(hold, onProgress)

    hold.hold()
    libro.dispatchEvent(new Event('pointerdown'))
    relocated('epubcfi(/6/8!/4/2)')
    expect(onProgress).toHaveBeenCalledWith('epubcfi(/6/8!/4/2)')
  })

  it('cualquiera de los gestos suelta; otros eventos no, ni despues de dejar de escuchar', () => {
    for (const type of ['touchstart', 'wheel', 'keydown']) {
      const hold = createProgressHold()
      const libro = new EventTarget()
      hold.listen(libro)
      hold.hold()
      libro.dispatchEvent(new Event(type))
      expect(hold.held, type).toBe(false)
    }
    const hold = createProgressHold()
    const libro = new EventTarget()
    const dejar = hold.listen(libro)
    hold.hold()
    libro.dispatchEvent(new Event('scroll'))
    expect(hold.held).toBe(true)
    dejar()
    libro.dispatchEvent(new Event('pointerdown'))
    expect(hold.held).toBe(true)
  })

  it('sin salto no hay retencion', () => {
    expect(createProgressHold().held).toBe(false)
  })
})
