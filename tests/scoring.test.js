'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./constants.js');
const L = C.L;

const W = C.PIPE_WIDTH;

test('no point before the Ghost passes the right edge', () => {
  const pipes = [{ x: 200, passed: false }];
  assert.equal(L.scorePassedPipes(pipes, 100, W), 0);
  assert.equal(L.scorePassedPipes(pipes, 264, W), 0); // exactly at the right edge
  assert.equal(pipes[0].passed, false);
});

test('exactly one point per pipe across repeated calls as ghostX advances', () => {
  const pipes = [{ x: 200, passed: false }];
  let score = 0;
  for (let gx = 100; gx <= 400; gx += 5) score += L.scorePassedPipes(pipes, gx, W);
  assert.equal(score, 1);
  assert.equal(pipes[0].passed, true);
});

test('multiple pipes score once each', () => {
  const pipes = [{ x: 0, passed: false }, { x: 240, passed: false }, { x: 480, passed: false }];
  let score = 0;
  for (let gx = 0; gx <= 700; gx += 3) score += L.scorePassedPipes(pipes, gx, W);
  assert.equal(score, 3);
  assert.ok(pipes.every((p) => p.passed));
  assert.equal(L.scorePassedPipes([{ x: 0, passed: false }, { x: 10, passed: false }], 500, W), 2);
});

// ---- Moving pipes ----
// The Ghost stays at GHOST_START_X while pipes scroll left, as in game.js.
test('moving pipes: each scores exactly once, only after pipe.x + PIPE_WIDTH < ghostX', () => {
  const dt = 1 / 60;
  const pipes = [];
  const scoredAt = new Map();
  let score = 0;
  for (let step = 0; step < 3000; step++) {
    if (step % 90 === 0) pipes.push({ x: C.CANVAS_WIDTH, passed: false }); // 1.5 s spacing
    for (const p of pipes) p.x -= C.PIPE_SPEED * dt;
    const before = pipes.map((p) => p.passed);
    const gained = L.scorePassedPipes(pipes, C.GHOST_START_X, W);
    score += gained;
    pipes.forEach((p, i) => {
      if (p.passed && !before[i]) {
        assert.ok(p.x + W < C.GHOST_START_X, `scored early at x ${p.x}`);
        scoredAt.set(p, (scoredAt.get(p) || 0) + 1);
      }
      if (!p.passed) assert.ok(p.x + W >= C.GHOST_START_X, `pipe at x ${p.x} should have scored`);
    });
  }
  assert.equal(score, scoredAt.size);
  assert.ok(score > 20);
  for (const n of scoredAt.values()) assert.equal(n, 1);
});

test('a clamped large dt that jumps past the edge still scores once', () => {
  const dt = L.clampDt(2000, 0, C.MAX_DT); // 2000 ms gap clamps to MAX_DT
  assert.equal(dt, C.MAX_DT);
  const pipe = { x: C.GHOST_START_X - W + C.PIPE_SPEED * dt / 2, passed: false }; // right edge just right of the Ghost
  let score = 0;
  for (let i = 0; i < 5; i++) {
    pipe.x -= C.PIPE_SPEED * dt; // one step crosses the edge
    score += L.scorePassedPipes([pipe], C.GHOST_START_X, W);
  }
  assert.equal(score, 1);
});
