'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./constants.js');
const L = C.L;

const box = (x, y, w, h) => ({ x, y, w, h });
// Pipe body x 200..264, gap y 200..370, top cap y 176..200, bottom cap y 370..394, caps x 196..268.
const pipe = { x: 200, gapY: 200, gapH: 170, passed: false };

test('overlaps: touching edges do not overlap, 1px overlap does', () => {
  const a = box(0, 0, 10, 10);
  assert.equal(L.overlaps(a, 10, 0, 10, 10), false); // right edge touches
  assert.equal(L.overlaps(a, -10, 0, 10, 10), false); // left edge touches
  assert.equal(L.overlaps(a, 0, 10, 10, 10), false); // bottom touches
  assert.equal(L.overlaps(a, 0, -10, 10, 10), false); // top touches
  assert.equal(L.overlaps(a, 9, 0, 10, 10), true);
  assert.equal(L.overlaps(a, 0, 9, 10, 10), true);
});

test('isCollidingWithPipe: box in the gap centre does not hit', () => {
  assert.equal(L.isCollidingWithPipe(box(210, 260, 30, 30), pipe, C.PIPE_OPTS), false);
});

test('isCollidingWithPipe: hits top body and bottom body', () => {
  assert.equal(L.isCollidingWithPipe(box(210, 50, 30, 30), pipe, C.PIPE_OPTS), true);
  assert.equal(L.isCollidingWithPipe(box(210, 450, 30, 30), pipe, C.PIPE_OPTS), true);
});

test('isCollidingWithPipe: box only in the cap overhang hits', () => {
  // x 190..199 is left of the body (200) but inside the cap (starts at 196).
  assert.equal(L.isCollidingWithPipe(box(190, 180, 9, 10), pipe, C.PIPE_OPTS), true); // top cap
  assert.equal(L.isCollidingWithPipe(box(190, 375, 9, 10), pipe, C.PIPE_OPTS), true); // bottom cap
  // right overhang: x 265..268
  assert.equal(L.isCollidingWithPipe(box(265, 180, 10, 10), pipe, C.PIPE_OPTS), true);
});

test('isCollidingWithPipe: overhang column above the cap does not hit', () => {
  assert.equal(L.isCollidingWithPipe(box(190, 100, 9, 10), pipe, C.PIPE_OPTS), false);
  assert.equal(L.isCollidingWithPipe(box(190, 440, 9, 10), pipe, C.PIPE_OPTS), false);
});

test('isOutOfBounds: top and ground', () => {
  assert.equal(L.isOutOfBounds(box(0, 0, 10, 10), C.GROUND_Y), false);
  assert.equal(L.isOutOfBounds(box(0, -1, 10, 10), C.GROUND_Y), true);
  assert.equal(L.isOutOfBounds(box(0, C.GROUND_Y - 10, 10, 10), C.GROUND_Y), false); // touching ground
  assert.equal(L.isOutOfBounds(box(0, C.GROUND_Y - 9, 10, 10), C.GROUND_Y), true);
});

// overlaps() uses strict inequalities, so shared edges do not count as a hit.
test('gap edges: touching gapY / gapY + gapH is safe, 1px past is a hit', () => {
  const bottomY = pipe.gapY + pipe.gapH; // 370
  const hit = (b) => L.isCollidingWithPipe(b, pipe, C.PIPE_OPTS);
  assert.equal(hit(box(210, pipe.gapY, 30, 30)), false); // box.y === gapY
  assert.equal(hit(box(210, bottomY - 30, 30, 30)), false); // box.y + box.h === gapY + gapH
  assert.equal(hit(box(210, pipe.gapY - 1, 30, 30)), true);
  assert.equal(hit(box(210, bottomY - 29, 30, 30)), true);
});

test('bottom cap right overhang hits', () => {
  assert.equal(L.isCollidingWithPipe(box(265, 375, 10, 10), pipe, C.PIPE_OPTS), true);
});

test('overhang columns inside the gap, away from both caps, do not hit', () => {
  // Left column x 190..199 overlaps the cap's x range (196..) but not its y range.
  assert.equal(L.isCollidingWithPipe(box(190, 260, 9, 10), pipe, C.PIPE_OPTS), false);
  // Right column x 265..275 overlaps the cap's x range (..268) but not its y range.
  assert.equal(L.isCollidingWithPipe(box(265, 260, 10, 10), pipe, C.PIPE_OPTS), false);
});
