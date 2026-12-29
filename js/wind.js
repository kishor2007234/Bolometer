/**
 * Desert Wind Simulation system.
 * Remains inactive on Level 1 so players can learn core mechanics first,
 * then activates directional wind forces, streaking sand particles, and
 * atmospheric erosion haze in later stages.
 */
export class DesertWind {
  constructor() {
    this.enabled = false;
    this.baseStrength = 0;   // px/s drift force on player
    this.angle = 0.12;       // radians (blowing eastward by default)
    this.currentVx = 0;
    this.currentVy = 0;
    this.gust = 0;
    this.time = 0;
    this.grains = Array.from({ length: 65 }, () => ({
      x: Math.random() * 1000,
      y: Math.random() * 620,
      len: 10 + Math.random() * 18,
      speedMult: 0.7 + Math.random() * 0.7,
      alpha: 0.12 + Math.random() * 0.24,
    }));
  }

  configure(levelId) {
    if (levelId <= 1) {
      // Initially inactive so players can learn core mechanics
      this.enabled = false;
      this.baseStrength = 0;
      this.currentVx = 0;
      this.currentVy = 0;
      this.gust = 0;
    } else if (levelId === 2) {
      this.enabled = true;
      this.baseStrength = 42;
      this.angle = 0.14;
    } else {
      this.enabled = true;
      this.baseStrength = 72;
      this.angle = -0.18;
    }
  }

  update(dt, width, height) {
    this.time += dt;
    if (!this.enabled) {
      this.currentVx = 0;
      this.currentVy = 0;
      this.gust = 0;
      return;
    }

    // Smooth pulsing desert gusts
    this.gust = 0.55 + Math.sin(this.time * 0.65) * 0.35 + Math.sin(this.time * 1.9) * 0.1;
    const speed = this.baseStrength * this.gust;
    const shiftAngle = this.angle + Math.sin(this.time * 0.25) * 0.12;

    this.currentVx = Math.cos(shiftAngle) * speed;
    this.currentVy = Math.sin(shiftAngle) * speed;

    // Move streaking sand grains
    const grainScale = 5.2;
    for (const g of this.grains) {
      g.x += this.currentVx * grainScale * g.speedMult * dt;
      g.y += this.currentVy * grainScale * g.speedMult * dt;
      if (g.x > width + 30) g.x = -25;
      if (g.x < -30) g.x = width + 25;
      if (g.y > height + 30) g.y = -25;
      if (g.y < -30) g.y = height + 25;
    }
  }

  applyToPlayer(player, dt) {
    if (!this.enabled) return;
    player.x += this.currentVx * dt;
    player.y += this.currentVy * dt;
  }
}
