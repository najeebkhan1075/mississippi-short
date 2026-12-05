# Mississippi - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,267,508 samples = 68.073 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.4 LU, max momentary -8.6 LUFS, max short-term -12.1 LUFS
- Stems: voice -13.9 LUFS, music -25.1 LUFS, sfx -29.5 LUFS (voice gain +7.18 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 3.59 dB, active (>0.1 dB) on 12.46 % of samples, >0.5 dB on 5.16 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.4 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.4 LUFS
    LRA high:  -13.0 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.99 | -12.9 | -22.5 | -43.5 | -22.5 | 9.6 | 8.8 | 2.9 |
| setting | 3.99-12.08 | -13.1 | -23.9 | -31.1 | -23.1 | 10.1 | 8.8 | 1.9 |
| action | 10.00-12.08 | -12.8 | -23.8 | -31.7 | -23.1 | 10.3 | 7.8 | 2.2 |
| quake (dropout) | 12.08-31.34 | -13.6 | -45.9 | -27.8 | -27.8 | 14.2 | 14.5 | 8.9 |
| return | 31.34-47.16 | -13.9 | -25.9 | -38.3 | -25.7 | 11.8 | 11.0 | 6.3 |
| bowl | 47.16-50.84 | -14.6 | -26.0 | -30.7 | -24.7 | 10.2 | 9.5 | 6.1 |
| consequence | 50.84-57.17 | -14.8 | -25.3 | -43.7 | -25.2 | 10.4 | 12.5 | 3.6 |
| callback | 57.17-68.07 | -15.4 | -26.5 | -36.0 | -26.5 | 11.1 | 11.8 | 5.5 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -12.5, setting -10.1, action -10.3, return -9.4, bowl -12.1, consequence -10.1, callback -11.7, dropout -10.3.

Rides (music only, dB): 3.55-3.95 s -3.0, 11.40-12.00 s -4.0, 67.00-67.90 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'flowed backwards.' |
| 4.00 | 120 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.00 | 240 | full band: theme A3-A4 (cymbal) under the river flowing south for thousands of years |
| 10.00 | 300 | action: soft oompah as the town sleeps, snare roll crescendo into the dead stop |
| 12.08 | 362 | DEAD STOP on the quake - music silent through the quake, the falls, the river running backwards and the deadpan |
| 31.34 | 940 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes on 'Luckily, the town was small...' |
| 47.20 | 1416 | bowl: music-box theme A1-A2 over the shaking-bowl analogy |
| 51.00 | 1530 | consequence: march returns soft, 6 whistlers, theme A1-A2 |
| 57.40 | 1722 | callback: relaxed swung version, laid-back vibes melody, walking pizzicato bass, brushes |
| 67.20 | 2016 | final Bb chord on 'still there', rings out, faded to silence at 68.07 |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.9 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_river (bed, integrated) | Mississippi day air: river flow, breeze, birds (hook-setting) | -29 | -29.0 | -42.9 | +0.00 |
| 2 | 3.994 | 119.8 | town_murmur | New Madrid townsfolk by the river: murmur of ~18 voices | -10 | -16.0 | -30.1 | +0.00 |
| 3 | 12.077 | 362.3 | amb_quake (bed, integrated) | quake rumble bed, grinding through the snap (quake through deadpan) | -18 | -18.0 | -31.9 | +0.00 |
| 4 | 12.077 | 362.3 | quake_hit | the ground shook at 3 am: deep boom + grinding rumble + first rattle | -4 | -10.0 | -23.9 | +0.00 |
| 5 | 15.939 | 478.2 | banks_cave | riverbanks caved in: earth thuds + dirt whoosh + splash | -6 | -12.0 | -25.9 | +0.00 |
| 6 | 17.352 | 520.6 | islands_gone | islands disappeared: low whoosh + water closing over them | -8 | -14.0 | -27.9 | +0.00 |
| 7 | 18.580 | 557.4 | falls_appear | water turned brown, whirlpools opened, waterfalls appeared: big splash + bubble swirl | -5 | -11.0 | -24.9 | +0.00 |
| 8 | 22.468 | 674.0 | boats_thrown | boats were thrown over the falls: timber crack + splash + creak | -5 | -11.0 | -24.9 | +0.00 |
| 9 | 24.328 | 729.8 | reverse_swell | the river, blocked by rising land, began to flow the wrong way: low swell + rumble | -7 | -13.0 | -26.9 | +0.00 |
| 10 | 27.743 | 832.3 | reverse_crash | BIG SNAP as the river runs backwards: deep boom + big splash + grinding earth | -3 | -9.0 | -22.9 | +0.00 |
| 11 | 31.342 | 940.3 | amb_river2 (bed, integrated) | quiet river returns: gentle flow, faint birds (deadpan-bowl-callback) | -30 | -30.0 | -43.9 | +0.00 |
| 12 | 35.035 | 1051.1 | groans | a few quiet groans from the town on 'Unluckily...' | -14 | -20.0 | -34.3 | +0.00 |
| 13 | 40.320 | 1209.6 | dam_rise | some rose like a dam: low earth groan + rumble | -9 | -15.0 | -28.9 | +0.00 |
| 14 | 41.917 | 1257.5 | bowl_sink | some sank like a bowl: soft earth settle + water slosh | -10 | -16.0 | -29.9 | +0.00 |
| 15 | 47.165 | 1415.0 | bowl_slosh | shaking a bowl of water: close sloshes, drips, a ceramic clink | -10 | -16.0 | -29.9 | +0.00 |
| 16 | 57.171 | 1715.1 | lake_fill | the water filled a sunken stretch of land: gentle flow + birds return | -12 | -18.0 | -31.9 | +0.00 |
| 17 | 63.931 | 1917.9 | lake_step | quiet footstep 1/3 by the lake as visitors pass | -16 | -22.0 | -35.9 | +0.20 |
| 18 | 64.731 | 1941.9 | lake_step | quiet footstep 2/3 by the lake as visitors pass | -16 | -22.0 | -35.9 | +0.00 |
| 19 | 65.531 | 1965.9 | lake_step | quiet footstep 3/3 by the lake as visitors pass | -16 | -22.0 | -35.9 | -0.20 |
| 20 | 67.000 | 2010.0 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.9 | +0.30 |
