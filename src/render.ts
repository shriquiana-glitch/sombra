import { at, circuitState, near, type Game } from './game'
import { links, type Point, type Circuit, type Level } from './level'
import { box, glow, polygon, scenery, spark } from './scenery'

type Pen = CanvasRenderingContext2D
export const colors = { A: '#53f1ee', B: '#ff829f', P: '#b5f784', Q: '#c5a4ff', goal: '#ffd474' }
const ink = '#16152f'

function ring(c: Pen, x: number, y: number, radius: number, color: string, weight: number) {
  c.strokeStyle = color
  c.lineWidth = weight
  c.beginPath()
  c.arc(x,y,radius,0,Math.PI*2)
  c.stroke()
}

function mark(c: Pen, id: Circuit['id'], x: number, y: number, r: number, color: string, w: number) {
  if (id === 'A') ring(c,x,y,r,color,w)
  else {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    if (id === 'B') c.roundRect(x-r,y-r,2*r,2*r,r*.2)
    else {
      c.moveTo(x,y-r*1.16)
      c.lineTo(x+r*1.12,id==='P' ? y+r*.88 : y)
      if (id==='Q') c.lineTo(x,y+r*1.16)
      c.lineTo(x-r*1.12,id==='P' ? y+r*.88 : y)
      c.closePath()
      c.fillStyle = ink
      c.fill()
    }
    c.stroke()
  }
}

function circuit(c: Pen, link: Circuit, runners: Point[], t: number, target: boolean) {
  const {pad, id, wire, door} = link
  const {occupied, open} = circuitState(link, runners)
  const color = colors[id]
  const {x,y} = pad
  const mid = door.x+door.w/2
  const end = door.y+door.h
  c.beginPath()
  c.moveTo(x,y)
  for (const p of wire) c.lineTo(p.x,p.y)
  c.lineTo(mid,wire[wire.length-1].y)
  c.lineJoin = 'round'
  c.lineWidth = 11
  c.strokeStyle = ink
  c.stroke()
  c.lineWidth = 5
  c.strokeStyle = color
  c.setLineDash(occupied ? [] : [8,6])
  c.stroke()
  c.setLineDash([])
  if (occupied) {
    c.strokeStyle = '#fff9ef'
    c.lineWidth = 2
    c.setLineDash([9,30])
    c.lineDashOffset = -t*45
    c.stroke()
    c.setLineDash([])
    c.lineDashOffset = 0
  }
  glow(c,x,y,86,color+(occupied?'60':'22'))
  if (target && !occupied) mark(c,id,x,y,42+Math.sin(t*4)*3,color+'88',2)
  mark(c,id,x,y+4,30,ink,16)
  mark(c,id,x,y,30,color,5)
  mark(c,id,x,y,23,occupied ? color : ink,8)
  const temporary = id==='P' || id==='Q'
  if (!temporary) box(c,occupied?color:ink,x-19,y-19,38,38,id==='A'?19:1)
  if (!occupied) {
    c.fillStyle = color
    c.font = '900 24px Arial'
    c.textAlign = 'center'
    c.fillText(id,x,y+(id==='P'?13:8))
  } else {
    box(c,ink,x+14,y+13,26,26,13)
    polygon(c,color,x+18,y+26,x+21,y+23,x+25,y+27,x+33,y+19,x+36,y+22,x+25,y+33)
  }
  if (open) {
    box(c,color+'19',door.x,door.y,door.w,door.h)
    for (let i=-1; i<=1; i+=2) {
      const q = door.y+door.h/2
      const dx = mid+i*7
      polygon(c,color,dx-6,q-12,dx,q-12,dx+9,q,dx,q+12,dx-6,q+12,dx+3,q)
    }
  } else {
    box(c,ink,door.x+2,door.y,door.w-4,door.h)
    box(c,color+'45',door.x+5,door.y,door.w-10,door.h)
    for(let i=door.y;i<end-10;i+=18) {
      polygon(c,color+'66',mid-13,i,mid+13,i+10,mid+13,i+17,mid-13,i+7)
    }
    for (const dx of [-15,12]) box(c,color,mid+dx,door.y,3,door.h)
    glow(c,mid,door.y+door.h/2,70,color+'44')
  }
  for (const edge of [door.y,end]) {
    box(c,ink,mid-24,edge-10,48,18,4)
    box(c,color,mid-19,edge-6,38,7,2)
    box(c,'#ffffff99',mid-13,edge-5,26,2)
  }
  const wiredEdge = wire[wire.length-1].y === door.y ? door.y-19 : end+19
  const badge = open ? wiredEdge : door.y+door.h/2
  box(c,ink,mid-18,badge-18,36,36,9)
  mark(c,id,mid,badge,10,color,4)
}

function beacon(c: Pen, p: Point, active: boolean, t: number) {
  const {x,y} = p
  const gold = colors.goal
  glow(c,x,y,100,active?'#ffc75675':'#ffc75630')
  ring(c,x,y,37,ink,12)
  ring(c,x,y,37,gold,3)
  c.setLineDash([10,7])
  ring(c,x,y,28,gold+'99',4)
  c.setLineDash([])
  const dy = y-16+Math.sin(t*3)*5
  glow(c,x,dy,54,'#ffbf5299')
  polygon(c,gold,x,dy-38,x+24,dy,x,dy+35,x-24,dy)
  polygon(c,'#fffad1',x,dy-38,x,dy+35,x-24,dy)
  polygon(c,'#ed8946',x,dy,x+24,dy,x,dy+35)
  polygon(c,'#8b4e46',x,dy-21,x+12,dy,x,dy+19,x-12,dy)
  spark(c,x,dy,13,'#fff7bc')
  for(let i=0;i<4;i++) spark(c,x+Math.cos(i*1.6+t)*45,dy+Math.sin(i*1.6+t)*39,5,gold)
}

function runner(c: Pen, p: Point, color: string, t: number, moving: boolean, face: number, live: boolean) {
  c.save()
  c.translate(p.x,p.y)
  c.scale(face,1)
  box(c,'#11102ab0',-23,-5,46,14,7)
  glow(c,0,-15,56,color+'47')
  if (!live) c.globalAlpha=.84
  const stride = moving ? Math.sin(t*21)*5 : 0
  for (const sign of [-1,1]) {
    box(c,ink,sign*(10+stride)-6,-13,13,16,5)
    box(c,color,sign*(10+stride)-5,-7,11,7,3)
  }
  c.translate(0,Math.sin(t*3)*1.5-Math.abs(stride)*.62)
  const scarf = live ? colors.goal : color
  const wave = Math.sin(t*6)*4
  polygon(c,scarf,-6,-22,-29,-24,-48,-33+wave,-41,-22+wave,-49,-18+wave,-28,-14,-5,-17)
  polygon(c,ink,-20,-5,-11,-29,11,-29,18,-6,0,-1)
  polygon(c,color,-16,-7,-10,-25,9,-25,14,-8,0,-4)
  box(c,scarf,-15,-24,31,8,4)
  box(c,ink,-23,-56,46,36,16)
  box(c,color,-21,-56,42,34,15)
  polygon(c,color,-20,-39,-18,-59,-2,-52,14,-58,20,-40)
  box(c,ink,-13,-45,33,19,9)
  for (const x of [-4,10]) box(c,color,x,-41,5,10,2.5)
  if (live) {
    polygon(c,colors.goal,-9,-76,9,-76,0,-66)
    box(c,'#ffffff',-11,-52,13,3,2)
  }
  c.restore()
}

function demoPath(c: Pen, start: Point, route: Point[], color: string) {
  c.beginPath()
  c.moveTo(start.x,start.y)
  for (const p of route) c.lineTo(p.x,p.y)
  c.strokeStyle = color+'a8'
  c.lineWidth = 3
  c.setLineDash([6,9])
  c.stroke()
  c.setLineDash([])
}

export function renderer(canvas: HTMLCanvasElement, level: Level) {
  const c = canvas.getContext('2d')!
  const background = document.createElement('canvas')
  function resize() {
    const ratio = Math.min(2,window.devicePixelRatio)
    const w = canvas.width = background.width = Math.round(innerWidth*ratio)
    const h = canvas.height = background.height = Math.round(innerHeight*ratio)
    const scale = Math.min(w/1152,h/760)
    const bg = background.getContext('2d')!
    bg.setTransform(scale,0,0,scale,w/2-576*scale,h/2-380*scale)
    scenery(bg,level,w/scale,h/scale)
    c.setTransform(bg.getTransform())
  }
  resize()
  window.addEventListener('resize',resize)

  return (game: Game, t: number) => {
    if (game.level !== level) {
      level = game.level
      resize()
    }
    c.save()
    c.resetTransform()
    c.drawImage(background,0,0)
    c.restore()
    const title = game.phase === 'title'
    const won = game.phase === 'won'
    const [a,b] = level.circuits
    const shadows = title ? [a.pad,b.pad] : game.shadows
    const all = [...shadows,game.player]
    if (title) {
      demoPath(c,level.spawn,[{x:218,y:398},a.pad],colors.A)
      demoPath(c,level.spawn,[{x:246,y:438},{x:522,y:438},b.pad],colors.B)
      demoPath(c,b.pad,[{x:654,y:359},{x:860,y:359},level.goal],colors.goal)
    }
    for (const link of links(level)) {
      circuit(c,link,all,t,!title && link === game.target)
    }
    if (game.assist && game.phase==='running') {
      const {x,y} = game.preview
      const color = game.windowReached ? colors[game.assist.id] : colors.goal
      box(c,ink,x-16,y+17,32,27,8)
      polygon(c,color,x-9,y+21,x,y+21,x+10,y+30,x,y+39,x-9,y+39,x+1,y+30)
    }
    beacon(c,level.goal,shadows.length===2 && level.circuits.every(l=>shadows.some(s=>near(s,l.pad))),t)
    function draw(p: Point, i: number, live: boolean) {
      const track = live ? game.path : game.tracks[i]
      const color = live ? '#fff9ed' : colors[level.circuits[i].id]
      const previous = track ? at(track,Math.max(0,game.tick-1)) : p
      if (track) {
        for (let k=2;k<20 && k<=game.tick;k+=2) {
          const past = at(track,game.tick-k)
          box(c,color+'66',past.x-3,past.y-3,8-k*.3,8-k*.3,4)
        }
      }
      runner(c,p,color,t,game.phase==='running' && !near(previous,p,0),p.x<previous.x?-1:1,live)
    }
    shadows.forEach((p,i)=>draw(p,i,false))
    draw(game.player,0,true)
    if (game.phase==='failed' || won) {
      const {x,y} = game.player
      if (won) {
        for(let i=0;i<22;i++) {
          const r = 40+(i*21+t*46)%110
          spark(c,x+Math.sin(i*8)*r,y+Math.cos(i*8)*r,9-r/22,colors.goal)
        }
      } else {
        box(c,ink,x-17,y-94,34,34,17)
        c.save()
        c.translate(x,y-77)
        c.rotate(Math.PI/4)
        box(c,colors.B,-11,-3,22,6,2)
        box(c,colors.B,-3,-11,6,22,2)
        c.restore()
      }
    }
    for(let i=0;i<50;i++) {
      const x = (i*307+t*7)%1152, y = 739-((i*151+t*10)%700)
      if (y<192 || y>590 || x<60 || x>1092) spark(c,x,y,2.6+Math.sin(i+t*2),'#ffe7bc99')
    }
  }
}
