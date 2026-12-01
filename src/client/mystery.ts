/** Court of Mysteries: investigation client. Talks only to /api/mystery/*; holds no answer keys. */
import type {
  AskApi, MysteryApi, MysteryReveal, MysterySession, NotebookEntry, PublicMystery, Ref, VerdictApi,
} from '../shared/mystery-types';

type H = {
  el: <K extends keyof HTMLElementTagNameMap>(t: K, c?: string | null, x?: string) => HTMLElementTagNameMap[K];
  ico: (n: string, s?: number) => string;
  judge: (m: 'think' | 'happy' | 'sad', s?: number) => HTMLElement;
  root: HTMLElement;
  onExit: () => void;
};

const ART: Record<string, string> = {
  object: '<rect x="30" y="70" width="140" height="90" rx="10" fill="#6b4a2b"/><rect x="40" y="80" width="120" height="70" rx="6" fill="#8a6038"/><rect x="85" y="95" width="30" height="34" rx="5" fill="#d9a441"/><circle cx="100" cy="108" r="5" fill="#3b2412"/><path d="M100 110v12" stroke="#3b2412" stroke-width="4"/><path d="M70 70V50a30 30 0 0 1 60 0v20" fill="none" stroke="#bfc5cc" stroke-width="10" stroke-linecap="round"/>',
  scene: '<rect x="20" y="40" width="160" height="14" rx="3" fill="#7a5632"/><rect x="20" y="100" width="160" height="14" rx="3" fill="#7a5632"/><rect x="20" y="160" width="160" height="14" rx="3" fill="#7a5632"/><rect x="60" y="62" width="76" height="36" rx="4" fill="#e9d9b8" opacity=".55" stroke="#c9b48a" stroke-dasharray="5 4"/><path d="M70 125l-30 25M95 125l-30 25" stroke="#c9b48a" stroke-width="4" stroke-linecap="round"/>',
  receipt: '<path d="M50 20h100v150l-12-8-13 8-12-8-13 8-12-8-13 8-13-8z" fill="#fff3d6" stroke="#d4b87a" stroke-width="3"/><path d="M68 50h64M68 70h64M68 90h40" stroke="#b49a63" stroke-width="5" stroke-linecap="round"/><circle cx="120" cy="125" r="18" fill="none" stroke="#9c2b52" stroke-width="4"/><path d="M110 125l7 7 12-14" fill="none" stroke="#9c2b52" stroke-width="4" stroke-linecap="round"/>',
  letter: '<rect x="25" y="45" width="150" height="105" rx="8" fill="#fff3d6" stroke="#d4b87a" stroke-width="3"/><path d="M28 50l72 55 72-55" fill="none" stroke="#d4b87a" stroke-width="3"/><circle cx="100" cy="108" r="14" fill="#9c2b52"/><path d="M100 101v14M93 108h14" stroke="#f2b431" stroke-width="3"/>',
  map: '<rect x="20" y="30" width="160" height="130" rx="8" fill="#ead7a8" stroke="#c9b48a" stroke-width="3"/><path d="M40 140c30-10 20-50 50-55s30 30 70-10" fill="none" stroke="#8a6038" stroke-width="6" stroke-dasharray="2 9" stroke-linecap="round"/><rect x="34" y="128" width="22" height="22" fill="#9c2b52"/><path d="M150 60l12 20h-24z" fill="#2b8fd0"/><path d="M40 60q20-14 40 0" fill="none" stroke="#2b8fd0" stroke-width="5"/>',
  diary: '<rect x="45" y="25" width="110" height="140" rx="8" fill="#7a1f45"/><rect x="55" y="25" width="100" height="140" rx="6" fill="#fff3d6"/><path d="M68 55h64M68 75h64M68 95h64M68 115h40" stroke="#b49a63" stroke-width="5" stroke-linecap="round"/><rect x="45" y="25" width="14" height="140" rx="4" fill="#5a1633"/><circle cx="135" cy="135" r="9" fill="#f2b431"/>',
};
const AVATAR: Record<string, [string, string]> = {
  sabri: ['#7a1f45', '#f2b431'], karim: ['#1f6f8b', '#ffd27a'], nadia: ['#8a4fb5', '#ffe3a0'], umm: ['#c26a1b', '#fff3d6'],
};
const svgArt = (kind: string, size = 110) => `<svg viewBox="0 0 200 190" width="${size}" height="${size * 0.95}" aria-hidden="true">${ART[kind] ?? ART.object}</svg>`;

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (await r.json()) as T;
}

export async function openMystery(h: H, id = 'mystery-001'): Promise<void> {
  const { el, ico, judge, root } = h;
  const res = (await (await fetch(`/api/mystery/${id}`)).json()) as MysteryApi;
  if (res.status !== 'ok') { root.replaceChildren(el('p', 'muted center', res.message)); return; }
  const m: PublicMystery = res.mystery;
  let sess: MysterySession = res.session;
  let reveal: MysteryReveal | undefined = res.reveal;
  let tab: 'people' | 'evidence' | 'notebook' = 'people';
  let who = '';
  const clashes: Array<[Ref, Ref]> = [];
  let pickA: Ref | null = null;
  let verdictId = '', reasonId = '';
  const support = new Set<Ref>();
  let phase: 'intro' | 'board' | 'verdict' | 'result' = reveal ? 'result' : (sess.notebook.length ? 'board' : 'intro');
  let note = '';

  const head = (title: string): HTMLElement => {
    const b = el('header', 'topbar');
    const back = el('button', 'back-btn', 'Back'); back.type = 'button'; back.addEventListener('click', h.onExit);
    const t = el('div', 'logo'); t.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>${title}</span>`;
    b.append(t, back); return b;
  };

  const avatar = (cid: string, size = 56): HTMLElement => {
    const [bg, fg] = AVATAR[cid] ?? ['#555', '#fff'];
    const a = el('span', 'avatar'); a.style.width = a.style.height = `${size}px`; a.style.background = bg; a.style.color = fg;
    a.innerHTML = `<svg viewBox="0 0 24 24" width="${size * 0.62}" height="${size * 0.62}" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c0-4.6 3.8-7 8.5-7s8.5 2.4 8.5 7z"/></svg>`;
    return a;
  };

  function dots(): HTMLElement {
    const w = el('div', 'budget'); w.setAttribute('aria-label', `${sess.questionsLeft} of ${m.questionBudget} questions left`);
    for (let i = 0; i < m.questionBudget; i++) w.append(el('span', i < sess.questionsLeft ? 'pip on' : 'pip'));
    const l = el('span', 'budget-l', `${sess.questionsLeft} questions left`); w.append(l); return w;
  }

  function intro(): void {
    root.replaceChildren(head('Court of Mysteries'));
    const hero = el('section', 'mys-hero');
    hero.append(judge('think', 110));
    const t = el('div', 'mys-title'); t.append(el('small', null, m.subtitle), el('h1', null, m.title));
    hero.append(t); root.append(hero);
    const card = el('section', 'mys-card'); card.append(el('p', 'fic', m.fiction), el('p', null, m.intro), el('p', 'muted', `Setting: ${m.setting}.`));
    root.append(card);
    const who = el('div', 'cast');
    m.characters.forEach((c) => { const r = el('div', 'cast-row'); r.append(avatar(c.id, 44)); const d = el('div'); d.append(el('strong', null, `${c.name}, ${c.role.toLowerCase()}`), el('small', null, c.blurb)); r.append(d); who.append(r); });
    root.append(who);
    const go = el('button', 'cta', 'Open the case file'); go.addEventListener('click', () => { phase = 'board'; render(); }); root.append(go);
  }

  function nav(): HTMLElement {
    const n = el('nav', 'mys-nav'); n.setAttribute('aria-label', 'Investigation sections');
    ([['people', 'People', 'scroll'], ['evidence', 'Evidence', 'search'], ['notebook', `Notebook ${sess.notebook.length}`, 'books']] as const).forEach(([k, label, ic]) => {
      const b = el('button', tab === k ? 'on' : ''); b.innerHTML = `${ico(ic, 20)}<span>${label}</span>`; b.setAttribute('aria-pressed', String(tab === k));
      b.addEventListener('click', () => { tab = k; note = ''; render(); }); n.append(b);
    });
    return n;
  }

  function entryCard(e: NotebookEntry, fresh = false): HTMLElement {
    const c = el('article', 'note' + (fresh ? ' fresh' : ''));
    const w = el('div', 'note-who', e.who); c.append(w, el('strong', null, e.label), el('p', null, e.text)); return c;
  }

  function people(): HTMLElement {
    const box = el('div');
    if (!who) {
      box.append(el('p', 'muted center', 'Pick someone to question.'));
      const g = el('div', 'people-grid');
      m.characters.forEach((c) => {
        const b = el('button', 'person'); b.append(avatar(c.id, 62), el('strong', null, c.name), el('small', null, c.role));
        const asked = sess.notebook.filter((n) => n.ref.startsWith('q:') && m.questions.find((q) => 'q:' + q.id === n.ref)?.characterId === c.id).length;
        if (asked) b.append(el('span', 'badge', `${asked} asked`));
        b.addEventListener('click', () => { who = c.id; render(); }); g.append(b);
      });
      box.append(g); return box;
    }
    const c = m.characters.find((x) => x.id === who)!;
    const top = el('div', 'who-top'); top.append(avatar(who, 54)); const d = el('div'); d.append(el('strong', null, c.name), el('small', null, c.role)); top.append(d);
    const bk = el('button', 'link', 'All people'); bk.addEventListener('click', () => { who = ''; render(); }); top.append(bk); box.append(top);
    if (note) box.append(el('p', 'warn', note));
    m.questions.filter((q) => q.characterId === who).forEach((q) => {
      const ref = `q:${q.id}`; const got = sess.notebook.find((n) => n.ref === ref);
      if (got) { const a = el('div', 'qa'); a.append(el('div', 'q', q.text), el('div', 'a', got.text)); box.append(a); return; }
      const b = el('button', 'ask'); b.textContent = q.text; b.disabled = sess.questionsLeft <= 0 || sess.done;
      b.append(el('small', null, sess.questionsLeft > 0 ? 'Costs 1 question' : 'No questions left'));
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await post<AskApi>(`/api/mystery/${m.id}/ask`, { id: q.id });
        if (r.status === 'ok') { sess = r.session; } else { note = r.message; }
        render();
      });
      box.append(b);
    });
    return box;
  }

  function evidence(): HTMLElement {
    const box = el('div'); box.append(el('p', 'muted center', 'Inspecting evidence is free. Tap an object.'));
    const g = el('div', 'obj-grid');
    m.evidence.forEach((e) => {
      const got = sess.notebook.find((n) => n.ref === `e:${e.id}`);
      const b = el('button', 'obj' + (got ? ' seen' : '')); const art = el('span', 'obj-art'); art.innerHTML = svgArt(e.kind, 96);
      b.append(art, el('strong', null, e.title), el('small', null, got ? 'Inspected' : e.glance));
      b.addEventListener('click', async () => {
        let entry = got;
        if (!entry) { const r = await post<AskApi>(`/api/mystery/${m.id}/inspect`, { id: e.id }); if (r.status === 'ok') { sess = r.session; entry = r.entry; } }
        if (entry) zoom(e.kind, e.title, entry);
      });
      g.append(b);
    });
    box.append(g); return box;
  }

  function zoom(kind: string, title: string, entry: NotebookEntry): void {
    const ov = el('div', 'overlay'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
    const card = el('div', 'zoom'); const art = el('div', 'zoom-art'); art.innerHTML = svgArt(kind, 180);
    const close = el('button', 'cta', 'Add to notebook'); close.addEventListener('click', () => { ov.remove(); render(); });
    card.append(art, el('h3', null, title), el('p', null, entry.text), close); ov.append(card); document.body.append(ov); close.focus();
  }

  function notebook(): HTMLElement {
    const box = el('div');
    if (!sess.notebook.length) { box.append(el('p', 'muted center', 'Nothing yet. Question someone or inspect an object.')); return box; }
    box.append(el('p', 'muted center', 'Spot a clash? Tap two entries that cannot both be true, then add the pair. You may cite up to two.'));
    sess.notebook.forEach((e) => {
      const c = entryCard(e); const sel = pickA === e.ref || clashes.some((p) => p.includes(e.ref));
      const b = el('button', 'note-pick' + (sel ? ' sel' : '')); b.append(c);
      b.setAttribute('aria-pressed', String(sel)); if (sel) c.prepend(el('span', 'badge', pickA === e.ref ? 'Picked' : 'In a clash'));
      b.addEventListener('click', () => {
        if (pickA === null) pickA = e.ref;
        else if (pickA === e.ref) pickA = null;
        else if (clashes.length < m.maxContradictions && !clashes.some((p) => p.includes(pickA!) && p.includes(e.ref))) { clashes.push([pickA, e.ref]); pickA = null; }
        else { note = 'You can cite at most two clashes.'; pickA = null; }
        render();
      });
      box.append(b);
    });
    if (clashes.length) {
      const l = el('div', 'clash-list'); l.append(el('strong', null, `Clashes you will cite (${clashes.length}/${m.maxContradictions})`));
      clashes.forEach((p, i) => { const r = el('div', 'clash'); r.append(el('span', null, `${labelOf(p[0])}  vs  ${labelOf(p[1])}`)); const x = el('button', 'link', 'Remove'); x.addEventListener('click', () => { clashes.splice(i, 1); render(); }); r.append(x); l.append(r); });
      box.append(l);
    }
    return box;
  }
  const labelOf = (r: Ref) => { const e = sess.notebook.find((n) => n.ref === r); return e ? `${e.who}: ${e.label}` : r; };

  function board(): void {
    root.replaceChildren(head('Investigation'));
    const top = el('section', 'mys-bar'); top.append(el('strong', null, m.title), dots()); root.append(top);
    if (note && tab !== 'people') root.append(el('p', 'warn', note));
    root.append(tab === 'people' ? people() : tab === 'evidence' ? evidence() : notebook());
    root.append(nav());
    const go = el('button', 'cta', 'Build my verdict'); go.addEventListener('click', () => { phase = 'verdict'; render(); window.scrollTo({ top: 0 }); });
    const wrap = el('div', 'foot'); wrap.append(go); root.append(wrap);
  }

  function verdict(): void {
    root.replaceChildren(head('Your verdict'));
    const choice = (title: string, items: Array<{ id: string; text: string }>, cur: string, set: (v: string) => void) => {
      const s = el('section', 'mys-card'); s.append(el('h3', null, title));
      items.forEach((it) => { const b = el('button', 'opt' + (cur === it.id ? ' picked' : '')); b.setAttribute('aria-pressed', String(cur === it.id)); b.innerHTML = `<span class="opt-mark">${cur === it.id ? ico('check', 18) : ''}</span>`; b.append(el('span', 'opt-text', it.text)); b.addEventListener('click', () => { set(it.id); render(); }); s.append(b); });
      root.append(s);
    };
    choice('1. Who did it?', m.verdicts, verdictId, (v) => { verdictId = v; });
    choice('2. What carries your verdict?', m.reasons, reasonId, (v) => { reasonId = v; });
    const s = el('section', 'mys-card'); s.append(el('h3', null, `3. Cite up to ${m.maxSupport} things you found`));
    sess.notebook.forEach((e) => {
      const on = support.has(e.ref); const b = el('button', 'opt' + (on ? ' picked' : '')); b.setAttribute('aria-pressed', String(on));
      b.innerHTML = `<span class="opt-mark">${on ? ico('check', 18) : ''}</span>`; b.append(el('span', 'opt-text', `${e.who}: ${e.label}`));
      b.addEventListener('click', () => { if (on) support.delete(e.ref); else if (support.size < m.maxSupport) support.add(e.ref); render(); }); s.append(b);
    });
    if (!sess.notebook.length) s.append(el('p', 'muted', 'Your notebook is empty. Go back and investigate.'));
    root.append(s);
    if (note) root.append(el('p', 'warn', note));
    const row = el('div', 'foot');
    const back = el('button', 'ghost', 'Back to the case'); back.addEventListener('click', () => { phase = 'board'; render(); });
    const go = el('button', 'cta', 'Deliver verdict'); go.disabled = !verdictId || !reasonId;
    go.addEventListener('click', async () => {
      go.disabled = true;
      const r = await post<VerdictApi>(`/api/mystery/${m.id}/verdict`, { verdictId, reasonId, support: [...support], contradictions: clashes });
      if (r.status === 'ok') { sess = r.session; reveal = r.reveal; phase = 'result'; } else note = r.message;
      render(); window.scrollTo({ top: 0 });
    });
    row.append(go, back); root.append(row);
  }

  function result(): void {
    const rv = reveal!; const b = rv.breakdown;
    root.replaceChildren(head('The ruling'));
    const hero = el('section', 'mys-result ' + (rv.verdictCorrect ? 'win' : 'lose'));
    hero.append(judge(rv.verdictCorrect ? 'happy' : 'sad', 96));
    const stamp = el('div', 'stamp', rv.verdictCorrect ? 'CASE SOLVED' : 'NOT QUITE'); hero.append(stamp);
    hero.append(el('div', 'big-score', `${b.total}`), el('small', null, `out of 100  |  +${b.xp} XP`)); root.append(hero);
    const bd = el('section', 'mys-card'); bd.append(el('h3', null, 'Score breakdown'));
    const line = (l: string, v: number, mx: number, n?: string) => { const r = el('div', 'bd'); const top = el('div', 'bd-top'); top.append(el('span', null, l), el('b', null, `${v} / ${mx}`)); const bar = el('div', 'bd-bar'); const f = el('i'); f.style.width = `${(100 * v) / mx}%`; bar.append(f); r.append(top, bar); if (n) r.append(el('small', null, n)); bd.append(r); };
    line('Verdict', b.verdict, b.verdictMax, b.verdictNote);
    line('Reasoning', b.reasoning, b.reasoningMax, `Reason ${b.reasonPoints}/15, clashes ${b.contradictionsFound} of ${b.contradictionsTotal} found (${b.contradictionPoints}/15)`);
    line('Decisive evidence', b.evidence, b.evidenceMax, `You found ${b.decisiveFound} of ${b.decisiveTotal} decisive clues.`);
    root.append(bd);
    const tr = el('section', 'mys-card'); tr.append(el('h3', null, 'What happened'), el('p', null, rv.truth), el('p', 'muted', `Right verdict: ${rv.correctVerdict.text}.`));
    rv.genuineContradictions.forEach((g) => tr.append(el('p', 'clue', g))); root.append(tr);
    if (rv.missedLeads.length) { const ml = el('section', 'mys-card'); ml.append(el('h3', null, 'Leads you missed')); rv.missedLeads.forEach((x) => ml.append(el('p', null, x))); root.append(ml); }
    const pv = el('section', 'mys-card proverb'); pv.append(el('h3', null, 'The proverb'), el('p', 'ar', rv.proverb.ar), el('p', null, `"${rv.proverb.en}"`), el('small', null, rv.proverb.note));
    rv.proverb.sources.forEach((u) => { const a = el('a', 'src', new URL(u).hostname); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; pv.append(a); }); root.append(pv);
    if (rv.community) {
      const c = rv.community; const cm = el('section', 'mys-card'); cm.append(el('h3', null, 'The community'));
      cm.append(el('p', 'muted', c.total < 5 ? `Only ${c.total} verdict${c.total === 1 ? '' : 's'} so far, too few to read as a trend. Popularity is not proof.` : 'Popular is not the same as correct.'));
      m.verdicts.forEach((v) => { const n = c.distribution[v.id] ?? 0; const r = el('div', 'bd'); const t = el('div', 'bd-top'); t.append(el('span', null, v.text), el('b', null, String(n))); const bar = el('div', 'bd-bar'); const f = el('i'); f.style.width = `${c.total ? (100 * n) / c.total : 0}%`; bar.append(f); r.append(t, bar); cm.append(r); });
      if (c.top.length) { cm.append(el('h4', null, 'Top scores')); c.top.forEach((x, i) => cm.append(el('div', 'lb', `${i + 1}. u/${x.user}  ${x.score}`))); }
      root.append(cm);
    }
    const ex = el('button', 'cta', 'Back to the courthouse'); ex.addEventListener('click', h.onExit); const w = el('div', 'foot'); w.append(ex); root.append(w);
  }

  function render(): void {
    if (phase === 'intro') intro(); else if (phase === 'board') board(); else if (phase === 'verdict') verdict(); else result();
  }
  render();
}
