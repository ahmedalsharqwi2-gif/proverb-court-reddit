# Trailer audio

`make_audio.py` synthesizes the trailer music bed and UI sound cues from scratch with numpy (sine waves and filtered noise only).
No samples, loops, recordings or third-party material are used, so no license applies. Zero cost.

Run: `python3 make_audio.py OUTDIR` -> `music.wav`, `cues.wav` (44.1 kHz stereo, 55 s).
Narration is generated separately with a free text-to-speech tool and mixed in with ffmpeg.
