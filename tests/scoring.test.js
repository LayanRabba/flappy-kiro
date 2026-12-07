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
