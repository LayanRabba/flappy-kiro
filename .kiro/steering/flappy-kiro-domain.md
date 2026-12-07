# Flappy Kiro Domain

Terms are defined in the Glossary of `.kiro/specs/flappy-kiro/requirements.md`. Use them exactly. Data fields are in `design.md` (Data Models).

| Term | Meaning | Spec |
|---|---|---|
| Ghost | Player character, `ghosty.png` | Req 1 |
| Hitbox | Inset rectangle used only for Ghost collisions | Req 4 |
| Pipe | Obstacle pair with a gap | Req 2 |
| Cloud | Decorative background shape, no effect on collisions or Score | Req 7 |
| Score | Pipes passed in the current Round | Req 3 |
| Round | From first input in Ready State to a collision | Req 1, 4 |
| Ready State | Waiting for first input, nothing moves | Req 1 |

## State transitions

- `ready` -> `playing`: space or click (also flaps).
- `playing` -> `gameover`: Ghost Hitbox touches a Pipe, the ground or the top of the screen.
- `gameover` -> `ready`: space or click. Score returns to 0, Pipes are cleared, Ghost and Clouds are reset. `best` is kept in memory for the session.

## Out of scope

- Touch and mobile input, resizing and high-DPI scaling, pausing on tab switch, asset or audio failure handling, input debouncing.
- Persistent best score, extra features beyond the spec, frameworks and build tooling (see `tech.md`).
