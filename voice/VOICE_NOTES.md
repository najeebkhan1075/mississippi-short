# Mississippi — voice notes

## Voice
- Voice: default (`avocado_v2:vdc_3756`, "Prudent Seed") — same voice as
  Vasa/Hindenburg/Halifax, one steady tone, English.
- TTS: `/opt/hatch/bin/tts speak --voice default --format wav --speed 143
  --text-stdin`, script from `SCRIPT.md` used verbatim, numbers spelled out
  as spoken ("eighteen twelve", "February seventh, eighteen twelve",
  "three in the morning", "a thousand people", "eighteen miles long",
  "two hundred years later").
- Speed: **143** (speed 138 gave 71.785 s — over the 70 s skill limit, so
  re-rendered at 143). Vasa used 130 for 64.26 s; Hindenburg 135 for 69.08 s;
  Halifax 138 for 68.37 s.
- File: `voice/voice.wav` — 48 kHz, mono, 16-bit PCM, **68.073 s**,
  256 words, **3.76 words/s**. Raw TTS render kept as
  `voice/voice_raw143.wav` (24 kHz; the 138 render kept as `voice_raw138.wav`).
- Exact spoken text: `voice/spoken_text.txt`. Script said 256 words; the
  spoken text counts exactly 256 — words.json is built from spoken_text.txt,
  so it is internally exact.

## Word timings (`voice/words.json`)
- Method: **estimated timings, NOT real STT** (same as Vasa/Hindenburg/
  Halifax — no Whisper model on this VM). `voice/make_words.py`: the script
  was re-synthesised sentence-by-sentence (23 sentences, same voice,
  speed 143), each sentence measured with ffprobe, words distributed
  inside each sentence proportional to (character length + 1) with
  0.04 s gaps between words.
- Cross-check: sentence durations summed to 72.283 s vs full voice
  68.073 s, so all timings were scaled by 0.9418 to sum **exactly**
  to 68.073 s. Sentence boundaries in `voice/sentences.json`.
- Verified: all 256 spoken-text words appear exactly once, in order;
  timings are monotonic; last word ends at 68.073 s.
- Honest caveat: within-sentence word boundaries are proportional
  estimates, not measured speech (±0.1–0.3 s). Sentence starts are the
  reliable anchors; SFX/music cues should be keyed to sentence starts. If
  exact per-word timing is ever needed, re-run with a real forced
  aligner/STT.

## Mix (`audio/mix.wav`) — NOT BUILT YET
- Build like Vasa (`~/workspace/vasa-short/audio/` scripts, adapted):
  original score + synthesised SFX, event table keyed to
  `voice/sentences.json` (quake 12.08 s, banks caved 15.94 s, falls
  18.58 s, boats thrown 22.47 s, reverse snap 27.74 s, dam/bowl
  40.32–43.41 s, bowl analogy 47.17 s, Reelfoot Lake 57.17 s),
  music +3 dB / SFX −6 dB / voice unchanged, exactly 68.073 s, −14 LUFS.
