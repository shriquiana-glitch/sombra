import { describe, expect, it } from 'vitest'
import { createCoachReview, timeline } from '../src/coach'
import { LIMIT } from '../src/game'
import { PLANT, SiteGame, site } from '../src/site'

const right={x:1,y:0},left={x:-1,y:0},up={x:0,y:-1},down={x:0,y:1},wait={x:0,y:0}

function run(game:SiteGame,move:typeof right,ticks:number,space=false) {
  const round=game.round
  for(let i=0;i<ticks && game.round===round;i++) game.step(move,space)
}

function bait() {
  const game=new SiteGame()
  run(game,right,46)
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
  run(game,wait,60)
  run(game,right,47)
  expect(game.round).toBe(3)
  return game
}

function win(game:SiteGame) {
  run(game,down,24)
  run(game,right,158)
  run(game,up,24)
  run(game,right,116)
  run(game,wait,PLANT,true)
  expect(game.phase).toBe('won')
}

describe('Coach Review',()=>{
  it('points to a recorded moment when the guard actually sees the live runner',()=>{
    const game=new SiteGame()
    run(game,right,46)
    run(game,wait,200)
    expect(game.phase).toBe('caught')
    const review=createCoachReview(game,'caught')
    const seen=game.frames.find(frame=>frame.seen)
    expect(seen).toBeDefined()
    expect(review.mistake).toMatchObject({kind:'seen',run:1,tick:seen!.tick})
    expect(review.mistake?.text).toContain('guard saw you')
    expect(review.runs[0]).toBe(game.frames)
  })

  it('describes a caught run using its recorded sighting or actual terminal contact',()=>{
    const game=entry()
    run(game,right,115)
    expect(game.phase).toBe('caught')
    const review=createCoachReview(game,'caught')
    const seen=game.frames.find(frame=>frame.seen)
    const terminal=game.frames[game.frames.length-1]
    expect(review.mistake).toMatchObject(seen ?
      {kind:'seen',run:3,tick:seen.tick} :
      {kind:'contact',run:3,tick:terminal.tick})
    expect(review.mistake?.text).toBe(seen ?
      'The guard saw you before the catch.' : 'The patrol caught you at contact.')
  })

  it('reports the expired outer door only when the runner approaches its blocked opening',()=>{
    const game=entry()
    run(game,down,24)
    run(game,wait,128)
    run(game,right,158)
    run(game,up,24)
    run(game,right,70)
    expect(game.current.remaining).toBe(0)
    expect(game.current.breached).toBe(false)
    expect(game.current.lateDoor).toBe(true)
    const review=createCoachReview(game,'timeout')
    const late=game.frames.find(frame=>frame.lateDoor)
    expect(review.mistake).toMatchObject({kind:'late-door',run:3,tick:late!.tick})
    expect(review.mistake?.text).toContain('green door closed')
  })

  it('counts only a sustained real pause away from required objectives',()=>{
    const waiting=new SiteGame()
    run(waiting,down,24)
    run(waiting,wait,LIMIT)
    expect(waiting.phase).toBe('timeout')
    const review=createCoachReview(waiting,'timeout')
    const pauseStart=waiting.frames.find(frame=>frame.waiting)
    expect(review.mistake?.kind).toBe('waiting')
    expect(review.mistake?.tick).toBe(pauseStart?.tick)
    expect(review.mistake?.text).toContain('without reaching an objective')

    const successful=entry()
    win(successful)
    expect(successful.recordings.flat().some(frame=>frame.waiting)).toBe(false)
    expect(successful.frames.some(frame=>frame.waiting)).toBe(false)
    expect(createCoachReview(successful,'won').mistake).toBeNull()
  })

  it('compares a retry with the previous attempt without claiming an unmeasured improvement',()=>{
    const firstGame=new SiteGame()
    run(firstGame,up,42)
    run(firstGame,wait,LIMIT)
    const first=createCoachReview(firstGame,'timeout')
    expect(first.comparison).toContain('First attempt')

    const success=entry()
    win(success)
    const second=createCoachReview(success,'won',first.summary)
    expect(second.comparison).toContain('Improved by 3 mission stages')
    expect(second.summary.progress).toBeGreaterThan(first.summary.progress)
  })

  it('keeps spawn-inclusive world snapshots aligned with accepted recordings',()=>{
    const game=entry()
    expect(game.recordings).toHaveLength(2)
    expect(game.recordings[0][0].tick).toBe(0)
    expect(game.recordings[0][0].actors[0]).toEqual(site.spawn)
    expect(game.recordings[1]).toHaveLength(game.tracks[1].length)
    const lanes=timeline([...game.recordings,game.frames])
    expect(lanes.map(lane=>lane.length)).toEqual([3,2,1])
    expect(lanes[0][1][0].tick).toBe(game.recordings[0].length-1)
    expect(lanes[0][0][0]).toEqual({
      tick:0,
      x:(site.spawn.x-site.bounds.x)/site.bounds.w,
      y:(site.spawn.y-site.bounds.y)/site.bounds.h
    })

    game.retry()
    expect(game.recordings).toHaveLength(2)
    game.redo()
    expect(game.recordings).toHaveLength(1)
    expect(game.tracks).toHaveLength(1)
    game.restart()
    expect(game.recordings).toEqual([])
  })
})