import { at, GOAL_RADIUS, HZ, LIMIT, moveRunner, near, type Track } from '../game'
import type { Point } from '../level'
import { arena } from './level'

export const HOLD = 2*HZ
type Phase = 'placing' | 'ready' | 'running' | 'swap' | 'result'
type Result = { outcome:'plant' | 'trap' | 'timeout', ticks:number }

export class Duel {
  phase: Phase = 'placing'
  results: Result[] = []
  traps: Point[] = []
  tracks: Track[] = []
  path: Point[] = [arena.spawn]
  planted = 0

  get attacker() { return this.results.length===0 || this.phase==='swap' ? 1 : 2 }
  get defender() { return 3-this.attacker }
  get round() { return this.tracks.length+1 }
  get tick() { return this.path.length-1 }
  get total() { return this.tracks.reduce((sum,t)=>sum+t.length-1,this.tick) }
  get player() { return this.path[this.tick] }
  get onSite() { return this.round===3 && near(this.player,arena.site,GOAL_RADIUS) }
  get winner() {
    if (this.phase!=='result') return undefined
    const [a,b]=this.results.map(r=>r.outcome==='plant' ? r.ticks : Infinity)
    return a===b ? 0 : a<b ? 1 : 2
  }

  place(index:number) {
    const spot=arena.spots[this.round-1][index]
    if (this.phase!=='placing' || !spot) return
    this.traps.push(spot)
    this.phase='ready'
  }

  swap() {
    if (this.phase!=='swap') return
    this.resetAttempt()
    this.phase='placing'
  }

  retry() {
    if (this.phase==='swap' || this.phase==='result') this.results.pop()
    this.resetAttempt()
    this.phase='placing'
  }

  restart() {
    this.results=[]
    this.resetAttempt()
    this.phase='placing'
  }

  private resetAttempt() {
    this.traps=[]
    this.tracks=[]
    this.path=[arena.spawn]
    this.planted=0
  }

  // Each recording ends at its own pad. Once open, a gate stays safe to cross.
  open(index:number, tick=this.tick) {
    const track=this.tracks[index]
    return !!track && near(at(track,tick),arena.pads[index])
  }

  private finish(outcome:Result['outcome']) {
    this.results.push({outcome,ticks:this.total})
    this.phase=this.results.length===1 ? 'swap' : 'result'
  }

  step(direction:Point, hold=false) {
    if (this.phase==='ready' && (direction.x || direction.y)) this.phase='running'
    if (this.phase!=='running') return
    const solids=[...arena.walls]
    arena.doors.forEach((door,i)=>{
      if (!this.open(i,this.tick+1)) solids.push(door)
    })
    this.path.push(moveRunner(arena.bounds,solids,this.player,direction))
    if (this.traps.some(p=>near(p,this.player,arena.trapRadius))) return this.finish('trap')

    this.planted=this.onSite && hold ? this.planted+1 : 0
    if (this.planted===HOLD) return this.finish('plant')
    if (this.round<3 && near(this.player,arena.pads[this.round-1])) {
      this.tracks.push(this.path)
      this.path=[arena.spawn]
      this.phase='placing'
    } else if (this.tick===LIMIT) this.finish('timeout')
  }
}
