import { LIMIT } from './game'
import { relay, type Level } from './level'

type Board = Level | 'both'
const key = (level: Board) => level==='both' ? 'sombra.both.v1' :
  level === relay ? 'sombra.relay.v1' : 'sombra.chain.v1'
export function readTimes(level: Board): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(level)) ?? '[]')
    const limit = (level==='both' ? 6 : 3)*LIMIT
    if (Array.isArray(saved)) return saved.filter(n => Number.isInteger(n) && n > 0 && n <= limit)
  } catch { /* Storage can be disabled in kiosk mode. */ }
  return []
}

export function record(level: Board, times: number[], ticks: number) {
  // Up to 3,600 distinct totals, so an exact local rank needs no player identifiers.
  const sorted = [...new Set([...times, ticks])].sort((a, b) => a - b)
  const best = level==='both' ? sorted : sorted.slice(0,5)
  try { localStorage.setItem(key(level), JSON.stringify(best)) } catch { /* Keep this session's times. */ }
  return best
}
