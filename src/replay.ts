import { at, HZ, overlaps, type Track } from './game'
import { links, type Level, type Point, type Circuit } from './level'

export type Playback = {
  tick: number
  progress: number
  player: Point
  shadows: Point[]
  pulses: { link: Circuit; age: number }[]
  finishAge: number
}

// Only the presentation clock changes speed. Every shown position is a recorded sample.
export class Replay {
  readonly duration: number
  private readonly motion: number
  private readonly finalTick: number
  private readonly slowTicks: number
  private readonly crossings: { link: Circuit; tick: number }[] = []

  constructor(level: Level, private readonly tracks: Track[], private readonly path: Track) {
    this.finalTick = path.length - 1
    this.motion = Math.min(8.7, Math.max(5.8,this.finalTick/HZ))
    this.duration = this.motion + .8
    this.slowTicks = Math.min(36, Math.floor(this.finalTick*.12))
    for (const link of links(level)) {
      for (const track of [...tracks,path]) {
        const tick = track.findIndex(point=>overlaps(point,link.door))
        if (tick>=0 && tick<=this.finalTick) this.crossings.push({link,tick})
      }
    }
  }

  frame(seconds: number): Playback {
    const time = Math.max(0,seconds)
    const fast = this.motion-1.35
    const split = this.finalTick-this.slowTicks
    const tick = time>=this.motion ? this.finalTick : Math.floor(time<fast ?
      split*time/fast : split+this.slowTicks*(time-fast)/1.35)
    return {
      tick,
      progress: Math.min(1,time/this.motion),
      player: at(this.path,tick),
      shadows: this.tracks.map(track=>at(track,tick)),
      pulses: this.crossings.map(event=>({link:event.link,age:(tick-event.tick)/HZ}))
        .filter(event=>event.age>=0 && event.age<.45),
      finishAge: time-this.motion
    }
  }
}
