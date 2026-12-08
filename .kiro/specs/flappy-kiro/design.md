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
- Sky: a midnight vertical linear gradient from `COLOR_SKY_TOP` #070b1f (deep navy) at the top to `COLOR_SKY_BOTTOM` #1b2f5e (dark blue) near the ground. It is created once at startup and reused every frame, so there is no per-frame allocation. The ground, Pipes and Clouds stay rectangle-based pixel art. Requirement 8.1.
- Palette: midnight theme. Pipes are cool cyan-blue: base #2f8fbf, highlight strip #8fdcf5, shading strip #1f6489, outline #081c2c. The bright body contrasts with the navy sky. Ground: fill #141b33, top strip #3d5a8c, shade blocks #0d1224. Clouds stay white #ffffff with shade #dcecef. Text stays white #ffffff with a black outline. The title stays #ffd23f, which reads clearly on navy. The panel colors are unchanged. Colors change only in rendering, with no gameplay effect. Requirement 8.7.
- Text: "Press Start 2P" is loaded through a Google Fonts `<link>` in `index.html`, and `document.fonts.load` is called at startup with its rejection caught and ignored. Canvas text is redrawn every frame, so it switches to the pixel font once loaded. The monospace fallback applies offline. Requirement 8.2.
- Constraint: existing physics, controls, scoring, collisions and restart behavior stay unchanged. The project stays dependency-free with no build step.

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
| Input handler | Listens for `keydown` (space) and `mousedown` on the canvas. On space it calls `preventDefault()` so the page does not scroll, then ignores `event.repeat` keydown events so one press gives one flap. In `ready` it starts the Round (state becomes `playing`) and calls `flap()`. In `playing` it calls `flap()`. In `gameover` it calls `reset()`. | 1.2, 1.4, 1.5, 1.7, 5.2 |
| Game loop | Computes `dt` from the `requestAnimationFrame` timestamp, clamped to a maximum, and passes it to each update. | 1.6 |
| Ghost | Holds `y`, vertical velocity (units per second) and a hitbox. `update(dt)` adds gravity. `flap()` sets an upward velocity and plays `jump.wav`. The sprite source (`app/assets/ghosty.png`, 1290x1567) is drawn scaled to `GHOST_WIDTH` (48 px) wide, with the height from the aspect ratio. To avoid a ~27x downscale every frame, it is pre-scaled once in `onload` into a small offscreen canvas (smoothing on for this one-time downscale, so the result is clean), and the loop draws that canvas with `imageSmoothingEnabled = false`. This is the measured exception to the "no offscreen canvases" standard. The original asset is not modified. The hitbox is a rectangle inset from the sprite bounds by a small margin and is used only for collisions. In `ready` the Ghost is held in place and `update` is not called. The sprite height and hitbox height are computed once in the image `onload` handler from the sprite aspect ratio, so drawing only reads state. Behavior is the same as before, because the hitbox used to be corrected on the first drawn frame. | 1.1, 1.3, 1.4, 4.1, 4.2 |
| Pipe manager | Keeps an array of Pipes. Moves each left by `speed * dt`, spawns a new Pipe when spacing is reached, removes Pipes past the left edge. Gap height rule: the new gap's vertical position is chosen at random, but its change from the previous gap is limited to a maximum delta, and the gap stays within the screen bounds (clear of the ground and top). The maximum delta is derived at implementation from what the Ghost can climb or fall between two Pipes, given flap strength, gravity, Pipe speed and spawn spacing. | 2.1, 2.2, 2.3, 2.4 |
| Cloud manager | Keeps exactly 3 Clouds (`CLOUD_COUNT = 3`) in an array. Parallax is unchanged (speed is a fraction of the Pipe speed). Each Cloud has a random `x`, `y` and size. `randomize()` re-places all Clouds and runs on load and on entering `ready`. `update(dt)` runs only in `playing` and moves each Cloud left at a speed lower than the Pipe speed (a fraction of it). When a Cloud has fully left the left edge, it is placed just beyond the right edge with a new random `y` and size. Minimum spacing: two Clouds are too close when their rectangles, expanded by `CLOUD_MIN_GAP` on every side, overlap. On load and reset, positions are sampled at random with a bounded number of retries, with a fallback to evenly spaced horizontal slots with jitter, so the rule always holds for 3 Clouds. On recycle, the Cloud is placed beyond the right edge, then pushed further right until it is clear of every other Cloud. Placement on load, reset, fallback and recycle all use the same exact `CLOUD_MIN_GAP` rule with no extra slack. Clouds then scroll by `x -= speed * dt` in floating point, so a pair placed exactly `CLOUD_MIN_GAP` apart can read a few 1e-14 px closer later. This is invisible, because drawing rounds x to whole pixels, so tests compare spacing with a documented tolerance (`SPACING_EPSILON`, 1e-6 px). All Clouds share one speed, so spacing is preserved while scrolling. Random sizes, random `y` and the parallax fraction are unchanged. Clouds are frozen in `ready` and `gameover`, and are not part of the collision check or Scoring. | 7.1, 7.2, 7.3, 7.4, 7.5 |
| Scoring | Each Pipe has a `passed` flag. When the Ghost's x passes the Pipe's right edge, set the flag and increment `score`. Tracks `best` for the session. | 3.1, 5.1 |
| Collision check | Rectangle overlap between the Ghost hitbox and each Pipe's top and bottom parts, including their caps (`PIPE_CAP_HEIGHT` tall, `PIPE_CAP_OVERHANG` wider on each side), so the collision shape matches what is drawn, plus bounds checks of the hitbox against the ground and top of the screen. On hit it calls `endRound()`. | 4.1, 4.2 |
| Round control | `endRound()` sets state to `gameover`, updates `best`, plays `game_over.wav`. `reset()` sets state to `ready`, clears all Pipes, resets the Ghost to its starting position, sets `score = 0`, and calls the Cloud manager's `randomize()`. | 1.1, 4.3, 5.1, 5.2, 5.3, 7.1 |
| Renderer | Draws the gradient sky, then Clouds (behind everything else), then Pipes, Ghost and the Score during play. Text is outlined for readability. In `ready` the title sits above the Ghost and the two hint lines sit below the Ghost's sprite (Ghost at GHOST_START_X 120, GHOST_START_Y 280, 48x58 px, so y 280-338). The hint lines are centered at about y 400 and 436, clear of the Ghost and above the ground at 560. The Ghost start position is unchanged, because it is gameplay. On game over it draws the final Score and best Score with a restart hint on a semi-transparent dark panel. | 3.2, 5.1, 6.1, 8.1, 8.2, 8.3, 8.4 |
| Pure logic module | `app/logic.js` exposes pure functions with no DOM access: `clampDt`, `pickGapY`, `overlaps`, `isCollidingWithPipe`, `scorePassedPipes`, `nextState` (the state transitions), and the Cloud placement helpers. It takes a random function as a parameter so tests can be deterministic. It is loaded in `index.html` with a plain `<script>` before `game.js`, and attaches to one namespace (`window.FlappyLogic`) plus `module.exports` for Node. `game.js` calls it, and behavior is identical. | 1.6, 2.3, 3.1, 4.1, 4.2, 7.5 |
| Page | `index.html` includes `<link rel="icon" type="image/png" href="assets/favicon.png">`, a 32x32 icon generated once from `ghosty.png` (which stays unchanged), so the browser stops requesting a missing /favicon.ico. | 8.5 |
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

## Deployment

The game is hosted on AWS as a static site, defined with AWS CDK v2 (JavaScript) in a separate `infra/` package. The game in `app/` stays dependency-free: only `infra/` has a `package.json`, and its lockfile is committed.

- One CloudFormation stack, `flappy-kiro-web`, in `us-east-1`.
- A private S3 bucket (all public access blocked, S3-managed encryption, HTTPS-only bucket policy, bucket-owner-enforced ownership) holds the contents of `app/` only.
- A CloudFront distribution serves the bucket through Origin Access Control, redirects HTTP to HTTPS, and uses `index.html` as the default root object. The default `*.cloudfront.net` domain and certificate are used, because the workshop account has no ACM or Route 53 permissions.
- `BucketDeployment` uploads `app/`, prunes removed files, and invalidates `/*` in CloudFront on every deploy that changes a file. Objects get `Cache-Control: public, max-age=0, s-maxage=86400`, so CloudFront caches for a day until the next invalidation, while browsers revalidate and pick up a new version straight away.
- Cleanup: the bucket uses `RemovalPolicy.DESTROY` with `autoDeleteObjects`, and both helper Lambda functions log to stack-owned log groups with `RemovalPolicy.DESTROY`, so `cdk destroy flappy-kiro-web` removes every resource the stack created. Only CDK's small staged asset files remain in the shared bootstrap bucket, which the workshop protects.
- Never deploy, change or destroy the `kiro-ide-browser` or `cdk-bootstrap` stacks. Always name `flappy-kiro-web` explicitly, never `--all`.

## Testing Strategy

Property-based testing does not apply. The game is mostly canvas rendering, input handling and audio playback, which are UI and side-effect behaviors with no meaningful "for all inputs" statements.

Lightweight automated tests use the built-in Node test runner (`node --test`, run from the repo root, auto-discovers `tests/*.test.js`) with no dependencies, against `app/logic.js`. They cover: gap bounds and `MAX_GAP_DELTA` reachability, AABB collision including caps, exactly one point per Pipe, dt clamping, state transitions, and Cloud minimum spacing. The automated tests also cover a drift check that parses the numeric constants from `app/game.js` and compares them with `tests/constants.js`, the Cloud slot fallback forced explicitly, repeated Cloud recycling keeping `CLOUD_MIN_GAP`, collision boundary cases (exact gap edges and the cap overhang columns on both sides), and scoring with Pipes moving left by `PIPE_SPEED * dt`, including a clamped large dt. The Cloud scrolling tests cover layouts from random placement and from the slot fallback, with the spacing tolerance. A deterministic flight simulation steps the Ghost with the real gravity, flap velocity and hitbox at both 60 and 120 FPS, using one shared controller for every case. It covers the worst-case `MAX_GAP_DELTA` climb and fall, starting from both the near and the far edge of the previous gap. Any case the controller cannot fly is cross-checked with an exhaustive search over flap timings before it is reported as unreachable. Rendering, audio and input feel are still checked manually in the browser at `/app/` on port 8081:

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
- The sky is a smooth navy to dark blue midnight gradient with no horizontal stripes.
- Pipes are cool cyan-blue and stand out clearly against the sky, and the ground is midnight-matched.
- Exactly 3 white, well-spaced Clouds are visible, and they drift more slowly than the Pipes (parallax).
- On the ready screen no text overlaps the Ghost.
- Text is drawn in the Press Start 2P pixel font, and falls back to monospace when offline.
- The ready screen shows "FLAPPY KIRO" above the start hint.
- The game over text sits on a semi-transparent dark panel.
- The tab shows the Ghost favicon (`assets/favicon.png`), and the console shows no 404 for /favicon.ico.
- Holding the space key gives one flap, and Clouds never overlap or cluster.
