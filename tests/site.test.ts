import { describe, expect, it } from 'vitest'
import { at, LIMIT, near, type Track } from '../src/game'
import { CHARGE, PLANT, SiteGame, site, sees } from '../src/site'

const right = { x:1, y:0 }, left = { x:-1,y:0 }, up = {x:0,y:-1}, down = {x:0,y:1}, wait = {x:0,y:0}
function run(game:SiteGame, move:typeof right, ticks:number, hold=false) {
  const round=game.round
  for(let i=0;i<ticks && game.round===round;i++) game.step(move,hold)
}
function bait() {
  const game = new SiteGame()
  run(game,right,46)
  expect(game.current.guard.target).toBe(0)
  run(game,up,42)
  run(game,left,46)
  run(game,wait,20)
  expect(game.round).toBe(2)
  return game
}
function entry() {
  const game=bait()
  run(game,down,34)
  run(game,right,104)
  run(game,wait,CHARGE)
  expect(game.current.remaining).toBeGreaterThan(0)
  run(game,right,47)
  expect(game.round).toBe(3)
  return game
}
function reachSite(game:SiteGame) {
  run(game,down,24)
  run(game,right,158)
  run(game,up,24)
  run(game,right,116)
  expect(game.current.open).toBe(true)
  expect(game.current.breached).toBe(true)
  expect(near(game.current.actors[2],site.plant,52)).toBe(true)
}

describe('Site Take',()=>{
  it('needs an uninterrupted pulse before the second runner can save KEY',()=>{
    const game=bait()
    run(game,down,34)
    run(game,right,104)
    run(game,wait,10)
    expect(game.current.charge).toBeGreaterThan(0)
    run(game,right,47)
    expect(game.current.charge).toBe(0)
    expect(game.current.open).toBe(false)
    expect(game.round).toBe(2)
  })
  it('blocks a late planter even if the inner door has been unlocked',()=>{
    const game=entry()
    run(game,down,24)
    run(game,wait,128)
    run(game,right,158)
    run(game,up,24)
    run(game,right,70)
    expect(game.current.open).toBe(true)
    expect(game.current.remaining).toBe(0)
    expect(game.current.breached).toBe(false)
    expect(game.current.actors[2].x).toBeLessThan(site.door.x)
    expect(sees({...game.current.guard,pos:site.post,facing:0,recovery:0},site.plant,true,false)).toBe(false)
  })
  it('patrols, acquires a visible runner and catches them if they freeze',()=>{
    const game=new SiteGame()
    run(game,right,8)
    expect(game.current.guard.pos.y).toBeGreaterThan(site.post.y)
    expect(game.current.guard.target).toBeNull()
    run(game,right,38)
    expect(game.current.guard.target).toBe(0)
    run(game,wait,200)
    expect(game.phase).toBe('caught')
    expect(game.tracks).toHaveLength(0)
  })
  it('clips sight to the same entry that blocks movement',()=>{
    const game=new SiteGame()
    const guard={...game.current.guard,facing:0}
    expect(sees(guard,site.plant,false)).toBe(false)
    expect(sees(guard,site.plant,true)).toBe(true)
    expect(sees(guard,{x:820,y:230},true)).toBe(false)
    expect(sees(guard,{x:550,y:408},true)).toBe(false)
    run(game,up,42)
    run(game,wait,LIMIT)
    expect(game.phase).toBe('timeout')
    expect(game.current.diverted).toBe(false)
  })
  it('requires the entry recording before a live runner can pass',()=>{
    const game=bait()
    run(game,down,20)
    run(game,right,158)
    run(game,up,20)
    run(game,right,100)
    expect(game.round).toBe(2)
    expect(game.current.open).toBe(false)
    expect(game.current.actors[1].x).toBeLessThan(site.door.x)
  })
  it('recomputes the same pursuit on retry and replays exact snapshots including tags',()=>{
    const game=entry()
    const saved:Track[] = [...game.tracks]
    reachSite(game)
    run(game,wait,PLANT,true)
    expect(game.phase).toBe('won')
    const first=game.frames
    expect(first.some(frame=>frame.guard.target===0)).toBe(true)
    expect(first.some(frame=>frame.guard.target===1)).toBe(true)
    expect(game.current.tagged).toBe(3)
    for (const frame of first) {
      expect(game.replay(frame.tick)).toBe(frame)
      expect(frame.actors.slice(0,2)).toEqual(saved.map(t=>at(t,frame.tick)))
    }
    expect(game.replay(LIMIT)).toBe(game.current)
    game.retry()
    reachSite(game)
    run(game,wait,PLANT,true)
    expect(game.frames).toEqual(first)
    expect(game.tracks).toEqual(saved)
  })
  it('resets a released plant, punishes hesitation and preserves the earlier bait on redo',()=>{
    const game=entry()
    reachSite(game)
    run(game,wait,PLANT-1,true)
    expect(game.phase).toBe('running')
    expect(game.current.planted).toBe(PLANT-1)
    game.step(wait)
    expect(game.current.planted).toBe(0)
    run(game,wait,PLANT,true)
    expect(game.phase).toBe('caught')
    const baitTrack=game.tracks[0]
    game.redo()
    expect(game.round).toBe(2)
    expect(game.tracks[0]).toBe(baitTrack)
    game.restart()
    expect(game.round).toBe(1)
    expect(game.current.guard.pos).toEqual(site.post)
  })
})
