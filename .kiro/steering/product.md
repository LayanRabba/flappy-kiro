# Product

Flappy Kiro is a retro, browser-based endless scroller in the style of Flappy Bird. The player guides a ghost character (`app/assets/ghosty.png`) through gaps in scrolling pipes.

- One-input control: space key or canvas click flaps the ghost.
- Flow: Ready state (waits for first input) -> Playing -> Game Over -> back to Ready on input.
- Score is pipes passed. Session best is kept in memory only (no persistence).
- Collisions with a pipe, the ground or the top of the screen end the round.
- Decorative clouds drift slower than pipes and never affect collisions or score.
- Pixel-art retro look. Sounds: `jump.wav` on flap, `game_over.wav` on crash.

Specs live in `.kiro/specs/flappy-kiro/` (requirements, design, tasks). Keep specs lean: this is a quick workshop prototype.
