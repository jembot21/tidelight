# TIDELIGHT verification — December 2, 2026

## Passed

- `node --check` on every authored `.js` and `.ts` source, including test helpers,
  the server, root packager, and unchanged vendor library.
- `npm test`: both Node test files pass. Direct execution reports 12 logic assertions
  and 5 runtime assertions, all passing.
- Pure checks cover seeded RNG, all seven ordered spawn scripts and escalating
  counts, rare Ember frequency, wisp movement, splitting, beam geometry and wrapping,
  overburn/oil, chain expiry, risk scoring, perfect bonuses, boss abilities, and upgrades.
- Runtime checks exercise title/start, pause/resume, restart, a real unattended death
  with the responsible kind named, shop transitions, all three bosses, and victory.
- All four shot states execute the normal renderer and HUD through a Canvas command
  recorder. Same-seed state equality and required texts, scores, oil, boss HP, and
  Glimmer are asserted. This is not visual QA or a browser screenshot.
- LICENSE, serve.ts, and vendor/makefun-game.ts match their allowed kit originals.
- Root main.ts was edited in multiple separate writing stages.

## Explicitly unverified or blocked

- No browser was launched, no screenshot was captured, and no capture dependency
  was installed. Actual screenshot appearance and WebAudio playback need operator
  review. Save the four captures listed in SHOTS.md before submitting the bounty.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` was run twice. Both attempts correctly
  returned a missing-capture error and copied the static files; no dossier was
  fabricated. Byte-identical dossier verification is pending real screenshot files.
- `node serve.ts` was attempted, but this sandbox refuses the localhost listener
  with `listen EPERM 127.0.0.1:8080`. HTTP serving could not be confirmed here.
- `curl --max-time 2 --head http://localhost:8080/` was attempted and could not
  connect because the listener was refused.
- `git add -A` was attempted before the requested commit/push, but `.git` is mounted
  read-only: Git cannot create `.git/index.lock`. No commit was created and no push
  took place. The repository's configured remote is origin, branch main.

Once the four operator captures exist, rerun packaging twice and compare SHA-256
hashes of out/dossier.json. The unchanged kit builder enforces its image and source
limits. Run the server in a host environment that allows localhost sockets and open
the game and each exact staging URL from SHOTS.md.

When the repository metadata is writable, stage and commit the source with
`git add -A` and a clear commit message, then run `git push origin main`. Capture
the required images before making the final submission package.
