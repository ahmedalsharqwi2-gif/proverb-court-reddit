import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collectionSummary, newlyUnlocked, tileModel, LOCKED_TEXT, LOCKED_TITLE } from '../client/hoot/model.ts';
import type { HootAchievementView } from '../client/hoot/model.ts';
import { HOOT_ACHIEVEMENTS, achievementViews, evaluateHootAchievements } from '../server/mystery/hoot/achievements.ts';
import { lensMore, lensToggle, lensView } from '../client/lens-model.ts';
import { MASTERY_HELP, chapterProgress, itemAria, pageStateLabel } from '../client/book/model.ts';
import { achievementProgress, ACHIEVEMENTS } from './progress.ts';
import { CAMPAIGN_CASES } from '../server/mystery/campaign.ts';
import { toPublic, validateCase } from '../server/mystery/engine.ts';
import type { HootState } from './hoot-types.ts';
import type { CampaignProgress } from './campaign-types.ts';

const client = fileURLToPath(new URL('../client/', import.meta.url));
const read = (p: string) => readFileSync(client + p, 'utf8');

/* ---------- achievements: locked vs unlocked, hidden requirements ---------- */
test('locked tiles say Locked in words, unlocked say Unlocked, and the two never look the same', () => {
  const views = achievementViews(['second-perch']);
  const tiles = views.map((v, i) => tileModel(v, i, views.length));
  const un = tiles.filter((t) => t.state === 'unlocked'); const lo = tiles.filter((t) => t.state === 'locked');
  assert.equal(un.length, 1); assert.equal(lo.length, 5);
  assert.equal(un[0]!.badge, 'Unlocked'); assert.ok(lo.every((t) => t.badge === 'Locked' && t.aria.startsWith('Locked, ')));
  assert.ok(un[0]!.aria.startsWith('Unlocked, ') && un[0]!.aria.includes('Second Perch'));
  assert.notEqual(un[0]!.mark, lo[0]!.mark);
});
test('hidden requirements: nothing a locked tile (or its payload) shows reveals a name, flavor, condition or real id', () => {
  const views = achievementViews([]);
  const tiles = views.map((v, i) => tileModel(v, i, views.length));
  const shown = JSON.stringify([views, tiles]).toLowerCase();
  for (const a of HOOT_ACHIEVEMENTS) {
    for (const secret of [a.id, a.name, a.flavor, a.condition]) assert.ok(!shown.includes(secret.toLowerCase()), `leaked: ${secret}`);
  }
  assert.ok(!shown.includes('pupil'));
  assert.ok(tiles.every((t) => t.title === LOCKED_TITLE && t.text === LOCKED_TEXT));
  assert.ok(!/seal|hint|case \d|hoot_/i.test(JSON.stringify(tiles)));
});
test('collection summary counts only how many are uncovered, never which', () => {
  const v = achievementViews(['plain-words', 'second-perch']);
  assert.deepEqual(collectionSummary(v), { text: '2 of 6 uncovered', hidden: '4 still hidden', percent: 33 });
  assert.equal(collectionSummary(achievementViews(HOOT_ACHIEVEMENTS.map((a) => a.id))).hidden, 'Every secret is uncovered.');
  assert.equal(collectionSummary([]).percent, 0);
});
test('unlock animation targets exactly the tiles that flipped from locked to unlocked', () => {
  const before = achievementViews(['plain-words']); const after = achievementViews(['plain-words', 'second-perch']);
  assert.deepEqual(newlyUnlocked(before, after), [2]);
  assert.deepEqual(newlyUnlocked(after, after), []);       // a re-render with no change animates nothing
  assert.deepEqual(newlyUnlocked([], after), []);          // first mount never animates
});
const emptyHoot: HootState = { seenHints: [], choice: null, achievements: [] };
const noCampaign = { solved: {}, flags: {}, notesOpened: [], endingSeen: null } as unknown as CampaignProgress;
test('persistence: unlocked achievements survive a store round trip and are not granted twice', () => {
  const first = evaluateHootAchievements({ ...emptyHoot, choice: 'hoot_stay' }, noCampaign, { kind: 'choice-made' });
  assert.deepEqual(first.unlocked.map((a) => a.id), ['second-perch']);
  const reloaded = JSON.parse(JSON.stringify(first.state)) as HootState;       // what store.ts does through redis
  assert.deepEqual(achievementViews(reloaded.achievements), achievementViews(first.state.achievements));
  const again = evaluateHootAchievements(reloaded, noCampaign, { kind: 'snapshot' });
  assert.equal(again.unlocked.length, 0); assert.equal(again.state, reloaded);
  assert.deepEqual(reloaded.achievements, ['second-perch']);
});
test('achievement tile order is stable, so a locked slot keeps its place when it unlocks', () => {
  assert.deepEqual(achievementViews([]).map((v) => v.id), ['locked-1', 'locked-2', 'locked-3', 'locked-4', 'locked-5', 'locked-6']);
  const v = achievementViews(['time-is-a-gentleman']);
  assert.equal(v[3]!.unlocked, true);
});
test('achievements UI source: list semantics, progressbar, live region, keyboard-dismissable toast, reduced-motion safe unlock', () => {
  const ts = read('hoot/achievements.ts'); const css = read('hoot/achievements.css');
  assert.match(ts, /h\('ul', 'hoot-ach-grid'\)/); assert.match(ts, /role|setAttribute\('role', 'progressbar'\)/); assert.match(ts, /aria-valuenow/);
  assert.match(ts, /aria-live/); assert.match(ts, /e\.key === 'Enter'/); assert.match(ts, /tabIndex = 0/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)[\s\S]*hoot-unlock/);
  assert.ok(!/animation:[^;]*hoot-unlock[\s\S]*?\n\}\s*\n\.hoot/.test(css.split('prefers-reduced-motion: no-preference')[0]!), 'unlock animation only inside no-preference');
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*transition: none/);
});

/* ---------- contrast ---------- */
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
test('contrast: every text/background pair used by the achievement, book and lens screens is at least 4.5:1', () => {
  const pairs: Array<[string, string, string]> = [
    ['unlocked tile ink', '#2b1a10', '#f1dfb2'], ['unlocked name', '#7a1f45', '#f1dfb2'], ['unlocked flavor', '#4a3624', '#f1dfb2'],
    ['unlocked badge', '#fff3d6', '#7a1f45'], ['locked tile', '#fff3d6', '#26101a'], ['locked badge', '#f3d9ae', '#26101a'],
    ['panel title', '#f2d27a', '#3a1626'], ['panel progress', '#fff3d6', '#3a1626'], ['panel hidden count', '#f3d9ae', '#3a1626'],
    ['profile locked row', '#2b1a10', '#e9d9ae'], ['profile locked small', '#4a3624', '#e9d9ae'], ['profile locked state', '#3d2a1a', '#e9d9ae'],
    ['profile earned state', '#fff3d6', '#7a1f45'], ['profile count', '#4a3624', '#fff3d6'],
    ['book missing row', '#3d2a1a', '#ecdbb0'], ['book missing icon', '#fff3d6', '#5a4430'], ['book note', '#3d2a1a', '#fff3d6'],
    ['book seal', '#fff3d6', '#7a1f45'], ['book mastery help', '#4a3624', '#fff3d6'], ['book chapter', '#4a3624', '#fff3d6'], ['book head', '#fff3d6', '#3a1626'],
    ['lens card', '#2b1a10', '#fff3d6'], ['lens heading', '#7a1f45', '#fff3d6'], ['lens note', '#4a3624', '#fff3d6'],
  ];
  for (const [name, fg, bg] of pairs) assert.ok(ratio(fg, bg) >= 4.5, `${name} ${ratio(fg, bg).toFixed(2)}`);
});
test('contrast: the old low-contrast rules are gone', () => {
  assert.ok(!/\.ach\.locked \{ opacity/.test(read('styles.css')));
  assert.ok(!/hoot-ach-tile\.locked \{[^}]*opacity/.test(read('hoot/achievements.css')));
});

/* ---------- profile achievements ---------- */
test('profile achievements: progress shown only for countable goals, never for single events', () => {
  assert.deepEqual(achievementProgress('three-days', { played: 5, perfect: 0, streak: 2 }), { have: 2, need: 3 });
  assert.deepEqual(achievementProgress('three-days', { played: 5, perfect: 0, streak: 9 }), { have: 3, need: 3 });
  assert.deepEqual(achievementProgress('first-case', { played: 0, perfect: 0, streak: 0 }), { have: 0, need: 1 });
  assert.equal(achievementProgress('sharp-eye', { played: 1, perfect: 0, streak: 1 }), null);
  assert.equal(achievementProgress('economy', { played: 1, perfect: 0, streak: 1 }), null);
  assert.equal(ACHIEVEMENTS.length, 5);
});

/* ---------- wisdom lens ---------- */
const lens = { kind: 'a substituted record', text: 'Ask what it replaced.', step: 'Proverb meaning: x. Reasoning step: y.' };
test('lens: closed, then kind-of-trick, then how to apply it; hide resets', () => {
  assert.equal(lensView(undefined, 0), null);
  let st = 0 as 0 | 1 | 2;
  let v = lensView(lens, st)!; assert.equal(v.card, null); assert.equal(v.expanded, false); assert.equal(v.toggleLabel, 'Ask Hoot for a wisdom lens');
  st = lensToggle(st); v = lensView(lens, st)!;
  assert.equal(v.expanded, true); assert.equal(v.card!.step, null); assert.equal(v.moreLabel, 'Show me how to use it'); assert.equal(v.toggleLabel, 'Hide the wisdom lens');
  st = lensMore(st); v = lensView(lens, st)!;
  assert.equal(v.card!.step, lens.step); assert.equal(v.moreLabel, null); assert.match(v.card!.note, /not proof/);
  st = lensToggle(st); assert.equal(st, 0);
  assert.equal(lensMore(0), 0);                                 // cannot jump to the step while closed
  assert.equal(lensView({ kind: 'k', text: 't' }, 1)!.moreLabel, null); // no step, no second button
});
test('lens: every campaign lens has a step that applies the sourced meaning, names no one, and is public', () => {
  let n = 0;
  for (const [id, c] of Object.entries(CAMPAIGN_CASES)) {
    if (!c.lens || !id.startsWith('mystery-s1-')) continue;
    n++;
    assert.ok(c.lens.step && /^Proverb meaning: .+ Reasoning step: .+/.test(c.lens.step), id);
    assert.deepEqual(validateCase(c).filter((p) => p.includes('lens')), [], id);
    const low = c.lens.step.toLowerCase();
    for (const ch of c.characters) assert.ok(!low.includes(ch.name.toLowerCase()) && !low.includes(ch.name.split(' ')[0]!.toLowerCase()), `${id} names ${ch.name}`);
    assert.ok(!/\b(guilty|culprit|thief|forger|liar|did it)\b/.test(low), id);
    assert.equal(toPublic(c, undefined, 1).lens?.step, c.lens.step);
  }
  assert.equal(n, 6);
});
test('lens: a step that names a character fails validation', () => {
  const c = structuredClone(CAMPAIGN_CASES['mystery-s1-02']!);
  c.lens!.step = `Look at ${c.characters[0]!.name} first.`;
  assert.ok(validateCase(c).some((p) => p.includes('lens.step must not name a character')));
});
test('lens UI source: button wiring and a labelled region', () => {
  const ts = read('mystery.ts');
  assert.match(ts, /lensToggle\(lensStage\)/); assert.match(ts, /lensMore\(lensStage\)/); assert.match(ts, /aria-expanded/); assert.match(ts, /aria-controls/);
});

/* ---------- Book ---------- */
test('book: chapter progress, state words and aria never expose a missing page', () => {
  const pages = [{ status: 'recovered' as const }, { status: 'missing' as const }, { status: 'missing' as const }];
  assert.deepEqual(chapterProgress(pages), { recovered: 1, total: 3, label: '1 of 3 recovered', percent: 33 });
  assert.equal(chapterProgress([]).percent, 0);
  assert.equal(pageStateLabel(pages[0]!), 'Recovered'); assert.equal(pageStateLabel(pages[1]!), 'Missing');
  assert.equal(itemAria({ status: 'missing', title: 'SECRET TITLE' }, 'The Harbor'), 'Missing page in The Harbor');
  assert.equal(itemAria({ status: 'recovered', title: 'Time is a gentleman' }, 'x', 'Applied'), 'Time is a gentleman, recovered, Applied');
  assert.deepEqual(Object.keys(MASTERY_HELP), ['discovered', 'understood', 'applied']);
});
test('book UI source: per-chapter progressbar, state label and reduced-motion safe', () => {
  const ts = read('book/book.ts'); const css = read('book/book.css');
  assert.match(ts, /bk-chap-bar/); assert.match(ts, /aria-valuetext/); assert.match(ts, /pageStateLabel/); assert.match(ts, /bk-seal/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.bk-chap-fill \{ transition: none/);
});
