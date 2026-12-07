# Project Structure

```
app/                 Game files; entry point is app/index.html
  index.html         Page with the <canvas>
  style.css          Styles (planned)
  game.js            Game logic (planned)
  assets/            ghosty.png, jump.wav, game_over.wav
img/                 Screenshots (example-ui.png), not used by the game
.kiro/specs/flappy-kiro/   requirements.md, design.md, tasks.md
.kiro/steering/      Steering docs
tests/               Not present; do not create placeholders
```

## Rules

- All game code and assets go under `app/`; assets under `app/assets/`.
- Reference assets and scripts with relative paths so they load under `/app/`.
- Keep the game small: `index.html` plus optional `game.js` and `style.css`. No new dependencies or build tooling.
- Game components (as functions/objects in `game.js`): input handler, game loop, Ghost, Pipe manager, Cloud manager, scoring, collision check, round control (`endRound()`, `reset()`), renderer, audio wrapper.
- Follow `.kiro/specs/flappy-kiro/tasks.md` for implementation order. Do not add features beyond the spec.
