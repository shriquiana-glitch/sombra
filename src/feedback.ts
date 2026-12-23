import { at, circuitState, HZ, LIMIT, near, type Game, type Track } from './game'
import { links, type Circuit } from './level'
import type { Cue } from './sound'

export function signals(game: Game) {
  const runners = [...game.shadows, game.player]
  return {
    round: game.round, tick: game.tick, crossed: game.windowReached,
    gates: links(game.level).map(link=>circuitState(link,runners))
  }
}

export function cues(before: ReturnType<typeof signals>, game: Game): Cue[] {
  if (game.phase==='won') return ['win']
  if (game.phase==='failed') return ['miss']
  if (before.round < game.round) return ['save']
  if (before.tick === game.tick) return []
  const after = signals(game)
  const result: Cue[] = []
  if (after.gates.some((g,i)=>g.occupied && !before.gates[i].occupied)) result.push('pad')
  if (after.gates.some((g,i)=>g.open && !before.gates[i].open)) result.push('gate')
  if (after.crossed && !before.crossed) result.push('cross')
  if (game.tick >= LIMIT-3*HZ && game.tick%HZ===0) result.push('tick')
  return result
}

// Consecutive pad samples form one window. A later visit starts a new one.
export function windows(track: Track, link: Circuit) {
  const ranges: { start: number; end: number }[] = []
  for (let tick=0; tick<=LIMIT; tick++) {
    if (!near(at(track,tick),link.pad)) continue
    const last = ranges[ranges.length-1]
    if (last && last.end === tick) last.end++
    else ranges.push({start:tick,end:tick+1})
  }
  return ranges
}
