# Implementation Plan: Flappy Kiro

## Overview

Build the game in plain HTML, CSS and JavaScript (Canvas 2D, no build step) under `app/`. Tasks build up from the page and game loop to the Ghost, Pipes, Clouds, scoring, collisions and restart. Tests are omitted: the design calls for manual verification and `tests/` does not exist.

## Tasks

- [ ] 1. Set up page, game loop and state machine
  - Create `app/index.html` with a `<canvas>`, and `app/style.css` and `app/game.js` using relative paths
  - Add constants block for tuning values, `ready`/`playing`/`gameover` state, and a `requestAnimationFrame` loop with clamped `dt`
  - Disable image smoothing and draw a pixel-style background and "press space or click to start" hint
  - _Requirements: 1.1, 1.6, 6.1, 6.2_

- [ ] 2. Implement Ghost, input and audio
  - [ ] 2.1 Add Ghost, flap input and sounds
    - Load `assets/ghosty.png`, hold the Ghost in place in `ready`, apply gravity in `playing`
    - Handle space (with `preventDefault()`) and canvas click: start Round and flap from `ready`, flap in `playing`
    - Add Audio wrapper for `jump.wav` and `game_over.wav` that resets `currentTime` and ignores `play()` rejections
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ] 3. Implement Pipes, scoring and collisions
  - [ ] 3.1 Add Pipe manager
    - Scroll Pipes left by `speed * dt`, spawn by spacing, remove Pipes past the left edge
    - Pick random gap heights limited to a max delta from the previous gap and within screen bounds
    - Draw rectangle-based pixel-art Pipes
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.1_

  - [ ] 3.2 Add scoring and score display
    - Increment `score` when the Ghost passes a Pipe's right edge, using a `passed` flag
    - Draw the Score during play
    - _Requirements: 3.1, 3.2_

  - [ ] 3.3 Add collision detection and game over
    - Check the inset Ghost hitbox against Pipe parts, ground and top of the screen
    - `endRound()` sets `gameover`, updates `best`, plays `game_over.wav`
    - _Requirements: 4.1, 4.2, 4.3_

- [ ] 4. Implement Clouds
  - [ ] 4.1 Add Cloud manager
    - Create Clouds with random position and size via `randomize()`, called on load
    - Scroll left at a fraction of Pipe speed during `playing`, recycle past the right edge with new random `y` and size
    - Draw Clouds behind Pipes and the Ghost
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 5. Implement game over screen and restart
  - [ ] 5.1 Add game over overlay and reset
    - Draw final Score and session best with a restart hint
    - On space or click in `gameover`, `reset()` to `ready`: score 0, clear Pipes, reset Ghost, call Cloud `randomize()`
    - _Requirements: 5.1, 5.2, 5.3, 7.1_

- [ ] 6. Final checkpoint - Manual browser verification
  - Serve with `python3 -m http.server 8081` from the repository root and open `/app/index.html` on port 8081
  - Walk through the manual checks listed in the Testing Strategy section of `design.md` (start state, flap and sound, pipes and scoring, collisions, clouds, game over and restart)
  - Ask the user if questions arise.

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
    { "id": 7, "tasks": ["6"] }
  ]
}
```
