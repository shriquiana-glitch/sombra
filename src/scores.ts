import { LIMIT } from './game'
import { relay, type Level } from './level'

const key = (level: Level) => level === relay ? 'sombra.relay.v1' : 'sombra.chain.v1'
export function readTimes(level: Level): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(level)) ?? '[]')
    if (Array.isArray(saved)) return saved.filter(n => Number.isInteger(n) && n > 0 && n <= 3 * LIMIT)
  } catch { /* Storage can be disabled in kiosk mode. */ }
  return []
}

export function record(level: Level, times: number[], ticks: number) {
  const best = [...new Set([...times, ticks])].sort((a, b) => a - b).slice(0, 5)
  try { localStorage.setItem(key(level), JSON.stringify(best)) } catch { /* Keep this session's times. */ }
  return best
}
