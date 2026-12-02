# TIDELIGHT staged frames

Serve the game with `node serve.ts`, then open these exact deterministic URLs. Each staged frame is drawn by the same renderer and HUD as play, then frozen with `window.__shotReady = true`.

Set the browser viewport to 1280×720 at device scale 1. Wait for `window.__shotReady`
before capturing the canvas. These routes make no audio or storage changes. Save each
whole, unedited frame under the matching name in `screenshots/`; the JPG must be no
larger than 256 KiB. No screenshots were taken during development in this session.

- Cover: http://localhost:8080/?shot=cover&seed=1 — Tide 5, the Drowned Bell at 40% HP, chain 12, 28 wisps spread into the lower sea, three burst popups (including SHORE RISK x2! below the danger line), storm rain, mid-crest waves, all lanterns lit.
- Play: http://localhost:8080/?shot=play&seed=1 — Tide 2, a shore-risk Dart burst, chain 5, half oil, and a Splitter.
- Shop: http://localhost:8080/?shot=shop&seed=1 — Between Tides 3 and 4, the upgrade panel, 1,240 Glimmer and the Tide 3 perfect-clear banner.
- End: http://localhost:8080/?shot=end&seed=1 — Tide 6 game over with final score 84,200 and six tides held.

Filenames, in order: `1-cover.jpg`, `2-play.jpg`, `3-shop.jpg`, `4-end.jpg`.
`shots.json` uses the starter's name/query schema. The shot state fixes the displayed
best score independently of saved player records, and sets the wave roster and remaining
counts from the normal tide scripts. The cover has 24/60 Bell HP, two +320 burst
popups and a third shore-risk burst at y=575 with its label at y=602. All scenes use
a fixed wave phase, larger HUD numerals, outlined rewards and brighter wisp halos;
play has a +400 Dart shore-risk burst at chain five and a damaged Splitter.

After saving the four captures, run `MAKEFUN_OUTPUT_DIR=out node main.ts` twice and
compare dossier hashes. This cannot be completed before the captures: the kit refuses
an empty image directory. The packager never manufactures replacement images.
