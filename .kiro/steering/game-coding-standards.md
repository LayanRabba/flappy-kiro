---
inclusion: always
---

# Game Coding Standards

Source of truth: `.kiro/specs/flappy-kiro/` (requirements.md, design.md, tasks.md). If a standard here conflicts with the spec, follow the spec. Do not change the specs to fit code.

## Clean and modular JavaScript

- Plain ES JavaScript, no frameworks, bundlers or npm dependencies. Code lives in `app/game.js`, loaded by `app/index.html`.
- Use `const` and `let`, never `var`. Use strict equality. Wrap or scope code so it adds no stray globals.
- One responsibility per function or object: input handler, game loop, Ghost, Pipe manager, Cloud manager, scoring, collision check, round control, renderer, audio wrapper (as in design.md).
- Separate update logic from drawing. `update(dt)` functions change state, `draw` functions only read state and render.
- Keep functions short and without hidden side effects. Pass values in rather than reading unrelated module state.
- Put all tuning values (gravity, flap strength, pipe speed, cloud speed fraction, gap size, spawn spacing, max gap delta, hitbox margin, max dt) in a named constants block at the top of the script. No magic numbers in logic.
- Comment the why (for example the reachability rule for gaps), not the what.

## Naming conventions

- `camelCase` for variables and functions, `UPPER_SNAKE_CASE` for constants, `PascalCase` only for classes or constructors.
- Names say what a value is and its unit: `pipeSpeed` (px/s), `gravity` (px/s^2), `dt` (seconds), `flapVelocity`.
- Booleans read as questions: `passed`, `isColliding`. Functions are verbs: `flap()`, `reset()`, `endRound()`, `randomize()`.
- State names are exactly `'ready'`, `'playing'`, `'gameover'`. Use the spec glossary terms: Ghost, Pipe, Cloud, Score, Round, Hitbox.
- Data fields follow design.md: `ghost { x, y, vy, w, h, hitbox }`, `pipe { x, gapY, gapH, passed }`, `cloud { x, y, w, h }`, `score`, `best`.

## HTML5 Canvas 2D rendering

- Get the 2D context once. Set `imageSmoothingEnabled = false` for crisp pixel art, and set it again if the canvas is resized.
- Clear and redraw the whole scene every frame. Draw back to front: background, Clouds, Pipes, Ghost, Score or overlay text.
- Draw the pre-scaled Ghost sprite at its native size (it is scaled once on load to `GHOST_WIDTH`, 48 px). Pipes, Clouds and background are made of rectangles (blocky pixel shapes).
- Use a pixel-style font with a monospace fallback for Score, hints and the game over overlay.
- Keep `save()` and `restore()` calls balanced. Reset any changed context state (alpha, fill style, font) after use.
- Rendering never changes game state.

## Delta-time-based physics

- Compute `dt` in seconds from the `requestAnimationFrame` timestamp: `(now - last) / 1000`. Clamp to a max (for example 0.05) so returning from another tab does not teleport objects.
- Initialise `last` on the first frame so the first `dt` is not huge.
- Express every velocity in units per second, and gravity in units per second squared. Multiply by `dt` on every update.
- Integrate velocity then position: `vy += gravity * dt; y += vy * dt`. Never move anything by a fixed per-frame amount.
- A flap sets velocity (`vy = -flapVelocity`) instead of adding to it, so repeated flaps behave consistently.
- Clouds move at a fixed fraction of the Pipe speed, and only while `playing`.
- Pipe spawning is based on distance travelled or accumulated time, not frame count.

## Game state management

- A single `state` variable holds `'ready' | 'playing' | 'gameover'`. Only the transitions in design.md are allowed:
  - `ready` -> `playing` on first space or click (the same input also flaps).
  - `playing` -> `gameover` on collision, through `endRound()`.
  - `gameover` -> `ready` on space or click, through `reset()`.
- Dispatch input by the current state in one place. Do not scatter state checks across unrelated code.
- `ready`: Ghost held in place, nothing moves, show the start hint. `gameover`: nothing moves, show final and best Score.
- `endRound()` sets state, updates `best`, plays `game_over.wav`, and runs once per round. Guard against double calls.
- `reset()` clears all Pipes, resets the Ghost to its start position, sets `score = 0`, and calls Cloud `randomize()`. `best` is kept for the session in memory only.
- Call `preventDefault()` for the space key so the page does not scroll.

## Collision detection and hitboxes

- Use axis-aligned rectangle (AABB) overlap. Do not use pixel-perfect checks.
- The Ghost Hitbox is a rectangle inset from the sprite bounds by a small margin, fitted to the visible sprite. Use it only for collisions, never for drawing.
- Compute the Hitbox in world coordinates from `ghost.x`, `ghost.y` and the offsets each time it is checked.
- Check each Pipe's top part (`0..gapY`) and bottom part (`gapY+gapH..ground`), then the ground and top-of-screen bounds.
- Scoring uses a `passed` flag per Pipe, set once when the Ghost's x passes the Pipe's right edge.
- Pipe caps are part of the collision shape.
- Repeat keydown events from a held space key are ignored (Req 1.7).
- Clouds are decorative and are never part of collision or scoring.
- Generated gaps must stay on screen and within a max delta of the previous gap, derived from flap strength, gravity, Pipe speed and spawn spacing, so every gap is reachable.

## Performance optimization

- Use one `requestAnimationFrame` loop. No `setInterval` or `setTimeout` for game timing.
- Remove Pipes once they leave the left edge. Keep Cloud count small and recycle Clouds instead of creating new ones.
- Avoid per-frame allocations in hot paths (no new arrays or objects each frame where a reused one works). Iterate with plain `for` loops.
- Load assets once at startup. Never create `Image` or `Audio` objects inside the loop.
- Skip off-screen drawing where it is cheap to do so. Do not add optimizations beyond this (no object pools, no other offscreen canvases) unless there is a measured problem. Documented exception: the one-time offscreen pre-scale of the Ghost sprite on load (see design.md).
- Out of scope per workshop rules: touch and mobile input, resizing and high-DPI scaling, pausing on tab switch, input debouncing.

## Asset and audio handling

- Assets: `app/assets/ghosty.png`, `app/assets/jump.wav`, `app/assets/game_over.wav`.
- Reference assets with relative paths (`assets/ghosty.png`), never absolute `/` paths, so they resolve under `/app/`.
- Load the sprite once, and draw only after it has loaded (`onload`) so the first frame does not fail.
- Wrap audio in a small helper that sets `currentTime = 0` before each `play()`, so rapid flaps replay the sound.
- Catch and ignore `play()` promise rejections (browsers block audio before the first user gesture). Nothing else about audio failure needs handling.
- Play `jump.wav` on every flap during a Round, and `game_over.wav` once when a Round ends.

## Manual browser verification

- Run `node --test` for the pure logic in `app/logic.js` (tests in `tests/`), then check rendering, audio and input feel manually in the browser. No placeholder tests.
- Serve with `python3 -m http.server 8081` from the repo root and open `/app/index.html`. Never touch port 8080.
- Walk through the checklist in the Testing Strategy section of `design.md`: ready state, first input starts and flaps, no page scroll, flap sound, consistent speed across refresh rates and after switching tabs, Pipe scrolling and removal, reachable gaps over a long run, Cloud behavior, Score, hitbox fairness, game over screen and restart.
- Check the browser console for errors after each run.
- After changing physics constants, replay several rounds to confirm gaps stay reachable.
