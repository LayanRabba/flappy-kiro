'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('./constants.js');

// If someone changes e.g. `const GRAVITY = 1500;` in app/game.js without updating tests/constants.js,
// the "same value" test below fails and names the constant.
const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'game.js'), 'utf8');
const gameConstants = {};
for (const m of source.matchAll(/^\s*const ([A-Z][A-Z0-9_]*) = (-?\d+(?:\.\d+)?);/gm)) {
  gameConstants[m[1]] = Number(m[2]);
}

// SPACING_EPSILON is a test-only tolerance and has no counterpart in game.js.
const SKIPPED = new Set(['GROUND_Y', 'mulberry32', 'L', 'SPACING_EPSILON']);
const numericKeys = Object.keys(C).filter(
  (k) => !SKIPPED.has(k) && !k.endsWith('_OPTS') && typeof C[k] === 'number'
);

test('regex still finds the core physics constants in game.js', () => {
  for (const name of ['GRAVITY', 'FLAP_VELOCITY', 'PIPE_SPEED', 'PIPE_SPACING', 'PIPE_GAP_HEIGHT', 'MAX_GAP_DELTA', 'HITBOX_MARGIN', 'MAX_DT']) {
    assert.equal(typeof gameConstants[name], 'number', `${name} not found in app/game.js`);
  }
});

test('every numeric constant in tests/constants.js matches app/game.js', () => {
  assert.ok(numericKeys.length > 20, 'expected many numeric constants');
  for (const key of numericKeys) {
    assert.ok(key in gameConstants, `${key} is not defined as a numeric literal in app/game.js`);
    assert.equal(C[key], gameConstants[key], `${key}: tests/constants.js has ${C[key]}, game.js has ${gameConstants[key]}`);
  }
});
