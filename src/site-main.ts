import { HZ, near } from './game'
import { CHARGE, PLANT, type SiteFrame, SiteGame, site } from './site'
import { challengeConfig } from './challenge-config'
import type { Cue } from './sound'

export function siteEffect(before:SiteFrame,after:SiteFrame) {
  let shake=0
  let cue:Cue|undefined
  const target=after.guard.target
  if (!before.plantGuard && after.plantGuard) {
    cue='alert'
    shake=8
  } else if (target!==before.guard.target) {
    const live=target===after.actors.length-1
    cue=target===null ? (after.guard.recovery?'tag':'rewind') :
      live?'alert':target===0?'scan':'switch'
    shake=live?8:3
  } else if (after.planted===PLANT) {
    cue='win'
    shake=6
  } else if (!before.open && after.open) cue='gate'
  else if (after.charge===CHARGE && before.charge<CHARGE) cue='cross'
  else if (after.charge===1) cue='pad'
  else if (after.tagged!==before.tagged) {
    cue='tag'
    shake=4
  } else if (after.planted && (after.planted===1 || after.planted%15===0)) {
    cue=after.planted>=PLANT-challengeConfig.plantWarningTicks?'urgent':'charge'
    if (cue==='urgent') shake=2
  } else if (!after.planted && before.planted) cue='rewind'
  else if (after.tick>=challengeConfig.runTicks-challengeConfig.runCueLeadTicks && after.tick%HZ===0) cue='tick'
  return {cue,shake}
}


export function sitePrompt(game: SiteGame) {
  const f = game.current
  const runner = game.round-1
  const hunting = f.guard.target===runner
  const onSite = runner===2 && near(f.actors[runner],site.plant,challengeConfig.plantRadius)
  const caught = game.phase==='caught'
  const failed = caught || game.phase==='timeout'
  const state = hunting ? 'On you!' : f.guard.recovery ? 'Recovering' :
    f.guard.target===null ? 'Patrol' : 'On shadow '+(f.guard.target+1)

  let task = 'Draw the patrol away'
  let hint = 'Enter the orange cone, then run up and left to BAIT'
  if (runner===0 && hunting) {
    task='Run to BAIT!'
    hint='Stay inside the cyan ring until your shadow saves'
  } else if (runner===1) {
    task='Charge the green switch'
    hint='Your shadow is the bait'
    if (f.remaining) {
      task='Gate open! Go right to KEY'
      hint='Reach the pink square before the green ring runs out'
    } else if (f.charge) {
      task='Stay on P'
      hint='Wait for the green ring to fill'
    } else if (f.actors[1].x>site.pulse.x+challengeConfig.pulseRadius) {
      hint='Go back left to P and let the ring fill first'
    }
  } else if (runner===2) {
    task=f.breached?'Plant the beacon':'Cross the green gate'
    hint='Go below the patrol, then turn up toward the gate'
    if (f.remaining && !f.breached) hint='Cross P now! Your shadow will unlock the pink gate'
    if (f.breached) hint='Reach SITE · Hold Space for 2 s'
    if (onSite) {
      task=f.cancelled?'Plant cancelled':f.planted?'Planting':'Plant the beacon'
      hint=f.cancelled?'Hold Space again for 2 s':'Releasing Space cancels the plant'
    } else if (f.cancelled) {
      hint='Plant cancelled · Return to SITE'
    } else if (f.open && !f.remaining && !f.breached) {
      task='You missed the gate'
      hint='R to retry sooner or Z to hold P longer'
    }
  }
  if (runner && hunting && !onSite) {
    task='Guard on you!'
    hint=f.diverted ? 'Keep moving!' : 'Let your shadow draw the patrol'
  }
  if (failed) {
    task=caught?'Caught by the patrol':'Time expired'
    if (!f.diverted && runner) hint='Let the cyan shadow enter the cone first'
    else if (runner===2 && f.breached) hint='Head straight to SITE and plant immediately'
    else if (runner===1) hint='Charge P, then move right to KEY'
  } else if (runner===2 && f.plantGuard) {
    task=f.cancelled?'Plant cancelled':f.planted?'SECOND GUARD! Keep planting':'Second guard closing in'
    hint=f.planted?'SECOND GUARD! Hold Space until the ring fills':
      f.cancelled?'Second guard closing in · Return to SITE':'Alarm raised · Return to SITE and finish planting'
  }
  return {task,hint,state,failed,hunting,onSite}
}

// Precompute a short example with the actual patrol and recording rules.
// The white runner takes the lower route while the cyan recording draws the lock.
export function baitDemo() {
  const demo=new SiteGame()
  for(let tick=0;tick<146 && demo.round===1;tick++) {
    demo.step(tick<46 ? {x:1,y:0} : tick<88 ? {x:0,y:-1} : {x:-1,y:0})
  }
  for(let tick=0;tick<3*HZ;tick++) {
    demo.step(tick<34 ? {x:0,y:1} : tick<138 ? {x:1,y:0} : {x:0,y:0})
  }
  return demo
}
