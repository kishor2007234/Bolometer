/**
 * Data-driven level definitions for Glyph Bolometer.
 * Coordinates are defined in a normalized virtual world (1000 x 620)
 * so the renderer scales cleanly to any viewport size.
 */
export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 620;

export const LEVELS = [
  {
    id: 1,
    name: 'Calibration',
    ambientTemp: 295,
    playerSpawn: { x: 160, y: 310 },
    glyphs: [
      { id: 'g1', symbol: '☉', x: 520, y: 190, band: 0, baseOutput: 1.0, pulseAmp: 0.18, pulseSpeed: 1.6 },
      { id: 'g2', symbol: '∆', x: 760, y: 420, band: 0, baseOutput: 1.05, pulseAmp: 0.2, pulseSpeed: 1.2 },
    ],
    obstacles: [
      { x: 430, y: 330, w: 46, h: 150 },
      { x: 640, y: 140, w: 46, h: 140 },
    ],
    shutters: [],
  },
  {
    id: 2,
    name: 'Thermal Shadow',
    ambientTemp: 298,
    playerSpawn: { x: 120, y: 500 },
    glyphs: [
      { id: 'g1', symbol: 'Ω', x: 380, y: 140, band: 0, baseOutput: 1.15, pulseAmp: 0.25, pulseSpeed: 1.9 },
      { id: 'g2', symbol: 'Ψ', x: 840, y: 180, band: 1, baseOutput: 1.2, pulseAmp: 0.22, pulseSpeed: 2.1 },
      { id: 'g3', symbol: 'Φ', x: 760, y: 480, band: 1, baseOutput: 1.1, pulseAmp: 0.3, pulseSpeed: 1.5 },
    ],
    obstacles: [
      { x: 280, y: 240, w: 180, h: 42 },
      { x: 580, y: 110, w: 44, h: 240 },
      { x: 540, y: 420, w: 120, h: 42 },
    ],
    shutters: [
      { x: 460, y: 250, w: 28, h: 120, axis: 'y', origin: 250, amp: 85, speed: 1.1 },
    ],
  },
  {
    id: 3,
    name: 'Harmonic Array',
    ambientTemp: 302,
    playerSpawn: { x: 500, y: 310 },
    glyphs: [
      { id: 'g1', symbol: 'λ', x: 150, y: 130, band: 0, baseOutput: 1.2, pulseAmp: 0.3, pulseSpeed: 2.2 },
      { id: 'g2', symbol: '∑', x: 850, y: 130, band: 1, baseOutput: 1.25, pulseAmp: 0.28, pulseSpeed: 2.0 },
      { id: 'g3', symbol: '⊗', x: 850, y: 490, band: 2, baseOutput: 1.2, pulseAmp: 0.35, pulseSpeed: 2.4 },
      { id: 'g4', symbol: '◈', x: 150, y: 490, band: 2, baseOutput: 1.15, pulseAmp: 0.25, pulseSpeed: 1.8 },
    ],
    obstacles: [
      { x: 320, y: 180, w: 38, h: 100 },
      { x: 642, y: 180, w: 38, h: 100 },
      { x: 320, y: 340, w: 38, h: 100 },
      { x: 642, y: 340, w: 38, h: 100 },
    ],
    shutters: [
      { x: 420, y: 105, w: 160, h: 24, axis: 'x', origin: 420, amp: 120, speed: 1.25 },
      { x: 420, y: 490, w: 160, h: 24, axis: 'x', origin: 420, amp: -120, speed: 1.25 },
    ],
  },
];
