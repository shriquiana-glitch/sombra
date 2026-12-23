import type { Point } from './level'

const directions: Record<string, Point> = {
  KeyW: {x:0,y:-1}, KeyA: {x:-1,y:0}, KeyS: {x:0,y:1}, KeyD: {x:1,y:0},
  ArrowUp: {x:0,y:-1}, ArrowLeft: {x:-1,y:0}, ArrowDown: {x:0,y:1}, ArrowRight: {x:1,y:0}
}

export class Movement {
  private held = new Set<string>()
  private taps = new Set<string>()

  press(code: string) {
    if (!directions[code]) return false
    this.held.add(code)
    this.taps.add(code)
    return true
  }

  release(code: string) { this.held.delete(code) }
  clear() {
    this.held.clear()
    this.taps.clear()
  }

  sample(): Point {
    let x=0, y=0
    for (const code of new Set([...this.held,...this.taps])) {
      x += directions[code].x
      y += directions[code].y
    }
    this.taps.clear()
    return { x: Math.sign(x), y: Math.sign(y) }
  }
}
