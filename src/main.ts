import './style.css'
import { Game, HZ, LIMIT } from './game'
import { Movement } from './input'
import { colors, renderer } from './render'
import { record, readTimes } from './scores'
import { Sound } from './sound'
import { signals, cues } from './feedback'
import { SiteGame, PLANT, type SiteFrame } from './site'
import { siteRenderer } from './site-render'
import { baitDemo, siteEffect, sitePrompt } from './site-main'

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
const scores = el('#scores'), times = el('#times'), soundButton = el('#sound')
const play = el('#play'), watch = el('#watch'), skip = el('#skip')
const clock = el('#clock'), timer = el('strong'), bar = el('#bar')
const objective = el('#objective'), hint = el('#hint'), mission = el('#mission')
const level = el('#level'), progress = el('#progress'), lock = el('#lock')
const header = el('header'), hud = el('#hud'), footer = el('footer')
const replayPanel = el('#replay'), reel = el('#reel div')
const seconds = (ticks:number) => (ticks/HZ).toFixed(2)
const IDLE_MS=45_000
const MISSION_MS=115_000
let stage: 'title' | 'training' | 'site' = 'title'
let deadline=Infinity, expired=false
let last=performance.now(), lastInput=last, lastPaint=-Infinity, pending=0
let planting=false, savedAt=-Infinity
let shakeEnd=0, intensity=0
let best=readTimes('mission')
let replay: {start:number; tick:number; stop:number} | undefined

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

function start(title=false) {
  clearInput()
  demoStart=undefined
  op.restart()
  training.restart()
  stage=title?'title':'training'
  if (title) training.phase='title'
  deadline=Infinity
  expired=false
  replay=undefined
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
    } else {
      effect(before,op.current,now)
      if (complete()) {
        best=record('mission',best,score())
        showScores(false)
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
  else if (stage==='title' || expired || complete()) start()
  else if (failed()) reset('retry')
}

function toggleSound() {
  sound.toggle()
  const name=sound.muted?'Enable sound':'Mute sound'
  soundButton.setAttribute('aria-pressed',String(sound.muted))
  soundButton.setAttribute('aria-label',name)
  soundButton.title=name+' (M)'
  soundButton.blur()
}
play.addEventListener('click',primary)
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
  if (!scores.contains(e.target as Node)) showScores(false)
})
window.addEventListener('keydown',e=>{
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (e.key==='Enter' && [scores,soundButton,watch].some(button=>document.activeElement===button)) return
  sound.unlock()
  if (e.code==='KeyM') toggleSound()
  else if (demoStart!==undefined && ['Escape','Space','Enter'].includes(e.code)) {
    demoStart=undefined
  }
  else if (replay) {
    if (['Escape','Space','Enter'].includes(e.code)) replay=undefined
  } else if (e.key==='Enter' || (stage==='title' && e.code==='Space')) primary()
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
  header.hidden=!title
  hud.hidden=title || playing
  replayPanel.hidden=!playing
  skip.hidden=!playing
  footer.hidden=playing
  scores.hidden=playing
  play.hidden=playing || !(title || retry || won || expired)
  watch.hidden=!won || playing
  hint.hidden=title || playing
  if (playing) return
  if (!play.hidden) {
    label(el('#label'),title?'Start mission':retry?'Retry round':'Play again')
    label(el('#key'),retry?'R':'Enter')
    label(el('#symbol'),retry?'↻':'▶')
  }
  if (title) return
  const remaining=Math.ceil((deadline-now)/1000)
  const during=remaining>0 && Number.isFinite(remaining)
  label(mission,won?'Mission complete':during ?
    'Mission  '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0') : expired?'Time up':'1:55 limit')
  mission.classList.toggle('urgent',remaining<=15 && !won)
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
  const left=LIMIT-(site?op.current.tick:training.tick)
  const plant=site && op.current.planted>0 && !won
  const urgent=expired || retry || (!won && (left<=HZ*2 || (plant && PLANT-op.current.planted<=HZ)))
  const hue=urgent?'#ff766a':won?colors.goal:['#53f1ee','#ff829f','#ffd474'][round-1]
  objective.style.color=hue
  clock.style.color=urgent?'#ff766a':won?colors.goal:'#fff9ed'
  label(timer,won?seconds(score())+' s':expired?'0.00':seconds(plant?PLANT-op.current.planted:left))
  bar.hidden=won
  bar.style.setProperty('--time',String(expired?0:plant?op.current.planted/PLANT:left/LIMIT))
  lock.classList.toggle('active',!!prompt?.onSite && !won)
  lock.classList.toggle('waiting',!site || round!==3)
}

function frame(now:number) {
  if (now-lastInput>=IDLE_MS && (stage!=='title' || !times.hidden)) start(true)
  if (now>=deadline && !expired && !complete()) {
    expired=true
    demoStart=undefined
    clearInput()
    sound.play('miss')
  }
  pending+=Math.max(0,now-last)*HZ
  last=now
  if (!expired && stage!=='title' && !complete() && demoStart===undefined) {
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
  if (replay && now>=replay.start) {
    const tick=Math.floor((now-replay.start)*HZ/1000)
    if (tick>=op.current.tick || now>=replay.stop) replay=undefined
    else {
      shown=op.replay(tick)
      for(let i=replay.tick+1;i<=tick;i++) effect(op.replay(i-1),op.replay(i),now)
      replay.tick=tick
      reel.style.transform='scaleX('+tick/op.current.tick+')'
    }
  }
  const showing=playing && !!replay
  const idle=expired || (!showing && active().phase!=='running')
  if (!idle || now-lastPaint>=1000/30) {
    lastPaint=now
    ui(now,showing)
    if (stage==='site') drawSite(op,shown,now/1000,intensity*Math.max(0,(shakeEnd-now)/270),showing)
    else drawTraining(training,now/1000,savedAt)
  }
  requestAnimationFrame(frame)
}
showScores(false)
ui(last,false)
requestAnimationFrame(frame)
