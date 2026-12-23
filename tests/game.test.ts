import { describe, expect, it } from 'vitest'
import { Game, LIMIT, PAD_RADIUS, at, circuitState, near, overlaps, wins } from '../src/game'
import { relay, type Point } from '../src/level'

const [a, b] = relay.circuits
const right = { x: 1, y: 0 }
const down = { x: 0, y: 1 }
const up = { x: 0, y: -1 }
const still = { x: 0, y: 0 }

function run(game: Game, direction: Point, ticks: number) {
  for (let i = 0; i < ticks; i++) game.step(direction)
}
function firstRound() {
  const game = new Game()
  game.restart()
  run(game, up, 30)
  run(game, right, 41)
  game.finish()
  return game
}
function lastRound() {
  const game = firstRound()
  run(game, down, 14)
  run(game, right, 152)
  run(game, down, 16)
  game.finish()
  return game
}

describe('recordings', () => {
  it('replays every sample exactly, including diagonal movement and the frozen tail', () => {
    const game = new Game()
    game.restart()
    const samples = [{ ...game.player }]
    for (let i = 0; i < 59; i++) {
      game.step(i < 44 ? { x: 1, y: -1 } : right)
      samples.push({ ...game.player })
    }
    game.finish()
    for (let t = 0; t < LIMIT; t++) {
      expect(game.shadows[0]).toEqual(samples[Math.min(t, 59)])
      game.step(down)
    }
    expect(game.shadows[0]).toEqual(samples[59])
    expect(game.tick).toBe(600)
    expect(game.phase).toBe('failed')
  })
  it('saves at timeout on a pad, retries only the active round and resets all on restart', () => {
    const game = new Game()
    game.restart()
    game.step(still)
    expect(game.tick).toBe(0)
    run(game, up, 30)
    run(game, right, 41)
    run(game, still, LIMIT - 71)
    expect(game.round).toBe(2)
    const saved = game.tracks[0]
    run(game, up, 30)
    run(game, right, 41)
    game.finish()
    expect(game.phase).toBe('failed')
    game.retry()
    expect(game.tracks[0]).toBe(saved)
    expect(game.player).toEqual(relay.spawn)
    expect(game.total).toBe(LIMIT)
    game.restart()
    expect(game.total).toBe(0)
    expect(game.round).toBe(1)
  })
})

describe('doors', () => {
  it.each(relay.circuits)('keeps $id open until the last runner clears the threshold', c => {
    const inside = { x: c.door.x - 13, y: c.door.y + 50 }
    const clear = { ...inside, x: c.door.x - 14 }
    expect(circuitState(c, [c.pad, clear])).toEqual({ occupied: true, open: true })
    expect(circuitState(c, [inside])).toEqual({ occupied: false, open: true })
    expect(circuitState(c, [clear, inside]).open).toBe(true)
    expect(circuitState(c, [clear]).open).toBe(false)
  })
  it('blocks both locked gates and prevents walking around the walls', () => {
    for (const game of [new Game(), firstRound()]) {
      if (game.phase === 'title') game.restart()
      const gate = game.round === 1 ? a : b
      run(game, right, 300)
      expect(game.player.x).toBeLessThan(gate.door.x)
      expect(overlaps(game.player, gate.door)).toBe(false)
      run(game, up, 100)
      run(game, right, 50)
      expect(game.player.x).toBeLessThan(gate.door.x)
    }
  })
})

describe('three-run requirement', () => {
  it('solves the real level from keyboard directions alone after a failed third run', () => {
    const game = lastRound()
    expect(game.round).toBe(3)
    run(game, down, LIMIT)
    expect(game.phase).toBe('failed')
    game.retry()
    run(game, down, 14)
    run(game, right, 130)
    run(game, up, 28)
    run(game, right, 133)
    run(game, down, 14)
    expect(game.phase).toBe('won')
    // At x = 955, a vertical distance of 36 is still outside the goal disk.
    expect(game.total).toBe(71 + 182 + 308)
    expect(game.shadows).toEqual(game.tracks.map(track => at(track, LIMIT)))
  })
  it('requires two distinct shadows in either order, even if the player could teleport', () => {
    // The disks are disjoint. A single point can cover only none, A or B.
    expect(near(a.pad, b.pad, 2 * PAD_RADIUS)).toBe(false)
    for (const shadows of [[], [relay.spawn], [a.pad], [b.pad], [a.pad, a.pad], [b.pad, b.pad]]) {
      expect(wins(relay, relay.goal, shadows)).toBe(false)
    }
    expect(wins(relay, relay.goal, [a.pad, b.pad])).toBe(true)
    expect(wins(relay, relay.goal, [b.pad, a.pad])).toBe(true)
    expect(wins(relay, relay.spawn, [a.pad, b.pad])).toBe(false)
  })
})
