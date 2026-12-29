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
    this.surgeTimer = 9;     // Countdown to next strong gust
    this.warningActive = false;
    this.surgeActive = false;
    this.surgeDuration = 0;
    this.targetAngle = 0.12;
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
      this.warningActive = false;
      this.surgeActive = false;
    } else if (levelId === 2) {
      this.enabled = true;
      this.baseStrength = 44;
      this.angle = 0.14;
      this.targetAngle = 0.14;
      this.surgeTimer = 7.5;
      this.warningActive = false;
      this.surgeActive = false;
    } else if (levelId === 3) {
      this.enabled = true;
      this.baseStrength = 72;
      this.angle = -0.18;
      this.targetAngle = -0.18;
      this.surgeTimer = 6.0;
      this.warningActive = false;
      this.surgeActive = false;
    } else if (levelId === 4) {
      // Stage 4: Eroding Monolith — stronger shifting winds & tighter warning window
      this.enabled = true;
      this.baseStrength = 96;
      this.angle = 0.42;
      this.targetAngle = -0.35;
      this.surgeTimer = 4.2;
      this.warningActive = false;
      this.surgeActive = false;
    } else {
      // Stage 5: The Final Inscription — intense shifting desert storm
      this.enabled = true;
      this.baseStrength = 112;
      this.angle = -0.6;
      this.targetAngle = 0.55;
      this.surgeTimer = 3.5;
      this.warningActive = false;
      this.surgeActive = false;
    }
  }

  update(dt, width, height) {
    this.time += dt;
    if (!this.enabled) {
      this.currentVx = 0;
      this.currentVy = 0;
      this.gust = 0;
      this.warningActive = false;
      this.surgeActive = false;
      return;
    }

    // Wind surge & direction-change cycle
    if (this.surgeActive) {
      this.surgeDuration -= dt;
      if (this.surgeDuration <= 0) {
        this.surgeActive = false;
        this.surgeTimer = 7.0 + Math.random() * 3.5;
        // Shift wind direction for the next cycle
        this.targetAngle = this.angle + (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 0.9);
      }
    } else {
      this.surgeTimer -= dt;
      this.warningActive = this.surgeTimer <= 2.2 && this.surgeTimer > 0;
      if (this.surgeTimer <= 0) {
        this.warningActive = false;
        this.surgeActive = true;
        this.surgeDuration = 2.6;
      }
    }

    // Smoothly rotate wind heading toward targetAngle
    this.angle += (this.targetAngle - this.angle) * Math.min(1, 0.8 * dt);

    // Smooth pulsing desert gusts (+ strong surge spike)
    const baseGust = 0.55 + Math.sin(this.time * 0.65) * 0.3 + Math.sin(this.time * 1.9) * 0.1;
    this.gust = this.surgeActive ? baseGust + 0.95 : baseGust;
    const speed = this.baseStrength * this.gust;

    this.currentVx = Math.cos(this.angle) * speed;
    this.currentVy = Math.sin(this.angle) * speed;

    // Move streaking sand grains
    const grainScale = 5.4;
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

  /**
   * Applies temporary aiming disturbance and slight node drift during active wind surges.
   */
  applyHazards(cursor, nodes, dt) {
    if (!this.enabled || !this.surgeActive) return;

    // Temporary aiming jitter on player's cursor reticle
    cursor.x += Math.sin(this.time * 19) * 1.6;
    cursor.y += Math.cos(this.time * 15) * 1.4;

    // Gently deflect radiant sensor node alignment & position
    for (const n of nodes) {
      n.aimAngle += Math.sin(this.time * 1.7 + n.x) * 0.24 * dt;
      n.x += this.currentVx * 0.08 * dt;
      n.y += this.currentVy * 0.08 * dt;
    }
  }
}
