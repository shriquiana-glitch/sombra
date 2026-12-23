import { relay, type Point, type Rect, type Level, type Circuit } from './level'

export const HZ = 60
export const LIMIT = 10 * HZ
export const RADIUS = 14
export const PAD_RADIUS = 30
export const GOAL_RADIUS = 36
const STEP = 180 / HZ

export type Track = readonly Point[]
export type Phase = 'title' | 'ready' | 'running' | 'failed' | 'won'
export const at = (track: Track, tick: number) => track[Math.min(tick, track.length - 1)]
export const near = (a: Point, b: Point, radius = PAD_RADIUS) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radius ** 2

// The collision box is centered on the runner's feet. Touching an edge is legal.
export function overlaps(p: Point, box: Rect) {
  return p.x + RADIUS > box.x && p.x - RADIUS < box.x + box.w &&
    p.y + RADIUS > box.y && p.y - RADIUS < box.y + box.h
}

export function circuitState({ pad, door }: Circuit, runners: Point[]) {
  const occupied = runners.some(p => near(p, pad))
  return { occupied, open: occupied || runners.some(p => overlaps(p, door)) }
}

export function wins(level: Level, player: Point, shadows: Point[]) {
  const [a, b] = level.circuits
  return near(player, level.goal, GOAL_RADIUS) && shadows.some((first, i) =>
    near(first, a.pad) && shadows.some((second, j) => i !== j && near(second, b.pad)))
}

function move(level: Level, p: Point, direction: Point, shadows: Point[]): Point {
  const { bounds: b, walls, circuits } = level
  const scale = STEP / Math.max(1, Math.hypot(direction.x, direction.y))
  const solids = [...walls]
  for (const c of circuits) {
    if (!circuitState(c, [p, ...shadows]).open) solids.push(c.door)
  }
  const result = { ...p }
  for (const axis of ['x', 'y'] as const) {
    const end = b[axis] + (axis === 'x' ? b.w : b.h)
    result[axis] = Math.max(b[axis] + RADIUS, Math.min(end - RADIUS, p[axis] + direction[axis] * scale))
    if (solids.some(box => overlaps(result, box))) result[axis] = p[axis]
  }
  return result
}

export class Game {
  phase: Phase = 'title'
  tracks: Track[] = []
  path: Point[]
  constructor(readonly level: Level = relay) {
    this.path = [level.spawn]
  }

  get tick() { return this.path.length - 1 }
  get player() { return this.path[this.tick] }
  get shadows() { return this.tracks.map(track => at(track, this.tick)) }
  get round() { return this.tracks.length + 1 }
  get total() { return this.tracks.reduce((n, track) => n + track.length - 1, this.tick) }

  restart() {
    this.tracks = []
    this.retry()
  }

  retry() {
    this.path = [this.level.spawn]
    this.phase = 'ready'
  }

  step(direction: Point) {
    if (this.phase === 'ready' && (direction.x || direction.y)) this.phase = 'running'
    if (this.phase !== 'running') return
    // Read the board at t, then advance all runners to t + 1 before checking the goal.
    this.path.push(move(this.level, this.player, direction, this.shadows))
    if (wins(this.level, this.player, this.shadows)) this.phase = 'won'
    else if (this.tick === LIMIT) this.finish()
  }

  finish() {
    if (this.phase !== 'running') return
    // A saved endpoint must hold a new pad, or the next round could be unwinnable.
    const valid = this.level.circuits.some(({ pad }) => near(this.player, pad) &&
      this.tracks.every(track => !near(at(track, LIMIT), pad)))
    if (this.round < 3 && valid) {
      this.tracks.push(this.path)
      this.retry()
    } else {
      this.phase = 'failed'
    }
  }
}
