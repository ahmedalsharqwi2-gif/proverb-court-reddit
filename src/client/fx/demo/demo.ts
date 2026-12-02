import { hootImg } from '../../art';
import { hootLife, hootMood, hootOnStar, hootOnThorne, hootReact } from '../hoot-motion';
import type { HootMood, HootReaction } from '../hoot-motion';
import { DISTRICT_IDS, SFX_NAMES, installGestureUnlock, mountSoundControls, sfx } from '../sfx';
import type { DistrictId } from '../sfx';
import '../hoot-motion.css';
import '../sfx.css';

installGestureUnlock();
const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const log = (t: string): void => { $('log').textContent = t; };
const stage = $('stage'); stage.innerHTML = hootImg('hoot-welcome', 150);
const hoot = stage.querySelector<HTMLElement>('.hoot-img')!;
hootLife(hoot);
mountSoundControls($('snd'));

const mkBtn = (host: HTMLElement, label: string, fn: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { fn(); }); host.append(b); return b; };
for (const m of ['idle', 'thinking', 'concern', 'surprise', 'celebration', 'regret'] as HootMood[]) {
  const b = mkBtn($('moods'), m, () => { hootMood(hoot, m); sfx.play('hoot'); log(`mood: ${m}`); document.querySelectorAll('#moods button').forEach((x) => x.classList.toggle('on', x === b)); });
}
mkBtn($('reacts'), 'star mark', () => { hootOnStar(hoot); sfx.play('star'); sfx.play('pencil'); log('reaction: star (nod)'); });
mkBtn($('reacts'), 'Thorne evidence', () => { hootOnThorne(hoot); sfx.play('evidence'); log('reaction: thorne (closer look)'); });
for (const r of ['wing', 'tilt'] as HootReaction[]) mkBtn($('reacts'), r, () => { hootReact(hoot, r); log(`gesture: ${r}`); });
for (const n of SFX_NAMES) mkBtn($('sfx'), n, () => { const ok = sfx.play(n); log(ok ? `sfx: ${n}` : `sfx ${n}: silent (muted or not unlocked yet)`); });

const sel = $<HTMLSelectElement>('district');
for (const d of DISTRICT_IDS) { const o = document.createElement('option'); o.value = d; o.textContent = d.replace(/_/g, ' '); sel.append(o); }
sel.addEventListener('change', () => { sfx.ambience.start(sel.value as DistrictId); log(`district: ${sel.value}`); });
sfx.ambience.start(sel.value as DistrictId);
