import './style.css'
import { Game, HZ, LIMIT, near } from './game'
import { Movement } from './input'
import { colors, renderer } from './render'
import { record, readTimes } from './scores'

const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const game = new Game()
const movement = new Movement()
const paint = renderer(document.querySelector('canvas')!,game.level)
const play = element('#play')
const hint = element('#hint')
const clock = element('#clock')
const scores = element('#scores')
const times = element('#times')
const seconds = (ticks: number) => (ticks/HZ).toFixed(2)
let best = readTimes()
let lastInput = performance.now()
let previous = lastInput
let pending = 0
const IDLE_MS = 45_000

function showScores(open: boolean) {
  times.hidden = !open
  scores.setAttribute('aria-expanded',String(open))
  element('#best').textContent = best.length ? seconds(best[0])+' s' : 'Local times'
  element('ol').replaceChildren(...Array.from({length:5},(_,i)=>{
    const item = document.createElement('li')
    item.textContent = best[i] ? seconds(best[i])+' s' : '—'
    return item
  }))
}

function updateScreen() {
  const title = game.phase==='title'
  const failed = game.phase==='failed'
  const won = game.phase==='won'
  const ready = game.phase==='ready'
  if (won) best = record(best,game.total)
  if (game.phase!=='running') movement.clear()
  showScores(false)
  element('header').hidden = !title
  element('#hud').hidden = title
  play.hidden = !(title || failed || won)
  hint.hidden = title
  element('#symbol').textContent = failed ? '↻' : '▶'
  element('#label').textContent = failed ? 'Retry round' : won ? 'Play again' : 'Start run'
  element('#key').textContent = failed ? 'R' : 'Enter'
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
  const task = ['Hold switch A','Pass the first gate and hold B','Reach the gold beacon'][game.round-1]
  objective.textContent = won ? 'Relay complete!' : failed ? 'Round missed' : task
  hint.textContent = won ? 'Total time  '+seconds(game.total)+' s' : failed ? task :
    ready ? 'Move to start the clock' : ''
}

function updateTimer() {
  const left = LIMIT-game.tick
  element('strong').textContent = seconds(left)
  clock.style.color = left<=120 ? colors.B : '#fff9ed'
  element('#bar').style.setProperty('--time',String(left/LIMIT))
  if (game.phase==='running') {
    const pad = game.level.circuits[game.round-1]?.pad
    const locked = pad && near(game.player,pad)
    hint.style.color = locked ? colors.goal : ''
    hint.textContent = locked ? 'Press Space to lock in' :
      pad ? 'Stop on the switch to record your shadow' : 'Both shadows must hold their switches'
  } else hint.style.color = ''
}

function act(action: () => void) {
  action()
  pending = 0
  previous = lastInput = performance.now()
  updateScreen()
  updateTimer()
}
function start() {
  if (game.phase==='failed') act(()=>game.retry())
  else if (game.phase==='won' || game.phase==='title') act(()=>game.restart())
}

play.addEventListener('click',start)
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
  if (e.key==='Enter' && document.activeElement===scores) return
  if (movement.press(e.code)) {
    if (game.phase==='title') {
      act(()=>game.restart())
      movement.press(e.code)
    }
    if (!times.hidden) showScores(false)
  } else if (e.code==='KeyR' && game.phase!=='title') {
    act(()=>e.shiftKey ? game.restart() : game.retry())
  } else if (e.code==='Space' && game.phase==='running') {
    act(()=>game.finish())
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
  if (now-lastInput>=IDLE_MS && (game.phase!=='title' || !times.hidden)) {
    act(()=>{
      game.restart()
      game.phase = 'title'
    })
  }
  pending += Math.max(0,now-previous)*HZ
  previous = now
  while (pending>=1000) {
    pending -= 1000
    const before = game.phase
    game.step(movement.sample())
    if (before!==game.phase) updateScreen()
    if (game.phase!=='running') {
      pending %= 1000
      break
    }
  }
  if (game.phase!=='title') updateTimer()
  paint(game,now/1000)
  requestAnimationFrame(frame)
}
updateScreen()
requestAnimationFrame(frame)
