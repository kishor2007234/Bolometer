import { BAND_META } from './sensor.js';

/**
 * Canvas 2D renderer for the Sandstone Monolith Court.
 * Features warm desert lighting, cast obelisk shadows, carved stone platforms,
 * dark recessed chambers, mysterious floor inscriptions, hidden heat fissures,
 * and drifting golden dust motes.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dust = Array.from({ length: 34 }, () => ({
      x: Math.random() * 1000,
      y: Math.random() * 620,
      r: 0.8 + Math.random() * 1.8,
      speed: 8 + Math.random() * 16,
      alpha: 0.14 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
    }));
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

    // Warm desert dusk outer frame
    const bgGrad = ctx.createRadialGradient(cw * 0.22, ch * 0.12, 40, cw * 0.5, ch * 0.5, Math.max(cw, ch));
    bgGrad.addColorStop(0, '#2a1d14');
    bgGrad.addColorStop(0.55, '#17110d');
    bgGrad.addColorStop(1, '#0b0807');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // 1. Sandstone court base & carved masonry grid
    this._drawCourtFloor(ctx, sim);

    // 2. Dark recessed chambers
    this._drawChambers(ctx, sim.level.chambers || []);

    // 3. Hidden heat-source fissures inside chambers / shadows
    this._drawHeatSources(ctx, sim.heatSources || [], sim.time);

    // 4. Carved stone platforms
    this._drawPlatforms(ctx, sim.level.platforms || []);

    // 5. Mysterious floor inscriptions
    this._drawInscriptions(ctx, sim.level.inscriptions || [], sim.time);

    // 5b. Bolometer network rails & paired radiant sensor nodes
    this._drawNetwork(ctx, sim.network);

    // 6. Sensor aperture cone & rays
    this._drawAperture(ctx, sim);
    this._drawRays(ctx, sim);

    // 7. Directional desert sun shadows for obelisks, walls & shutters
    this._drawShadows(ctx, sim.obstacles, sim.shutters);

    // 8. Ancient obelisks & monolith walls
    for (const o of sim.obstacles) {
      this._drawObstacle(ctx, o);
    }

    // 9. Moving bronze/stone shutters
    for (const s of sim.shutters) {
      this._drawShutter(ctx, s);
    }

    // 10. Glyphs with interactive node highlighting
    for (const g of sim.glyphs) {
      this._drawGlyph(ctx, g, sim);
    }

    // 10b. Expanding obelisk-etching feedback pulses
    for (const pulse of sim.pulses || []) {
      const progress = 1 - pulse.life / pulse.maxLife;
      const radius = 14 + (pulse.maxRadius - 14) * progress;
      ctx.save();
      ctx.strokeStyle = pulse.color;
      ctx.globalAlpha = (1 - progress) * 0.72;
      ctx.lineWidth = 2.2 - progress * 1.4;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Scan particles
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

    // 12. Player bolometer probe & smooth aiming reticle
    this._drawPlayer(ctx, sim.player, bandColor);
    this._drawReticle(ctx, sim, bandColor);

    // 13. Drifting golden dust motes & warm sunlight haze
    this._drawAtmosphere(ctx, sim);

    // 14. Optional debug overlay
    if (sim.debug) {
      this._drawDebug(ctx, sim);
    }

    ctx.restore();
  }

  _drawCourtFloor(ctx, sim) {
    // Base sandstone slab with warm sunlit upper-left gradient
    const floorGrad = ctx.createLinearGradient(0, 0, sim.width, sim.height);
    floorGrad.addColorStop(0, '#4f3825');
    floorGrad.addColorStop(0.45, '#3b291b');
    floorGrad.addColorStop(1, '#241810');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 0, sim.width, sim.height);

    // Carved flagstone tiling
    const tileW = 80;
    const tileH = 62;
    ctx.strokeStyle = 'rgba(20, 12, 7, 0.42)';
    ctx.lineWidth = 1.2;
    for (let y = 0; y < sim.height; y += tileH) {
      const rowOffset = (Math.floor(y / tileH) % 2) * (tileW * 0.5);
      for (let x = -tileW; x < sim.width + tileW; x += tileW) {
        ctx.strokeRect(x + rowOffset, y, tileW, tileH);
        // Subtle sunlit top bevel on alternating slabs
        ctx.fillStyle = ((x + y) % 160 === 0)
          ? 'rgba(245, 194, 122, 0.045)'
          : 'rgba(12, 7, 4, 0.05)';
        ctx.fillRect(x + rowOffset + 1, y + 1, tileW - 2, tileH - 2);
      }
    }

    // Outer carved court border
    ctx.strokeStyle = 'rgba(222, 168, 96, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, sim.width - 4, sim.height - 4);
    ctx.strokeStyle = 'rgba(255, 214, 148, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, sim.width - 20, sim.height - 20);
  }

  _drawChambers(ctx, chambers) {
    for (const c of chambers) {
      ctx.save();
      // Deep shadowed recess
      const grad = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
      grad.addColorStop(0, '#0a0706');
      grad.addColorStop(1, '#19100b');
      ctx.fillStyle = grad;
      ctx.fillRect(c.x, c.y, c.w, c.h);

      // Thick inner carved rim
      ctx.strokeStyle = 'rgba(210, 152, 86, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.lineWidth = 6;
      ctx.strokeRect(c.x + 4, c.y + 4, c.w - 8, c.h - 8);

      if (c.label) {
        ctx.fillStyle = 'rgba(214, 164, 102, 0.34)';
        ctx.font = '600 9px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(c.label, c.x + 10, c.y + 16);
      }
      ctx.restore();
    }
  }

  _drawHeatSources(ctx, sources, time) {
    for (const hs of sources) {
      const flicker = 0.88 + Math.sin(time * 3.8 + hs.x) * 0.12;
      const reveal = hs.discovered ? 1 : Math.max(0.14, hs.revealProgress || 0);
      const r = hs.r * (hs.discovered ? 2.6 : 1.7 + reveal * 0.8) * flicker;

      // Ambient warm shimmer (faint when hidden, vibrant when mapped)
      const grad = ctx.createRadialGradient(hs.x, hs.y, 2, hs.x, hs.y, r);
      grad.addColorStop(0, `rgba(255, 168, 66, ${(0.45 * hs.strength) * reveal})`);
      grad.addColorStop(0.45, `rgba(232, 92, 34, ${(0.2 * hs.strength) * reveal})`);
      grad.addColorStop(1, 'rgba(232, 92, 34, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hs.x, hs.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Detection / mapping ring
      if (hs.revealProgress > 0 && !hs.discovered) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, hs.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hs.revealProgress);
        ctx.strokeStyle = '#ffae34';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      if (hs.discovered) {
        // Cracked ember core
        ctx.save();
        ctx.strokeStyle = `rgba(255, 198, 96, ${0.85 * flicker})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hs.x - 10, hs.y - 4);
        ctx.lineTo(hs.x - 1, hs.y + 2);
        ctx.lineTo(hs.x + 9, hs.y - 6);
        ctx.moveTo(hs.x - 1, hs.y + 2);
        ctx.lineTo(hs.x + 3, hs.y + 10);
        ctx.stroke();

        // Mapped location ring
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 174, 52, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, hs.r + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Mapped label & intensity readout
        const pct = Math.round((hs.detectedIntensity || hs.strength) * 100);
        ctx.font = '600 9px ui-monospace, monospace';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.fillText(`MAPPED · ${pct}%`, hs.x, hs.y + hs.r + 20);
        ctx.restore();
      }
    }
  }

  _drawPlatforms(ctx, platforms) {
    for (const p of platforms) {
      // Soft drop shadow
      ctx.fillStyle = 'rgba(10, 6, 3, 0.42)';
      ctx.fillRect(p.x + 8, p.y + 10, p.w, p.h);

      // Raised sandstone dais
      const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h);
      grad.addColorStop(0, '#6a4c32');
      grad.addColorStop(1, '#44301f');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Stepped inner frame
      ctx.strokeStyle = 'rgba(250, 206, 138, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

      ctx.strokeStyle = 'rgba(26, 16, 10, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 9, p.y + 9, p.w - 18, p.h - 18);
    }
  }

  _drawInscriptions(ctx, inscriptions, time) {
    const glow = 0.28 + Math.sin(time * 1.1) * 0.06;
    ctx.save();
    ctx.fillStyle = `rgba(242, 198, 128, ${glow})`;
    ctx.font = '600 13px ui-serif, Georgia, serif';
    ctx.textAlign = 'center';
    for (const ins of inscriptions) {
      ctx.fillText(ins.text, ins.x, ins.y);
    }
    ctx.restore();
  }

  _drawNetwork(ctx, network) {
    if (!network || !network.nodes.length) return;

    const stateColors = {
      IDLE: '#7c6b5a',
      CHARGING: '#ffae34',
      ACTIVE: '#38e8d6',
      OVERLOADED: '#ff5b6e',
    };

    const health = network.getNetworkHealth();

    // Conductive copper/stone rails linking paired nodes
    for (const rail of network.rails) {
      const a = network.getNode(rail.from);
      const b = network.getNode(rail.to);
      if (!a || !b) continue;

      ctx.save();
      ctx.strokeStyle = 'rgba(28, 18, 12, 0.72)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const activeFlow = Math.abs(rail.flow) > 0.08;
      const isFault = health.overloaded || rail.conflict;
      ctx.strokeStyle = isFault
        ? 'rgba(255, 91, 110, 0.85)'
        : (activeFlow ? 'rgba(255, 194, 96, 0.68)' : 'rgba(182, 132, 78, 0.35)');
      ctx.lineWidth = isFault ? 4 : 3;
      if (rail.conflict) ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rail occupancy & conflict badge at midpoint
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5 - 10;
      const occ = network.getRailOccupancy(rail).length;
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = rail.conflict ? '#ff5b6e' : 'rgba(246, 224, 186, 0.68)';
      ctx.fillText(
        rail.conflict ? `CONFLICT: ${rail.conflictReason}` : `RAIL [${occ}/2]`,
        mx,
        my
      );
      ctx.restore();
    }

    // Traveling thermal charge packets along rails
    for (const p of network.pulses) {
      const x = p.from.x + (p.to.x - p.from.x) * p.t;
      const y = p.from.y + (p.to.y - p.from.y) * p.t;
      ctx.save();
      ctx.fillStyle = '#ffd166';
      ctx.shadowColor = '#ffae34';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Paired radiant sensor nodes & directional beams
    for (const n of network.nodes) {
      const color = stateColors[n.state] || '#7c6b5a';
      const isSelected = network.selectedNodeId === n.id;

      // Directional beam cone
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.arc(n.x, n.y, n.beamRange, n.aimAngle - n.beamHalfAngle, n.aimAngle + n.beamHalfAngle);
      ctx.closePath();
      const beamGrad = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.beamRange);
      beamGrad.addColorStop(0, n.alignedCount > 0 ? `${color}40` : `${color}22`);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = beamGrad;
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#ffffff' : `${color}55`;
      ctx.lineWidth = isSelected ? 1.6 : 1;
      ctx.stroke();
      ctx.restore();

      ctx.save();

      // Base stone socket
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1410';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#38e8d6' : 'rgba(222, 174, 112, 0.35)';
      ctx.lineWidth = isSelected ? 2.4 : 1.5;
      ctx.stroke();

      // Rotating aim vane pointer on node
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(n.aimAngle);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(n.r - 1, -5);
      ctx.lineTo(n.r + 9, 0);
      ctx.lineTo(n.r - 1, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Charge arc
      if (n.charge > 0.02) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, n.charge));
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }

      // Inner crystal core
      ctx.beginPath();
      ctx.arc(n.x, n.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // 4-pip charge level indicator above node
      const pips = 4;
      const filled = Math.round(Math.min(1, n.charge) * pips);
      for (let i = 0; i < pips; i++) {
        const px = n.x - 13.5 + i * 9;
        const py = n.y - n.r - 12;
        ctx.fillStyle = i < filled ? color : 'rgba(255,255,255,0.16)';
        ctx.fillRect(px - 3, py - 2.5, 6, 5);
      }

      // Node label, charge percentage & state micro-readout
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.fillStyle = n.state === 'OVERLOADED' ? '#ff5b6e' : 'rgba(246, 224, 186, 0.88)';
      ctx.textAlign = 'center';
      const pct = Math.round(Math.min(115, n.charge * 100));
      const lockSuffix = n.alignedCount > 0 ? ` · ${n.alignedCount} HIT` : '';
      ctx.fillText(`${n.label} ${pct}% · ${n.state}${lockSuffix}`, n.x, n.y + n.r + 16);
      if (isSelected) {
        ctx.fillStyle = '#38e8d6';
        ctx.fillText('[Q / E or Scroll: Charge]', n.x, n.y + n.r + 27);
      }
      ctx.restore();
    }
  }

  _drawShadows(ctx, obstacles, shutters) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 3, 0.42)';
    const sx = 24;
    const sy = 20;
    for (const o of [...obstacles, ...shutters]) {
      ctx.beginPath();
      ctx.moveTo(o.x + o.w, o.y);
      ctx.lineTo(o.x + o.w + sx, o.y + sy);
      ctx.lineTo(o.x + o.w + sx, o.y + o.h + sy);
      ctx.lineTo(o.x + sx, o.y + o.h + sy);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawObstacle(ctx, o) {
    const grad = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
    if (o.kind === 'obelisk') {
      grad.addColorStop(0, '#8c643e');
      grad.addColorStop(0.55, '#593d27');
      grad.addColorStop(1, '#312115');
    } else {
      grad.addColorStop(0, '#735335');
      grad.addColorStop(1, '#3c2a1b');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(o.x, o.y, o.w, o.h);

    // Sunlit top/left edge & dark bottom/right edge
    ctx.strokeStyle = 'rgba(255, 214, 148, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.h);
    ctx.lineTo(o.x, o.y);
    ctx.lineTo(o.x + o.w, o.y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(18, 10, 6, 0.72)';
    ctx.beginPath();
    ctx.moveTo(o.x + o.w, o.y);
    ctx.lineTo(o.x + o.w, o.y + o.h);
    ctx.lineTo(o.x, o.y + o.h);
    ctx.stroke();

    // Carved pyramidion cap detail for obelisks
    if (o.kind === 'obelisk') {
      const cx = o.x + o.w * 0.5;
      const cy = o.y + o.h * 0.5;
      ctx.strokeStyle = 'rgba(246, 198, 122, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12);
      ctx.beginPath();
      ctx.moveTo(o.x + 6, o.y + 6);
      ctx.lineTo(cx, cy - Math.min(18, o.h * 0.2));
      ctx.lineTo(o.x + o.w - 6, o.y + 6);
      ctx.stroke();
    }
  }

  _drawShutter(ctx, s) {
    const grad = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h);
    grad.addColorStop(0, '#4e3528');
    grad.addColorStop(1, '#261816');
    ctx.fillStyle = grad;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = 'rgba(255, 174, 52, 0.7)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(s.x, s.y, s.w, s.h);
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
    grad.addColorStop(0, p.scanning ? 'rgba(56, 232, 214, 0.24)' : 'rgba(255, 206, 138, 0.14)');
    grad.addColorStop(1, 'rgba(56, 232, 214, 0)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = p.scanning ? bandColor : 'rgba(255, 214, 148, 0.25)';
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
        ctx.strokeStyle = 'rgba(255, 91, 110, 0.32)';
        ctx.setLineDash([4, 6]);
      } else if (r.inCone && r.bandMatch) {
        ctx.strokeStyle = 'rgba(56, 232, 214, 0.48)';
      } else {
        ctx.strokeStyle = 'rgba(255, 214, 148, 0.16)';
      }
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawGlyph(ctx, g, sim) {
    const meta = BAND_META[g.band];
    const pulse = 1 + (g.currentOutput - g.baseOutput) * 0.28;
    const isMatch = g.band === sim.sensor.band;
    const isHovered = sim.cursor && sim.cursor.hoverGlyph === g;
    const isActiveTarget = sim.sensor.activeTarget === g;

    // Interactive etched corner brackets when hovered or targeted
    if (isHovered || isActiveTarget) {
      const br = g.r + 14 + Math.sin(sim.time * 6) * 2;
      const len = 9;
      ctx.save();
      ctx.strokeStyle = isActiveTarget ? '#38e8d6' : meta.color;
      ctx.lineWidth = 2;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(g.x + sx * br, g.y + sy * (br - len));
          ctx.lineTo(g.x + sx * br, g.y + sy * br);
          ctx.lineTo(g.x + sx * (br - len), g.y + sy * br);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Thermal aura
    const auraR = g.r * (2.6 * pulse);
    const grad = ctx.createRadialGradient(g.x, g.y, 4, g.x, g.y, auraR);
    grad.addColorStop(0, g.locked ? 'rgba(56, 232, 214, 0.38)' : `${meta.color}48`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(g.x, g.y, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Base disk
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fillStyle = g.locked ? 'rgba(22, 48, 46, 0.92)' : 'rgba(24, 16, 12, 0.92)';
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
    ctx.fillStyle = g.locked ? '#38e8d6' : 'rgba(246, 224, 186, 0.8)';
    ctx.fillText(g.locked ? 'LOCKED' : `BAND ${meta.name}`, g.x, g.y + g.r + 16);
  }

  _drawPlayer(ctx, player, bandColor) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.aimAngle);

    ctx.beginPath();
    ctx.arc(0, 0, player.r, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1512';
    ctx.fill();
    ctx.strokeStyle = player.scanning ? '#ffffff' : bandColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(player.r - 4, -7);
    ctx.lineTo(player.r + 8, 0);
    ctx.lineTo(player.r - 4, 7);
    ctx.closePath();
    ctx.fillStyle = bandColor;
    ctx.fill();

    ctx.restore();
  }

  _drawReticle(ctx, sim, bandColor) {
    if (!sim.cursor) return;
    const { x, y, hoverGlyph } = sim.cursor;
    const p = sim.player;

    // Precision aiming guide line from probe to etched reticle
    ctx.save();
    ctx.strokeStyle = p.scanning ? bandColor : 'rgba(255, 214, 148, 0.3)';
    ctx.lineWidth = p.scanning ? 1.5 : 1;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.aimAngle) * (p.r + 10), p.y + Math.sin(p.aimAngle) * (p.r + 10));
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating obelisk-etching reticle ring
    const r = p.scanning ? 14 : 18;
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(sim.time * (p.scanning ? 2.4 : 0.6));
    ctx.strokeStyle = hoverGlyph && hoverGlyph.band !== sim.sensor.band && !hoverGlyph.locked
      ? '#ffae34'
      : bandColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 0.38);
    ctx.moveTo(Math.cos(Math.PI) * r, Math.sin(Math.PI) * r);
    ctx.arc(0, 0, r, Math.PI, Math.PI * 1.38);
    ctx.stroke();
    ctx.restore();

    // Center etched dot
    ctx.fillStyle = bandColor;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Contextual status micro-label
    let tag = '';
    if (hoverGlyph) {
      if (hoverGlyph.locked) tag = 'LOCKED';
      else if (hoverGlyph.band !== sim.sensor.band) tag = `TUNE ${BAND_META[hoverGlyph.band].name}`;
      else if (sim.sensor.activeTarget === hoverGlyph) tag = p.scanning ? 'SCANNING' : 'READY';
      else tag = 'SHADOWED';
    }
    if (tag) {
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillStyle = tag === 'SHADOWED' ? '#ff5b6e' : (tag.startsWith('TUNE') ? '#ffae34' : bandColor);
      ctx.textAlign = 'center';
      ctx.fillText(tag, 0, r + 14);
    }

    ctx.restore();
  }

  _drawAtmosphere(ctx, sim) {
    // Warm golden sunlight wash from upper-left
    const sunGrad = ctx.createRadialGradient(80, 40, 20, 120, 80, 720);
    sunGrad.addColorStop(0, 'rgba(255, 206, 128, 0.14)');
    sunGrad.addColorStop(0.5, 'rgba(240, 162, 74, 0.05)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, sim.width, sim.height);

    // Drifting desert dust motes
    ctx.fillStyle = '#f6d298';
    for (const d of this.dust) {
      const x = (d.x + sim.time * d.speed) % sim.width;
      const y = (d.y + Math.sin(sim.time * 0.7 + d.phase) * 14 + sim.height) % sim.height;
      ctx.globalAlpha = d.alpha;
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Desert wind streaking sand grains & atmospheric erosion haze (inactive on Level 1)
    if (sim.wind && sim.wind.enabled) {
      const wSpeed = Math.hypot(sim.wind.currentVx, sim.wind.currentVy);
      const nx = wSpeed > 0.01 ? sim.wind.currentVx / wSpeed : 1;
      const ny = wSpeed > 0.01 ? sim.wind.currentVy / wSpeed : 0;

      ctx.save();
      ctx.fillStyle = `rgba(218, 168, 102, ${Math.min(0.11, sim.wind.gust * 0.09)})`;
      ctx.fillRect(0, 0, sim.width, sim.height);

      ctx.strokeStyle = 'rgba(246, 212, 152, 0.45)';
      ctx.lineWidth = 1.2;
      for (const g of sim.wind.grains) {
        ctx.globalAlpha = g.alpha * Math.min(1, sim.wind.gust + 0.25);
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(g.x + nx * g.len, g.y + ny * g.len);
        ctx.stroke();
      }

      // Pre-gust visual warning & active surge banner
      if (sim.wind.warningActive || sim.wind.surgeActive) {
        ctx.globalAlpha = 0.92;
        const label = sim.wind.surgeActive
          ? '⚠ WIND SURGE — AIM & NODES DRIFTING'
          : `▲ GUST INCOMING (${sim.wind.surgeTimer.toFixed(1)}s)`;
        ctx.fillStyle = sim.wind.surgeActive ? 'rgba(255, 91, 110, 0.22)' : 'rgba(255, 174, 52, 0.2)';
        ctx.fillRect(sim.width * 0.5 - 165, 14, 330, 26);
        ctx.strokeStyle = sim.wind.surgeActive ? '#ff5b6e' : '#ffae34';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(sim.width * 0.5 - 165, 14, 330, 26);
        ctx.fillStyle = sim.wind.surgeActive ? '#ff9aa6' : '#ffd166';
        ctx.font = '700 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, sim.width * 0.5, 31);
      }
      ctx.restore();
    }
  }

  _drawDebug(ctx, sim) {
    ctx.save();
    ctx.strokeStyle = '#38e8d6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(sim.player.x, sim.player.y, sim.player.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f8e6c8';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      `POS(${Math.round(sim.player.x)}, ${Math.round(sim.player.y)})  FLUX:${sim.sensor.flux.toFixed(1)}  TEMP:${sim.sensor.temperature.toFixed(1)}K`,
      14,
      20
    );
    ctx.restore();
  }
}
