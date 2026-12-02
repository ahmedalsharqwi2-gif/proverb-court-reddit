/** Synthesized sound effects and district ambience. Web Audio only: no audio files, nothing downloaded, no licensed tracks.
 *  - Nothing makes sound until the player has tapped/pressed a key (the AudioContext is created on that gesture).
 *  - Ambience is off until the player turns it on with the ambience button.
 *  - Mute is persistent and shares storage key `dv.sound` with audio.ts (its `sfx` flag is the inverse of muted).
 *  - prefers-reduced-motion: effects keep their sound but lose wobble (no creak jitter, no confrontation vibrato) and ambience beds hold steady (no slow swells).
 *  API: playSfx('gavel'), sfx.setMuted(true), sfx.ambience.start('harbor'), mountSoundControls(host). */
export type SfxName = 'pageTurn' | 'weightClink' | 'balanceCreak' | 'balanceSettle' | 'evidenceFound' | 'documentSnap'
  | 'confrontHold' | 'confrontWaver' | 'confrontCrack' | 'gavel' | 'hootChirp' | 'revelation';
export const SFX_NAMES: SfxName[] = ['pageTurn', 'weightClink', 'balanceCreak', 'balanceSettle', 'evidenceFound', 'documentSnap',
  'confrontHold', 'confrontWaver', 'confrontCrack', 'gavel', 'hootChirp', 'revelation'];
export type AmbienceId = 'bazaar' | 'harbor' | 'archive' | 'court';
export const AMBIENCE_IDS: AmbienceId[] = ['bazaar', 'harbor', 'archive', 'court'];
/** The six world districts, kept so callers can pass a district id; each maps onto one of the four loops. */
export type DistrictId = 'spice_lane' | 'harbor' | 'weavers_quarter' | 'mill_village' | 'caravan_road' | 'festival_fairground';
export const DISTRICT_IDS: DistrictId[] = ['spice_lane', 'harbor', 'weavers_quarter', 'mill_village', 'caravan_road', 'festival_fairground'];
export const DISTRICT_AMBIENCE: Record<DistrictId, AmbienceId> = { spice_lane: 'bazaar', harbor: 'harbor', weavers_quarter: 'archive', mill_village: 'harbor', caravan_road: 'bazaar', festival_fairground: 'bazaar' };
export const ambienceFor = (id: AmbienceId | DistrictId): AmbienceId => (AMBIENCE_IDS as string[]).includes(id) ? (id as AmbienceId) : DISTRICT_AMBIENCE[id as DistrictId];

type Ctx = BaseAudioContext;
export type SfxEnv = { makeContext: () => AudioContext | null; storage: Pick<Storage, 'getItem' | 'setItem'> | null; setTimer: (fn: () => void, ms: number) => unknown; clearTimer: (h: unknown) => void; rnd: () => number; reducedMotion?: () => boolean };
const KEY = 'dv.sound';
const MASTER = 0.6;

/** Noise source for buffers. Replaceable so tools/render-audio.mjs can render the same WAV every time. */
let noiseRnd: () => number = Math.random;
export function setSynthRandom(fn: () => number): void { noiseRnd = fn; }

/* ---- tiny synth helpers ---- */
function noiseBuf(ctx: Ctx, secs = 1): AudioBuffer {
  const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * secs)), ctx.sampleRate);
  const d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (noiseRnd() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // soft (brown-ish) noise
  return b;
}
function env(g: GainNode, t: number, a: number, peak: number, d: number): void {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(ctx: Ctx, out: AudioNode, t: number, f: number, dur: number, peak: number, type: OscillatorType = 'sine', f2?: number, attack = 0.008): void {
  const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, attack, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + attack + 0.05);
}
function burst(ctx: Ctx, out: AudioNode, t: number, dur: number, peak: number, filt: BiquadFilterType, f: number, q = 1, f2?: number): void {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, Math.max(0.3, dur)); const bp = ctx.createBiquadFilter(); bp.type = filt; bp.frequency.setValueAtTime(f, t); bp.Q.value = q;
  if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, Math.min(0.02, dur / 3), peak, dur); s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
}
/** A pitched voice with optional vibrato (depth in Hz, rate in Hz) through a lowpass; `calm` drops the vibrato. */
function voice(ctx: Ctx, out: AudioNode, t: number, f: number, dur: number, peak: number, type: OscillatorType, cutoff: number, vib: { hz: number; depth: number } | null, attack: number): void {
  const o = ctx.createOscillator(); const lp = ctx.createBiquadFilter(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  lp.type = 'lowpass'; lp.frequency.value = cutoff; env(g, t, attack, peak, dur);
  if (vib) { const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = vib.hz; lg.gain.value = vib.depth; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + attack + 0.05); }
  o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + attack + 0.05);
}
/** Struck metal: inharmonic partials with fast decay. */
function metal(ctx: Ctx, out: AudioNode, t: number, f: number, peak: number, ring: number): void {
  [[1, 1], [2.76, 0.55], [5.4, 0.3], [8.93, 0.15]].forEach(([r, a], i) => tone(ctx, out, t, f * r!, ring / (1 + i * 0.7), peak * a!, 'sine'));
  burst(ctx, out, t, 0.03, peak * 0.6, 'highpass', 4000);
}

type Recipe = (ctx: Ctx, out: AudioNode, t: number, calm: boolean) => void;
export const RECIPES: Record<SfxName, Recipe> = {
  // paper sweep: filtered noise rising, then a soft flap
  pageTurn: (c, o, t) => { burst(c, o, t, 0.22, 1.6, 'bandpass', 1200, 0.8, 3200); burst(c, o, t + 0.2, 0.1, 1.0, 'highpass', 2500); },
  // a brass weight set down on a pan: bright strike, a small bounce, a dull knock underneath
  weightClink: (c, o, t) => { metal(c, o, t, 1900, 0.22, 0.45); metal(c, o, t + 0.075, 2350, 0.1, 0.25); tone(c, o, t, 160, 0.12, 0.25, 'sine', 90); },
  // old wooden beam: a pitch-wandering saw through a narrow filter, grainy noise on top
  balanceCreak: (c, o, t, calm) => {
    const f = [150, 138, 162, 128, 144];
    f.forEach((hz, i) => voice(c, o, t + i * 0.13, calm ? 140 : hz, 0.2, 0.09, 'sawtooth', 520, null, 0.03));
    burst(c, o, t, 0.7, 0.07, 'bandpass', 700, 4, 420);
  },
  // beam swings and rests: decreasing wooden thunks, one soft chime of the pans
  balanceSettle: (c, o, t) => { [0, 0.28, 0.5, 0.66].forEach((dt, i) => { tone(c, o, t + dt, 120 - i * 10, 0.2, 0.34 / (1 + i * 0.9), 'sine', 70); burst(c, o, t + dt, 0.06, 0.25 / (1 + i), 'bandpass', 600, 1.5); }); metal(c, o, t + 0.85, 1400, 0.05, 0.9); },
  // evidence found: bright rising glints
  evidenceFound: (c, o, t) => { tone(c, o, t, 880, 0.35, 0.22, 'triangle'); tone(c, o, t + 0.09, 1318, 0.5, 0.2, 'triangle'); tone(c, o, t + 0.18, 1760, 0.6, 0.12, 'sine'); },
  // paper stamp or document snapped flat: a crack of air and a short body thud
  documentSnap: (c, o, t) => { burst(c, o, t, 0.05, 1.3, 'highpass', 2200); burst(c, o, t, 0.09, 0.7, 'bandpass', 900, 1.3); tone(c, o, t, 260, 0.1, 0.4, 'sine', 100); },
  // confrontation: a held, slightly dissonant swell
  confrontHold: (c, o, t) => { voice(c, o, t, 110, 1.6, 0.16, 'sawtooth', 380, null, 0.5); voice(c, o, t, 116.5, 1.6, 0.14, 'sawtooth', 380, null, 0.5); tone(c, o, t + 0.3, 440, 1.2, 0.03, 'sine', undefined, 0.5); },
  // the same chord losing its footing: vibrato that grows and a drooping pitch (steady, only drooping, when calm)
  confrontWaver: (c, o, t, calm) => {
    voice(c, o, t, 110, 1.4, 0.16, 'sawtooth', 380, calm ? null : { hz: 6.5, depth: 5 }, 0.05);
    voice(c, o, t, 117.5, 1.4, 0.14, 'sawtooth', 380, calm ? null : { hz: 8, depth: 7 }, 0.05);
    tone(c, o, t + 0.1, 330, 1.2, 0.05, 'triangle', 262, 0.05);
  },
  // the lie breaks: a sharp crack, falling glass-like partials, a low thud
  confrontCrack: (c, o, t) => { burst(c, o, t, 0.12, 1.6, 'highpass', 1800); tone(c, o, t, 1000, 0.3, 0.3, 'square', 70); [2200, 3150, 4100].forEach((f, i) => tone(c, o, t + 0.02 + i * 0.03, f, 0.5, 0.06, 'sine', f * 0.6)); tone(c, o, t + 0.03, 70, 0.9, 0.5, 'sine', 40); },
  // courtroom gavel: wooden double knock + low thud
  gavel: (c, o, t) => { for (const dt of [0, 0.26]) { tone(c, o, t + dt, 180, 0.16, 0.7, 'sine', 70); burst(c, o, t + dt, 0.1, 0.6, 'bandpass', 900, 1.2); } tone(c, o, t + 0.55, 98, 0.9, 0.3, 'sine'); },
  // Hoot: two short rising chirps then a soft hoot
  hootChirp: (c, o, t) => { tone(c, o, t, 560, 0.11, 0.24, 'sine', 900); tone(c, o, t + 0.15, 620, 0.11, 0.22, 'sine', 980); tone(c, o, t + 0.36, 392, 0.3, 0.22, 'sine', 330); },
  // final revelation: a swelling low note, then a rising chord that opens out and shimmers
  revelation: (c, o, t) => {
    voice(c, o, t, 98, 2.6, 0.18, 'triangle', 600, null, 0.9);
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => { tone(c, o, t + 0.9 + i * 0.16, f, 1.8, 0.16, 'triangle', undefined, 0.02); tone(c, o, t + 0.9 + i * 0.16, f * 2, 1.4, 0.04, 'sine'); });
    tone(c, o, t + 1.9, 2093, 1.4, 0.05, 'sine');
  },
};

/* ---- ambience: each starts a loop and registers stop functions; beds are looping noise through filters, events come from a timer ---- */
export type AmbCtx = { ctx: Ctx; out: AudioNode; env: SfxEnv; calm: boolean; stops: Array<() => void> };
function bed(a: AmbCtx, filt: BiquadFilterType, f: number, q: number, gain: number, lfoHz = 0, lfoDepth = 0): GainNode {
  const { ctx, out } = a; const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, 4); s.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = filt; bp.frequency.value = f; bp.Q.value = q; const g = ctx.createGain(); g.gain.value = gain;
  s.connect(bp); bp.connect(g); g.connect(out); s.start();
  if (lfoHz && !a.calm) { const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = lfoHz; lg.gain.value = lfoDepth; l.connect(lg); lg.connect(g.gain); l.start(); a.stops.push(() => { try { l.stop(); } catch { /* already stopped */ } }); }
  a.stops.push(() => { try { s.stop(); } catch { /* already stopped */ } });
  return g;
}
function drone(a: AmbCtx, f: number, gain: number): void {
  const o = a.ctx.createOscillator(); const g = a.ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = gain; o.connect(g); g.connect(a.out); o.start(); a.stops.push(() => { try { o.stop(); } catch { /* ok */ } });
}
function every(a: AmbCtx, minMs: number, maxMs: number, fn: (t: number) => void): void {
  let h: unknown; let on = true;
  const next = (): void => { h = a.env.setTimer(() => { if (!on) return; fn(a.ctx.currentTime + 0.02); next(); }, minMs + a.env.rnd() * (maxMs - minMs)); };
  next(); a.stops.push(() => { on = false; a.env.clearTimer(h); });
}
export const AMBIENCE: Record<AmbienceId, (a: AmbCtx) => void> = {
  // market murmur, a drone under it, now and then a coin or brass clink
  bazaar: (a) => { bed(a, 'bandpass', 500, 0.7, 0.05, 0.3, 0.02); bed(a, 'bandpass', 1100, 0.9, 0.015, 0.17, 0.008); drone(a, 110, 0.012); every(a, 2500, 6000, (t) => metal(a.ctx, a.out, t, 2400 + a.env.rnd() * 600, 0.03, 0.25)); },
  // slow waves, thin foam, a far bell
  harbor: (a) => { bed(a, 'lowpass', 450, 0.5, 0.07, 0.11, 0.05); bed(a, 'highpass', 3000, 0.5, 0.008, 0.11, 0.006); every(a, 9000, 16000, (t) => { tone(a.ctx, a.out, t, 311, 1.6, 0.025, 'sine'); tone(a.ctx, a.out, t, 466, 1.6, 0.012, 'sine'); }); },
  // hushed room tone, a low hum, a dry clock tick and the odd rustle of paper
  archive: (a) => { bed(a, 'lowpass', 260, 0.5, 0.03); drone(a, 55, 0.012); drone(a, 82.4, 0.006); every(a, 1000, 1000, (t) => tone(a.ctx, a.out, t, 1900, 0.03, 0.025, 'square')); every(a, 6000, 14000, (t) => burst(a.ctx, a.out, t, 0.3, 0.025, 'bandpass', 2200, 0.8, 3500)); },
  // large stone hall: low murmur with a slow swell, a deep drone, a distant wooden knock
  court: (a) => { bed(a, 'lowpass', 380, 0.6, 0.065, 0.09, 0.015); bed(a, 'bandpass', 700, 1, 0.02, 0.2, 0.006); drone(a, 65.4, 0.016); every(a, 7000, 15000, (t) => { tone(a.ctx, a.out, t, 150, 0.14, 0.05, 'sine', 80); burst(a.ctx, a.out, t, 0.06, 0.03, 'bandpass', 800, 1.2); }); },
};

export type Sfx = ReturnType<typeof createSfx>;
export function createSfx(env: SfxEnv) {
  let pref = { sfx: true, ambient: false } as { sfx: boolean; ambient: boolean; [k: string]: unknown };
  try { const raw = env.storage?.getItem(KEY); if (raw) pref = { ...pref, ...(JSON.parse(raw) as object) }; } catch { /* storage may be blocked */ }
  const save = (): void => { try { env.storage?.setItem(KEY, JSON.stringify(pref)); } catch { /* ignore */ } };
  let ctx: AudioContext | null = null; let master: GainNode | null = null; let unlocked = false;
  let district: AmbienceId | null = null; let ambStops: Array<() => void> = []; let ambGain: GainNode | null = null;
  const listeners = new Set<() => void>();
  const calm = (): boolean => { try { return env.reducedMotion?.() ?? false; } catch { return false; } };
  const notify = (): void => listeners.forEach((f) => f());

  function ensure(): boolean {
    if (!unlocked) return false;
    if (!ctx) { try { ctx = env.makeContext(); } catch { ctx = null; } if (!ctx) return false; master = ctx.createGain(); master.gain.value = MASTER; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return true;
  }
  function stopAmb(): void { ambStops.forEach((f) => f()); ambStops = []; ambGain?.disconnect(); ambGain = null; }
  function startAmb(): void {
    stopAmb();
    if (!pref.sfx || !pref.ambient || !district || !ensure() || !ctx || !master) return;
    ambGain = ctx.createGain(); ambGain.gain.value = 0.0001; ambGain.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 1.5); ambGain.connect(master);
    AMBIENCE[district]({ ctx, out: ambGain, env, calm: calm(), stops: ambStops });
  }
  const api = {
    /** Call from a user gesture. Done automatically by the first pointerdown/keydown when installGestureUnlock() ran. */
    unlock(): void { if (unlocked) return; unlocked = true; if (pref.ambient) startAmb(); notify(); },
    get unlocked(): boolean { return unlocked; },
    play(name: SfxName): boolean {
      if (!pref.sfx || !Object.hasOwn(RECIPES, name) || !ensure() || !ctx || !master) return false;
      try { RECIPES[name](ctx, master, ctx.currentTime + 0.005, calm()); return true; } catch { return false; }
    },
    isMuted: (): boolean => !pref.sfx,
    setMuted(m: boolean): void { pref.sfx = !m; save(); if (m) stopAmb(); else startAmb(); notify(); },
    toggleMuted(): boolean { api.setMuted(pref.sfx); return !pref.sfx; },
    ambience: {
      isOn: (): boolean => pref.ambient && pref.sfx,
      /** Sets the district bed. Plays only if the player turned ambience on and has tapped once. */
      start(id: AmbienceId | DistrictId): void { const a = ambienceFor(id); if (!a || !Object.hasOwn(AMBIENCE, a)) return; district = a; if (pref.ambient) startAmb(); },
      stop(): void { district = null; stopAmb(); },
      setEnabled(on: boolean): void { pref.ambient = on; save(); if (on) startAmb(); else stopAmb(); notify(); },
      current: (): AmbienceId | null => district,
    },
    onChange(fn: () => void): () => void { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
}

/** Browser singleton. */
export const sfx = createSfx({
  makeContext: () => { const C = (typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined); return C ? new C() : null; },
  storage: (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })(),
  setTimer: (fn, ms) => setTimeout(fn, ms), clearTimer: (h) => clearTimeout(h as number), rnd: Math.random,
  reducedMotion: () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
});

/** Play a named effect on the shared player. Silent (returns false) before a gesture, when muted, or for an unknown name. */
export function playSfx(name: SfxName): boolean { return sfx.play(name); }

/** Unlock audio on the player's first tap/key. Safe to call more than once. */
export function installGestureUnlock(target: Document = document, s: Sfx = sfx): void {
  const once = (): void => { s.unlock(); target.removeEventListener('pointerdown', once); target.removeEventListener('keydown', once); };
  target.addEventListener('pointerdown', once); target.addEventListener('keydown', once);
}

/** Mute + ambience buttons (44px targets, aria-pressed, labelled). Returns the container. */
export function mountSoundControls(host: HTMLElement, s: Sfx = sfx): HTMLElement {
  const box = document.createElement('div'); box.className = 'fx-sound';
  const mk = (cls: string): HTMLButtonElement => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fx-btn ' + cls; return b; };
  const mute = mk('fx-mute'); const amb = mk('fx-amb');
  const paint = (): void => {
    const m = s.isMuted(); mute.textContent = m ? '\u{1F507}' : '\u{1F50A}'; mute.setAttribute('aria-pressed', String(m)); mute.setAttribute('aria-label', m ? 'Sound is off. Turn sound on' : 'Sound is on. Mute');
    const on = s.ambience.isOn(); amb.textContent = on ? '\u{1F3B5}' : '\u{1F3B6}'; amb.setAttribute('aria-pressed', String(on)); amb.disabled = m; amb.setAttribute('aria-label', on ? 'Ambience is on. Turn ambience off' : 'Ambience is off. Turn ambience on');
  };
  mute.addEventListener('click', () => { s.unlock(); s.toggleMuted(); paint(); });
  amb.addEventListener('click', () => { s.unlock(); s.ambience.setEnabled(!s.ambience.isOn()); paint(); });
  s.onChange(paint); paint(); box.append(mute, amb); host.append(box); return box;
}
