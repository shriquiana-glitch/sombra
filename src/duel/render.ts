import { at, type Track } from '../game'
import { box, glow, polygon } from '../scenery'
import { surface } from '../surface'
import { arena } from './level'
import { HOLD } from './game'
import type { Duel } from './game'

type Pen = CanvasRenderingContext2D
const players = ['#53f1ee','#ff829f']
const danger = '#ff655f'
const gold = '#ffd474'
const ink = '#16152f'

function ring(c:Pen,x:number,y:number,r:number,color:string,width=3) {
  c.strokeStyle=color
  c.lineWidth=width
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.stroke()
}

function pad(c:Pen,x:number,y:number,index:number,occupied:boolean,t:number) {
  const color=players[index]
  glow(c,x,y,72,color+(occupied?'66':'28'))
  ring(c,x,y,31+Math.sin(t*3+index)*2,color,occupied?5:3)
  c.fillStyle=occupied?color:ink
  c.strokeStyle=color
  c.lineWidth=3
  c.beginPath()
  if (index===0) c.arc(x,y,21,0,Math.PI*2)
  else {
    c.moveTo(x,y-23)
    c.lineTo(x+23,y)
    c.lineTo(x,y+23)
    c.lineTo(x-23,y)
    c.closePath()
  }
  c.fill()
  c.stroke()
  c.fillStyle=occupied?ink:color
  c.font='900 18px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText(`P${index+1}`,x,y)
  c.fillStyle='#fff8ee'
  c.font='700 13px Arial'
  c.fillText(`RECORD ${index+1}`,x,y+47)
}

function gate(c:Pen,index:number,open:boolean,t:number) {
  const {x,y,w,h}=arena.doors[index]
  const color=players[index]
  c.save()
  if (open) {
    c.strokeStyle=color+'bb'
    c.lineWidth=4
    c.setLineDash([9,7])
    c.lineDashOffset=-t*22
    c.strokeRect(x+4,y+3,w-8,h-6)
    c.setLineDash([])
    polygon(c,color,x+5,y+h/2-12,x+16,y+h/2-12,x+24,y+h/2,x+16,y+h/2+12,x+5,y+h/2+12,x+12,y+h/2)
    polygon(c,color,x+w-5,y+h/2-12,x+w-16,y+h/2-12,x+w-24,y+h/2,x+w-16,y+h/2+12,x+w-5,y+h/2+12,x+w-12,y+h/2)
  } else {
    box(c,ink,x+2,y,w-4,h)
    box(c,color+'44',x+5,y,w-10,h)
    for (let yy=y+10;yy<y+h-4;yy+=24) {
      box(c,color,x+8,yy,w-16,3,1)
      box(c,'#fff8ee66',x+10,yy+4,w-20,1)
    }
    box(c,color,x-8,y-7,w+16,8,3)
    box(c,color,x-8,y+h-1,w+16,8,3)
  }
  c.restore()
}

function route(c:Pen,track:Track,color:string,alpha:number,t:number) {
  if (track.length<2) return
  c.save()
  c.globalAlpha=alpha
  c.lineWidth=5
  c.lineCap='round'
  c.lineJoin='round'
  c.setLineDash([7,9])
  c.lineDashOffset=-t*12
  c.strokeStyle=color
  c.beginPath()
  track.forEach((p,i)=>i===0?c.moveTo(p.x,p.y):c.lineTo(p.x,p.y))
  c.stroke()
  c.restore()
}

function runner(c:Pen,x:number,y:number,player:number,t:number,ghost=false) {
  const color=players[player-1]
  c.save()
  c.globalAlpha=ghost?.55:1
  glow(c,x,y,ghost?35:50,color+'66')
  if (player===1) {
    c.fillStyle=ink
    c.beginPath()
    c.arc(x,y,17,0,Math.PI*2)
    c.fill()
    ring(c,x,y,14,color,4)
    ring(c,x,y,6,'#fff8ee',2)
  } else {
    c.save()
    c.translate(x,y)
    c.rotate(Math.PI/4)
    box(c,ink,-15,-15,30,30,4)
    box(c,color,-10,-10,20,20,3)
    c.restore()
    ring(c,x,y,5,'#fff8ee',2)
  }
  if (!ghost) {
    c.fillStyle=gold
    c.font='900 13px Arial'
    c.textAlign='center'
    c.fillText('RUNNER',x,y-27+Math.sin(t*8)*2)
  }
  c.restore()
}

function trap(c:Pen,x:number,y:number,t:number) {
  glow(c,x,y,58,danger+'66')
  ring(c,x,y,arena.trapRadius+4+Math.sin(t*5)*2,danger,3)
  c.fillStyle='#451c35'
  c.beginPath()
  c.arc(x,y,20,0,Math.PI*2)
  c.fill()
  c.strokeStyle='#fff8ee'
  c.lineWidth=5
  c.lineCap='round'
  c.beginPath()
  c.moveTo(x-8,y-8)
  c.lineTo(x+8,y+8)
  c.moveTo(x+8,y-8)
  c.lineTo(x-8,y+8)
  c.stroke()
  c.fillStyle='#fff8ee'
  c.font='900 11px Arial'
  c.textAlign='center'
  c.fillText('TRAP',x,y+34)
}

export function duelRenderer(canvas:HTMLCanvasElement) {
  const {c,begin}=surface(canvas)
  return (duel:Duel,t:number) => {
    begin(arena)
    c.save()
    for (let i=0;i<arena.pads.length;i++) {
      const {x,y}=arena.pads[i]
      c.strokeStyle=players[i]+'88'
      c.lineWidth=4
      c.setLineDash([6,8])
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(arena.doors[i].x+arena.doors[i].w/2,y)
      c.stroke()
      c.setLineDash([])
      gate(c,i,duel.open(i),t)
      pad(c,x,y,i,duel.open(i),t)
    }

    const site=arena.site
    glow(c,site.x,site.y,84,gold+'66')
    ring(c,site.x,site.y,45+Math.sin(t*3)*3,gold,4)
    polygon(c,gold,site.x,site.y-25,site.x+22,site.y,site.x,site.y+25,site.x-22,site.y)
    polygon(c,ink,site.x,site.y-13,site.x+11,site.y,site.x,site.y+13,site.x-11,site.y)
    c.fillStyle=gold
    c.font='900 17px Arial'
    c.textAlign='center'
    c.fillText('SITE',site.x,site.y+65)

    for (const point of duel.traps) trap(c,point.x,point.y,t)
    if (duel.phase==='placing') {
      arena.spots[duel.round-1].forEach((point,index)=>{
        ring(c,point.x,point.y,arena.trapRadius,duel.traps.some(p=>p===point)?danger:'#ffc6bd99',2)
        c.fillStyle='#fff8ee'
        c.font='800 16px Arial'
        c.textAlign='center'
        c.fillText(String(index+1),point.x,point.y+5)
      })
    }

    for (const track of duel.tracks) route(c,track,players[duel.attacker-1],.34,t)
    route(c,duel.path,players[duel.attacker-1],.72,t)
    for (let i=0;i<duel.tracks.length;i++) {
      const p=at(duel.tracks[i],duel.tick)
      runner(c,p.x,p.y,duel.attacker,t,true)
    }
    runner(c,duel.player.x,duel.player.y,duel.attacker,t)

    if (duel.onSite && duel.planted>0) {
      c.save()
      c.strokeStyle='#fff8ee'
      c.lineWidth=7
      c.beginPath()
      c.arc(duel.player.x,duel.player.y,35,-Math.PI/2,-Math.PI/2+Math.PI*2*duel.planted/HOLD)
      c.stroke()
      c.restore()
    }
    c.restore()
  }
}