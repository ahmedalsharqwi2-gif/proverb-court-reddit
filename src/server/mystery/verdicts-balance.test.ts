import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The right verdict must not be spotted by length alone (v0.1.5 audit: it was longest in 61 of 110 cases, 2.05x worst).
const dir = fileURLToPath(new URL('./cases/', import.meta.url));
type C = { id: string; verdicts: Array<{ id: string; text: string }>; solution: { verdictId: string } };
const cases = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(dir + f, 'utf8')) as C);
const ratio = (c: C): number => {
  const right = c.verdicts.find((v) => v.id === c.solution.verdictId)!.text.length;
  const wrong = c.verdicts.filter((v) => v.id !== c.solution.verdictId).map((v) => v.text.length);
  return right / (wrong.reduce((a, b) => a + b, 0) / wrong.length);
};

test('right verdict is never more than 1.7x the average wrong verdict', () => {
  for (const c of cases) assert.ok(ratio(c) <= 1.7, `${c.id} ratio ${ratio(c).toFixed(2)}`);
});
test('on average the right verdict is within 1.3x of the wrong ones', () => {
  const mean = cases.reduce((a, c) => a + ratio(c), 0) / cases.length;
  assert.ok(mean <= 1.3, `mean ratio ${mean.toFixed(2)}`);
});
test('the right verdict is the longest in at most 45% of cases (chance is about 25-30%)', () => {
  const n = cases.filter((c) => { const r = c.verdicts.find((v) => v.id === c.solution.verdictId)!.text.length; return c.verdicts.every((v) => v.text.length <= r); }).length;
  assert.ok(n / cases.length <= 0.45, `${n}/${cases.length}`);
});
