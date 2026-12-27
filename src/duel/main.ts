import './style.css'
import { HZ, LIMIT } from '../game'
import { Movement } from '../input'
import { Sound } from '../sound'
import { Duel } from './game'
import { arena } from './level'
import { duelRenderer } from './render'

const el=(selector:string)=>document.querySelector<HTMLElement>(selector)!
const canvas=document.querySelector<HTMLCanvasElement>('canvas')!
const duel=new Duel()
const movement=new Movement()
const sound=new Sound()
const paint=duelRenderer(canvas)
const run=el('#run'),heading=el('h1'),clock=el('#clock'),task=el('#task')
const spots=el('#spots'),spotButtons=Array.from(spots.querySelectorAll<HTMLButtonElement>('button'))
const panel=el('section'),panelLabel=el('small'),panelHeading=el('h2'),scores=el('#scores')
const confirm=el('#confirm') as HTMLButtonElement
const confirmLabel=confirm.querySelector('span')!
const moveLabel=el('#move'),hint=el('#hint'),audio=el('#audio') as HTMLButtonElement
let selected=-1
let planting=false
let last=performance.now()
let pending=0

const text=(element:HTMLElement,value:string)=>{
  if (element.textContent!==value) element.textContent=value
}
const seconds=(ticks:number)=>`${(ticks/HZ).toFixed(2)} s`
const actor=(player:number)=>player===1?'Player 1 · circle':'Player 2 · diamond'
const outcome=(result:Duel['results'][number])=>result.outcome==='plant'?'PLANTED':result.outcome==='trap'?'TRAPPED':'TIME UP'

function clearInput() {
  movement.clear()
  planting=false
}

function choose(index:number) {
  if (duel.phase!=='placing' || !arena.spots[duel.round-1][index]) return
  selected=index
  sound.unlock()
  sound.play('pad')
  updateUi()
}

function placeTrap() {
  if (duel.phase!=='placing' || selected<0) return
  duel.place(selected)
  selected=-1
  sound.play('switch')
}

function confirmAction() {
  sound.unlock()
  if (duel.phase==='placing') placeTrap()
  else if (duel.phase==='swap') {
    duel.swap()
    clearInput()
    sound.play('stage')
  } else if (duel.phase==='result') {
    duel.restart()
    clearInput()
    sound.play('rewind')
  }
  updateUi()
}

function retryTurn() {
  duel.retry()
  selected=-1
  clearInput()
  sound.play('rewind')
  updateUi()
}

function restartMatch() {
  duel.restart()
  selected=-1
  clearInput()
  sound.play('rewind')
  updateUi()
}

function toggleSound() {
  sound.toggle()
  const name=sound.muted?'Enable sound':'Mute sound'
  text(audio,sound.muted?'Sound off':'Sound on')
  audio.setAttribute('aria-label',name)
  audio.setAttribute('aria-pressed',String(sound.muted))
  audio.title=`${name} (M)`
}

function resultText(player:number,result:Duel['results'][number]) {
  return `Player ${player}: ${outcome(result)} · ${seconds(result.ticks)} total`
}

function updateUi() {
  const phase=duel.phase
  const setting=phase==='placing'
  const handoff=phase==='swap'
  const finished=phase==='result'
  const running=phase==='running'
  const attacker=actor(duel.attacker)
  const defender=actor(duel.defender)
  text(run,finished?'FINAL MATCH':`TURN ${Math.min(duel.results.length+1,2)} / 2 · RUN ${Math.min(duel.round,3)} / 3`)

  if (setting) {
    text(heading,`Player ${duel.defender}: place a trap`)
    text(task,`${defender} chooses a red marker. ${attacker} will run; every trap stays dangerous for the entire attack.`)
  } else if (phase==='ready') {
    text(heading,`${attacker} is the runner`)
    text(task,`Use WASD or arrows to move. Reach both recording pads, then hold Space at SITE for two seconds.`)
  } else if (running) {
    text(heading,duel.onSite?'Hold Space to plant':'Reach the next recording pad')
    text(task,duel.onSite?'Keep holding Space for two continuous seconds; movement or release cancels the plant.':'Avoid every red crossed trap. Recorded shadows replay from the spawn and hold their last position.')
  } else if (handoff) {
    const result=duel.results[0]
    text(heading,'Roles switch now')
    text(task,`Player 1's attack: ${outcome(result)} in ${seconds(result.ticks)}. Player 2 attacks next; Player 1 places traps.`)
  } else {
    const winner=duel.winner
    text(heading,winner===0?'The duel is a draw':`Player ${winner} wins the duel`)
    text(task,'The result uses the total simulation time across all three runs. Retry this turn with R or start over with Shift+R.')
  }

  if (running) {
    const left=Math.max(0,LIMIT-duel.tick)
    text(clock,`${seconds(left)} left · ${seconds(duel.total)} total`)
  } else text(clock,`${seconds(duel.total)} total · ${seconds(LIMIT)} per run`)
  clock.classList.toggle('urgent',running && LIMIT-duel.tick<=3*HZ)
  spots.hidden=!setting
  for (const [index,button] of spotButtons.entries()) {
    const point=arena.spots[duel.round-1][index]
    button.style.left=`${point.x/1152*100}%`
    button.style.top=`${point.y/760*100}%`
    button.hidden=!setting
    button.disabled=!setting
    button.setAttribute('aria-pressed',String(index===selected))
    button.setAttribute('aria-label',`Trap site ${index+1}, ${point.y<408?'upper':'lower'} lane`)
  }

  panel.hidden=!handoff&&!finished
  if (handoff) {
    text(panelLabel,'FIRST ATTACK COMPLETE')
    text(panelHeading,`${outcome(duel.results[0])} · ${seconds(duel.results[0].ticks)}`)
  } else if (finished) {
    text(panelLabel,'FINAL SCORE')
    text(panelHeading,duel.winner===0?'Draw':`Player ${duel.winner} wins`)
  }
  scores.textContent=duel.results.map((result,index)=>resultText(index+1,result)).join('  ·  ')
  confirm.hidden=!setting&&!handoff&&!finished
  confirm.disabled=setting&&selected<0
  text(confirmLabel,setting?'Set trap':handoff?'Pass device · switch roles':'Play again')
  if (phase==='ready'||running) {
    text(moveLabel,`${attacker} controls the runner · ${defender} sets traps`)
  } else text(moveLabel,'Circle = Player 1 · diamond = Player 2 · crossed red marker = trap')
  text(hint,'R retry this turn · Shift+R restart match · M sound')
}

function tick() {
  const tracks=duel.tracks.length
  const results=duel.results.length
  const oldPhase=duel.phase
  duel.step(movement.sample(),planting)
  if (duel.tracks.length>tracks) {
    sound.play('save')
    clearInput()
  }
  if (duel.results.length>results) {
    const latest=duel.results[duel.results.length-1]
    sound.play(latest.outcome==='plant'?'save':latest.outcome==='trap'?'tag':'miss')
    if (duel.phase==='result') sound.play(duel.winner===0?'stage':'win')
    clearInput()
  } else if (oldPhase!=='running' && duel.phase==='running') {
    sound.play('stage')
  }
  if (duel.phase==='running' && LIMIT-duel.tick===3*HZ) sound.play('urgent')
}

function frame(now:number) {
  pending+=Math.min(100,Math.max(0,now-last))*HZ/1000
  last=now
  while (pending>=1) {
    tick()
    pending--
  }
  paint(duel,now/1000)
  updateUi()
  requestAnimationFrame(frame)
}

spotButtons.forEach((button,index)=>button.addEventListener('click',()=>choose(index)))
confirm.addEventListener('click',confirmAction)
audio.addEventListener('click',toggleSound)
window.addEventListener('keydown',event=>{
  if (event.ctrlKey||event.altKey||event.metaKey||event.repeat) return
  sound.unlock()
  if (event.code==='KeyM') toggleSound()
  else if (event.code==='KeyR') {
    if (event.shiftKey) restartMatch()
    else retryTurn()
  } else if (event.code==='Enter') confirmAction()
  else if (event.code==='Digit1'||event.code==='Numpad1') choose(0)
  else if (event.code==='Digit2'||event.code==='Numpad2') choose(1)
  else if (event.code==='Digit3'||event.code==='Numpad3') choose(2)
  else if (event.code==='Space') {
    if (duel.phase==='running') planting=true
    else return
  } else if ((duel.phase==='ready'||duel.phase==='running')&&movement.press(event.code)) {
    event.preventDefault()
    return
  } else return
  event.preventDefault()
})
window.addEventListener('keyup',event=>{
  if (event.code==='Space') planting=false
  movement.release(event.code)
})
window.addEventListener('blur',clearInput)
requestAnimationFrame(frame)