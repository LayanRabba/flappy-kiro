# Project Structure

```
app/                 Game files; entry point is app/index.html
  index.html         Page with the <canvas>
  style.css          Styles
  logic.js           Pure helpers (gaps, collision, scoring, state, clouds), loaded before game.js
  game.js            Game loop, state and rendering
  assets/            ghosty.png, favicon.png, jump.wav, game_over.wav
img/                 Screenshots (example-ui.png), not used by the game
.kiro/specs/flappy-kiro/   requirements.md, design.md, tasks.md
.kiro/steering/      Steering docs
.kiro/agents/        code-reviewer.md (read-only reviewer)
.kiro/hooks/         3 hook JSON files (js-syntax-check, game-logic-validation, post-task-audit; post-task-audit is disabled by default)
.kiro/skills/        flappy-kiro-qa (SKILL.md, scripts/check.sh, references/browser-checklist.md)
tests/               *.test.js and constants.js, run with `node --test` from the repo root
infra/               AWS CDK v2 app (JavaScript) that deploys app/ to S3 + CloudFront
  bin/flappy-kiro-web.js            CDK app entry point (stack flappy-kiro-web, us-east-1)
  lib/flappy-kiro-web-stack.js      Bucket, distribution, BucketDeployment, log groups
  cdk.json, package.json, package-lock.json   CDK config and pinned dependencies (lockfile committed)
```

## Rules

- All game code and assets go under `app/`; assets under `app/assets/`.
- Reference assets and scripts with relative paths so they load under `/app/`.
- Keep the game small: `index.html` plus optional `game.js` and `style.css`. No new dependencies or build tooling in `app/` or `tests/`.
- Deployment code lives only in `infra/` and never changes the game. `cdk.out/` is generated and ignored.
- Game components (as functions/objects in `game.js`): input handler, game loop, Ghost, Pipe manager, Cloud manager, scoring, collision check, round control (`endRound()`, `reset()`), renderer, audio wrapper.
- Follow `.kiro/specs/flappy-kiro/tasks.md` for implementation order. Do not add features beyond the spec.
