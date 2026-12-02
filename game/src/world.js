// Gravity Harvest — the world: ship, star gravity, cores, meteors, waves.
// Owns every entity, its motion, collisions, scoring and the reason a run ends.
import { GAME_CONFIG, pointsForCore, meteorsForWave, meteorSpeedForWave } from './config.js';

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class GameWorld {
  constructor() {
    this.resetWorld();
  }

  resetWorld() {
    this.score = 0;
    this.bestScore = 0;
    this.lives = GAME_CONFIG.startingLives;
    this.wave = 1;
    this.coresCollectedThisWave = 0;
    this.comboMultiplier = 1;
    this.comboTimerSeconds = 0;
    this.pulseCooldownLeft = 0;
    this.invulnerableLeft = 0;
    this.waveBannerLeft = 0;
    this.deathReason = '';
    this.lastDeathReason = '';
    this.particles = [];
    this.floatingTexts = [];
    this.pulseRings = [];
    this.cores = [];
    this.meteors = [];
    this.ship = {
      x: GAME_CONFIG.starX,
      y: GAME_CONFIG.starY + 260,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
    };
    this.spawnCoresForWave();
    this.spawnMeteorsForWave();
  }

  spawnCoresForWave() {
    // Keep a field of cores on screen at all times; hot ones orbit the star.
    while (this.cores.length < 7) this.cores.push(this.makeCore());
  }

  makeCore() {
    const hot = Math.random() < 0.35;
    let x;
    let y;
    if (hot) {
      const angle = randomInRange(0, Math.PI * 2);
      const radius = randomInRange(GAME_CONFIG.starKillRadius + 40, GAME_CONFIG.hotRingRadius);
      x = GAME_CONFIG.starX + Math.cos(angle) * radius;
      y = GAME_CONFIG.starY + Math.sin(angle) * radius;
    } else {
      x = randomInRange(90, GAME_CONFIG.viewWidth - 90);
      y = randomInRange(90, GAME_CONFIG.viewHeight - 90);
      if (distanceBetween({ x, y }, { x: GAME_CONFIG.starX, y: GAME_CONFIG.starY }) < 220) {
        x = 120;
        y = 120;
      }
    }
    return {
      x,
      y,
      vx: randomInRange(-18, 18),
      vy: randomInRange(-18, 18),
      radius: GAME_CONFIG.coreRadius,
      hot,
      pulse: randomInRange(0, Math.PI * 2),
      spin: randomInRange(0.5, 1.5),
    };
  }

  spawnMeteorsForWave() {
    const count = meteorsForWave(this.wave);
    const speed = meteorSpeedForWave(this.wave);
    while (this.meteors.length < count) this.meteors.push(this.makeMeteor(speed));
  }

  makeMeteor(speed) {
    // Meteors enter from a random edge, aimed roughly across the arena.
    const side = Math.floor(randomInRange(0, 4));
    let x = 0;
    let y = 0;
    if (side === 0) { x = randomInRange(0, GAME_CONFIG.viewWidth); y = -30; }
    if (side === 1) { x = GAME_CONFIG.viewWidth + 30; y = randomInRange(0, GAME_CONFIG.viewHeight); }
    if (side === 2) { x = randomInRange(0, GAME_CONFIG.viewWidth); y = GAME_CONFIG.viewHeight + 30; }
    if (side === 3) { x = -30; y = randomInRange(0, GAME_CONFIG.viewHeight); }
    const targetX = randomInRange(200, GAME_CONFIG.viewWidth - 200);
    const targetY = randomInRange(150, GAME_CONFIG.viewHeight - 150);
    const angle = Math.atan2(targetY - y, targetX - x);
    const actualSpeed = speed * randomInRange(0.7, 1.3);
    return {
      x,
      y,
      vx: Math.cos(angle) * actualSpeed,
      vy: Math.sin(angle) * actualSpeed,
      radius: randomInRange(GAME_CONFIG.meteorMinRadius, GAME_CONFIG.meteorMaxRadius),
      rotation: randomInRange(0, Math.PI * 2),
      spinSpeed: randomInRange(-1.2, 1.2),
      craggy: [0.75, 1, 0.85, 1.1, 0.8, 1.05, 0.9, 1].map((v) => v * randomInRange(0.9, 1.1)),
    };
  }

  applyGravityToBody(body, dt) {
    const dx = GAME_CONFIG.starX - body.x;
    const dy = GAME_CONFIG.starY - body.y;
    const distSq = Math.max(dx * dx + dy * dy, 3600);
    const dist = Math.sqrt(distSq);
    const pull = GAME_CONFIG.gravityStrength / distSq;
    body.vx += (dx / dist) * pull * dt;
    body.vy += (dy / dist) * pull * dt;
  }

  updateShip(thrustX, thrustY, dt) {
    const ship = this.ship;
    if (thrustX !== 0 || thrustY !== 0) {
      ship.vx += thrustX * GAME_CONFIG.shipThrust * dt;
      ship.vy += thrustY * GAME_CONFIG.shipThrust * dt;
      ship.angle = Math.atan2(thrustY, thrustX);
    }
    this.applyGravityToBody(ship, dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > GAME_CONFIG.shipMaxSpeed) {
      ship.vx = (ship.vx / speed) * GAME_CONFIG.shipMaxSpeed;
      ship.vy = (ship.vy / speed) * GAME_CONFIG.shipMaxSpeed;
    }
    ship.vx *= GAME_CONFIG.shipDrag;
    ship.vy *= GAME_CONFIG.shipDrag;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Soft walls: bounce off the arena edge so the ship never leaves play.
    if (ship.x < 24) { ship.x = 24; ship.vx = Math.abs(ship.vx) * 0.6; }
    if (ship.x > GAME_CONFIG.viewWidth - 24) { ship.x = GAME_CONFIG.viewWidth - 24; ship.vx = -Math.abs(ship.vx) * 0.6; }
    if (ship.y < 24) { ship.y = 24; ship.vy = Math.abs(ship.vy) * 0.6; }
    if (ship.y > GAME_CONFIG.viewHeight - 24) { ship.y = GAME_CONFIG.viewHeight - 24; ship.vy = -Math.abs(ship.vy) * 0.6; }
  }

  firePulse() {
    if (this.pulseCooldownLeft > 0) return false;
    this.pulseCooldownLeft = GAME_CONFIG.pulseCooldownSeconds;
    this.pulseRings.push({ x: this.ship.x, y: this.ship.y, radius: 20, alpha: 1 });
    for (const meteor of this.meteors) {
      const dx = meteor.x - this.ship.x;
      const dy = meteor.y - this.ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < GAME_CONFIG.pulseRadius + meteor.radius && dist > 1) {
        const push = GAME_CONFIG.pulsePush * (1 - dist / (GAME_CONFIG.pulseRadius + 60));
        meteor.vx += (dx / dist) * push;
        meteor.vy += (dy / dist) * push;
      }
    }
    // A pulse is a panic button: it costs the whole combo.
    this.comboMultiplier = 1;
    this.comboTimerSeconds = 0;
    return true;
  }

  collectCore(core) {
    const isHot = core.hot;
    const gained = pointsForCore(isHot, this.comboMultiplier);
    this.score += gained;
    this.bestScore = Math.max(this.bestScore, this.score);
    this.floatingTexts.push({
      x: core.x,
      y: core.y - 14,
      text: `+${gained}${isHot ? ' 炽热!' : ''}`,
      life: 1,
      hot: isHot,
    });
    this.spawnBurst(core.x, core.y, isHot ? '#ffb347' : '#4de3ff', 12);
    this.coresCollectedThisWave += 1;
    // Chain cores quickly and the multiplier climbs, up to x8.
    this.comboMultiplier = Math.min(this.comboMultiplier + (isHot ? 2 : 1), GAME_CONFIG.comboMaxMultiplier);
    this.comboTimerSeconds = GAME_CONFIG.comboWindowSeconds;
    return { gained, isHot };
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = randomInRange(0, Math.PI * 2);
      const speed = randomInRange(40, 180);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randomInRange(0.4, 0.9),
        maxLife: 0.9,
        color,
        size: randomInRange(2, 5),
      });
    }
  }

  spawnCrashBurst(x, y) {
    this.spawnBurst(x, y, '#ff5d5d', 26);
    this.spawnBurst(x, y, '#ffb347', 14);
  }

  // Returns 'meteor' | 'star' | null: what, if anything, killed the ship.
  checkShipHazards() {
    if (this.invulnerableLeft > 0) return null;
    const starDist = distanceBetween(this.ship, { x: GAME_CONFIG.starX, y: GAME_CONFIG.starY });
    if (starDist < GAME_CONFIG.starKillRadius + GAME_CONFIG.shipRadius * 0.5) return 'star';
    for (const meteor of this.meteors) {
      if (distanceBetween(this.ship, meteor) < meteor.radius + GAME_CONFIG.shipRadius * 0.7) return 'meteor';
    }
    return null;
  }

  loseLife(reason) {
    this.lives -= 1;
    this.comboMultiplier = 1;
    this.comboTimerSeconds = 0;
    this.invulnerableLeft = GAME_CONFIG.invulnerableSeconds;
    this.lastDeathReason = reason === 'star'
      ? '坠入星核！离恒星太近了'
      : '撞上陨石！';
    this.deathReason = this.lastDeathReason;
    this.spawnCrashBurst(this.ship.x, this.ship.y);
    // Shove the ship back toward open space so the next hit is not instant.
    const dx = this.ship.x - GAME_CONFIG.starX;
    const dy = this.ship.y - GAME_CONFIG.starY;
    const dist = Math.max(Math.hypot(dx, dy), 1);
    this.ship.x = GAME_CONFIG.starX + (dx / dist) * 300;
    this.ship.y = GAME_CONFIG.starY + (dy / dist) * 300;
    this.ship.vx = 0;
    this.ship.vy = 0;
  }

  advanceWaveIfCleared() {
    if (this.coresCollectedThisWave < GAME_CONFIG.coresToClearWave) return false;
    this.wave += 1;
    this.coresCollectedThisWave = 0;
    this.waveBannerLeft = GAME_CONFIG.waveBannerSeconds;
    this.spawnMeteorsForWave();
    return true;
  }

  updatePlaying(thrustX, thrustY, wantPulse, dt, sound) {
    this.updateShip(thrustX, thrustY, dt);
    if (wantPulse && this.firePulse()) sound.playPulseSound();

    if (this.comboTimerSeconds > 0) {
      this.comboTimerSeconds -= dt;
      if (this.comboTimerSeconds <= 0) this.comboMultiplier = 1;
    }
    if (this.pulseCooldownLeft > 0) this.pulseCooldownLeft -= dt;
    if (this.invulnerableLeft > 0) this.invulnerableLeft -= dt;
    if (this.waveBannerLeft > 0) this.waveBannerLeft -= dt;

    for (const core of this.cores) {
      core.pulse += dt * core.spin * 3;
      this.applyGravityToBody(core, dt * 0.35);
      core.x += core.vx * dt;
      core.y += core.vy * dt;
      if (core.x < 20 || core.x > GAME_CONFIG.viewWidth - 20) core.vx *= -1;
      if (core.y < 20 || core.y > GAME_CONFIG.viewHeight - 20) core.vy *= -1;
    }
    for (const meteor of this.meteors) {
      meteor.rotation += meteor.spinSpeed * dt;
      meteor.x += meteor.vx * dt;
      meteor.y += meteor.vy * dt;
      // Meteors that drift off-screen wrap to a fresh edge entry.
      if (meteor.x < -60 || meteor.x > GAME_CONFIG.viewWidth + 60 || meteor.y < -60 || meteor.y > GAME_CONFIG.viewHeight + 60) {
        Object.assign(meteor, this.makeMeteor(meteorSpeedForWave(this.wave)));
      }
    }

    // Collect cores.
    for (let i = this.cores.length - 1; i >= 0; i--) {
      const core = this.cores[i];
      if (distanceBetween(this.ship, core) < GAME_CONFIG.shipRadius + core.radius + 6) {
        const result = this.collectCore(core);
        if (result.isHot) sound.playHotCollectSound(this.comboMultiplier);
        else sound.playCollectSound(this.comboMultiplier);
        this.cores.splice(i, 1);
      }
    }
    this.spawnCoresForWave();

    const hazard = this.checkShipHazards();
    if (hazard) {
      this.loseLife(hazard);
      sound.playCrashSound();
    }

    if (this.advanceWaveIfCleared()) {
      sound.playWaveClearSound();
      this.floatingTexts.push({
        x: GAME_CONFIG.starX,
        y: 150,
        text: `第 ${this.wave} 波来袭！`,
        life: 1.6,
        hot: false,
      });
    }

    this.updateParticlesAndTexts(dt);
    return hazard;
  }

  updateParticlesAndTexts(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y -= 34 * dt;
      t.life -= dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const r = this.pulseRings[i];
      r.radius += 520 * dt;
      r.alpha -= dt * 1.8;
      if (r.alpha <= 0) this.pulseRings.splice(i, 1);
    }
  }
}
