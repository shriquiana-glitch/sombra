import './style.css'
import './site.css'
import { HZ, LIMIT, near } from './game'
import { Movement } from './input'
import { Sound, type Cue } from './sound'
import { PLANT, SiteGame, site, type SiteFrame } from './site'
import { siteRenderer } from './site-render'

const el = (name: string) => document.querySelector<HTMLElement>(name)!
const game = new SiteGame()
const movement = new Movement()
const audio = new Sound()
const canvas = document.querySelector('canvas')!
const paint = siteRenderer(canvas)
document.title='Site Take · Sombra'
canvas.setAttribute('aria-label','Site Take. Draw the patrol away, open the gate, then plant at the site.')
el('main').className='operation'
el('main').innerHTML = `
  <a class="back" href="./">‹ SOMBRA</a>
  <h1>SITE TAKE</h1>
  <button id="mute">Sound on · M</button>
  <div id="status"></div>
  <div id="hud">
    <div id="clock"><strong></strong><div id="bar"></div></div>
    <div id="objective" aria-live="polite"></div>
  </div>
  <div id="action">
    <button id="play"></button>
    <p id="hint"></p>
  </div>
  <footer>
    <span><kbd>WASD</kbd> / <kbd>← ↑ ↓ →</kbd> Move</span>
    <span id="lock"><kbd>Space</kbd> Hold to plant</span>
    <span><kbd>R</kbd> Retry</span>
    <span><kbd>Z</kbd> Redo shadow</span>
    <span><kbd>Shift</kbd> + <kbd>R</kbd> Restart</span>
  </footer>
`
const objective=el('#objective'), hint=el('#hint'), play=el('#play'), status=el('#status')
const timer=el('strong'), clock=el('#clock'), bar=el('#bar')
const tasks=['Lure the patrol','Open the entry','Plant the beacon']
const accents=['#53f1ee','#ff829f','#ffd474']
let planting=false
let last=performance.now(), lastInput=last, pending=0
let shakeEnd=0, intensity=0
let replayStart:number|undefined
let message='', messageEnd=0
let previousReplayTick=0

function resetInput() {
  movement.clear()
  planting=false
  pending=0
}

function reset(action:()=>void) {
  action()
  resetInput()
  replayStart=undefined
  messageEnd=shakeEnd=0
  last=lastInput=performance.now()
}

function shake(now:number,amount:number) {
  intensity=amount
  shakeEnd=now+270
}

function feedback(before:SiteFrame,after:SiteFrame,now:number) {
  let cue:Cue|undefined
  const target=after.guard.target
  if (after.planted===PLANT) {
    cue='win'
    shake(now,6)
  } else if (target!==null && target!==before.guard.target) {
    const live=target===after.actors.length-1
    cue=live?'alert':'scan'
    shake(now,live?8:3)
  } else if (!before.open && after.open) cue='gate'
  else if (after.tagged!==before.tagged) {
    cue='tag'
    shake(now,4)
  } else if (after.planted && (after.planted===1 || after.planted%15===0)) {
    cue=after.planted>=PLANT-HZ?'urgent':'charge'
    if (cue==='urgent') shake(now,2)
  } else if (!after.planted && before.planted) cue='rewind'
  else if (after.tick>=LIMIT-3*HZ && after.tick%HZ===0) cue='tick'
  if (cue) audio.play(cue)
}

function step(now:number) {
  const before=game.current
  const round=game.round
  game.step(movement.sample(),planting)
  if (round!==game.round) {
    message=round===1?'Bait saved  ·  Shadow 1 ready':'Entry saved  ·  Shadow 2 ready'
    messageEnd=now+1000
    resetInput()
    audio.play(round===1?'save':'gate')
    return
  }
  if (before===game.current) return
  if (game.phase==='caught' || game.phase==='timeout') {
    audio.play('miss')
    shake(now,12)
    resetInput()
    return
  }
  feedback(before,game.current,now)
  if (game.phase==='won') {
    resetInput()
    replayStart=now+950
    previousReplayTick=0
  }
}

function skipOrPlay() {
  if (replayStart!==undefined) replayStart=undefined
  else if (game.phase==='won') reset(()=>game.restart())
  else if (game.phase==='caught' || game.phase==='timeout') reset(()=>game.retry())
}

function toggle() {
  audio.toggle()
  el('#mute').textContent=audio.muted?'Muted · M':'Sound on · M'
  el('#mute').setAttribute('aria-pressed',String(audio.muted))
  el('#mute').blur()
  lastInput=performance.now()
}
el('#mute').onclick=toggle
play.onclick=skipOrPlay
window.addEventListener('keydown',e=>{
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key==='Enter' && document.activeElement?.matches('#mute,.back')) return
  audio.unlock()
  if (e.code==='KeyM') toggle()
  else if (e.code==='KeyR') reset(()=>e.shiftKey?game.restart():game.retry())
  else if (e.code==='KeyZ' && game.round>1) reset(()=>game.redo())
  else if (e.key==='Enter' || (replayStart!==undefined && ['Escape','Space'].includes(e.code))) skipOrPlay()
  else if (e.code==='Space') planting=true
  else if (!movement.press(e.code)) return
  e.preventDefault()
  lastInput=performance.now()
})
window.addEventListener('keyup',e=>{
  if (e.code==='Space') planting=false
  movement.release(e.code)
})
window.addEventListener('blur',resetInput)

function updateUI(f:SiteFrame, now:number, replay:boolean) {
  const live=game.round-1
  const focus=f.guard.target
  const hunted=focus===live
  const failed=game.phase==='caught' || game.phase==='timeout'
  const completed=game.phase==='won' && !replay
  const atSite=live===2 && near(f.actors[live],site.plant,52)
  const left=LIMIT-f.tick
  const seconds = f.planted ? (PLANT-f.planted)/HZ : left/HZ
  let task=(live+1)+' / 3   ·   '+tasks[live]
  let tip=['Enter the cone, then head up and left to BAIT',
    'Go below the patrol to KEY while your shadow distracts it',
    'Take the lower route, cross the gate and reach SITE'][live]
  let state=focus===null?'PATROL':hunted?'!  SPOTTED':'ON SHADOW '+(focus+1)
  if (f.guard.recovery) state='RECOVERING'
  if (live===0 && hunted) {
    task='Run to BAIT!'
    tip='Stay inside the cyan ring until the shadow saves'
  }
  if (live>0 && !f.diverted && hunted) tip='You stole the chase! Give the cyan shadow a head start'
  if (live===2 && f.open) tip='Gate open! Run to SITE and hold Space'
  if (atSite) {
    task=f.planted?'Planting  ·  Keep holding Space':'Hold Space for 2 seconds'
    tip=f.planted?'Release or leave the ring to cancel':'Stay inside the gold ring'
  }
  if (replay) {
    task='Replay  ·  Site Take'
    tip='Recorded run'
  } else if (failed) {
    state='RETRY'
    task=game.phase==='caught'?'Caught by the patrol':'Time expired'
    tip=game.phase==='caught'?'Break away from the red beam':'Start your route earlier'
    if (live>0 && !f.diverted) tip='Let the bait get spotted first'
    else if (live===2 && f.open) tip='Cut through sooner and plant immediately'
  } else if (completed) {
    task='Site secured!'
    tip='Three runs  ·  '+(game.total/HZ).toFixed(2)+' s'
    state='PLANTED'
  } else if (game.phase==='ready' && now<messageEnd) task=message
  const urgent=!completed && !failed && (left<=HZ*2 || (f.planted>0 && seconds<=1))
  const accent=failed || urgent ? '#ff766a' : accents[live]
  status.textContent=state
  status.classList.toggle('danger',!completed && (hunted||failed))
  objective.style.color=accent
  if (objective.textContent!==task) objective.textContent=task
  if (hint.textContent!==tip) hint.textContent=tip
  timer.textContent=completed?'✓':seconds.toFixed(2)
  clock.style.color=urgent?'#ff766a':'#fff9ed'
  bar.style.setProperty('--time',String(f.planted ? f.planted/PLANT : left/LIMIT))
  el('#lock').classList.toggle('active',atSite && !replay)
  play.hidden=!(completed||failed||replay)
  play.textContent=replayStart!==undefined?'Skip replay':completed?'Play again':'Retry  ·  R'
}

function frame(now:number) {
  if (now-lastInput>45000) reset(()=>game.restart())
  pending+=Math.max(0,now-last)*HZ
  last=now
  while (pending>=1000) {
    pending-=1000
    step(now)
    if (game.phase!=='running') {
      pending%=1000
      break
    }
  }
  let shown=game.current
  let replay=false
  if (replayStart!==undefined && now>=replayStart) {
    const tick=Math.floor((now-replayStart)*HZ/1000)
    if (tick>=game.current.tick) replayStart=undefined
    else {
      replay=true
      shown=game.replay(tick)
      for(let i=previousReplayTick+1;i<=tick;i++) feedback(game.replay(i-1),game.replay(i),now)
      previousReplayTick=tick
    }
  }
  updateUI(shown,now,replay)
  paint(game,shown,now/1000,intensity*Math.max(0,(shakeEnd-now)/270),replay)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
