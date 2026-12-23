export type Cue = 'pad' | 'gate' | 'save' | 'tick' | 'miss' | 'win' | 'cross' | 'stage' | 'rewind' |
  'alert' | 'scan' | 'switch' | 'charge' | 'urgent' | 'tag'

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

// Create the graph only on a user gesture. A suspended or unsupported device stays silent.
export class Sound {
  private context?: AudioContext
  private output?: GainNode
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
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(()=>{})
    } catch { this.muted = true }
  }

  toggle() {
    this.muted = !this.muted
    this.unlock()
    if (this.output && this.context) {
      this.output.gain.setTargetAtTime(this.muted ? 0 : .13, this.context.currentTime, .008)
    }
    if (!this.muted) this.play('pad')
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
