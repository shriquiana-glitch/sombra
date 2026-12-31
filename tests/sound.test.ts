import { afterEach, expect, it, vi } from 'vitest'
import { Sound } from '../src/sound'

class Parameter {
  value=0
  setTargetAtTime(value:number) { this.value=value }
  setValueAtTime(value:number) { this.value=value }
  linearRampToValueAtTime(value:number) { this.value=value }
  exponentialRampToValueAtTime(value:number) { this.value=value }
}

class FakeGain {
  gain=new Parameter()
  connect(destination:unknown) { return destination }
}

class FakeBuffer {
  readonly data:Float32Array
  constructor(length:number) { this.data=new Float32Array(length) }
  getChannelData() { return this.data }
}

class FakeSource {
  buffer:FakeBuffer|undefined
  loop=false
  start=vi.fn()
  stop=vi.fn()
  connect(destination:unknown) { return destination }
}

class FakeOscillator {
  type:OscillatorType='sine'
  frequency=new Parameter()
  start=vi.fn()
  stop=vi.fn()
  connect(destination:unknown) { return destination }
}

class FakeAudioContext {
  currentTime=0
  sampleRate=22_050
  state='running'
  destination={}
  gains:FakeGain[]=[]
  sources:FakeSource[]=[]
  createGain() {
    const node=new FakeGain()
    this.gains.push(node)
    return node
  }
  createBuffer(_channels:number,length:number) { return new FakeBuffer(length) }
  createBufferSource() {
    const node=new FakeSource()
    this.sources.push(node)
    return node
  }
  createOscillator() { return new FakeOscillator() }
  resume() { return Promise.resolve() }
}

afterEach(()=>{
  vi.unstubAllGlobals()
})

it('starts generated loops only after unlock, switches ambience smoothly, and mutes it',()=>{
  const context=new FakeAudioContext()
  const Constructor=vi.fn(function() { return context })
  vi.stubGlobal('AudioContext',Constructor)
  const sound=new Sound()

  sound.setMusic('title')
  expect(Constructor).not.toHaveBeenCalled()
  sound.unlock()
  expect(Constructor).toHaveBeenCalledOnce()
  expect(context.sources).toHaveLength(1)
  expect(context.sources[0].loop).toBe(true)
  expect(context.sources[0].buffer?.data.some(sample=>sample!==0)).toBe(true)
  expect(Math.abs(context.sources[0].buffer!.data[0]-context.sources[0].buffer!.data.at(-1)!)).toBeLessThan(.04)

  sound.setMusic('mission')
  expect(context.sources).toHaveLength(2)
  expect(context.sources[1].loop).toBe(true)
  expect(context.sources[1].buffer).not.toBe(context.sources[0].buffer)
  expect(context.sources[0].stop).toHaveBeenCalledOnce()

  sound.toggle()
  expect(sound.muted).toBe(true)
  expect(context.gains[0].gain.value).toBe(0)
  sound.toggle()
  expect(sound.muted).toBe(false)
  expect(context.gains[0].gain.value).toBeGreaterThan(0)
})