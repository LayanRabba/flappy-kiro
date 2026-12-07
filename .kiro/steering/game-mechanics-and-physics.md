# Game Mechanics and Physics

Baseline tuning values from `app/game.js`. Rules for how to write physics code are in `game-coding-standards.md`.

| Constant | Value | Unit |
|---|---|---|
| `GRAVITY` | 1500 | px/s^2 |
| `FLAP_VELOCITY` | 430 | px/s |
| `PIPE_SPEED` | 160 | px/s |
| `PIPE_SPACING` | 240 | px |
| `PIPE_GAP_HEIGHT` | 170 | px |
| `MAX_GAP_DELTA` | 140 | px |
| `HITBOX_MARGIN` | 6 | px |
| `MAX_DT` | 0.05 | s |

Do not change these values unless the user explicitly asks.

## Reachability

- One flap rises about 62 px (`FLAP_VELOCITY^2 / (2 * GRAVITY)`).
- Falling 140 px takes about 0.43 s (`sqrt(2 * 140 / GRAVITY)`).
- Pipes are `PIPE_SPACING / PIPE_SPEED` = 1.5 s apart, so the Ghost has time to flap several times to climb or to fall `MAX_GAP_DELTA`.
- Gaps also stay at least `GAP_EDGE_MARGIN` from the top and the ground.

## When changing physics

Changing `GRAVITY`, `FLAP_VELOCITY`, `PIPE_SPEED`, `PIPE_SPACING` or `PIPE_GAP_HEIGHT` requires re-deriving `MAX_GAP_DELTA` with the numbers above, then replaying several rounds (see the checklist in `design.md`).
