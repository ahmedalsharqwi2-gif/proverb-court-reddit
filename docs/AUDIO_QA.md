# Audio QA (2026-12-02)

All game audio is synthesized at runtime with Web Audio (`src/client/fx/sfx.ts`):
12 SFX + 4 ambience loops (6 districts map onto the 4 loops). No audio files,
nothing licensed, nothing downloaded.

**Method (honest label): rendered, measured and spectrogram-inspected — no human
has listened.** Renders via `tools/render-audio.mjs` (OfflineAudioContext in
headless Chrome, deterministic seed 7, 44.1 kHz mono). The showcase sequence
plays every SFX in order, then each ambience loop for 3 s. Sample:
`/tmp/audioqa/sample2.wav` (kept out of the repo).

## Measurements (ffmpeg astats per segment)

| Sound | Peak dBFS | RMS dBFS | Structure check (spectrogram) |
|---|---|---|---|
| pageTurn | -15.1 | -34.4 | sweep + flap, two noise events ✓ |
| weightClink | -9.6 | -31.4 | inharmonic metal partials, fast decay ✓ |
| balanceCreak | -22.0 | -34.5 | low saw creak — quiet by design (sub-500 Hz) ✓ |
| balanceSettle | -14.0 | -32.6 | descending thunks + pan chime ✓ |
| evidenceFound | -17.1 | -33.6 | rising glints 880→1318→1760 ✓ |
| documentSnap | -11.6 | -34.7 | broadband crack + body thud ✓ |
| confrontHold | -15.4 | -30.4 | low dissonant swell ✓ |
| confrontWaver | -17.3 | -32.5 | low swell, vibrato present ✓ |
| confrontCrack | -7.8 | -27.7 | sharp crack, falling partials, low thud ✓ |
| gavel | -8.0 | -26.4 | two knocks 0.26 s apart + low thud ✓ |
| hootChirp | -16.7 | -33.8 | two rising chirps + soft hoot ✓ |
| revelation | -14.2 | -28.5 | low swell into rising 5-note chord ✓ |
| amb bazaar | -24.9 | -36.8 | continuous band bed ✓ |
| amb harbor | -26.9 | -39.4 | low wave bed (bell events every 9-16 s, outside the 3 s window) ✓ |
| amb archive | -32.2 | -42.4 | room tone + 1 s clock ticks visible ✓ |
| amb court | -32.2 (was -35.9) | -43.7 (was -47.2) | fixed this pass — see below |

## Checks

- **Clipping:** none. Loudest peak in the pack is confrontCrack at -7.8 dBFS.
- **DC offset:** negligible everywhere (max |0.001|).
- **Reduced motion (`--calm`):** confrontWaver rendered calm differs from the
  normal render (difference signal peaks at -9.4 dB) at nearly equal loudness —
  vibrato is stripped, the sound remains. Ambience beds hold steady when calm.
- **Autoplay policy:** no AudioContext before the player's first tap/key
  (gesture unlock), ambience is opt-in, mute persists (`dv.sound`). Code-inspected.
- **Fix this pass — court ambience was near-inaudible:** RMS -47.2 dB is below
  practical listening on laptop/phone speakers. Bed gains raised
  (0.04→0.065, 0.012→0.02, drone 0.012→0.016); now RMS -43.7 dB, peak -32.2 dB,
  in line with the archive bed (-42.4) and still the quietest, hushed hall.

## Not done

- Human listening pass (timbre pleasantness, mix feel on real devices) — needs
  ears; the WAV renders are ready for Ahmed to spot-check.
- Loudness normalization across SFX is by recipe design, not a mastered target;
  the measured spread (-26 to -35 RMS) is reasonable but a listener may want
  individual trims.
