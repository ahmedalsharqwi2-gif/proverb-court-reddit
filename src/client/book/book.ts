/** Book of Wisdom UI. Plain DOM, no libraries. All text goes in via textContent. */

export type Mastery = 'discovered' | 'understood' | 'applied';
export type BookPage = {
  id: string; caseId: string; title: string; status: 'missing' | 'recovered';
  chapter: string; theme: string; mastery?: Mastery;
  original?: string; language?: string; translation?: string; meaning?: string; context?: string; learned?: string;
  sources?: { title: string; url: string }[]; recoveredAt?: string; relatedIds?: string[];
};
export type BookView = {
  chapters: { id: string; name: string; pages: BookPage[] }[];
  themes: string[];
  progress: { recovered: number; total: number };
};
export type BookHandlers = { onOpenPage?(id: string): void };
export type BookController = {
  /** Replace the data (for example after a page is recovered). Keeps the open page and filters. */
  update(view: BookView): void;
  /** Play the golden recovery effect on a page and open it. */
  celebrate(id: string): void;
};

import { MASTERY_HELP, chapterProgress, itemAria, pageStateLabel } from './model';
import { play } from '../audio';

/** Labels live here, not in data. */
export const MASTERY_LABEL: Record<Mastery, string> = { discovered: 'Discovered', understood: 'Understood', applied: 'Applied' };
const MASTERY_RANK: Record<Mastery, number> = { discovered: 1, understood: 2, applied: 3 };

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const safeUrl = (u: string): boolean => { try { const p = new URL(u); return p.protocol === 'https:' || p.protocol === 'http:'; } catch { return false; } };
const isRec = (p: BookPage) => p.status === 'recovered';

export function mountBook(root: HTMLElement, initial: BookView, handlers: BookHandlers = {}): BookController {
  let view = initial;
  let query = '';
  let theme = '';
  let lang = '';
  let openId: string | null = null;
  let dir: 'next' | 'prev' | 'none' = 'none';
  let glowId: string | null = null;

  const wrap = h('section', 'bk');
  wrap.setAttribute('aria-label', 'Book of Wisdom');
  const live = h('p', 'bk-live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');

  // header + progress
  const head = h('header', 'bk-head');
  const title = h('h2', 'bk-title', 'Book of Wisdom');
  const progText = h('p', 'bk-prog-text');
  const bar = h('div', 'bk-bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Pages recovered');
  const fill = h('div', 'bk-bar-fill');
  bar.append(fill);
  head.append(title, progText, bar);

  // controls
  const controls = h('div', 'bk-controls');
  controls.setAttribute('role', 'search');
  const sLabel = h('label', 'bk-field');
  sLabel.append(h('span', 'bk-lbl', 'Search recovered pages'));
  const search = h('input', 'bk-input');
  search.type = 'search';
  search.placeholder = 'Search the book';
  search.autocomplete = 'off';
  sLabel.append(search);
  const tLabel = h('label', 'bk-field');
  tLabel.append(h('span', 'bk-lbl', 'Theme'));
  const themeSel = h('select', 'bk-input');
  tLabel.append(themeSel);
  const lLabel = h('label', 'bk-field');
  lLabel.append(h('span', 'bk-lbl', 'Language'));
  const langSel = h('select', 'bk-input');
  lLabel.append(langSel);
  const note = h('p', 'bk-note');
  controls.append(sLabel, tLabel, lLabel, note);

  const stage = h('div', 'bk-stage');
  const listBox = h('nav', 'bk-list');
  listBox.setAttribute('aria-label', 'Pages by chapter');
  wrap.append(head, controls, stage, listBox, live);
  root.textContent = '';
  root.append(wrap);

  const flat = () => view.chapters.flatMap((c) => c.pages.map((p) => ({ p, chapter: c.name })));
  const filtering = () => query.trim() !== '' || theme !== '' || lang !== '';
  /** Missing pages carry no text, so they can never match a filter. They are hidden while filtering. */
  const matches = (p: BookPage): boolean => {
    if (!filtering()) return true;
    if (!isRec(p)) return false;
    if (theme && p.theme !== theme) return false;
    if (lang && p.language !== lang) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [p.title, p.original, p.translation, p.meaning, p.context, p.theme].some((s) => (s ?? '').toLowerCase().includes(q));
  };
  const visible = () => flat().filter((x) => matches(x.p));

  const badge = (m: Mastery): HTMLElement => {
    const b = h('span', `bk-badge bk-m${MASTERY_RANK[m]}`);
    b.append(h('span', 'bk-pips', '\u25CF'.repeat(MASTERY_RANK[m]) + '\u25CB'.repeat(3 - MASTERY_RANK[m])));
    b.append(document.createTextNode(` ${MASTERY_LABEL[m]}`));
    b.setAttribute('aria-label', `Mastery: ${MASTERY_LABEL[m]}. ${MASTERY_HELP[m]}`);
    b.title = MASTERY_HELP[m];
    return b;
  };

  const open = (id: string, d: 'next' | 'prev' | 'none', announce = true) => {
    openId = id; dir = d;
    if (d !== 'none') play('pageTurn');
    handlers.onOpenPage?.(id);
    renderStage(announce);
    renderList();
  };

  function renderHead() {
    const { recovered, total } = view.progress;
    progText.textContent = `${recovered} of ${total} pages recovered`;
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', String(total));
    bar.setAttribute('aria-valuenow', String(recovered));
    fill.style.width = total > 0 ? `${Math.min(100, Math.round((recovered / total) * 100))}%` : '0%';
  }

  function renderFilters() {
    const keepT = theme, keepL = lang;
    themeSel.textContent = '';
    themeSel.append(new Option('All themes', ''));
    for (const t of view.themes) themeSel.append(new Option(t, t));
    themeSel.value = view.themes.includes(keepT) ? keepT : '';
    theme = themeSel.value;
    const langs = [...new Set(flat().filter((x) => isRec(x.p) && x.p.language).map((x) => x.p.language as string))].sort();
    langSel.textContent = '';
    langSel.append(new Option('All languages', ''));
    for (const l of langs) langSel.append(new Option(l, l));
    langSel.value = langs.includes(keepL) ? keepL : '';
    lang = langSel.value;
  }

  function renderStage(announce: boolean) {
    stage.textContent = '';
    const vis = visible();
    const idx = vis.findIndex((x) => x.p.id === openId);
    if (idx < 0) {
      const empty = h('div', 'bk-book bk-empty');
      empty.append(h('p', 'bk-empty-text', vis.length ? 'Choose a page from the list.' : 'No pages match.'));
      stage.append(empty);
      return;
    }
    const { p, chapter } = vis[idx]!;
    const book = h('div', 'bk-book');
    const nav = h('div', 'bk-nav');
    const prev = h('button', 'bk-btn', 'Previous page');
    prev.type = 'button';
    prev.disabled = idx === 0;
    const pos = h('span', 'bk-pos', `Page ${idx + 1} of ${vis.length}`);
    const next = h('button', 'bk-btn', 'Next page');
    next.type = 'button';
    next.disabled = idx === vis.length - 1;
    prev.addEventListener('click', () => open(vis[idx - 1]!.p.id, 'prev'));
    next.addEventListener('click', () => open(vis[idx + 1]!.p.id, 'next'));
    nav.append(prev, pos, next);

    const sheet = h('article', `bk-sheet ${isRec(p) ? 'bk-rec' : 'bk-miss'}${dir === 'next' ? ' bk-turn-next' : dir === 'prev' ? ' bk-turn-prev' : ''}${glowId === p.id ? ' bk-gold' : ''}`);
    sheet.append(h('p', 'bk-chapter', chapter));
    if (isRec(p)) {
      sheet.setAttribute('aria-label', `Recovered page: ${p.title}`);
      const seal = h('span', 'bk-seal', '\u2756 Recovered'); sheet.append(seal);
      sheet.append(h('h3', 'bk-page-title', p.title));
      const meta = h('p', 'bk-meta');
      meta.append(h('span', 'bk-chip', p.theme));
      if (p.language) meta.append(h('span', 'bk-chip', p.language));
      sheet.append(meta);
      if (p.mastery) { sheet.append(badge(p.mastery)); sheet.append(h('p', 'bk-mastery-help', MASTERY_HELP[p.mastery])); }
      if (p.original) {
        const q = h('blockquote', 'bk-original', p.original);
        if (p.language) q.title = p.language;
        q.setAttribute('dir', 'auto');
        sheet.append(q);
      }
      const sec = (label: string, text?: string) => { if (!text) return; const d = h('div', 'bk-sec'); d.append(h('h4', 'bk-sec-h', label), h('p', 'bk-sec-p', text)); sheet.append(d); };
      sec('Translation', p.translation);
      sec('Meaning', p.meaning);
      sec('Context', p.context);
      sec('What you learned', p.learned);
      if (p.sources?.length) {
        const d = h('div', 'bk-sec');
        d.append(h('h4', 'bk-sec-h', 'Sources'));
        const ul = h('ul', 'bk-sources');
        for (const s of p.sources) {
          const li = h('li');
          if (safeUrl(s.url)) { const a = h('a', 'bk-link', s.title); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; li.append(a); }
          else li.textContent = s.title;
          ul.append(li);
        }
        d.append(ul);
        sheet.append(d);
      }
      if (p.recoveredAt) {
        const t = new Date(p.recoveredAt);
        if (!Number.isNaN(t.getTime())) sheet.append(h('p', 'bk-when', `Recovered ${t.toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' })}`));
      }
      const rel = (p.relatedIds ?? []).map((id) => flat().find((x) => x.p.id === id)?.p).filter((x): x is BookPage => !!x && isRec(x));
      if (rel.length) {
        const d = h('div', 'bk-sec');
        d.append(h('h4', 'bk-sec-h', 'Related pages'));
        const row = h('div', 'bk-related');
        for (const r of rel) {
          const b = h('button', 'bk-btn bk-btn-small', r.title);
          b.type = 'button';
          b.addEventListener('click', () => { query = ''; theme = ''; lang = ''; search.value = ''; themeSel.value = ''; langSel.value = ''; updateNote(); open(r.id, 'next'); });
          row.append(b);
        }
        d.append(row);
        sheet.append(d);
      }
    } else {
      // Missing: silhouette and chapter only. Nothing else is rendered, whatever the data holds.
      sheet.setAttribute('aria-label', `Missing page in ${chapter}`);
      const sil = h('div', 'bk-sil');
      sil.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 6; i++) sil.append(h('span', 'bk-sil-line'));
      sheet.append(h('h3', 'bk-page-title', 'A page is missing'), sil, h('p', 'bk-sec-p', 'This page of the book has been lost. Play on to recover it.'));
    }
    book.append(nav, sheet);
    stage.append(book);
    if (announce) live.textContent = isRec(p) ? `Page ${idx + 1} of ${vis.length}: ${p.title}` : `Page ${idx + 1} of ${vis.length}: missing page in ${chapter}`;
  }

  function renderList() {
    listBox.textContent = '';
    let any = false;
    for (const c of view.chapters) {
      const pages = c.pages.filter(matches);
      if (!pages.length) continue;
      any = true;
      const sec = h('section', 'bk-chap');
      const cp = chapterProgress(c.pages);
      sec.append(h('h3', 'bk-chap-h', c.name));
      const cb = h('div', 'bk-chap-bar'); cb.setAttribute('role', 'progressbar'); cb.setAttribute('aria-label', `${c.name}: pages recovered`);
      cb.setAttribute('aria-valuemin', '0'); cb.setAttribute('aria-valuemax', String(cp.total)); cb.setAttribute('aria-valuenow', String(cp.recovered)); cb.setAttribute('aria-valuetext', cp.label);
      const cf = h('div', 'bk-chap-fill'); cf.style.width = `${cp.percent}%`; cb.append(cf);
      sec.append(cb, h('p', 'bk-chap-prog', cp.label));
      const ul = h('ul', 'bk-items');
      for (const p of pages) {
        const li = h('li');
        const b = h('button', `bk-item ${isRec(p) ? 'bk-item-rec' : 'bk-item-miss'}${p.id === openId ? ' bk-current' : ''}${glowId === p.id ? ' bk-gold' : ''}`);
        b.type = 'button';
        if (p.id === openId) b.setAttribute('aria-current', 'true');
        b.append(h('span', 'bk-item-icon', isRec(p) ? '\u2756' : '?'));
        const txt = h('span', 'bk-item-text');
        txt.append(h('span', 'bk-item-title', isRec(p) ? p.title : 'Missing page'));
        txt.append(h('span', `bk-item-state ${isRec(p) ? 'is-rec' : 'is-miss'}`, pageStateLabel(p)));
        if (isRec(p) && p.translation) txt.append(h('span', 'bk-item-sub', p.translation));
        if (isRec(p) && p.mastery) txt.append(badge(p.mastery));
        b.append(txt);
        b.setAttribute('aria-label', itemAria(p, c.name, p.mastery ? MASTERY_LABEL[p.mastery] : undefined));
        b.addEventListener('click', () => {
          const vis = visible();
          const from = vis.findIndex((x) => x.p.id === openId);
          const to = vis.findIndex((x) => x.p.id === p.id);
          open(p.id, from < 0 || to === from ? 'none' : to > from ? 'next' : 'prev');
        });
        li.append(b);
        ul.append(li);
      }
      sec.append(ul);
      listBox.append(sec);
    }
    if (!any) listBox.append(h('p', 'bk-note', 'No pages match. Clear the search or filters.'));
  }

  function updateNote() { note.textContent = filtering() ? 'Missing pages are hidden while you search or filter.' : ''; }

  function renderAll() {
    renderHead();
    renderFilters();
    updateNote();
    const vis = visible();
    if (!vis.some((x) => x.p.id === openId)) openId = vis[0]?.p.id ?? null;
    renderStage(false);
    renderList();
  }

  let timer: number | undefined;
  const refilter = () => { updateNote(); const vis = visible(); if (!vis.some((x) => x.p.id === openId)) openId = vis[0]?.p.id ?? null; dir = 'none'; renderStage(false); renderList(); live.textContent = `${vis.length} ${vis.length === 1 ? 'page' : 'pages'} shown`; };
  search.addEventListener('input', () => { query = search.value; window.clearTimeout(timer); timer = window.setTimeout(refilter, 120); });
  themeSel.addEventListener('change', () => { theme = themeSel.value; refilter(); });
  langSel.addEventListener('change', () => { lang = langSel.value; refilter(); });

  renderAll();
  return {
    update(v) { view = v; renderAll(); },
    celebrate(id) {
      if (!flat().some((x) => x.p.id === id)) return;
      query = ''; theme = ''; lang = ''; search.value = ''; renderAll();
      glowId = id;
      open(id, 'none', false);
      live.textContent = 'Page recovered.';
      window.setTimeout(() => { glowId = null; }, 2600);
    },
  };
}
