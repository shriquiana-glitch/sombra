import './style.css'
import { Game, HZ, LIMIT } from './game'
import { Movement } from './input'
import { colors, renderer } from './render'
import { clearTimes, record, readTimes } from './scores'
import { Sound } from './sound'
import { signals, cues } from './feedback'
import { SiteGame, PLANT, type SiteFrame } from './site'
import { siteRenderer } from './site-render'
import { baitDemo, siteEffect, sitePrompt } from './site-main'
import { createCoachReview, timeline, type CoachOutcome, type CoachReview, type CoachSummary } from './coach'
import { challengeConfig, medalForTicks, nextMedalTarget, nextTargetAfterMedal, type Medal } from './challenge-config'

const el = (selector: string) => document.querySelector<HTMLElement>(selector)!
const canvas = document.querySelector('canvas')!
const movement = new Movement()
const sound = new Sound()
const training = new Game()
const op = new SiteGame()
const demo = baitDemo()
let demoStart: number | undefined
let demoTick=0
const drawTraining = renderer(canvas,training.level)
const drawSite = siteRenderer(canvas)
const titleDemoTicks=demo.frames.length-1
const scores = el('#scores'), times = el('#times'), soundButton = el('#sound'), soundHint = el('#sound-hint')
const play = el('#play'), watch = el('#watch'), skip = el('#skip')
const clock = el('#clock'), timer = el('strong'), bar = el('#bar')
const objective = el('#objective'), hint = el('#hint'), mission = el('#mission')
const medalTargetLabel=el('#medal-target')
const level = el('#level'), progress = el('#progress'), lock = el('#lock')
const header = el('header'), hud = el('#hud'), footer = el('footer')
const replayPanel = el('#replay'), reel = el('#reel div'), replayClose = el('#replay-close') as HTMLButtonElement
const action = el('#action'), coachPanel = el('#coach'), coachTitle = el('#coach-title'), coachTip = el('#coach-tip')
const coachClose = el('#coach-close') as HTMLButtonElement
const coachJump = el('#coach-jump') as HTMLButtonElement, coachRetry = el('#coach-retry') as HTMLButtonElement
const coachLines = [1,2,3].map(i=>el(`#coach-line-${i}`))
const coachMistakeMarker = el('#coach-mistake-marker')
const seconds = (ticks:number) => (ticks/HZ).toFixed(2)
const medalName = (medal:Medal) => medal[0].toUpperCase()+medal.slice(1)
const IDLE_MS=45_000
const MISSION_MS=115_000
let stage: 'title' | 'training' | 'site' = 'title'
let deadline=Infinity, expired=false
let last=performance.now(), lastInput=last, lastPaint=-Infinity, pending=0
let planting=false, savedAt=-Infinity
let shakeEnd=0, intensity=0
let best=readTimes('mission')
let review:CoachReview|undefined
let previousAttempt:CoachSummary|undefined
let renderedReview:CoachReview|undefined
let reviewPauseStart:number|undefined
let reviewShown=false
let replay: {start:number; tick:number; stop:number; source?:{frames:SiteFrame[];round:number}} | undefined
let titleDemoStart=performance.now()
let soundStarted=false, swallowClick=false

const active = () => stage==='site' ? op : training
const complete = () => stage==='site' && op.phase==='won'
const score = () => training.total+op.total
const failed = () => active().phase==='failed' || op.phase==='caught' || op.phase==='timeout'
function label(element:HTMLElement,value:string) {
  if (element.textContent!==value) element.textContent=value
}

function showScores(open:boolean) {
  times.hidden=!open
  scores.setAttribute('aria-expanded',String(open))
  label(el('#best'),best.length ? seconds(best[0])+' s' : 'Local times')
  if (!open) return
  el('ol').replaceChildren(...Array.from({length:5},(_,i)=>{
    const item=document.createElement('li')
    if (complete() && best[i]===score()) item.className='current'
    item.textContent=best[i] ? seconds(best[i])+' s' : '—'
    return item
  }))
}

function clearInput() {
  movement.clear()
  planting=false
  pending=0
}

function renderCoach(result:CoachReview) {
  const firstAttempt=result.comparison.startsWith('First attempt')
  const earned=result.summary.outcome==='won' ? medalForTicks(result.summary.ticks) : null
  const outcomeHeadline={caught:'Caught',timeout:'Time expired',won:'Site secured'}[result.summary.outcome]
  const headline=result.summary.outcome==='won' ?
    `${firstAttempt?'':result.comparison.replace(/\.$/,'')+' · '}${earned?medalName(earned)+' medal':'Site secured'}` :
    firstAttempt?outcomeHeadline:result.comparison
  const target=earned ? nextTargetAfterMedal(earned,result.summary.ticks) : nextTargetAfterMedal(null,0)
  const targetTip=target.personal ?
    `Next target: beat ${seconds(target.ticks)}s for a faster Gold.` :
    `Next target: ${medalName(target.medal)} under ${seconds(target.ticks)}s.`
  const advice=result.mistake ? {
    seen:'The guard saw you. Break line of sight before it locks on.',
    'late-door':'The green door closed before you crossed. Reach it before the window closes.',
    waiting:'You paused away from an objective. Keep moving toward the next goal.',
    contact:'The patrol caught you at contact. Stay clear of its path.'
  }[result.mistake.kind] : result.summary.outcome==='won' ?
    '' :
    'No single cause was clear in the saved frames. Change one route at a time.'
  const tip=result.summary.outcome==='won' ? targetTip :
    `${advice} Next: Bronze under ${seconds(challengeConfig.medals.bronzeTicks)}s.`
  label(coachTitle,headline)
  label(coachTip,tip)
  const paths=timeline(result.runs)
  const total=Math.max(1,result.runs.reduce((ticks,run)=>ticks+run.length-1,0))
  for(let i=0;i<paths.length;i++) {
    const trace=paths[i].map(segment=>segment.map((point,index)=>
      `${index?'L':'M'} ${10+point.tick/total*580} ${i*20+2+point.y*16}`
    ).join(' ')).join(' ')
    coachLines[i].setAttribute('d',trace)
  }
  if (result.mistake) {
    let tick=result.mistake.tick
    for(let i=0;i<result.mistake.run-1;i++) tick+=result.runs[i].length-1
    const x=10+tick/total*580
    coachMistakeMarker.setAttribute('x1',String(x))
    coachMistakeMarker.setAttribute('x2',String(x))
    coachMistakeMarker.setAttribute('visibility','visible')
  } else coachMistakeMarker.setAttribute('visibility','hidden')
}

function finishCoach(outcome:CoachOutcome,now=performance.now()) {
  if (review || reviewShown || stage!=='site') return
  reviewShown=true
  review=createCoachReview(op,outcome,previousAttempt)
  previousAttempt=review.summary
  renderedReview=undefined
  reviewPauseStart=now
  lastInput=now
  renderCoach(review)
}

function resumeReviewClock(now=performance.now()) {
  if (reviewPauseStart===undefined) return
  if (Number.isFinite(deadline)) deadline+=Math.max(0,now-reviewPauseStart)
  reviewPauseStart=undefined
}

function closeCoach() {
  if (!review) return
  const now=performance.now()
  clearInput()
  coachClose.blur()
  coachJump.blur()
  replayClose.blur()
  replay=undefined
  resumeReviewClock(now)
  review=undefined
  renderedReview=undefined
  coachPanel.hidden=true
  last=lastInput=now
  pending=0
}

function retryMission() {
  if (!review) return
  resumeReviewClock()
  if (expired) {
    start()
    return
  }
  clearInput()
  demoStart=undefined
  replay=undefined
  review=undefined
  reviewShown=false
  renderedReview=undefined
  op.restart()
  stage='site'
  shakeEnd=0
  last=lastInput=performance.now()
  showScores(false)
  sound.play('stage')
}

function start(title=false) {
  clearInput()
  demoStart=undefined
  if (title) titleDemoStart=performance.now()
  op.restart()
  training.restart()
  stage=title?'title':'training'
  if (title) training.phase='title'
  sound.setMusic(title?'title':'mission')
  deadline=Infinity
  expired=false
  replay=undefined
  review=undefined
  previousAttempt=undefined
  reviewShown=false
  renderedReview=undefined
  reviewPauseStart=undefined
  shakeEnd=0
  savedAt=-Infinity
  last=lastInput=performance.now()
  showScores(false)
  if (!title) sound.play('stage')
}

function reset(kind:'retry'|'redo'|'restart') {
  clearInput()
  demoStart=undefined
  shakeEnd=0
  savedAt=-Infinity
  const game=active()
  reviewShown=false
  if (kind==='restart') game.restart()
  else if (kind==='redo') {
    if (game instanceof Game) game.redoShadow()
    else game.redo()
    sound.play('rewind')
  } else game.retry()
  last=lastInput=performance.now()
}

function effect(before:SiteFrame,after:SiteFrame,now:number) {
  const {cue,shake}=siteEffect(before,after)
  if (cue) sound.play(cue)
  if (shake) {
    intensity=shake
    shakeEnd=now+270
  }
}

function step(now:number) {
  const input=movement.sample()
  if (stage==='training') {
    const before=signals(training)
    training.step(input)
    // Touching an endpoint demonstrates the recording without an extra key.
    if (training.phase==='running' && training.canLock) training.lockIn()
    for (const cue of cues(before,training)) sound.play(cue)
    if (training.round>before.round) savedAt=now/1000
    if (training.phase==='won') {
      stage='site'
      demoStart=now
      demoTick=0
      clearInput()
    }
  } else {
    const before=op.current
    const round=op.round
    op.step(input,planting)
    if (op.round!==round) sound.play(round===1?'save':'gate')
    else if (failed()) {
      if (before.guard.target!==op.current.guard.target) effect(before,op.current,now)
      intensity=12
      shakeEnd=now+270
      sound.play('miss')
      finishCoach(op.phase==='caught'?'caught':'timeout',now)
    } else {
      effect(before,op.current,now)
      if (complete()) {
        best=record('mission',best,score())
        showScores(false)
        finishCoach('won',now)
        // The automatic highlight shares the time budget. Manual replays are post-game.
        if (deadline-now>1200) replay={start:now+650,tick:0,stop:deadline}
      }
    }
  }
  if (active().phase!=='running') clearInput()
}

function primary() {
  sound.unlock()
  if (replay) replay=undefined
  else if (review) retryMission()
  else if (stage==='title' || expired || complete()) start()
  else if (failed()) reset('retry')
}

function jumpCoach() {
  if (!review) return
  const moment=review.mistake ?? {
    run:review.runs.length,
    tick:review.runs[review.runs.length-1][review.runs[review.runs.length-1].length-1].tick
  }
  const frames=review.runs[moment.run-1]
  const startTick=Math.max(0,moment.tick-HZ)
  const now=performance.now()
  replay={
    start:now-startTick*1000/HZ,
    tick:startTick,
    stop:now+(frames.length-startTick)*1000/HZ,
    source:{frames,round:moment.run}
  }
  coachJump.blur()
  coachPanel.hidden=true
  lastInput=now
}

function toggleSound() {
  sound.toggle()
  const name=sound.muted?'Enable sound':'Mute sound'
  soundButton.setAttribute('aria-pressed',String(sound.muted))
  soundButton.setAttribute('aria-label',name)
  soundButton.title=name+' (M)'
  soundButton.blur()
}

function toggleFullscreen() {
  if (!document.fullscreenEnabled) return
  try {
    const change=document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
    void change.catch(()=>{})
  } catch { /* Fullscreen can be unavailable in an embedded booth. */ }
}

function resetLeaderboard() {
  best=clearTimes('mission')
  showScores(!times.hidden)
  lastInput=performance.now()
}

function titleDemoFrame(now:number):SiteFrame {
  const cycle=titleDemoTicks+2*HZ
  const tick=Math.floor((now-titleDemoStart)*HZ/1000)%cycle
  return demo.replay(Math.min(tick,titleDemoTicks))
}

function activateSound() {
  if (soundStarted) return
  sound.unlock()
  sound.setMusic(stage==='title'?'title':'mission')
  soundStarted=true
  soundHint.hidden=true
}

play.addEventListener('click',primary)
coachRetry.addEventListener('click',retryMission)
coachJump.addEventListener('click',jumpCoach)
coachClose.addEventListener('click',closeCoach)
replayClose.addEventListener('click',closeCoach)
soundButton.addEventListener('click',toggleSound)
scores.addEventListener('click',()=>{
  showScores(times.hidden)
  scores.blur()
})
watch.addEventListener('click',()=>{
  if (complete()) replay={start:performance.now(),tick:0,stop:Infinity}
})
skip.addEventListener('click',()=>{replay=undefined})
window.addEventListener('pointerdown',e=>{
  lastInput=performance.now()
  if (!soundStarted) {
    activateSound()
    swallowClick=true
    return
  }
  if (!scores.contains(e.target as Node)) showScores(false)
},true)
window.addEventListener('click',e=>{
  if (!swallowClick) return
  swallowClick=false
  e.preventDefault()
  e.stopImmediatePropagation()
},true)
window.addEventListener('keydown',e=>{
  if (e.repeat) return
  if (e.ctrlKey && e.shiftKey && e.code==='Backspace' && !e.altKey && !e.metaKey) {
    e.preventDefault()
    resetLeaderboard()
    return
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (!soundStarted) {
    activateSound()
    if (e.code==='KeyM') toggleSound()
    e.preventDefault()
    lastInput=performance.now()
    return
  }
  if ((e.key==='Enter' || e.code==='Space') && [scores,soundButton,watch,coachJump,coachRetry,coachClose].some(button=>document.activeElement===button)) return
  sound.unlock()
  if (e.code==='KeyM') toggleSound()
  else if (e.code==='KeyF') toggleFullscreen()
  else if (demoStart!==undefined && ['Escape','Space','Enter'].includes(e.code)) {
    demoStart=undefined
  }
  else if (replay) {
    if (['Escape','Space','Enter'].includes(e.code)) replay=undefined
  } else if (e.key==='Enter' || (stage==='title' && e.code==='Space')) primary()
  else if (review && e.code==='Escape') closeCoach()
  else if (review && e.code==='KeyR') retryMission()
  else if (review) {
    e.preventDefault()
    return
  }
  else if (e.code==='Escape') showScores(false)
  else if (expired || complete()) {
    if (e.code==='KeyR') start()
  } else if (e.code==='KeyR' && stage!=='title') reset(e.shiftKey?'restart':'retry')
  else if (e.code==='KeyZ' && active().tracks.length) reset('redo')
  else if (e.code==='Space' && stage==='site') planting=true
  else if (movement.press(e.code)) {
    demoStart=undefined
    if (stage==='title') {
      start()
      movement.press(e.code)
    }
    if (!Number.isFinite(deadline)) deadline=performance.now()+MISSION_MS
    if (!times.hidden) showScores(false)
  } else return
  e.preventDefault()
  lastInput=performance.now()
})
window.addEventListener('keyup',e=>{
  if (e.code==='Space') planting=false
  movement.release(e.code)
})
window.addEventListener('blur',clearInput)

function ui(now:number,playing:boolean) {
  const title=stage==='title', site=stage==='site', won=complete()
  const retry=failed() && !expired
  const game=active()
  const reviewPending=!!replay && now<replay.start
  const reviewing=!!review && !playing && !reviewPending
  const remaining=Math.ceil((deadline-(reviewPauseStart ?? now))/1000)
  medalTargetLabel.hidden=!site
  if (site) {
    const earned=won?medalForTicks(op.total):null
    if (won) {
      const target=nextTargetAfterMedal(earned,op.total)
      label(medalTargetLabel,earned ? `${medalName(earned).toUpperCase()} MEDAL · NEXT: ${target.personal?
        'BEAT '+seconds(target.ticks)+'s':' '+medalName(target.medal).toUpperCase()+' ≤'+seconds(target.ticks)+'s'}` :
        `NO MEDAL · NEXT: BRONZE ≤${seconds(challengeConfig.medals.bronzeTicks)}s`)
    } else {
      const target=nextMedalTarget(op.total)
      label(medalTargetLabel,`${op.total>challengeConfig.medals.bronzeTicks?'NEXT RUN':'TARGET'} · `+
        `${medalName(target.medal).toUpperCase()} ≤${seconds(target.ticks)}s`)
    }
  }
  header.hidden=!title
  hud.hidden=title || playing || reviewing
  replayPanel.hidden=!playing
  replayClose.hidden=!playing || !replay?.source
  skip.hidden=!playing
  footer.hidden=playing || reviewing
  scores.hidden=playing || reviewing
  action.hidden=reviewing
  coachPanel.hidden=!reviewing
  play.hidden=playing || reviewing || !(title || retry || won || expired)
  watch.hidden=!won || playing || reviewing
  hint.hidden=title || playing || reviewing
  coachRetry.disabled=false
  label(coachRetry,'Retry')
  if (reviewing && review) {
    if (renderedReview!==review) {
      renderCoach(review)
      renderedReview=review
    }
  }
  if (!title) {
    const during=remaining>0 && Number.isFinite(remaining)
    label(mission,won?'Mission complete':during ?
      'Mission  '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0') : expired?'Time up':'1:55 limit')
    mission.classList.toggle('urgent',remaining<=15 && !won)
  }
  if (playing || reviewing) return
  if (!play.hidden) {
    label(el('#label'),title?'Start mission':retry?'Retry round':'Play again')
    label(el('#key'),retry?'R':'Enter')
    label(el('#symbol'),retry?'↻':'▶')
  }
  if (title) return
  if (demoStart!==undefined && !expired) {
    label(level,'02   /   Site Take')
    label(progress,'Bait demo')
    progress.classList.remove('danger')
    label(objective,'Your shadow is the bait')
    label(hint,'Watch the line. The guard can switch targets.')
    label(timer,'DEMO')
    bar.hidden=false
    bar.style.setProperty('--time',String((now-demoStart)*HZ/(1000*demo.current.tick)))
    objective.style.color=colors.A
    clock.style.color=colors.A
    return
  }
  const prompt=site ? sitePrompt(op) : undefined
  const round=game.round
  const rank=best.indexOf(score())+1
  label(level,site?'02   /   Site Take':'01   /   Dusk Relay · Tutorial')
  label(progress,won?'Local rank #'+rank:'Run '+round+' / 3'+(prompt?'  ·  '+prompt.state:''))
  progress.classList.toggle('danger',!!prompt?.hunting && !won)
  const trainingTasks=['Touch the cyan circle','Cross the gate to the pink square','Reach the gold beacon']
  const trainingHints=['Move with WASD or arrows. Your route saves automatically',
    'Your first shadow opens the gate','Let both shadows hold the switches']
  label(objective,expired?'Mission time expired':won?'Site secured!':prompt?.task ??
    (retry?'Time up! Try this run again':trainingTasks[round-1]))
  label(hint,expired?'Start a new mission':won?'Total time for all six runs':prompt?.hint ?? trainingHints[round-1])
  const runLimit=site?challengeConfig.runTicks:LIMIT
  const left=runLimit-(site?op.current.tick:training.tick)
  const plant=site && op.current.planted>0 && !won
  const urgent=expired || retry || (!won && (left<=challengeConfig.runWarningTicks ||
    (plant && PLANT-op.current.planted<=challengeConfig.plantWarningTicks)))
  const hue=urgent?'#ff766a':won?colors.goal:['#53f1ee','#ff829f','#ffd474'][round-1]
  objective.style.color=hue
  clock.style.color=urgent?'#ff766a':won?colors.goal:'#fff9ed'
  label(timer,won?seconds(score())+' s':expired?'0.00':seconds(plant?PLANT-op.current.planted:left))
  bar.hidden=won
  bar.style.setProperty('--time',String(expired?0:plant?op.current.planted/PLANT:left/runLimit))
  lock.classList.toggle('active',!!prompt?.onSite && !won)
  lock.classList.toggle('waiting',!site || round!==3)
}

function frame(now:number) {
  if (now-lastInput>=IDLE_MS && (stage!=='title' || !times.hidden)) start(true)
  if (reviewPauseStart===undefined && now>=deadline && !expired && !complete()) {
    expired=true
    demoStart=undefined
    clearInput()
    sound.play('miss')
    if (stage==='site' && (op.current.tick>0 || op.recordings.length>0)) finishCoach('timeout',now)
  }
  pending+=Math.max(0,now-last)*HZ
  last=now
  if (!expired && !review && stage!=='title' && !complete() && demoStart===undefined) {
    while (pending>=1000) {
      pending-=1000
      step(now)
      if (active().phase!=='running') break
    }
  } else pending=0

  if (demoStart!==undefined) {
    const tick=Math.floor((now-demoStart)*HZ/1000)
    if (tick<demo.current.tick) {
      ui(now,false)
      for(let i=demoTick+1;i<=tick;i++) effect(demo.replay(i-1),demo.replay(i),now)
      demoTick=tick
      drawSite(demo,demo.replay(tick),now/1000,0,true)
      requestAnimationFrame(frame)
      return
    }
    demoStart=undefined
  }
  let shown=op.current
  const playing=!!replay && now>=replay.start && now<replay.stop
  let replayFrames:SiteFrame[]|undefined
  let replayRound=op.round
  if (replay && now>=replay.start) {
    const source=replay.source
    const frames=source?.frames ?? op.frames
    const lastTick=frames.length-1
    const tick=Math.floor((now-replay.start)*HZ/1000)
    if (tick>=lastTick || now>=replay.stop) replay=undefined
    else {
      replayFrames=frames
      replayRound=source?.round ?? op.round
      shown=frames[tick]
      for(let i=replay.tick+1;i<=tick;i++) effect(frames[i-1],frames[i],now)
      replay.tick=tick
      reel.style.transform='scaleX('+tick/lastTick+')'
    }
  }
  const showing=playing && !!replay
  const idle=expired || (!showing && active().phase!=='running')
  if (!idle || now-lastPaint>=1000/30) {
    lastPaint=now
    ui(now,showing)
    if (stage==='site') drawSite(op,shown,now/1000,intensity*Math.max(0,(shakeEnd-now)/270),showing,
      showing&&replayFrames?replayFrames:op.frames,showing?replayRound:op.round)
    else if (stage==='title') drawSite(demo,titleDemoFrame(now),now/1000,0,true,demo.frames,demo.round)
    else drawTraining(training,now/1000,savedAt)
  }
  requestAnimationFrame(frame)
}
showScores(false)
ui(last,false)
requestAnimationFrame(frame)
