import { describe, expect, it } from 'vitest'
import { at, LIMIT, near } from '../src/game'
import { Duel, HOLD } from '../src/duel/game'
import { arena } from '../src/duel/level'

function move(d:Duel, x:number, y:number, ticks:number, hold=false) {
  for (let i=0;i<ticks;i++) d.step({x,y},hold)
}

// Take a lane 60 units off center, then align with the next doorway.
function cross(d:Duel, chamber:number, ticks:number) {
  const side=d.traps[chamber].y>408 ? -1 : 1
  move(d,0,side,20)
  move(d,1,0,ticks)
  move(d,0,-side,20)
}

function attack(d:Duel, choices:number[], delay=0) {
  for (let i=0;i<3;i++) {
    expect(d.phase).toBe('placing')
    d.place(choices[i])
    expect(d.traps).toHaveLength(i+1)
    cross(d,0,60)
    if (i===0) move(d,0,-1,18)
    else {
      move(d,1,0,40)
      cross(d,1,64)
      if (i===1) move(d,0,1,18)
      else {
        move(d,1,0,40)
        cross(d,2,80)
      }
    }
  }
  expect(d.onSite).toBe(true)
  expect(d.open(0) && d.open(1)).toBe(true)
  if (delay>1) {
    move(d,0,0,delay-1,true)
    expect(d.planted).toBe(delay-1)
    move(d,0,0,1)
    expect(d.planted).toBe(0)
  } else move(d,0,0,delay)
  move(d,0,0,HOLD-1,true)
  expect(d.planted).toBe(HOLD-1)
  expect(d.phase).toBe('running')
  d.step({x:0,y:0},true)
}

function trap(d:Duel) {
  d.place(1)
  move(d,1,0,60)
}

describe('Local Duel',()=>{
  it('plants with both sides for every legal placement sequence, with spare time',()=>{
    const [a,b,c]=arena.spots
    let combinations=0
    for (const i of a.keys()) for (const j of b.keys()) for (const k of c.keys()) {
      const d=new Duel()
      attack(d,[i,j,k],30)
      expect(d.phase).toBe('swap')
      expect(d.results[0].outcome).toBe('plant')
      expect(d.tick).toBeLessThan(LIMIT)
      const paths=[...d.tracks,d.path]
      d.swap()
      expect(d.attacker).toBe(2)
      expect(d.defender).toBe(1)
      expect(d.traps).toEqual([])
      expect(d.tracks).toEqual([])
      attack(d,[i,j,k],30)
      expect([...d.tracks,d.path]).toEqual(paths)
      expect(d.results[1]).toEqual(d.results[0])
      expect(d.winner).toBe(0)
      combinations++
    }
    expect(combinations).toBe(27)
  })

  it('waits for placement and movement, then replays the pad arrival exactly',()=>{
    const d=new Duel()
    move(d,1,0,60)
    d.place(0)
    d.place(1)
    move(d,0,0,LIMIT,true)
    expect(d.tick).toBe(0)
    expect(d.traps).toEqual([arena.spots[0][0]])
    move(d,1,0,60)
    move(d,0,-1,18)
    const track=d.tracks[0]
    expect(near(at(track,LIMIT),arena.pads[0])).toBe(true)
    d.place(2)
    move(d,0,1,track.length-2)
    expect(d.open(0)).toBe(false)
    move(d,0,1,1)
    expect(d.open(0)).toBe(true)
    expect(d.open(1)).toBe(false)
    expect(d.planted).toBe(0)
  })

  it('keeps earlier traps lethal, freezes at handoff and draws on two failed attacks',()=>{
    const d=new Duel()
    d.place(1)
    cross(d,0,60)
    move(d,0,-1,18)
    d.place(2)
    move(d,1,0,60)
    expect(d.results[0].outcome).toBe('trap')
    const tick=d.tick
    move(d,0,1,LIMIT)
    expect(d.tick).toBe(tick)
    d.swap()
    d.place(2)
    move(d,-1,0,LIMIT)
    expect(d.results[1].outcome).toBe('timeout')
    expect(d.winner).toBe(0)
  })

  it('allows the second side to win by one tick',()=>{
    const d=new Duel()
    attack(d,[0,1,2],1)
    d.swap()
    attack(d,[0,1,2])
    expect(d.winner).toBe(2)
  })

  it.each([1,2])('awards a sole plant to player %i',player=>{
    const d=new Duel()
    if (player===1) attack(d,[1,1,1])
    else trap(d)
    expect(d.winner).toBeUndefined()
    d.swap()
    if (player===1) trap(d)
    else attack(d,[2,2,2])
    expect(d.winner).toBe(player)
  })
})
