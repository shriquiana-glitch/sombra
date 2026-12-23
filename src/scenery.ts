import type { Level, Rect } from './level'
type Pen = CanvasRenderingContext2D

export function polygon(c: Pen, color: string, ...points: number[]) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}

export function box(c: Pen, color: string, x: number, y: number, w: number, h: number, r = 0) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function glow(c: Pen, x: number, y: number, r: number, color: string) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = gradient
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

export function spark(c: Pen, x: number, y: number, s: number, color: string) {
  polygon(c, color, x, y-s, x+s*.22, y-s*.2, x+s*.77, y, x+s*.22, y+s*.2,
    x, y+s, x-s*.22, y+s*.2, x-s*.77, y, x-s*.22, y-s*.2)
}

function wall(c: Pen, {x,y,w,h}: Rect) {
  box(c, '#0d0e22aa', x-3,y-6,w+6,h+13,5)
  box(c, '#161732', x,y-14,w,h+15,4)
  for (let i = 0; i < h; i += 42) {
    const height = Math.min(h-i,42)
    box(c, '#37345b', x,y+i-14,w,height-1,3)
    box(c, '#8681b4', x,y+i-15,w,height-4,3)
    box(c, '#545480', x+2,y+i-12,w-4,height-8,2)
    box(c, '#676693', x+4,y+i-12,w-8,3)
    box(c, '#44416e', x+6,y+i-4,4,4)
    box(c, '#44416e', x+w-10,y+i+height-22,4,4)
  }
}

function crystals(c: Pen, x: number, y: number, scale: number) {
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  for (const [dx,dy,angle,s] of [[-15,3,-.52,.69],[0,0,.1,1],[15,5,.62,.56]]) {
    c.save()
    c.translate(dx,dy)
    c.rotate(angle)
    c.scale(s,s)
    polygon(c,'#56429c', -11,0,-13,-34,0,-59,12,-39,9,0)
    polygon(c,'#9371ea', -11,0,-13,-34,1,-29,4,0)
    polygon(c,'#ddadff', -13,-34,0,-59,1,-29)
    polygon(c,'#b885ff', 0,-59,12,-39,1,-29)
    c.restore()
  }
  c.restore()
}

// This layer is rebuilt only on resize. Its random decoration never enters simulation state.
export function scenery(c: Pen, level: Pick<Level, 'walls' | 'bounds'>, width: number, height: number) {
  let seed = 19
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const left = 576-width/2, top = 380-height/2
  const sky = c.createLinearGradient(0,-30,0,700)
  for (const [i,color] of ['#100f2b','#392960','#a75b98','#f8a078','#483765','#21193e','#100e24'].entries()) {
    sky.addColorStop(i/6,color)
  }
  c.fillStyle = sky
  c.fillRect(left,top,width,height)
  for (let i = 0; i < width*height/2000; i++) {
    const x = left+rand()*width, y = top+rand()*height
    if (rand()>.93) spark(c,x,y,3+rand()*5,'#ffe3c4cc')
    else box(c,'#efe4ff88',x,y,1+rand()*2,1.8)
  }
  c.save()
  c.translate(-48,42)
  glow(c,171,96,110,'#ffae7755')
  c.fillStyle = '#ffdda4'
  c.beginPath()
  c.arc(171,96,37,-.3,Math.PI*1.4)
  c.arc(184,83,31,Math.PI*1.19,Math.PI*.025,true)
  c.fill()
  c.restore()
  for (let i=0;i<40;i++) {
    const x = left+rand()*width, y = 110+rand()*240
    const w = rand()*165+25
    polygon(c,'#ffb3a321',x,y,x+w*.3,y-6,x+w*.7,y-6,x+w,y,x+w*.45,y+3)
  }
  for (let row=0;row<4;row++) {
    const color = ['#624177','#443269','#2e2751','#191832'][row]
    for (let x = left-300; x < left+width; x+=85) {
      const y = 135+rand()*120+row*67
      polygon(c,color,x-160,y+213,x-75,y+66,x-57,y+60,x,y,x+92,y+99,x+110,y+102,x+213,y+213)
      polygon(c,'#ffb58c18',x,y,x+92,y+99,x+110,y+102,x+152,y+150,x+39,y+71,x+44,y+87)
      box(c,color,x-160,y+211,373,350)
    }
  }
  for (let x=left-50;x<left+width+80;x+=18+rand()*42) {
    const y = 310+rand()*180
    const w = 24+rand()*46
    for (let i=0;i<6;i++) {
      const h = y+i*w*.67, r = w*(.42+i*.15)
      polygon(c,'#14132c',x,h,x+r,h+w*1.8,x,h+w*1.55,x-r,h+w*1.8)
    }
    box(c,'#14132c',x-5,y+w*4,10,140)
  }
  const veil = c.createLinearGradient(0,460,0,700)
  veil.addColorStop(0,'#100e2400')
  veil.addColorStop(1,'#100e24')
  c.fillStyle = veil
  c.fillRect(left,460,width,height)
  const {x,y,w,h} = level.bounds
  box(c,'#100f28',x-21,y-22,w+42,h+66,24)
  box(c,'#403460',x-17,y-18,w+34,h+56,20)
  for(let i=0;i<w;i+=32) box(c,'#211e3b',x+i,y+h+12,29,18+(i%7),3)
  for (const [cx,cy,s] of [[93,230,1.2],[128,217,.52],[1030,221,.8],[1065,225,1.3],[802,215,.55],[344,217,.5]]) {
    crystals(c,cx,cy,s)
  }
  box(c,'#9284bb',x-16,y-18,w+32,h+34,16)
  box(c,'#544976',x-15,y-14,w+30,h+28,14)
  box(c,'#15142e',x-5,y-5,w+10,h+10,9)
  c.save()
  c.beginPath()
  c.roundRect(x,y,w,h,6)
  c.clip()
  for (let i = x; i < x+w; i+= 44) {
    for (let j = y; j < y+h; j+=44) {
      box(c,'#282746',i,j,44,44)
      box(c,rand()>.45?'#353458':'#323254',i+1,j+1,43,43,2)
      box(c,'#464368',i+2,j+1,41,1)
      if (rand()>.69) box(c,'#aba4dc36',i+7+rand()*20,j+8+rand()*26,3+rand()*7,2)
    }
  }
  for (let i = x+12; i < x+w; i+=44) {
    for (const j of [y+10,y+h-12]) box(c,'#aaa0d262',i,j,18,3)
  }
  for (const q of [x,x+w]) glow(c,q,398,196,'#16132cbc')
  c.restore()
  for (const rect of level.walls) wall(c,rect)
  for (const [cx,cy,s] of [[65,603,1.1],[116,603,.57],[1019,609,.58],[1082,600,1.35],[800,607,.38],[357,605,.42]]) {
    crystals(c,cx,cy,s)
  }
}
