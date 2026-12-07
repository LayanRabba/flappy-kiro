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
