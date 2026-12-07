(function (root) {
  'use strict';

  // Pure helpers: no DOM access. Dependencies (constants, random) are passed in so tests are deterministic.
  const FlappyLogic = {
    // Seconds since the last frame, clamped so returning from another tab does not teleport objects.
    // Returns 0 on the first frame (lastMs is null) so the first dt is not huge.
    clampDt(nowMs, lastMs, maxDt) {
      if (lastMs === null) return 0;
      return Math.min((nowMs - lastMs) / 1000, maxDt);
    },

    // The next gap may differ from the previous one by at most maxGapDelta, so the Ghost
    // can always climb or fall to it between two Pipes. Clamped to stay on screen.
    pickGapY(previousGapY, opts, random = Math.random) {
      const minY = opts.gapEdgeMargin;
      const maxY = opts.canvasHeight - opts.groundHeight - opts.gapEdgeMargin - opts.gapHeight;
      if (previousGapY === null) return minY + random() * (maxY - minY);
      const low = Math.max(minY, previousGapY - opts.maxGapDelta);
      const high = Math.min(maxY, previousGapY + opts.maxGapDelta);
      return low + random() * (high - low);
    },

    overlaps(a, bx, by, bw, bh) {
      return a.x < bx + bw && a.x + a.w > bx && a.y < by + bh && a.y + a.h > by;
    },

    // True when a, expanded by minGap on every side, overlaps b. Vertical separation alone also passes.
    cloudsTooClose(a, b, minGap) {
      return FlappyLogic.overlaps(
        { x: a.x - minGap, y: a.y - minGap, w: a.w + 2 * minGap, h: a.h + 2 * minGap },
        b.x, b.y, b.w, b.h
      );
    },

    // Random size and y for a Cloud, written into `cloud` (no allocation).
    randomizeCloudShape(cloud, opts, random = Math.random) {
      cloud.y = Math.round(opts.minY + random() * (opts.maxY - opts.minY));
      cloud.w = Math.round(opts.minW + random() * (opts.maxW - opts.minW));
      cloud.h = Math.round(opts.minH + random() * (opts.maxH - opts.minH));
    },

    // Places `count` Clouds so no pair is closer than opts.minGap. Tries random positions first;
    // if any Cloud runs out of tries, all Clouds are laid out in equal slots, which always satisfies the rule.
    placeClouds(count, opts, random = Math.random) {
      const clouds = [];
      for (let i = 0; i < count; i++) {
        const cloud = { x: 0, y: 0, w: 0, h: 0 };
        let placed = false;
        for (let t = 0; t < opts.maxTries && !placed; t++) {
          FlappyLogic.randomizeCloudShape(cloud, opts, random);
          cloud.x = Math.round(random() * (opts.canvasWidth - cloud.w));
          placed = true;
          for (let j = 0; j < i; j++) {
            if (FlappyLogic.cloudsTooClose(cloud, clouds[j], opts.minGap)) { placed = false; break; }
          }
        }
        if (!placed) return FlappyLogic.placeCloudsInSlots(count, opts, random);
        clouds.push(cloud);
      }
      return clouds;
    },

    // Fallback layout. Each slot keeps its last minGap px empty, so neighbours are at least minGap apart.
    placeCloudsInSlots(count, opts, random = Math.random) {
      const slotW = opts.canvasWidth / count;
      const usableW = Math.floor(slotW - opts.minGap);
      const clouds = [];
      for (let i = 0; i < count; i++) {
        const cloud = { x: 0, y: 0, w: 0, h: 0 };
        FlappyLogic.randomizeCloudShape(cloud, opts, random);
        cloud.w = Math.max(opts.minW, Math.min(cloud.w, usableW));
        const slotX = Math.floor(i * slotW);
        cloud.x = slotX + Math.round(random() * Math.max(0, usableW - cloud.w));
        clouds.push(cloud);
      }
      return clouds;
    },

    // Moves an off-screen Cloud back to the right edge with a new size and y, in place.
    // If it lands too close to another Cloud, it is pushed right past that Cloud plus minGap.
    recycleCloud(cloud, others, opts, random = Math.random) {
      FlappyLogic.randomizeCloudShape(cloud, opts, random);
      cloud.x = opts.canvasWidth + random() * opts.respawnOffset;
      for (let pass = 0; pass <= others.length; pass++) {
        let moved = false;
        for (let i = 0; i < others.length; i++) {
          const other = others[i];
          if (other !== cloud && FlappyLogic.cloudsTooClose(cloud, other, opts.minGap)) {
            cloud.x = Math.ceil(other.x + other.w + opts.minGap); // ceil avoids float-equality touching
            moved = true;
            break;
          }
        }
        if (!moved) break;
      }
    },

    isCollidingWithPipe(box, pipe, opts) {
      const capX = pipe.x - opts.capOverhang;
      const capW = opts.pipeWidth + 2 * opts.capOverhang;
      const bottomY = pipe.gapY + pipe.gapH;
      const overlaps = FlappyLogic.overlaps;
      // Top part 0..gapY and bottom part gapY+gapH..ground; the wider caps sit at the gap edges.
      return (
        overlaps(box, pipe.x, 0, opts.pipeWidth, pipe.gapY) ||
        overlaps(box, pipe.x, bottomY, opts.pipeWidth, opts.groundY - bottomY) ||
        overlaps(box, capX, pipe.gapY - opts.capHeight, capW, opts.capHeight) ||
        overlaps(box, capX, bottomY, capW, opts.capHeight)
      );
    },

    isOutOfBounds(box, groundY) {
      return box.y < 0 || box.y + box.h > groundY;
    },

    // Each Pipe scores once: `passed` is set when the Ghost's x is beyond the Pipe's right edge.
    // Returns how many Pipes were newly passed.
    scorePassedPipes(pipes, ghostX, pipeWidth) {
      let count = 0;
      for (let i = 0; i < pipes.length; i++) {
        const pipe = pipes[i];
        if (!pipe.passed && ghostX > pipe.x + pipeWidth) {
          pipe.passed = true;
          count += 1;
        }
      }
      return count;
    },

    // State transitions from design.md. Anything not listed leaves the state unchanged.
    nextState(state, event) {
      if (event === 'input') {
        if (state === 'ready') return 'playing';
        if (state === 'gameover') return 'ready';
      } else if (event === 'collision') {
        if (state === 'playing') return 'gameover';
      }
      return state;
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = FlappyLogic;
  else root.FlappyLogic = FlappyLogic;
})(typeof self !== 'undefined' ? self : this);
