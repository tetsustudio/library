/**
 * Abrir el libro con una busqueda ya cargada (`ReaderProps.initialSearch`).
 *
 * La app llega desde una busqueda en toda su biblioteca: sabe la frase y en
 * que seccion cayo el primer acierto, pero no el CFI. El lector abre su panel
 * de busqueda con la frase, busca en el libro y va al primer resultado de esa
 * seccion. No toca la posicion guardada: el salto es una navegacion mas y la
 * posicion se guarda con las reglas de siempre (nunca antes de poder medir).
 */

import { MIN_QUERY_LENGTH, type BookSearchHit } from './book-search.js'
import type { InitialSearch } from '../types.js'

/** Mas que esto no es una frase que alguien recuerde: se corta. */
export const MAX_INITIAL_QUERY_LENGTH = 200

/** La busqueda inicial lista para usar, o null si no hay nada que buscar. */
export function normalizeInitialSearch(input: InitialSearch | null | undefined): InitialSearch | null {
  const query = (input?.query ?? '').trim().slice(0, MAX_INITIAL_QUERY_LENGTH)
  if (query.length < MIN_QUERY_LENGTH) return null
  const section = input?.sectionIndex
  return typeof section === 'number' && Number.isInteger(section) && section >= 0
    ? { query, sectionIndex: section }
    : { query }
}

/**
 * A que resultado ir: el primero de la seccion pedida o, si no tiene, el
 * primero que le sigue. El indice de la app saltea capitulos sin texto, asi
 * que su numero puede quedar por debajo del real pero nunca por encima. Si no
 * hay nada desde ahi, el primer resultado del libro.
 */
export function pickSearchHit(hits: BookSearchHit[], sectionIndex?: number): BookSearchHit | null {
  if (hits.length === 0) return null
  if (sectionIndex === undefined) return hits[0]
  return hits.find(h => h.sectionIndex >= sectionIndex) ?? hits[0]
}

/** Lo que hace la persona para moverse por el libro. */
export const USER_MOVE_EVENTS = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const

/**
 * Retener la posicion despues del salto de `initialSearch`: abrir un
 * resultado no es leer ahi, y la posicion guardada del libro tiene que quedar
 * como estaba. Mientras `held`, el lector no reporta la posicion; la suelta el
 * primer gesto de la persona (tocar, scrollear, teclear) en un `listen`.
 */
export interface ProgressHold {
  readonly held: boolean
  hold(): void
  release(): void
  /** Suelta la retencion con cualquier gesto en `target`. Devuelve como dejar de escuchar. */
  listen(target: EventTarget): () => void
}

export function createProgressHold(): ProgressHold {
  let held = false
  const release = () => {
    held = false
  }
  return {
    get held() {
      return held
    },
    hold() {
      held = true
    },
    release,
    listen(target) {
      for (const type of USER_MOVE_EVENTS) target.addEventListener(type, release, { passive: true, capture: true })
      return () => {
        for (const type of USER_MOVE_EVENTS) target.removeEventListener(type, release, { capture: true })
      }
    },
  }
}
