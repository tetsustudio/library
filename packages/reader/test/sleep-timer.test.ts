// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createElement } from 'react'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { VOZ_VOICE_ID, splitIntoChunks, useTTS } from '../src/hooks/use-tts.js'
import { TTSVoicesModal } from '../src/components/tts-voices-modal.js'
import { SLEEP_TIMER_OPTIONS, decideTimerAction, timerDeadline } from '../src/lib/sleep-timer.js'

const MIN = 60_000
const NOW = 1_000_000

/**
 * El temporizador de la voz alta. Al vencer pausa (no detiene), y "fin del
 * capitulo" corta justo antes de pasar a la seccion siguiente.
 */
describe('timerDeadline', () => {
  it('suma los minutos elegidos', () => {
    expect(timerDeadline(15, NOW)).toBe(NOW + 15 * MIN)
    expect(timerDeadline(30, NOW)).toBe(NOW + 30 * MIN)
    expect(timerDeadline(60, NOW)).toBe(NOW + 60 * MIN)
  })

  it('apagado y fin del capitulo no tienen plazo', () => {
    expect(timerDeadline('off', NOW)).toBeNull()
    expect(timerDeadline('chapter', NOW)).toBeNull()
  })

  it('ofrece las cuatro opciones mas apagado', () => {
    expect(SLEEP_TIMER_OPTIONS).toEqual(['off', 'chapter', 15, 30, 60])
  })
})

describe('decideTimerAction', () => {
  const deadline = NOW + 15 * MIN

  it('con minutos, sigue antes del plazo', () => {
    expect(decideTimerAction({ option: 15, deadline, now: deadline - 1, crossingSection: false })).toBe('continue')
  })

  it('con minutos, pausa al llegar o pasar el plazo', () => {
    expect(decideTimerAction({ option: 15, deadline, now: deadline, crossingSection: false })).toBe('pause')
    expect(decideTimerAction({ option: 15, deadline, now: deadline + MIN, crossingSection: true })).toBe('pause')
  })

  it('con minutos y sin plazo armado, sigue', () => {
    expect(decideTimerAction({ option: 30, deadline: null, now: NOW, crossingSection: true })).toBe('continue')
  })

  it('fin del capitulo pausa solo al cruzar de seccion', () => {
    expect(decideTimerAction({ option: 'chapter', deadline: null, now: NOW, crossingSection: false })).toBe('continue')
    expect(decideTimerAction({ option: 'chapter', deadline: null, now: NOW, crossingSection: true })).toBe('pause')
  })

  it('apagado nunca pausa', () => {
    expect(decideTimerAction({ option: 'off', deadline: null, now: NOW, crossingSection: true })).toBe('continue')
    expect(decideTimerAction({ option: 'off', deadline: NOW - 1, now: NOW, crossingSection: false })).toBe('continue')
  })
})

// ---------------------------------------------------------------------------
// QA independiente (P6): el temporizador dentro del hook de voz (criterio A3),
// con relojes falsos y un `<audio>` falso. Por la interfaz publica de `useTTS`.
// ---------------------------------------------------------------------------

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
  constructor() {
    FakeAudio.instances.push(this)
  }
  play() {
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

const sentence = (n: number) => `Oracion numero ${n} ` + 'palabra '.repeat(23).trim() + '.'
const TEXT = [1, 2, 3].map(sentence).join(' ')
const NEXT_SECTION = [4, 5].map(sentence).join(' ')

/** Deja correr promesas y callbacks pendientes sin mover el reloj de forma notable. */
const settle = async () => {
  for (let i = 0; i < 5; i++) await act(async () => { await vi.advanceTimersByTimeAsync(1) })
}

describe('QA P6: temporizador en useTTS (A3)', () => {
  const chunks = splitIntoChunks(TEXT)

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] })
    localStorage.clear()
    FakeAudio.instances = []
    vi.stubGlobal('Audio', FakeAudio)
    let n = 0
    URL.createObjectURL = vi.fn(() => `blob:fake-${++n}`)
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  async function startReading(opts: { onRequestMore?: any; synthesize?: any } = {}) {
    const onSleepTimerElapsed = vi.fn()
    const voice = {
      name: 'Rioplatense (voz)',
      lang: 'es-AR',
      synthesize: opts.synthesize ?? vi.fn(async (text: string) => new Blob([text])),
    }
    const hook = renderHook(() =>
      useTTS('es', { speechVoice: voice, onSleepTimerElapsed, onRequestMore: opts.onRequestMore })
    )
    await settle()
    expect(hook.result.current.voiceId).toBe(VOZ_VOICE_ID)
    act(() => hook.result.current.speak(TEXT))
    await settle()
    expect(hook.result.current.status).toBe('speaking')
    return { ...hook, onSleepTimerElapsed, audio: () => FakeAudio.instances[0] }
  }

  it('15 min: antes del plazo sigue leyendo', async () => {
    const { result, onSleepTimerElapsed } = await startReading()
    act(() => result.current.setSleepTimer(15))
    await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60_000 - 1_000) })
    expect(result.current.status).toBe('speaking')
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
  })

  it('15 min: al vencer pausa (no detiene) y avisa una vez para guardar la posicion', async () => {
    const { result, onSleepTimerElapsed, audio } = await startReading()
    act(() => result.current.setSleepTimer(15))
    await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60_000 + 10) })
    expect(result.current.status).toBe('paused')
    expect(audio().paused).toBe(true)
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    // Pausa, no stop: reanudar sigue el mismo tramo.
    act(() => result.current.resume())
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe(chunks[0])
  })

  it.each([30, 60] as const)('%i min vence a su plazo', async minutes => {
    const { result, onSleepTimerElapsed } = await startReading()
    act(() => result.current.setSleepTimer(minutes))
    await act(async () => { await vi.advanceTimersByTimeAsync(minutes * 60_000 - 1_000) })
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
    await act(async () => { await vi.advanceTimersByTimeAsync(2_000) })
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('paused')
  })

  it('stop() cancela el temporizador', async () => {
    const { result, onSleepTimerElapsed } = await startReading()
    act(() => result.current.setSleepTimer(15))
    act(() => result.current.stop())
    await act(async () => { await vi.advanceTimersByTimeAsync(20 * 60_000) })
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
    expect(result.current.status).toBe('idle')
  })

  it('desmontar (cambiar de libro) cancela el temporizador', async () => {
    const { result, unmount, onSleepTimerElapsed } = await startReading()
    act(() => result.current.setSleepTimer(15))
    unmount()
    await act(async () => { await vi.advanceTimersByTimeAsync(20 * 60_000) })
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
  })

  it('apagado nunca pausa', async () => {
    const { result, onSleepTimerElapsed } = await startReading()
    act(() => result.current.setSleepTimer(15))
    act(() => result.current.setSleepTimer('off'))
    await act(async () => { await vi.advanceTimersByTimeAsync(2 * 60 * 60_000) })
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
    expect(result.current.status).toBe('speaking')
  })

  it('si el navegador demora el setTimeout (pagina oculta), el plazo vencido pausa en el tramo siguiente', async () => {
    const { result, onSleepTimerElapsed, audio } = await startReading()
    act(() => result.current.setSleepTimer(15))
    // El reloj avanza pero el setTimeout no corre: asi se ve un timer demorado.
    vi.setSystemTime(Date.now() + 16 * 60_000)
    act(() => audio().end())
    await settle()
    expect(result.current.status).toBe('paused')
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(result.current.currentText).not.toBe(chunks[1])
  })

  it('si vence mientras se sintetiza el tramo siguiente, la lectura queda en pausa', async () => {
    const pending: Array<() => void> = []
    const synthesize = vi.fn((text: string) => {
      if (text === chunks[0]) return Promise.resolve(new Blob([text]))
      return new Promise<Blob>(resolve => pending.push(() => resolve(new Blob([text]))))
    })
    const { result, onSleepTimerElapsed, audio } = await startReading({ synthesize })
    act(() => result.current.setSleepTimer(15))
    await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60_000 - 5_000) })
    // Termina el tramo 0 y el 1 todavia se esta sintetizando.
    act(() => audio().end())
    await settle()
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000) })
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('paused')
    // Llega el audio del tramo 1: no tiene que empezar a sonar.
    act(() => pending.forEach(resolve => resolve()))
    await settle()
    expect(result.current.status).toBe('paused')
    expect(audio().paused).toBe(true)
    // Reanudar sigue desde el tramo que estaba pendiente.
    act(() => result.current.resume())
    await settle()
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe(chunks[1])
  })

  it('si vence mientras se pide la tanda siguiente, la lectura queda en pausa y reanuda sin saltear texto', async () => {
    let release: (() => void) | null = null
    const onRequestMore = vi.fn(
      () => new Promise<string>(resolve => { release = () => resolve(NEXT_SECTION) })
    )
    const { result, onSleepTimerElapsed, audio } = await startReading({ onRequestMore })
    act(() => result.current.setSleepTimer(15))
    for (let i = 0; i < chunks.length; i++) {
      act(() => audio().end())
      await settle()
    }
    expect(onRequestMore).toHaveBeenCalledTimes(1)
    await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60_000) })
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('paused')
    // Llega la tanda: queda guardada, sin sonar.
    act(() => release?.())
    await settle()
    expect(result.current.status).toBe('paused')
    expect(audio().paused).toBe(true)
    act(() => result.current.resume())
    await settle()
    expect(onRequestMore).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe(splitIntoChunks(NEXT_SECTION)[0])
  })

  it('fin del capitulo: pausa antes de cruzar de seccion y no avanza', async () => {
    const advanced = vi.fn()
    const onRequestMore = vi.fn(async ({ beforeSectionChange }: { beforeSectionChange: () => boolean }) => {
      if (beforeSectionChange()) return null
      advanced()
      return NEXT_SECTION
    })
    const { result, onSleepTimerElapsed, audio } = await startReading({ onRequestMore })
    act(() => result.current.setSleepTimer('chapter'))
    for (let i = 0; i < chunks.length; i++) {
      act(() => audio().end())
      await settle()
    }
    expect(onRequestMore).toHaveBeenCalledTimes(1)
    expect(advanced).not.toHaveBeenCalled()
    expect(result.current.status).toBe('paused')
    expect(onSleepTimerElapsed).toHaveBeenCalledTimes(1)
  })

  it('fin del capitulo: al reanudar, sigue con la seccion siguiente', async () => {
    const onRequestMore = vi.fn(async ({ beforeSectionChange }: { beforeSectionChange: () => boolean }) => {
      if (beforeSectionChange()) return null
      return NEXT_SECTION
    })
    const { result, audio } = await startReading({ onRequestMore })
    act(() => result.current.setSleepTimer('chapter'))
    for (let i = 0; i < chunks.length; i++) {
      act(() => audio().end())
      await settle()
    }
    expect(result.current.status).toBe('paused')
    act(() => result.current.resume())
    await settle()
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe(splitIntoChunks(NEXT_SECTION)[0])
  })

  it('fin del capitulo: mas texto de la misma seccion no pausa', async () => {
    const onRequestMore = vi.fn(async () => NEXT_SECTION)
    const { result, onSleepTimerElapsed, audio } = await startReading({ onRequestMore })
    act(() => result.current.setSleepTimer('chapter'))
    for (let i = 0; i < chunks.length; i++) {
      act(() => audio().end())
      await settle()
    }
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
    expect(result.current.status).toBe('speaking')
    expect(result.current.currentText).toBe(splitIntoChunks(NEXT_SECTION)[0])
  })

  it('con minutos y el plazo sin vencer, cruzar de seccion no pausa', async () => {
    const onRequestMore = vi.fn(async ({ beforeSectionChange }: { beforeSectionChange: () => boolean }) => {
      if (beforeSectionChange()) return null
      return NEXT_SECTION
    })
    const { result, onSleepTimerElapsed, audio } = await startReading({ onRequestMore })
    act(() => result.current.setSleepTimer(15))
    for (let i = 0; i < chunks.length; i++) {
      act(() => audio().end())
      await settle()
    }
    expect(onSleepTimerElapsed).not.toHaveBeenCalled()
    expect(result.current.currentText).toBe(splitIntoChunks(NEXT_SECTION)[0])
  })
})

describe('QA P6: selector del temporizador en el menu de voces (A3)', () => {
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
    backgroundAvailable: true,
    reading: false,
    onNext: () => {},
    onPrevious: () => {},
  }

  it('ofrece apagado, fin del capitulo, 15, 30 y 60 min y marca la elegida', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, sleepTimer: 30, onSleepTimerChange: () => {} }))
    const radios = await screen.findAllByRole('radio')
    expect(radios.map(r => r.textContent)).toEqual(['Off', 'End of chapter', '15 min', '30 min', '60 min'])
    expect(radios.map(r => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false', 'true', 'false'])
  })

  it('elegir una opcion la entrega con su valor', async () => {
    const onSleepTimerChange = vi.fn()
    render(createElement(TTSVoicesModal, { ...baseProps, sleepTimer: 'off', onSleepTimerChange }))
    act(() => screen.getByText('15 min').click())
    act(() => screen.getByText('End of chapter').click())
    act(() => screen.getByText('Off').click())
    expect(onSleepTimerChange.mock.calls).toEqual([[15], ['chapter'], ['off']])
  })

  it('la opcion elegida se marca tambien sin color (icono de check)', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, sleepTimer: 15, onSleepTimerChange: () => {} }))
    const radios = await screen.findAllByRole('radio')
    expect(radios.map(r => !!r.querySelector('svg'))).toEqual([false, false, true, false, false])
  })

  it('el grupo es una sola parada de Tab y las flechas mueven y eligen', async () => {
    const onSleepTimerChange = vi.fn()
    render(createElement(TTSVoicesModal, { ...baseProps, sleepTimer: 15, onSleepTimerChange }))
    const radios = await screen.findAllByRole('radio')
    expect(radios.map(r => r.tabIndex)).toEqual([-1, -1, 0, -1, -1])
    radios[2].focus()
    act(() => { fireEvent.keyDown(radios[2], { key: 'ArrowRight' }) })
    expect(document.activeElement).toBe(radios[3])
    act(() => { fireEvent.keyDown(radios[3], { key: 'ArrowLeft' }) })
    act(() => { fireEvent.keyDown(radios[2], { key: 'Home' }) })
    act(() => { fireEvent.keyDown(radios[0], { key: 'ArrowLeft' }) })
    expect(document.activeElement).toBe(radios[4])
    expect(onSleepTimerChange.mock.calls).toEqual([[30], [15], ['off'], [60]])
  })

  it('los saltos de tramo no quedan bajo el titulo del temporizador', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, reading: true, sleepTimer: 'off', onSleepTimerChange: () => {} }))
    const group = await screen.findByRole('radiogroup')
    const timerSection = group.parentElement!
    expect(timerSection.contains(screen.getByText('Next passage'))).toBe(false)
  })

  it('la nota de voces no dice que toda voz se corta al bloquear (eso lo dice el aviso)', async () => {
    render(createElement(TTSVoicesModal, { ...baseProps, sleepTimer: 'off', onSleepTimerChange: () => {} }))
    await screen.findByRole('radiogroup')
    expect(screen.queryByText(/Playback stops when the screen locks/)).toBeNull()
  })
})
