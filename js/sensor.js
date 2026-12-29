import { clamp, isLineOccluded } from './collision.js';

export const BAND_META = [
  { name: 'α', color: '#38e8d6', label: 'BAND α' },
  { name: 'β', color: '#ffae34', label: 'BAND β' },
  { name: 'γ', color: '#c084fc', label: 'BAND γ' },
];

/**
 * Bolometer sensor mechanics:
 * Computes radiant thermal flux from visible glyphs using distance falloff,
 * aperture cone alignment, obstacle occlusion, and spectral band matching.
 */
export class BolometerSensor {
  constructor() {
    this.ambientTemp = 295; // Kelvin
    this.maxTemp = 420;     // Overheat trip threshold
    this.temperature = this.ambientTemp;
    this.peakTemp = this.ambientTemp;
    this.flux = 0;          // W/m² equivalent
    this.band = 0;          // 0=alpha, 1=beta, 2=gamma
    this.apertureHalfAngle = 0.42; // radians (~48° full cone)
    this.maxRange = 360;
    this.activeTarget = null;
    this.rays = [];         // Debug / render telemetry
  }

  reset(ambientTemp = 295) {
    this.ambientTemp = ambientTemp;
    this.temperature = ambientTemp;
    this.peakTemp = ambientTemp;
    this.flux = 0;
    this.activeTarget = null;
    this.rays = [];
  }

  setBand(index) {
    this.band = clamp(index, 0, BAND_META.length - 1);
  }

  update(dt, player, glyphs, obstacles, isScanning) {
    let totalFlux = 0;
    let bestTarget = null;
    let bestSignal = 0;
    this.rays = [];

    for (const glyph of glyphs) {
      const dx = glyph.x - player.x;
      const dy = glyph.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > this.maxRange) continue;

      const angleToGlyph = Math.atan2(dy, dx);
      let angleDiff = angleToGlyph - player.aimAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      const occluded = isLineOccluded(player.x, player.y, glyph.x, glyph.y, obstacles);
      const inCone = Math.abs(angleDiff) <= this.apertureHalfAngle;

      // Soft inverse-distance thermal falloff
      const distNorm = Math.max(dist / 110, 0.55);
      const emitterFlux = (glyph.currentOutput * 120) / (distNorm * distNorm);

      // Ambient heat contribution even outside cone (if not occluded)
      const bandMatch = glyph.band === this.band ? 1.0 : 0.18;
      const directionalFactor = inCone ? 1.0 : 0.25;
      const occlusionFactor = occluded ? 0.08 : 1.0;

      const received = emitterFlux * directionalFactor * occlusionFactor * (inCone ? bandMatch : 0.5);
      totalFlux += received;

      this.rays.push({
        x1: player.x,
        y1: player.y,
        x2: glyph.x,
        y2: glyph.y,
        occluded,
        inCone,
        bandMatch: glyph.band === this.band,
        locked: glyph.locked,
      });

      if (!glyph.locked && !occluded && inCone && glyph.band === this.band) {
        const signal = received;
        if (signal > bestSignal) {
          bestSignal = signal;
          bestTarget = glyph;
        }
      }
    }

    this.flux = totalFlux;
    this.activeTarget = bestTarget;

    // Thermal core dynamics: heats from flux + active scanning, cools toward ambient
    const cooling = (this.temperature - this.ambientTemp) * 0.65;
    const heating = totalFlux * 0.24 + (isScanning ? 14 : 0);
    this.temperature = clamp(this.temperature + (heating - cooling) * dt, this.ambientTemp, this.maxTemp + 5);
    if (this.temperature > this.peakTemp) this.peakTemp = this.temperature;

    // Advance lock progress on the focused glyph
    for (const glyph of glyphs) {
      if (glyph.locked) continue;
      if (isScanning && glyph === bestTarget && this.flux > 20) {
        const lockRate = clamp(bestSignal / 95, 0.35, 1.15);
        glyph.lockProgress = clamp(glyph.lockProgress + lockRate * dt, 0, 1);
        if (glyph.lockProgress >= 1) {
          glyph.locked = true;
          glyph.lockFlash = 1.0;
        }
      } else {
        glyph.lockProgress = Math.max(0, glyph.lockProgress - 0.18 * dt);
      }
    }

    return {
      overheated: this.temperature >= this.maxTemp,
      lockedTarget: bestTarget,
    };
  }
}
