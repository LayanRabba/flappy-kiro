'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./constants.js');
const L = C.L;

const MIN_Y = C.GAP_EDGE_MARGIN;
const MAX_Y = C.CANVAS_HEIGHT - C.GROUND_HEIGHT - C.GAP_EDGE_MARGIN - C.PIPE_GAP_HEIGHT;

test('first gap is within bounds over many seeded draws', () => {
  const random = C.mulberry32(1);
  for (let i = 0; i < 5000; i++) {
    const y = L.pickGapY(null, C.GAP_OPTS, random);
    assert.ok(y >= MIN_Y && y <= MAX_Y, `gap ${y} out of [${MIN_Y}, ${MAX_Y}]`);
  }
});

test('each next gap is within MAX_GAP_DELTA of the previous and within bounds', () => {
  for (const seed of [1, 2, 3, 42, 1234]) {
    const random = C.mulberry32(seed);
    let prev = L.pickGapY(null, C.GAP_OPTS, random);
    for (let i = 0; i < 5000; i++) {
      const y = L.pickGapY(prev, C.GAP_OPTS, random);
      assert.ok(Math.abs(y - prev) <= C.MAX_GAP_DELTA, `seed ${seed}: delta ${Math.abs(y - prev)}`);
      assert.ok(y >= MIN_Y && y <= MAX_Y, `seed ${seed}: gap ${y} out of bounds`);
      prev = y;
    }
  }
});

test('extreme random values 0 and ~1 hit the bounds', () => {
  const almostOne = 1 - Number.EPSILON;
  assert.equal(L.pickGapY(null, C.GAP_OPTS, () => 0), MIN_Y);
  assert.ok(Math.abs(L.pickGapY(null, C.GAP_OPTS, () => almostOne) - MAX_Y) < 1e-6);
  // Previous gap near the middle: delta limits apply.
  const mid = 200;
  assert.equal(L.pickGapY(mid, C.GAP_OPTS, () => 0), Math.max(MIN_Y, mid - C.MAX_GAP_DELTA));
  assert.ok(Math.abs(L.pickGapY(mid, C.GAP_OPTS, () => almostOne) - Math.min(MAX_Y, mid + C.MAX_GAP_DELTA)) < 1e-6);
  // Previous gap at each bound: result stays inside the bounds.
  assert.equal(L.pickGapY(MIN_Y, C.GAP_OPTS, () => 0), MIN_Y);
  assert.ok(L.pickGapY(MAX_Y, C.GAP_OPTS, () => almostOne) <= MAX_Y);
});

// Reachability math (T = PIPE_SPACING / PIPE_SPEED = 1.5 s between pipes):
//  - Falling: free fall for T covers 0.5 * g * T^2 = 1687 px >= MAX_GAP_DELTA.
//  - Climbing: one flap rises v^2 / (2g) = 61.6 px and peaks after v / g = 0.287 s.
//    flaps = ceil(140 / 61.6) = 3, so 3 * 0.287 = 0.86 s <= T.
test('MAX_GAP_DELTA is reachable: fall within one pipe interval', () => {
  const t = C.PIPE_SPACING / C.PIPE_SPEED;
  assert.ok(C.MAX_GAP_DELTA <= 0.5 * C.GRAVITY * t * t);
});

test('MAX_GAP_DELTA is reachable: climb with repeated flaps within one pipe interval', () => {
  const t = C.PIPE_SPACING / C.PIPE_SPEED;
  const riseOneFlap = (C.FLAP_VELOCITY ** 2) / (2 * C.GRAVITY);
  const flaps = Math.ceil(C.MAX_GAP_DELTA / riseOneFlap);
  assert.ok(flaps * (C.FLAP_VELOCITY / C.GRAVITY) <= t);
});
