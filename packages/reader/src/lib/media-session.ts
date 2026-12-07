import type { TTSStatus } from '../hooks/use-tts.js'
import { VOZ_VOICE_ID } from '../hooks/use-tts.js'
import type { TocItem } from '../types.js'

/**
 * Lo que la voz alta muestra en la pantalla de bloqueo y en los auriculares
 * (Media Session API), en logica pura para poder probarlo sin navegador.
 */
export interface TTSMediaInfo {
  title: string
  author?: string
  /** Nombre del capitulo que suena. */
  chapter?: string
  /** URL publica de la portada. */
  artworkUrl?: string
}

const IMAGE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
}

function imageType(url: string): string | undefined {
  const path = url.split(/[?#]/)[0] ?? ''
  const match = /\.([a-z0-9]+)$/i.exec(path)
  return match ? IMAGE_TYPES[match[1].toLowerCase()] : undefined
}

/**
 * El init de `new MediaMetadata(...)`. Los campos vacios no se mandan: un
 * `album` vacio deja una linea en blanco en la notificacion de Android.
 */
export function buildMediaMetadataInit({ title, author, chapter, artworkUrl }: TTSMediaInfo): MediaMetadataInit {
  const init: MediaMetadataInit = { title, artwork: [] }
  if (author?.trim()) init.artist = author.trim()
  if (chapter?.trim()) init.album = chapter.trim()
  if (artworkUrl) {
    // El tamano real no se conoce sin bajar la imagen; 512 es lo que el
    // sistema pide para la tapa grande y solo sirve de pista para elegir.
    const image: MediaImage = { src: artworkUrl, sizes: '512x512' }
    const type = imageType(artworkUrl)
    if (type) image.type = type
    init.artwork = [image]
  }
  return init
}

/** Si el navegador tiene Media Session (pantalla de bloqueo, auriculares). */
export function hasMediaSession(): boolean {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator
}

/** A donde va un salto de tramo desde los botones siguiente/anterior. */
export type ChunkStep = { kind: 'chunk'; index: number } | { kind: 'more'; index: number }

/**
 * `next` en el ultimo tramo de la tanda pide la siguiente (`more`, que se lee
 * desde `index`, el largo de la tanda: el camino normal de `onRequestMore`).
 * `previous` en el tramo 0 reinicia ese tramo: la tanda anterior ya no esta.
 */
export function stepChunk(index: number, length: number, dir: 'next' | 'previous'): ChunkStep {
  if (dir === 'previous') return { kind: 'chunk', index: Math.max(0, index - 1) }
  const target = index + 1
  return target < length ? { kind: 'chunk', index: target } : { kind: 'more', index: length }
}

export function toPlaybackState(status: TTSStatus): MediaSessionPlaybackState {
  if (status === 'speaking') return 'playing'
  if (status === 'paused') return 'paused'
  return 'none'
}

/**
 * Si la voz elegida puede seguir con la pantalla bloqueada. La del sistema
 * (Web Speech) se corta en todos los navegadores; la del servidor es un
 * `<audio>`, que puede seguir, y sin Media Session no hay controles en la
 * pantalla de bloqueo para pausarla.
 */
export function backgroundPlaybackAvailable(voiceId: string, hasMediaSession: boolean): boolean {
  return voiceId === VOZ_VOICE_ID && hasMediaSession
}

function stripFragment(href: string): string {
  return href.split('#')[0] ?? ''
}

/** Mismo archivo aunque una ruta sea relativa a otra carpeta (`Text/a.xhtml` y `OEBPS/Text/a.xhtml`). */
function samePath(a: string, b: string): boolean {
  if (!a || !b) return false
  return a === b || a.endsWith('/' + b) || b.endsWith('/' + a)
}

/**
 * El capitulo del indice que corresponde a la seccion visible. Si varias
 * entradas caen en la misma seccion, gana la primera.
 */
export function chapterForSection(toc: TocItem[], sectionHref: string | undefined): string | undefined {
  if (!sectionHref) return undefined
  const section = stripFragment(sectionHref)
  return toc.find(item => item.href && samePath(stripFragment(item.href), section))?.label
}
