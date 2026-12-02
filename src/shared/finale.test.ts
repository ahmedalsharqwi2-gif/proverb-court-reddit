import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFinaleBeats } from './finale.ts';

const base = { explanation: 'One.\nTwo.\nThree.', genuineContradictions: ['A clash.'], truth: 'He did it. He hid it. Marr refused. Halloway audited. Pryce stamped.', verdictText: 'Thorne did it', proverb: { ar: 'x', en: 'Truth stays on top.' }, learned: 'Follow the purse.' };

test('beats keep order and end with learned', () => {
  const b = buildFinaleBeats(base);
  assert.deepEqual(b.map((x) => x.kind), ['rise', 'rise', 'rise', 'clash', 'truth', 'truth', 'truth', 'verdict', 'proverb', 'learned']);
  assert.equal(b[0]!.label, 'The surfacing');
});
test('no learned line means no learned beat; text is unchanged', () => {
  const b = buildFinaleBeats({ ...base, learned: undefined });
  assert.equal(b.at(-1)!.kind, 'proverb');
  assert.equal(b.find((x) => x.kind === 'truth')!.text, 'He did it. He hid it.');
});
test('truth beats capped at 4', () => {
  const b = buildFinaleBeats({ ...base, truth: Array.from({ length: 20 }, (_, i) => `S${i}.`).join(' ') });
  assert.equal(b.filter((x) => x.kind === 'truth').length, 4);
});
