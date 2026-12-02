import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  achievementViews, allSealsFound, endingE5For, evaluateHootAchievements, FINALE_CASE_ID,
  HINT_IDS, HOOT_ACHIEVEMENTS, isEndingE5Available, PUPIL_HINT_ID, SEAL_IDS,
} from './achievements.ts';
import { migrateCampaign } from '../../../shared/campaign-types.ts';
import type { CampaignProgress } from '../../../shared/campaign-types.ts';
import type { HootState } from '../../../shared/hoot-types.ts';
import { collectionProgress, e5ArtSrc, LOCKED_TITLE, tileText } from '../../../client/hoot/model.ts';

const AT = '2026-12-02T00:00:00.000Z';
const hoot = (over: Partial<HootState> = {}): HootState => ({ seenHints: [], choice: null, achievements: [], ...over });
const campaign = (over: { flags?: Record<string, boolean>; solved?: Record<string, boolean>; endingSeen?: string | null } = {}): CampaignProgress =>
  migrateCampaign({
    flags: over.flags ?? {},
    solved: Object.fromEntries(Object.entries(over.solved ?? {}).map(([id, ok]) => [id, { correct: ok, correctReason: ok, at: AT }])),
    endingSeen: over.endingSeen ?? null,
  });
const SEAL_FLAGS = Object.fromEntries(SEAL_IDS.map((s) => [s, true]));

test('content shape: 6 unique achievements, 14 unique hints, E5 variants cover the three hoot_path flags', () => {
  assert.equal(HOOT_ACHIEVEMENTS.length, 6);
  assert.equal(new Set(HOOT_ACHIEVEMENTS.map((a) => a.id)).size, 6);
  assert.equal(HINT_IDS.length, 14);
  assert.equal(new Set(HINT_IDS).size, 14);
  assert.equal(SEAL_IDS.length, 8);
  assert.ok(SEAL_IDS.includes('seal_8'));
  assert.equal(PUPIL_HINT_ID, 'mystery-s1-03:intro');
});

test('achievement names and flavor never name Thorne (he is named only by the finale solution)', () => {
  for (const a of HOOT_ACHIEVEMENTS) {
    assert.ok(!/thorne/i.test(a.name), a.id);
    assert.ok(!/thorne/i.test(a.flavor), a.id);
  }
  const e5 = endingE5For(hoot({ choice: 'hoot_stay' }));
  assert.ok(e5 && !/thorne/i.test(e5.text) && !/thorne/i.test(e5.variantLine));
});

test('plain-words: all 14 hints seen unskipped', () => {
  const all = hoot({ seenHints: [...HINT_IDS] });
  const r = evaluateHootAchievements(all, campaign());
  assert.deepEqual(r.unlocked.map((a) => a.id), ['plain-words']);
  assert.ok(r.state.achievements.includes('plain-words'));
  // A skipped hint is never recorded, so 13 of 14 earns nothing.
  const almost = hoot({ seenHints: HINT_IDS.slice(1) });
  assert.deepEqual(evaluateHootAchievements(almost, campaign()).unlocked, []);
  // Duplicate recordings do not substitute for a missed line.
  const dupes = hoot({ seenHints: [...HINT_IDS.slice(1), HINT_IDS[1]!] });
  assert.deepEqual(evaluateHootAchievements(dupes, campaign()).unlocked, []);
});

test("the-pupils-name: replay hearing of the case 3 intro after case 7, trigger only", () => {
  const afterCase7 = campaign({ solved: { 'mystery-s1-07': true } });
  const reheard = hoot({ seenHints: [PUPIL_HINT_ID, PUPIL_HINT_ID] });
  const r = evaluateHootAchievements(reheard, afterCase7, { kind: 'hint-seen', id: PUPIL_HINT_ID });
  assert.deepEqual(r.unlocked.map((a) => a.id), ['the-pupils-name']);
  assert.equal(r.unlocked[0]!.name, "The Pupil's Name");
  // The first hearing (case 3, before case 7) earns nothing.
  const firstHearing = hoot({ seenHints: [PUPIL_HINT_ID] });
  assert.deepEqual(evaluateHootAchievements(firstHearing, campaign(), { kind: 'hint-seen', id: PUPIL_HINT_ID }).unlocked, []);
  // A replay before case 7 is finished earns nothing.
  assert.deepEqual(evaluateHootAchievements(reheard, campaign(), { kind: 'hint-seen', id: PUPIL_HINT_ID }).unlocked, []);
  // A snapshot never grants it: it cannot tell when the second hearing happened.
  assert.deepEqual(evaluateHootAchievements(reheard, afterCase7).unlocked, []);
  // A different hint's replay does not count.
  const other = hoot({ seenHints: [PUPIL_HINT_ID, 'mystery-s1-02:intro', 'mystery-s1-02:intro'] });
  assert.deepEqual(evaluateHootAchievements(other, afterCase7, { kind: 'hint-seen', id: 'mystery-s1-02:intro' }).unlocked, []);
});

test('second-perch: hoot_stay at the confession', () => {
  const r = evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), campaign(), { kind: 'choice-made' });
  assert.deepEqual(r.unlocked.map((a) => a.id), ['second-perch']);
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_time' }), campaign(), { kind: 'choice-made' }).unlocked, []);
});

test('time-is-a-gentleman: hoot_time plus the correct finale verdict', () => {
  const fin = campaign({ solved: { [FINALE_CASE_ID]: true } });
  const r = evaluateHootAchievements(hoot({ choice: 'hoot_time' }), fin);
  assert.deepEqual(r.unlocked.map((a) => a.id), ['time-is-a-gentleman']);
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_time' }), campaign()).unlocked, []);
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), fin).unlocked.map((a) => a.id), ['second-perch']);
});

test("a-friends-eye: all 8 seals (seal_8 included) plus hoot_stay", () => {
  const eight = campaign({ flags: { ...SEAL_FLAGS } });
  const r = evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), eight);
  assert.ok(r.unlocked.some((a) => a.id === 'a-friends-eye'));
  // The palace gate's 4-of-7 is not enough, and 7 seals without seal_8 is not enough.
  const gateOnly = campaign({ flags: { seal_1: true, seal_2: true, seal_3: true, seal_4: true, palace_open: true } });
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), gateOnly).unlocked.filter((a) => a.id === 'a-friends-eye'), []);
  const noSeal8 = campaign({ flags: { ...SEAL_FLAGS, seal_8: false } });
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), noSeal8).unlocked.filter((a) => a.id === 'a-friends-eye'), []);
  // The right flags with a different choice do not earn it.
  assert.deepEqual(evaluateHootAchievements(hoot({ choice: 'hoot_part' }), eight).unlocked, []);
  assert.equal(allSealsFound(eight), true);
  assert.equal(allSealsFound(noSeal8), false);
});

test('no-fond-verdicts: correct finale verdict on the first attempt, trigger only', () => {
  const r = evaluateHootAchievements(hoot(), campaign(), { kind: 'finale-correct', firstAttempt: true });
  assert.deepEqual(r.unlocked.map((a) => a.id), ['no-fond-verdicts']);
  assert.deepEqual(evaluateHootAchievements(hoot(), campaign(), { kind: 'finale-correct', firstAttempt: false }).unlocked, []);
  assert.deepEqual(evaluateHootAchievements(hoot(), campaign()).unlocked, []);
});

test('evaluation is idempotent and accumulates without duplicates', () => {
  const one = evaluateHootAchievements(hoot({ choice: 'hoot_stay' }), campaign(), { kind: 'choice-made' });
  const two = evaluateHootAchievements(one.state, campaign({ flags: { ...SEAL_FLAGS } }));
  assert.deepEqual(two.unlocked.map((a) => a.id), ['a-friends-eye']);
  const three = evaluateHootAchievements(two.state, campaign({ flags: { ...SEAL_FLAGS } }));
  assert.deepEqual(three.unlocked, []);
  assert.equal(three.state, two.state, 'no new unlock returns the same state reference');
  assert.deepEqual(three.state.achievements.sort(), ['a-friends-eye', 'second-perch']);
});

test('achievementViews hides names and flavor until unlocked', () => {
  const views = achievementViews(['plain-words']);
  assert.equal(views.length, 6);
  const plain = views.find((v) => v.id === 'plain-words')!;
  assert.deepEqual(plain, { id: 'plain-words', unlocked: true, name: 'Plain Words', flavor: "A guide's small print, read in full." });
  const locked = views.filter((v) => !v.unlocked);
  assert.equal(locked.length, 5);
  for (const v of locked) {
    assert.match(v.id, /^locked-\d+$/, 'locked ids must be opaque');
    assert.ok(!('name' in v), 'no locked name reaches the client');
    assert.ok(!('flavor' in v), 'no locked flavor reaches the client');
  }
  assert.ok(!views.some((v) => v.id === 'the-pupils-name'), "The Pupil's Name id must not leak while locked");
});

test('E5 availability: E1-E4 seen, all 8 seals and a hoot_path choice are each required', () => {
  const fin = campaign({ flags: { ...SEAL_FLAGS }, solved: { [FINALE_CASE_ID]: true }, endingSeen: 'E2' });
  const chosen = hoot({ choice: 'hoot_time' });
  assert.equal(isEndingE5Available(chosen, fin), true);
  assert.equal(isEndingE5Available(hoot(), fin), false, 'choice required');
  assert.equal(isEndingE5Available(chosen, campaign({ flags: { ...SEAL_FLAGS }, solved: { [FINALE_CASE_ID]: true } })), false, 'an ending required');
  assert.equal(isEndingE5Available(chosen, campaign({ flags: { ...SEAL_FLAGS, seal_8: false }, solved: { [FINALE_CASE_ID]: true }, endingSeen: 'E4' })), false, 'seal_8 required');
  assert.equal(isEndingE5Available(chosen, campaign({ flags: { ...SEAL_FLAGS }, solved: { [FINALE_CASE_ID]: true }, endingSeen: 'E9' })), false, 'only E1-E4 count');
});

test('endingE5For: variants keyed by the chosen flag; unknown or missing choice yields null', () => {
  const stay = endingE5For(hoot({ choice: 'hoot_stay' }));
  assert.equal(stay?.variant, 'hoot_stay');
  assert.match(stay!.variantLine, /work, wherever you would have me perch/);
  const time = endingE5For(hoot({ choice: 'hoot_time' }));
  assert.match(time!.variantLine, /pages are patient/);
  const part = endingE5For(hoot({ choice: 'hoot_part' }));
  assert.match(part!.variantLine, /Book rests where Hoot keeps it/);
  assert.equal(new Set([stay!.variantLine, time!.variantLine, part!.variantLine]).size, 3);
  assert.equal(endingE5For(hoot()), null);
  assert.equal(endingE5For(hoot({ choice: 'hoot_bogus' })), null);
});

test('client model: locked tiles never leak a name; unlocked tiles show name and flavor', () => {
  const locked = tileText({ id: 'the-pupils-name', unlocked: false });
  assert.equal(locked.title, LOCKED_TITLE);
  assert.ok(!/pupil/i.test(locked.title + locked.text));
  const open = tileText({ id: 'plain-words', unlocked: true, name: 'Plain Words', flavor: 'A guide\'s small print, read in full.' });
  assert.equal(open.title, 'Plain Words');
  assert.deepEqual(collectionProgress([
    { id: 'a', unlocked: false },
    { id: 'b', unlocked: true, name: 'B', flavor: 'b' },
  ]), { unlocked: 1, total: 2 });
});

test('client model: E5 art comes only from public/hoot and varies by choice', () => {
  assert.equal(e5ArtSrc('hoot_stay'), 'hoot/hoot_smile.webp');
  assert.equal(e5ArtSrc('hoot_time'), 'hoot/hoot_resolute.webp');
  assert.equal(e5ArtSrc('hoot_part'), 'hoot/hoot_sad.webp');
  assert.equal(e5ArtSrc('hoot_bogus'), 'hoot/hoot_resolute.webp');
});
