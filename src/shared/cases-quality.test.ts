import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

type C = { id: string; scenario: string; evidence: Array<{ title: string; text: string }>; options: Array<{ id: string; text: string }>; answer: string; explanation: string };
const CASES = JSON.parse(readFileSync(fileURLToPath(new URL('./cases.json', import.meta.url)), 'utf8')) as C[];
const norm = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();

test('no case quotes the answer saying in its scenario or evidence', () => {
  for (const c of CASES) {
    const ans = norm(c.options.find((o) => o.id === c.answer)!.text);
    const hay = norm(c.scenario + ' ' + c.evidence.map((e) => e.text).join(' '));
    assert.ok(!hay.includes(ans), `${c.id} leaks the answer text`);
    const aw = new Set(ans.split(' ').filter((w) => w.length > 3));
    for (const e of c.evidence) {
      const ew = norm(e.text).split(' ');
      const overlap = ew.filter((w) => aw.has(w)).length / Math.max(1, aw.size);
      assert.ok(overlap < 0.75, `${c.id} evidence "${e.title}" nearly repeats the answer (${overlap.toFixed(2)})`);
    }
  }
});

test('every quoted saying in an explanation is one of that case\'s own options', () => {
  for (const c of CASES) {
    const opts = c.options.map((o) => norm(o.text));
    for (const m of c.explanation.matchAll(/"([^"]+)"/g)) {
      const q = norm(m[1]!);
      assert.ok(opts.some((o) => o.includes(q) || q.includes(o)), `${c.id} explanation quotes "${m[1]}" which is not an option`);
    }
  }
});

test('explanations name the answer and do not use em dashes', () => {
  for (const c of CASES) {
    assert.ok(!/\u2014/.test(c.explanation + c.scenario), c.id);
    assert.ok(c.explanation.length > 120, `${c.id} explanation too thin`);
    assert.equal(c.options.filter((o) => o.id === c.answer).length, 1, c.id);
  }
});
