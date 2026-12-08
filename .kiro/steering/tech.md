# Tech Stack

- Plain HTML, CSS and JavaScript with the Canvas 2D API.
- No framework, bundler, package manager or build step. The game must run directly from `app/index.html`.
- Exception: `infra/` is a separate AWS CDK v2 package (JavaScript, CommonJS) that deploys `app/` to AWS. Its only dependencies are `aws-cdk-lib`, `constructs` and the `aws-cdk` CLI, pinned to exact versions, and `infra/package-lock.json` is committed. Nothing in `app/` or `tests/` may import from `infra/`. Do not add cdk-nag or other packages without asking.
- Dependency-free tests for pure logic live in `tests/`, run with `node --test` from the repo root (Node built-in runner, no packages). Do not add placeholder tests. Rendering, audio and input feel are verified manually in the browser.

## Commands

Serve from the repo root, then open `/app/index.html`:

```bash
python3 -m http.server 8081
```

Run the tests from the repo root (do not pass a directory argument, it fails on Node 24):

```bash
node --test
```

AWS deployment, from `infra/` (stack `flappy-kiro-web`, region `us-east-1`; details in the Deployment section of `design.md`):

```bash
npm ci                     # install the pinned CDK packages
npx cdk synth flappy-kiro-web
npx cdk diff flappy-kiro-web --no-change-set
npx cdk deploy flappy-kiro-web    # only with the user's explicit go-ahead
npx cdk destroy flappy-kiro-web   # only with the user's explicit go-ahead
```

- Always name the `flappy-kiro-web` stack. Never use `--all`, and never deploy, change or destroy the `kiro-ide-browser` or `cdk-bootstrap` stacks.
- Use port 8081 for any dev or web server. Never stop, kill or reuse anything on port 8080 (the Kiro IDE).
- The browser reaches the app under the `/app/` path prefix, so use relative asset paths (e.g. `assets/ghosty.png`), never absolute `/` paths.

## Code conventions

- One `requestAnimationFrame` loop with a state machine: `'ready' | 'playing' | 'gameover'`.
- Time-based movement: compute `dt` in seconds from the rAF timestamp, clamp it to a max, and multiply all velocities (units per second) by `dt`.
- Tuning values (gravity, flap strength, speeds, gap size, spawn spacing, hitbox margin, max dt) are named constants at the top of the script.
- Pixel-art rendering: `imageSmoothingEnabled = false`, rectangle-based pipes, clouds and background.
- Ghost collision uses an inset hitbox smaller than the sprite bounds.
- Call `preventDefault()` on the space key to stop page scrolling.
- Audio: reset `currentTime` before each play, and catch and ignore `play()` rejections.
- Pipe gap changes are limited to a max delta from the previous gap so every gap stays reachable and on screen.
- Draw order, back to front: background, clouds, pipes, ghost, score/overlay text.
