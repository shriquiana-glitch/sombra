import './style.css'
import { Game, HZ, LIMIT, near } from './game'
import { chain, relay } from './level'
import { Movement } from './input'
import { colors, renderer } from './render'
import { record, readTimes } from './scores'
import { Sound } from './sound'
import { signals, cues } from './feedback'
import { Replay } from './replay'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
let game = new Game()
const movement = new Movement()
const sound = new Sound()
const soundButton = element('#sound')
let savedAt = -Infinity
const paint = renderer(document.querySelector('canvas')!,game.level)
const play = element('#play')
const hint = element('#hint')
const clock = element('#clock')
const scores = element('#scores')
const times = element('#times')
const seconds = (ticks: number) => (ticks/HZ).toFixed(2)
const boards = new Map([relay,chain].map(level=>[level,readTimes(level)]))
let totals = readTimes('both')
let firstTime = 0
let highlight: { replay: Replay; start: number; celebrated: boolean; lastPulse: number } | undefined
const replayBar = element('#reel div')
const finalWin = () => game.phase==='won' && game.level===chain
let lastInput = performance.now()
let previous = lastInput
let pending = 0
const IDLE_MS = 45_000

function toggleSound() {
  sound.toggle()
  soundButton.setAttribute('aria-pressed',String(sound.muted))
  const label = sound.muted ? 'Enable sound' : 'Mute sound'
  soundButton.setAttribute('aria-label',label)
  soundButton.title = label+' (M)'
  soundButton.blur()
  lastInput = performance.now()
}

function advance(action: () => void) {
  const before = signals(game)
  action()
  for (const cue of cues(before,game)) {
    sound.play(cue==='win' && finalWin() ? 'stage' : cue)
    if (cue==='save') savedAt = performance.now()/1000
  }
  if (game.phase==='won') {
    boards.set(game.level,record(game.level,boards.get(game.level)!,game.total))
    if (finalWin()) {
      totals = record('both',totals,firstTime+game.total)
      beginReplay()
    } else firstTime = game.total
  }
}

function beginReplay() {
  movement.clear()
  highlight = {
    replay: new Replay(game.level,game.tracks,game.path),
    start: performance.now(), celebrated: false, lastPulse: -1
  }
}

function endReplay() {
  if (!highlight) return
  if (!highlight.celebrated) sound.play('win')
  highlight = undefined
  pending = 0
  previous = performance.now()
  updateScreen()
  updateTimer()
}

function showScores(open: boolean) {
  const combined = finalWin() || (game.phase==='title' && totals.length>0)
  const best = combined ? totals : boards.get(game.level)!
  element('#times h2').textContent = combined ? 'Both levels · Top 5' : game.level.name
  times.hidden = !open
  scores.setAttribute('aria-expanded',String(open))
  element('#best').textContent = best.length ? seconds(best[0])+' s' : 'Local times'
  element('ol').replaceChildren(...Array.from({length:5},(_,i)=>{
    const item = document.createElement('li')
    if (finalWin() && best[i]===firstTime+game.total) item.className='current'
    item.textContent = best[i] ? seconds(best[i])+' s' : '—'
    return item
  }))
}

function updateScreen() {
  const title = game.phase==='title'
  const failed = game.phase==='failed'
  const won = game.phase==='won'
  const ready = game.phase==='ready'
  const next = won && game.level === relay
  element('#hud').classList.toggle('arrive',ready && game.round===1)
  element('#lock').classList.remove('active','waiting')
  if (game.phase!=='running') movement.clear()
  showScores(false)
  element('#replay').hidden = !highlight
  element('#skip').hidden = !highlight
  element('footer').hidden = !!highlight
  scores.hidden = !!highlight
  element('#watch').hidden = !finalWin() || !!highlight
  element('#hud').classList.toggle('complete',finalWin())
  element('header').hidden = !title
  element('#hud').hidden = title || !!highlight
  play.hidden = !!highlight || !(title || failed || won)
  hint.hidden = title || !!highlight
  element('#symbol').textContent = failed ? '↻' : '▶'
  element('#label').textContent = failed ? 'Retry round' : next ? 'Next level' : won ? 'Play again' : 'Start run'
  element('#key').textContent = failed ? 'R' : 'Enter'
  element('#level').textContent = (game.level===relay ? '01' : '02')+'  /  '+game.level.name
  const progress = element('#progress')
  progress.textContent = 'Round '+game.round+' / 3'
  const palette = [colors.A,colors.B,colors.goal]
  palette.forEach((color,i)=>{
    const pip = document.createElement('i')
    if (i<game.round) pip.style.borderColor = color
    if (i<game.round-1 || won) pip.style.background = color
    progress.append(pip)
  })
  const objective = element('#objective')
  objective.style.color = failed ? colors.B : palette[game.round-1]
  const task = game.assist ? 'Step on '+game.assist.id+' and wait for the arrow' :
    ['Stand on A','Pass the first gate and stand on B','Reach the gold beacon'][game.round-1]
  objective.textContent = won ? (next ? 'Dusk Relay complete!' : 'Both levels complete!') :
    failed ? 'Time to retry' : task
  hint.textContent = ready ? 'Move to start the clock' : ''
  if (won) hint.textContent = 'Level time  '+seconds(game.total)+' s'
  if (finalWin()) {
    const rank = totals.indexOf(firstTime+game.total)+1
    element('#level').textContent = 'Dusk Relay + Chain Reaction'
    progress.textContent = 'Local rank #'+rank
    objective.textContent = 'One Team · Both levels complete!'
    hint.textContent = seconds(firstTime)+' s  +  '+seconds(game.total)+' s'
  }
  if (failed) {
    hint.textContent = task
    if (game.assist && game.endpoint) {
      objective.textContent = game.windowReached ? 'Time ran out before '+game.endpoint.id :
        'The arrow missed gate '+game.assist.id
      hint.textContent = game.windowReached ? 'Leave '+game.assist.id+' when the arrow changes color' :
        'Wait on '+game.assist.id+' until the arrow enters'
    } else if (game.level===chain) hint.textContent = 'Retry or use Z to redo a shadow'
  }
}

function updateTimer() {
  if (finalWin()) {
    clock.style.color = colors.goal
    element('strong').textContent = seconds(firstTime+game.total)+' s'
    return
  }
  const left = LIMIT-game.tick
  element('strong').textContent = seconds(left)
  clock.style.color = left<=120 ? colors.B : '#fff9ed'
  element('#bar').style.setProperty('--time',String(left/LIMIT))
  if (game.phase==='running') {
    const locked = game.canLock
    element('#lock').classList.toggle('active',locked)
    element('#lock').classList.toggle('waiting',!locked)
    hint.style.color = locked ? colors.goal : ''
    const objective = element('#objective')
    if (game.assist && !game.windowReached) {
      const onPad = near(game.player,game.assist.pad)
      objective.style.color = colors[game.assist.id]
      objective.textContent = onPad ? 'Stay on '+game.assist.id+' until the arrow enters' :
        'Step on '+game.assist.id+' and wait for the arrow'
      hint.textContent = onPad ? 'Release the movement keys and wait' :
        'The gold arrow shows your next run'
    } else {
      if (game.assist && game.endpoint) {
        objective.style.color = colors[game.endpoint.id]
        objective.textContent = locked ? 'Ready to save on '+game.endpoint.id :
          game.assist.id+' complete! Move to '+game.endpoint.id
      }
      hint.textContent = locked ? 'Press Space to lock in' :
        game.endpoint ? 'Stop on '+game.endpoint.id+' to record your shadow' :
          game.level===chain ? 'Cross P and Q, then turn up to the beacon' : 'Both shadows must hold their switches'
    }
  } else hint.style.color = ''
}

function act(action: () => void) {
  savedAt = -Infinity
  action()
  pending = 0
  previous = lastInput = performance.now()
  updateScreen()
  updateTimer()
}
function start() {
  sound.unlock()
  if (game.phase==='failed') act(()=>game.retry())
  else if (game.phase==='won' || game.phase==='title') act(()=>{
    game = new Game(game.phase==='won' && game.level===relay ? chain : relay)
    game.restart()
    sound.play('stage')
  })
}

play.addEventListener('click',start)
element('#skip').addEventListener('click',endReplay)
element('#watch').addEventListener('click',()=>{
  beginReplay()
  updateScreen()
})
soundButton.addEventListener('click',toggleSound)
scores.addEventListener('click',()=>{
  lastInput = performance.now()
  showScores(times.hidden)
  scores.blur()
})
window.addEventListener('pointerdown',e=>{
  lastInput = performance.now()
  if (!scores.contains(e.target as Node)) showScores(false)
})
window.addEventListener('keydown',e=>{
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (e.key==='Enter' && (document.activeElement===scores || document.activeElement===soundButton)) return
  sound.unlock()
  if (e.code==='KeyM') toggleSound()
  else if (highlight) {
    if (e.code==='Space' || e.key==='Enter' || e.key==='Escape') endReplay()
  }
  else if (e.key==='Enter' && document.activeElement===element('#watch')) return
  else if (movement.press(e.code)) {
    if (game.phase==='title') {
      act(()=>game.restart())
      movement.press(e.code)
    }
    if (!times.hidden) showScores(false)
  } else if (e.code==='KeyR' && game.phase!=='title') {
    act(()=>e.shiftKey ? game.restart() : game.retry())
  } else if (e.code==='KeyZ' && game.tracks.length) {
    act(()=>game.redoShadow())
    sound.play('rewind')
  } else if (e.code==='Space' && game.phase==='running') {
    if (!game.assist || game.canLock) act(()=>advance(()=>game.lockIn()))
  } else if (e.key==='Enter' || (e.code==='Space' && game.phase==='title')) {
    start()
  } else if (e.code==='Escape') showScores(false)
  else return
  e.preventDefault()
  lastInput = performance.now()
})
window.addEventListener('keyup',e=>movement.release(e.code))
window.addEventListener('blur',()=>movement.clear())

function frame(now: number) {
  if (highlight) {
    const elapsed = Math.max(0,now-highlight.start)/1000
    if (elapsed<highlight.replay.duration) {
      const scene = highlight.replay.frame(elapsed)
      if (scene.finishAge>=0 && !highlight.celebrated) {
        highlight.celebrated=true
        sound.play('win')
      } else if (scene.pulses.some(p=>p.age<.1) && elapsed-highlight.lastPulse>.18) {
        highlight.lastPulse=elapsed
        sound.play('pad')
      }
      replayBar.style.transform='scaleX('+scene.progress+')'
      paint(game,now/1000,savedAt,scene)
      requestAnimationFrame(frame)
      return
    }
    endReplay()
  }
  if (now-lastInput>=IDLE_MS && (game.phase!=='title' || !times.hidden)) {
    act(()=>{ game = new Game() })
  }
  pending += Math.max(0,now-previous)*HZ
  previous = now
  while (pending>=1000) {
    pending -= 1000
    const before = game.phase
    if (before==='running' || before==='ready') advance(()=>game.step(movement.sample()))
    if (before!==game.phase) updateScreen()
    if (game.phase!=='running') {
      pending %= 1000
      break
    }
  }
  if (game.phase!=='title') updateTimer()
  // A winning tick can start playback inside the fixed-step loop.
  paint(game,now/1000,savedAt,highlight?.replay.frame(0))
  requestAnimationFrame(frame)
}
updateScreen()
requestAnimationFrame(frame)
