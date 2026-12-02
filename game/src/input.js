// Gravity Harvest — keyboard and mouse input, read once per frame.
// Arrow keys / WASD thrust, Space or mouse click fires the pulse,
// Enter starts or restarts, P pauses, M mutes.
export class InputState {
  constructor(canvas) {
    this.thrustX = 0;
    this.thrustY = 0;
    this.pulsePressed = false;
    this.startPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.pressedKeys = new Set();
    this.canvas = canvas;
    this.attachKeyboardListeners();
    this.attachMouseListeners();
  }

  attachKeyboardListeners() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.pressedKeys.add(event.key.toLowerCase());
      if (event.key === ' ' || event.key.toLowerCase() === 'j') this.pulsePressed = true;
      if (event.key === 'Enter') this.startPressed = true;
      if (event.key.toLowerCase() === 'p') this.pausePressed = true;
      if (event.key.toLowerCase() === 'm') this.mutePressed = true;
      this.recomputeThrustDirection();
    });
    window.addEventListener('keyup', (event) => {
      this.pressedKeys.delete(event.key.toLowerCase());
      this.recomputeThrustDirection();
    });
    window.addEventListener('blur', () => {
      this.pressedKeys.clear();
      this.recomputeThrustDirection();
    });
  }

  attachMouseListeners() {
    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * 800;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      this.mouseDown = true;
      if (event.button === 0) this.pulsePressed = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  recomputeThrustDirection() {
    const keys = this.pressedKeys;
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    this.thrustX = x;
    this.thrustY = y;
  }

  isThrusting() {
    return this.thrustX !== 0 || this.thrustY !== 0;
  }

  consumePulsePress() {
    const was = this.pulsePressed;
    this.pulsePressed = false;
    return was;
  }

  consumeStartPress() {
    const was = this.startPressed;
    this.startPressed = false;
    return was;
  }

  consumePausePress() {
    const was = this.pausePressed;
    this.pausePressed = false;
    return was;
  }

  consumeMutePress() {
    const was = this.mutePressed;
    this.mutePressed = false;
    return was;
  }
}
