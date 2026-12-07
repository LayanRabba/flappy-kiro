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
