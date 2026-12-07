import { describe, it, expect } from 'vitest'
import {
  ANNOTATION_NOTE_MAX,
  ANNOTATION_QUOTE_MAX,
  highlightStyles,
  isRangeCfi,
  normalizeNote,
  quoteFromSelection,
  rangeStartCfi,
  upsertAnnotation,
  withoutAnnotation,
} from '../src/lib/annotations.js'
import type { ReaderAnnotation } from '../src/types.js'

const nota = (id: string, note: string | null = null): ReaderAnnotation => ({
  id,
  locator: `epubcfi(/6/4!/4,/2/1:0,/2/1:${id.length})`,
  quote: 'texto',
  note,
})

describe('quoteFromSelection', () => {
  it('colapsa saltos y sangrias del HTML y recorta los bordes', () => {
    expect(quoteFromSelection('\n   Era una\n      noche  oscura \t')).toBe('Era una noche oscura')
  })

  it('una seleccion vacia o de puros espacios no es una cita', () => {
    expect(quoteFromSelection('  \n ')).toBe('')
    expect(quoteFromSelection(undefined)).toBe('')
  })

  it('se corta en el tope de la base', () => {
    expect(quoteFromSelection('a'.repeat(ANNOTATION_QUOTE_MAX + 50))).toHaveLength(ANNOTATION_QUOTE_MAX)
  })
})

describe('normalizeNote', () => {
  it('una nota vacia es null, y no un string vacio', () => {
    expect(normalizeNote('   ')).toBeNull()
    expect(normalizeNote(null)).toBeNull()
  })

  it('recorta los bordes y respeta el tope', () => {
    expect(normalizeNote('  ojo con esto \n')).toBe('ojo con esto')
    expect(normalizeNote('x'.repeat(ANNOTATION_NOTE_MAX + 1))).toHaveLength(ANNOTATION_NOTE_MAX)
  })
})

describe('CFI de rango', () => {
  it('reconoce un rango y descarta un punto', () => {
    expect(isRangeCfi('epubcfi(/6/4!/4,/2/1:0,/2/1:9)')).toBe(true)
    expect(isRangeCfi('epubcfi(/6/4!/4/2/1:0)')).toBe(false)
    expect(isRangeCfi('page:3')).toBe(false)
  })

  it('el inicio de un rango es la base mas el primer tramo', () => {
    expect(rangeStartCfi('epubcfi(/6/4!/4,/2/1:0,/2/1:9)')).toBe('epubcfi(/6/4!/4/2/1:0)')
  })

  it('un CFI que no es rango vuelve igual', () => {
    expect(rangeStartCfi('epubcfi(/6/4!/4/2/1:0)')).toBe('epubcfi(/6/4!/4/2/1:0)')
    expect(rangeStartCfi('')).toBe('')
  })
})

describe('upsertAnnotation / withoutAnnotation', () => {
  it('agrega una nueva al final', () => {
    expect(upsertAnnotation([nota('a')], nota('b')).map(a => a.id)).toEqual(['a', 'b'])
  })

  it('reemplaza la que tiene el mismo id, en su lugar', () => {
    const lista = upsertAnnotation([nota('a'), nota('b')], nota('a', 'editada'))
    expect(lista.map(a => [a.id, a.note])).toEqual([['a', 'editada'], ['b', null]])
  })

  it('saca por id sin tocar las demas', () => {
    expect(withoutAnnotation([nota('a'), nota('b')], 'a').map(a => a.id)).toEqual(['b'])
  })
})

describe('highlightStyles', () => {
  it('un solo color, verdigris, en los temas con color', () => {
    for (const theme of ['light', 'dark', 'custom']) {
      expect(highlightStyles(theme).fill).toBe('#2a9d8f')
    }
  })

  it('en oscuro no multiplica: sobre un fondo oscuro el subrayado desaparecia', () => {
    expect(highlightStyles('light')['mix-blend-mode']).toBe('multiply')
    expect(highlightStyles('dark')['mix-blend-mode']).toBe('normal')
  })

  it('e-ink va en gris: la pantalla no tiene color', () => {
    expect(highlightStyles('eink').fill).toBe('#000000')
  })
})
