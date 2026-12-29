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
    name: 'Ancient Discovery',
    ambientTemp: 295,
    playerSpawn: { x: 160, y: 310 },
    glyphs: [
      { id: 'g1', symbol: '☉', x: 520, y: 190, band: 0, baseOutput: 1.0, pulseAmp: 0.18, pulseSpeed: 1.6 },
      { id: 'g2', symbol: '∆', x: 760, y: 420, band: 0, baseOutput: 1.05, pulseAmp: 0.2, pulseSpeed: 1.2 },
    ],
    obstacles: [
      { x: 430, y: 330, w: 46, h: 150, kind: 'obelisk' },
      { x: 640, y: 140, w: 46, h: 140, kind: 'obelisk' },
    ],
    shutters: [],
    platforms: [
      { x: 80, y: 220, w: 170, h: 180 },
      { x: 445, y: 120, w: 150, h: 140 },
      { x: 685, y: 345, w: 155, h: 150 },
    ],
    chambers: [
      { x: 780, y: 60, w: 160, h: 135, label: 'NORTH ALCOVE' },
      { x: 60, y: 455, w: 165, h: 115, label: 'WEST CRYPT' },
    ],
    inscriptions: [
      { x: 290, y: 118, text: 'DRAG NODE TO AIM · SCAN CHAMBERS' },
      { x: 560, y: 525, text: 'TAB SELECT · Q / E CHARGE RAIL' },
      { x: 290, y: 495, text: 'HOLD SPACE / LMB TO LOCK ☉ ∆' },
    ],
    heatSources: [
      { x: 860, y: 120, r: 28, strength: 0.85 },
      { x: 138, y: 515, r: 26, strength: 0.7 },
    ],
    network: {
      nodes: [
        { id: 'n1', x: 320, y: 210, label: 'NODE A1' },
        { id: 'n2', x: 560, y: 390, label: 'NODE B1' },
      ],
      rails: [
        { from: 'n1', to: 'n2' },
      ],
    },
  },
  {
    id: 2,
    name: 'Shifting Sands',
    ambientTemp: 298,
    playerSpawn: { x: 120, y: 500 },
    glyphs: [
      { id: 'g1', symbol: 'Ω', x: 380, y: 140, band: 0, baseOutput: 1.15, pulseAmp: 0.25, pulseSpeed: 1.9 },
      { id: 'g2', symbol: 'Ψ', x: 840, y: 180, band: 1, baseOutput: 1.2, pulseAmp: 0.22, pulseSpeed: 2.1 },
      { id: 'g3', symbol: 'Φ', x: 760, y: 480, band: 1, baseOutput: 1.1, pulseAmp: 0.3, pulseSpeed: 1.5 },
    ],
    obstacles: [
      { x: 280, y: 240, w: 180, h: 42, kind: 'wall' },
      { x: 580, y: 110, w: 44, h: 240, kind: 'obelisk' },
      { x: 540, y: 420, w: 120, h: 42, kind: 'wall' },
    ],
    shutters: [
      { x: 460, y: 250, w: 28, h: 120, axis: 'y', origin: 250, amp: 85, speed: 1.1 },
    ],
    platforms: [
      { x: 65, y: 430, w: 135, h: 135 },
      { x: 310, y: 80, w: 140, h: 120 },
      { x: 770, y: 115, w: 145, h: 130 },
      { x: 690, y: 410, w: 145, h: 140 },
    ],
    chambers: [
      { x: 60, y: 55, w: 150, h: 140, label: 'SUN CHAMBER' },
      { x: 830, y: 420, w: 130, h: 155, label: 'EMBERS' },
      { x: 420, y: 500, w: 115, h: 95, label: 'SOUTH PIT' },
    ],
    inscriptions: [
      { x: 180, y: 360, text: 'WATCH GUST WARNINGS · TIME YOUR LOCK' },
      { x: 440, y: 485, text: 'THREE-NODE INTERCONNECTED RAIL' },
      { x: 700, y: 300, text: 'Φ · BAND β · Ψ' },
    ],
    heatSources: [
      { x: 130, y: 120, r: 30, strength: 0.9 },
      { x: 895, y: 495, r: 26, strength: 0.75 },
      { x: 478, y: 548, r: 24, strength: 0.8 },
    ],
    network: {
      nodes: [
        { id: 'n1', x: 240, y: 165, label: 'NODE A2' },
        { id: 'n2', x: 710, y: 260, label: 'NODE B2' },
        { id: 'n3', x: 340, y: 480, label: 'NODE C2' },
      ],
      rails: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
      ],
    },
  },
  {
    id: 3,
    name: 'Thermal Alignment',
    ambientTemp: 302,
    playerSpawn: { x: 500, y: 310 },
    glyphs: [
      { id: 'g1', symbol: 'λ', x: 150, y: 130, band: 0, baseOutput: 1.2, pulseAmp: 0.3, pulseSpeed: 2.2 },
      { id: 'g2', symbol: '∑', x: 850, y: 130, band: 1, baseOutput: 1.25, pulseAmp: 0.28, pulseSpeed: 2.0 },
      { id: 'g3', symbol: '⊗', x: 850, y: 490, band: 2, baseOutput: 1.2, pulseAmp: 0.35, pulseSpeed: 2.4 },
      { id: 'g4', symbol: '◈', x: 150, y: 490, band: 2, baseOutput: 1.15, pulseAmp: 0.25, pulseSpeed: 1.8 },
    ],
    obstacles: [
      { x: 320, y: 180, w: 38, h: 100, kind: 'obelisk' },
      { x: 642, y: 180, w: 38, h: 100, kind: 'obelisk' },
      { x: 320, y: 340, w: 38, h: 100, kind: 'obelisk' },
      { x: 642, y: 340, w: 38, h: 100, kind: 'obelisk' },
    ],
    shutters: [
      { x: 420, y: 105, w: 160, h: 24, axis: 'x', origin: 420, amp: 120, speed: 1.25 },
      { x: 420, y: 490, w: 160, h: 24, axis: 'x', origin: 420, amp: -120, speed: 1.25 },
    ],
    platforms: [
      { x: 420, y: 230, w: 160, h: 160 },
      { x: 80, y: 65, w: 140, h: 130 },
      { x: 780, y: 65, w: 140, h: 130 },
      { x: 780, y: 425, w: 140, h: 130 },
      { x: 80, y: 425, w: 140, h: 130 },
    ],
    chambers: [
      { x: 60, y: 255, w: 120, h: 110, label: 'WEST VAULT' },
      { x: 820, y: 255, w: 120, h: 110, label: 'EAST VAULT' },
      { x: 440, y: 20, w: 120, h: 72, label: 'NORTH HEARTH' },
      { x: 440, y: 528, w: 120, h: 72, label: 'SOUTH HEARTH' },
    ],
    inscriptions: [
      { x: 500, y: 175, text: 'BRANCHING RAIL · AVOID SAME CHARGE' },
      { x: 500, y: 455, text: 'COORDINATE BEAMS · α · β · γ' },
    ],
    heatSources: [
      { x: 118, y: 310, r: 28, strength: 0.9 },
      { x: 882, y: 310, r: 28, strength: 0.9 },
      { x: 500, y: 56, r: 24, strength: 0.85 },
      { x: 500, y: 564, r: 24, strength: 0.85 },
    ],
    network: {
      nodes: [
        { id: 'n1', x: 250, y: 310, label: 'WEST' },
        { id: 'n2', x: 750, y: 310, label: 'EAST' },
        { id: 'n3', x: 500, y: 155, label: 'NORTH' },
        { id: 'n4', x: 500, y: 465, label: 'SOUTH' },
      ],
      rails: [
        { from: 'n1', to: 'n3' },
        { from: 'n3', to: 'n2' },
        { from: 'n2', to: 'n4' },
        { from: 'n4', to: 'n1' },
        { from: 'n1', to: 'n2' },
      ],
    },
  },
  {
    id: 4,
    name: 'Eroding Monolith',
    ambientTemp: 306,
    playerSpawn: { x: 500, y: 310 },
    glyphs: [
      { id: 'g1', symbol: '⊕', x: 130, y: 110, band: 0, baseOutput: 1.3, pulseAmp: 0.35, pulseSpeed: 2.6 },
      { id: 'g2', symbol: '∇', x: 870, y: 110, band: 1, baseOutput: 1.3, pulseAmp: 0.32, pulseSpeed: 2.8 },
      { id: 'g3', symbol: '⟁', x: 870, y: 510, band: 2, baseOutput: 1.35, pulseAmp: 0.38, pulseSpeed: 2.5 },
      { id: 'g4', symbol: '✶', x: 130, y: 510, band: 1, baseOutput: 1.25, pulseAmp: 0.34, pulseSpeed: 2.9 },
    ],
    obstacles: [
      { x: 260, y: 140, w: 36, h: 110, kind: 'obelisk' },
      { x: 704, y: 140, w: 36, h: 110, kind: 'obelisk' },
      { x: 260, y: 370, w: 36, h: 110, kind: 'obelisk' },
      { x: 704, y: 370, w: 36, h: 110, kind: 'obelisk' },
      { x: 472, y: 215, w: 56, h: 40, kind: 'wall' },
      { x: 472, y: 365, w: 56, h: 40, kind: 'wall' },
    ],
    shutters: [
      { x: 420, y: 92, w: 160, h: 22, axis: 'x', origin: 420, amp: 145, speed: 1.55 },
      { x: 420, y: 506, w: 160, h: 22, axis: 'x', origin: 420, amp: -145, speed: 1.55 },
      { x: 350, y: 270, w: 22, h: 80, axis: 'y', origin: 270, amp: 95, speed: 1.4 },
    ],
    platforms: [
      { x: 440, y: 265, w: 120, h: 90 },
      { x: 65, y: 55, w: 130, h: 115 },
      { x: 805, y: 55, w: 130, h: 115 },
      { x: 805, y: 450, w: 130, h: 115 },
      { x: 65, y: 450, w: 130, h: 115 },
    ],
    chambers: [
      { x: 42, y: 260, w: 108, h: 100, label: 'RIFT W' },
      { x: 850, y: 260, w: 108, h: 100, label: 'RIFT E' },
      { x: 448, y: 18, w: 104, h: 62, label: 'VENT N' },
      { x: 448, y: 540, w: 104, h: 62, label: 'VENT S' },
    ],
    inscriptions: [
      { x: 500, y: 188, text: 'EXTREME WIND · TIGHT WINDOWS' },
      { x: 500, y: 442, text: 'PREVENT RAIL CONFLICTS' },
    ],
    heatSources: [
      { x: 96, y: 310, r: 22, strength: 0.95 },
      { x: 904, y: 310, r: 22, strength: 0.95 },
      { x: 500, y: 49, r: 20, strength: 0.9 },
      { x: 500, y: 571, r: 20, strength: 0.9 },
    ],
    network: {
      nodes: [
        { id: 'n1', x: 200, y: 310, label: 'W-EDGE' },
        { id: 'n2', x: 800, y: 310, label: 'E-EDGE' },
        { id: 'n3', x: 500, y: 145, label: 'N-APEX' },
        { id: 'n4', x: 500, y: 475, label: 'S-APEX' },
      ],
      rails: [
        { from: 'n1', to: 'n3' },
        { from: 'n3', to: 'n2' },
        { from: 'n2', to: 'n4' },
        { from: 'n4', to: 'n1' },
        { from: 'n3', to: 'n4' },
      ],
    },
  },
  {
    id: 5,
    name: 'The Final Inscription',
    ambientTemp: 310,
    playerSpawn: { x: 500, y: 310 },
    glyphs: [
      { id: 'g1', symbol: '☉', x: 115, y: 95, band: 0, baseOutput: 1.35, pulseAmp: 0.36, pulseSpeed: 2.8 },
      { id: 'g2', symbol: 'Ψ', x: 885, y: 95, band: 1, baseOutput: 1.35, pulseAmp: 0.34, pulseSpeed: 2.6 },
      { id: 'g3', symbol: '⊗', x: 885, y: 525, band: 2, baseOutput: 1.4, pulseAmp: 0.38, pulseSpeed: 2.9 },
      { id: 'g4', symbol: '◈', x: 115, y: 525, band: 0, baseOutput: 1.3, pulseAmp: 0.35, pulseSpeed: 2.7 },
      { id: 'g5', symbol: 'Ω', x: 500, y: 310, band: 2, baseOutput: 1.25, pulseAmp: 0.4, pulseSpeed: 3.1 },
    ],
    obstacles: [
      { x: 255, y: 150, w: 36, h: 95, kind: 'obelisk' },
      { x: 709, y: 150, w: 36, h: 95, kind: 'obelisk' },
      { x: 255, y: 375, w: 36, h: 95, kind: 'obelisk' },
      { x: 709, y: 375, w: 36, h: 95, kind: 'obelisk' },
    ],
    shutters: [
      { x: 420, y: 88, w: 160, h: 20, axis: 'x', origin: 420, amp: 150, speed: 1.65 },
      { x: 420, y: 512, w: 160, h: 20, axis: 'x', origin: 420, amp: -150, speed: 1.65 },
      { x: 330, y: 265, w: 20, h: 90, axis: 'y', origin: 265, amp: 105, speed: 1.5 },
      { x: 650, y: 265, w: 20, h: 90, axis: 'y', origin: 265, amp: -105, speed: 1.5 },
    ],
    platforms: [
      { x: 415, y: 225, w: 170, h: 170 },
      { x: 55, y: 45, w: 125, h: 105 },
      { x: 820, y: 45, w: 125, h: 105 },
      { x: 820, y: 470, w: 125, h: 105 },
      { x: 55, y: 470, w: 125, h: 105 },
    ],
    chambers: [
      { x: 36, y: 260, w: 96, h: 100, label: 'CRYPT W' },
      { x: 868, y: 260, w: 96, h: 100, label: 'CRYPT E' },
      { x: 450, y: 14, w: 100, h: 58, label: 'APEX N' },
      { x: 450, y: 548, w: 100, h: 58, label: 'APEX S' },
      { x: 448, y: 258, w: 104, h: 104, label: 'SANCTUM' },
    ],
    inscriptions: [
      { x: 500, y: 196, text: 'THE FINAL INSCRIPTION' },
      { x: 500, y: 432, text: 'MAP · AIM · BALANCE · LOCK' },
    ],
    heatSources: [
      { x: 84, y: 310, r: 22, strength: 1.0 },
      { x: 916, y: 310, r: 22, strength: 1.0 },
      { x: 500, y: 43, r: 20, strength: 0.95 },
      { x: 500, y: 577, r: 20, strength: 0.95 },
      { x: 500, y: 310, r: 24, strength: 0.9 },
    ],
    network: {
      nodes: [
        { id: 'n1', x: 185, y: 310, label: 'W-GATE' },
        { id: 'n2', x: 815, y: 310, label: 'E-GATE' },
        { id: 'n3', x: 500, y: 138, label: 'N-GATE' },
        { id: 'n4', x: 500, y: 482, label: 'S-GATE' },
        { id: 'n5', x: 500, y: 310, label: 'CORE' },
      ],
      rails: [
        { from: 'n1', to: 'n5' },
        { from: 'n2', to: 'n5' },
        { from: 'n3', to: 'n5' },
        { from: 'n4', to: 'n5' },
        { from: 'n1', to: 'n3' },
        { from: 'n2', to: 'n4' },
      ],
    },
  },
];
