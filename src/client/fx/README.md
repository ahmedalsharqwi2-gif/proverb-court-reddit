# Hoot motion and synthesized sound (patch-only slice)

New files only. Nothing existing is edited; the integrator wires it.

## Hoot motion (`hoot-motion.ts`, `hoot-moods.ts`, `hoot-motion.css`)
```ts
import './fx/hoot-motion.css';
import { hootLife, hootMood, hootOnStar, hootOnThorne, hootReact } from './fx/hoot-motion';
const img = sprite.querySelector('.hoot-img');   // from art.ts hootImg()/hootSprite(); the wrapper also works
const stop = hootLife(img);                      // idle breathing, blinking, head tilt, wing gesture
hootMood(img, 'thinking');                       // idle | thinking | concern | surprise | celebration | regret
hootOnStar(img); hootOnThorne(img);              // fixed, neutral reactions
```
- Moods swap between existing `art/hoot/*` poses: thinking=hoot-thinking, concern=hoot-examine, surprise=hoot-idea, celebration=hoot-celebrate, regret=hoot-reading (+ droop). `hootMood(img,'regret',{endingArt:true})` uses `hoot/hoot_regretful`, for ending scenes only.
- Star and Thorne reactions are identical whatever the player marked or opened, so they cannot hint at the answer or the twist. Do not call them from verdict logic.
- Under prefers-reduced-motion nothing animates (poses still swap). Blink is a one-beat face squash because the poses are single raster images.

## Sound (`sfx.ts`, `sfx.css`, wired through `../audio.ts`)
All synthesized in the engine (Web Audio). No audio files, no downloads.
```ts
import { playSfx, SFX_NAMES, setDistrict, setAmbient, setMuted } from './audio';   // game screens use this
playSfx('gavel');       // pageTurn weightClink balanceCreak balanceSettle evidenceFound documentSnap
                        // confrontHold confrontWaver confrontCrack gavel hootChirp revelation
setDistrict('harbor');  // bazaar | harbor | archive | court, or any world district id; audible only if the player turned ambience on
```
- Nothing plays, and no AudioContext exists, until the first tap/key. Mute and the ambience switch persist in `dv.sound`. `mountSoundControls(host)` gives the two buttons.
- Reduced motion: effects keep their sound but lose wobble (creak jitter, confrontation vibrato); ambience beds hold steady.
- The older names (`doors`, `flip`, `paper`, `stamp`, `correct`, `incorrect`, `achievement`) still work through `audio.play()` and map onto the synthesized set. `public/sfx/*.ogg` is no longer used.
- Render a named sequence to WAV (headless Chrome, OfflineAudioContext): `node tools/render-audio.mjs --out out.wav --seq "pageTurn@0 gavel@1.5 amb:harbor@3+4"`; with no `--seq` it renders every effect and loop once. `--calm` renders the reduced-motion variant.

Demo: `fx/demo/index.html` + `demo.ts`. Tests: `src/shared/fx.test.ts`.
