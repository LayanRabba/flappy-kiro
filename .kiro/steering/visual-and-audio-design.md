# Visual and Audio Design

Rendering rules (draw order, pixel-art, canvas state) are in `game-coding-standards.md`. This file covers the look and sounds. Source: Requirements 6, 7 and 8 and `design.md`.

## Palette (constants in `app/game.js`)

- Sky: `COLOR_SKY_TOP` `#070b1f` to `COLOR_SKY_BOTTOM` `#1b2f5e` (midnight).
- Ground: `COLOR_GROUND` `#141b33`, top strip `COLOR_GROUND_TOP` `#3d5a8c`, shade `COLOR_GROUND_DARK` `#0d1224`.
- Pipes: `COLOR_PIPE` `#2f8fbf`, light `COLOR_PIPE_LIGHT` `#8fdcf5`, dark `COLOR_PIPE_DARK` `#1f6489`, outline `COLOR_PIPE_OUTLINE` `#081c2c`.
- Clouds: `#ffffff`, shade `#dcecef`.
- Text: white `#ffffff` with a black `#000000` outline.
- Title (`COLOR_TITLE`): `#ffd23f`.
- Game over panel: fill `COLOR_PANEL` `rgba(0, 0, 0, 0.55)`, border `COLOR_PANEL_BORDER` `#ffffff`.

## Scene

- The sky is a vertical gradient created once at startup and reused every frame. No horizontal stripes.
- Exactly 3 Clouds (`CLOUD_COUNT`) drift at `CLOUD_SPEED_FRACTION` (0.4) of the Pipe speed.
- Clouds keep at least `CLOUD_MIN_GAP` (48 px) of spacing on load, reset and recycle (exact rule on load, reset and recycle; tests allow SPACING_EPSILON for float drift while scrolling).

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
