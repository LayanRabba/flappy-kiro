# Browser checklist

Source of truth: the manual checks in `.kiro/specs/flappy-kiro/design.md`, section "Testing Strategy". Walk through every bullet there. Do not duplicate it here.

## Setup

1. From the repo root run `python3 -m http.server 8081`. Never use port 8080.
2. Open `/app/index.html` in a browser.
3. Open the developer console before the first input, and reload once.

## Console checks

- No 404 for any asset (`ghosty.png`, `favicon.png`, `jump.wav`, `game_over.wav`, `/favicon.ico`).
- No favicon error.
- No uncaught errors or exceptions during a full Round: ready, play, crash, restart.
- Audio autoplay warnings before the first input are acceptable.

## Reporting

Report a browser check as passed only if it was performed in a browser. Otherwise report "not run".
