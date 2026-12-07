'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('./constants.js');
const L = C.L;

test('clampDt: first frame (null last) is 0', () => {
  assert.equal(L.clampDt(1000, null, C.MAX_DT), 0);
});

test('clampDt: normal frame, large gap clamped, exactly at max', () => {
  assert.equal(L.clampDt(1016, 1000, C.MAX_DT), 0.016);
  assert.equal(L.clampDt(60000, 1000, C.MAX_DT), C.MAX_DT);
  assert.equal(L.clampDt(1050, 1000, C.MAX_DT), C.MAX_DT);
});

test('nextState: full transition table', () => {
  const table = [
    ['ready', 'input', 'playing'],
    ['ready', 'collision', 'ready'],
    ['playing', 'input', 'playing'],
    ['playing', 'collision', 'gameover'],
    ['gameover', 'input', 'ready'],
    ['gameover', 'collision', 'gameover'],
  ];
  for (const [state, event, expected] of table) {
    assert.equal(L.nextState(state, event), expected, `${state} + ${event}`);
  }
});

test('nextState: unknown events leave the state unchanged', () => {
  for (const state of ['ready', 'playing', 'gameover']) {
    assert.equal(L.nextState(state, 'bogus'), state);
    assert.equal(L.nextState(state, undefined), state);
  }
});
