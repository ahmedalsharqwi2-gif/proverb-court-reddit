/** Synthesized sound effects and district ambience. Web Audio only: no audio files, nothing downloaded, no licensed tracks.
 *  - Nothing makes sound until the player has tapped/pressed a key (the AudioContext is created on that gesture).
 *  - Ambience is off until the player turns it on with the ambience button.
 *  - Mute is persistent and shares storage key `dv.sound` with the older audio.ts (its `sfx` flag is the inverse of muted).
 *  API: sfx.play('pageTurn'), sfx.setMuted(true), sfx.ambience.start('harbor'), mountSoundControls(host). */
export type SfxName = 'pageTurn' | 'evidence' | 'pencil' | 'correct' | 'verdict' | 'hoot' | 'incorrect' | 'star';
export const SFX_NAMES: SfxName[] = ['pageTurn', 'evidence', 'pencil', 'correct', 'verdict', 'hoot', 'incorrect', 'star'];
export type DistrictId = 'spice_lane' | 'harbor' | 'weavers_quarter' | 'mill_village' | 'caravan_road' | 'festival_fairground';
export const DISTRICT_IDS: DistrictId[] = ['spice_lane', 'harbor', 'weavers_quarter', 'mill_village', 'caravan_road', 'festival_fairground'];

type Ctx = AudioContext;
export type SfxEnv = { makeContext: () => Ctx | null; storage: Pick<Storage, 'getItem' | 'setItem'> | null; setTimer: (fn: () => void, ms: number) => unknown; clearTimer: (h: unknown) => void; rnd: () => number };
const KEY = 'dv.sound';
const MASTER = 0.6;

/* ---- tiny synth helpers ---- */
function noiseBuf(ctx: Ctx, secs = 1): AudioBuffer {
  const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * secs)), ctx.sampleRate);
  const d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } // soft (brown-ish) noise
  return b;
}
function env(g: GainNode, t: number, a: number, peak: number, d: number): void {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(ctx: Ctx, out: AudioNode, t: number, f: number, dur: number, peak: number, type: OscillatorType = 'sine', f2?: number): void {
  const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.008, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function burst(ctx: Ctx, out: AudioNode, t: number, dur: number, peak: number, filt: BiquadFilterType, f: number, q = 1, f2?: number): void {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, Math.max(0.3, dur)); const bp = ctx.createBiquadFilter(); bp.type = filt; bp.frequency.setValueAtTime(f, t); bp.Q.value = q;
  if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); env(g, t, Math.min(0.02, dur / 3), peak, dur); s.connect(bp); bp.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.05);
}

type Recipe = (ctx: Ctx, out: AudioNode, t: number) => void;
export const RECIPES: Record<SfxName, Recipe> = {
  // paper sweep: filtered noise rising, then a soft flap
  pageTurn: (c, o, t) => { burst(c, o, t, 0.22, 1.6, 'bandpass', 1200, 0.8, 3200); burst(c, o, t + 0.2, 0.1, 1.0, 'highpass', 2500); },
  // evidence found: two bright rising glints
  evidence: (c, o, t) => { tone(c, o, t, 880, 0.35, 0.22, 'triangle'); tone(c, o, t + 0.09, 1318, 0.5, 0.2, 'triangle'); tone(c, o, t + 0.18, 1760, 0.6, 0.12, 'sine'); },
  // pencil: a few short scratchy strokes
  pencil: (c, o, t) => { for (let i = 0; i < 5; i++) burst(c, o, t + i * 0.07, 0.06, 0.35, 'bandpass', 3600 + (i % 2) * 900, 2.5); },
  // correct deduction: warm major arpeggio
  correct: (c, o, t) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, o, t + i * 0.1, f, 0.55, 0.2, 'triangle')); },
  // courtroom verdict: wooden double knock + low thud
  verdict: (c, o, t) => { for (const dt of [0, 0.26]) { tone(c, o, t + dt, 180, 0.16, 0.7, 'sine', 70); burst(c, o, t + dt, 0.1, 0.6, 'bandpass', 900, 1.2); } tone(c, o, t + 0.55, 98, 0.9, 0.3, 'sine'); },
  // Hoot interaction: a soft two-note hoot
  hoot: (c, o, t) => { tone(c, o, t, 392, 0.28, 0.28, 'sine', 340); tone(c, o, t + 0.3, 330, 0.4, 0.28, 'sine', 290); },
  incorrect: (c, o, t) => { tone(c, o, t, 220, 0.4, 0.22, 'triangle', 165); tone(c, o, t + 0.16, 175, 0.5, 0.2, 'triangle', 131); },
  // star mark: tiny click-chime
  star: (c, o, t) => { tone(c, o, t, 1568, 0.2, 0.2, 'sine'); tone(c, o, t + 0.05, 2093, 0.25, 0.15, 'sine'); },
};

/* ---- ambience: each returns a stop function; loops are built from noise + slow LFOs, events from a timer ---- */
type AmbCtx = { ctx: Ctx; out: AudioNode; env: SfxEnv; stops: Array<() => void> };
function bed(a: AmbCtx, filt: BiquadFilterType, f: number, q: number, gain: number, lfoHz = 0, lfoDepth = 0): GainNode {
  const { ctx, out } = a; const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, 4); s.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = filt; bp.frequency.value = f; bp.Q.value = q; const g = ctx.createGain(); g.gain.value = gain;
  s.connect(bp); bp.connect(g); g.connect(out); s.start();
  if (lfoHz) { const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = lfoHz; lg.gain.value = lfoDepth; l.connect(lg); lg.connect(g.gain); l.start(); a.stops.push(() => { try { l.stop(); } catch { /* already stopped */ } }); }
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
const PENTA = [523.25, 587.33, 659.25, 783.99, 880];
export const AMBIENCE: Record<DistrictId, (a: AmbCtx) => void> = {
  spice_lane: (a) => { bed(a, 'bandpass', 500, 0.7, 0.05, 0.3, 0.02); drone(a, 110, 0.012); every(a, 2500, 6000, (t) => tone(a.ctx, a.out, t, 2400 + a.env.rnd() * 600, 0.25, 0.03, 'sine')); }, // murmur + distant clink
  harbor: (a) => { bed(a, 'lowpass', 450, 0.5, 0.07, 0.11, 0.05); bed(a, 'highpass', 3000, 0.5, 0.008, 0.11, 0.006); every(a, 9000, 16000, (t) => { tone(a.ctx, a.out, t, 311, 1.6, 0.025, 'sine'); tone(a.ctx, a.out, t, 466, 1.6, 0.012, 'sine'); }); }, // waves + far bell
  weavers_quarter: (a) => { bed(a, 'lowpass', 300, 0.5, 0.03); drone(a, 87.3, 0.01); every(a, 700, 1300, (t) => { burst(a.ctx, a.out, t, 0.05, 0.05, 'bandpass', 1500, 3); burst(a.ctx, a.out, t + 0.28, 0.04, 0.03, 'bandpass', 1100, 3); }); }, // loom clack
  mill_village: (a) => { bed(a, 'lowpass', 180, 0.6, 0.06, 0.5, 0.02); bed(a, 'highpass', 1800, 0.5, 0.012, 0.2, 0.006); }, // wheel rumble + water
  caravan_road: (a) => { bed(a, 'bandpass', 700, 1.2, 0.045, 0.07, 0.03); drone(a, 98, 0.01); drone(a, 146.8, 0.006); }, // wind + open fifth
  festival_fairground: (a) => { bed(a, 'bandpass', 600, 0.6, 0.025, 0.2, 0.01); every(a, 700, 2200, (t) => tone(a.ctx, a.out, t, PENTA[Math.floor(a.env.rnd() * PENTA.length)]!, 0.9, 0.035, 'triangle')); }, // far crowd + music-box plinks
};

export type Sfx = ReturnType<typeof createSfx>;
export function createSfx(env: SfxEnv) {
  let pref = { sfx: true, ambient: false } as { sfx: boolean; ambient: boolean; [k: string]: unknown };
  try { const raw = env.storage?.getItem(KEY); if (raw) pref = { ...pref, ...(JSON.parse(raw) as object) }; } catch { /* storage may be blocked */ }
  const save = (): void => { try { env.storage?.setItem(KEY, JSON.stringify(pref)); } catch { /* ignore */ } };
  let ctx: Ctx | null = null; let master: GainNode | null = null; let unlocked = false;
  let district: DistrictId | null = null; let ambStops: Array<() => void> = []; let ambGain: GainNode | null = null;
  const listeners = new Set<() => void>();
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
    AMBIENCE[district]({ ctx, out: ambGain, env, stops: ambStops });
  }
  const api = {
    /** Call from a user gesture. Done automatically by the first pointerdown/keydown when installGestureUnlock() ran. */
    unlock(): void { if (unlocked) return; unlocked = true; if (pref.ambient) startAmb(); notify(); },
    get unlocked(): boolean { return unlocked; },
    play(name: SfxName): boolean {
      if (!pref.sfx || !RECIPES[name] || !ensure() || !ctx || !master) return false;
      try { RECIPES[name](ctx, master, ctx.currentTime + 0.005); return true; } catch { return false; }
    },
    isMuted: (): boolean => !pref.sfx,
    setMuted(m: boolean): void { pref.sfx = !m; save(); if (m) stopAmb(); else startAmb(); notify(); },
    toggleMuted(): boolean { api.setMuted(pref.sfx); return !pref.sfx; },
    ambience: {
      isOn: (): boolean => pref.ambient && pref.sfx,
      /** Sets the district bed. Plays only if the player turned ambience on and has tapped once. */
      start(id: DistrictId): void { district = id; if (pref.ambient) startAmb(); },
      stop(): void { district = null; stopAmb(); },
      setEnabled(on: boolean): void { pref.ambient = on; save(); if (on) startAmb(); else stopAmb(); notify(); },
      current: (): DistrictId | null => district,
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
});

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
