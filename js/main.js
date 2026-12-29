import { GameStates, StateManager } from './stateManager.js';
import { InputManager } from './input.js';
import { Simulation } from './simulation.js';
import { Renderer } from './renderer.js';
import { BAND_META } from './sensor.js';
import { LEVELS } from './levels.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('gameCanvas');
const state = new StateManager(GameStates.MENU);
const input = new InputManager(canvas);
const sim = new Simulation();
const renderer = new Renderer(canvas);
const sound = new SoundEngine();
sim.sound = sound;

// DOM references
const ui = {
  hudTop: document.getElementById('hud-top'),
  hudBottom: document.getElementById('hud-bottom'),
  level: document.getElementById('hud-level'),
  levelName: document.getElementById('hud-level-name'),
  locked: document.getElementById('hud-locked'),
  mapped: document.getElementById('hud-mapped'),
  bearing: document.getElementById('hud-bearing'),
  rail: document.getElementById('hud-rail'),
  wind: document.getElementById('hud-wind'),
  nodes: document.getElementById('hud-nodes'),
  timer: document.getElementById('hud-timer'),
  flux: document.getElementById('hud-flux'),
  barFlux: document.getElementById('bar-flux'),
  temp: document.getElementById('hud-temp'),
  barTemp: document.getElementById('bar-temp'),
  band: document.getElementById('hud-band'),
  bandPills: Array.from(document.querySelectorAll('.band-pill')),
  btnDebug: document.getElementById('btn-debug'),
  overlays: {
    [GameStates.MENU]: document.getElementById('overlay-menu'),
    [GameStates.PAUSED]: document.getElementById('overlay-paused'),
    [GameStates.LEVEL_COMPLETE]: document.getElementById('overlay-level-complete'),
    [GameStates.GAME_OVER]: document.getElementById('overlay-game-over'),
  },
  completeTitle: document.getElementById('complete-title'),
  completeStats: document.getElementById('complete-stats'),
  gameoverStats: document.getElementById('gameover-stats'),
  btnNext: document.getElementById('btn-next'),
};

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function syncBandUI(index) {
  sim.sensor.setBand(index);
  ui.band.textContent = BAND_META[sim.sensor.band].label;
  ui.bandPills.forEach((btn, i) => btn.classList.toggle('active', i === sim.sensor.band));
  sim.emitPulse(sim.player.x, sim.player.y, BAND_META[sim.sensor.band].color, 72, 0.42);
  sound.playBandSwitch(index);
}

function syncOverlays(current) {
  const inGame = current === GameStates.PLAYING || current === GameStates.PAUSED;
  ui.hudTop.classList.toggle('hidden', !inGame);
  ui.hudBottom.classList.toggle('hidden', !inGame);

  Object.entries(ui.overlays).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== current);
  });
}

function updateHUD(status) {
  const lvlNum = String(sim.level.id).padStart(2, '0');
  const totalNum = String(LEVELS.length).padStart(2, '0');
  ui.level.textContent = `${lvlNum} / ${totalNum}`;
  ui.levelName.textContent = sim.level.name;
  ui.locked.textContent = `${status.lockedCount} / ${status.totalGlyphs}`;
  ui.timer.textContent = formatTime(sim.elapsed);

  // Mapped heat sources
  const totalHeat = (sim.heatSources || []).length;
  const mappedHeat = (sim.heatSources || []).filter((hs) => hs.discovered).length;
  ui.mapped.textContent = `${mappedHeat} / ${totalHeat}`;

  // Sensor direction bearing (0–359°)
  const deg = Math.round(((sim.player.aimAngle * 180) / Math.PI + 360) % 360);
  ui.bearing.textContent = `${String(deg).padStart(3, '0')}°`;

  // Rail connection & conflict status
  const health = sim.network.getNetworkHealth();
  const hasConflict = sim.network.rails.some((r) => r.conflict);
  if (hasConflict) {
    ui.rail.textContent = 'CONFLICT';
    ui.rail.className = 'value accent-coral';
  } else if (health.overloaded) {
    ui.rail.textContent = 'OVERLOAD';
    ui.rail.className = 'value accent-coral';
  } else {
    ui.rail.textContent = 'VALID';
    ui.rail.className = 'value accent-cyan';
  }

  // Wind intensity readout
  if (!sim.wind.enabled) {
    ui.wind.textContent = 'CALM';
    ui.wind.className = 'value';
  } else {
    const speed = Math.round(Math.hypot(sim.wind.currentVx, sim.wind.currentVy));
    if (sim.wind.surgeActive) {
      ui.wind.textContent = `${speed} SURGE`;
      ui.wind.className = 'value accent-coral';
    } else if (sim.wind.warningActive) {
      ui.wind.textContent = `${speed} WARN`;
      ui.wind.className = 'value';
    } else {
      ui.wind.textContent = `${speed} kt`;
      ui.wind.className = 'value';
    }
  }

  // Compact node charge summary
  if (sim.network.nodes.length) {
    ui.nodes.textContent = sim.network.nodes
      .map((n, i) => `${i === 0 ? 'A' : 'B'}: ${Math.round(Math.min(115, n.charge * 100))}%`)
      .join(' · ');
  }

  ui.flux.textContent = `${sim.sensor.flux.toFixed(1)} W/m²`;
  ui.barFlux.style.width = `${Math.min(100, (sim.sensor.flux / 180) * 100)}%`;

  const tempNorm = (sim.sensor.temperature - sim.sensor.ambientTemp) / (sim.sensor.maxTemp - sim.sensor.ambientTemp);
  ui.temp.textContent = `${Math.round(sim.sensor.temperature)} K`;
  ui.barTemp.style.width = `${Math.max(0, Math.min(100, tempNorm * 100))}%`;
}

// Strict sequential level unlocking & persistent completion tracking
const STORAGE_KEY = 'glyphBolometerUnlocked';
const COMPLETED_KEY = 'glyphBolometerCompleted';
let unlockedUpTo = Number(localStorage.getItem(STORAGE_KEY) || 0);
if (Number.isNaN(unlockedUpTo) || unlockedUpTo < 0) unlockedUpTo = 0;
unlockedUpTo = Math.min(unlockedUpTo, LEVELS.length - 1);

let completedLevels = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(COMPLETED_KEY) || '[]');
  if (Array.isArray(saved)) completedLevels = new Set(saved);
} catch {
  completedLevels = new Set();
}

const stageSelectEl = document.getElementById('stage-select');

function renderStageSelect() {
  if (!stageSelectEl) return;
  stageSelectEl.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    const btn = document.createElement('button');
    const unlocked = idx <= unlockedUpTo;
    const done = completedLevels.has(lvl.id);
    btn.className = `band-pill${unlocked ? '' : ' locked'}${done ? ' active' : ''}`;
    btn.disabled = !unlocked;
    const prefix = done ? '✓ ' : (unlocked ? '' : '🔒 ');
    btn.textContent = unlocked
      ? `${prefix}${String(lvl.id).padStart(2, '0')} ${lvl.name}`
      : `${prefix}${String(lvl.id).padStart(2, '0')}`;
    btn.title = unlocked ? (done ? `Completed — Replay ${lvl.name}` : `Play ${lvl.name}`) : 'Complete previous stage to unlock';
    if (unlocked) {
      btn.addEventListener('click', () => {
        sound.unlock();
        sim.loadLevel(idx);
        syncBandUI(0);
        state.transition(GameStates.PLAYING);
      });
    }
    stageSelectEl.appendChild(btn);
  });
}

// State transitions
state.onChange((next) => {
  syncOverlays(next);
  if (next === GameStates.MENU) {
    renderStageSelect();
  }
  if (next === GameStates.LEVEL_COMPLETE) {
    // Persist level completion
    completedLevels.add(sim.level.id);
    localStorage.setItem(COMPLETED_KEY, JSON.stringify([...completedLevels]));

    // Unlock ONLY the immediate next stage
    if (sim.levelIndex === unlockedUpTo && unlockedUpTo < LEVELS.length - 1) {
      unlockedUpTo += 1;
      localStorage.setItem(STORAGE_KEY, String(unlockedUpTo));
    }
    const isLast = sim.levelIndex >= LEVELS.length - 1;
    ui.completeTitle.textContent = isLast ? 'ALL STAGES CALIBRATED' : `STAGE ${sim.level.id} CLEARED`;
    ui.completeStats.textContent = `Time: ${formatTime(sim.elapsed)} · Peak Core Temp: ${Math.round(sim.sensor.peakTemp)} K`;
    ui.btnNext.textContent = isLast ? 'Play Again' : 'Next Stage';
  }
});
renderStageSelect();

// Input hooks
input.actions.onPause = () => {
  if (state.is(GameStates.PLAYING)) state.transition(GameStates.PAUSED);
  else if (state.is(GameStates.PAUSED)) state.transition(GameStates.PLAYING);
};

input.actions.onDebug = () => {
  sim.debug = !sim.debug;
  ui.btnDebug.classList.toggle('active', sim.debug);
};

input.actions.onBandSelect = (band) => syncBandUI(band);

// UI button wiring
document.getElementById('btn-start').addEventListener('click', () => {
  sound.unlock();
  sim.loadLevel(0);
  syncBandUI(0);
  state.transition(GameStates.PLAYING);
});
document.getElementById('btn-pause').addEventListener('click', () => input.actions.onPause());
document.getElementById('btn-debug').addEventListener('click', () => input.actions.onDebug());
document.getElementById('btn-resume').addEventListener('click', () => state.transition(GameStates.PLAYING));
document.getElementById('btn-restart').addEventListener('click', () => {
  sim.loadLevel(sim.levelIndex);
  state.transition(GameStates.PLAYING);
});
document.getElementById('btn-menu').addEventListener('click', () => state.transition(GameStates.MENU));
document.getElementById('btn-next').addEventListener('click', () => {
  const nextIdx = sim.levelIndex >= LEVELS.length - 1 ? 0 : sim.levelIndex + 1;
  sim.loadLevel(nextIdx);
  syncBandUI(0);
  state.transition(GameStates.PLAYING);
});
document.getElementById('btn-replay-stage').addEventListener('click', () => {
  sim.loadLevel(sim.levelIndex);
  state.transition(GameStates.PLAYING);
});
document.getElementById('btn-retry').addEventListener('click', () => {
  sim.loadLevel(sim.levelIndex);
  state.transition(GameStates.PLAYING);
});
document.getElementById('btn-gameover-menu').addEventListener('click', () => state.transition(GameStates.MENU));

ui.bandPills.forEach((btn) => {
  btn.addEventListener('click', () => syncBandUI(Number(btn.dataset.band)));
});

// Resize handling
const handleResize = () => renderer.resize(sim.width, sim.height);
window.addEventListener('resize', handleResize);
handleResize();
syncOverlays(state.current);

// Click & drag on a network node to rotate its directional radiant beam
let draggingNodeId = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!state.is(GameStates.PLAYING) || e.button !== 0) return;
  const rect = canvas.getBoundingClientRect();
  const world = renderer.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  const hit = sim.network.getNodeAt(world.x, world.y, 18);
  if (hit) {
    draggingNodeId = hit.id;
    sim.network.selectedNodeId = hit.id;
    sim.emitPulse(hit.x, hit.y, '#ffae34', 52, 0.35);
  }
});

window.addEventListener('pointermove', (e) => {
  if (!draggingNodeId || !state.is(GameStates.PLAYING)) return;
  const rect = canvas.getBoundingClientRect();
  const world = renderer.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  sim.network.aimNodeToward(draggingNodeId, world.x, world.y);
});

window.addEventListener('pointerup', () => {
  draggingNodeId = null;
});

// Strategic node management: Tab (cycle node), Q (discharge), E (boost), R (restart level)
window.addEventListener('keydown', (e) => {
  if (!state.is(GameStates.PLAYING)) return;

  if (e.code === 'Tab') {
    e.preventDefault();
    if (!sim.network.nodes.length) return;
    const idx = sim.network.nodes.findIndex((n) => n.id === sim.network.selectedNodeId);
    const next = sim.network.nodes[(idx + 1) % sim.network.nodes.length];
    sim.network.selectedNodeId = next.id;
    sim.emitPulse(next.x, next.y, '#ffae34', 56, 0.35);
    return;
  }

  if (e.code === 'KeyR') {
    sim.loadLevel(sim.levelIndex);
    return;
  }

  const selId = sim.network.selectedNodeId;
  if (!selId) return;
  if (e.code === 'KeyQ') {
    sim.network.adjustNodeCharge(selId, -0.14);
    const n = sim.network.getNode(selId);
    if (n) sim.emitPulse(n.x, n.y, '#8ea4c0', 44, 0.28);
  } else if (e.code === 'KeyE') {
    sim.network.adjustNodeCharge(selId, 0.14);
    const n = sim.network.getNode(selId);
    if (n) sim.emitPulse(n.x, n.y, '#38e8d6', 50, 0.3);
  }
});

canvas.addEventListener('wheel', (e) => {
  if (!state.is(GameStates.PLAYING)) return;
  const selId = sim.network.selectedNodeId;
  if (!selId) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.08 : -0.08;
  sim.network.adjustNodeCharge(selId, delta);
}, { passive: false });

// Main animation loop
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.is(GameStates.PLAYING)) {
    const aimWorld = input.pointer.active
      ? renderer.screenToWorld(input.pointer.x, input.pointer.y)
      : null;
    const status = sim.update(dt, input, aimWorld);
    sound.updateWind(sim.wind);
    updateHUD(status);

    if (status.overheated) {
      if (ui.gameoverStats && status.failureReason) {
        ui.gameoverStats.textContent = status.failureReason;
      }
      state.transition(GameStates.GAME_OVER);
    } else if (status.allLocked) {
      state.transition(GameStates.LEVEL_COMPLETE);
    }
  }

  renderer.render(sim);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
