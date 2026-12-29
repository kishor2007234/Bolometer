/**
 * Unified keyboard and pointer input controller.
 * Exposes movement vector, aim world/screen position, scan action, and one-shot events.
 */
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0, down: false, active: false };
    this.actions = {
      onPause: null,
      onDebug: null,
      onBandSelect: null,
    };

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const wasDown = this.keys.has(code);
      this.keys.add(code);

      if (!wasDown) {
        if (code === 'KeyP' || code === 'Escape') this.actions.onPause?.();
        if (code === 'KeyD' && e.shiftKey) this.actions.onDebug?.();
        if (code === 'Digit1') this.actions.onBandSelect?.(0);
        if (code === 'Digit2') this.actions.onBandSelect?.(1);
        if (code === 'Digit3') this.actions.onBandSelect?.(2);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = e.clientX - rect.left;
      this.pointer.y = e.clientY - rect.top;
      this.pointer.active = true;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) this.pointer.down = true;
    });

    window.addEventListener('pointerup', (e) => {
      if (e.button === 0) this.pointer.down = false;
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointer.down = false;
    });
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  isScanning() {
    return this.keys.has('Space') || this.pointer.down;
  }
}
