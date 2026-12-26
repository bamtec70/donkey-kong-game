# Donkey Kong - Arcade Browser Remake

Standalone HTML5 Canvas + Web Audio remake of the 1981 arcade platform classic (US Set 1 progression).

## Technical Notes
- **Playfield**: 224x256 native portrait canvas scaled with crisp pixel rendering (`imageSmoothingEnabled = false`).
- **Art**: 100% hand-drawn pixel art in `art.js` (no ripped ROM graphics or trademark lines).
- **Audio**: 100% synthesized via Web Audio API in `sfx.js` (teaser climb/stomp, how-high fanfare, walk steps, jump whoosh, barrel-jump/prize chimes, rivet pop, spring bounce, hammer music loop, stage BGM, death jingle, stage clear and Kong fall victory fanfare). Silent in attract mode and cleanly stopped on game over.
- **US Set 1 Stage Order**:
  - Level 1: 25m -> 100m
  - Level 2: 25m -> 75m -> 100m
  - Level 3: 25m -> 50m -> 75m -> 100m
  - Level 4: 25m -> 50m -> 25m -> 75m -> 100m
  - Level 5+: 25m -> 50m -> 25m -> 75m -> 25m -> 100m
- **Physics**: 60Hz fixed timestep, 1.0 px/frame walk, 42-frame jump arc (~14px rise, ~21px horizontal on running jump, in-place standing jump), fatal fall >15px below takeoff Y, 512-frame hammer duration, level-scaled bonus timer.
- **Controls**: Arrow keys / WASD (move & climb), Space / Z / X (jump), Enter / 1 (start), P (pause), M (mute), Gamepad support, and touch controls (D-pad bottom-left, Jump bottom-right) in portrait and landscape.
- **High Scores**: Top 5 arcade high scores with 3-letter initials persisted in `localStorage` (`wtp_dkong_scores_v1`).
