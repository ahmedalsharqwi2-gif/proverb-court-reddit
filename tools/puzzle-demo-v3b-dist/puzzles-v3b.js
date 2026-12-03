/**
 * V3 puzzles for cases 3, 5 and 6. Pure TypeScript, no DOM, no I/O.
 * Full specs (with answers) live server-side in src/server/mystery/puzzles-v3/*.json and are
 * registered once with setSpecs(). The client only ever sees publicSpec(key).
 */
import { hash32 } from './puzzles.js';

                                                
                                                                        
                                                                                

                                                                                                                
                                 
                                                                        
                                                                    
  
                                                                                                                           
                                  
                                                                                 
                                                                  
  
                                                        

                                                                                                       
                                                                                                                   
                                                                                                     
                                                                

                                                                
                                 
                                                                   

let SPECS                                    = {};
/** Server calls this once at startup with the three parsed key files. */
export function setSpecs(s                          )       { SPECS = { ...s }; }
const KEYS           = ['docs', 'marks', 'seals'];
export const isKey = (k         )              => typeof k === 'string' && (KEYS            ).includes(k);

export function finding(key        )                 { const s = SPECS[key]; return s ? { ...s.finding } : null; }

function shuffled                          (items     , seed        , solved          )      {
  let t = hash32(seed);
  const rnd = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const a = items.map((x) => ({ ...x }));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j] , a[i] ]; }
  if (a.length > 1 && a.every((x, i) => x.id === solved[i])) a.push(a.shift() );
  return a;
}

/** What the client may see. No answers, no plaintext, no findings. Returns null for an unknown or unloaded key. */
export function publicSpec(key         )                    {
  if (!isKey(key)) return null;
  const s = SPECS[key];
  if (!s) return null;
  const base = { key, title: s.title, prompt: s.prompt, hints: [...s.hints] };
  if (key === 'docs') {
    const d = s            ;
    return { ...base, key, fragments: shuffled(d.fragments, `docs|${d.caseId}`, d.answerOrder), pasted: d.pasted.map((p) => ({ ...p })) };
  }
  if (key === 'marks') {
    const m = s             ;
    return { ...base, key, table: { ...m.table }, groups: m.groups.map((g) => [...g]) };
  }
  const x = s             ;
  return { ...base, key, rows: x.rows.map((r) => ({ ...r })), options: x.options.map((o) => ({ ...o })) };
}

const bad = (message        )            => ({ correct: false, message });
const intList = (v         , n        )                  =>
  Array.isArray(v) && v.every((i) => Number.isInteger(i) && i >= 0 && i < n) ? [...new Set(v            )].sort((a, b) => a - b) : null;
const sameList = (a          , b          ) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Pure. Malformed input never throws; it returns { correct: false }. */
export function check(key         , answer         )            {
  if (!isKey(key)) return bad('Unknown puzzle.');
  const s = SPECS[key];
  if (!s) return bad('Puzzle not available.');
  const ok = ()            => ({ correct: true, message: 'That holds up.', detail: s.finding.detail });
  if (key === 'docs') {
    const d = s            ;
    const a = answer                              ;
    if (!a || typeof a !== 'object' || !Array.isArray(a.order) || !a.order.every((x) => typeof x === 'string')) return bad('Send the pieces in order and the parts you marked.');
    const alt = intList(a.altered, d.pasted.length);
    if (!alt) return bad('Send the pieces in order and the parts you marked.');
    const orderOk = a.order.length === d.answerOrder.length && a.order.every((x, i) => x === d.answerOrder[i]);
    const altOk = sameList(alt, [...d.altered].sort((x, y) => x - y));
    if (orderOk && altOk) return ok();
    if (!orderOk) return bad('The pieces do not read as one sentence yet.');
    return bad('The pieces read right. Some marked parts are wrong, or some changed parts are missed.');
  }
  if (key === 'marks') {
    const m = s             ;
    if (typeof answer !== 'string' || answer.length > 200) return bad('Type the decoded words.');
    const norm = answer.trim().replace(/\s+/g, ' ').toUpperCase();
    const want = m.plaintext.toUpperCase();
    if (norm === want) return ok();
    const w = norm.split(' '), t = want.split(' ');
    const right = t.filter((x, i) => w[i] === x).length;
    return bad(`${right} of ${t.length} words match the signs.`);
  }
  const x = s             ;
  const a = answer                               ;
  if (!a || typeof a !== 'object' || typeof a.disturbed !== 'string') return bad('Mark the lines and pick one.');
  const dif = intList(a.differs, x.rows.length);
  if (!dif) return bad('Mark the lines and pick one.');
  const difOk = sameList(dif, [...x.differs].sort((p, q) => p - q));
  const disOk = a.disturbed === x.disturbed;
  if (difOk && disOk) return ok();
  if (!difOk) return bad('Some marked lines are wrong, or some mismatches are missed.');
  return bad('The lines are right. Look again at which one was disturbed.');
}
