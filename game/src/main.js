// Gravity Harvest — the game loop and the state machine.
// States: title -> playing -> paused -> gameover -> playing (instant restart).
// One rule to learn: collect cores, dodge meteors, stay out of the star.
import { GAME_CONFIG } from './config.js';
import { GameWorld } from './world.js';
import { GameRenderer } from './render.js';
import { InputState } from './input.js';
import { SoundSynth } from './audio.js';
import { readShotPreset, applyShotPreset, isShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const world = new GameWorld();
const renderer = new GameRenderer(canvas);
const input = new InputState(canvas);
const sound = new SoundSynth();

let gameState = 'title';
let lastFrameTime = performance.now();
let deathSlowLeft = 0;
let announcedStatus = '';

const shotPreset = readShotPreset();
if (shotPreset === 'start') {
  gameState = 'title';
} else if (isShotPreset(shotPreset)) {
  applyShotPreset(world, shotPreset);
  gameState = shotPreset === 'end' ? 'gameover' : 'playing';
}

function announceStatus(text) {
  if (text === announcedStatus) return;
  announcedStatus = text;
  statusLine.textContent = text;
}

function startNewRun() {
  const best = world.bestScore;
  world.resetWorld();
  world.bestScore = best;
  gameState = 'playing';
  deathSlowLeft = 0;
  sound.ensureAudioContext();
  sound.startBackgroundMusic();
  announceStatus('游戏开始：收集核心，躲避陨石');
}

function handleTitleInput() {
  if (input.consumeStartPress()) startNewRun();
}

function handlePlayingInput(dt) {
  if (input.consumePausePress()) {
    gameState = 'paused';
    return;
  }
  if (input.consumeMutePress()) sound.toggleMute();
  const wantPulse = input.consumePulsePress();
  const hazard = world.updatePlaying(input.thrustX, input.thrustY, wantPulse, dt, sound);
  if (hazard && world.lives <= 0) {
    gameState = 'dying';
    deathSlowLeft = GAME_CONFIG.deathSlowSeconds;
    sound.playGameOverSound();
    sound.stopBackgroundMusic();
  }
  announceStatus(`得分 ${world.score}，第 ${world.wave} 波，生命 ${world.lives}`);
}

function handleGameOverInput() {
  if (input.consumeStartPress()) startNewRun();
}

function updateGameState(dt) {
  if (gameState === 'title') {
    handleTitleInput();
    renderer.drawStarfieldBackground(dt);
    renderer.drawCentralStar();
    renderer.drawTitleScreen(world.bestScore);
    return;
  }
  if (gameState === 'paused') {
    if (input.consumePausePress()) gameState = 'playing';
    renderer.drawPlayingWorld(world, 0);
    renderer.drawPauseScreen();
    return;
  }
  if (gameState === 'playing') {
    handlePlayingInput(dt);
    if (gameState === 'playing') renderer.drawPlayingWorld(world, dt);
    return;
  }
  if (gameState === 'dying') {
    deathSlowLeft -= dt;
    world.updateParticlesAndTexts(dt);
    renderer.drawPlayingWorld(world, dt);
    if (deathSlowLeft <= 0) {
      gameState = 'gameover';
      announceStatus(`游戏结束，最终得分 ${world.score}`);
    }
    return;
  }
  // gameover
  handleGameOverInput();
  renderer.drawStarfieldBackground(dt);
  renderer.drawCentralStar(false);
  for (const core of world.cores) renderer.drawEnergyCore(core);
  renderer.drawGameOverScreen(world);
}

function runGameLoop(now) {
  const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;
  updateGameState(dt);
  requestAnimationFrame(runGameLoop);
}

function resizeGameCanvas() {
  renderer.resizeCanvasToWindow();
}

window.addEventListener('resize', resizeGameCanvas);
resizeGameCanvas();
// A click anywhere also wakes audio (browsers block sound before a gesture).
window.addEventListener('pointerdown', () => sound.ensureAudioContext(), { once: true });
requestAnimationFrame(runGameLoop);
