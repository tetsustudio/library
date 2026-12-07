// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import {
  splitIntoChunks,
  decideNextBatch,
  buildVoiceList,
  pickVoiceId,
  vozFormat,
  serverVoiceEntry,
  useTTS,
  VOZ_VOICE_ID,
  type RequestMoreContext,
} from '../src/hooks/use-tts.js'

/**
 * Los motores de Web Speech tienen tope de largo por locucion, y ademas cada
 * trozo es la unidad que se resalta mientras se lee. Cortar mal es texto que
 * no se escucha.
 */
describe('splitIntoChunks', () => {
  it('texto vacio no produce nada', () => {
    expect(splitIntoChunks('')).toEqual([])
    expect(splitIntoChunks('   ')).toEqual([])
  })

  it('corta por oracion y junta las cortas', () => {
    const chunks = splitIntoChunks('Hola. Que tal. Todo bien.', 220)
    expect(chunks).toEqual(['Hola. Que tal. Todo bien.'])
  })

  it('no pierde texto', () => {
    const text = 'Primera oracion larga para probar. Segunda oracion. ' + 'palabra '.repeat(80)
    const chunks = splitIntoChunks(text, 100)
    const rejoined = chunks.join(' ').replace(/\s+/g, ' ').trim()
    expect(rejoined).toBe(text.replace(/\s+/g, ' ').trim())
  })

  it('respeta el tope de largo', () => {
    const text = 'palabra '.repeat(200)
    for (const chunk of splitIntoChunks(text, 100)) {
      expect(chunk.length).toBeLessThanOrEqual(100)
    }
  })

  it('parte una oracion sola mas larga que el tope', () => {
    const chunks = splitIntoChunks('a'.repeat(500), 100)
    expect(chunks.length).toBeGreaterThan(1)
  })

  it('entiende signos de cierre en castellano', () => {
    const chunks = splitIntoChunks('¿Como estas? ¡Muy bien! Gracias.', 220)
    expect(chunks.join(' ')).toContain('¿Como estas?')
  })

  it('normaliza los saltos de linea de adentro de un parrafo', () => {
    expect(splitIntoChunks('Hola\n   mundo.', 220)).toEqual(['Hola mundo.'])
  })

  it('un salto doble separa parrafos y NO se juntan', () => {
    // Antes esto daba ['Hola mundo.']: se aplanaba todo y se empaquetaba por
    // largo, asi que el resaltado quedaba a caballo entre dos parrafos
    // marcando media idea de cada uno.
    expect(splitIntoChunks('Hola.\n\nMundo.', 220)).toEqual(['Hola.', 'Mundo.'])
  })

  it('cada parrafo corto es su propio trozo, aunque entren varios juntos', () => {
    const chunks = splitIntoChunks('Uno.\n\nDos.\n\nTres.', 220)
    expect(chunks).toEqual(['Uno.', 'Dos.', 'Tres.'])
  })

  it('un parrafo largo si se corta por oracion, pero no invade al siguiente', () => {
    const largo = 'Una oracion. Otra oracion. Una tercera.'
    const chunks = splitIntoChunks(`${largo}\n\nParrafo corto.`, 20)
    // El ultimo trozo es exactamente el parrafo corto, no una mezcla.
    expect(chunks[chunks.length - 1]).toBe('Parrafo corto.')
  })

  it('los parrafos vacios no producen trozos', () => {
    expect(splitIntoChunks('Uno.\n\n\n\n   \n\nDos.', 220)).toEqual(['Uno.', 'Dos.'])
  })
})

/**
 * Cuando se acaba lo que estaba a la vista, el lector pide el tramo siguiente
 * y la lectura sigue. Lo que se prueba aca es el corte: en el final del libro
 * `next()` no mueve nada y el tramo "nuevo" es identico al anterior. Sin la
 * comparacion, eso es un loop infinito leyendo la ultima pagina.
 */
describe('decideNextBatch', () => {
  it('sin texto nuevo, termina', () => {
    expect(decideNextBatch('lo anterior', null).kind).toBe('finish')
    expect(decideNextBatch('lo anterior', '').kind).toBe('finish')
    expect(decideNextBatch('lo anterior', '   \n  ').kind).toBe('finish')
  })

  it('el mismo texto otra vez es el final del libro, no un tramo nuevo', () => {
    expect(decideNextBatch('Ultima pagina.', 'Ultima pagina.').kind).toBe('finish')
  })

  it('ignora el espaciado al comparar: epubjs no lo devuelve igual dos veces', () => {
    expect(decideNextBatch('Ultima pagina.', '  Ultima pagina.  ').kind).toBe('finish')
  })

  it('texto distinto continua, ya troceado', () => {
    const decision = decideNextBatch('Pagina uno.', 'Pagina dos. Pagina tres.')
    expect(decision.kind).toBe('continue')
    if (decision.kind === 'continue') {
      expect(decision.chunks.join(' ')).toContain('Pagina dos')
      expect(decision.chunks.length).toBeGreaterThan(0)
    }
  })

  it('el primer tramo no tiene anterior contra que comparar', () => {
    expect(decideNextBatch(null, 'Arranca aca.').kind).toBe('continue')
  })
})

describe('buildVoiceList', () => {
  const browser = [
    { id: 'b-en', name: 'English', lang: 'en-US', isDefault: true },
    { id: 'b-es', name: 'Español', lang: 'es-ES', isDefault: false },
  ]

  const voz = serverVoiceEntry({ name: 'Rioplatense (voz)', lang: 'es-AR' })

  it('leaves the browser voices alone when there is no server voice', () => {
    expect(buildVoiceList(browser, null, 'es')).toEqual(browser)
  })

  it('puts the server voice first when it speaks the UI language', () => {
    const list = buildVoiceList(browser, voz, 'es')
    expect(list[0]).toEqual({ id: VOZ_VOICE_ID, name: 'Rioplatense (voz)', lang: 'es-AR', isDefault: false })
    expect(list.slice(1)).toEqual(browser)
  })

  it('puts it last in English, and offers it even without browser voices', () => {
    expect(buildVoiceList(browser, voz, 'en').at(-1)?.id).toBe(VOZ_VOICE_ID)
    expect(buildVoiceList([], voz, 'en').map(v => v.id)).toEqual([VOZ_VOICE_ID])
  })
})

describe('pickVoiceId', () => {
  const list = [
    { id: 'b-en', name: 'English', lang: 'en-US', isDefault: true },
    { id: 'b-es', name: 'Español', lang: 'es-ES', isDefault: false },
  ]
  const withVoz = [{ id: VOZ_VOICE_ID, name: 'Rioplatense (voz)', lang: 'es-AR', isDefault: false }, ...list]

  it('keeps the current voice while it is still offered', () => {
    expect(pickVoiceId(withVoz, VOZ_VOICE_ID, 'uninstalled', 'es')).toBe(VOZ_VOICE_ID)
  })

  it('restores the saved voice, the voz one included, once it shows up', () => {
    expect(pickVoiceId(list, 'b-es', VOZ_VOICE_ID, 'es')).toBe('b-es')
    expect(pickVoiceId(withVoz, 'b-es', VOZ_VOICE_ID, 'es')).toBe(VOZ_VOICE_ID)
  })

  it('without a saved voice, keeps the old default: the first browser voice of the language', () => {
    expect(pickVoiceId(withVoz, '', null, 'es')).toBe('b-es')
    expect(pickVoiceId(withVoz, '', null, 'en')).toBe('b-en')
  })

  it('falls back to voz when the browser has no voices', () => {
    expect(pickVoiceId([withVoz[0]], '', null, 'es')).toBe(VOZ_VOICE_ID)
    expect(pickVoiceId([], '', null, 'es')).toBe('')
  })
})

describe('vozFormat', () => {
  it('uses wav when the listener is waiting and mp3 when prefetching', () => {
    expect(vozFormat(false)).toBe('wav')
    expect(vozFormat(true)).toBe('mp3')
  })
})

/**
 * Pausa y temporizador entre tramos. Una pausa mientras se pide la tanda
 * siguiente no tiene audio que pausar: lo que llega tiene que quedar en espera
 * y sonar al reanudar, sin saltear secciones ni quedar mudo.
 */
describe('useTTS: pausa y temporizador entre tramos', () => {
  interface FakeUtterance {
    text: string
    onend: (() => void) | null
    onstart: (() => void) | null
    onerror: ((event: { error: string }) => void) | null
  }

  let synth: {
    paused: boolean
    speaking: boolean
    utterances: FakeUtterance[]
    speak: (u: FakeUtterance) => void
    pause: () => void
    resume: () => void
    cancel: () => void
    getVoices: () => never[]
    addEventListener: () => void
    removeEventListener: () => void
  }

  const flush = async () => {
    for (let n = 0; n < 10; n++) await Promise.resolve()
  }

  /** Un pedido de tanda que queda en vuelo hasta que el test lo suelta. */
  function pendingRequests() {
    const releases: Array<(text: string | null) => void> = []
    const onRequestMore = vi.fn(
      (_context: RequestMoreContext) => new Promise<string | null>(resolve => releases.push(resolve))
    )
    return { onRequestMore, release: (text: string | null) => releases.shift()!(text) }
  }

  function installBrowserSpeech() {
    synth = {
      paused: false,
      speaking: false,
      utterances: [],
      speak(u) {
        this.utterances.push(u)
        this.speaking = true
      },
      pause() {
        this.paused = true
      },
      resume() {
        this.paused = false
      },
      cancel() {},
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true })
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        text: string
        onend = null
        onstart = null
        onerror = null
        constructor(text: string) {
          this.text = text
        }
      }
    )
  }

  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    delete (window as { speechSynthesis?: unknown }).speechSynthesis
  })

  it('voz del sistema: pausa y reanuda mientras llega la tanda, y la tanda suena', async () => {
    installBrowserSpeech()
    const { onRequestMore, release } = pendingRequests()
    const { result } = renderHook(() => useTTS('es', { onRequestMore }))

    act(() => result.current.speak('Hola mundo.'))
    expect(synth.utterances).toHaveLength(1)
    act(() => synth.utterances[0].onend!())
    expect(onRequestMore).toHaveBeenCalledTimes(1)

    act(() => result.current.pause())
    expect(synth.paused).toBe(true)
    act(() => result.current.resume())

    await act(async () => {
      release('Segundo tramo.')
      await flush()
    })
    expect(synth.paused).toBe(false)
    expect(synth.utterances.map(u => u.text)).toEqual(['Hola mundo.', 'Segundo tramo.'])
    expect(result.current.status).toBe('speaking')
    expect(onRequestMore).toHaveBeenCalledTimes(1)
  })

  it('voz del sistema: el temporizador de minutos vence con la tanda en vuelo y al reanudar se lee desde el tramo 0', async () => {
    vi.useFakeTimers()
    installBrowserSpeech()
    const onSleepTimerElapsed = vi.fn()
    const { onRequestMore, release } = pendingRequests()
    const { result } = renderHook(() => useTTS('es', { onRequestMore, onSleepTimerElapsed }))

    act(() => result.current.setSleepTimer(15))
    act(() => result.current.speak('Hola mundo.'))
    act(() => synth.utterances[0].onend!())
    expect(onRequestMore).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(15 * 60_000)
    })
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('paused')
    expect(result.current.sleepTimer).toBe('off')
    expect(synth.paused).toBe(true)

    act(() => result.current.resume())
    expect(synth.paused).toBe(false)

    await act(async () => {
      release('Primero de la tanda.\n\nSegundo de la tanda.')
      await flush()
    })
    expect(synth.utterances.map(u => u.text)).toEqual(['Hola mundo.', 'Primero de la tanda.'])
    expect(result.current.status).toBe('speaking')
    expect(onRequestMore).toHaveBeenCalledTimes(1)
  })

  it('voz rioplatense: pausa y reanuda mientras llega la tanda, sin pedirla dos veces', async () => {
    const audios: Array<{
      src: string
      onplaying: (() => void) | null
      onended: (() => void) | null
      onerror: (() => void) | null
      play: ReturnType<typeof vi.fn>
      pause: ReturnType<typeof vi.fn>
    }> = []
    vi.stubGlobal(
      'Audio',
      class {
        src = ''
        onplaying = null
        onended = null
        onerror = null
        defaultPlaybackRate = 1
        playbackRate = 1
        play = vi.fn(() => Promise.resolve())
        pause = vi.fn()
        constructor() {
          audios.push(this as never)
        }
      }
    )
    let urls = 0
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:voz-${++urls}`)
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const synthesize = vi.fn(async (text: string) => new Blob([text]))
    const speechVoice = { name: 'Rioplatense (voz)', lang: 'es-AR', synthesize }
    const { onRequestMore, release } = pendingRequests()
    const { result } = renderHook(() => useTTS('es', { onRequestMore, speechVoice }))

    act(() => result.current.speak('Hola mundo.'))
    await act(flush)
    const audio = audios[0]
    expect(synthesize).toHaveBeenLastCalledWith('Hola mundo.', 'wav')
    act(() => audio.onplaying!())
    act(() => audio.onended!())
    expect(onRequestMore).toHaveBeenCalledTimes(1)

    act(() => result.current.pause())
    expect(result.current.status).toBe('paused')
    act(() => result.current.resume())

    await act(async () => {
      release('Segundo tramo.')
      await flush()
    })
    expect(synthesize).toHaveBeenLastCalledWith('Segundo tramo.', 'wav')
    expect(audio.src).toBe(`blob:voz-${urls}`)
    act(() => audio.onplaying!())
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe('Segundo tramo.')
    expect(onRequestMore).toHaveBeenCalledTimes(1)
  })

  it('temporizador "fin del capitulo": pausa antes de cruzar de seccion y al reanudar vuelve a pedir el tramo', async () => {
    installBrowserSpeech()
    const onSleepTimerElapsed = vi.fn()
    const crossings: boolean[] = []
    const onRequestMore = vi.fn(async (context: RequestMoreContext) => {
      const pauseHere = context.beforeSectionChange()
      crossings.push(pauseHere)
      return pauseHere ? null : 'Capitulo dos.'
    })
    const { result } = renderHook(() => useTTS('es', { onRequestMore, onSleepTimerElapsed }))

    act(() => result.current.setSleepTimer('chapter'))
    act(() => result.current.speak('Fin del capitulo uno.'))
    await act(async () => {
      synth.utterances[0].onend!()
      await flush()
    })
    expect(crossings).toEqual([true])
    expect(result.current.status).toBe('paused')
    expect(result.current.sleepTimer).toBe('off')
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(synth.utterances).toHaveLength(1)

    await act(async () => {
      result.current.resume()
      await flush()
    })
    expect(onRequestMore).toHaveBeenCalledTimes(2)
    expect(crossings).toEqual([true, false])
    expect(synth.paused).toBe(false)
    expect(synth.utterances.map(u => u.text)).toEqual(['Fin del capitulo uno.', 'Capitulo dos.'])
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
  })

  it('temporizador de minutos ya vencido al empezar el tramo (setTimeout demorado): pausa antes de hablar y reanuda desde ese tramo', () => {
    vi.useFakeTimers()
    installBrowserSpeech()
    const onSleepTimerElapsed = vi.fn()
    const { result } = renderHook(() => useTTS('es', { onSleepTimerElapsed }))

    act(() => result.current.setSleepTimer(15))
    act(() => result.current.speak('Uno.\n\nDos.'))
    expect(synth.utterances.map(u => u.text)).toEqual(['Uno.'])

    // El reloj avanza sin que corra el setTimeout: es lo que hace un navegador
    // que frena los timers con la pagina oculta.
    vi.setSystemTime(Date.now() + 16 * 60_000)
    act(() => synth.utterances[0].onend!())
    expect(synth.utterances).toHaveLength(1)
    expect(result.current.status).toBe('paused')
    expect(result.current.sleepTimer).toBe('off')
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)

    act(() => result.current.resume())
    expect(synth.paused).toBe(false)
    expect(synth.utterances.map(u => u.text)).toEqual(['Uno.', 'Dos.'])
    expect(result.current.status).toBe('speaking')
  })
})
