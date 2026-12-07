---
name: flappy-kiro-qa
description: Quality assurance for the Flappy Kiro canvas game: run logic tests, syntax checks, code review, game logic and physics validation, performance checks, and a manual browser checklist. Use when verifying, reviewing, testing or QA-checking Flappy Kiro changes, before a release, or after editing app/game.js or app/logic.js.
compatibility: Node.js 18+ (built-in test runner), python3 (static server), and a browser for manual checks.
---

# Flappy Kiro QA

Report-only by default. Run the steps in order and finish with the report table.

References (do not copy their rules here):
- `.kiro/steering/game-coding-standards.md`
- `.kiro/steering/game-mechanics-and-physics.md`
- `.kiro/steering/visual-and-audio-design.md`
- `.kiro/steering/flappy-kiro-domain.md`
- `.kiro/steering/tech.md`
- `.kiro/specs/flappy-kiro/design.md`

## 1. Static checks

Run from the repo root:

```bash
bash .kiro/skills/flappy-kiro-qa/scripts/check.sh
```

It runs `node --check app/*.js`, `node --test` (from the repo root), `python3 -m json.tool` on `.kiro/hooks/*.json`, and confirms every `assets/...` path in `app/*.js` and `app/index.html` exists. It exits non-zero on failure. If `tests/` is missing it prints "tests/ not found, skipping"; report that as "not run", not "pass".

## 2. Code review

Invoke the `code-reviewer` custom agent (read-only) on `app/`. Tell it which files changed (for example `app/game.js`, `app/logic.js`) so it focuses on them. Include its findings in the report.

## 3. Game logic validation

Read `app/logic.js` and `app/game.js` and confirm, using the steering files for the values:
- State transitions are only `ready` -> `playing` -> `gameover` -> `ready`.
- `endRound()` runs once per Round (guarded) and plays `game_over.wav` once.
- `reset()` clears Pipes, resets the Ghost, sets Score to 0, re-randomizes Clouds, and keeps `best`.
- Physics constants match the table in `game-mechanics-and-physics.md` (unchanged unless the user asked).
- Gaps stay reachable: within `MAX_GAP_DELTA` of the previous gap and inside the screen edge margins.
- Each Pipe scores exactly once (`passed` flag).
- Collision covers the Pipe caps, the ground and the top of the screen, using the inset Hitbox.
- A held space key gives one flap (key repeat ignored).

## 4. Performance checks

Grep and read `app/game.js` for:
- Allocations per frame: `new `, `[]`, `{}` literals, `.map(`, `.filter(`, `.slice(` inside `update` and `draw` paths.
- `new Image`, `new Audio` or `createElement('canvas')` inside the loop. They belong at startup.
- `setInterval` or `setTimeout` used for game timing. Only one `requestAnimationFrame` loop is allowed.
- The sky gradient is created once at startup and reused.
- The Ghost sprite is pre-scaled once on load, not scaled every frame.
- Pipes are removed after leaving the left edge.
- Clouds are recycled, not recreated, and `CLOUD_COUNT` stays 3.

## 5. Browser verification

Serve `python3 -m http.server 8081` from the repo root (never port 8080), open `/app/index.html`, then follow the manual checks in `design.md` under Testing Strategy and `references/browser-checklist.md` (console checks: no 404s, no favicon error, no uncaught errors).

Only report browser checks as passed if they were actually performed in a browser. Otherwise report "not run".

## 6. Report format

| Check | Result (pass/fail/not run) | Evidence |
|---|---|---|
| Static checks (`check.sh`) | | exit code and key output lines |
| Code review | | reviewer findings |
| Game logic validation | | file and line references |
| Performance checks | | grep results |
| Browser verification | | what was done in the browser, or "not run" |

## Rules

- Report only. Do not edit files unless the user asks for fixes.
- Never modify physics constants.
- Never commit.
- Never deploy.
