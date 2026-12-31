export type Cue = 'pad' | 'gate' | 'save' | 'tick' | 'miss' | 'win' | 'cross' | 'stage' | 'rewind' |
  'alert' | 'scan' | 'switch' | 'charge' | 'urgent' | 'tag'
export type MusicMode = 'title' | 'mission'

type Note = [frequency: number, duration: number, delay?: number, endFrequency?: number, wave?: OscillatorType]

const notes: Record<Cue, Note[]> = {
  alert: [[270,.19,0,820,'triangle'],[330,.19,.18,990,'triangle'],[110,.35,0,55]],
  scan: [[185,.2,0,470,'triangle'],[370,.18,.13,740]],
  switch: [[740,.16,0,494,'triangle'],[494,.16,.12,330],[740,.18,.23,990]],
  charge: [[740,.08],[370,.11,.04]],
  urgent: [[1100,.095,0,1380,'triangle'],[130,.14,0,64]],
  tag: [[185,.29,0,43,'triangle'],[96,.21,.08,41]],
  pad: [[660, .15], [990, .22, .055]],
  gate: [[165, .24, 0, 440, 'triangle']],
  save: [[523, .22], [784, .25, .09], [1046, .32, .18], [784, .26, .34]],
  tick: [[440, .085, 0, 330]],
  miss: [[330, .27, 0, 247, 'triangle'], [247, .35, .14, 165]],
  win: [[523, .7], [660, .7, .1], [784, .75, .2], [1046, .95, .32]],
  cross: [[784, .16], [1046, .28, .085]],
  stage: [[262, .32], [392, .38, .12], [523, .4, .24]],
  rewind: [[660, .2, 0, 330, 'triangle']]
}

const progressions:Record<MusicMode,number[][]> = {
  title:[[55,82.41,110],[65.41,98,130.81],[73.42,110,146.83],[49,73.42,98]],
  mission:[[55,65.41,82.41],[41.2,61.74,82.41],[49,73.42,98],[41.2,61.74,82.41]]
}
const LOOP_SECONDS=8
const LOOP_RATE=4_000
const MUSIC_GAIN=.22
const WAVE_SIZE=4096
const WAVE_MASK=WAVE_SIZE-1
const sine=Float32Array.from({length:WAVE_SIZE},(_,index)=>Math.sin(2*Math.PI*index/WAVE_SIZE))

function makeLoop(context:AudioContext,mode:MusicMode) {
  const length=LOOP_RATE*LOOP_SECONDS
  const buffer=context.createBuffer(1,length,LOOP_RATE)
  const samples=buffer.getChannelData(0)
  const chords=progressions[mode].map(chord=>chord.map(frequency=>Math.round(frequency*LOOP_SECONDS)))
  const chordAt=(chord:number,index:number) => {
    const weights=[.5,.29,.21]
    return chords[chord].reduce((sum,cycles,note)=>
      sum+sine[Math.floor(cycles*index*WAVE_SIZE/length)&WAVE_MASK]*weights[note],0)
  }
  for(let index=0;index<length;index++) {
    const time=(index/LOOP_RATE+1)%LOOP_SECONDS
    const chord=Math.floor(time/2)
    const local=time%2
    let value:number
    if(local<.35) {
      const progress=local/.35
      value=chordAt((chord+3)%4,index)*(1-progress)+chordAt(chord,index)*progress
    } else if(local>1.65) {
      const progress=(local-1.65)/.35
      value=chordAt(chord,index)*(1-progress)+chordAt((chord+1)%4,index)*progress
    } else value=chordAt(chord,index)
    samples[index]=value*.28
  }
  return buffer
}

// Create the graph only on a user gesture. A suspended or unsupported device stays silent.
export class Sound {
  private context?: AudioContext
  private output?: GainNode
  private music?: {source:AudioBufferSourceNode; gain:GainNode; mode:MusicMode}
  private buffers?: Record<MusicMode,AudioBuffer>
  private desiredMusic:MusicMode='title'
  muted = false

  unlock() {
    if (this.muted || typeof AudioContext === 'undefined') return
    try {
      if (!this.context) {
        const ctx = new AudioContext()
        this.context = ctx
        this.output = ctx.createGain()
        this.output.gain.value = .13
        this.output.connect(ctx.destination)
        this.buffers={title:makeLoop(ctx,'title'),mission:makeLoop(ctx,'mission')}
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(()=>{})
      this.setMusic(this.desiredMusic)
    } catch { this.muted = true }
  }

  setMusic(mode:MusicMode) {
    this.desiredMusic=mode
    const ctx=this.context, output=this.output, buffers=this.buffers
    if (!ctx || !output || !buffers || this.muted || ctx.state==='closed' || this.music?.mode===mode) return
    const now=ctx.currentTime
    const source=ctx.createBufferSource()
    const gain=ctx.createGain()
    source.buffer=buffers[mode]
    source.loop=true
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(MUSIC_GAIN,now+.65)
    source.connect(gain).connect(output)
    source.start(now)
    if (this.music) {
      this.music.gain.gain.setTargetAtTime(0,now,.12)
      this.music.source.stop(now+.6)
    }
    this.music={source,gain,mode}
  }

  toggle() {
    this.muted = !this.muted
    if (!this.muted) this.unlock()
    if (this.output && this.context) {
      this.output.gain.setTargetAtTime(this.muted ? 0 : .13, this.context.currentTime, .008)
    }
    if (!this.muted) {
      this.setMusic(this.desiredMusic)
      this.play('pad')
    }
  }

  play(cue: Cue) {
    const ctx = this.context
    if (!ctx || !this.output || this.muted || ctx.state === 'closed') return
    for (const [freq, duration, delay=0, end=freq, wave='sine'] of notes[cue]) {
      const start = ctx.currentTime + delay
      const tone = ctx.createOscillator()
      const volume = ctx.createGain()
      tone.type = wave
      tone.frequency.setValueAtTime(freq, start)
      tone.frequency.exponentialRampToValueAtTime(end, start+duration)
      volume.gain.setValueAtTime(0,start)
      volume.gain.linearRampToValueAtTime(.48,start+.012)
      volume.gain.exponentialRampToValueAtTime(.0001,start+duration)
      tone.connect(volume).connect(this.output)
      tone.start(start)
      tone.stop(start+duration+.01)
    }
  }
}
