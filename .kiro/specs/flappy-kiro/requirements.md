# Requirements Document

## Introduction

Flappy Kiro is a retro, browser-based endless scroller. The player guides a ghost character through gaps in pipes. The Game starts in a ready state and begins play on the first input. The look follows a classic Flappy Bird-style retro design.

## Glossary

- **Game**: The Flappy Kiro application running in a browser, served from app/index.html.
- **Ghost**: The player character, drawn with app/assets/ghosty.png.
- **Hitbox**: The rectangle used for Ghost collision, fitted to the visible sprite and slightly smaller than the image bounds.
- **Pipe**: An obstacle pair with a gap that the Ghost must pass through. Each Pipe part has a body and a slightly wider cap at the gap edge. Both count for collisions.
- **Cloud**: A decorative background shape that does not affect collisions or Score.
- **Score**: The number of Pipes the Ghost has passed in the current round.
- **Ready State**: The state before a round begins, in which the Game waits for the first player input.
- **Round**: A period of play that begins on the first input from the Ready State and ends on a collision.

## Requirements

### Requirement 1: Ready State and Flap Control

**User Story:** As a player, I want to start the game when I am ready and control the ghost with one input, so that I can fly through the pipes.

#### Acceptance Criteria

1. WHEN the Game loads, THE Game SHALL enter the Ready State with the Ghost held in place.
2. WHEN the player presses the space key or clicks the canvas in the Ready State, THE Game SHALL begin a Round.
3. WHILE a Round is in progress, THE Game SHALL pull the Ghost downward.
4. WHEN the player presses the space key or clicks the canvas during a Round, THE Game SHALL move the Ghost upward and play app/assets/jump.wav.
5. WHEN the player presses the space key, THE Game SHALL prevent the browser's default scrolling.
6. THE Game SHALL advance Ghost movement and Pipe scrolling by the elapsed time between frames, so that speeds are consistent across display refresh rates.
7. WHILE the space key is held down, THE Game SHALL ignore the repeated key events, so that one press gives one flap.

### Requirement 2: Endless Pipes

**User Story:** As a player, I want an endless stream of reachable pipes, so that the game keeps going as long as I survive.

#### Acceptance Criteria

1. WHILE a Round is in progress, THE Game SHALL scroll Pipes from right to left.
2. WHILE a Round is in progress, THE Game SHALL generate new Pipes with gaps at varying heights.
3. THE Game SHALL place every generated gap at a height the Ghost can physically reach from the previous gap using flap and gravity.
4. WHEN a Pipe leaves the left edge of the screen, THE Game SHALL remove that Pipe.

### Requirement 3: Scoring

**User Story:** As a player, I want to earn points, so that I can measure my progress.

#### Acceptance Criteria

1. WHEN the Ghost passes a Pipe, THE Game SHALL increase the Score by one.
2. WHILE a Round is in progress, THE Game SHALL display the current Score.

### Requirement 4: Game Over

**User Story:** As a player, I want the round to end on a crash, so that the game has a challenge.

#### Acceptance Criteria

1. IF the Ghost Hitbox touches a Pipe, THEN THE Game SHALL end the Round.
2. IF the Ghost Hitbox touches the ground or the top of the screen, THEN THE Game SHALL end the Round.
3. WHEN a Round ends, THE Game SHALL play app/assets/game_over.wav.

### Requirement 5: Restart

**User Story:** As a player, I want to restart quickly, so that I can try for a better score.

#### Acceptance Criteria

1. WHEN a Round ends, THE Game SHALL display the final Score and the highest Score reached in the current session.
2. WHEN the player presses the space key or clicks the canvas after a Round ends, THE Game SHALL enter the Ready State with a Score of zero.
3. WHEN the Game enters the Ready State after a Round, THE Game SHALL remove all Pipes and reset the Ghost to its starting position.

### Requirement 6: Retro Look

**User Story:** As a player, I want a retro look, so that the game feels like a classic arcade title.

#### Acceptance Criteria

1. THE Game SHALL render the Ghost, Pipes, background, and Score in a pixel-art retro style.
2. THE Game SHALL run in a web browser from app/index.html without a build step.

### Requirement 7: Parallax Clouds

**User Story:** As a player, I want drifting clouds in the background, so that the scene feels deeper and alive.

#### Acceptance Criteria

1. WHEN the Game loads or the Game enters the Ready State, THE Game SHALL place Clouds at new random positions and random sizes.
2. WHILE a Round is in progress, THE Game SHALL scroll Clouds from right to left at a speed lower than the Pipe scroll speed.
3. WHEN a Cloud has fully left the left edge of the screen, THE Game SHALL place that Cloud just beyond the right edge with a new random vertical position and a new random size.
4. THE Game SHALL show exactly 3 Clouds.
5. THE Game SHALL keep at least a minimum distance between any two Clouds when they are placed on load, on entering the Ready State and when recycled, so that Clouds do not overlap or cluster.

### Requirement 8: Readability and Branding

**User Story:** As a player, I want a clean, readable retro screen, so that I can read the title, score and results at a glance.

#### Acceptance Criteria

1. THE Game SHALL draw the sky as a smooth deep navy to dark blue midnight vertical gradient instead of horizontal stripes.
2. THE Game SHALL draw all text in a retro arcade pixel font (Press Start 2P, loaded from Google Fonts), with a monospace fallback when the font is unavailable.
3. WHILE the Game is in the Ready State, THE Game SHALL show the title "FLAPPY KIRO" above the start hint.
4. WHEN a Round ends, THE Game SHALL draw the game over text on a semi-transparent dark panel.
5. THE Game SHALL use a small favicon generated from app/assets/ghosty.png (app/assets/favicon.png), leaving the original sprite unchanged.
6. WHILE the Game is in the Ready State, THE Game SHALL draw the title and start hint so that they do not overlap the Ghost.
7. THE Game SHALL draw the Pipes and ground in colors that match the midnight palette, using cool tones that contrast clearly with the sky, and the Clouds in white.
