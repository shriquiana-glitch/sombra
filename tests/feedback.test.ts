import { expect, it } from 'vitest'
import { Game, HZ, LIMIT } from '../src/game'
import { chain } from '../src/level'
import { cues, signals, windows } from '../src/feedback'
import { Sound } from '../src/sound'

const up = {x:0,y:-1}
const still = {x:0,y:0}

it('emits single cues on entry, forecast crossing and save',()=>{
  const game = new Game(chain)
  game.restart()
  const events: string[] = []
  for(let tick=0; tick<336; tick++) {
    const before = signals(game)
    game.step(tick<80 ? up : tick<120 ? still : {x:1,y:0})
    events.push(...cues(before,game))
  }
  expect(events).toEqual(['pad','gate','cross','pad','gate'])
  const before = signals(game)
  game.lockIn()
  expect(cues(before,game)).toEqual(['save'])
  expect(windows(game.tracks[0],chain.assists![0])).toEqual([{start:70,end:131}])
})

it('pulses once per second for the last three seconds, then signals failure',()=>{
  const game = new Game()
  game.restart()
  const heard: number[] = []
  for(let i=0;i<LIMIT;i++) {
    const before = signals(game)
    game.step(up)
    const feedback = cues(before,game)
    if(feedback.includes('tick')) heard.push(i+1)
    if(i===LIMIT-1) expect(feedback).toEqual(['miss'])
  }
  expect(heard).toEqual([7*HZ,8*HZ,9*HZ])
})

it('keeps distinct visits separate and works without audio hardware',()=>{
  const point = chain.assists![1]
  expect(windows([point.pad,chain.spawn,point.pad,chain.spawn],point))
    .toEqual([{start:0,end:1},{start:2,end:3}])
  const sound = new Sound()
  sound.unlock()
  sound.toggle()
  expect(sound.muted).toBe(true)
  sound.play('win')
  sound.toggle()
  expect(sound.muted).toBe(false)
})
