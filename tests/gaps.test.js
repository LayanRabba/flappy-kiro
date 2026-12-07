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
test('formula check: free fall over one pipe interval covers MAX_GAP_DELTA', () => {
  const t = C.PIPE_SPACING / C.PIPE_SPEED;
  assert.ok(C.MAX_GAP_DELTA <= 0.5 * C.GRAVITY * t * t);
});

test('formula check: flap count times peak time fits one pipe interval', () => {
  const t = C.PIPE_SPACING / C.PIPE_SPEED;
  const riseOneFlap = (C.FLAP_VELOCITY ** 2) / (2 * C.GRAVITY);
  const flaps = Math.ceil(C.MAX_GAP_DELTA / riseOneFlap);
  assert.ok(flaps * (C.FLAP_VELOCITY / C.GRAVITY) <= t);
});

// ---- Flight simulation ----
// Model: hitbox is fixed at x = GHOST_START_X + HITBOX_MARGIN and Pipes scroll left at PIPE_SPEED. The sprite is
// 48 px wide and round(48 * 1567 / 1290) = 58 px tall (as game.js computes on image load), so the hitbox is 36 x 46.
// A run starts at the instant the hitbox's leading edge reaches the previous Pipe's cap, then lasts one
// PIPE_SPACING / PIPE_SPEED. First the hitbox overlaps the previous Pipe in x for (cap width + hitbox width) / speed
// and must stay inside its gap. Then the free window of
// (PIPE_SPACING - (PIPE_WIDTH + 2 * PIPE_CAP_OVERHANG) - hitbox width) / PIPE_SPEED seconds begins, at the end of which the
// hitbox must be fully inside the next gap. Physics order matches game.js: a flap sets vy = -FLAP_VELOCITY, then
// vy += g * dt; y += vy * dt; then Pipes move; then collisions are checked.
const SPRITE_H = Math.round(C.GHOST_WIDTH * 1567 / 1290);
const HB_W = C.GHOST_WIDTH - 2 * C.HITBOX_MARGIN;
const HB_H = SPRITE_H - 2 * C.HITBOX_MARGIN;
const CAP_W = C.PIPE_WIDTH + 2 * C.PIPE_CAP_OVERHANG;
const T_OVERLAP = (CAP_W + HB_W) / C.PIPE_SPEED;
const T_WINDOW = (C.PIPE_SPACING - CAP_W - HB_W) / C.PIPE_SPEED;
const RUN_DURATION = C.PIPE_SPACING / C.PIPE_SPEED;

// Shared controller (identical for every case). The "active gap" is the previous gap while the hitbox overlaps the
// previous Pipe in x, and the next gap afterwards. It flaps when the hitbox bottom sinks below the active gap's
// bottom edge minus CONTROL_MARGIN, unless that flap would peak above the active gap's top edge plus CONTROL_MARGIN.
// So it hovers just above the active gap's bottom edge, and it rises into a higher gap as soon as that gap is active.
// CONTROL_MARGIN is the farthest the hitbox can move in one 60 FPS step (the slower of the two tested frame rates)
// at the fastest speed it can reach by free fall across a whole gap, sqrt(2 * g * (gap height - hitbox height)),
// rounded up. The controller only reacts once per step, so a smaller margin lets a fast fall cross the edge it guards.
const CONTROL_MARGIN = Math.ceil(Math.sqrt(2 * C.GRAVITY * (C.PIPE_GAP_HEIGHT - HB_H)) / 60);
const FLAP_RISE = (C.FLAP_VELOCITY ** 2) / (2 * C.GRAVITY); // px a flap rises from rest (ideal, continuous time)

function shouldFlap(top, activeGapY) {
  const bottomLimit = activeGapY + C.PIPE_GAP_HEIGHT - CONTROL_MARGIN;
  const peakLimit = activeGapY + CONTROL_MARGIN;
  return top + HB_H > bottomLimit && top - FLAP_RISE >= peakLimit;
}

// Flies the hitbox between two Pipes. Returns { endTop, minClearance, flaps } and asserts the run is collision free.
function fly({ prevGapY, nextGapY, startTop, dt }) {
  const hbX = C.GHOST_START_X + C.HITBOX_MARGIN;
  const prevX0 = hbX + HB_W + C.PIPE_CAP_OVERHANG; // previous Pipe x when the run starts
  const nextX0 = prevX0 + C.PIPE_SPACING;
  const steps = Math.round(RUN_DURATION / dt);
  let y = startTop;
  let vy = 0;
  let flaps = 0;
  let minClearance = Infinity;
  for (let step = 0; step < steps; step++) {
    const t = step * dt;
    const prev = { x: prevX0 - C.PIPE_SPEED * t, gapY: prevGapY, gapH: C.PIPE_GAP_HEIGHT, passed: false };
    const overlappingPrev = prev.x + C.PIPE_WIDTH + C.PIPE_CAP_OVERHANG > hbX;
    if (shouldFlap(y, overlappingPrev ? prevGapY : nextGapY)) { vy = -C.FLAP_VELOCITY; flaps += 1; }
    vy += C.GRAVITY * dt;
    y += vy * dt;
    const tNow = (step + 1) * dt;
    const box = { x: hbX, y, w: HB_W, h: HB_H };
    const prevNow = { ...prev, x: prevX0 - C.PIPE_SPEED * tNow };
    const nextNow = { x: nextX0 - C.PIPE_SPEED * tNow, gapY: nextGapY, gapH: C.PIPE_GAP_HEIGHT, passed: false };
    const where = `t=${tNow.toFixed(3)} y=${y.toFixed(1)}`;
    if (step < steps - 1) { // the last step ends exactly touching the next cap, so only check the fit there
      assert.equal(L.isOutOfBounds(box, C.GROUND_Y), false, `left the screen at ${where}`);
      assert.equal(L.isCollidingWithPipe(box, prevNow, C.PIPE_OPTS), false, `hit previous pipe at ${where}`);
      assert.equal(L.isCollidingWithPipe(box, nextNow, C.PIPE_OPTS), false, `hit next pipe at ${where}`);
    }
    for (const pipe of [prevNow, nextNow]) { // vertical clearance to the gap edges while overlapping a Pipe in x
      if (box.x + box.w > pipe.x - C.PIPE_CAP_OVERHANG && box.x < pipe.x + C.PIPE_WIDTH + C.PIPE_CAP_OVERHANG) {
        minClearance = Math.min(minClearance, y - pipe.gapY, pipe.gapY + pipe.gapH - (y + HB_H));
      }
    }
    if (tNow < T_OVERLAP - 1e-9) { // still overlapping the previous Pipe in x
      assert.ok(y >= prevGapY && y + HB_H <= prevGapY + C.PIPE_GAP_HEIGHT, `left previous gap at ${where}`);
    }
  }
  assert.ok(y >= nextGapY && y + HB_H <= nextGapY + C.PIPE_GAP_HEIGHT, `not inside next gap at end: y=${y.toFixed(1)}, gap ${nextGapY}`);
  return { endTop: y, minClearance, flaps };
}

test('hitbox is 36 x 46 and the free window is 0.825 s', () => {
  assert.deepEqual([HB_W, HB_H], [36, 46]);
  assert.ok(Math.abs(T_WINDOW - 0.825) < 1e-9);
});

// 2 directions x 2 start edges x 2 frame rates. Gap positions are real pickGapY bounds: the climb case ends at the
// top bound (GAP_EDGE_MARGIN = 60) and the fall case starts there; the other gap is 140 px lower (200, bound is 330).
const GAP_LOW_Y = C.GAP_EDGE_MARGIN + C.MAX_GAP_DELTA;
const GAP_HIGH_Y = C.GAP_EDGE_MARGIN;
const GAP_H = C.PIPE_GAP_HEIGHT;
const CASES = [];
for (const [fps, dt] of [[60, 1 / 60], [120, 1 / 120]]) {
  CASES.push(
    { name: `flight sim ${fps} FPS: climb ${C.MAX_GAP_DELTA} px from the near (top) edge of the previous gap reaches the next gap`,
      prevGapY: GAP_LOW_Y, nextGapY: GAP_HIGH_Y, startTop: GAP_LOW_Y, dt },
    { name: `flight sim ${fps} FPS: climb ${C.MAX_GAP_DELTA} px from the far (bottom) edge of the previous gap reaches the next gap`,
      prevGapY: GAP_LOW_Y, nextGapY: GAP_HIGH_Y, startTop: GAP_LOW_Y + GAP_H - HB_H, dt },
    { name: `flight sim ${fps} FPS: fall ${C.MAX_GAP_DELTA} px from the near (bottom) edge of the previous gap reaches the next gap`,
      prevGapY: GAP_HIGH_Y, nextGapY: GAP_LOW_Y, startTop: GAP_HIGH_Y + GAP_H - HB_H, dt },
    { name: `flight sim ${fps} FPS: fall ${C.MAX_GAP_DELTA} px from the far (top) edge of the previous gap reaches the next gap`,
      prevGapY: GAP_HIGH_Y, nextGapY: GAP_LOW_Y, startTop: GAP_HIGH_Y, dt },
  );
}
for (const c of CASES) {
  test(c.name, () => {
    assert.ok(Math.min(c.prevGapY, c.nextGapY) >= MIN_Y && Math.max(c.prevGapY, c.nextGapY) <= MAX_Y);
    fly(c);
  });
}
