// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createElement } from 'react'
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react'
import {
  backgroundPlaybackAvailable,
  buildMediaMetadataInit,
  chapterForSection,
  stepChunk,
  toPlaybackState,
} from '../src/lib/media-session.js'
import { VOZ_VOICE_ID, splitIntoChunks, useTTS } from '../src/hooks/use-tts.js'
import { TTSVoicesModal } from '../src/components/tts-voices-modal.js'

/**
 * Lo que muestran la pantalla de bloqueo y los auriculares mientras suena la
 * voz, y lo que hacen sus botones.
 */
describe('buildMediaMetadataInit', () => {
  it('arma titulo, autor y capitulo', () => {
    expect(buildMediaMetadataInit({ title: 'Rayuela', author: 'Cortázar', chapter: 'Capítulo 7' })).toEqual({
      title: 'Rayuela',
      artist: 'Cortázar',
      album: 'Capítulo 7',
      artwork: [],
    })
  })

  it('sin portada no manda artwork', () => {
    expect(buildMediaMetadataInit({ title: 'Rayuela' }).artwork).toEqual([])
  })

  it('con portada manda sizes y type', () => {
    const init = buildMediaMetadataInit({ title: 'Rayuela', artworkUrl: 'https://cdn.example/covers/u/tapa-2.jpg' })
    expect(init.artwork).toEqual([
      { src: 'https://cdn.example/covers/u/tapa-2.jpg', sizes: '512x512', type: 'image/jpeg' },
    ])
  })

  it('el tipo sale de la extension, sin la query', () => {
    expect(buildMediaMetadataInit({ title: 'x', artworkUrl: '/covers/a.webp?v=3' }).artwork?.[0]?.type).toBe('image/webp')
    expect(buildMediaMetadataInit({ title: 'x', artworkUrl: '/covers/a.png' }).artwork?.[0]?.type).toBe('image/png')
  })

  it('una extension desconocida no inventa el tipo', () => {
    expect(buildMediaMetadataInit({ title: 'x', artworkUrl: '/covers/a' }).artwork).toEqual([
      { src: '/covers/a', sizes: '512x512' },
    ])
  })

  it('capitulo y autor vacios no aparecen', () => {
    const init = buildMediaMetadataInit({ title: 'Rayuela', author: '  ', chapter: '' })
    expect(init).toEqual({ title: 'Rayuela', artwork: [] })
    expect('album' in init).toBe(false)
    expect('artist' in init).toBe(false)
  })
})

describe('stepChunk', () => {
  it('siguiente dentro de la tanda', () => {
    expect(stepChunk(1, 4, 'next')).toEqual({ kind: 'chunk', index: 2 })
  })

  it('siguiente en el ultimo tramo pide mas', () => {
    expect(stepChunk(3, 4, 'next')).toEqual({ kind: 'more', index: 4 })
  })

  it('anterior en el tramo 0 lo reinicia', () => {
    expect(stepChunk(0, 4, 'previous')).toEqual({ kind: 'chunk', index: 0 })
  })

  it('anterior en el medio vuelve uno', () => {
    expect(stepChunk(2, 4, 'previous')).toEqual({ kind: 'chunk', index: 1 })
  })
})

describe('toPlaybackState', () => {
  it('traduce cada estado de la voz', () => {
    expect(toPlaybackState('speaking')).toBe('playing')
    expect(toPlaybackState('paused')).toBe('paused')
    expect(toPlaybackState('idle')).toBe('none')
    expect(toPlaybackState('unsupported')).toBe('none')
  })
})

describe('backgroundPlaybackAvailable', () => {
  it('la voz del sistema nunca sigue con la pantalla bloqueada', () => {
    expect(backgroundPlaybackAvailable('com.apple.voice.es-AR', true)).toBe(false)
    expect(backgroundPlaybackAvailable('com.apple.voice.es-AR', false)).toBe(false)
  })

  it('la voz del servidor sigue solo con mediaSession', () => {
    expect(backgroundPlaybackAvailable(VOZ_VOICE_ID, true)).toBe(true)
    expect(backgroundPlaybackAvailable(VOZ_VOICE_ID, false)).toBe(false)
  })
})

describe('chapterForSection', () => {
  const toc = [
    { label: 'Prólogo', href: 'Text/prologo.xhtml' },
    { label: 'Uno', href: 'Text/cap1.xhtml#inicio' },
    { label: 'Uno, segunda parte', href: 'Text/cap1.xhtml#parte2' },
    { label: 'Dos', href: 'cap2.xhtml' },
  ]

  it('encuentra el capitulo de la seccion, sin el ancla', () => {
    expect(chapterForSection(toc, 'Text/cap1.xhtml')).toBe('Uno')
  })

  it('tolera rutas relativas distintas entre el indice y el spine', () => {
    expect(chapterForSection(toc, 'OEBPS/Text/cap2.xhtml')).toBe('Dos')
    expect(chapterForSection(toc, 'prologo.xhtml')).toBe('Prólogo')
  })

  it('sin coincidencia devuelve undefined', () => {
    expect(chapterForSection(toc, 'Text/notas.xhtml')).toBeUndefined()
    expect(chapterForSection(toc, undefined)).toBeUndefined()
    expect(chapterForSection([], 'Text/cap1.xhtml')).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// QA independiente (P6): el hook de voz contra una Media Session simulada.
// Se prueba por la interfaz publica (`useTTS` y el menu de voces), desde los
// criterios A1, A2, A4 y A5 del alcance, no desde la implementacion.
// ---------------------------------------------------------------------------

/** Un `<audio>` falso: `play()` resuelve y avisa `playing`; el fin lo dispara el test. */
class FakeAudio {
  static instances: FakeAudio[] = []
  src = ''
  paused = true
  playbackRate = 1
  defaultPlaybackRate = 1
  error: unknown = null
  onplaying: (() => void) | null = null
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  playCalls = 0
  constructor() {
    FakeAudio.instances.push(this)
  }
  play() {
    this.playCalls++
    this.paused = false
    const handler = this.onplaying
    queueMicrotask(() => handler?.())
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  end() {
    this.paused = true
    this.onended?.()
  }
}

function fakeMediaSession() {
  const handlers = new Map<string, ((details?: unknown) => void) | null>()
  return {
    metadata: null as unknown,
    playbackState: 'none' as string,
    handlers,
    setActionHandler: vi.fn((action: string, handler: ((details?: unknown) => void) | null) => {
      handlers.set(action, handler)
    }),
  }
}

class FakeMediaMetadata {
  title: string
  artist: string
  album: string
  artwork: unknown[]
  constructor(init: { title?: string; artist?: string; album?: string; artwork?: unknown[] } = {}) {
    this.title = init.title ?? ''
    this.artist = init.artist ?? ''
    this.album = init.album ?? ''
    this.artwork = init.artwork ?? []
  }
}

/** Oraciones de ~200 caracteres: cada una cae en su propio tramo. */
const sentence = (n: number) => `Oracion numero ${n} ` + 'palabra '.repeat(23).trim() + '.'
const TEXT = [1, 2, 3].map(sentence).join(' ')

function makeVoice() {
  return {
    name: 'Rioplatense (voz)',
    lang: 'es-AR',
    synthesize: vi.fn(async (text: string) => new Blob([text])),
  }
}

describe('QA P6: useTTS con Media Session', () => {
  let session: ReturnType<typeof fakeMediaSession>

  beforeEach(() => {
    localStorage.clear()
    FakeAudio.instances = []
    session = fakeMediaSession()
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: session })
    vi.stubGlobal('Audio', FakeAudio)
    vi.stubGlobal('MediaMetadata', FakeMediaMetadata)
    let n = 0
    URL.createObjectURL = vi.fn(() => `blob:fake-${++n}`)
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete (navigator as any).mediaSession
  })

  const chunks = splitIntoChunks(TEXT)

  async function startReading(options: Record<string, unknown> = {}) {
    const voice = makeVoice()
    const hook = renderHook(props => useTTS('es', props), {
      initialProps: {
        speechVoice: voice,
        mediaInfo: { title: 'Rayuela', author: 'Julio Cortazar', chapter: 'Capitulo 7', artworkUrl: 'https://cdn.example/covers/u/tapa-2.jpg' },
        ...options,
      } as any,
    })
    await waitFor(() => expect(hook.result.current.voiceId).toBe(VOZ_VOICE_ID))
    act(() => hook.result.current.speak(TEXT))
    await waitFor(() => expect(hook.result.current.status).toBe('speaking'))
    await waitFor(() => expect(hook.result.current.currentText).toBe(chunks[0]))
    return { ...hook, voice, audio: () => FakeAudio.instances[0] }
  }

  it('el texto de prueba tiene tres tramos', () => {
    expect(chunks).toHaveLength(3)
  })

  it('A1: con la voz rioplatense sonando, la metadata lleva titulo, autor, capitulo y portada', async () => {
    await startReading()
    const meta = session.metadata as FakeMediaMetadata
    expect(meta).toBeInstanceOf(FakeMediaMetadata)
    expect(meta.title).toBe('Rayuela')
    expect(meta.artist).toBe('Julio Cortazar')
    expect(meta.album).toBe('Capitulo 7')
    expect(meta.artwork).toEqual([expect.objectContaining({ src: 'https://cdn.example/covers/u/tapa-2.jpg' })])
  })

  it('A1: el capitulo de la metadata sigue a la seccion visible', async () => {
    const { rerender, voice } = await startReading()
    rerender({
      speechVoice: voice,
      mediaInfo: { title: 'Rayuela', chapter: 'Capitulo 8' },
    } as any)
    await waitFor(() => expect((session.metadata as FakeMediaMetadata).album).toBe('Capitulo 8'))
  })

  it('A2: registra play, pause, nexttrack y previoustrack', async () => {
    await startReading()
    for (const action of ['play', 'pause', 'nexttrack', 'previoustrack']) {
      expect(typeof session.handlers.get(action), action).toBe('function')
    }
  })

  it('A2: playbackState refleja playing y paused', async () => {
    const { result } = await startReading()
    await waitFor(() => expect(session.playbackState).toBe('playing'))
    act(() => session.handlers.get('pause')!())
    expect(result.current.status).toBe('paused')
    await waitFor(() => expect(session.playbackState).toBe('paused'))
  })

  it('A2: pause y play desde la pantalla de bloqueo pausan y reanudan el audio', async () => {
    const { result, audio } = await startReading()
    act(() => session.handlers.get('pause')!())
    expect(audio().paused).toBe(true)
    expect(result.current.status).toBe('paused')
    act(() => session.handlers.get('play')!())
    expect(result.current.status).toBe('speaking')
    expect(audio().paused).toBe(false)
  })

  it('A2: nexttrack salta al tramo siguiente', async () => {
    const { result } = await startReading()
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
    expect(result.current.status).toBe('speaking')
  })

  it('A2: nexttrack en el ultimo tramo pide la tanda siguiente por onRequestMore', async () => {
    const onRequestMore = vi.fn(async () => null)
    const { result } = await startReading({ onRequestMore })
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[2]))
    expect(onRequestMore).not.toHaveBeenCalled()
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(onRequestMore).toHaveBeenCalledTimes(1))
  })

  it('A2: nexttrack mientras se pide la tanda siguiente no dispara otro pedido ni saltea texto', async () => {
    const NEXT = [4, 5].map(sentence).join(' ')
    let release: (() => void) | null = null
    const onRequestMore = vi.fn(() => new Promise<string>(resolve => { release = () => resolve(NEXT) }))
    const { result } = await startReading({ onRequestMore })
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[2]))
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(onRequestMore).toHaveBeenCalledTimes(1))
    // Mas toques mientras el pedido sigue en vuelo: se ignoran.
    act(() => session.handlers.get('nexttrack')!())
    act(() => session.handlers.get('nexttrack')!())
    act(() => session.handlers.get('previoustrack')!())
    act(() => release?.())
    await waitFor(() => expect(result.current.currentText).toBe(splitIntoChunks(NEXT)[0]))
    expect(onRequestMore).toHaveBeenCalledTimes(1)
  })

  it('A2: pause mientras se sintetiza el tramo siguiente no lo deja sonar, y play lo retoma', async () => {
    let release: (() => void) | null = null
    const voice = makeVoice()
    voice.synthesize.mockImplementation((text: string) =>
      text === chunks[0]
        ? Promise.resolve(new Blob([text]))
        : new Promise<Blob>(resolve => { release = () => resolve(new Blob([text])) })
    )
    const { result, audio } = await startReading({ speechVoice: voice })
    act(() => audio().end())
    await waitFor(() => expect(voice.synthesize).toHaveBeenCalledWith(chunks[1], expect.anything()))
    act(() => session.handlers.get('pause')!())
    expect(result.current.status).toBe('paused')
    await act(async () => { release?.() })
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(result.current.status).toBe('paused')
    expect(audio().paused).toBe(true)
    act(() => session.handlers.get('play')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
    expect(result.current.status).toBe('speaking')
  })

  it('A2: previoustrack en el medio vuelve al tramo anterior', async () => {
    const { result } = await startReading()
    act(() => session.handlers.get('nexttrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
    act(() => session.handlers.get('previoustrack')!())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[0]))
  })

  it('A2: previoustrack en el tramo 0 reinicia ese tramo', async () => {
    const { result, audio } = await startReading()
    const before = audio().playCalls
    act(() => session.handlers.get('previoustrack')!())
    await waitFor(() => expect(audio().playCalls).toBeGreaterThan(before))
    expect(result.current.currentText).toBe(chunks[0])
    expect(result.current.status).toBe('speaking')
  })

  it('A2: stop() limpia la metadata, los handlers y deja playbackState en none', async () => {
    const { result } = await startReading()
    act(() => result.current.stop())
    await waitFor(() => expect(session.metadata).toBeNull())
    for (const action of ['play', 'pause', 'nexttrack', 'previoustrack']) {
      expect(session.handlers.get(action), action).toBeNull()
    }
    expect(session.playbackState).toBe('none')
  })

  it('A2: desmontar limpia la metadata y los handlers', async () => {
    const { unmount } = await startReading()
    unmount()
    expect(session.metadata).toBeNull()
    for (const action of ['play', 'pause', 'nexttrack', 'previoustrack']) {
      expect(session.handlers.get(action), action).toBeNull()
    }
    expect(session.playbackState).toBe('none')
  })

  it('A2: un navegador que rechaza una accion no rompe la lectura', async () => {
    session.setActionHandler.mockImplementation((action: string, handler: any) => {
      if (action === 'previoustrack') throw new DOMException('no', 'NotSupportedError')
      session.handlers.set(action, handler)
    })
    const { result } = await startReading()
    expect(result.current.status).toBe('speaking')
    expect(typeof session.handlers.get('nexttrack')).toBe('function')
  })

  it('A5: sin Media Session en el navegador la lectura sigue igual', async () => {
    delete (navigator as any).mediaSession
    const { result, audio } = await startReading()
    expect(result.current.status).toBe('speaking')
    act(() => audio().end())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
  })

  it('A5: sin portada ni autor la metadata no inventa campos', async () => {
    await startReading({ mediaInfo: { title: 'Rayuela' } })
    const meta = session.metadata as FakeMediaMetadata
    expect(meta.title).toBe('Rayuela')
    expect(meta.artist).toBe('')
    expect(meta.artwork).toEqual([])
  })

  it('A5: sin mediaInfo la lectura funciona y no se escribe metadata', async () => {
    const { result, audio } = await startReading({ mediaInfo: undefined })
    expect(session.metadata).toBeNull()
    act(() => audio().end())
    await waitFor(() => expect(result.current.currentText).toBe(chunks[1]))
  })
})

describe('QA P6: aviso de segundo plano en el menu de voces (A4)', () => {
  afterEach(cleanup)

  const baseProps = {
    isOpen: true,
    onClose: () => {},
    voices: [{ id: VOZ_VOICE_ID, name: 'Rioplatense (voz)', lang: 'es-AR', isDefault: false }],
    voiceId: VOZ_VOICE_ID,
    rate: 1,
    onSelectVoice: () => {},
    onChangeRate: () => {},
    onPreview: () => {},
    sleepTimer: 'off' as const,
    onSleepTimerChange: () => {},
    reading: false,
    onNext: () => {},
    onPrevious: () => {},
  }

  it('la voz del sistema muestra siempre el aviso', async () => {
    const browserVoice = 'com.apple.voice.es-AR'
    render(
      createElement(TTSVoicesModal, {
        ...baseProps,
        voiceId: browserVoice,
        backgroundAvailable: backgroundPlaybackAvailable(browserVoice, true),
      })
    )
    expect(await screen.findByText('With this voice, reading stops when the screen locks.')).toBeTruthy()
  })

  it('la voz rioplatense sin mediaSession muestra el aviso', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, backgroundAvailable: backgroundPlaybackAvailable(VOZ_VOICE_ID, false) }))
    expect(await screen.findByText('With this voice, reading stops when the screen locks.')).toBeTruthy()
  })

  it('la voz rioplatense con mediaSession no muestra el aviso', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, backgroundAvailable: backgroundPlaybackAvailable(VOZ_VOICE_ID, true) }))
    await screen.findByRole('radiogroup')
    expect(screen.queryByText('With this voice, reading stops when the screen locks.')).toBeNull()
  })

  it('siguiente y anterior aparecen solo durante la lectura y llaman a la accion', async () => {
    const onNext = vi.fn()
    const onPrevious = vi.fn()
    const view = render(createElement(TTSVoicesModal, { ...baseProps, backgroundAvailable: true }))
    await screen.findByRole('radiogroup')
    expect(screen.queryByText('Next passage')).toBeNull()
    view.rerender(createElement(TTSVoicesModal, { ...baseProps, backgroundAvailable: true, reading: true, onNext, onPrevious }))
    act(() => screen.getByText('Next passage').click())
    act(() => screen.getByText('Previous passage').click())
    expect(onNext).toHaveBeenCalledTimes(1)
    expect(onPrevious).toHaveBeenCalledTimes(1)
  })
})
