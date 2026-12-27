import { afterEach, expect, it, vi } from 'vitest'
import { clearTimes, readTimes, record } from '../src/scores'

afterEach(()=>vi.unstubAllGlobals())

it('keeps an empty local leaderboard usable when storage is corrupt or blocked',()=>{
  const values=new Map<string,string>([['sombra.mission.v1','not json']])
  vi.stubGlobal('localStorage',{
    getItem:(key:string)=>values.get(key)??null,
    setItem:(key:string,value:string)=>values.set(key,value),
    removeItem:(key:string)=>values.delete(key)
  })
  expect(readTimes('mission')).toEqual([])
  expect(record('mission',[],120)).toEqual([120])
  expect(clearTimes('mission')).toEqual([])
  expect(values.has('sombra.mission.v1')).toBe(false)

  vi.stubGlobal('localStorage',{
    getItem:()=>{throw new Error('blocked')},
    setItem:()=>{throw new Error('blocked')},
    removeItem:()=>{throw new Error('blocked')}
  })
  expect(readTimes('mission')).toEqual([])
  expect(record('mission',[180],120)).toEqual([120,180])
  expect(clearTimes('mission')).toEqual([])
})