import { afterEach, expect, it, vi } from 'vitest'

// Run the real controller, movement sampling, clock and scoring against a minimal DOM.
vi.mock('../src/render',()=>({
  colors: { A:'cyan', B:'pink', P:'green', Q:'violet', goal:'gold' },
  renderer: ()=>()=>{}
}))

class Widget extends EventTarget {
  hidden = false
  textContent = ''
  style = { setProperty() {} }
  classList = { toggle() {}, remove() {} }
  setAttribute() {}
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
  vi.spyOn(performance,'now').mockImplementation(()=>now)
  vi.stubGlobal('window',keys)
  vi.stubGlobal('document',{querySelector:element,createElement:()=>new Widget()})
  vi.stubGlobal('requestAnimationFrame',(callback: FrameRequestCallback)=>{frame=callback})
  vi.stubGlobal('localStorage',{getItem:()=>null,setItem:save})
  await import('../src/main')

  function run(code: string,ticks=0) {
    if (code) keys.dispatchEvent(Object.assign(new Event('keydown'),{code,key:code}))
    if (ticks) {
      now += ticks*1000/60+.001
      frame(now)
    }
    if (code) keys.dispatchEvent(Object.assign(new Event('keyup'),{code}))
  }
  run('Enter')
  run('KeyW',30)
  run('KeyD',41)
  run('Space')
  run('KeyS',14)
  run('KeyD',152)
  run('KeyS',16)
  run('Space')
  run('KeyS',14)
  run('KeyD',130)
  run('KeyW',28)
  run('KeyD',133)
  run('KeyS',14)
  expect(element('#label').textContent).toBe('Next level')
  run('Enter')
  run('KeyW',80)
  run('Space')
  expect(element('#objective').textContent).toContain('Stay on P')
  run('',40)
  expect(element('#objective').textContent).toContain('Move to A')
  run('KeyD',216)
  run('Space')
  run('KeyD',137)
  run('KeyW',39)
  run('',40)
  run('KeyD',105)
  run('Space')
  run('KeyD',407)
  run('KeyW',80)
  expect(element('#replay').hidden).toBe(false)
  run('',60)
  run('Space')
  expect(element('#replay').hidden).toBe(true)
  expect(element('#progress').textContent).toBe('Local rank #1')
  const total = element('strong').textContent
  element('#watch').dispatchEvent(new Event('click'))
  expect(element('#replay').hidden).toBe(false)
  run('',600)
  expect(element('#replay').hidden).toBe(true)
  expect(element('strong').textContent).toBe(total)
  expect(save).toHaveBeenCalledTimes(3)
  run('',2700)
  expect(element('header').hidden).toBe(false)
  expect(element('#label').textContent).toBe('Start run')
}, 60_000)
