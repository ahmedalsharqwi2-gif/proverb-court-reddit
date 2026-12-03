import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Fairness guards against length tells (v0.1.5, after external audit).
// The correct reason must not be findable by length: all four options sit in a tight band
// (chars and words), no two-long/two-short bimodal split survives, and the correct reason's
// length rank is spread across ranks 1-4 instead of clustering on "always longest" or
// "never longest". Reported to the auditor as: strictly longest N, tied-top M.
const dir = fileURLToPath(new URL('./cases/', import.meta.url));
type C = { id: string; reasons: Array<{ id: string; text: string }>; solution: { reasonId: string } };
const campaignDir = fileURLToPath(new URL('./campaign/', import.meta.url));
const { MERCHANT_CHEST } = await import('./merchant-chest.ts');
const cases: C[] = [
  MERCHANT_CHEST as C,
  ...readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')) as C),
  ...readdirSync(campaignDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(campaignDir + f, 'utf8'))).filter((c): c is C => Array.isArray((c as C).reasons) && Boolean((c as C).solution)),
];

const lens = (c: C): number[] => c.reasons.map((r) => r.text.length);
const words = (c: C): number[] => c.reasons.map((r) => r.text.trim().split(/\s+/).length);
const correctLen = (c: C): number => c.reasons.find((r) => r.id === c.solution.reasonId)!.text.length;

test('all four options stay within a 1.18x character band per case', () => {
  for (const c of cases) {
    const l = lens(c);
    const band = Math.max(...l) / Math.min(...l);
    assert.ok(band <= 1.18, `${c.id} char band ${band.toFixed(2)} (${l.join('/')})`);
  }
});

test('all four options stay within a 1.3x word band per case', () => {
  for (const c of cases) {
    const w = words(c);
    const band = Math.max(...w) / Math.min(...w);
    assert.ok(band <= 1.3, `${c.id} word band ${band.toFixed(2)} (${w.join('/')})`);
  }
});

test('no bimodal two-long/two-short split: max adjacent sorted gap <= 10% of case max', () => {
  for (const c of cases) {
    const l = lens(c).sort((a, b) => a - b);
    const max = l[l.length - 1]!;
    let worst = 0;
    for (let i = 1; i < l.length; i++) worst = Math.max(worst, (l[i]! - l[i - 1]!) / max);
    assert.ok(worst <= 0.1, `${c.id} adjacent gap ${(worst * 100).toFixed(0)}% (${l.join('/')})`);
  }
});

test('correct reason length rank is spread across ranks 1-4 (each 15-40%)', () => {
  const ranks = [0, 0, 0, 0];
  for (const c of cases) {
    const cl = correctLen(c);
    const rank = lens(c).filter((l) => l > cl).length; // 0..3
    ranks[rank]!++;
  }
  const n = cases.length;
  ranks.forEach((count, i) => {
    const pct = count / n;
    assert.ok(pct >= 0.15 && pct <= 0.4, `rank ${i + 1} holds ${count}/${n} (${(pct * 100).toFixed(0)}%)`);
  });
});

test('strictly-longest correct share stays in the 15-35% band (no length signal either way)', () => {
  let strictlyLongest = 0;
  for (const c of cases) {
    const cl = correctLen(c);
    if (lens(c).filter((l) => l >= cl).length === 1) strictlyLongest++;
  }
  const pct = strictlyLongest / cases.length;
  assert.ok(pct >= 0.15 && pct <= 0.35, `strictly longest ${strictlyLongest}/${cases.length} (${(pct * 100).toFixed(0)}%)`);
});

test('mean correct-reason length rank stays in 2.2-2.8 (auditor distribution guard)', () => {
  let sum = 0;
  for (const c of cases) {
    const cl = correctLen(c);
    sum += 1 + lens(c).filter((l) => l > cl).length;
  }
  const mean = sum / cases.length;
  assert.ok(mean >= 2.2 && mean <= 2.8, `mean correct rank ${mean.toFixed(2)}`);
});

test('no wrong reason is a stub under 60 characters', () => {
  for (const c of cases) for (const r of c.reasons) if (r.id !== c.solution.reasonId) assert.ok(r.text.length >= 60, `${c.id}/${r.id} is ${r.text.length} chars`);
});
