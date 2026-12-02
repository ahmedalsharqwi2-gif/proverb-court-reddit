import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MOODS, MOOD_POSES, REACTIONS, REGRET_ENDING_POSE, blinkDelay, idleGestureDelay, poseSrc } from '../client/fx/hoot-moods.ts';
import { AMBIENCE, DISTRICT_IDS, RECIPES, SFX_NAMES, createSfx } from '../client/fx/sfx.ts';
import type { SfxEnv } from '../client/fx/sfx.ts';

const root = fileURLToPath(new URL('../client/', import.meta.url));

test('every mood swaps to an existing Hoot pose and never to ending-only art', () => {
  const have = new Set(readdirSync(root + 'public/art/hoot').map((f) => f.replace('.webp', '')));
  for (const m of MOODS) if (m !== 'idle') { assert.ok(have.has(MOOD_POSES[m]), m); assert.ok(!MOOD_POSES[m].startsWith('hoot/')); }
  assert.notEqual(MOOD_POSES.regret, REGRET_ENDING_POSE);
  assert.equal(poseSrc('hoot-gavel'), 'art/hoot/hoot-gavel.webp');
  assert.equal(poseSrc(REGRET_ENDING_POSE), 'hoot/hoot_regretful.webp');
  readFileSync(root + 'public/' + poseSrc(REGRET_ENDING_POSE));
});
test('reactions are fixed: no input can vary them (no answer or twist leak)', () => {
  for (const r of Object.values(REACTIONS)) { assert.ok(r.ms > 0 && r.ms <= 1500); if (r.pose) assert.ok(!r.pose.startsWith('hoot/')); }
  assert.equal(REACTIONS.star.pose, undefined);
});
test('idle timing stays in range', () => {
  for (const r of [0, 0.5, 0.999]) { assert.ok(blinkDelay(r) >= 2600 && blinkDelay(r) < 6000); assert.ok(idleGestureDelay(r) >= 7000 && idleGestureDelay(r) < 15000); }
});
test('css respects prefers-reduced-motion for every animated class', () => {
  const css = readFileSync(root + 'fx/hoot-motion.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/);
  for (const c of ['hm-live', 'hm-blink', 'hm-thinking', 'hr-nod']) assert.ok(css.includes(c));
});
test('no provider names or audio files anywhere in fx', () => {
  for (const f of readdirSync(root + 'fx')) { if (!/\.(ts|css|html)$/.test(f)) continue; const txt = readFileSync(root + 'fx/' + f, 'utf8');
    assert.doesNotMatch(txt, /openai|anthropic|claude|gemini|chatgpt|gpt-?\d|copilot|midjourney|elevenlabs/i, f);
    assert.doesNotMatch(txt, /new Audio\(|\.(mp3|ogg|wav)\b/i, f); }
});

/* ---- fake Web Audio ---- */
function fakeCtx() {
  const log = { nodes: 0, started: 0, buffersources: 0, oscillators: 0 };
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (extra: object = {}) => { log.nodes++; return { connect() {}, disconnect() {}, start() { log.started++; }, stop() {}, gain: param(), frequency: param(), Q: param(), ...extra }; };
  const ctx = { state: 'running', sampleRate: 8000, currentTime: 0, destination: {}, resume: () => Promise.resolve(),
    createGain: () => node(), createOscillator: () => { log.oscillators++; return node(); }, createBiquadFilter: () => node(),
    createBufferSource: () => { log.buffersources++; return node(); }, createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) }) };
  return { ctx: ctx as unknown as AudioContext, log };
}
function mk(store: Record<string, string> = {}) {
  const f = fakeCtx(); let made = 0; const timers: Array<() => void> = [];
  const env: SfxEnv = { makeContext: () => { made++; return f.ctx; }, storage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    setTimer: (fn) => { timers.push(fn); return timers.length; }, clearTimer: () => undefined, rnd: () => 0.5 };
  return { s: createSfx(env), f, store, made: () => made, timers };
}

test('no AudioContext and no sound before the first gesture', () => {
  const { s, made } = mk();
  assert.equal(s.play('pageTurn'), false); s.ambience.setEnabled(true); s.ambience.start('harbor');
  assert.equal(made(), 0);
  s.unlock(); assert.equal(made(), 1);
});
test('every named effect plays and builds nodes after unlock', () => {
  for (const n of SFX_NAMES) { const { s, f } = mk(); s.unlock(); assert.equal(s.play(n), true, n); assert.ok(f.log.started > 0, n); }
  assert.ok(SFX_NAMES.includes('pageTurn') && SFX_NAMES.includes('evidence') && SFX_NAMES.includes('pencil') && SFX_NAMES.includes('correct') && SFX_NAMES.includes('verdict') && SFX_NAMES.includes('hoot'));
  assert.equal(Object.keys(RECIPES).length, SFX_NAMES.length);
});
test('mute persists (shared dv.sound key) and silences effects', () => {
  const store: Record<string, string> = {};
  const a = mk(store); a.s.unlock(); assert.equal(a.s.play('hoot'), true);
  a.s.setMuted(true); assert.equal(a.s.play('hoot'), false);
  assert.equal(JSON.parse(store['dv.sound']!).sfx, false);
  const b = mk(store); b.s.unlock(); assert.equal(b.s.isMuted(), true); assert.equal(b.s.play('correct'), false);
  b.s.setMuted(false); assert.equal(b.s.play('correct'), true);
});
test('ambience is off by default; each district builds a bed only after the player turns it on', () => {
  for (const d of DISTRICT_IDS) {
    const a = mk(); a.s.unlock(); a.s.ambience.start(d);
    assert.equal(a.f.log.started, 0, 'silent until enabled'); assert.equal(a.s.ambience.isOn(), false);
    a.s.ambience.setEnabled(true); assert.ok(a.f.log.started > 0, d);
    a.s.ambience.stop();
  }
  assert.deepEqual(Object.keys(AMBIENCE).sort(), [...DISTRICT_IDS].sort());
});
test('muting stops ambience and unmuting resumes it', () => {
  const a = mk(); a.s.unlock(); a.s.ambience.start('mill_village'); a.s.ambience.setEnabled(true);
  const n = a.f.log.started; a.s.setMuted(true); assert.equal(a.s.ambience.isOn(), false); a.s.setMuted(false); assert.ok(a.f.log.started > n);
});

import { COOLDOWN_ANY_MS, COOLDOWN_SAME_MS, FEELINGS, feelingAllowed, newFeelingClock } from '../client/fx/hoot-moods.ts';
test('feelings: every one has a reaction on existing, non-ending art and a css class', () => {
  const have = new Set(readdirSync(root + 'public/art/hoot').map((f) => f.replace('.webp', '')));
  const css = readFileSync(root + 'fx/hoot-motion.css', 'utf8');
  assert.deepEqual([...FEELINGS], ['concern', 'hesitation', 'regret', 'relief', 'pride']);
  for (const f of FEELINGS) { const r = REACTIONS[f]; assert.ok(r.pose && have.has(r.pose), f); assert.notEqual(r.pose, REGRET_ENDING_POSE); assert.ok(r.ms <= 1500); assert.ok(css.includes(`.hoot-img.${r.cls}`), f); }
});
test('feelings: cooldown blocks repeats and bursts, then allows again', () => {
  const c = newFeelingClock();
  assert.equal(feelingAllowed(c, 'concern', 1000), true);
  assert.equal(feelingAllowed(c, 'concern', 1000 + COOLDOWN_SAME_MS - 1), false);
  assert.equal(feelingAllowed(c, 'pride', 1000 + COOLDOWN_ANY_MS - 1), false);       // burst of a different feeling
  assert.equal(feelingAllowed(c, 'pride', 1000 + COOLDOWN_ANY_MS), true);
  assert.equal(feelingAllowed(c, 'concern', 1000 + COOLDOWN_SAME_MS), true);
});
test('feelings: reduced motion still kills every new animation class', () => {
  const css = readFileSync(root + 'fx/hoot-motion.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\[class\*="hr-"\][^}]*animation: none !important/);
});
