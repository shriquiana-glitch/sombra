import { expect, it, vi, afterEach } from 'vitest'
import { at, Game, LIMIT, wins } from '../src/game'
import { chain, relay } from '../src/level'
import { Replay } from '../src/replay'
import { readTimes, record } from '../src/scores'

function solve() {
  const game = new Game(chain)
  game.restart()
  function move(x: number, y: number, ticks: number) {
    for (let i=0;i<ticks;i++) game.step({x,y})
  }
  move(0,-1,80)
  move(0,0,40)
  move(1,0,216)
  game.lockIn()
  move(1,0,137)
  move(0,-1,39)
  move(0,0,40)
  move(1,0,105)
  game.lockIn()
  move(1,0,407)
  move(0,-1,80)
  expect(game.phase).toBe('won')
  return game
}

it('plays all three winning tracks, including holds, without changing the score or simulation',()=>{
  const game = solve()
  const saved = JSON.stringify(game)
  const replay = new Replay(chain,game.tracks,game.path)
  const crossed = new Set<string>()
  let previous = -1
  for(let ms=0;ms<replay.duration*1000;ms+=17) {
    const frame = replay.frame(ms/1000)
    expect(frame.tick).toBeGreaterThanOrEqual(previous)
    previous = frame.tick
    expect(frame.player).toBe(game.path[frame.tick])
    expect(frame.shadows).toEqual(game.tracks.map(track=>at(track,frame.tick)))
    frame.pulses.forEach(event=>crossed.add(event.link.id))
  }
  expect([...crossed].sort()).toEqual(['A','B','P','Q'])
  const end = replay.frame(replay.duration)
  expect(end.tick).toBe(game.tick)
  expect(wins(chain,end.player,end.shadows)).toBe(true)
  expect(JSON.stringify(game)).toBe(saved)
})

it('keeps short and long highlights between six and ten seconds and slows the finish',()=>{
  for (const ticks of [280,LIMIT]) {
    const track = Array.from({length:ticks+1},(_,x)=>({x,y:0}))
    const replay = new Replay(chain,[track,track],track)
    expect(replay.duration).toBeGreaterThanOrEqual(6)
    expect(replay.duration).toBeLessThanOrEqual(10)
    expect(replay.frame(0).tick).toBe(0)
    expect(replay.frame(1).tick).toBeGreaterThan(ticks-replay.frame(replay.duration-1.8).tick)
    expect(replay.frame(30).tick).toBe(ticks)
  }
})

afterEach(()=>vi.unstubAllGlobals())

it('ranks distinct two-level totals even outside the top five, independently of level boards',()=>{
  const store = new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(k:string)=>store.get(k),setItem:(k:string,v:string)=>store.set(k,v)})
  record(relay,[],561)
  record(chain,[],1100)
  let all: number[] = []
  for (const score of [2200,2000,1800,2100,1650,1750,2000]) all=record('both',all,score)
  expect(readTimes('both')).toEqual([1650,1750,1800,2000,2100,2200])
  expect(readTimes(chain)).toEqual([1100])
  expect(readTimes(relay)).toEqual([561])
})
