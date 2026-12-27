import { at, HZ, moveRunner, near, overlaps, RADIUS, type Track } from './game'
import type { Point } from './level'
import { challengeConfig } from './challenge-config'

export const site = {
  bounds: { x:80, y:222, w:992, h:352 },
  spawn: { x:148, y:408 },
  bait: { x:148, y:282 },
  pulse: { x:460, y:510 },
  pad: { x:601, y:510 },
  plant: { x:970, y:408 },
  walls: [
    {x:706,y:222,w:40,h:132},{x:706,y:462,w:40,h:112},
    {x:829,y:222,w:36,h:132},{x:829,y:462,w:36,h:112}
  ],
  door: {x:706,y:354,w:40,h:108},
  inner: {x:829,y:354,w:36,h:108},
  post: {x:625,y:408},
  secondGuardSpawn: {x:1054,y:558},
  patrol: {top:350,bottom:462}
}

export const SIGHT = challengeConfig.sight
export const HALF_ANGLE = challengeConfig.halfAngle
export const PLANT = challengeConfig.plantTicks
export const CHARGE = challengeConfig.chargeTicks
export const WINDOW = challengeConfig.gateWindowTicks
export const recoveryTicks = (tagged: number) => tagged & 2 ?
  challengeConfig.secondTagRecoveryTicks : challengeConfig.firstTagRecoveryTicks
const CATCH = challengeConfig.catchRadius
const layouts = [
  [...site.walls, site.door, site.inner], [...site.walls, site.inner],
  [...site.walls, site.door], site.walls
]
const solids = (outer: boolean, inner: boolean) => layouts[Number(outer)+2*Number(inner)]
const distance = (p: Point, q: Point) => Math.hypot(p.x-q.x,p.y-q.y)
type Guard = {
  pos: Point
  facing: number
  patrol: number
  target: number | null
  recovery: number
}
export type SiteFrame = {
  tick: number
  actors: Point[]
  guard: Guard
  plantGuard: Guard|null
  plantGuardSince: number
  seen: boolean
  waiting: boolean
  lateDoor: boolean
  tagged: number
  diverted: boolean
  charge: number
  remaining: number
  breached: boolean
  open: boolean
  planted: number
  cancelled: number
  targetSince: number
}

function initial(round: number): SiteFrame {
  return {
    tick:0, actors:Array.from({length:round},()=>site.spawn), plantGuard:null, plantGuardSince:-1,
    guard:{ pos:site.post, facing:Math.PI, patrol:1, target:null, recovery:0 },
    seen:false, waiting:false, lateDoor:false,
    tagged:0, diverted:false, charge:0, remaining:0, breached:false, open:false, planted:0, cancelled:0, targetSince:0
  }
}

// Slab clipping against every solid. The painted cone and detection share this ray.
export function sightRange(from: Point, angle: number, outer: boolean, inner=outer) {
  let limit:number = SIGHT
  const dir = {x:Math.cos(angle),y:Math.sin(angle)}
  for (const wall of solids(outer,inner)) {
    let enter = 0, exit = limit
    for (const axis of ['x','y'] as const) {
      const extent = axis==='x' ? wall.w : wall.h
      if (Math.abs(dir[axis])<1e-9) {
        if (from[axis]<wall[axis] || from[axis]>wall[axis]+extent) exit=-1
      } else {
        const a = (wall[axis]-from[axis])/dir[axis]
        const b = (wall[axis]+extent-from[axis])/dir[axis]
        enter = Math.max(enter,Math.min(a,b))
        exit = Math.min(exit,Math.max(a,b))
      }
    }
    if (enter<=exit) limit=enter
  }
  return limit
}

export function sees(guard: Guard, p: Point, outer: boolean, inner=outer) {
  if (guard.recovery) return false
  const angle = Math.atan2(p.y-guard.pos.y,p.x-guard.pos.x)
  return Math.cos(angle-guard.facing)>=Math.cos(HALF_ANGLE) &&
    distance(p,guard.pos)<=sightRange(guard.pos,angle,outer,inner)
}

function pursue(g: Guard, actors: Point[], tagged: number, outer: boolean, open: boolean, alarm: boolean): Guard {
  if (g.recovery) return {...g,recovery:g.recovery-1,target:null}
  const visible = (i: number) => !(tagged & (1<<i)) && sees(g,actors[i],outer,open)
  // Maintain visual lock. Equal-distance newcomers lose to the earlier recording.
  let target = g.target
  if (target===null || !visible(target)) {
    target = null
    let best = Infinity
    for (let i=0;i<actors.length;i++) {
      const d = distance(actors[i],g.pos)
      if (d<best && visible(i)) { best=d; target=i }
    }
  }
  // The plant broadcasts its location even outside the cone.
  if (target===null && alarm) target=actors.length-1
  let patrol = g.patrol
  const returning = Math.abs(g.pos.x-site.post.x)>challengeConfig.returnTolerance
  let aim: Point
  if (target!==null) aim = actors[target]
  else if (returning) aim = site.post
  else {
    if (g.pos.y>=site.patrol.bottom) patrol=-1
    if (g.pos.y<=site.patrol.top) patrol=1
    aim = {x:site.post.x,y:g.pos.y+patrol*challengeConfig.patrolStep}
  }
  // Line up with the entry instead of trying to walk through the jamb.
  const doorCenterY=site.door.y+site.door.h/2
  if (open && g.pos.x<site.door.x && aim.x>site.door.x &&
    Math.abs(g.pos.y-doorCenterY)>challengeConfig.doorAlignmentTolerance) {
    aim={x:site.door.x-challengeConfig.doorApproachOffset,y:doorCenterY}
  }
  const delta = {x:aim.x-g.pos.x,y:aim.y-g.pos.y}
  const speed = target!==null ? challengeConfig.chaseSpeed : returning ?
    challengeConfig.returnSpeed : challengeConfig.patrolSpeed
  const pos = moveRunner(site.bounds,solids(outer,open),g.pos,delta,Math.min(speed,distance(g.pos,aim)))
  const facing = target===null && !returning ? Math.PI : Math.atan2(delta.y,delta.x)
  return {pos,facing,patrol,target,recovery:0}
}

function pursuePlantGuard(g:Guard,player:Point,outer:boolean,open:boolean):Guard {
  const delta={x:player.x-g.pos.x,y:player.y-g.pos.y}
  const pos=moveRunner(site.bounds,solids(outer,open),g.pos,delta,
    Math.min(challengeConfig.plantGuardSpeed,distance(g.pos,player)))
  return {...g,pos,facing:Math.atan2(delta.y,delta.x),target:2,recovery:0}
}

export type SitePhase = 'ready' | 'running' | 'caught' | 'timeout' | 'won'

export class SiteGame {
  phase: SitePhase = 'ready'
  tracks: Track[] = []
  recordings: SiteFrame[][] = []
  frames: SiteFrame[] = [initial(1)]
  get round() { return this.tracks.length+1 }
  get current() { return this.frames[this.frames.length-1] }
  get total() { return this.tracks.reduce((n,t)=>n+t.length-1,this.current.tick) }

  retry() {
    this.frames = [initial(this.round)]
    this.phase = 'ready'
  }

  redo() {
    if (this.tracks.length) this.tracks.pop()
    if (this.recordings.length) this.recordings.pop()
    this.retry()
  }

  restart() {
    this.tracks=[]
    this.recordings=[]
    this.retry()
  }

  step(direction: Point, space=false) {
    if (this.phase==='ready' && (direction.x || direction.y)) this.phase='running'
    if (this.phase!=='running') return
    const f = this.current
    const tick = f.tick+1
    const live = this.tracks.length
    const outer = f.remaining>0 || f.breached
    const player = moveRunner(site.bounds,solids(outer,f.open),f.actors[live],direction,challengeConfig.runnerSpeed)
    const actors = [...this.tracks.map(track=>at(track,tick)),player]
    const seen = sees(f.guard,player,outer,f.open)
    let tagged = f.tagged
    let guard = pursue(f.guard,actors,tagged,outer,f.open,f.planted>0)
    const mainCaught = !f.guard.recovery && near(player,guard.pos,CATCH)
    if (!f.guard.recovery) {
      for (let i=0;i<live;i++) {
        if (!(tagged & (1<<i)) && near(actors[i],guard.pos,CATCH)) {
          tagged |= 1<<i
          guard = {...guard,target:null,recovery:recoveryTicks(tagged)}
        }
      }
    }
    const diverted = f.diverted || (guard.target===0 && guard.pos.x<=challengeConfig.diversionBoundaryX &&
      near(actors[0],site.bait,challengeConfig.baitRadius) && !(tagged&1))
    const operator = diverted && live>=1 && !(tagged&2)
    const charging = operator && near(actors[1],site.pulse,challengeConfig.pulseRadius)
    const charge = charging ? Math.min(CHARGE,f.charge+1) : 0
    const remaining = charge===CHARGE ? WINDOW : Math.max(0,f.remaining-1)
    // Once the planter enters, latch the shutter so nobody is crushed or trapped.
    const breached = f.breached || (live===2 && outer && overlaps(player,site.door))
    const open = f.open || (operator && (remaining>0 || breached) && near(actors[1],site.pad,challengeConfig.keyRadius))
    const planted = live===2 && open && space && near(player,site.plant,challengeConfig.plantRadius) ? f.planted+1 : 0
    const cancelled = planted ? 0 : f.planted ? HZ : Math.max(0,f.cancelled-1)
    let plantGuard=f.plantGuard
    let plantGuardSince=f.plantGuardSince
    if (plantGuard) plantGuard=pursuePlantGuard(plantGuard,player,outer,open)
    else if (planted) {
      plantGuard={pos:site.secondGuardSpawn,facing:-Math.PI/2,patrol:1,target:live,recovery:0}
      plantGuardSince=tick
    }
    const caught=mainCaught || !!plantGuard && near(player,plantGuard.pos,CATCH)
    const targetSince = guard.target===f.guard.target ? f.targetSince : tick
    const atBait = live===0 && near(player,site.bait,challengeConfig.baitRadius)
    const atPlant = live===2 && near(player,site.plant,challengeConfig.plantRadius)
    const waiting = !direction.x && !direction.y && !space && !charging && !atBait && !atPlant && !f.guard.recovery
    const lateDoor = live===2 && open && !remaining && !breached && direction.x>0 &&
      player.x<=site.door.x-RADIUS && player.x>=site.door.x-challengeConfig.lateDoorCorridor &&
      player.y+RADIUS>site.door.y && player.y-RADIUS<site.door.y+site.door.h
    this.frames.push({tick,actors,guard,plantGuard,plantGuardSince,seen,waiting,lateDoor,
      tagged,diverted,charge,remaining,breached,open,planted,cancelled,targetSince})
    if (caught) this.phase='caught'
    else if (planted===PLANT) this.phase='won'
    else if ((live===0 && diverted) || (live===1 && open)) {
      this.recordings.push(this.frames.slice())
      this.tracks.push(this.frames.map(frame=>frame.actors[live]))
      this.retry()
    } else if (tick===challengeConfig.runTicks) this.phase='timeout'
  }

  // Playback never runs AI, modifies a track or samples live input.
  replay(tick: number) {
    return this.frames[Math.max(0,Math.min(this.current.tick,Math.floor(tick)))]
  }
}
