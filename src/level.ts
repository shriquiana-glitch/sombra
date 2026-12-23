export type Point = Readonly<{ x: number; y: number }>
export type Rect = Point & { w: number; h: number }
export type Circuit = {
  id: 'A' | 'B'
  pad: Point
  door: Rect
  wire: Point[]
}
export type Level = {
  bounds: Rect
  spawn: Point
  goal: Point
  walls: Rect[]
  circuits: [Circuit, Circuit]
}

export const relay: Level = {
  bounds: { x: 80, y: 222, w: 992, h: 352 },
  spawn: { x: 166, y: 398 },
  goal: { x: 956, y: 398 },
  walls: [
    { x: 390, y: 222, w: 40, h: 164 },
    { x: 390, y: 490, w: 40, h: 84 },
    { x: 728, y: 222, w: 40, h: 84 },
    { x: 728, y: 410, w: 40, h: 164 }
  ],
  circuits: [
    {
      id: 'A', pad: { x: 290, y: 306 },
      door: { x: 390, y: 386, w: 40, h: 104 },
      wire: [{ x: 338, y: 306 }, { x: 356, y: 324 }, { x: 356, y: 365 }, { x: 377, y: 386 }]
    },
    {
      id: 'B', pad: { x: 620, y: 488 },
      door: { x: 728, y: 306, w: 40, h: 104 },
      wire: [{ x: 672, y: 488 }, { x: 692, y: 468 }, { x: 692, y: 430 }, { x: 712, y: 410 }]
    }
  ]
}
