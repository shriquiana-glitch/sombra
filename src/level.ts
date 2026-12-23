export type Point = Readonly<{ x: number; y: number }>
export type Rect = Point & { w: number; h: number }
export type Circuit = {
  id: 'A' | 'B' | 'P' | 'Q'
  pad: Point
  door: Rect
  wire: Point[]
}
export type Level = {
  name: string
  bounds: Rect
  spawn: Point
  goal: Point
  walls: Rect[]
  circuits: [Circuit, Circuit]
  // Optional temporary links, in recording order along the straight lower lane.
  assists?: [Circuit, Circuit]
}

export const links = (level: Level) => [...level.circuits, ...(level.assists ?? [])]

export const relay: Level = {
  name: 'Dusk Relay',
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

export const chain: Level = {
  name: 'Chain Reaction',
  bounds: { x: 80, y: 222, w: 992, h: 352 },
  spawn: { x: 151, y: 522 },
  goal: { x: 1024, y: 282 },
  walls: [
    { x: 246, y: 328, w: 710, h: 26 },
    { x: 485, y: 354, w: 40, h: 114 },
    { x: 625, y: 446, w: 331, h: 22 },
    { x: 920, y: 222, w: 36, h: 246 }
  ],
  assists: [
    {
      id: 'P', pad: { x: 151, y: 282 },
      door: { x: 485, y: 468, w: 40, h: 106 },
      wire: [{ x: 192, y: 282 }, { x: 220, y: 310 }, { x: 220, y: 390 },
        { x: 250, y: 420 }, { x: 432, y: 420 }, { x: 480, y: 468 }]
    },
    {
      id: 'Q', pad: { x: 562, y: 405 },
      door: { x: 755, y: 468, w: 36, h: 106 },
      wire: [{ x: 699, y: 405 }, { x: 741, y: 447 }, { x: 741, y: 468 }]
    }
  ],
  circuits: [
    {
      id: 'A', pad: { x: 799, y: 282 },
      door: { x: 818, y: 468, w: 36, h: 106 },
      wire: [{ x: 799, y: 425 }, { x: 816, y: 442 }, { x: 816, y: 468 }]
    },
    {
      id: 'B', pad: { x: 877, y: 405 },
      door: { x: 881, y: 468, w: 36, h: 106 },
      wire: [{ x: 877, y: 468 }]
    }
  ]
}
