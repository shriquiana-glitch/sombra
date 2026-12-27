import { describe, expect, it } from 'vitest'
import { baitDemo, siteEffect, sitePrompt } from '../src/site-main'
import { at, LIMIT, near, type Track } from '../src/game'
import { CHARGE, PLANT, SiteGame, site, sees } from '../src/site'
import { challengeConfig, medalForTicks, nextMedalTarget, nextTargetAfterMedal } from '../src/challenge-config'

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
  expect(near(game.current.actors[2],site.plant,challengeConfig.plantRadius)).toBe(true)
}

describe('Site Take',()=>{
  it('awards inclusive medal tiers and exposes the next score target',()=>{
    expect(medalForTicks(challengeConfig.medals.goldTicks)).toBe('gold')
    expect(medalForTicks(challengeConfig.medals.goldTicks+1)).toBe('silver')
    expect(medalForTicks(challengeConfig.medals.silverTicks+1)).toBe('bronze')
    expect(medalForTicks(challengeConfig.medals.bronzeTicks+1)).toBeNull()
    expect(nextMedalTarget(0)).toEqual({medal:'gold',ticks:challengeConfig.medals.goldTicks})
    expect(nextMedalTarget(challengeConfig.medals.goldTicks+1)).toEqual({
      medal:'silver',ticks:challengeConfig.medals.silverTicks
    })
    expect(nextMedalTarget(challengeConfig.medals.silverTicks+1)).toEqual({
      medal:'bronze',ticks:challengeConfig.medals.bronzeTicks
    })
    expect(nextTargetAfterMedal('bronze',1100)).toEqual({
      medal:'silver',ticks:challengeConfig.medals.silverTicks
    })
  })
  it('demonstrates the actual diversion without consuming a live run',()=>{
    const demo=baitDemo()
    expect(demo.round).toBe(2)
    expect(demo.frames[0].guard.target).toBeNull()
    expect(demo.frames.some(f=>f.guard.target===0 && !f.tagged)).toBe(true)
    expect(demo.current.diverted).toBe(true)
    expect(demo.current.tagged).toBe(1)
    expect(demo.current.guard.recovery).toBeGreaterThan(0)
    expect(bait().current.tick).toBe(0)
    expect(sitePrompt(bait()).hint).toBe('Your shadow is the bait')
  })

  it.each([2,3])('keeps a direct collision dangerous in run %i even with the lock on shadow 1',round=>{
    const game=round===2 ? bait() : entry()
    run(game,right,115)
    expect(game.current.guard.target).toBe(0)
    expect(game.phase).toBe('caught')
  })

  it('locks the live runner if it enters first and resets acquisition on retry',()=>{
    const game=new SiteGame()
    // Delay the recorded runner's approach so the live runner is first in sight.
    game.tracks=[Array.from({length:90},(_,i)=>({x:148+3*Math.max(0,i-10),y:408}))]
    game.retry()
    run(game,right,40)
    expect(game.current.guard.target).toBe(1)
    run(game,down,24)
    expect(game.current.guard.target).toBe(1)
    game.retry()
    expect(game.current.guard.target).toBeNull()
    run(game,down,60)
    expect(game.current.guard.target).toBe(0)
  })

  it('allows 30 ticks of planting hesitation while the second guard approaches',()=>{
    const game=entry()
    for(let delay=0;delay<=30;delay++) {
      game.retry()
      reachSite(game)
      run(game,wait,1,true)
      run(game,wait,delay,true)
      run(game,wait,PLANT-1-delay,true)
      expect(game.phase, `delay = ${delay}`).toBe('won')
    }
  })

  it('spawns a warned second guard when planting begins and keeps it after cancellation',()=>{
    const game=entry()
    reachSite(game)
    expect(game.current).toHaveProperty('plantGuard',null)
    const before=game.current
    run(game,wait,1,true)
    const first=(game.current as unknown as {plantGuard?:{pos:{x:number;y:number}}|null}).plantGuard
    expect(first).toBeDefined()
    expect(first).not.toBeNull()
    expect(sitePrompt(game).hint).toContain('SECOND GUARD')
    expect(siteEffect(before,game.current).cue).toBe('alert')
    run(game,wait,15)
    expect(game.current.planted).toBe(0)
    const after=(game.current as unknown as {plantGuard?:{pos:{x:number;y:number}}|null}).plantGuard
    expect(after?.pos).not.toEqual(first?.pos)
  })

  it('catches a planter who waits too long after the alarm',()=>{
    const game=entry()
    reachSite(game)
    expect(sitePrompt(game).hint).toContain('cancels')
    run(game,wait,PLANT-1,true)
    expect(game.phase).toBe('running')
    expect(game.current.planted).toBe(PLANT-1)
    game.step(wait)
    expect(game.current.planted).toBe(0)
    run(game,wait,PLANT,true)
    expect(game.phase).toBe('caught')
    expect(game.current.guard.target).toBe(2)
  })

  it('signals a direct switch without needing a recovery tick',()=>{
    const before=entry().current
    const guard={...before.guard,target:0}
    const after={...before,guard:{...guard,target:1}}
    expect(siteEffect({...before,guard},after).cue).toBe('switch')
    expect(siteEffect(after,after).cue).toBeUndefined()
  })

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
    expect(game.current.planted).toBe(0)
    expect(game.current.plantGuard).toBeNull()
    expect(game.current.actors).toHaveLength(2)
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
    expect(sees({...game.current.guard,pos:site.post,facing:0},site.plant,true,false)).toBe(false)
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
    expect(game.current.planted).toBe(0)
    expect(game.current.plantGuard).toBeNull()
    expect(game.current.actors).toHaveLength(2)
    expect(game.current.actors[1].x).toBeLessThan(site.door.x)
  })
  it('recomputes the same pursuit on retry and replays exact snapshots including tags',()=>{
    const game=entry()
    const saved:Track[] = [...game.tracks]
    expect(saved).toHaveLength(2)
    expect(game.round).toBe(3)
    reachSite(game)
    run(game,wait,PLANT,true)
    expect(game.phase).toBe('won')
    expect(medalForTicks(game.total)).toBe('gold')
    const first=game.frames
    expect(first.some(frame=>frame.guard.target===0)).toBe(true)
    const switches = first.slice(1).filter(f=>f.guard.target!==first[f.tick-1].guard.target)
    expect(switches.map(f=>f.guard.target)).toEqual([0,null,1,null,2])
    expect(switches.map(f=>siteEffect(first[f.tick-1],f).cue)).toEqual(['scan','tag','switch','tag','alert'])
    expect(switches.every(f=>f.targetSince===f.tick)).toBe(true)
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
  it('cancels immediately on release, allows a full second attempt and preserves the bait on redo',()=>{
    const game=entry()
    reachSite(game)
    run(game,wait,15,true)
    expect(game.phase).toBe('running')
    expect(game.current.planted).toBe(15)
    game.step(wait)
    expect(game.current.planted).toBe(0)
    expect(sitePrompt(game).task).toBe('Plant cancelled')
    run(game,wait,PLANT-1,true)
    expect(game.phase).toBe('running')
    expect(game.current.planted).toBe(PLANT-1)
    expect(game.current.guard.target).toBe(2)
    game.step(wait,true)
    expect(game.current.planted).toBe(PLANT)
    expect(game.phase).toBe('won')
    const baitTrack=game.tracks[0]
    game.redo()
    expect(game.round).toBe(2)
    expect(game.tracks[0]).toBe(baitTrack)
    game.restart()
    expect(game.round).toBe(1)
    expect(game.current.guard.pos).toEqual(site.post)
  })
})
