(() => {
  'use strict';

  // ---- Tuning constants (px, seconds) ----
  const CANVAS_WIDTH = 480;
  const CANVAS_HEIGHT = 640;
  const GROUND_HEIGHT = 80;
  const MAX_DT = 0.05; // s; clamp so returning from another tab does not teleport objects
  const GRAVITY = 1500; // px/s^2
  const FLAP_VELOCITY = 430; // px/s
  const PIPE_SPEED = 160; // px/s
  const CLOUD_SPEED_FRACTION = 0.4; // of PIPE_SPEED
  const CLOUD_COUNT = 3;
  const CLOUD_MIN_WIDTH = 64; // px
  const CLOUD_MAX_WIDTH = 128; // px
  const CLOUD_MIN_HEIGHT = 24; // px
  const CLOUD_MAX_HEIGHT = 40; // px
  const CLOUD_MIN_Y = 20; // px
  const CLOUD_MAX_Y = 300; // px, keeps Clouds in the upper sky
  const CLOUD_RESPAWN_OFFSET = 40; // px, max extra distance beyond the right edge on recycle
  // Min empty space between any two Clouds (all sides). 48 px reads as clearly separate shapes. The tightest
  // case, 3 * 128 + 2 * 48 = 480 px, just fits the width, so the equal-slot fallback in placeClouds still works
  // (slot = 160 px, usable = 160 - 48 = 112 px; wider Clouds shrink to fit, never below CLOUD_MIN_WIDTH).
  const CLOUD_MIN_GAP = 48; // px
  const CLOUD_MAX_TRIES = 30; // random placements per Cloud before the slot fallback
  const PIPE_GAP_HEIGHT = 170; // px
  const PIPE_SPACING = 240; // px
  const MAX_GAP_DELTA = 140; // px
  const PIPE_WIDTH = 64; // px
  const PIPE_CAP_HEIGHT = 24; // px
  const PIPE_CAP_OVERHANG = 4; // px each side
  const PIPE_EDGE = 8; // px, light/dark shading strip width
  const GAP_EDGE_MARGIN = 60; // px, min distance of a gap from the top and the ground
  const HITBOX_MARGIN = 6; // px
  const GHOST_START_X = 120; // px
  const GHOST_START_Y = 280; // px
  const GHOST_WIDTH = 48; // px; the sprite is pre-scaled once on load to this width

  const COLOR_SKY_TOP = '#070b1f';
  const COLOR_SKY_BOTTOM = '#1b2f5e';
  const COLOR_GROUND = '#141b33';
  const COLOR_GROUND_TOP = '#3d5a8c';
  const COLOR_GROUND_DARK = '#0d1224';
  const COLOR_CLOUD = '#ffffff';
  const COLOR_CLOUD_SHADE = '#dcecef';
  const COLOR_PIPE = '#2f8fbf';
  const COLOR_PIPE_LIGHT = '#8fdcf5';
  const COLOR_PIPE_DARK = '#1f6489';
  const COLOR_PIPE_OUTLINE = '#081c2c';
  const COLOR_TEXT = '#ffffff';
  const COLOR_TEXT_OUTLINE = '#000000';
  const COLOR_TITLE = '#ffd23f'; // warm yellow highlight for the title
  const COLOR_PANEL = 'rgba(0, 0, 0, 0.55)';
  const COLOR_PANEL_BORDER = '#ffffff';
  const FONT = '"Press Start 2P", "Courier New", monospace';
  const FONT_LOAD_SPEC = '16px "Press Start 2P"';
  const TEXT_OUTLINE_WIDTH = 6; // px; stroke is centred on the glyph edge, so about 3 px shows
  // Press Start 2P is about 1 em per character, so each string must satisfy chars * size < 480 minus margin.
  const FONT_SIZE_SCORE = 32; // px
  const FONT_SIZE_TITLE = 32; // px, "FLAPPY KIRO" = 352 px wide
  const FONT_SIZE_HINT = 16; // px, "OR CLICK TO START" = 272 px wide
  const FONT_SIZE_HINT_MAIN = 20; // px, "PRESS SPACE" = 220 px wide
  const FONT_SIZE_GAMEOVER = 28; // px, "GAME OVER" = 252 px wide
  const FONT_SIZE_RESULT = 18; // px
  const FONT_SIZE_RESTART = 14; // px, "SPACE OR CLICK" = 196 px wide
  const SCORE_Y = 60; // px
  const READY_TITLE_OFFSET_Y = -90; // px from canvas centre; title (centre y 230) sits above the Ghost top at 280
  const READY_HINT_MAIN_OFFSET_Y = 80; // px from canvas centre; hint (centre y 400) sits below the Ghost sprite, above the ground at 560
  const READY_HINT_SUB_OFFSET_Y = 116; // px from canvas centre; second hint line (centre y 436), same reason
  const GAMEOVER_TITLE_OFFSET_Y = -70; // px from canvas centre
  const GAMEOVER_SCORE_OFFSET_Y = -20; // px from canvas centre
  const GAMEOVER_BEST_OFFSET_Y = 15; // px from canvas centre
  const GAMEOVER_RESTART_OFFSET_Y = 65; // px from canvas centre
  const GAMEOVER_RESTART_LINE_GAP = 25; // px between the two restart hint lines
  const PANEL_WIDTH = 360; // px, fits inside the 480 px canvas with margin
  const PANEL_TOP_OFFSET = -110; // px from canvas centre
  const PANEL_HEIGHT = 235; // px
  const PANEL_BORDER_WIDTH = 4; // px

  const L = window.FlappyLogic; // pure helpers from logic.js (loaded first)
  const GROUND_Y = CANVAS_HEIGHT - GROUND_HEIGHT;
  const GAP_OPTS = {
    canvasHeight: CANVAS_HEIGHT,
    groundHeight: GROUND_HEIGHT,
    gapEdgeMargin: GAP_EDGE_MARGIN,
    gapHeight: PIPE_GAP_HEIGHT,
    maxGapDelta: MAX_GAP_DELTA,
  };
  const PIPE_COLLISION_OPTS = {
    groundY: GROUND_Y,
    pipeWidth: PIPE_WIDTH,
    capHeight: PIPE_CAP_HEIGHT,
    capOverhang: PIPE_CAP_OVERHANG,
  };

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  ctx.imageSmoothingEnabled = false; // crisp pixel art

  // Created once at startup (not per frame); runs from the top of the sky down to the ground.
  const skyGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT - GROUND_HEIGHT);
  skyGradient.addColorStop(0, COLOR_SKY_TOP);
  skyGradient.addColorStop(1, COLOR_SKY_BOTTOM);

  // Canvas text redraws every frame, so it picks up the font once loaded. Rejection is ignored.
  if (document.fonts) {
    document.fonts.load(FONT_LOAD_SPEC).catch(() => {});
  }

  let state = 'ready'; // 'ready' | 'playing' | 'gameover'
  let lastTimestamp = null;

  // ---- Audio wrapper ----
  function createSound(src) {
    const audio = new Audio(src);
    return {
      play() {
        audio.currentTime = 0; // lets rapid flaps replay the sound
        const result = audio.play();
        if (result && result.catch) result.catch(() => {}); // blocked before first gesture
      },
    };
  }
  const jumpSound = createSound('assets/jump.wav');
  const gameOverSound = createSound('assets/game_over.wav');

  // ---- Ghost ----
  const ghostImage = new Image();
  let ghostLoaded = false;
  let ghostSprite = null; // offscreen canvas at ghost.w x ghost.h, built once on load

  // One-time smooth downscale. Halving step by step avoids the aliasing of a single large reduction.
  // Allocates canvases on load only, never in the loop.
  function prescaleGhost(source, targetW, targetH) {
    let current = source;
    let w = source.naturalWidth;
    let h = source.naturalHeight;
    while (w > 2 * targetW) {
      w = Math.ceil(w / 2);
      h = Math.ceil(h / 2);
      current = drawScaled(current, w, h);
    }
    return drawScaled(current, targetW, targetH);
  }

  function drawScaled(source, w, h) {
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const outCtx = out.getContext('2d');
    outCtx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in outCtx) outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(source, 0, 0, w, h);
    return out;
  }

  ghostImage.onload = () => {
    // Computed once: sprite height follows the image aspect ratio, hitbox is inset on all sides.
    ghost.h = Math.round(ghost.w * ghostImage.naturalHeight / ghostImage.naturalWidth);
    ghost.hitbox.h = ghost.h - 2 * HITBOX_MARGIN;
    ghostSprite = prescaleGhost(ghostImage, ghost.w, ghost.h);
    ghostLoaded = true;
  };
  ghostImage.src = 'assets/ghosty.png';

  const ghost = {
    x: GHOST_START_X,
    y: GHOST_START_Y,
    vy: 0, // px/s, positive is down
    w: GHOST_WIDTH,
    h: GHOST_WIDTH, // corrected from the sprite aspect ratio once loaded
    hitbox: { offsetX: HITBOX_MARGIN, offsetY: HITBOX_MARGIN, w: GHOST_WIDTH - 2 * HITBOX_MARGIN, h: GHOST_WIDTH - 2 * HITBOX_MARGIN },
  };

  function updateGhost(dt) {
    ghost.vy += GRAVITY * dt;
    ghost.y += ghost.vy * dt;
  }

  function flap() {
    ghost.vy = -FLAP_VELOCITY; // set, not add, so repeated flaps behave consistently
    jumpSound.play();
  }

  // ---- Pipe manager ----
  const pipes = []; // each: { x, gapY, gapH, passed }

  function spawnPipe() {
    const last = pipes.length > 0 ? pipes[pipes.length - 1] : null;
    pipes.push({
      x: CANVAS_WIDTH,
      gapY: Math.round(L.pickGapY(last ? last.gapY : null, GAP_OPTS)),
      gapH: PIPE_GAP_HEIGHT,
      passed: false,
    });
  }

  function updatePipes(dt) {
    for (let i = 0; i < pipes.length; i++) {
      pipes[i].x -= PIPE_SPEED * dt;
    }
    // Remove Pipes fully past the left edge (oldest are first).
    while (pipes.length > 0 && pipes[0].x + PIPE_WIDTH + PIPE_CAP_OVERHANG < 0) {
      pipes.shift();
    }
    // Spawn by distance travelled: when the newest Pipe is one spacing from the right edge.
    if (pipes.length === 0 || pipes[pipes.length - 1].x <= CANVAS_WIDTH - PIPE_SPACING) {
      spawnPipe();
    }
  }

  // ---- Cloud manager (decorative only: never part of collision or scoring) ----
  const clouds = []; // each: { x, y, w, h }

  const CLOUD_OPTS = {
    canvasWidth: CANVAS_WIDTH,
    minW: CLOUD_MIN_WIDTH,
    maxW: CLOUD_MAX_WIDTH,
    minH: CLOUD_MIN_HEIGHT,
    maxH: CLOUD_MAX_HEIGHT,
    minY: CLOUD_MIN_Y,
    maxY: CLOUD_MAX_Y,
    minGap: CLOUD_MIN_GAP,
    maxTries: CLOUD_MAX_TRIES,
    respawnOffset: CLOUD_RESPAWN_OFFSET,
  };

  // Re-places all Clouds across the screen. Called on load; reset() calls it too.
  // Existing Cloud objects are reused: fields are copied in, so reset adds no lasting objects.
  function randomize() {
    const placed = L.placeClouds(CLOUD_COUNT, CLOUD_OPTS);
    for (let i = 0; i < placed.length; i++) {
      if (i >= clouds.length) clouds.push(placed[i]);
      else Object.assign(clouds[i], placed[i]);
    }
  }

  function updateClouds(dt) {
    for (let i = 0; i < clouds.length; i++) {
      const cloud = clouds[i];
      cloud.x -= PIPE_SPEED * CLOUD_SPEED_FRACTION * dt;
      // Recycle once fully off the left edge: reappear just beyond the right edge, new y and size.
      if (cloud.x + cloud.w < 0) {
        L.recycleCloud(cloud, clouds, CLOUD_OPTS);
      }
    }
  }

  randomize();

  // ---- Scoring ----
  let score = 0; // Pipes passed this Round; reset() sets it to 0

  function updateScore() {
    score += L.scorePassedPipes(pipes, ghost.x, PIPE_WIDTH);
  }

  // ---- Collision check (AABB) ----
  let best = 0; // highest Score this session, memory only

  // Hitbox in world coordinates, inset from the sprite bounds. Height is set on image load.
  // One reused object avoids a per-frame allocation; callers only read it.
  const ghostHitboxWorld = { x: 0, y: 0, w: 0, h: 0 };
  function getGhostHitbox() {
    const hb = ghost.hitbox;
    ghostHitboxWorld.x = ghost.x + hb.offsetX;
    ghostHitboxWorld.y = ghost.y + hb.offsetY;
    ghostHitboxWorld.w = hb.w;
    ghostHitboxWorld.h = hb.h;
    return ghostHitboxWorld;
  }

  function isColliding() {
    const box = getGhostHitbox();
    if (L.isOutOfBounds(box, GROUND_Y)) return true;
    for (let i = 0; i < pipes.length; i++) {
      if (L.isCollidingWithPipe(box, pipes[i], PIPE_COLLISION_OPTS)) return true;
    }
    return false;
  }

  // ---- Round control ----
  function endRound() {
    if (state === 'gameover') return; // runs once per round
    state = L.nextState(state, 'collision');
    if (score > best) best = score;
    gameOverSound.play();
  }

  // Returns to 'ready' for a new Round. `best` is kept for the session.
  function reset() {
    pipes.length = 0;
    ghost.x = GHOST_START_X;
    ghost.y = GHOST_START_Y;
    ghost.vy = 0;
    score = 0;
    randomize();
    state = 'ready';
  }

  // ---- Input handler: dispatches by state in one place ----
  function handleInput() {
    const previous = state;
    state = L.nextState(state, 'input');
    if (previous === 'gameover') {
      reset(); // 'gameover' -> 'ready'; this input does not also flap
    } else {
      flap(); // 'ready' -> 'playing' also flaps
    }
  }

  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault(); // stop page scroll
    if (event.repeat) return;
    handleInput();
  });
  canvas.addEventListener('mousedown', handleInput);

  // ---- Update ----
  function update(dt) {
    // Ghost is held in place in 'ready' and frozen in 'gameover'.
    if (state === 'playing') {
      updateGhost(dt);
      updateClouds(dt);
      updatePipes(dt);
      updateScore();
      if (isColliding()) endRound();
    }
  }

  // ---- Rendering (reads state only) ----
  // Dark outline under a fill keeps text readable on both sky and panel.
  function drawText(text, x, y, size, color) {
    ctx.save();
    ctx.font = size + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = TEXT_OUTLINE_WIDTH;
    ctx.strokeStyle = COLOR_TEXT_OUTLINE;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || COLOR_TEXT;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawPanel(cx, top) {
    const left = cx - PANEL_WIDTH / 2;
    ctx.save();
    ctx.fillStyle = COLOR_PANEL;
    ctx.fillRect(left, top, PANEL_WIDTH, PANEL_HEIGHT);
    ctx.strokeStyle = COLOR_PANEL_BORDER;
    ctx.lineWidth = PANEL_BORDER_WIDTH;
    ctx.strokeRect(
      left + PANEL_BORDER_WIDTH / 2, top + PANEL_BORDER_WIDTH / 2,
      PANEL_WIDTH - PANEL_BORDER_WIDTH, PANEL_HEIGHT - PANEL_BORDER_WIDTH
    );
    ctx.restore();
  }

  function drawBackground() {
    const groundY = CANVAS_HEIGHT - GROUND_HEIGHT;
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, groundY);

    ctx.fillStyle = COLOR_GROUND;
    ctx.fillRect(0, groundY, CANVAS_WIDTH, GROUND_HEIGHT);
    ctx.fillStyle = COLOR_GROUND_TOP;
    ctx.fillRect(0, groundY, CANVAS_WIDTH, 16);
    ctx.fillStyle = COLOR_GROUND_DARK;
    for (let x = 0; x < CANVAS_WIDTH; x += 32) {
      ctx.fillRect(x, groundY + 16, 16, 8);
    }
  }

  // Blocky stacked-rectangle cloud: wide base, narrower top, light shade strip on the bottom.
  function drawClouds() {
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const x = Math.round(c.x);
      const topH = Math.round(c.h / 2);
      ctx.fillStyle = COLOR_CLOUD;
      ctx.fillRect(x, c.y + topH, c.w, c.h - topH);
      ctx.fillRect(x + Math.round(c.w * 0.2), c.y, Math.round(c.w * 0.6), topH);
      ctx.fillStyle = COLOR_CLOUD_SHADE;
      ctx.fillRect(x, c.y + c.h - 6, c.w, 6);
    }
  }

  // One pipe body or cap: outline, base colour, light left strip, dark right strip.
  function drawPipeRect(x, y, w, h) {
    ctx.fillStyle = COLOR_PIPE_OUTLINE;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COLOR_PIPE;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = COLOR_PIPE_LIGHT;
    ctx.fillRect(x + 4, y + 2, PIPE_EDGE, h - 4);
    ctx.fillStyle = COLOR_PIPE_DARK;
    ctx.fillRect(x + w - 2 - PIPE_EDGE, y + 2, PIPE_EDGE, h - 4);
  }

  function drawPipes() {
    const groundY = CANVAS_HEIGHT - GROUND_HEIGHT;
    const capW = PIPE_WIDTH + 2 * PIPE_CAP_OVERHANG;
    for (let i = 0; i < pipes.length; i++) {
      const pipe = pipes[i];
      const x = Math.round(pipe.x);
      const bottomY = pipe.gapY + pipe.gapH;
      // Top pipe: body then cap at the gap edge.
      drawPipeRect(x, 0, PIPE_WIDTH, pipe.gapY - PIPE_CAP_HEIGHT);
      drawPipeRect(x - PIPE_CAP_OVERHANG, pipe.gapY - PIPE_CAP_HEIGHT, capW, PIPE_CAP_HEIGHT);
      // Bottom pipe: cap at the gap edge then body down to the ground.
      drawPipeRect(x - PIPE_CAP_OVERHANG, bottomY, capW, PIPE_CAP_HEIGHT);
      drawPipeRect(x, bottomY + PIPE_CAP_HEIGHT, PIPE_WIDTH, groundY - bottomY - PIPE_CAP_HEIGHT);
    }
  }

  function drawGhost() {
    if (!ghostLoaded) return; // first frame may precede image load
    ctx.drawImage(ghostSprite, Math.round(ghost.x), Math.round(ghost.y)); // pre-scaled, native size
  }

  function drawOverlay() {
    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;
    if (state === 'ready') {
      drawText('FLAPPY KIRO', cx, cy + READY_TITLE_OFFSET_Y, FONT_SIZE_TITLE, COLOR_TITLE);
      drawText('PRESS SPACE', cx, cy + READY_HINT_MAIN_OFFSET_Y, FONT_SIZE_HINT_MAIN);
      drawText('OR CLICK TO START', cx, cy + READY_HINT_SUB_OFFSET_Y, FONT_SIZE_HINT);
    } else if (state === 'gameover') {
      drawPanel(cx, cy + PANEL_TOP_OFFSET);
      drawText('GAME OVER', cx, cy + GAMEOVER_TITLE_OFFSET_Y, FONT_SIZE_GAMEOVER);
      drawText('SCORE ' + score, cx, cy + GAMEOVER_SCORE_OFFSET_Y, FONT_SIZE_RESULT);
      drawText('BEST ' + best, cx, cy + GAMEOVER_BEST_OFFSET_Y, FONT_SIZE_RESULT);
      drawText('SPACE OR CLICK', cx, cy + GAMEOVER_RESTART_OFFSET_Y, FONT_SIZE_RESTART);
      drawText('TO RESTART', cx, cy + GAMEOVER_RESTART_OFFSET_Y + GAMEOVER_RESTART_LINE_GAP, FONT_SIZE_RESTART);
    }
  }

  function drawScore() {
    if (state === 'playing') {
      drawText(String(score), CANVAS_WIDTH / 2, SCORE_Y, FONT_SIZE_SCORE);
    }
  }

  function draw() {
    drawBackground();
    // Draw order: background, clouds, pipes, ghost, then text.
    drawClouds();
    drawPipes();
    drawGhost();
    drawScore();
    drawOverlay();
  }

  // ---- Game loop ----
  function frame(now) {
    const dt = L.clampDt(now, lastTimestamp, MAX_DT);
    lastTimestamp = now;

    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
