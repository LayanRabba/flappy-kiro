# Visual and Audio Design

Rendering rules (draw order, pixel-art, canvas state) are in `game-coding-standards.md`. This file covers the look and sounds. Source: Requirements 6, 7 and 8 and `design.md`.

## Palette (constants in `app/game.js`)

- Sky: `COLOR_SKY_TOP` `#4fb3e8` to `COLOR_SKY_BOTTOM` `#d4eefa`.
- Ground: `#ded895`, top strip `#73bf2e`, shade `#c2b86a`.
- Pipes: `#73bf2e`, light `#9ce659`, dark `#558022`, outline `#2d4a12`.
- Clouds: `#ffffff`, shade `#dcecef`.
- Text: white `#ffffff` with a black `#000000` outline.
- Title (`COLOR_TITLE`): `#ffd23f`.
- Game over panel: fill `COLOR_PANEL` `rgba(0, 0, 0, 0.55)`, border `COLOR_PANEL_BORDER` `#ffffff`.

## Scene

- The sky is a vertical gradient created once at startup and reused every frame. No horizontal stripes.
- Exactly 3 Clouds (`CLOUD_COUNT`) drift at `CLOUD_SPEED_FRACTION` (0.4) of the Pipe speed.
- Clouds keep at least `CLOUD_MIN_GAP` (48 px) of spacing on load, reset and recycle.

## Text and screens

- Font: Press Start 2P loaded through a Google Fonts `<link>`, with `"Courier New", monospace` as fallback (`FONT`). Call `document.fonts.load` at startup and ignore rejection.
- All text is outlined and sized to fit the canvas.
- Ready screen: title "FLAPPY KIRO" above the start hint.
- Game over: final and best Score and a restart hint on a semi-transparent dark panel.
- Favicon: `<link rel="icon" type="image/png" href="assets/favicon.png">` in `index.html`.

## Sound

- `jump.wav` plays on every flap.
- `game_over.wav` plays once per Round, from `endRound()`.
- Audio wrapper details are in `game-coding-standards.md`.
