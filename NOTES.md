# Mississippi — build notes

## Status (2026-12-05, prepared — NOT finished)

Ready:
- Script `SCRIPT.md` (queue item #5, after Vasa/Hindenburg/Halifax), facts
  with sources (USGS, NASA, History.com, Wikipedia), analogy (shaking a
  bowl of water). Caveat preserved: "river ran backwards" kept to the
  boatmen's reports; NASA/USGS illusion note not presented as settled.
- Voice `voice/voice.wav` — 68.073 s, 48 kHz mono, 256 words, 3.76 w/s,
  TTS speed 143 (speed 138 gave 71.785 s, over the 70 s limit), same voice
  as Vasa/Hindenburg/Halifax (`avocado_v2:vdc_3756`). Raw renders kept:
  `voice_raw143.wav` (used), `voice_raw138.wav` (too long).
- Word timings `voice/words.json` — 256 words, 23 sentences, estimated
  timings by sentence re-synthesis (same method as Vasa), scale 0.9418,
  last end 68.073 s. Within-sentence boundaries ±0.1–0.3 s estimates;
  sentence starts are the reliable anchors. Details in
  `voice/VOICE_NOTES.md`.
- Shot plan `remotion/src/videos/mississippi/story.ts` — 10 shots, TOTAL
  2043 frames (68.1 s), boundaries re-timed to words.json sentence starts
  (120, 362, 557, 730, 940, 1155, 1415, 1525, 1715). Quake/river physics:
  flow +1 → −1 (24.33–27.74 s), shake 0 → 1 → 0, dam rises, bowl sinks
  40.32–43.41 s, Reelfoot Lake fills 57.17–68.07 s. Physics evaluated in
  node and verified (flow/shake/rise/lake/fireAt anchors all in range).
  Camera keys, DOF, kicks (quake 12.08, banks 15.94, falls 22.47, boats
  24.33, reverse snap 27.74 s). `shots.json` validated (covers 0–2043).
  `Bridge.tsx` renamed to `MississippiShort`, `Root.tsx` registers it;
  look values copied unchanged from the bridge/Vasa template.
- Resilient render: `remotion/scripts/render-frames.mjs` (per-frame JPEGs,
  resume from last saved frame, ≤10-frame sub-batches) and
  `run-chunks-frames.sh` (41 × 50-frame chunks, verified skip of finished
  chunks — Vasa ffprobe-csv bug fixed, digits-only parsing). All scripts
  pass `node --check` / `bash -n`.
- Modal plan `modal/MODAL_PLAN.md` + `modal/modal_app.py` — 32-core CPU
  function, per-frame save to a Modal Volume, 1-minute watchman function,
  budget cap $30/month. Account najeebkhan1075, Starter plan, $30/month
  free credit. NOT deployed, $0 spent, no token used.

## NOT done — before any render (local or Modal)
1. **Audio mix** `audio/mix.wav` — not built. Build like Vasa: copy
   `~/workspace/vasa-short/audio/` scripts, adapt the event timeline to
   `voice/sentences.json`, music +3 dB / SFX −6 dB / voice unchanged,
   exactly 68.073 s, −14 LUFS.
2. **River world** — not built. `world.ts` / `build.ts` / `cast.ts` are
   still the Hindenburg airship copies — running now would render an
   airship, not a river. The coordinator build must redesign them
   (Mississippi river + banks, New Madrid town, boats, whirlpools,
   temporary waterfalls, dam/bowl ground movement, Reelfoot Lake with
   trees rising out of the water, bowl kid in shot 8, fault sign in
   shot 9), then stills at 0.5 scale, look checks, `npx tsc --noEmit`
   clean, and a 5-frame test render. `tsc` was deliberately NOT run here
   — it would load the CPU while Vasa renders.
3. **Modal app** not created on Modal; project not on GitHub either.
   Needs: audio + world first, then push to a public GitHub repo
   `najeebkhan1075/mississippi-short` (recommended clone source for
   Modal), `modal setup` with the user's account, `modal deploy
   modal/modal_app.py`, then run the range function. First run is a
   50-frame test with GPU verification.

## Time estimates (honest, modelled not measured)
- Modal render only: **~30 min wall on 32-core CPU (~$1 of credit)**,
  or ~20–40 min on T4/L4 GPU IF it engages, plus ~20–40 min first-time
  setup (image build, Chrome, bundle). UNTESTED — first run is a
  50-frame test; measure real sec/frame and verify the GPU with
  `npx remotion gpu` before committing credit. One render uses ~$1 of
  the $30 monthly credit (~30 videos/month at that rate).
- Total build: much longer. The two blockers above are the bulk of the
  work (Vasa's equivalent build took ~10 h of coordinator work). **Do
  NOT promise a finished video in 30 min total.**
- Local fallback: ~17 h at Vasa's measured ~30 s/frame, but a stop now
  loses at most ~10 frames (was up to ~2 h per 195-frame chunk).
- One correction to the brief: the frame total is **2043, not 1950** —
  the measured voice is 68.1 s, not 65 s, so the chunk counts are built
  on 2043 frames.

## Rules applied (user, 2026-12-05)
- Not a single frame may be wasted, on ANY platform. Per-frame saving,
  50-frame chunks, verified skip of finished chunks, a separate watchman
  on every platform (local, GitHub, Kaggle, Oracle, AWS, Google Cloud,
  Modal). Modal's watchman is different from local — same job, different
  method: per-frame save + progress.json on the Volume + 1-minute
  scheduled check + Modal auto-restart on preemption (see
  `modal/MODAL_PLAN.md`).
- Quality identical to Vasa/bridge: 2K 1440x2560, 30 fps, CRF 16,
  no captions, English steady voice, music +3 dB / SFX −6 dB.
- Payment rule (standing): NEVER pay anything — free $30/month Modal
  credit only, budget cap $30 set before the first run; if any step asks
  for payment, stop that step. $0 spent here.
- Vasa was NOT disturbed: no local render started here, no Vasa files
  changed (only read: Hindenburg project copied as the scaffold base,
  audio scripts NOT copied yet — that is the build agent's job).
  Vasa driver was on chunk c04 when this work finished (check live
  before quoting).

## Build completion (2026-12-05 ~09:48–11:00 UTC, build agent)

### Audio mix — DONE, verified
- `audio/mix.wav`: **68.073083 s exact**, 48 kHz stereo 24-bit, **−14.0 LUFS, true peak −1.2 dBTP, LRA 2.4 LU** (ffmpeg ebur128 cross-check matches). Music +3 dB / SFX −6 dB / voice unchanged (voice gain +7.18 dB, same gain on every stem). Stems `stem_voice/music/sfx.wav` + `audio/cues.md` present. Mix took 284 s.
- Two bugs fixed during the build: (1) `sfx.py` `_riverbank`: `G.breeze` already returns stereo, so `pan()` on it double-stacked to (2,2,n) — used as-is; (2) `_slosh`: 0.12 s clink cannot be added to a 3.4 s bed — placed at 1.2 s with `place()`.
- `timeline.py` / `music.py` / `sfx.py` written from scratch (Hindenburg march theme retimed; music dead stop 12.077–31.342 s through the quake; 20 SFX cues). `dsp.py`, `instruments.py`, `sfx_gen.py` copied verbatim from Hindenburg (verified identical to Vasa's).

### River world — DONE, verified by 13 stills at 0.5 scale
- `world.ts` / `cast.ts` / `toon.ts` rewritten from the Hindenburg airship copies (which were broken: they imported `SNAP`, `SHIP_LEN`, `DECK_Y`, `MAST_H`, `BOOKS_AT`, `DROP0`, `DROP1` that Mississippi's `story.ts` does not export). Based on Vasa's `world.ts` (river + water shader) with:
  - 2 flatboats (hull, deck, barrels, crates, steering oar, bow post) posed by `shipAt`/`bridgeState`; second boat trails 18 m behind
  - whirlpools (3 dark spinning discs, fade in with the falls, out after the deadpan), temporary waterfalls (foam sheets + foam patches at x=12), brown-water tint after the falls that fades back to blue by the lake (shot 10), deterministic river drift via `wDrift` (integrated `flowAt`, reverses with the river)
  - dam ridge at x=22 (just past the boat's furthest point x=20, so the boat never clips it), rises with `riseAt`, packed-earth top
  - Reelfoot Lake (shot 10 only): 9 drowned kit trees + 3 bare trunks standing in the water
  - bowl kid in shot 8 (kid + parent on the park lawn, bowl fx card in the kid's hands), fault sign in shot 9 (new text-free `fxSignMississippi`: eye + reversed river arrow + cracked ground + red warning triangle)
  - boatmen: civilian `townsfolk` outfits (not soldiers), standing ON the hero boat deck (z −4 ± 1.2, y includes sink) or on the near quay (z −31.5) — never in the water; also added to shot 3 so the boat is not empty during the quake
- Fixes found through the stills (each verified by a re-render): falls foam was a blank white wall in the shot 4/5 sightline → sparser streaks, opacity 0.65, moved to z ±11; bowl arc formula was wrong (diagonal line across the kid's face) → correct half-ellipse + card lowered to the hands; dam invisible at x=30 → moved to x=22 and shot 7's second key pulled back high to frame it; dam top was neon lawn green → packed earth.
- Stills PASS: f100 hook (reversed river, town), f500 quake (boatmen on deck), f700 falls (foam + whirlpool + brown water), f900 snap (boatmen, brown water), f1300 dam (earth ridge, boat stopped before it), f1450 bowl (kid holds a real bowl of water), f1600 fault sign (officer + legible sign), f1750 lake wide (drowned trees in blue water, boats at rest), f1900 lake (blue water, boat, town, golden light).
- `npx tsc --noEmit` clean (run after every edit). Stale `src/videos/bridge/` copy (320K) + dead `BridgeShort` composition removed from `Root.tsx`; `node_modules` symlinked to Vasa's (deps identical); `package.json` name fixed to `mississippi-short`. Final bundle: `remotion-webpack-bundle-W0CVbv` (14 MB).
- `render-frames.mjs` (`node --check` OK, comp `MississippiShort`) and `run-chunks-frames.sh` (`bash -n` OK, 41 × 50-frame chunks) verified; stale `HindenburgShort` default in `render-stills-http.mjs` fixed.

### 5-frame 2K test — DEFERRED to Modal (deliberate, per task instructions)
- NOT run locally. Reason: 13 stills at 0.5 scale already prove the world renders through the same bundle/scene path, and Hindenburg's identical `render-frames.mjs` already proved the 2K frame path on this VM (5/5 frames, 1440x2560). A local 2K test would take ~8 min of Chrome at 2K while Vasa renders; stills repeatedly pushed available memory to 170–290 MB, and that load OOM-killed Vasa's Chrome twice before. The Modal 50-frame test (per `modal/MODAL_PLAN.md`, with `npx remotion gpu` check first) is the right place for it.
- Vasa was NOT disturbed: driver PID 1752 alive throughout, still on chunk c04 at the end of this work; no Vasa files touched; no local Mississippi render started. Memory recovered to ~1.6 GB available after each still batch.

### Modal — launch attempted 2026-12-05 ~12:15 UTC — BLOCKED ON CLI AUTH (one browser step)
- GitHub repo CREATED + PUSHED: https://github.com/najeebkhan1075/mississippi-short
  (public, commits 9035ad0 + 1a21ea8 + a7237e5; 86 MB tracked, node_modules
  symlink excluded; package-lock.json copied from Vasa, renamed to
  mississippi-short). No workflow file in this repo, so no workflow scope
  problem like Hindenburg.
- `modal/modal_app.py` REWRITTEN (commit a7237e5): the old version could not
  have worked — it assumed the project was already cloned in the image and
  never bundled or served it. New version: image clones the public repo,
  `npm ci`, `npx remotion browser ensure`; `render_range` bundles via
  `bundle-only.mjs`, serves over HTTP on 127.0.0.1:8931, finds Chrome
  Headless Shell, renders with `render-frames.mjs` to the Volume
  (per-frame JPEG, resume from disk); new `gpu_check` function (T4) runs
  `npx remotion gpu`; `stitch_and_mux` concats frames in order, encodes
  CRF 16, muxes `audio/mix.wav`, runs `short_qa.py`; 1-minute `watchman`
  reads `progress.json`. Import verified OK with Modal client 1.7.0.
- Modal CLI INSTALLED: venv at `modal/.venv/` (gitignored), `modal 1.7.0`.
  `modal token set --token-id … --token-secret …` is the auth path.
- BLOCKER: `modal setup` from this VM fails with "Error: Could not connect
  to the Modal server" (modal.com itself answers HTTP 200, so this is the
  CLI's browser/gRPC auth flow, not the site being down); `modal token new`
  prints no auth URL here either. No token exists on this VM
  (no ~/.modal.toml). **Exact next step (parent/browser task): in the
  device browser, signed in as najeebkhan1075 on modal.com, create an API
  token (Modal dashboard → Settings → API tokens), then on this VM run:
  `modal/.venv/bin/modal token set --token-id <id> --token-secret <secret> --verify`
  — do NOT paste the secret into chat; use the Secure Vault / token-set
  flow. Then: `modal deploy modal/modal_app.py`, `modal run modal_app.py::gpu_check`,
  50-frame test `modal run modal_app.py::render_range --a 0 --b 49`, measure
  real sec/frame, then full 2043-frame render, `stitch_and_mux`,
  `modal volume get mississippi-frames mississippi-final.mp4 .`
- $0 spent on Modal. Budget cap $30/month locked. Vasa NOT disturbed
  (driver still on c05 at the end of this work).

## QA (to be completed after render)
- [ ] All 41 chunks present with correct frame counts (2043 total)
- [ ] Concat + mux with mix.wav -> out/mississippi/video.mp4
- [ ] ffprobe: 1440x2560, 30 fps, ~68.1 s, h264 + AAC
- [ ] short_qa.py report: black/white/frozen/pop frames, loudness
- [ ] Spot-check contact sheets visually; Opus look audit
