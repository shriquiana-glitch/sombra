import { HZ, LIMIT, near } from './game'
import { CHARGE, PLANT, type SiteFrame, SiteGame, site } from './site'
import type { Cue } from './sound'

export function siteEffect(before:SiteFrame,after:SiteFrame) {
  let shake=0
  let cue:Cue|undefined
  const target=after.guard.target
  if (after.planted===PLANT) {
    cue='win'
    shake=6
  } else if (target!==null && target!==before.guard.target) {
    const live=target===after.actors.length-1
    cue=live?'alert':'scan'
    shake=live?8:3
  } else if (!before.open && after.open) cue='gate'
  else if (after.charge===CHARGE && before.charge<CHARGE) cue='cross'
  else if (after.charge===1) cue='pad'
  else if (after.tagged!==before.tagged) {
    cue='tag'
    shake=4
  } else if (after.planted && (after.planted===1 || after.planted%15===0)) {
    cue=after.planted>=PLANT-HZ?'urgent':'charge'
    if (cue==='urgent') shake=2
  } else if (!after.planted && before.planted) cue='rewind'
  else if (after.tick>=LIMIT-3*HZ && after.tick%HZ===0) cue='tick'
  return {cue,shake}
}


export function sitePrompt(game: SiteGame) {
  const f = game.current
  const runner = game.round-1
  const hunting = f.guard.target===runner
  const onSite = runner===2 && near(f.actors[runner],site.plant,52)
  const caught = game.phase==='caught'
  const failed = caught || game.phase==='timeout'
  const state = hunting ? 'Spotted!' : f.guard.recovery ? 'Recovering' :
    f.guard.target===null ? 'Patrol' : 'Chasing shadow '+(f.guard.target+1)

  let task = 'Draw the patrol away'
  let hint = 'Enter the orange cone, then run up and left to BAIT'
  if (runner===0 && hunting) {
    task='Run to BAIT!'
    hint='Stay inside the cyan ring until your shadow saves'
  } else if (runner===1) {
    task='Charge the green switch'
    hint='Take the lower route. Stop on P for one second'
    if (f.remaining) {
      task='Gate open! Go right to KEY'
      hint='Reach the pink square before the green ring runs out'
    } else if (f.charge) {
      task='Stay on P'
      hint='Wait for the green ring to fill'
    } else if (f.actors[1].x>site.pulse.x+36) {
      hint='Go back left to P and let the ring fill first'
    }
  } else if (runner===2) {
    task=f.breached?'Plant the beacon':'Cross the green gate'
    hint='Go below the patrol, then turn up toward the gate'
    if (f.remaining && !f.breached) hint='Cross P now! Your shadow will unlock the pink gate'
    if (f.breached) hint='Run to SITE and hold Space for two seconds'
    if (onSite) {
      task=f.planted?'Planting · Keep holding Space':'Hold Space to plant'
      hint='Stay in the gold ring until the countdown ends'
    } else if (f.open && !f.remaining && !f.breached) {
      task='You missed the gate'
      hint='R to retry sooner or Z to hold P longer'
    }
  }
  if (runner && !f.diverted && hunting) hint='Let the cyan shadow get spotted first'
  if (failed) {
    task=caught?'Caught by the patrol':'Time expired'
    if (!f.diverted && runner) hint='Let the cyan shadow enter the cone first'
    else if (runner===2 && f.breached) hint='Head straight to SITE and plant immediately'
    else if (runner===1) hint='Charge P, then move right to KEY'
  }
  return {task,hint,state,failed,hunting,onSite}
}
