# Design Document

## Overview

Flappy Kiro is a single-page, canvas-based endless scroller. It is a static site with no build step: `app/index.html` loads one script and draws to a `<canvas>`. The Game starts in a Ready State. The first space or click begins a Round, and the Ghost then falls under gravity, flaps on space or click, and flies through gaps in scrolling Pipes. Assets are loaded with relative paths (`assets/ghosty.png`, `assets/jump.wav`, `assets/game_over.wav`) so they resolve under `/app/`.

Serving: run `python3 -m http.server 8081` from the repo root, which contains `app/`, so the browser reaches `/app/index.html` on port 8081.

Design decisions:
- Plain HTML, CSS and JavaScript with the Canvas 2D API. No framework or bundler, which satisfies Requirement 6.2.
- One `requestAnimationFrame` loop with a small state machine (`ready`, `playing`, `gameover`). Tuning values (gravity, flap strength, speeds, gap size, spawn spacing, hitbox margin, maximum dt) are constants at the top of the script and chosen during implementation.
- Time-based movement: the loop computes `dt` (seconds) from the `requestAnimationFrame` timestamp, clamped to a maximum so a tab switch does not cause a huge jump. All velocities are in units per second and multiplied by `dt`. Requirement 1.6.
- The first input in `ready` begins the Round and also flaps, so the Ghost does not start by falling before the player has reacted. Requirements 1.2, 1.4.
- Pixel-art look comes from drawing with `imageSmoothingEnabled = false`, rectangle-based Pipes, background and Clouds (blocky pixel shapes), and a pixel font (a monospace fallback is acceptable).

## Architecture

```mermaid
stateDiagram-v2
    [*] --> Ready: page load
    Ready --> Playing: space or click (first input, also flaps)
    Playing --> GameOver: collision with Pipe, ground or top
    GameOver --> Ready: space or click
```

Per-frame behavior by state:
- `ready`: compute `dt`, hold the Ghost at its starting position, keep Clouds and Pipes still, draw the scene with a short "press space or click to start" hint.
- `playing`: compute `dt`, apply input, update the Ghost, Clouds and Pipes using `dt`, check scoring, check collisions, draw.
- `gameover`: nothing moves. The loop draws the frozen scene and the game over overlay.

Drawing order is back to front: background, Clouds, Pipes, Ghost, Score (or hint/overlay text).

## Components and Interfaces

All components live in `app/index.html` plus an optional `app/game.js` and `app/style.css`.

| Component | Responsibility | Requirements |
|---|---|---|
| Input handler | Listens for `keydown` (space) and `mousedown` on the canvas. On space it calls `preventDefault()` so the page does not scroll. In `ready` it starts the Round (state becomes `playing`) and calls `flap()`. In `playing` it calls `flap()`. In `gameover` it calls `reset()`. | 1.2, 1.4, 1.5, 5.2 |
| Game loop | Computes `dt` from the `requestAnimationFrame` timestamp, clamped to a maximum, and passes it to each update. | 1.6 |
| Ghost | Holds `y`, vertical velocity (units per second) and a hitbox. `update(dt)` adds gravity. `flap()` sets an upward velocity and plays `jump.wav`. The sprite from `ghosty.png` is drawn at full size. The hitbox is a rectangle inset from the sprite bounds by a small margin and is used only for collisions. In `ready` the Ghost is held in place and `update` is not called. | 1.1, 1.3, 1.4 |
| Pipe manager | Keeps an array of Pipes. Moves each left by `speed * dt`, spawns a new Pipe when spacing is reached, removes Pipes past the left edge. Gap height rule: the new gap's vertical position is chosen at random, but its change from the previous gap is limited to a maximum delta, and the gap stays within the screen bounds (clear of the ground and top). The maximum delta is derived at implementation from what the Ghost can climb or fall between two Pipes, given flap strength, gravity, Pipe speed and spawn spacing. | 2.1, 2.2, 2.3, 2.4 |
| Cloud manager | Keeps a small array of Clouds, each with a random `x`, `y` and size. `randomize()` re-places all Clouds and runs on load and on entering `ready`. `update(dt)` runs only in `playing` and moves each Cloud left at a speed lower than the Pipe speed (a fraction of it). When a Cloud has fully left the left edge, it is placed just beyond the right edge with a new random `y` and size. Clouds are frozen in `ready` and `gameover`, and are not part of the collision check or Scoring. | 7.1, 7.2, 7.3 |
| Scoring | Each Pipe has a `passed` flag. When the Ghost's x passes the Pipe's right edge, set the flag and increment `score`. Tracks `best` for the session. | 3.1, 5.1 |
| Collision check | Rectangle overlap between the Ghost hitbox and each Pipe's top and bottom parts, plus bounds checks of the hitbox against the ground and top of the screen. On hit it calls `endRound()`. | 4.1, 4.2 |
| Round control | `endRound()` sets state to `gameover`, updates `best`, plays `game_over.wav`. `reset()` sets state to `ready`, clears all Pipes, resets the Ghost to its starting position, sets `score = 0`, and calls the Cloud manager's `randomize()`. | 1.1, 4.3, 5.1, 5.2, 5.3, 7.1 |
| Renderer | Draws the background, then Clouds (behind everything else), then Pipes, Ghost and the Score during play. In `ready` it draws the "press space or click to start" hint. On game over it draws the final Score and best Score with a restart hint. | 3.2, 5.1, 6.1 |
| Audio | Wraps `new Audio('assets/jump.wav')` and `new Audio('assets/game_over.wav')`. Resets `currentTime` before each play so rapid flaps replay the sound. | 1.4, 4.3 |

## Data Models

```js
state: 'ready' | 'playing' | 'gameover'
ghost: { x, y, vy, w, h, hitbox: { offsetX, offsetY, w, h } }   // hitbox inset from the sprite bounds; vy in units per second
pipe:  { x, gapY, gapH, passed }   // top part: 0..gapY, bottom part: gapY+gapH..ground
cloud: { x, y, w, h }              // decorative only; speed is a shared constant below Pipe speed
score: number   // current round
best:  number   // highest score this session, kept in memory only
```

## Error Handling

The workshop scope excludes asset and audio failure handling. The only guard is that `audio.play()` rejections (for example, browsers blocking audio before the first user gesture) are caught and ignored so they do not stop the game loop.

## Testing Strategy

Property-based testing does not apply. The game is mostly canvas rendering, input handling and audio playback, which are UI and side-effect behaviors with no meaningful "for all inputs" statements. Tests are therefore omitted from this prototype, as allowed by the workshop rules, and no `tests/` folder is added. Verification is manual in the browser at `/app/` on port 8081:

- Run without a build step: serve with `python3 -m http.server 8081` from the repo root and open `/app/index.html`, with no install or build.
- Retro style: the Ghost, Pipes, background, Clouds and Score look pixel-art, with crisp, unsmoothed rendering.
- On load the Ghost is held in place, Clouds are visible, no Pipes exist, and a "press space or click to start" hint is shown.
- The first space or click starts the Round and flaps. Nothing moves before it.
- Pressing space does not scroll the page.
- Space or click flaps the Ghost and plays the jump sound.
- Speed is consistent: the Ghost, Pipes and Clouds feel the same on displays with different refresh rates, and returning from another tab does not cause a jump.
- Pipes scroll left, gap heights vary, and off-screen Pipes are removed.
- Over a long run, every gap is reachable from the previous one and stays within the screen.
- Clouds appear in the background at varied positions and sizes, drift left more slowly than the Pipes, and are drawn behind Pipes and the Ghost.
- A Cloud that leaves the left edge reappears at the right edge with a new random position and size.
- Clouds are frozen in the Ready State and on the game over screen, and are placed at new positions after a restart.
- Flying through or touching a Cloud has no effect on collisions or the Score.
- The Score increases by one per Pipe passed and is visible during play.
- Hitbox fairness: a Round ends only when the visible sprite body touches a Pipe, the ground or the top. Brushing the transparent sprite edge does not.
- Hitting a Pipe, the ground or the top ends the round and plays the game over sound.
- The game over screen shows the final and best Score. Space or click returns to the Ready State with a Score of zero, no Pipes, and the Ghost at its starting position.
