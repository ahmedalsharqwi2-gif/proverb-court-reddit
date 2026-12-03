import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The right reason must not be spotted by length alone. v0.1.4 had it 2.2x longer than the wrong ones on average
// (and the longest in 110 of 110 cases). These bounds keep the lengths close.
const dir = fileURLToPath(new URL('./cases/', import.meta.url));
type C = { id: string; reasons: Array<{ id: string; text: string }>; solution: { reasonId: string } };
const campaignDir = fileURLToPath(new URL('./campaign/', import.meta.url));
const { MERCHANT_CHEST } = await import('./merchant-chest.ts');
const cases: C[] = [
  MERCHANT_CHEST as C,
  ...readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')) as C),
  ...readdirSync(campaignDir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(campaignDir + f, 'utf8'))).filter((c): c is C => Array.isArray((c as C).reasons) && Boolean((c as C).solution)),
];

const ratio = (c: C): number => {
  const right = c.reasons.find((r) => r.id === c.solution.reasonId)!.text.length;
  const wrong = c.reasons.filter((r) => r.id !== c.solution.reasonId).map((r) => r.text.length);
  return right / (wrong.reduce((a, b) => a + b, 0) / wrong.length);
};

test('right reason is never more than 2.1x the average wrong reason', () => {
  for (const c of cases) assert.ok(ratio(c) <= 2.1, `${c.id} ratio ${ratio(c).toFixed(2)}`);
});

test('on average the right reason is within 1.15x of the wrong ones', () => {
  const mean = cases.reduce((a, c) => a + ratio(c), 0) / cases.length;
  assert.ok(mean <= 1.15, `mean ratio ${mean.toFixed(2)}`);
});

test('no wrong reason is a stub under 60 characters', () => {
  for (const c of cases) for (const r of c.reasons) if (r.id !== c.solution.reasonId) assert.ok(r.text.length >= 60, `${c.id}/${r.id} is ${r.text.length} chars`);
});

test('the right reason is never the strictly longest option', () => {
  for (const c of cases) {
    const right = c.reasons.find((r) => r.id === c.solution.reasonId)!.text.length;
    const maxWrong = Math.max(...c.reasons.filter((r) => r.id !== c.solution.reasonId).map((r) => r.text.length));
    assert.ok(right <= maxWrong, `${c.id} right reason ${right} > max wrong ${maxWrong}`);
  }
});
