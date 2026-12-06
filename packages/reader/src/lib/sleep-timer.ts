/**
 * Temporizador de apagado de la voz alta.
 *
 * Logica pura, separada del hook: decide cuando la lectura se pausa sola. Al
 * vencer se PAUSA (no se detiene), asi el boton de reproducir sigue donde
 * quedo, y el guardado de la posicion va por el camino de siempre (`flush`):
 * la regla de no guardar hasta poder medir no se toca aca.
 *
 * - Minutos: plazo fijo desde que se arma.
 * - `chapter`: sin plazo; pausa justo antes de pasar a la seccion siguiente.
 */
export type SleepTimerOption = 'off' | 'chapter' | 15 | 30 | 60

export const SLEEP_TIMER_OPTIONS: SleepTimerOption[] = ['off', 'chapter', 15, 30, 60]

const MINUTE = 60_000

/** Cuando vence un temporizador de minutos; `null` si la opcion no tiene plazo. */
export function timerDeadline(option: SleepTimerOption, now: number): number | null {
  return typeof option === 'number' ? now + option * MINUTE : null
}

export interface TimerCheck {
  option: SleepTimerOption
  /** Lo que devolvio `timerDeadline` al armarlo; `null` si no hay plazo armado. */
  deadline: number | null
  now: number
  /** La lectura esta por pasar a la seccion siguiente del libro. */
  crossingSection: boolean
}

export function decideTimerAction({ option, deadline, now, crossingSection }: TimerCheck): 'continue' | 'pause' {
  if (option === 'off') return 'continue'
  if (option === 'chapter') return crossingSection ? 'pause' : 'continue'
  return deadline !== null && now >= deadline ? 'pause' : 'continue'
}
