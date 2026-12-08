# Implementation Plan: Flappy Kiro

## Overview

Build the game in plain HTML, CSS and JavaScript (Canvas 2D, no build step) under `app/`. Tasks build up from the page and game loop to the Ghost, Pipes, Clouds, scoring, collisions and restart. Later tasks extract pure logic and add lightweight `node --test` tests.

## Tasks

- [x] 1. Set up page, game loop and state machine
  - Create `app/index.html` with a `<canvas>`, and `app/style.css` and `app/game.js` using relative paths
  - Add constants block for tuning values, `ready`/`playing`/`gameover` state, and a `requestAnimationFrame` loop with clamped `dt`
  - Disable image smoothing and draw a pixel-style background and "press space or click to start" hint
  - _Requirements: 1.1, 1.6, 6.1, 6.2_

- [x] 2. Implement Ghost, input and audio
  - [x] 2.1 Add Ghost, flap input and sounds
    - Load `assets/ghosty.png`, hold the Ghost in place in `ready`, apply gravity in `playing`
    - Handle space (with `preventDefault()`) and canvas click: start Round and flap from `ready`, flap in `playing`
    - Add Audio wrapper for `jump.wav` and `game_over.wav` that resets `currentTime` and ignores `play()` rejections
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 3. Implement Pipes, scoring and collisions
  - [x] 3.1 Add Pipe manager
    - Scroll Pipes left by `speed * dt`, spawn by spacing, remove Pipes past the left edge
    - Pick random gap heights limited to a max delta from the previous gap and within screen bounds
    - Draw rectangle-based pixel-art Pipes
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1_

  - [x] 3.2 Add scoring and score display
    - Increment `score` when the Ghost passes a Pipe's right edge, using a `passed` flag
    - Draw the Score during play
    - _Requirements: 3.1, 3.2_

  - [x] 3.3 Add collision detection and game over
    - Check the inset Ghost hitbox against Pipe parts, ground and top of the screen
    - `endRound()` sets `gameover`, updates `best`, plays `game_over.wav`
    - _Requirements: 4.1, 4.2, 4.3_

- [x] 4. Implement Clouds
  - [x] 4.1 Add Cloud manager
    - Create Clouds with random position and size via `randomize()`, called on load
    - Scroll left at a fraction of Pipe speed during `playing`, recycle past the right edge with new random `y` and size
    - Draw Clouds behind Pipes and the Ghost
    - _Requirements: 7.1, 7.2, 7.3_

- [x] 5. Implement game over screen and restart
  - [x] 5.1 Add game over overlay and reset
    - Draw final Score and session best with a restart hint
    - On space or click in `gameover`, `reset()` to `ready`: score 0, clear Pipes, reset Ghost, call Cloud `randomize()`
    - _Requirements: 5.1, 5.2, 5.3, 7.1_

- [x] 6. Final checkpoint - Manual browser verification
  - Serve with `python3 -m http.server 8081` from the repository root and open `/app/index.html` on port 8081
  - Walk through the manual checks listed in the Testing Strategy section of `design.md` (start state, flap and sound, pipes and scoring, collisions, clouds, game over and restart)
  - Ask the user if questions arise.

- [x] 7. Visual improvements
  - [x] 7.1 Gradient sky, 3 Clouds and favicon
    - Set `CLOUD_COUNT` to 3. Replace the striped sky bands with a vertical gradient created once at startup, keeping the ground and cloud parallax unchanged
    - Add the ghosty.png favicon link to `app/index.html`
    - _Requirements: 7.2, 7.4, 8.1, 8.5, 6.1_
  - [x] 7.2 Readable retro text, title and game over panel
    - Add the Google Fonts link for Press Start 2P, call `document.fonts.load` at startup and ignore rejection, and draw outlined text sized to fit the canvas
    - Draw the "FLAPPY KIRO" title in `ready` and a semi-transparent dark panel behind the game over text
    - _Requirements: 3.2, 5.1, 8.2, 8.3, 8.4_
  - [x] 7.3 Compute Ghost sprite and hitbox height on image load
    - Move the `ghost.h` and hitbox height calculation from `drawGhost`/`getGhostHitbox` into `ghostImage.onload`, with no change to collision behavior
    - _Requirements: 4.1, 4.2_

- [x] 8. Kiro workspace configuration
  - [x] 8.1 Create a read-only code-reviewer custom agent in `.kiro/agents/code-reviewer.md`
  - [x] 8.2 Create steering files `game-mechanics-and-physics.md`, `visual-and-audio-design.md` and `flappy-kiro-domain.md` in `.kiro/steering/`, consistent with the spec and without duplicating existing steering
  - [x] 8.3 Create workspace hooks in `.kiro/hooks/` for code quality and JS syntax validation, performance auditing, game state and logic validation, and documentation sync, with no recursive triggers

- [x] 9. Final checkpoint - Static verification and documentation
  - Check JS syntax, HTML and CSS, verify every asset path, confirm the favicon link, update README.md, and list the remaining issues
  - Do not claim browser verification unless it was performed

- [x] 10. Hook tuning and capability discovery
  - [x] 10.1 Verify the 4 hooks in `.kiro/hooks/` against the Kiro docs and reduce repeated executions
  - [x] 10.2 Report the AWS MCP server configuration and status, available Kiro Powers, and the Kiro CLI version (read-only, no installs)

- [x] 11. Extract pure logic
  - [x] 11.1 Create `app/logic.js` and switch game.js to use it, with identical behavior
    - _Requirements: 1.6, 2.3, 3.1, 4.1, 4.2_

- [x] 12. Clouds and assets
  - [x] 12.1 Cloud minimum spacing on load, reset and recycle
    - _Requirements: 7.1, 7.3, 7.4, 7.5_
  - [x] 12.2 Lightweight favicon generated from ghosty.png
    - _Requirements: 8.5_
  - [x] 12.3 Pre-scale the Ghost sprite once on load
    - _Requirements: 1.1, 6.1_

- [x] 13. Automated tests
  - [x] 13.1 Add `node --test` tests in `tests/` and update the steering no-tests convention
    - _Requirements: 1.7, 2.3, 3.1, 4.1, 4.2, 7.5_

- [x] 14. Kiro configuration and docs
  - [x] 14.1 Verify the code-reviewer agent configuration
  - [x] 14.2 Create a Flappy Kiro QA skill in the supported Agent Skills format
  - [x] 14.3 Update README.md and steering to match the code and remove outdated statements

- [x] 15. Final checkpoint - Run tests and static checks
  - Run `node --test` and `node --check` and report the real results. Do not claim browser verification.

- [x] 16. Final visual theme
  - [x] 16.1 Sunset palette for sky, Pipes and ground
    - Update the color constants in `app/game.js` only. Keep the Clouds white and keep 3 spaced Clouds unchanged
    - Update `.kiro/steering/visual-and-audio-design.md` palette to match
    - _Requirements: 8.1, 8.7_
  - [x] 16.2 Move the ready-screen hint lines below the Ghost
    - Change only the `READY_*` layout constants. Ghost start position and gameplay stay unchanged
    - _Requirements: 8.3, 8.6_

- [x] 17. Final checkpoint - Run all automated tests
  - Run `node --test` and `bash .kiro/skills/flappy-kiro-qa/scripts/check.sh` and report the real results. Do not claim browser verification.

- [x] 18. Midnight theme
  - [x] 18.1 Midnight palette for sky, Pipes and ground
    - Update only the color constants in `app/game.js`. Clouds stay white and the 3-Cloud spacing is unchanged
    - Update the `.kiro/steering/visual-and-audio-design.md` palette to match
    - _Requirements: 8.1, 8.7_

- [x] 19. Extend automated tests for code-review findings
  - [x] 19.1 Add the constants drift test, the Cloud fallback and repeated recycle tests, the collision boundary cases, the moving-Pipe scoring test, and the deterministic flight-simulation reachability test in `tests/`. Do not change `app/`
    - _Requirements: 2.3, 3.1, 4.1, 4.2, 7.5_
  - [x] 19.2 Checkpoint: run `node --test` and the QA `check.sh`, and report the real results

- [x] 20. Address code-review findings on Cloud spacing precision and gap reachability tests
  - [x] 20.1 Cloud spacing precision: remove the one-off recycle slack so all placement uses the exact `CLOUD_MIN_GAP` rule, add a documented `SPACING_EPSILON` to the tests, and scroll random and fallback layouts for many frames
    - _Requirements: 7.1, 7.3, 7.5_
  - [x] 20.2 Gap reachability tests: near and far edge starts, 60 and 120 FPS, one shared controller, accurate names, and honest reporting of unreachable cases
    - _Requirements: 2.3_
  - [x] 20.3 Checkpoint: run `node --test` and the QA `check.sh`, and report the real results

- [x] 21. AWS deployment infrastructure (CDK, S3 and CloudFront)
  - [x] 21.1 Create the `infra/` CDK v2 package with the `flappy-kiro-web` stack described in the design's Deployment section. Do not change `app/`
  - [x] 21.2 Update `.gitignore` (keep `infra/package-lock.json`, ignore `cdk.out/`), the steering docs and README
  - [x] 21.3 Checkpoint: synthesize, run the IaC power's template validation and compliance checks, show `cdk diff`, and run `node --test`. Do not deploy

## Notes

- Tuning values (gravity, flap strength, speeds, gap size, spacing, hitbox margin) are chosen during implementation.
- Serve with `python3 -m http.server 8081` from the repository root, and open `/app/index.html`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["3.3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["6"] },
    { "id": 8, "tasks": ["7.1", "8.1", "8.2"] },
    { "id": 9, "tasks": ["7.2", "8.3"] },
    { "id": 10, "tasks": ["7.3"] },
    { "id": 11, "tasks": ["9"] },
    { "id": 12, "tasks": ["10.1", "10.2", "11.1"] },
    { "id": 13, "tasks": ["12.1", "12.2"] },
    { "id": 14, "tasks": ["12.3"] },
    { "id": 15, "tasks": ["13.1", "14.1", "14.2"] },
    { "id": 16, "tasks": ["14.3"] },
    { "id": 17, "tasks": ["15"] },
    { "id": 18, "tasks": ["16.1"] },
    { "id": 19, "tasks": ["16.2"] },
    { "id": 20, "tasks": ["18.1"] },
    { "id": 21, "tasks": ["17"] },
    { "id": 22, "tasks": ["19.1"] },
    { "id": 23, "tasks": ["19.2"] },
    { "id": 24, "tasks": ["20.1", "20.2"] },
    { "id": 25, "tasks": ["20.3"] },
    { "id": 26, "tasks": ["21.1"] },
    { "id": 27, "tasks": ["21.2"] },
    { "id": 28, "tasks": ["21.3"] }
  ]
}
```
