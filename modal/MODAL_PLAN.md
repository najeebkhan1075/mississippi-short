# Mississippi — Modal render plan (NOT run yet)

Account: **najeebkhan1075**, Modal Starter plan, **$30/month free credit** (renewed monthly, $0 plan).
User rule (standing, 2026-12-05): **NEVER pay anything.** Only the free $30/month
credit. If any step asks for payment, stop that step. Set the workspace budget
cap to $30 BEFORE running anything, so usage above $30 is blocked, not billed.

## Why Modal for Mississippi
- Modal is Python-first serverless: any CPU/GPU by the second, up to 10
  concurrent GPUs, 100 containers. Functions are preemptible (auto-restart).
- Modelled (Dec 2026 research, UNTESTED): 32-core CPU function renders this
  video in **~30 min wall, ~$1 of credit** (2043 frames, ~30 s/frame single-tab,
  16.25 core-hours total; wall = 1950×30/parallel-tabs). GPU T4 $0.59/h (~50 h
  of credit/month), L4 $0.80/h — with a real GPU ~3–10× per-frame IF Chrome
  really uses it (`npx remotion gpu` to verify; silent SwiftShader fallback
  is common, so verify first with a 50-frame test).
- Monthly capacity from the $30 credit alone: ~30 videos/month at ~$1 each on
  32-core CPU, or ~50 h of T4 GPU. This video uses ~$1, i.e. ~3% of one month's
  credit. One video per platform at a time — Mississippi is Modal's video;
  Vasa is local, Hindenburg is GitHub, Halifax is Kaggle.

## How the render runs (resilient, per the user rule: not one frame wasted)
1. **Project source**: this folder (`~/workspace/mississippi-short/`) pushed to a
   public GitHub repo `najeebkhan1075/mississippi-short` (clone inside Modal),
   or uploaded as a Modal Volume / image layer. Do NOT push yet — repo not created.
2. **Image**: Modal image with Node 24, ffmpeg, Chrome Headless Shell
   (`npx remotion browser ensure`), Remotion 4.0.340, React 18.3.1, three 0.167.1
   (same pinned set as Vasa/Hindenburg — see `remotion/SETUP_NOTES.md`).
   See `modal/modal_app.py` for the exact image + function definitions.
3. **Per-frame save (the no-waste rule)**: render with
   `remotion/scripts/render-frames.mjs` to one JPEG per frame, saved to a
   Modal Volume as soon as it renders. Only missing frames are rendered, in
   ≤10-frame sub-batches — a stop loses at most 10 frames, never a chunk.
   Frames live on the Volume, which survives function restarts.
4. **Chunks**: 41 × 50-frame chunks (`run-chunks-frames.sh` logic, adapted for
   Modal in `modal_app.py`). A chunk counts as DONE only when its mp4 exists
   and ffprobe reports the right frame count (digits-only parsing — the Vasa
   ffprobe-csv bug `"195,"` never matching `"195"` is fixed here).
5. **Watchman (Modal's version — same job, different method)**: Modal
   functions auto-restart on preemption; on top of that, a scheduled Modal
   function checks `progress.json` on the Volume every minute and relaunches
   only missing ranges. It never restarts a healthy run and never touches a
   running chunk's files. Local 1-second watchdog does not apply here — Modal
   has no persistent local process to poll every second; the Volume +
   progress.json is the source of truth.
6. **Stitch + mux + QA**: after all 41 chunks are DONE, concatenate in frame
   order, mux `audio/mix.wav` with `-map 0:v:0 -map 1:a:0`, run
   `remotion/scripts/short_qa.py` with `shots.json`, verify 1440x2560, 30 fps,
   ~68.1 s, h264 + AAC. Download the final mp4 from the Volume.

## Blockers — do NOT run on Modal until these are done
1. **Audio mix** `audio/mix.wav` does not exist yet. Build it the Vasa way:
   copy `~/workspace/vasa-short/audio/` scripts, adapt the event timeline to
   `voice/sentences.json` (quake 12.08 s, falls 18.58 s, boats thrown 22.47 s,
   reverse snap 27.74 s, bowl analogy 47.17 s, Reelfoot Lake 57.17 s), music
   +3 dB / SFX −6 dB / voice unchanged, exactly 68.073 s, −14 LUFS.
2. **River world**: `remotion/src/videos/mississippi/world.ts`, `build.ts`,
   `cast.ts` are still the Hindenburg airship copies (they would render an
   airship, not a river). The coordinator build must redesign them: the
   Mississippi river + banks, New Madrid town, boats, whirlpools, temporary
   waterfalls, the dam/bowl ground movement, Reelfoot Lake with trees rising
   out of the water, bowl kid in shot 8, fault sign in shot 9. Then: stills
   at 0.5 scale, look checks vs the bridge values, `npx tsc --noEmit` clean,
   a 5-frame test render (frames 600-604, falls shot, 2K via render-frames.mjs)
   to prove the frame pipeline works end to end — on Modal, run that test
   FIRST (50 frames) and verify the GPU with `npx remotion gpu` before
   committing credit.
3. **Modal app not created, nothing deployed, $0 spent.** Needs: `pip install
   modal`, `modal setup` with the user's account (they log in once; the login
   stays saved — user will NOT log in again), `modal deploy modal/modal_app.py`,
   then run the range function. No token is available to this agent.

## Time estimates (honest, modelled not measured)
- Modal render itself: **~30 min wall on 32-core CPU (~$1 of credit)**,
  or ~20–40 min on a T4/L4 GPU IF it engages; plus ~20–40 min first-time
  setup (image build, Chrome, bundle). UNTESTED — first run is a 50-frame
  test; measure the real sec/frame before promising anything.
- Total build: the two blockers above are the bulk of the work (Vasa's
  equivalent build took ~10 h of coordinator work). Do NOT promise a finished
  video in 30 min total.
- Local fallback: `run-chunks-frames.sh` with a bundle from
  `remotion/scripts/bundle-only.mjs`, launched as a systemd service — at
  Vasa's measured ~30 s/frame, 2043 frames is ~17 h locally, but a stop now
  loses at most ~10 frames (was up to ~2 h per 195-frame chunk).

## Cost guardrails
- Workspace budget cap = $30/month, set before the first run.
- This video's modelled cost is ~$1 (CPU) — if a test shows the real cost
  running above ~$2, stop and report before continuing.
- Card requirement for Modal Starter is contradicted in 2026 guides (card
  required vs no card until over $30) — treat "no card" as unverified; the
  user already has the account, so no new card step is expected here.
