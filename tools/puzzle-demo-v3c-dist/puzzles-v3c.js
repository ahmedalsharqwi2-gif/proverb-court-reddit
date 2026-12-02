/**
 * V3 puzzle for case 8: the conspiracy reconstruction board. Pure TypeScript, no DOM, no I/O.
 * The full spec (with each record's strand) lives server-side in src/server/mystery/puzzles-v3/board.json
 * and is registered once with setSpecs(). The client only ever sees publicSpec(key): the strand of each
 * record and the honest-record marks never leave the server.
 */
import { hash32 } from './puzzles.js';

                             
                                                                        
                                                                                 

                                                                   
                                                                                                                                       
                         
                                                                              
                                                          
  

                                                   
                                                                                                                      

/** Answer: { pin: { [cardId]: strandId } }. Records pinned to no question (honest records) are simply absent. */
                                                          

let SPEC                   = null;
/** Server calls this once at startup with the parsed key file. */
export function setSpecs(s                      )       { SPEC = s.board; }
export const isKey = (k         )              => k === 'board';

export function finding(key         )                 { return isKey(key) && SPEC ? { ...SPEC.finding } : null; }

function shuffled                          (items     , seed        )      {
  let t = hash32(seed);
  const rnd = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const a = items.map((x) => ({ ...x }));
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j] ] = [a[j] , a[i] ]; }
  return a;
}

/** What the client may see. No strands on the cards, no finding. Returns null for an unknown or unloaded key. */
export function publicSpec(key         )                     {
  if (!isKey(key) || !SPEC) return null;
  const s = SPEC;
  return {
    key: 'board', title: s.title, prompt: s.prompt, hints: [...s.hints],
    strands: s.strands.map((x) => ({ ...x })),
    cards: shuffled(s.cards, `board|${s.caseId}`).map(({ id, caseId, caseTitle, title, glance, text }) => ({ id, caseId, caseTitle, title, glance, text })),
  };
}

const bad = (message        , detail          )            => ({ correct: false, message, detail });
const isObj = (v         )                               => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Pure. Malformed input never throws; it returns { correct: false }. The full solution is never returned: a wrong answer names only the kind of mistake. */
export function check(key         , answer         , visible                      )            {
  if (!isKey(key)) return bad('Unknown puzzle.');
  const s = SPEC;
  if (!s) return bad('Puzzle not available.');
  const a = answer                               ;
  if (!a || !isObj(a) || !isObj(a.pin)) return bad('Pin records to the four questions, then lay the board.');
  const strandById = new Map(s.strands.map((x) => [x.id, x]));
  const shown = visible ? s.cards.filter((c) => visible.has(c.id)) : s.cards;
  const cardById = new Map(shown.map((c) => [c.id, c]));
  const entries = Object.entries(a.pin);
  if (entries.length > shown.length) return bad('Pin records to the four questions, then lay the board.');
  for (const [cid, sid] of entries) {
    if (!cardById.has(cid) || typeof sid !== 'string' || !strandById.has(sid)) return bad('Pin records to the four questions, then lay the board.');
  }
  const honest = entries.filter(([cid]) => cardById.get(cid) .strand === 'none');
  const misplaced = entries.filter(([cid, sid]) => cardById.get(cid) .strand !== 'none' && cardById.get(cid) .strand !== sid);
  const pinned = new Set(entries.map(([cid]) => cid));
  const missing = shown.filter((c) => c.strand !== 'none' && !pinned.has(c.id));
  const detail = { honest: honest.length, misplaced: misplaced.length, missing: missing.length };
  if (!honest.length && !misplaced.length && !missing.length) {
    return { correct: true, message: 'The board holds. The season reads as one plan.', detail: s.finding.detail };
  }
  if (honest.length) {
    return bad(honest.length === 1
      ? 'One pinned record is an honest record. It clears someone; it does not serve the plan.'
      : 'Some pinned records are honest records. They clear people; they do not serve the plan.', detail);
  }
  if (misplaced.length) {
    const [cid, sid] = misplaced[0] ;
    const from = strandById.get(sid) .label;
    const to = strandById.get(cardById.get(cid) .strand) .label;
    const one = `A record pinned under "${from}" really answers "${to}".`;
    return bad(misplaced.length === 1 ? one : `${one} ${misplaced.length} records in all sit under the wrong question.`, detail);
  }
  return bad(`The board is not complete. ${missing.length} record${missing.length === 1 ? '' : 's'} that serve the plan still sit${missing.length === 1 ? 's' : ''} on the table.`, detail);
}
