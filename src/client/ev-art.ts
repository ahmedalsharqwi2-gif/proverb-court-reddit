/** Painted evidence props and district backdrops (files under public/art/ev and public/art/scene/dist-*). Keyed by evidence id and case id. */
export const EV_PROPS: Record<string, string> = {
  weights: 'ev_weights', scaleregister: 'ev_scale', leadreceipt: 'ev_receipt', weighslip: 'ev_shipping',
  binderlog: 'ev_ledgerpage', newsheet: 'ev_forged', tally: 'ev_carved', key: 'ev_key', lock: 'ev_lock',
};
export const evPropUrl = (id: string): string | undefined => (EV_PROPS[id] ? `art/ev/${EV_PROPS[id]}.webp` : undefined);
export const DISTRICT_BG: Record<string, string> = {
  'mystery-122': 'bazaar', 'mystery-s1-02': 'harbor', 'mystery-s1-03': 'library', 'mystery-s1-04': 'inn',
  'mystery-s1-05': 'olddistrict', 'mystery-117': 'olddistrict', 'mystery-s1-07': 'courthouse', 'mystery-s1-08': 'palacedistrict',
};
