import { describe, expect, it } from 'vitest'
import { Game, LIMIT, at, circuitState, near, overlaps, wins } from '../src/game'
import { chain, type Point } from '../src/level'

const [p, q] = chain.assists!
const [a, b] = chain.circuits
const right = { x: 1, y: 0 }
const up = { x: 0, y: -1 }
const wait = { x: 0, y: 0 }

function run(game: Game, direction: Point, ticks: number) {
  for (let i = 0; i < ticks; i++) game.step(direction)
}

function first(hold = 40) {
  const game = new Game(chain)
  game.restart()
  run(game, up, 80)
  run(game, wait, hold)
  run(game, right, 216)
  game.finish()
  return game
}

function second(game: Game, hold = 40) {
  run(game, right, 137)
  run(game, up, 39)
  run(game, wait, hold)
  run(game, right, 105)
  game.finish()
}

describe('Chain Reaction', () => {
  it('keeps playing when Space is pressed on P or Q and saves on A and B', () => {
    const game = new Game(chain)
    game.restart()
    for (const round of [1, 2]) {
      if (round === 2) run(game, right, 137)
      run(game, up, round === 1 ? 80 : 39)
      expect(game.windowReached).toBe(false)
      game.lockIn()
      expect(game.phase).toBe('running')
      run(game, wait, 40)
      expect(game.target).toBe(game.endpoint)
      game.lockIn()
      expect(game.phase).toBe('running')
      run(game, right, round === 1 ? 216 : 105)
      game.lockIn()
      expect(game.round).toBe(round + 1)
    }
  })

  it('still times out on a temporary pad even after a successful crossing', () => {
    const game = new Game(chain)
    game.restart()
    run(game, up, 80)
    run(game, wait, LIMIT)
    expect(game.windowReached).toBe(true)
    expect(game.phase).toBe('failed')
    expect(game.tracks).toHaveLength(0)
  })
  it('solves all three rounds with directions, waits and lock-ins', () => {
    const game = first()
    expect(game.round).toBe(2)
    second(game)
    expect(game.round).toBe(3)
    run(game, right, 107)
    expect(overlaps(game.player, p.door)).toBe(true)
    expect(near(game.shadows[0], p.pad)).toBe(true)
    run(game, right, 90)
    expect(overlaps(game.player, q.door)).toBe(true)
    expect(near(game.shadows[1], q.pad)).toBe(true)
    expect(circuitState(p, [game.player, ...game.shadows]).open).toBe(false)
    run(game, right, 210)
    run(game, up, 80)
    expect(game.phase).toBe('won')
    expect(game.shadows).toEqual([a.pad, b.pad])
    expect(game.tick).toBeLessThan(LIMIT)
  })

  it('rejects early passes over P or Q even when the endpoint is correct', () => {
    const rushed = first(0)
    expect(rushed.player).toEqual(a.pad)
    expect(rushed.path.some(point => near(point, p.pad))).toBe(true)
    expect(rushed.phase).toBe('failed')
    expect(rushed.tracks).toHaveLength(0)
    const game = first()
    second(game, 0)
    expect(game.player).toEqual(b.pad)
    expect(game.path.some(point => near(point, q.pad))).toBe(true)
    expect(game.phase).toBe('failed')
    expect(game.tracks).toHaveLength(1)
  })

  it('uses actual entry ticks, including an opening after the forecast has stopped', () => {
    expect(first(15).phase).toBe('failed')
    const game = first(16)
    expect(game.round).toBe(2)
    run(game, right, 107)
    expect(overlaps(game.player, p.door)).toBe(true)
    expect(near(game.shadows[0], p.pad)).toBe(false)
    run(game, right, 30)
    expect(game.player.x).toBe(q.pad.x)
    run(game, wait, 70)
    expect(game.windowReached).toBe(false)
    run(game, up, 39)
    expect(game.windowReached).toBe(true)
  })

  it('blocks a late runner at each expired gate and preserves recordings on retry', () => {
    const game = first()
    run(game, up, 1)
    run(game, wait, 150)
    run(game, right, LIMIT)
    expect(game.phase).toBe('failed')
    expect(game.player.x).toBeLessThan(p.door.x)
    game.retry()
    second(game)
    run(game, right, 137)
    run(game, wait, 120)
    run(game, right, LIMIT)
    expect(game.phase).toBe('failed')
    expect(game.player.x).toBeGreaterThan(p.door.x + p.door.w)
    expect(game.player.x).toBeLessThan(q.door.x)
    game.retry()
    expect(game.round).toBe(3)
  })

  it('accepts the last possible Q entry but rejects one tick less on the pad', () => {
    const game = first()
    second(game, 9)
    expect(game.phase).toBe('failed')
    game.retry()
    second(game, 10)
    expect(game.round).toBe(3)
    run(game, right, 197)
    expect(overlaps(game.player, q.door)).toBe(true)
    expect(near(game.shadows[1], q.pad)).toBe(false)
    run(game, right, 30)
    expect(game.player.x).toBeGreaterThan(q.door.x + q.door.w)
  })

  it('does not let a runner park on a temporary pad, bypass a gate or win with one shadow', () => {
    const game = new Game(chain)
    game.restart()
    run(game, right, 300)
    expect(game.player.x).toBeLessThan(p.door.x)
    game.retry()
    run(game, up, 80)
    run(game, wait, 60)
    game.finish()
    expect(game.phase).toBe('failed')
    const next = first()
    run(next, right, 300)
    expect(next.player.x).toBeLessThan(q.door.x)
    next.retry()
    run(next, right, 137)
    run(next, up, 39)
    run(next, wait, 60)
    next.finish()
    expect(next.phase).toBe('failed')
    expect(wins(chain, chain.goal, [a.pad])).toBe(false)
    expect(wins(chain, chain.goal, [p.pad, q.pad])).toBe(false)
    expect(wins(chain, chain.goal, [b.pad, a.pad])).toBe(true)
  })

  it('rewinds one saved shadow, replaces its timing and resets the forecast', () => {
    const game = first()
    second(game)
    const [original, replaced] = game.tracks
    run(game, right, 60)
    game.redoShadow()
    expect(game.phase).toBe('ready')
    expect(game.round).toBe(2)
    expect(game.preview).toEqual(chain.spawn)
    expect(game.total).toBe(original.length - 1)
    second(game, 60)
    expect(game.tracks[0]).toBe(original)
    expect(game.tracks[1]).not.toBe(replaced)
    expect(at(game.tracks[1], 236)).toEqual(q.pad)
    expect(near(at(replaced, 240), q.pad)).toBe(false)
    expect(near(at(game.tracks[1], 240), q.pad)).toBe(true)
    expect(game.total).toBe(336 + 341)
    game.redoShadow()
    game.redoShadow()
    game.redoShadow()
    expect(game.round).toBe(1)
    expect(game.total).toBe(0)
  })
})
