// Gravity Harvest — tuning constants for the whole game.
// One place for every number a designer would tweak: arena, ship, gravity,
// cores, meteors, waves, scoring and timing.
export const GAME_CONFIG = {
  viewWidth: 1280,
  viewHeight: 800,
  // The star sits at the centre of the arena and pulls everything gently.
  starX: 640,
  starY: 400,
  starRadius: 54,
  starKillRadius: 66,
  gravityStrength: 26000,
  // Hot ring around the star: cores inside it are worth triple.
  hotRingRadius: 190,
  // Ship handling.
  shipRadius: 16,
  shipThrust: 620,
  shipMaxSpeed: 340,
  shipDrag: 0.985,
  shipTurnRate: 7.5,
  // Pulse: a short shockwave that shoves meteors away. Costs combo.
  pulseCooldownSeconds: 3.0,
  pulseRadius: 170,
  pulsePush: 420,
  // Cores.
  coreRadius: 11,
  coreBasePoints: 10,
  hotCoreMultiplier: 3,
  comboWindowSeconds: 4.0,
  comboMaxMultiplier: 8,
  coresToClearWave: 8,
  // Meteors.
  meteorMinRadius: 13,
  meteorMaxRadius: 30,
  meteorBaseSpeed: 70,
  // Lives and pacing.
  startingLives: 3,
  invulnerableSeconds: 2.0,
  waveBannerSeconds: 2.2,
  deathSlowSeconds: 1.1,
};

export function pointsForCore(isHot, comboMultiplier) {
  const base = GAME_CONFIG.coreBasePoints * (isHot ? GAME_CONFIG.hotCoreMultiplier : 1);
  return base * comboMultiplier;
}

export function meteorsForWave(wave) {
  return Math.min(4 + wave * 2, 22);
}

export function meteorSpeedForWave(wave) {
  return GAME_CONFIG.meteorBaseSpeed + wave * 14;
}
