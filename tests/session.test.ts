import { afterEach, expect, it, vi } from 'vitest'

// Run the real controller, movement sampling, clock and scoring against a minimal DOM.
const siteDrawCalls=vi.hoisted(()=>[] as unknown[][])
vi.mock('../src/site-render',()=>({siteRenderer:()=> (...args:unknown[])=>siteDrawCalls.push(args)}))
vi.mock('../src/render',()=>({
  colors: { A:'cyan', B:'pink', P:'green', Q:'violet', goal:'gold' },
  renderer: ()=>()=>{}
}))

class Widget extends EventTarget {
  hidden = false
  textContent = ''
  blurCount = 0
  attributes = new Map<string,string>()
  style = { setProperty() {} }
  classList = { toggle() {}, remove() {} }
  setAttribute(name:string,value:string) { this.attributes.set(name,value) }
  blur() { this.blurCount++ }
  append() {}
  replaceChildren() {}
}

afterEach(()=>{
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('plays both levels, skips and repeats the highlight, then returns to the title without rescoring',async()=>{
  let now = 0
  let frame: FrameRequestCallback = ()=>{}
  const keys = new EventTarget()
  const nodes = new Map<string,Widget>()
  const element = (name: string)=>{
    if (!nodes.has(name)) nodes.set(name,new Widget())
    return nodes.get(name)!
  }
  const save = vi.fn()
  const remove = vi.fn()
  const requestFullscreen=vi.fn().mockResolvedValue(undefined)
  const exitFullscreen=vi.fn().mockResolvedValue(undefined)
  vi.spyOn(performance,'now').mockImplementation(()=>now)
  vi.stubGlobal('window',keys)
  vi.stubGlobal('document',{
    querySelector:element,createElement:()=>new Widget(),fullscreenEnabled:true,fullscreenElement:null,
    exitFullscreen,documentElement:{requestFullscreen}
  })
  vi.stubGlobal('requestAnimationFrame',(callback: FrameRequestCallback)=>{frame=callback})
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:save,removeItem:remove})
  await import('../src/main')

  function run(code: string,ticks=0) {
    if (code) keys.dispatchEvent(Object.assign(new Event('keydown'),{code,key:code}))
    if (ticks) {
      now += ticks*1000/60+.001
      frame(now)
    }
    if (code) keys.dispatchEvent(Object.assign(new Event('keyup'),{code}))
  }
  frame(now)
  expect(siteDrawCalls[0][4]).toBe(true)
  expect((siteDrawCalls[0][5] as unknown[]).length).toBeGreaterThan(1)
  expect(element('#sound-hint').hidden).toBe(false)
  run('KeyM')
  expect(element('#sound').attributes.get('aria-pressed')).toBe('true')
  expect(element('#sound-hint').hidden).toBe(true)
  expect(element('#label').textContent).toBe('Start mission')
  run('KeyF')
  expect(requestFullscreen).toHaveBeenCalledOnce()
  run('Enter')
  run('KeyW',30)
  run('KeyD',41)
  run('KeyS',14)
  run('KeyD',152)
  run('KeyS',16)
  run('KeyS',14)
  run('KeyD',130)
  run('KeyW',28)
  run('KeyD',133)
  run('KeyS',14)
  expect(element('#level').textContent).toContain('Site Take')
  expect(element('#progress').textContent).toBe('Bait demo')
  run('',185)
  expect(element('strong').textContent).toBe('10.00')
  expect(element('#medal-target').textContent).toContain('GOLD')
  run('KeyW',1)
  run('',600)
  expect(element('#coach').hidden).toBe(false)
  expect(element('#coach-title').textContent).not.toBe('')
  expect(element('#coach-tip').textContent).not.toBe('')
  expect(element('#coach-line-1').attributes.get('d')).toContain('M')
  expect(element('#coach-mistake-marker').attributes.get('visibility')).toBe('visible')
  element('#coach-jump').dispatchEvent(new Event('click'))
  run('',1)
  expect(element('#replay').hidden).toBe(false)
  expect(element('#replay-close').hidden).toBe(false)
  expect(nodes.has('#replay-close')).toBe(true)
  element('#replay-close').dispatchEvent(new Event('click'))
  expect(element('#replay-close').blurCount).toBe(1)
  run('',3)
  expect(element('#replay').hidden).toBe(true)
  expect(element('#coach').hidden).toBe(true)
  run('',3)
  expect(element('#coach').hidden).toBe(true)
  run('Enter')
  run('KeyW',1)
  run('',600)
  expect(element('#coach').hidden).toBe(false)
  const missionRemaining=()=>{
    const value=/([0-9]+):([0-9]{2})/.exec(element('#mission').textContent)
    return value?Number(value[1])*60+Number(value[2]):NaN
  }
  const beforeReview=missionRemaining()
  now += 20_000
  frame(now)
  expect(element('#coach').hidden).toBe(false)
  expect(missionRemaining()).toBe(beforeReview)
  expect(element('#coach-retry').textContent).toBe('Retry')
  element('#coach-jump').dispatchEvent(new Event('click'))
  run('',1)
  expect(element('#replay').hidden).toBe(false)
  run('Escape')
  run('',3)
  expect(element('#replay').hidden).toBe(true)
  expect(element('#coach').hidden).toBe(false)
  element('#coach-close').dispatchEvent(new Event('click'))
  run('',3)
  expect(element('#coach').hidden).toBe(true)
  run('',3)
  expect(element('#coach').hidden).toBe(true)
  expect(missionRemaining()).toBeGreaterThanOrEqual(beforeReview-1)
  expect(missionRemaining()).toBeLessThanOrEqual(beforeReview)
  expect(element('#mission').textContent).not.toContain('Time up')
  run('Enter')
  run('KeyD',46)
  expect(element('#mission').textContent).not.toContain('1:55')
  run('KeyW',42)
  run('KeyA',46)
  expect(element('#hint').textContent).toBe('Your shadow is the bait')
  run('KeyS',34)
  run('KeyD',104)
  expect(element('#objective').textContent).toContain('Stay on P')
  run('',60)
  expect(element('#objective').textContent).toContain('KEY')
  run('KeyD',47)
  run('KeyS',24)
  run('KeyD',158)
  run('KeyW',24)
  run('KeyD',116)
  run('Space',15)
  run('',1)
  expect(element('#objective').textContent).toBe('Plant cancelled')
  run('Space',120)
  run('',60)
  expect(element('#replay').hidden).toBe(false)
  run('Space')
  run('',4)
  expect(element('#replay').hidden).toBe(true)
  expect(element('#coach').hidden).toBe(false)
  expect(element('#coach-title').textContent).toContain('Improved by 3 mission stages')
  expect(element('#coach-title').textContent).toContain('Gold medal')
  expect(element('#coach-tip').textContent).toContain('Next target')
  element('#coach-close').dispatchEvent(new Event('click'))
  run('',1)
  expect(element('#coach').hidden).toBe(true)
  expect(element('#progress').textContent).toBe('Local rank #1')
  const total=element('strong').textContent
  keys.dispatchEvent(Object.assign(new Event('keydown'),{
    code:'Backspace',key:'Backspace',ctrlKey:true,shiftKey:true,altKey:false,metaKey:false,repeat:false
  }))
  expect(element('#best').textContent).toBe('Local times')
  expect(remove).toHaveBeenCalledWith('sombra.mission.v1')
  element('#watch').dispatchEvent(new Event('click'))
  run('',6)
  expect(element('#replay').hidden).toBe(false)
  run('',600)
  expect(element('#replay').hidden).toBe(true)
  expect(element('strong').textContent).toBe(total)
  expect(save).toHaveBeenCalledTimes(1)
  run('',2700)
  expect(element('header').hidden).toBe(false)
  expect(element('#label').textContent).toBe('Start mission')

  // Retries do not refresh the booth budget. Keep input active to avoid the idle reset.
  run('Enter')
  run('KeyW',15)
  for(let i=0;i<4;i++) {
    run('KeyR')
    run('',30*60)
  }
  expect(element('#objective').textContent).toBe('Mission time expired')
  expect(save).toHaveBeenCalledTimes(1)
}, 60_000)
