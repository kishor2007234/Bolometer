import { clampCircleToWorld, resolveCircleAABB } from './collision.js';
import { LEVELS, WORLD_WIDTH, WORLD_HEIGHT } from './levels.js';
import { BolometerSensor } from './sensor.js';
import { BolometerNetwork } from './network.js';
import { DesertWind } from './wind.js';

/**
 * Core simulation module.
 * Owns world entities, timing, movement, moving shutters, particles,
 * sensor evaluation, and level win/loss triggers.
 */
export class Simulation {
  constructor() {
    this.width = WORLD_WIDTH;
    this.height = WORLD_HEIGHT;
    this.levelIndex = 0;
    this.level = LEVELS[0];
    this.elapsed = 0;
    this.time = 0;
    this.conflictTimer = 0;
    this.failureReason = '';
    this.debug = false;

    this.player = {
      x: 160,
      y: 310,
      vx: 0,
      vy: 0,
      r: 18,
      speed: 250,
      aimAngle: 0,
      scanning: false,
      wasScanning: false,
    };

    this.cursor = {
      x: 320,
      y: 310,
      targetX: 320,
      targetY: 310,
      active: false,
      hoverGlyph: null,
    };

    this.sensor = new BolometerSensor();
    this.network = new BolometerNetwork();
    this.wind = new DesertWind();
    this.glyphs = [];
    this.obstacles = [];
    this.shutters = [];
    this.particles = [];
    this.pulses = []; // Expanding obelisk-etching feedback rings

    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
    this.level = LEVELS[this.levelIndex];
    this.elapsed = 0;
    this.conflictTimer = 0;
    this.failureReason = '';

    this.player.x = this.level.playerSpawn.x;
    this.player.y = this.level.playerSpawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.aimAngle = 0;
    this.player.scanning = false;

    this.sensor.reset(this.level.ambientTemp);
    this.network.loadFromLevel(this.level.network);
    this.wind.configure(this.level.id);

    this.glyphs = this.level.glyphs.map((g, i) => ({
      ...g,
      r: 26,
      phase: i * 1.4,
      currentOutput: g.baseOutput,
      lockProgress: 0,
      locked: false,
      lockFlash: 0,
    }));

    this.obstacles = this.level.obstacles.map((o) => ({ ...o }));
    this.shutters = this.level.shutters.map((s) => ({ ...s }));
    this.heatSources = (this.level.heatSources || []).map((hs, i) => ({
      ...hs,
      id: hs.id || `hs${i + 1}`,
      detectionRange: hs.detectionRange || 260,
      revealProgress: 0,
      discovered: false,
      detectedIntensity: 0,
      detecting: false,
    }));
    this.particles = [];
    this.pulses = [];
    this.cursor.x = this.player.x + 120;
    this.cursor.y = this.player.y;
    this.cursor.targetX = this.cursor.x;
    this.cursor.targetY = this.cursor.y;
    this.cursor.hoverGlyph = null;
  }

  emitPulse(x, y, color, maxRadius = 64, duration = 0.45) {
    this.pulses.push({ x, y, color, maxRadius, life: duration, maxLife: duration });
  }

  getAllOccluders() {
    return this.shutters.length ? [...this.obstacles, ...this.shutters] : this.obstacles;
  }

  update(dt, input, aimWorld) {
    this.time += dt;
    this.elapsed += dt;

    // 1. Move player
    const move = input.getMoveVector();
    const accel = 14;
    this.player.vx += (move.x * this.player.speed - this.player.vx) * Math.min(1, accel * dt);
    this.player.vy += (move.y * this.player.speed - this.player.vy) * Math.min(1, accel * dt);
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;
    this.player.scanning = input.isScanning();

    if (aimWorld) {
      this.cursor.active = true;
      this.cursor.targetX = aimWorld.x;
      this.cursor.targetY = aimWorld.y;
    } else if (Math.hypot(move.x, move.y) > 0.1) {
      this.cursor.active = false;
      this.cursor.targetX = this.player.x + move.x * 130;
      this.cursor.targetY = this.player.y + move.y * 130;
    }

    // Smooth cursor interpolation
    const cursorLerp = Math.min(1, 14 * dt);
    this.cursor.x += (this.cursor.targetX - this.cursor.x) * cursorLerp;
    this.cursor.y += (this.cursor.targetY - this.cursor.y) * cursorLerp;
    this.player.aimAngle = Math.atan2(this.cursor.y - this.player.y, this.cursor.x - this.player.x);

    // Detect hovered glyph node for highlighting & reticle feedback
    this.cursor.hoverGlyph = null;
    for (const g of this.glyphs) {
      if (Math.hypot(this.cursor.x - g.x, this.cursor.y - g.y) <= g.r + 22) {
        this.cursor.hoverGlyph = g;
        break;
      }
    }

    // Emit feedback ring when scan engages
    if (this.player.scanning && !this.player.wasScanning) {
      this.emitPulse(this.player.x, this.player.y, '#38e8d6', 58, 0.38);
    }
    this.player.wasScanning = this.player.scanning;

    // 2. Update moving shutters & desert wind
    for (const s of this.shutters) {
      const offset = Math.sin(this.time * s.speed) * s.amp;
      if (s.axis === 'x') s.x = s.origin + offset;
      else s.y = s.origin + offset;
    }
    this.wind.update(dt, this.width, this.height);
    this.wind.applyToPlayer(this.player, dt);
    this.wind.applyHazards(this.cursor, this.network.nodes, dt);

    // 3. Collision resolution against bounds, obstacles, shutters, and network nodes
    const occluders = this.getAllOccluders();
    for (const rect of occluders) {
      resolveCircleAABB(this.player, rect);
    }
    clampCircleToWorld(this.player, this.width, this.height);

    // Keep network nodes clear of obstacles/bounds & collide player against node sockets
    for (const node of this.network.nodes) {
      for (const rect of occluders) {
        resolveCircleAABB(node, rect);
      }
      clampCircleToWorld(node, this.width, this.height);

      const dx = this.player.x - node.x;
      const dy = this.player.y - node.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.player.r + node.r;
      if (dist > 0.0001 && dist < minDist) {
        const push = minDist - dist;
        this.player.x += (dx / dist) * push;
        this.player.y += (dy / dist) * push;
      }
    }

    // 4. Thermal glyph oscillation & lock flash decay
    for (const g of this.glyphs) {
      g.currentOutput = g.baseOutput + Math.sin(this.time * g.pulseSpeed + g.phase) * g.pulseAmp;
      if (g.lockFlash > 0) g.lockFlash = Math.max(0, g.lockFlash - dt * 1.8);
    }

    // 5. Evaluate bolometer sensor & connected two-node network
    const { overheated, lockedTarget } = this.sensor.update(
      dt,
      this.player,
      this.glyphs,
      occluders,
      this.player.scanning
    );
    const prevConflicts = new Set(this.network.rails.filter((r) => r.conflict).map((r) => `${r.from}-${r.to}`));
    this.network.update(dt, this.glyphs, this.heatSources, occluders, this.player);

    // Immediate visual feedback when a new identical-charge conflict triggers on a rail
    for (const rail of this.network.rails) {
      const key = `${rail.from}-${rail.to}`;
      if (rail.conflict && !prevConflicts.has(key)) {
        const a = this.network.getNode(rail.from);
        const b = this.network.getNode(rail.to);
        if (a && b) {
          this.emitPulse((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#ff5b6e', 78, 0.45);
          this.sound?.playConflict();
        }
      }
    }

    // 5b. Hidden heat source detection via player probe or network node beams
    for (const hs of this.heatSources) {
      let bestIntensity = 0;

      // Player probe cone check
      const pdx = hs.x - this.player.x;
      const pdy = hs.y - this.player.y;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist <= hs.detectionRange) {
        let pDiff = Math.atan2(pdy, pdx) - this.player.aimAngle;
        while (pDiff > Math.PI) pDiff -= Math.PI * 2;
        while (pDiff < -Math.PI) pDiff += Math.PI * 2;
        if (Math.abs(pDiff) <= this.sensor.apertureHalfAngle + 0.1) {
          const factor = 1 - pDist / hs.detectionRange;
          bestIntensity = Math.max(bestIntensity, hs.strength * (0.45 + factor * 0.75));
        }
      }

      // Network node directional beam check
      for (const node of this.network.nodes) {
        const ndx = hs.x - node.x;
        const ndy = hs.y - node.y;
        const nDist = Math.hypot(ndx, ndy);
        if (nDist <= node.beamRange && this.network._isInBeam(node, hs.x, hs.y)) {
          const factor = 1 - nDist / node.beamRange;
          bestIntensity = Math.max(bestIntensity, hs.strength * (0.4 + factor * 0.7));
        }
      }

      hs.detectedIntensity = bestIntensity;
      hs.detecting = bestIntensity > 0.05;

      if (!hs.discovered && hs.detecting) {
        const revealRate = this.player.scanning ? 0.95 : 0.55;
        hs.revealProgress = Math.min(1, hs.revealProgress + revealRate * bestIntensity * dt);
        if (hs.revealProgress >= 1) {
          hs.discovered = true;
          this.emitPulse(hs.x, hs.y, '#ffae34', 86, 0.55);
          this.sound?.playHeatMapped();
        }
      }
    }

    // 6. Emit lightweight scan particles
    if (this.player.scanning && lockedTarget && Math.random() < 0.65) {
      const t = Math.random();
      this.particles.push({
        x: lockedTarget.x + (this.player.x - lockedTarget.x) * t + (Math.random() - 0.5) * 14,
        y: lockedTarget.y + (this.player.y - lockedTarget.y) * t + (Math.random() - 0.5) * 14,
        vx: (this.player.x - lockedTarget.x) * 0.6,
        vy: (this.player.y - lockedTarget.y) * 0.6,
        life: 0.45,
        maxLife: 0.45,
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].life -= dt;
      if (this.pulses[i].life <= 0) this.pulses.splice(i, 1);
    }

    // Flash pulse when a glyph completes locking
    for (const g of this.glyphs) {
      if (g.lockFlash > 0.92) {
        this.emitPulse(g.x, g.y, '#38e8d6', 92, 0.55);
        this.sound?.playGlyphLocked();
      }
    }

    const lockedCount = this.glyphs.filter((g) => g.locked).length;
    const allGlyphsLocked = lockedCount === this.glyphs.length;
    const totalHeatSources = this.heatSources.length;
    const mappedHeatSources = this.heatSources.filter((hs) => hs.discovered).length;
    const allHeatMapped = totalHeatSources === 0 || mappedHeatSources === totalHeatSources;

    const health = this.network.getNetworkHealth();
    const hasRailConflict = this.network.rails.some((r) => r.conflict);
    const networkValid = health.valid && !hasRailConflict;

    // Sustained rail conflict / overload triggers failure after 3.5s
    if (!networkValid) {
      this.conflictTimer += dt;
    } else {
      this.conflictTimer = Math.max(0, this.conflictTimer - dt * 1.5);
    }

    let failed = false;
    if (overheated) {
      failed = true;
      this.failureReason = 'Bolometer core overheated. Allow cooling between scans.';
    } else if (this.conflictTimer >= 3.5) {
      failed = true;
      this.failureReason = hasRailConflict
        ? 'Sustained identical-charge rail conflict. Rebalance nodes with Q / E.'
        : 'Bolometer node remained overloaded beyond safety threshold.';
    }

    const allLocked = allGlyphsLocked && allHeatMapped && networkValid;

    return {
      overheated: failed,
      allLocked,
      lockedCount,
      totalGlyphs: this.glyphs.length,
      mappedHeatSources,
      totalHeatSources,
      networkValid,
      failureReason: this.failureReason,
    };
  }
}
