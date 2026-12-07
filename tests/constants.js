'use strict';
// Copied by hand from app/game.js (an IIFE that needs `window`, so it cannot be required).
// Update here if the tuning values in app/game.js change.
const C = {
  CANVAS_WIDTH: 480, CANVAS_HEIGHT: 640, GROUND_HEIGHT: 80,
  MAX_DT: 0.05, GRAVITY: 1500, FLAP_VELOCITY: 430, PIPE_SPEED: 160,
  CLOUD_COUNT: 3, CLOUD_MIN_WIDTH: 64, CLOUD_MAX_WIDTH: 128,
  CLOUD_MIN_HEIGHT: 24, CLOUD_MAX_HEIGHT: 40, CLOUD_MIN_Y: 20, CLOUD_MAX_Y: 300,
  CLOUD_RESPAWN_OFFSET: 40, CLOUD_MIN_GAP: 48, CLOUD_MAX_TRIES: 30,
  PIPE_GAP_HEIGHT: 170, PIPE_SPACING: 240, MAX_GAP_DELTA: 140,
  PIPE_WIDTH: 64, PIPE_CAP_HEIGHT: 24, PIPE_CAP_OVERHANG: 4, GAP_EDGE_MARGIN: 60,
  CLOUD_SPEED_FRACTION: 0.4, HITBOX_MARGIN: 6, GHOST_START_X: 120, GHOST_WIDTH: 48,
};
// Test-only (not in game.js; excluded from the drift test): px tolerance for spacing checks on
// floating-point Cloud coordinates. Scrolling with `x -= speed * dt` can drift an exact minGap
// placement by ~1e-14 px. Drawing rounds x to whole pixels, so this is invisible.
C.SPACING_EPSILON = 1e-6;
C.GROUND_Y = C.CANVAS_HEIGHT - C.GROUND_HEIGHT;

// Same option objects game.js passes to logic.js.
C.GAP_OPTS = {
  canvasHeight: C.CANVAS_HEIGHT, groundHeight: C.GROUND_HEIGHT, gapEdgeMargin: C.GAP_EDGE_MARGIN,
  gapHeight: C.PIPE_GAP_HEIGHT, maxGapDelta: C.MAX_GAP_DELTA,
};
C.PIPE_OPTS = {
  groundY: C.GROUND_Y, pipeWidth: C.PIPE_WIDTH, capHeight: C.PIPE_CAP_HEIGHT, capOverhang: C.PIPE_CAP_OVERHANG,
};
C.CLOUD_OPTS = {
  canvasWidth: C.CANVAS_WIDTH, minW: C.CLOUD_MIN_WIDTH, maxW: C.CLOUD_MAX_WIDTH,
  minH: C.CLOUD_MIN_HEIGHT, maxH: C.CLOUD_MAX_HEIGHT, minY: C.CLOUD_MIN_Y, maxY: C.CLOUD_MAX_Y,
  minGap: C.CLOUD_MIN_GAP, maxTries: C.CLOUD_MAX_TRIES, respawnOffset: C.CLOUD_RESPAWN_OFFSET,
};

// Deterministic PRNG so failures are reproducible.
C.mulberry32 = function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

C.L = require(require('node:path').join(__dirname, '..', 'app', 'logic.js'));
module.exports = C;
