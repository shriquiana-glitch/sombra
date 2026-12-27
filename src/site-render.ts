import { HZ, near, type Track } from './game'
import type { Point } from './level'
import { box, glow, polygon, spark } from './scenery'
import { surface } from './surface'
import { colors, runner } from './render'
import { CHARGE, HALF_ANGLE, PLANT, WINDOW, recoveryTicks, sightRange, site, type SiteFrame, type SiteGame } from './site'
import { challengeConfig } from './challenge-config'

type Pen = CanvasRenderingContext2D
const red = '#ff514b', gold = colors.goal, ink = '#100f24'
const palette = [colors.A,colors.B,gold]

function circle(c:Pen,p:Point,r:number,color:string,width:number,amount=1) {
  c.beginPath()
  c.arc(p.x,p.y,r,-Math.PI/2,Math.PI*(2*amount-.5))
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}

function text(c:Pen,p:Point,label:string,color:string,size=16) {
  c.font='900 '+size+'px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  const w=c.measureText(label).width+18
  box(c,ink,p.x-w/2,p.y-size*.8,w,size*1.6,6)
  c.fillStyle=color
  c.fillText(label,p.x,p.y+1)
}

function cone(c:Pen,frame:SiteFrame,t:number) {
  const g=frame.guard
  if (g.recovery) return
  const {x,y}=g.pos
  const hue=g.target===null?'#ff9652':red
  c.save()
  c.beginPath()
  c.rect(site.bounds.x,site.bounds.y,site.bounds.w,site.bounds.h)
  c.clip()
  c.beginPath()
  c.moveTo(x,y)
  for(let i=0;i<=48;i++) {
    const angle=g.facing+HALF_ANGLE*(i/24-1)
    const d=sightRange(g.pos,angle,frame.remaining>0 || frame.breached,frame.open)
    c.lineTo(x+d*Math.cos(angle),y+d*Math.sin(angle))
  }
  c.closePath()
  c.fillStyle=hue+'42'
  c.fill()
  c.lineWidth=2
  c.strokeStyle=hue
  c.stroke()
  c.clip()
  for(let i=0;i<4;i++) circle(c,g.pos,((t*100)%100)+i*100,hue+'88',1.5)
  c.restore()
}

function defender(c:Pen,frame:SiteFrame,t:number) {
  const {pos,facing,target}=frame.guard
  const {x,y}=pos
  const hue=frame.guard.recovery?'#92a0c1':target===null?'#ff9852':red
  const age=(frame.tick-frame.targetSince)/HZ
  if (target!==null) {
    const prey=frame.actors[target]
    const center={x:prey.x,y:prey.y-24}
    const color=target===frame.actors.length-1 ? red : palette[target]
    c.save()
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(center.x,center.y)
    c.lineWidth=7
    c.strokeStyle=ink
    c.stroke()
    c.lineWidth=4
    c.strokeStyle=color
    c.stroke()
    c.setLineDash([10,21])
    c.lineDashOffset=-t*58
    c.lineWidth=2
    c.strokeStyle='#fff8ec'
    c.stroke()
    c.restore()
    circle(c,center,35,ink,6)
    circle(c,center,35,color,3)
    if (age<.65) {
      c.save()
      c.globalAlpha=1-age/.65
      circle(c,center,38+age*82,color,6)
      glow(c,center.x,center.y,84,color+'99')
      c.restore()
      const name=target===frame.actors.length-1?'YOU!':'SHADOW '+(target+1)
      text(c,{x:Math.max(153,Math.min(990,x)),y:y-56},name,color,19)
    }
    const badge={x:prey.x,y:Math.max(206,prey.y-96)}
    box(c,ink,badge.x-19,badge.y-19,38,38,19)
    circle(c,badge,18+Math.sin(t*8)*2,color,3)
    c.fillStyle='#fff9ec'
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='900 28px Arial'
    c.fillText('!',badge.x,badge.y+1)
  }
  c.save()
  c.translate(x,y)
  c.rotate(facing)
  glow(c,0,0,64,hue+'70')
  for(const s of [-1,1]) {
    polygon(c,ink,-27,31*s,6,30*s,30,13*s,2,10*s,-18,15*s)
    polygon(c,hue,-23,27*s,4,26*s,19,16*s,-6,17*s)
    box(c,ink,-32,16*s-3,16,6,2)
  }
  box(c,ink,-23,-22,46,44,19)
  circle(c,{x:0,y:0},18,hue,3)
  box(c,hue,-4,-10,18,20,8)
  box(c,'#fffbdc',6,-6,5,12,2)
  c.restore()
  if (frame.guard.recovery) circle(c,pos,35,'#e7deff',3,frame.guard.recovery/recoveryTicks(frame.tagged))
  if (frame.targetSince>0 && target===null && age<.4) circle(c,pos,35+age*60,'#ffffffaa',3)
}

function secondaryGuard(c:Pen,frame:SiteFrame,t:number) {
  const guard=frame.plantGuard
  if (!guard) return
  const {x,y}=guard.pos
  const target=frame.actors[frame.actors.length-1]
  const age=(frame.tick-frame.plantGuardSince)/HZ
  c.save()
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(target.x,target.y-18)
  c.strokeStyle=ink
  c.lineWidth=7
  c.stroke()
  c.setLineDash([7,9])
  c.strokeStyle=red
  c.lineWidth=3
  c.stroke()
  c.setLineDash([])
  c.translate(x,y)
  c.rotate(guard.facing)
  glow(c,0,0,54,red+'88')
  polygon(c,ink,0,-28,28,0,0,28,-28,0)
  polygon(c,red,0,-20,20,0,0,20,-20,0)
  c.fillStyle='#fff9ec'
  c.font='900 22px Arial'
  c.textAlign='center'
  c.textBaseline='middle'
  c.fillText('2',0,1)
  c.restore()
  if (age<1.2) circle(c,guard.pos,34+age*55,red,4)
  text(c,{x:Math.max(170,Math.min(990,x)),y:Math.max(242,y-56)},
    age<1.5?'SECOND GUARD!':'GUARD 2',red,17)
}

function gate(c:Pen, door:typeof site.door, color:string, open:boolean, icon:string) {
  const mid=door.x+door.w/2
  box(c,open ? color+'24' : ink,door.x,door.y,door.w,door.h)
  for(const y of [door.y,door.y+door.h]) box(c,color,door.x-4,y-6,door.w+8,12,3)
  if (!open) {
    for(let y=door.y+4;y<door.y+door.h-12;y+=16) {
      polygon(c,color+'88',door.x,y,door.x+door.w,y+6,door.x+door.w,y+14,door.x,y+8)
    }
  }
  text(c,{x:mid,y:408},open?'»':icon,color,22)
}

function floor(c:Pen,f:SiteFrame,t:number) {
  const {bait,pad,plant,door,inner}=site
  const pulse=3*Math.sin(5*t)
  const active=f.remaining>0 || f.breached
  for (const [start,end,y,color,on] of [
    [site.pulse,door,458,colors.P,active],[pad,inner,558,colors.B,f.open]
  ] as const) {
    c.beginPath()
    c.moveTo(start.x,start.y)
    c.lineTo(start.x,y)
    c.lineTo(end.x+end.w/2,y)
    c.lineTo(end.x+end.w/2,462)
    c.lineWidth=7
    c.strokeStyle=ink
    c.stroke()
    c.setLineDash(on?[]:[7,6])
    c.lineWidth=3
    c.strokeStyle=color
    c.stroke()
    c.setLineDash([])
  }
  const p=site.pulse
  polygon(c,colors.P,p.x,p.y-38,p.x+41,p.y+30,p.x-41,p.y+30)
  polygon(c,ink,p.x,p.y-30,p.x+33,p.y+26,p.x-33,p.y+26)
  text(c,p,active?'✓':'P',colors.P,18)
  if (f.charge && !active) {
    circle(c,p,42,ink,9)
    circle(c,p,42,colors.P,7,f.charge/CHARGE)
  }
  box(c,ink,pad.x-34,pad.y-34,68,68,10)
  box(c,colors.B,pad.x-31,pad.y-31,62,62,8)
  if (!f.open) box(c,ink,pad.x-26,pad.y-26,52,52,6)
  text(c,pad,f.open?'✓':'KEY',colors.B,16)
  box(c,ink,bait.x-34,bait.y-34,68,68,32)
  circle(c,bait,33,colors.A,4)
  circle(c,bait,21+pulse,colors.A+'77',2)
  text(c,bait,f.diverted?'✓':'BAIT',colors.A,15)
  gate(c,door,colors.P,active,'P')
  gate(c,inner,colors.B,f.open,'■')
  if (f.remaining && !f.breached) {
    const badge={x:726,y:319}
    text(c,badge,'P',colors.P)
    circle(c,badge,22,ink,8)
    circle(c,badge,22,f.remaining<challengeConfig.gateWarningTicks?red:colors.P,5,f.remaining/WINDOW)
  }
  glow(c,plant.x,plant.y,115,gold+'44')
  circle(c,plant,53,ink,11)
  c.setLineDash([12,6])
  circle(c,plant,53,gold,4)
  c.setLineDash([])
  for (const offset of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
    c.save()
    c.translate(plant.x,plant.y)
    c.rotate(offset)
    polygon(c,gold,67,-7,58,0,67,7)
    c.restore()
  }
  spark(c,plant.x,plant.y,23+pulse,gold)
  text(c,{x:plant.x,y:plant.y+88},f.planted===PLANT?'ARMED':'SITE',gold,17)
}

function trace(c:Pen,track:Track,color:string,t:number) {
  c.save()
  c.strokeStyle=color+'88'
  c.lineWidth=3
  c.setLineDash([6,8])
  c.lineDashOffset=-t*28
  c.beginPath()
  for (const p of track) c.lineTo(p.x,p.y)
  c.stroke()
  c.restore()
}

export function siteRenderer(canvas:HTMLCanvasElement) {
  const {c,begin}=surface(canvas)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  return (game:SiteGame,f:SiteFrame,t:number,shake:number,replaying:boolean,
    frames:SiteFrame[]=game.frames,round=game.round)=>{
    const live=round-1
    const replayFrame=(tick:number)=>frames[Math.max(0,Math.min(frames.length-1,Math.floor(tick)))]
    const player=f.actors[live]
    const danger=f.guard.target===live
    const dx = reduce.matches ? 0 : Math.sin(t*151)*shake
    const dy = reduce.matches ? 0 : Math.cos(t*109)*shake*.7
    begin(site,dx,dy)
    c.save()
    c.translate(dx,dy)
    floor(c,f,t)
    if (game.phase==='ready') game.tracks.forEach((track,i)=>trace(c,track,palette[i],t))
    cone(c,f,t)
    if (danger || (!replaying && game.phase==='caught')) {
      const gradient=c.createRadialGradient(576,398,132,576,398,548)
      gradient.addColorStop(0,'#ff292900')
      gradient.addColorStop(1,'#ff292966')
      c.fillStyle=gradient
      c.fillRect(80,222,992,352)
    }
    if (!replaying && (game.phase==='ready'||game.phase==='running')) {
      const target=live===0 ? (danger?site.bait:{x:302,y:408}) :
        live===1 ? (f.remaining ? site.pad : site.pulse) :
        f.breached ? site.plant : {x:726,y:408}
      circle(c,target,(target===site.plant?72:44)+Math.sin(t*5)*4,
        target===site.pulse?colors.P:palette[live],2)
      if (live===0 && !danger) text(c,target,'!',gold,20)
    }
    f.actors.forEach((p,i)=>{
      const color=i===live?'#fff9ed':palette[i]
      const past=replayFrame(f.tick-1).actors[i]
      if (f.tagged & (1<<i)) {
        c.save()
        c.globalAlpha=.24
        runner(c,p,color,t,false,1,false)
        c.restore()
        return
      }
      for (let k=2;k<=Math.min(20,f.tick);k+=2) {
        const trail=replayFrame(f.tick-k).actors[i]
        box(c,color+'66',trail.x-2,trail.y-2,8-k*.25,8-k*.25,4)
      }
      runner(c,p,color,t,!near(p,past,0),p.x<past.x?-1:1,i===live)
    })
    defender(c,f,t)
    secondaryGuard(c,f,t)
    if (live===2 && near(player,site.plant,challengeConfig.plantRadius)) {
      const done=f.planted===PLANT
      const hue=done?colors.A:f.planted>PLANT/2?red:gold
      circle(c,site.plant,64,ink,15)
      circle(c,site.plant,64,f.cancelled?red:'#70618c',9)
      circle(c,site.plant,64,hue,11,f.planted/PLANT)
      text(c,{x:959,y:266},done?'PLANTED':'HOLD SPACE',done?colors.A:gold,27)
      if (!done) {
        text(c,{x:964,y:308},f.cancelled?'CANCELLED':'Release cancels',f.cancelled?red:'#fff9ed',17)
        text(c,{x:site.plant.x,y:496},((PLANT-f.planted)/HZ).toFixed(2)+' s',hue,22)
      }
      if(done) for(let i=0;i<32;i++) {
        const r=45+((t*96+i*53)%110)
        spark(c,player.x+Math.cos(i*8)*r,player.y+Math.sin(i*8)*r,6,i%2?gold:colors.A)
      }
    }
    c.restore()
  }
}
