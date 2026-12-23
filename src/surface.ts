import { scenery } from './scenery'
import type { Level } from './level'

// Keep the same world coordinates and collision timing on high-density displays.
const surfaces = new WeakMap<HTMLCanvasElement, ReturnType<typeof createSurface>>()
export function surface(canvas: HTMLCanvasElement) {
  let shared = surfaces.get(canvas)
  if (!shared) {
    shared=createSurface(canvas)
    surfaces.set(canvas,shared)
  }
  return shared
}
function createSurface(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d',{alpha:false})!
  const background = document.createElement('canvas')
  let dirty = true
  let previous: Pick<Level,'bounds'|'walls'> | undefined
  window.addEventListener('resize',()=>{ dirty=true })
  function begin(level: Pick<Level,'bounds'|'walls'>, dx=0, dy=0) {
    if (dirty || previous!==level) {
      const ratio = Math.min(devicePixelRatio,2,Math.sqrt(1_440_000/(innerWidth*innerHeight)))
      const w = canvas.width = background.width = Math.round(innerWidth*ratio)
      const h = canvas.height = background.height = Math.round(innerHeight*ratio)
      const scale = Math.min(w/1152,h/760)
      const base = background.getContext('2d',{alpha:false})!
      base.setTransform(scale,0,0,scale,w/2-576*scale,h/2-380*scale)
      scenery(base,level,w/scale,h/scale)
      c.setTransform(base.getTransform())
      previous=level
      dirty=false
    }
    const scale=c.getTransform().a
    c.save()
    c.resetTransform()
    c.drawImage(background,Math.round(dx*scale),Math.round(dy*scale))
    c.restore()
  }
  return {c,begin,background}
}
