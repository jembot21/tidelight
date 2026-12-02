# TIDELIGHT

Keep the last tide-light alive by sweeping its beam through drowned lights before they reach the shore.

Controls: Mouse aims; hold Left Mouse or Space to overburn; A/D or Left/Right rotates; P pauses; M mutes; R instantly restarts; Enter or click begins.

Seven seeded tides introduce eight drowned-light kinds. Chain bursts within 2.5 seconds,
take the risk of waiting below the danger line for double points, and spend Glimmer on
six three-rank relics. Overburn doubles beam width and points while consuming oil.
Defeat the Undertow, the Drowned Bell, and the Moon-Eater to hold the shore.

Run `node serve.ts` and open `http://localhost:8080/`. There is no installation or build
step. All art is Canvas 2D, all sound is synthesized with WebAudio, and game modules
load entirely from this repository. Best scores use local storage when available.

Run `npm test` for the pure logic and runtime suites. Tests cover RNG determinism,
all seven spawn scripts, chain/risk/overburn scoring, beam geometry, movement, bosses,
upgrades, death causes, start/pause/restart, wave completion, victory, and shot states.
The runtime suite records canvas commands; it does not launch a browser or capture images.

See `SHOTS.md` for the four deterministic capture routes. Captures are deliberately
left to the operator: `screenshots/` currently contains no game images. Save the four
unmodified browser renders as the named JPGs, each at most 256 KiB, then run
`MAKEFUN_OUTPUT_DIR=out node main.ts`. The unchanged kit dossier builder requires
real captures; packaging reports a missing-capture error until they exist. Once captured,
run packaging twice and compare `out/dossier.json` hashes before submission.

Source responsibilities: `main` owns the loop; `input` controls; `beam` oil and hit
geometry; `wisps` movement and kinds; `tides` deterministic formations; `bosses` abilities;
`scoring` chains and rewards; `shore` life loss; `upgrades` purchases; `render` world art;
`hud` interface and screens; `audio` synthesis; `shots` reproducible staging; `config`
tuning; `random` seeded randomness. The root `main.ts` packages the entry with the kit
library. No starter gameplay is used.

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000/)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/jembot21/tidelight/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000/)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/jembot21/tidelight/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000/)
