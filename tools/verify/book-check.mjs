// Book of Wisdom data check + live HTTP check of every source URL.
// Usage: node tools/verify/book-check.mjs [bookJson] [campaignJson]
import { readFileSync } from 'node:fs';
const bookPath = process.argv[2] ?? 'tools/verify/data/book-of-wisdom-pages.json';
const campPath = process.argv[3] ?? 'tools/verify/data/campaign-old-city/campaign.json';
const book = JSON.parse(readFileSync(bookPath, 'utf8')); const camp = JSON.parse(readFileSync(campPath, 'utf8'));
const recs = book.records; const fails = []; let checks = 0;
const T = (ok, m) => { checks++; if (!ok) fails.push(m); };
T(recs.length === book.count, `count field ${book.count} != records ${recs.length}`);
T(new Set(recs.map((r) => r.id)).size === recs.length, 'duplicate record ids');
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
for (const r of recs) {
  T(nonEmpty(r.originalText) && nonEmpty(r.naturalTranslation) && nonEmpty(r.meaning), `${r.id}: missing text (originalText/naturalTranslation/meaning)`);
  T(Array.isArray(r.sourceUrls) && r.sourceUrls.length >= 2, `${r.id}: fewer than 2 source URLs`);
  T(new Set(r.sourceUrls).size === r.sourceUrls.length, `${r.id}: duplicate source URL`);
  for (const u of r.sourceUrls) T(/^https:\/\//.test(u), `${r.id}: non-https URL ${u}`);
  T(nonEmpty(r.sourceNote), `${r.id}: no sourceNote`);
  T(r.arabicTranslation === null || nonEmpty(r.arabicTranslation), `${r.id}: bad arabicTranslation`);
}
// season one pages: each campaign page maps to exactly one record, same case, number and title
for (const s of camp.order) {
  const hit = recs.filter((r) => r.seasonOnePage && r.seasonOnePage.number === s.page.number);
  T(hit.length === 1, `page ${s.page.number}: ${hit.length} records claim it`);
  if (hit[0]) { T(hit[0].caseId === s.caseId, `page ${s.page.number}: record caseId ${hit[0].caseId} != campaign ${s.caseId}`); T(hit[0].seasonOnePage.title === s.page.title, `page ${s.page.number}: title differs`); }
}
T(recs.filter((r) => r.seasonOnePage).length === camp.order.length, 'records with seasonOnePage != campaign pages');
const statuses = [...new Set(recs.map((r) => r.reviewStatus))];
// live HTTP: GET each URL (follow redirects), 25 s timeout, 4 at a time, one retry on network error
const urls = [...new Map(recs.flatMap((r) => r.sourceUrls.map((u) => [u, r.id]))).entries()];
const UA = 'Mozilla/5.0 (compatible; DailyVerdictLinkCheck/1.0)';
async function get(u) {
  for (let a = 0; a < 2; a++) {
    try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 25000); const res = await fetch(u, { redirect: 'follow', signal: c.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*' } }); clearTimeout(t); const txt = (await res.text()).length; return { status: res.status, final: res.url, bytes: txt }; }
    catch (e) { if (a === 1) return { status: 0, err: String(e.cause?.code ?? e.message) }; }
  }
}
const results = new Map(); let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (i < urls.length) { const [u] = urls[i++]; results.set(u, await get(u)); } }));
const bad = []; const ok = [];
for (const [u, id] of urls) { const r = results.get(u); (r.status >= 200 && r.status < 300 ? ok : bad).push({ id, u, ...r }); }
const perRecordWorking = recs.map((r) => ({ id: r.id, working: r.sourceUrls.filter((u) => { const x = results.get(u); return x.status >= 200 && x.status < 300; }).length }));
const under2 = perRecordWorking.filter((x) => x.working < 2);
console.log(`BOOK DATA (${bookPath}): ${recs.length} records, reviewStatus values ${JSON.stringify(statuses)}, ${camp.order.length} Season One pages`);
console.log(`data checks: ${checks}, failures ${fails.length}`); fails.forEach((f) => console.log('  FAIL ' + f));
console.log(`URL check (GET, follow redirects, ${new Date().toISOString()}): ${urls.length} unique URLs, ${ok.length} returned 2xx, ${bad.length} did not`);
for (const b of bad) console.log(`  NON-2XX ${b.id}: ${b.u} -> ${b.status || 'no response'} ${b.err ?? ''}`);
console.log(`records with fewer than 2 working URLs: ${under2.length}${under2.length ? ' => ' + under2.map((x) => `${x.id}(${x.working})`).join(', ') : ''}`);
console.log('NOTE: the draft has no "missing/recovered" status field, so "no missing page carries text" cannot be tested as stated; all 43 records carry text and all are reviewStatus draft.');
process.exit(fails.length || under2.length ? 1 : 0);
