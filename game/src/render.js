// Gravity Harvest — everything drawn on the canvas: the starfield, the star,
// the ship, cores, meteors, particles, the HUD and every screen.
import { GAME_CONFIG } from './config.js';

function buildStarfield(count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.6 + 0.4,
      twinkle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.4,
    });
  }
  return stars;
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.starfield = buildStarfield(140, GAME_CONFIG.viewWidth, GAME_CONFIG.viewHeight);
    this.timeSeconds = 0;
  }

  resizeCanvasToWindow() {
    const scale = Math.min(
      window.innerWidth / GAME_CONFIG.viewWidth,
      window.innerHeight / GAME_CONFIG.viewHeight,
    );
    this.canvas.width = Math.floor(GAME_CONFIG.viewWidth * scale * window.devicePixelRatio);
    this.canvas.height = Math.floor(GAME_CONFIG.viewHeight * scale * window.devicePixelRatio);
    this.ctx.setTransform(this.canvas.width / GAME_CONFIG.viewWidth, 0, 0, this.canvas.height / GAME_CONFIG.viewHeight, 0, 0);
  }

  drawStarfieldBackground(dt) {
    this.timeSeconds += dt;
    const ctx = this.ctx;
    const gradient = ctx.createRadialGradient(640, 400, 60, 640, 400, 900);
    gradient.addColorStop(0, '#1a1440');
    gradient.addColorStop(0.55, '#0b0a24');
    gradient.addColorStop(1, '#05060f');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_CONFIG.viewWidth, GAME_CONFIG.viewHeight);
    for (const star of this.starfield) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(this.timeSeconds * star.speed + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawCentralStar(showLabels = true) {
    const ctx = this.ctx;
    const glow = ctx.createRadialGradient(
      GAME_CONFIG.starX, GAME_CONFIG.starY, 10,
      GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.starRadius + 90,
    );
    glow.addColorStop(0, 'rgba(255, 214, 90, 0.85)');
    glow.addColorStop(0.35, 'rgba(255, 140, 60, 0.35)');
    glow.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.starRadius + 90, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(
      GAME_CONFIG.starX - 12, GAME_CONFIG.starY - 14, 6,
      GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.starRadius,
    );
    body.addColorStop(0, '#fff6c9');
    body.addColorStop(0.55, '#ffc23d');
    body.addColorStop(1, '#ff6a1f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.starRadius, 0, Math.PI * 2);
    ctx.fill();
    // Danger ring: inside this line the star eats the ship.
    ctx.strokeStyle = 'rgba(255, 90, 60, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.starKillRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Hot ring: cores inside it pay triple.
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(GAME_CONFIG.starX, GAME_CONFIG.starY, GAME_CONFIG.hotRingRadius, 0, Math.PI * 2);
    ctx.stroke();
    if (!showLabels) return;
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('炽热圈 x3', GAME_CONFIG.starX, GAME_CONFIG.starY - GAME_CONFIG.hotRingRadius - 10);
  }

  drawShip(ship, invulnerableLeft) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Cyan glow so the ship is readable at a glance, even at speed.
    const shipGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
    shipGlow.addColorStop(0, 'rgba(53, 224, 255, 0.5)');
    shipGlow.addColorStop(1, 'rgba(53, 224, 255, 0)');
    ctx.fillStyle = shipGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.scale(1.3, 1.3);
    if (invulnerableLeft > 0 && Math.floor(this.timeSeconds * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    // Engine flame when thrusting.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 40) {
      const flame = 14 + Math.random() * 10;
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-14 - flame, 0);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
    }
    // The harvester: a bright cyan dart with a gold scoop and white rim.
    ctx.fillStyle = '#35e0ff';
    ctx.strokeStyle = '#eafcff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath();
    ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawEnergyCore(core) {
    const ctx = this.ctx;
    const bob = Math.sin(core.pulse) * 2;
    const radius = core.radius + bob * 0.4;
    ctx.save();
    ctx.translate(core.x, core.y);
    ctx.rotate(core.pulse * 0.4);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, radius + 12);
    glow.addColorStop(0, core.hot ? 'rgba(255, 179, 71, 0.9)' : 'rgba(77, 227, 255, 0.9)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
    ctx.fill();
    // A faceted gem: a rotated square with a bright centre.
    ctx.fillStyle = core.hot ? '#ffb347' : '#4de3ff';
    ctx.strokeStyle = core.hot ? '#fff1c9' : '#e8fbff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.75, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * 0.75, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMeteor(meteor) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(meteor.x, meteor.y);
    ctx.rotate(meteor.rotation);
    ctx.fillStyle = '#8a6f5c';
    ctx.strokeStyle = '#5d4636';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < meteor.craggy.length; i++) {
      const angle = (i / meteor.craggy.length) * Math.PI * 2;
      const r = meteor.radius * meteor.craggy[i];
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Craters make each rock readable at a glance.
    ctx.fillStyle = '#6b5344';
    ctx.beginPath();
    ctx.arc(-meteor.radius * 0.3, -meteor.radius * 0.2, meteor.radius * 0.28, 0, Math.PI * 2);
    ctx.arc(meteor.radius * 0.35, meteor.radius * 0.3, meteor.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Red rim light marks the nearest threat.
    ctx.strokeStyle = 'rgba(255, 80, 60, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, meteor.radius - 1, -0.6, 1.1);
    ctx.stroke();
    ctx.restore();
  }

  drawParticlesAndTexts(world) {
    const ctx = this.ctx;
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const t of world.floatingTexts) {
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.fillStyle = t.hot ? '#ffb347' : '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    for (const ring of world.pulseRings) {
      ctx.globalAlpha = Math.max(0, ring.alpha);
      ctx.strokeStyle = '#35e0ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawHud(world) {
    const ctx = this.ctx;
    // Top bar: score dead centre, lives top-left, wave top-right.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
    ctx.fillRect(0, 0, GAME_CONFIG.viewWidth, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`得分 ${world.score}`, GAME_CONFIG.viewWidth / 2, 42);
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('生命 ', 24, 40);
    for (let i = 0; i < GAME_CONFIG.startingLives; i++) {
      const x = 100 + i * 34;
      ctx.fillStyle = i < world.lives ? '#ff5d7a' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.bezierCurveTo(x - 10, 32, x - 20, 40, x, 52);
      ctx.bezierCurveTo(x + 20, 40, x + 10, 32, x, 44);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd23d';
    ctx.textAlign = 'right';
    ctx.fillText(`第 ${world.wave} 波`, GAME_CONFIG.viewWidth - 24, 40);
    // Progress to the next wave + combo meter under the top bar.
    const progress = world.coresCollectedThisWave / GAME_CONFIG.coresToClearWave;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(24, 74, 220, 10);
    ctx.fillStyle = '#4de3ff';
    ctx.fillRect(24, 74, 220 * progress, 10);
    ctx.fillStyle = '#cfe4ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`核心 ${world.coresCollectedThisWave}/${GAME_CONFIG.coresToClearWave}`, 24, 104);
    if (world.comboMultiplier > 1) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`连击 x${world.comboMultiplier}`, GAME_CONFIG.viewWidth / 2, 96);
      ctx.fillStyle = 'rgba(255,179,71,0.35)';
      ctx.fillRect(GAME_CONFIG.viewWidth / 2 - 60, 104, 120 * (world.comboTimerSeconds / 4), 6);
    }
    const pulseReady = world.pulseCooldownLeft <= 0;
    ctx.fillStyle = pulseReady ? '#35e0ff' : 'rgba(255,255,255,0.35)';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      pulseReady ? '脉冲就绪 [空格/点击]' : `脉冲冷却 ${world.pulseCooldownLeft.toFixed(1)}s`,
      GAME_CONFIG.viewWidth - 24, 104,
    );
    if (world.waveBannerLeft > 0) {
      ctx.globalAlpha = Math.min(1, world.waveBannerLeft);
      ctx.fillStyle = '#ffd23d';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`第 ${world.wave} 波`, GAME_CONFIG.viewWidth / 2, 190);
      ctx.globalAlpha = 1;
    }
  }

  drawCenteredPanel(lines) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
    ctx.fillRect(0, 0, GAME_CONFIG.viewWidth, GAME_CONFIG.viewHeight);
    ctx.textAlign = 'center';
    let y = 250;
    for (const line of lines) {
      ctx.fillStyle = line.color;
      ctx.font = line.font;
      ctx.fillText(line.text, GAME_CONFIG.viewWidth / 2, y);
      y += line.gap;
    }
  }

  drawTitleScreen(bestScore) {
    this.drawCenteredPanel([
      { text: '星核引力', color: '#ffd23d', font: 'bold 84px system-ui, sans-serif', gap: 110 },
      { text: 'GRAVITY HARVEST', color: '#4de3ff', font: 'bold 30px system-ui, sans-serif', gap: 60 },
      { text: '驾驶采集船，收核心、躲陨石、别掉进星核', color: '#ffffff', font: '26px system-ui, sans-serif', gap: 46 },
      { text: '方向键 / WASD 推进 · 空格或点击放脉冲 · 炽热圈内核心 x3 分', color: '#cfe4ff', font: '22px system-ui, sans-serif', gap: 40 },
      { text: '连击不断分数翻倍，脉冲会清零连击 —— 冒险才有高分', color: '#ffb347', font: '22px system-ui, sans-serif', gap: 70 },
      { text: '按 Enter 开始', color: '#ffffff', font: 'bold 30px system-ui, sans-serif', gap: 50 },
      { text: bestScore > 0 ? `最高分 ${bestScore}` : '首次出航，祝好运', color: '#9fb4d8', font: '20px system-ui, sans-serif', gap: 0 },
    ]);
  }

  drawPauseScreen() {
    this.drawCenteredPanel([
      { text: '已暂停', color: '#ffffff', font: 'bold 64px system-ui, sans-serif', gap: 90 },
      { text: '按 P 继续 · 按 M 静音', color: '#cfe4ff', font: '24px system-ui, sans-serif', gap: 0 },
    ]);
  }

  drawGameOverScreen(world) {
    this.drawCenteredPanel([
      { text: 'GAME OVER', color: '#ff5d5d', font: 'bold 72px system-ui, sans-serif', gap: 100 },
      { text: world.lastDeathReason || '飞船失事', color: '#ffb347', font: 'bold 30px system-ui, sans-serif', gap: 60 },
      { text: `最终得分 ${world.score}`, color: '#ffffff', font: 'bold 44px system-ui, sans-serif', gap: 60 },
      { text: `到达第 ${world.wave} 波 · 最高分 ${world.bestScore}`, color: '#cfe4ff', font: '24px system-ui, sans-serif', gap: 70 },
      { text: '按 Enter 立即重开', color: '#4de3ff', font: 'bold 28px system-ui, sans-serif', gap: 0 },
    ]);
  }

  drawPlayingWorld(world, dt) {
    this.drawStarfieldBackground(dt);
    this.drawCentralStar();
    for (const core of world.cores) this.drawEnergyCore(core);
    for (const meteor of world.meteors) this.drawMeteor(meteor);
    this.drawShip(world.ship, world.invulnerableLeft);
    this.drawParticlesAndTexts(world);
    this.drawHud(world);
  }
}
