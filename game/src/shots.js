// Gravity Harvest — screenshot presets for ?shot=.
// start: title screen. play: mid-game with score, lives and wave visible.
// hectic: wave 5, many meteors, high combo. end: game over with final score.
// The game reads these only from the URL; normal play never touches them.
import { GAME_CONFIG } from './config.js';

export function readShotPreset() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

export function applyShotPreset(world, preset) {
  if (preset === 'play') {
    world.score = 1240;
    world.bestScore = 1240;
    world.wave = 2;
    world.comboMultiplier = 3;
    world.comboTimerSeconds = 3.2;
    world.coresCollectedThisWave = 5;
    world.ship.x = 880;
    world.ship.y = 300;
    world.ship.vx = -60;
    world.ship.vy = 40;
    world.ship.angle = Math.PI * 0.8;
  }
  if (preset === 'hectic') {
    world.score = 4860;
    world.bestScore = 4860;
    world.wave = 5;
    world.comboMultiplier = 6;
    world.comboTimerSeconds = 2.4;
    world.coresCollectedThisWave = 6;
    world.waveBannerLeft = 2.2;
    world.ship.x = 760;
    world.ship.y = 560;
    world.ship.vx = 120;
    world.ship.vy = -80;
    world.ship.angle = -0.5;
    while (world.meteors.length < 18) {
      world.meteors.push(world.makeMeteor(170));
    }
    for (const meteor of world.meteors) {
      meteor.x = 300 + Math.random() * 680;
      meteor.y = 120 + Math.random() * 480;
    }
  }
  if (preset === 'end') {
    world.score = 5320;
    world.bestScore = 5320;
    world.wave = 4;
    world.lives = 0;
    world.lastDeathReason = '撞上陨石！';
    world.deathReason = world.lastDeathReason;
  }
}

export function isShotPreset(preset) {
  return preset === 'play' || preset === 'hectic' || preset === 'end';
}
