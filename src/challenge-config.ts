import { HZ } from './game'

export const challengeConfig = {
  runTicks:10*HZ,
  runnerSpeed:180/HZ,
  sight:380,
  halfAngle:.87,
  diversionBoundaryX:395,
  baitRadius:40,
  pulseRadius:36,
  keyRadius:35,
  plantRadius:52,
  returnTolerance:3,
  doorAlignmentTolerance:31,
  doorApproachOffset:24,
  lateDoorCorridor:62,
  patrolStep:3,
  chargeTicks:HZ,
  plantTicks:2*HZ,
  plantWarningTicks:HZ,
  runWarningTicks:2*HZ,
  runCueLeadTicks:3*HZ,
  gateWindowTicks:78,
  catchRadius:29,
  firstTagRecoveryTicks:48,
  secondTagRecoveryTicks:72,
  chaseSpeed:3.8,
  returnSpeed:3,
  patrolSpeed:1.1,
  plantGuardSpeed:.9,
  gateWarningTicks:24,
  medals:{goldTicks:900,silverTicks:1020,bronzeTicks:1200}
} as const

export type Medal = 'bronze'|'silver'|'gold'
export type MedalTarget = {medal:Medal;ticks:number;personal?:boolean}

export function medalForTicks(ticks:number):Medal|null {
  if (ticks<=challengeConfig.medals.goldTicks) return 'gold'
  if (ticks<=challengeConfig.medals.silverTicks) return 'silver'
  if (ticks<=challengeConfig.medals.bronzeTicks) return 'bronze'
  return null
}

export function nextMedalTarget(ticks:number):MedalTarget {
  if (ticks<=challengeConfig.medals.goldTicks) return {medal:'gold',ticks:challengeConfig.medals.goldTicks}
  if (ticks<=challengeConfig.medals.silverTicks) return {medal:'silver',ticks:challengeConfig.medals.silverTicks}
  return {medal:'bronze',ticks:challengeConfig.medals.bronzeTicks}
}

export function nextTargetAfterMedal(medal:Medal|null,ticks:number):MedalTarget {
  if (medal==='gold') return {medal:'gold',ticks:Math.max(1,ticks-1),personal:true}
  if (medal==='silver') return {medal:'gold',ticks:challengeConfig.medals.goldTicks}
  if (medal==='bronze') return {medal:'silver',ticks:challengeConfig.medals.silverTicks}
  return {medal:'bronze',ticks:challengeConfig.medals.bronzeTicks}
}