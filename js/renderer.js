import { BAND_META } from './sensor.js';

/**
 * Canvas 2D renderer with DPR scaling and virtual-world framing.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize(worldW, worldH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pad = 28;
    const scaleX = (w - pad * 2) / worldW;
    const scaleY = (h - pad * 2) / worldH;
    this.scale = Math.max(0.2, Math.min(scaleX, scaleY));
    this.offsetX = (w - worldW * this.scale) * 0.5;
    this.offsetY = (h - worldH * this.scale) * 0.5;
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  render(sim) {
    const ctx = this.ctx;
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;

    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // Arena background
    ctx.fillStyle = '#0c1320';
    ctx.fillRect(0, 0, sim.width, sim.height);

    // Thermal grid
    ctx.strokeStyle = 'rgba(92, 130, 175, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= sim.width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, sim.height);
      ctx.stroke();
    }
    for (let y = 0; y <= sim.height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(sim.width, y);
      ctx.stroke();
    }

    // World border
    ctx.strokeStyle = 'rgba(56, 232, 214, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, sim.width, sim.height);

    // Sensor aperture cone
    this._drawAperture(ctx, sim);

    // Occlusion rays (debug or subtle active)
    this._drawRays(ctx, sim);

    // Obstacles & moving shutters
    for (const o of sim.obstacles) {
      ctx.fillStyle = '#192334';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = 'rgba(148, 178, 212, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }

    for (const s of sim.shutters) {
      ctx.fillStyle = '#251d33';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = 'rgba(255, 174, 52, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
    }

    // Glyphs
    for (const g of sim.glyphs) {
      this._drawGlyph(ctx, g, sim.sensor.band);
    }

    // Particles
    const bandColor = BAND_META[sim.sensor.band].color;
    for (const p of sim.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = bandColor;
      ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 + (1 - alpha) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Player bolometer probe
    this._drawPlayer(ctx, sim.player, bandColor);

    // Debug overlay
    if (sim.debug) {
      this._drawDebug(ctx, sim);
    }

    ctx.restore();
  }

  _drawAperture(ctx, sim) {
    const p = sim.player;
    const s = sim.sensor;
    const bandColor = BAND_META[s.band].color;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.arc(p.x, p.y, s.maxRange, p.aimAngle - s.apertureHalfAngle, p.aimAngle + s.apertureHalfAngle);
    ctx.closePath();

    const grad = ctx.createRadialGradient(p.x, p.y, 12, p.x, p.y, s.maxRange);
    grad.addColorStop(0, p.scanning ? 'rgba(56, 232, 214, 0.24)' : 'rgba(56, 232, 214, 0.11)');
    grad.addColorStop(1, 'rgba(56, 232, 214, 0)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = p.scanning ? bandColor : 'rgba(148, 178, 212, 0.22)';
    ctx.lineWidth = p.scanning ? 1.8 : 1;
    ctx.stroke();
    ctx.restore();
  }

  _drawRays(ctx, sim) {
    for (const r of sim.sensor.rays) {
      if (!sim.debug && !(r.inCone && !r.occluded && r.bandMatch && !r.locked)) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      if (r.occluded) {
        ctx.strokeStyle = 'rgba(255, 91, 110, 0.28)';
        ctx.setLineDash([4, 6]);
      } else if (r.inCone && r.bandMatch) {
        ctx.strokeStyle = 'rgba(56, 232, 214, 0.45)';
      } else {
        ctx.strokeStyle = 'rgba(142, 164, 192, 0.16)';
      }
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawGlyph(ctx, g, activeBand) {
    const meta = BAND_META[g.band];
    const pulse = 1 + (g.currentOutput - g.baseOutput) * 0.28;
    const isMatch = g.band === activeBand;

    // Thermal aura
    const auraR = g.r * (2.6 * pulse);
    const grad = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, auraR);
    grad.addColorStop(0, g.locked ? 'rgba(56, 232, 214, 0.35)' : `${meta.color}44`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(g.x, g.y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Base disk
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fillStyle = g.locked ? 'rgba(56, 232, 214, 0.2)' : 'rgba(12, 19, 32, 0.92)';
    ctx.fill();
    ctx.strokeStyle = g.locked ? '#38e8d6' : meta.color;
    ctx.lineWidth = isMatch || g.locked ? 2.5 : 1.5;
    ctx.stroke();

    // Lock progress arc
    if (g.lockProgress > 0 && !g.locked) {
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * g.lockProgress);
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Symbol
    ctx.fillStyle = g.locked ? '#e6fffb' : meta.color;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.symbol, g.x, g.y + 1);

    // Band label
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillStyle = g.locked ? '#38e8d6' : 'rgba(230, 238, 248, 0.72)';
    ctx.fillText(g.locked ? 'LOCKED' : `BAND ${meta.name}`, g.x, g.y + g.r + 16);
  }

  _drawPlayer(ctx, player, bandColor) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);

    // Probe body
    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fillStyle = '#0f1828';
    ctx.fill();
    ctx.strokeStyle = player.scanning ? '#ffffff' : bandColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Aperture lens wedge
    ctx.beginPath();
    ctx.moveTo(player.r - 4, -7);
    ctx.lineTo(player.r + 8, 0);
    ctx.lineTo(player.r - 4, 7);
    ctx.closePath();
    ctx.fillStyle = bandColor;
    ctx.fill();

    ctx.restore();
  }

  _drawDebug(ctx, sim) {
    ctx.save();
    ctx.strokeStyle = '#38e8d6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sim.player.x, sim.player.y, sim.player.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e6eef8';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      `POS(${Math.round(sim.player.x)}, ${Math.round(sim.player.y)})  FLUX:${sim.sensor.flux.toFixed(1)}  TEMP:${sim.sensor.temperature.toFixed(1)}K`,
      14,
      20
    );
    ctx.restore();
  }
}
