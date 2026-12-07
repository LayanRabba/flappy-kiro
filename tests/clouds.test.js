'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./constants.js');
const L = C.L;
const O = C.CLOUD_OPTS;

test('placeClouds: 3 clouds, sizes in range, no pair too close (many seeds)', () => {
  for (let seed = 1; seed <= 2000; seed++) {
    const clouds = L.placeClouds(C.CLOUD_COUNT, O, C.mulberry32(seed));
    assert.equal(clouds.length, C.CLOUD_COUNT);
    for (const c of clouds) {
      assert.ok(c.x >= 0 && c.x + c.w <= O.canvasWidth, `seed ${seed}: x ${c.x} w ${c.w} outside canvas`);
      assert.ok(c.w >= O.minW && c.w <= O.maxW, `seed ${seed}: w ${c.w}`);
      assert.ok(c.h >= O.minH && c.h <= O.maxH, `seed ${seed}: h ${c.h}`);
      assert.ok(c.y >= O.minY && c.y <= O.maxY, `seed ${seed}: y ${c.y}`);
    }
    for (let i = 0; i < clouds.length; i++) {
      for (let j = i + 1; j < clouds.length; j++) {
        assert.equal(L.cloudsTooClose(clouds[i], clouds[j], O.minGap), false, `seed ${seed}: ${i},${j} too close`);
      }
    }
  }
});

test('recycleCloud: lands at x >= canvasWidth and not too close to others', () => {
  for (let seed = 1; seed <= 2000; seed++) {
    const random = C.mulberry32(seed);
    const clouds = L.placeClouds(C.CLOUD_COUNT, O, random);
    const target = clouds[seed % clouds.length];
    L.recycleCloud(target, clouds, O, random);
    assert.ok(target.x >= O.canvasWidth, `seed ${seed}: x ${target.x}`);
    for (const other of clouds) {
      if (other !== target) assert.equal(L.cloudsTooClose(target, other, O.minGap), false, `seed ${seed}`);
    }
  }
});

// ---- Slot fallback ----
// Capacity: each slot must still fit the smallest Cloud after reserving minGap, or the fallback breaks.
test('slot fallback capacity: floor(canvasWidth / count - minGap) >= minW', () => {
  assert.ok(Math.floor(O.canvasWidth / C.CLOUD_COUNT - O.minGap) >= O.minW);
});

function assertValidLayout(clouds, label) {
  assert.equal(clouds.length, C.CLOUD_COUNT, label);
  for (const c of clouds) {
    assert.ok(c.x >= 0 && c.x + c.w <= O.canvasWidth, `${label}: x ${c.x} w ${c.w} outside canvas`);
    assert.ok(c.w >= O.minW && c.w <= O.maxW, `${label}: w ${c.w}`);
    assert.ok(c.h >= O.minH && c.h <= O.maxH, `${label}: h ${c.h}`);
    assert.ok(c.y >= O.minY && c.y <= O.maxY, `${label}: y ${c.y}`);
  }
  for (let i = 0; i < clouds.length; i++) {
    for (let j = i + 1; j < clouds.length; j++) {
      assert.equal(L.cloudsTooClose(clouds[i], clouds[j], O.minGap), false, `${label}: ${i},${j} too close`);
    }
  }
}

test('slot fallback (placeCloudsInSlots and placeClouds with maxTries 0) gives valid layouts', () => {
  const makers = [['zero', () => () => 0], ['almost one', () => () => 0.999999]];
  for (let seed = 1; seed <= 500; seed++) makers.push([`seed ${seed}`, () => C.mulberry32(seed)]);
  const noTries = { ...O, maxTries: 0 }; // loop never runs, so placeClouds must use the fallback
  for (const [name, make] of makers) {
    assertValidLayout(L.placeCloudsInSlots(C.CLOUD_COUNT, O, make()), `slots ${name}`);
    assertValidLayout(L.placeClouds(C.CLOUD_COUNT, noTries, make()), `maxTries 0 ${name}`);
  }
});

// ---- Repeated recycling ----
// Scrolled Clouds have floating-point x (`x -= speed * dt` drifts exact placements by ~1e-14 px),
// so spacing there is checked with SPACING_EPSILON. Fresh integer layouts above stay exact.
function tooClose(a, b) {
  return L.cloudsTooClose(a, b, O.minGap - C.SPACING_EPSILON);
}

// Scrolls like game.js updateClouds and recycles off-screen Clouds; asserts after every frame.
function scrollAndRecycle(clouds, random, frames, label) {
  const dt = 1 / 60;
  const speed = C.PIPE_SPEED * C.CLOUD_SPEED_FRACTION;
  let recycles = 0;
  for (let step = 0; step < frames; step++) {
    for (const c of clouds) c.x -= speed * dt;
    for (const c of clouds) {
      if (c.x + c.w < 0) {
        L.recycleCloud(c, clouds, O, random);
        recycles++;
        assert.ok(c.x >= O.canvasWidth, `${label} step ${step}: recycled x ${c.x}`);
      }
    }
    for (let i = 0; i < clouds.length; i++) {
      for (let j = i + 1; j < clouds.length; j++) {
        assert.equal(tooClose(clouds[i], clouds[j]), false, `${label} step ${step}: ${i},${j} gap violated`);
      }
    }
  }
  return recycles;
}

test('scrolling 5000 frames with recycling keeps Clouds >= minGap apart (within SPACING_EPSILON), from placeClouds and slot-fallback layouts', () => {
  const noTries = { ...O, maxTries: 0 };
  for (let seed = 1; seed <= 50; seed++) {
    const layouts = [
      ['placeClouds', L.placeClouds(C.CLOUD_COUNT, O, C.mulberry32(seed))],
      ['placeClouds maxTries 0', L.placeClouds(C.CLOUD_COUNT, noTries, C.mulberry32(seed))],
      ['placeCloudsInSlots', L.placeCloudsInSlots(C.CLOUD_COUNT, O, C.mulberry32(seed))],
    ];
    for (const [name, clouds] of layouts) {
      const recycles = scrollAndRecycle(clouds, C.mulberry32(seed + 1000), 5000, `${name} seed ${seed}`);
      assert.ok(recycles > 10, `${name} seed ${seed}: only ${recycles} recycles`);
    }
  }
});

test('recycling with the other two Clouds already waiting off-screen ends clear of both', () => {
  const randoms = [() => 0, () => 0.999999];
  for (let seed = 1; seed <= 300; seed++) randoms.push(C.mulberry32(seed));
  const sameBand = { ...O, minY: 40, maxY: 40, minH: 40, maxH: 40 }; // forces the same y band as the others
  for (const random of randoms) {
    for (const opts of [O, sameBand]) {
      for (const reversed of [false, true]) {
        const first = { x: 480, y: 40, w: 128, h: 40 };
        const second = { x: first.x + first.w + O.minGap, y: 40, w: 128, h: 40 };
        const moving = { x: -200, y: 40, w: 64, h: 24 };
        const clouds = reversed ? [second, first, moving] : [moving, first, second];
        L.recycleCloud(moving, clouds, opts, random);
        assert.ok(moving.x >= O.canvasWidth);
        for (const other of [first, second]) {
          assert.equal(L.cloudsTooClose(moving, other, O.minGap), false);
        }
      }
    }
  }
});
