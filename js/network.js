import { clamp, isLineOccluded } from './collision.js';

export const NodeStates = Object.freeze({
  IDLE: 'IDLE',
  CHARGING: 'CHARGING',
  ACTIVE: 'ACTIVE',
  OVERLOADED: 'OVERLOADED',
});

/**
 * Core Bolometer Network System.
 * Manages two-node paired radiant sensors connected by conductive rails,
 * accurate heat detection with line-of-sight occlusion, and charge transfer.
 */
export class BolometerNetwork {
  constructor() {
    this.nodes = [];
    this.rails = [];
    this.pulses = []; // Animated energy packets traveling along rails
  }

  loadFromLevel(networkDef) {
    this.nodes = [];
    this.rails = [];
    this.pulses = [];

    if (!networkDef) return;

    this.nodes = (networkDef.nodes || []).map((n, i) => ({
      ...n,
      r: n.r || 18,
      charge: 0,           // 0..1
      heatFlux: 0,         // Current radiant flux received
      state: NodeStates.IDLE,
      aimAngle: n.aimAngle ?? (i === 0 ? 0 : Math.PI),
      beamHalfAngle: 0.48, // ~55° directional cone
      beamRange: 340,
      alignedCount: 0,     // Number of heat sources inside beam
      pulseTimer: 0,
    }));
    this.selectedNodeId = null;

    this.rails = (networkDef.rails || []).map((r) => ({
      from: r.from,
      to: r.to,
      flow: 0,             // -1..1 direction & magnitude
      occupants: [r.from, r.to],
      conflict: false,     // True if two identically charged nodes share this rail
      conflictReason: '',
    }));
  }

  /**
   * Returns discrete charge tier (0..4) for identical-charge restriction checks.
   */
  getChargeTier(node) {
    return Math.round(Math.min(1, node.charge) * 4);
  }

  /**
   * Restriction: prevents two identically charged nodes (non-zero) from touching the same rail.
   */
  canShareRail(a, b) {
    if (!a || !b) return true;
    const tierA = this.getChargeTier(a);
    const tierB = this.getChargeTier(b);
    if (tierA === 0 && tierB === 0) return true;
    return Math.abs(a.charge - b.charge) >= 0.12 || tierA !== tierB;
  }

  getRailOccupancy(rail) {
    return rail.occupants.map((id) => this.getNode(id)).filter(Boolean);
  }

  getRailAt(x, y, maxDist = 14) {
    for (const rail of this.rails) {
      const a = this.getNode(rail.from);
      const b = this.getNode(rail.to);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy || 1;
      const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / lenSq, 0, 1);
      const px = a.x + t * dx;
      const py = a.y + t * dy;
      if (Math.hypot(x - px, y - py) <= maxDist) return rail;
    }
    return null;
  }

  getNode(id) {
    return this.nodes.find((n) => n.id === id) || null;
  }

  getNodeAt(x, y, pad = 16) {
    return this.nodes.find((n) => Math.hypot(x - n.x, y - n.y) <= n.r + pad) || null;
  }

  aimNodeToward(nodeId, targetX, targetY) {
    const node = this.getNode(nodeId);
    if (!node) return;
    node.aimAngle = Math.atan2(targetY - node.y, targetX - node.x);
  }

  adjustNodeCharge(nodeId, delta) {
    const node = this.getNode(nodeId);
    if (!node) return false;
    node.charge = clamp(node.charge + delta, 0, 1.15);
    return true;
  }

  getNetworkHealth() {
    if (!this.nodes.length) return { valid: true, overloaded: false, activeCount: 0 };
    const overloaded = this.nodes.some((n) => n.state === NodeStates.OVERLOADED);
    const activeCount = this.nodes.filter((n) => n.state === NodeStates.ACTIVE).length;
    return {
      valid: !overloaded,
      overloaded,
      activeCount,
    };
  }

  _isInBeam(node, tx, ty) {
    const dx = tx - node.x;
    const dy = ty - node.y;
    const dist = Math.hypot(dx, dy);
    if (dist > node.beamRange) return false;
    let diff = Math.atan2(dy, dx) - node.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) <= node.beamHalfAngle;
  }

  update(dt, glyphs, heatSources, obstacles, player) {
    // 1. Detect radiant heat at every network node (directional beam alignment matters!)
    for (const node of this.nodes) {
      let flux = 0;
      let aligned = 0;

      // Heat from active glyphs
      for (const g of glyphs) {
        const dx = g.x - node.x;
        const dy = g.y - node.y;
        const dist = Math.hypot(dx, dy);
        if (dist > node.beamRange) continue;
        if (isLineOccluded(node.x, node.y, g.x, g.y, obstacles)) continue;
        const inBeam = this._isInBeam(node, g.x, g.y);
        if (inBeam) aligned += 1;
        const alignFactor = inBeam ? 1.0 : 0.14;
        const falloff = Math.max(dist / 100, 0.7);
        flux += ((g.currentOutput * (g.locked ? 56 : 36)) / (falloff * falloff)) * alignFactor;
      }

      // Heat from hidden court fissures / heat sources
      for (const hs of heatSources) {
        const dx = hs.x - node.x;
        const dy = hs.y - node.y;
        const dist = Math.hypot(dx, dy);
        if (dist > node.beamRange) continue;
        if (isLineOccluded(node.x, node.y, hs.x, hs.y, obstacles)) continue;
        const inBeam = this._isInBeam(node, hs.x, hs.y);
        if (inBeam) aligned += 1;
        const alignFactor = inBeam ? 1.0 : 0.1;
        const falloff = Math.max(dist / 90, 0.75);
        flux += ((hs.strength * 58) / (falloff * falloff)) * alignFactor;
      }

      node.alignedCount = aligned;

      // Direct boost when player actively scans near the node
      if (player.scanning && Math.hypot(player.x - node.x, player.y - node.y) <= 170) {
        flux += 38;
      }

      node.heatFlux = flux;
      const gain = (flux / 115) * dt;
      const decay = 0.08 * dt;
      node.charge = clamp(node.charge + gain - decay, 0, 1.15);
    }

    // 2. Transfer charge & enforce identical-charge restriction along connected rails
    for (const rail of this.rails) {
      const a = this.getNode(rail.from);
      const b = this.getNode(rail.to);
      if (!a || !b) continue;

      const allowed = this.canShareRail(a, b);
      rail.conflict = !allowed;
      rail.conflictReason = allowed ? '' : 'SAME CHARGE';

      if (rail.conflict) {
        rail.flow = 0;
        continue;
      }

      const diff = a.charge - b.charge;
      const transferRate = 0.45;
      const transfer = diff * transferRate * dt;
      a.charge = clamp(a.charge - transfer, 0, 1.15);
      b.charge = clamp(b.charge + transfer, 0, 1.15);
      rail.flow = clamp(diff * 2.2, -1, 1);

      // Spawn traveling visual packets when rail is conducting
      if (Math.abs(rail.flow) > 0.12 && Math.random() < Math.abs(rail.flow) * 0.25) {
        this.pulses.push({
          from: rail.flow > 0 ? a : b,
          to: rail.flow > 0 ? b : a,
          t: 0,
          speed: 0.9 + Math.abs(rail.flow) * 0.7,
        });
      }
    }

    // 3. Update sensor node states
    for (const node of this.nodes) {
      if (node.charge >= 1.05) {
        node.state = NodeStates.OVERLOADED;
      } else if (node.charge >= 0.68) {
        node.state = NodeStates.ACTIVE;
      } else if (node.charge > 0.08 || node.heatFlux > 18) {
        node.state = NodeStates.CHARGING;
      } else {
        node.state = NodeStates.IDLE;
      }
    }

    // 4. Advance rail energy packets
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.t += p.speed * dt;
      if (p.t >= 1) this.pulses.splice(i, 1);
    }
  }
}
