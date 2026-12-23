import { LIMIT } from './game'

const KEY = 'sombra.relay.v1'
export function readTimes(): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (Array.isArray(saved)) return saved.filter(n => Number.isInteger(n) && n > 0 && n <= 3 * LIMIT)
  } catch { /* Storage can be disabled in kiosk mode. */ }
  return []
}

export function record(times: number[], ticks: number) {
  const best = [...new Set([...times, ticks])].sort((a, b) => a - b).slice(0, 5)
  try { localStorage.setItem(KEY, JSON.stringify(best)) } catch { /* Keep this session's times. */ }
  return best
}
