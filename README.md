# Flappy Kiro

A retro, browser-based Flappy Bird-style game. Guide the ghost through the pipes.

## Example UI

![Flappy Kiro UI](img/example-ui.png)

## Resources

- `app/` - The game: `index.html`, `game.js`, `logic.js` (pure helpers), `style.css`, `assets/` (sprite, favicon, sounds)
- `tests/` - `node --test` tests for `app/logic.js`
- `img/` - Screenshots and images

## How to run

From the repository root:

```bash
python3 -m http.server 8081
```

Then open `/app/index.html` (served at `/app/` in the workshop browser).

## Controls

Space or click to flap. The same input starts a round and restarts after game over.

## Tests
From the repository root:
```bash
node --test
```
QA check: `bash .kiro/skills/flappy-kiro-qa/scripts/check.sh`

## Kiro workspace config

`.kiro/specs` (requirements, design, tasks), `.kiro/steering` (project rules), `.kiro/agents` (code reviewer), `.kiro/hooks` (quality checks), `.kiro/skills` (QA skill).
