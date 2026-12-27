import { HZ } from './game'
import { site, type SiteFrame, type SiteGame } from './site'

export type CoachOutcome = 'won' | 'caught' | 'timeout'
export type CoachMistakeKind = 'seen' | 'late-door' | 'waiting' | 'contact'

export type CoachSummary = {
  outcome: CoachOutcome
  progress: number
  ticks: number
}

export type CoachMistake = {
  kind: CoachMistakeKind
  run: number
  tick: number
  text: string
}

export type CoachReview = {
  summary: CoachSummary
  runs: SiteFrame[][]
  mistake: CoachMistake | null
  comparison: string
}

const first = (frames:SiteFrame[],match:(frame:SiteFrame)=>boolean) => frames.find(match)

function pause(runs:SiteFrame[][]): CoachMistake | undefined {
  for (let i=0;i<runs.length;i++) {
    let start=-1
    for (let tick=0;tick<runs[i].length;tick++) {
      if (runs[i][tick].waiting) {
        if (start<0) start=tick
      } else if (start>=0) {
        const duration=tick-start
        if (duration>=30) return {
          kind:'waiting',run:i+1,tick:runs[i][start].tick,
          text:`You paused for ${(duration/HZ).toFixed(1)}s without reaching an objective.`
        }
        start=-1
      }
    }
    if (start>=0) {
      const duration=runs[i][runs[i].length-1].tick-runs[i][start].tick
      if (duration>=30) return {
        kind:'waiting',run:i+1,tick:runs[i][start].tick,
        text:`You paused for ${(duration/HZ).toFixed(1)}s without reaching an objective.`
      }
    }
  }
}

function diagnose(runs:SiteFrame[][],outcome:CoachOutcome):CoachMistake|null {
  const live=runs[runs.length-1]
  if (outcome==='caught') {
    const seen=first(live,frame=>frame.seen)
    if (seen) return {kind:'seen',run:runs.length,tick:seen.tick,text:'The guard saw you before the catch.'}
    const last=live[live.length-1]
    return {kind:'contact',run:runs.length,tick:last.tick,text:'The patrol caught you at contact.'}
  }
  if (outcome==='won') return null

  for (let i=0;i<runs.length;i++) {
    const late=first(runs[i],frame=>frame.lateDoor)
    if (late) return {kind:'late-door',run:i+1,tick:late.tick,text:'The green door closed before you crossed.'}
  }
  for (let i=1;i<runs.length;i++) {
    const seen=first(runs[i],frame=>frame.seen)
    if (seen) return {kind:'seen',run:i+1,tick:seen.tick,text:'The guard saw you on this run.'}
  }
  return pause(runs) ?? null
}

function compare(current:CoachSummary,previous?:CoachSummary):string {
  if (!previous) return 'First attempt · retry to compare.'
  const gained=current.progress-previous.progress
  if (gained>0) return `Improved by ${gained} mission stage${gained===1?'':'s'}.`
  if (gained<0) return `Completed ${-gained} fewer mission stage${gained===1?'':'s'} than before.`
  if (current.outcome==='won' && previous.outcome==='won') {
    const faster=previous.ticks-current.ticks
    if (faster>0) return `Won ${faster} simulation ticks faster than before.`
    if (faster<0) return `Won, but used ${-faster} more simulation ticks.`
    return 'Same result and simulation time as before.'
  }
  return 'Same mission progress as the previous attempt.'
}

export function createCoachReview(game:SiteGame,outcome:CoachOutcome,previous?:CoachSummary):CoachReview {
  const runs=[...game.recordings,game.frames]
  const summary:CoachSummary={
    outcome,
    progress:outcome==='won'?3:game.tracks.length,
    ticks:runs.reduce((total,run)=>total+run.length-1,0)
  }
  return {summary,runs,mistake:diagnose(runs,outcome),comparison:compare(summary,previous)}
}

export function momentTime(tick:number) {
  return `${(tick/HZ).toFixed(1)}s`
}

export function timeline(runs:SiteFrame[][]) {
  return [0,1,2].map(runner=>{
    const segments:{tick:number;x:number;y:number}[][]=[]
    let elapsed=0
    for (const frames of runs) {
      const points:{tick:number;x:number;y:number}[]=[]
      for (const frame of frames) {
        const position=frame.actors[runner]
        if (position) points.push({
          tick:elapsed,
          x:(position.x-site.bounds.x)/site.bounds.w,
          y:(position.y-site.bounds.y)/site.bounds.h
        })
        elapsed++
      }
      if (points.length) segments.push(points)
    }
    return segments
  })
}