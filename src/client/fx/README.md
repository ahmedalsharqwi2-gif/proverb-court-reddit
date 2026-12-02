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

## Sound (`sfx.ts`, `sfx.css`)
```ts
import './fx/sfx.css';
import { sfx, installGestureUnlock, mountSoundControls } from './fx/sfx';
installGestureUnlock();               // audio context is created on the first tap/key, never before
mountSoundControls(topBarEl);         // persistent mute + ambience buttons
sfx.play('pageTurn');                 // pageTurn evidence pencil correct verdict hoot incorrect star
sfx.ambience.start('harbor');         // sets the district; sound only if the player turned ambience on
```
Mute shares the existing `dv.sound` key with `audio.ts`, so one setting governs both. No audio files, no downloads.

Demo: `fx/demo/index.html` + `demo.ts`. Tests: `src/shared/fx.test.ts`.
