# Mississippi River Ran Backwards — cartoon 3D short (2K vertical, Remotion + three.js)

Same cartoon-3D-short style and quality as the bridge video and Vasa:
2K 1440x2560, 30 fps, h264 CRF 16, no captions, English steady voice,
music +3 dB / SFX −6 dB. Story: the 1811–1812 New Madrid earthquakes,
7 February 1812 — the Mississippi ran backwards for hours, Reelfoot Lake
formed, ~1,000 believed dead. Script and facts: `SCRIPT.md`.
Caveat: the "river ran backwards" claim is kept to the boatmen's reports —
NASA/USGS note it may have been an illusion from earthquake waves travelling
upstream; the script does not present that as settled either way.

## Status (2026-12-05, prepared — NOT finished)

Ready:
- Script (approved queue item #5, after Vasa/Hindenburg/Halifax), facts +
  sources, analogy (shaking a bowl of water).
- Voice: `voice/voice.wav` 68.073 s, 48 kHz mono, 256 words, 3.76 words/s,
  TTS speed 143, same voice as Vasa (`avocado_v2:vdc_3756`). Raw 24 kHz
  render kept as `voice_raw143.wav`.
- Word timings: `voice/words.json` (256 words, 23 sentences, estimated
  timings by sentence re-synthesis, same method as Vasa — see
  `voice/make_words.py`). Shot boundaries in `story.ts` / `shots.json`
  are re-timed to these sentence starts. TOTAL 2043 frames = 68.1 s.
- Shot plan: `remotion/src/videos/mississippi/story.ts` (10 shots, quake /
  river-reversal physics, camera keys, DOF, kicks) and `shots.json`.
  Physics verified by evaluation: flow +1 → −1 across 24.33–27.74 s,
  shake 0 → 1 → 0, dam rises, lake fills to 1 by 68 s.
- Resilient render: `remotion/scripts/render-frames.mjs` (per-frame JPEGs,
  resume from last saved frame, ≤10-frame sub-batches) and
  `run-chunks-frames.sh` (41 × 50-frame chunks, verified skip of finished
  chunks — the Vasa ffprobe bug is fixed here).
- Modal plan: `modal/MODAL_PLAN.md` + `modal/modal_app.py` — 32-core CPU
  function, per-frame save to a Modal Volume, 1-minute watchman function,
  budget cap $30/month. See below.

NOT ready — do NOT run the render until these two are done:
1. **Audio mix** `audio/mix.wav` does not exist. Build it the Vasa way:
   copy `~/workspace/vasa-short/audio/` scripts, adapt the event timeline
   to the Mississippi sentences (`voice/sentences.json`), synthesise SFX +
   original score, mix music +3 dB / SFX −6 dB / voice unchanged to
   exactly 68.073 s, −14 LUFS. The stitch job and `mux_qa.sh` both fail
   loudly without it.
2. **River world**: `remotion/src/videos/mississippi/world.ts`,
   `build.ts`, `cast.ts` are still the Hindenburg airship copies (they
   would render an airship, not a river). The coordinator build must
   redesign them: Mississippi river + banks, New Madrid town, boats,
   whirlpools, temporary waterfalls, dam/bowl ground movement, Reelfoot
   Lake with trees rising out of the water, bowl kid (shot 8), fault sign
   (shot 9). Then: stills at 0.5 scale, look checks vs the bridge values,
   `npx tsc --noEmit` clean, a 5-frame test render.

## Modal — ready to deploy (app NOT created, $0 spent)

Account: **najeebkhan1075**, Modal Starter plan, **$30/month free credit**
(renewed monthly). Payment rule (standing): NEVER pay anything — only the
free $30/month credit; set the workspace budget cap to $30 before the first
run; if any step asks for payment, stop that step.

Deploy (after the two blockers above are done):
```bash
pip install modal
modal setup            # user signs in once with the najeebkhan1075 account
modal deploy modal/modal_app.py
```
Then run the range function for the 41 chunks (50 frames each), stitch with
`stitch_and_mux`, download the final mp4 from the Volume. First run is a
50-frame test — measure the real sec/frame and verify the GPU with
`npx remotion gpu` before committing credit.

## Time — honest numbers

- Modal render itself (modelled, UNTESTED): ~30 min wall on 32-core CPU
  (~$1 of credit), or ~20–40 min on a T4/L4 GPU IF it engages. Setup +
  bundle + stitch adds ~20–40 min.
- The render is NOT the whole video: the two blockers above (audio mix +
  river world + look checks) are the bulk of the remaining build, like the
  Vasa build was. Do NOT promise a finished video in 30 min total.
- Local fallback (if Modal is not used): `run-chunks-frames.sh` with a
  bundle from `remotion/scripts/bundle-only.mjs`, launched as a
  systemd service — at Vasa's measured ~30 s/frame, 2043 frames is
  ~17 h locally, but a stop now loses at most ~10 frames.

## Local layout

- `SCRIPT.md` — facts, analogy, script, video rules
- `voice/` — voice.wav, words.json, sentences.json, spoken_text.txt
- `audio/` — mix.wav goes here (NOT built yet)
- `remotion/` — Remotion project (MississippiShort, 1080x1920, 2043 f)
- `shots.json` — 10 shots + flash + xfades for QA
- `modal/` — MODAL_PLAN.md + modal_app.py (Modal render)
- `NOTES.md` — full build notes and status

Vasa is still rendering locally — this project was prepared without
touching it: no local render was started here.
