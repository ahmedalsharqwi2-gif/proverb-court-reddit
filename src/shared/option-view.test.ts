import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthNote, splitProverb } from './option-view.ts';
import cases from './cases.json' with { type: 'json' };

test('monthNote keeps the month window and drops the country', () => {
  assert.equal(monthNote('Egypt (Coptic calendar lore). Month of Babah: about 11 Oct to 9 Nov'), 'Month of Babah: about 11 Oct to 9 Nov');
  assert.equal(monthNote('Scotland'), null);
});

test('splitProverb separates Arabic from its English translation', () => {
  const r = splitProverb('بابة خش واقفل الدرابة - "In Babah, go inside and close up against the cold."');
  assert.equal(r?.ar, 'بابة خش واقفل الدرابة');
  assert.equal(r?.en, 'In Babah, go inside and close up against the cold.');
  assert.equal(splitProverb('Whae doffs his coat on winter\'s day will gladly put it on in May.'), null);
});

test('every Arabic daily option splits cleanly (nothing lost, nothing left over)', () => {
  for (const c of cases as Array<{ id: string; options: Array<{ text: string }> }>) for (const o of c.options) {
    if (!/[\u0600-\u06FF]/.test(o.text)) continue;
    const s = splitProverb(o.text);
    assert.ok(s, `${c.id}: ${o.text}`);
    assert.ok(!/[\u0600-\u06FF]/.test(s!.en), `${c.id}: Arabic left in the English part`);
  }
});

test('no pre-answer note names a country', () => {
  for (const c of cases as Array<{ options: Array<{ origin: string }> }>) for (const o of c.options) {
    const n = monthNote(o.origin);
    if (n) assert.ok(!/Egypt|Scotland|France|Spain|Italy|Germany|China/.test(n), n);
  }
});
