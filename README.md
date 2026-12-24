# Luthier Anemometer
### A 2D Mechanical Acoustic Adventure Puzzle Game

Built for a college World Record Event using **HTML5**, **CSS3**, **JavaScript**, and **Phaser 3**.

## Project File Structure
- `index.html` — Game webpage, Main Menu, Level Selection, HUD, and Victory Screen
- `style.css` — Steampunk brass/wood styling, analog dial gauges, and responsive layout
- `levels.js` — All 4 workshop level layouts, wind-speed math, and level unlock progression
- `game.js` — Phaser 3 scenes, animated player, rotating anemometers, friction switch, musical strings, and Web Audio sound effects
- `main.js` — Phaser setup, button wiring, and live analog gauge updates
- `assets/` — Local `phaser.min.js` library and `workshop-crest.svg` emblem
- `README.md` — Beginner instructions to run and play

## How to Run Locally

### Option 1: Double-Click `index.html`
Because the game uses standard `<script>` tags and a local copy of Phaser 3 inside `assets/`, you can simply double-click `index.html` to open it in Chrome, Edge, or Firefox.

### Option 2: Local Web Server (Recommended)
1. Open a terminal inside the `Luthier Anemometer` folder.
2. Run:
   ```bash
   python -m http.server 8080
   ```
3. Open your browser to `http://localhost:8080`.

## Controls
- **Left / Right Arrow Keys** (or **A / D**): Move left and right
- **Space** (or **W / Up Arrow**): Jump onto wooden benches
- **E**: Interact with machines, friction switch, musical strings, and exit door
- **Mouse**: Click directly on machines or use the calibration sliders and buttons
- **ESC**: Pause / Resume

## Four Levels
1. **Level 1 — The First Wind Machine (Easy)**: Rotate the bench anemometer until the analog gauge reads `55 kt`.
2. **Level 2 — The Tower of Equal Winds (Medium)**: Climb the workshop benches and equalize all 3 anemometers to `50 kt`.
3. **Level 3 — The Friction Chamber (Hard)**: Switch between `ZERO FRICTION` (fast spin) and `HIGH FRICTION` (slow, precise control) to brake all 3 rotors at their target angles (`90°`, `180°`, `270°`).
4. **Level 4 — The Final Symphony (Very Hard)**: Equalize and brake 3 anemometers to `60 kt` using friction modes AND tune all 3 musical strings into their green harmonic tension ranges!

## Keyboard Shortcuts & Troubleshooting
- **`R`** — Quick restart the current level
- **`M`** — Mute / unmute all workshop sound effects and ambient music
- **`ESC`** — Pause / resume the game
- **Sound not playing?** Click anywhere in the game window once (browsers block audio until the first user click).

## Level-by-Level Tips
- **Level 1**: Match the single bench anemometer to `55 kt` (green dial marker).
- **Level 2**: Jump up the tiered benches and equalize all 3 anemometers to `50 kt`.
- **Level 3**: Use `ZERO FRICTION` to move rotors quickly near `90°`, `180°`, and `270°`, then switch to `HIGH FRICTION` and press **Engage Brake Pin**.
- **Level 4**: Lock all 3 anemometers at `60 kt` using braking, then tune the 3 soundboard strings into `42–52 N`, `60–70 N`, and `78–88 N`.

## Release
- **Version**: `v1.0.0` — College World Record Event Edition
- **Total Levels**: 4 playable chambers with sequential progression, star ratings, analog gauges, friction modes, string tension tuning, and procedural Web Audio sound.

## Star Rating System
Each level awards **1 to 3 brass stars** (maximum **12 stars**) based on completion time:
- **Level 1**: 3 stars <= `00:35` | 2 stars <= `01:15`
- **Level 2**: 3 stars <= `01:10` | 2 stars <= `02:10`
- **Level 3**: 3 stars <= `01:35` | 2 stars <= `02:50`
- **Level 4**: 3 stars <= `02:10` | 2 stars <= `04:00`

## Accessibility
- Keyboard focus-visible outlines on interactive buttons
- ARIA labels on main menu and HUD action controls
- `prefers-reduced-motion` support for reduced animations
- Touch-friendly movement controls on narrow/mobile screens

## Tech Stack
- **HTML5** — Semantic structure and SVG analog dial gauges
- **CSS3** — Steampunk theme, responsive breakpoints, custom brass scrollbars
- **JavaScript (ES5/Beginner-Friendly)** — Game logic, physics, Web Audio synthesis
- **Phaser 3.80.1** — 2D game rendering, Arcade Physics, scenes, and particle effects

## Browser Compatibility
- Tested on **Google Chrome**, **Microsoft Edge**, and **Mozilla Firefox**.
- Runs offline with zero external CDN dependencies (Phaser 3 is bundled inside `assets/phaser.min.js`).

## Future Enhancement Ideas
- Endless speedrun challenge mode with global leaderboard
- Additional workshop chambers with wind tunnels and acoustic resonance pipes
- Optional colorblind-safe gauge palette toggle

## Credits
Created for the **College World Record Event** — *Luthier Anemometer: 2D Mechanical Acoustic Workshop Adventure*.

## Game Goal
Restore mechanical harmony across all four acoustic workshop chambers and unlock the final exit door.

## Scoring Formula
- Active puzzle items award **150 pts** each during gameplay.
- Clearing a level awards `levelNumber × 500 + max(100, 600 - timeSec × 4)`.

## Progress Saving
Progress, unlocked levels, best scores, and best times are saved automatically in browser `localStorage`.

## Offline Playability
Phaser 3 (`assets/phaser.min.js`) and the crest emblem (`assets/workshop-crest.svg`) are bundled locally so the game works completely offline.

## Quick Start
1. Open `index.html` in Chrome/Edge/Firefox (or run `python -m http.server 8080`).
2. Click **Play Game** to start Level 1.

---
*Milestone: 100-commit World Record Event repository completed.*
