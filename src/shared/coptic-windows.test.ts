import { test } from 'node:test';
import assert from 'node:assert/strict';
import cases from './cases.json' with { type: 'json' };

// Reference windows (docs/provenance/COPTIC_MONTH_WINDOWS.md; Wikipedia "Coptic calendar" table).
const WINDOW: Record<string, string> = {
  Tout: '11 Sep to 10 Oct', Babah: '11 Oct to 9 Nov', Hathor: '10 Nov to 9 Dec', Kiahk: '10 Dec to 8 Jan',
  Touba: '9 Jan to 7 Feb', Amshir: '8 Feb to 9 Mar', Baramhat: '10 Mar to 8 Apr', Baramouda: '9 Apr to 8 May',
  Bashans: '9 May to 7 Jun', Baouna: '8 Jun to 7 Jul', Misra: '7 Aug to 5 Sep',
};

test('every Coptic month window in the daily cases matches the reference table and is marked approximate', () => {
  let n = 0;
  for (const c of cases as Array<{ id: string; options: Array<{ origin: string }> }>) for (const o of c.options) {
    const m = /^Egypt \(Coptic calendar lore\)\. Month of (\w+): about (.+)$/.exec(o.origin);
    if (!m) continue;
    n += 1;
    assert.equal(WINDOW[m[1]!], m[2], `${c.id}: ${o.origin}`);
  }
  assert.ok(n >= 10);
});
