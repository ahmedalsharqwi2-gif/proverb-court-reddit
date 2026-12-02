/** Season One campaign client: the Old City map, the case flow (reusing the investigation UI),
 *  the Book of Wisdom screen and the ending card. Talks only to /api/campaign/*; no answer keys. */
import '../book/book.css';
import './campaign.css';
import { mountBook } from '../book/book';
import type { BookView } from '../book/book';
import { openMystery } from '../mystery';
import type { Api } from '../mystery';
import { hootImg } from '../art';
import { play, unlock } from '../audio';
import { renderHintOverlay } from '../hoot/hints';
import { fetchHootContent, mountEndingE5, startConfession } from '../hoot/confession';
import { mountHootAchievements, showHootAchievementToast } from '../hoot/achievements';
import type { HootAchievementView } from '../hoot/model';
import type { HootStateApi } from '../../shared/hoot-types';

type H = {
  el: <K extends keyof HTMLElementTagNameMap>(t: K, c?: string | null, x?: string) => HTMLElementTagNameMap[K];
  ico: (n: string, s?: number) => string;
  judge: (m: 'think' | 'happy' | 'sad', s?: number) => HTMLElement;
  root: HTMLElement;
  onExit: () => void;
};

type StepView = {
  n: number; caseId: string; location: string; title: string;
  page: { number: number; title: string }; theme: string;
  state: 'done' | 'available' | 'locked'; missing: string[]; choicePending: string | null;
};
type CampaignView = {
  steps: StepView[]; sealsFound: number; sealsPossible: number; palaceOpen: boolean;
  ending: { key: string; name: string; text: string } | null;
};
type PendingChoice = { id: string; after: string; caseId: string; prompt: string; options: Array<{ setsFlag: string; label: string }> };
type NoteV = { caseId: string; page: number; theme: string; text: string; opened: boolean };
type StateOk = {
  status: 'ok'; id: string; title: string; view: CampaignView; book: BookView;
  mastery: Array<{ page: number; title: string; caseId: string; state: string }>;
  pendingChoices: PendingChoice[]; notes: NoteV[]; allSeals: boolean;
};
type StateApi = StateOk | { status: 'error'; message: string };
type EndingApi = {
  status: 'ok';
  ending: { key: string; name: string; text: string } | null;
  epilogue: string | null;
  e5: { key: string; name: string; text: string; variant: string | null } | null;
};

const PALACE_FLAG = 'palace_open';

/** Hint-line lookup so a case without a line never waits on the overlay. The overlay itself
 *  (and its own content cache) is the Hoot hints builder's; this mirrors its find rule. */
type HintLine = { case: string; where: 'intro' | 'outro' };
const hintLines = (): Promise<HintLine[] | null> =>
  fetch('/api/campaign/hoot/content')
    .then((r) => (r.ok ? r.json() : null))
    .then((c: unknown) => { const lines = (c as { hintLines?: HintLine[] } | null)?.hintLines; return Array.isArray(lines) ? lines : null; })
    .catch(() => null);
const hasHint = async (caseId: string, where: 'intro' | 'outro'): Promise<boolean> =>
  (await hintLines())?.some((l) => l.case === caseId && l.where === where) ?? false;
const LOCK_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';

const campaignApi = (id: string, replay = false): Api => ({
  perk: null, // campaign cases are story mode: no ranked perks, no personal-mode unlock card
  get: `/api/campaign/case/${id}${replay ? '?replay=1' : ''}`,
  ask: `/api/campaign/case/${id}/ask`,
  inspect: `/api/campaign/case/${id}/inspect`,
  verdict: `/api/campaign/case/${id}/verdict`,
  puzzle: `/api/campaign/case/${id}/puzzle`,
  board: `/api/campaign/case/${id}/board`,
  hint: `/api/campaign/case/${id}/hint`,
});

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (await r.json()) as T;
}

export async function openCampaign(h: H, onBack: () => void): Promise<void> {
  const { el, ico, root } = h;
  let before = { solved: new Set<string>(), seals: 0, ending: false };

  async function fetchState(): Promise<StateOk | null> {
    try {
      const s = (await (await fetch('/api/campaign/state')).json()) as StateApi;
      if (s.status !== 'ok') { showError(s.message); return null; }
      return s;
    } catch { showError('The road to the Old City is blocked. Check your connection and try again.'); return null; }
  }
  const snapshot = (s: StateOk) => ({
    solved: new Set(s.view.steps.filter((x) => x.state === 'done').map((x) => x.caseId)),
    seals: s.view.sealsFound,
    ending: !!s.view.ending,
  });

  function showError(msg: string): void {
    root.classList.remove('verdict-bg');
    const bar = el('header', 'topbar');
    const t = el('div', 'logo'); t.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>The Old City</span>`;
    const bk = el('button', 'back-btn', 'Back'); bk.type = 'button'; bk.addEventListener('click', onBack);
    bar.append(t, bk);
    const again = el('button', 'cta', 'Try again'); again.addEventListener('click', () => { void goMap(); });
    root.replaceChildren(bar, el('p', 'muted center', msg), again);
  }

  function bar(title: string, onBackClick: () => void, backLabel = 'Back'): HTMLElement {
    const b = el('header', 'topbar');
    const t = el('div', 'logo'); t.innerHTML = `<span class="logo-gavel">${ico('scales', 22)}</span><span>${title}</span>`;
    const bk = el('button', 'back-btn', backLabel); bk.type = 'button'; bk.addEventListener('click', onBackClick);
    b.append(t, bk);
    return b;
  }

  function toast(msg: string): void {
    const t = el('div', 'cp-toast', msg);
    t.setAttribute('role', 'status');
    document.body.append(t);
    window.setTimeout(() => t.remove(), 2800);
  }

  /** A modal card. Returns a promise that resolves when it closes. */
  function modal(build: (box: HTMLElement, close: () => void) => void): Promise<void> {
    return new Promise((resolve) => {
      const ov = el('div', 'cp-overlay');
      const box = el('section', 'cp-modal');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      ov.append(box); document.body.append(ov);
      let done = false;
      const close = () => { if (done) return; done = true; ov.remove(); resolve(); };
      build(box, close);
      const first = box.querySelector('button'); if (first) first.focus();
    });
  }

  /** Hoot intro/outro hint. The card comes from the Hoot hints builder; it no-ops when the case
   *  has no line. Resolves when the card is dismissed (or never appeared). */
  function showHint(caseId: string, where: 'intro' | 'outro'): Promise<void> {
    return hasHint(caseId, where).then(async (yes) => {
      if (!yes) return;
      await new Promise<void>((resolve) => {
        const wrap = el('div', 'cp-hint-overlay');
        let done = false;
        const finish = () => { if (done) return; done = true; mo.disconnect(); wrap.remove(); resolve(); };
        const mo = new MutationObserver(() => { if (!wrap.children.length) finish(); });
        document.body.append(wrap);
        mo.observe(wrap, { childList: true });
        renderHintOverlay(wrap, caseId, where);
        window.setTimeout(() => { if (!wrap.querySelector('.hoot-hint')) finish(); }, 2000); // content failed to load
        window.setTimeout(finish, 60000); // never trap the flow
      });
    });
  }

  function noteCard(note: NoteV): Promise<void> {
    return modal((box, close) => {
      box.append(el('h3', null, 'A page of wisdom stirs'));
      box.append(el('span', 'cp-note-theme', note.theme));
      box.append(el('p', null, note.text));
      const row = el('div', 'cp-modal-actions');
      const keep = el('button', 'cta', 'File the note in the Book'); keep.type = 'button';
      keep.addEventListener('click', () => {
        keep.disabled = true;
        void post<{ status: string }>('/api/campaign/open-note', { caseId: note.caseId }).then(() => { play('paper'); close(); });
      });
      const later = el('button', 'ghost', 'Later'); later.type = 'button'; later.addEventListener('click', close);
      row.append(keep, later);
      box.append(row);
    });
  }

  function choiceCard(pc: PendingChoice): Promise<void> {
    return modal((box, close) => {
      box.append(el('h3', null, 'A decision to make'));
      if (pc.prompt) box.append(el('p', null, pc.prompt));
      box.append(el('p', 'muted', 'This choice is permanent.'));
      const err = el('p', 'cp-err'); err.style.display = 'none';
      const row = el('div', 'cp-modal-actions');
      pc.options.forEach((o) => {
        const b = el('button', 'cp-opt', o.label); b.type = 'button';
        b.addEventListener('click', () => {
          row.querySelectorAll('button').forEach((x) => { (x as HTMLButtonElement).disabled = true; });
          void post<{ status: string; message?: string }>('/api/campaign/choice', { choiceId: pc.id, setsFlag: o.setsFlag }).then((r) => {
            if (r.status === 'ok') { play('stamp'); toast('Decision recorded.'); close(); }
            else { err.textContent = r.message ?? 'That choice is not available.'; err.style.display = ''; row.querySelectorAll('button').forEach((x) => { (x as HTMLButtonElement).disabled = false; }); }
          });
        });
        row.append(b);
      });
      const later = el('button', 'ghost', 'Decide later'); later.type = 'button'; later.addEventListener('click', close);
      box.append(err, row, later);
    });
  }

  function bookScreen(celebrateId?: string): Promise<void> {
    return (async () => {
      const s = await fetchState();
      if (!s) return;
      await new Promise<void>((resolve) => {
        root.classList.remove('verdict-bg');
        const box = el('div', 'cp-book');
        root.replaceChildren(bar('Book of Wisdom', () => { play('paper'); resolve(); }, 'Back to the map'), box);
        const ctl = mountBook(box, s.book, {});
        if (celebrateId) { play('achievement'); ctl.celebrate(celebrateId); }
      });
    })();
  }

  async function endingScreen(): Promise<void> {
    let r: EndingApi;
    try { r = (await (await fetch('/api/campaign/ending')).json()) as EndingApi; }
    catch { toast('The ending could not be read. Try again.'); return; }
    if (!r.ending) { await goMap(); return; }
    root.classList.remove('verdict-bg');
    root.replaceChildren(bar('The ending', () => { void goMap(); }, 'Back to the map'));
    const card = el('section', 'mys-card cp-ending');
    card.append(el('p', 'cp-ending-kicker', 'Season One - The Secrets of the Old City'));
    card.append(el('h1', 'cp-ending-name', r.ending.name));
    card.append(el('p', 'cp-ending-text', r.ending.text));
    // Epilogue slot: the confession builder's hoot_path choice fills this line.
    const slot = el('div', 'cp-epilogue');
    if (r.epilogue) slot.append(el('p', null, r.epilogue));
    card.append(slot);
    root.append(card);
    if (r.e5) {
      const e5 = el('section', 'mys-card cp-e5');
      e5.append(el('small', null, 'A further page turns'));
      e5.append(el('h3', null, `${r.e5.key}: ${r.e5.name}`));
      const open = el('button', 'cta', 'Turn the page'); open.type = 'button';
      open.addEventListener('click', () => { void e5Scene(); });
      e5.append(open);
      root.append(e5);
    }
    const row = el('div', 'foot');
    const bookBtn = el('button', 'ghost', 'Open the Book of Wisdom');
    bookBtn.addEventListener('click', () => { void bookScreen().then(() => endingScreen()); });
    const mapBtn = el('button', 'cta', 'Back to the Old City');
    mapBtn.addEventListener('click', () => { void goMap(); });
    row.append(mapBtn, bookBtn);
    root.append(row);
    void post('/api/campaign/ending-seen', {}).catch(() => undefined);
  }

  /** The full E5 scene (the confession builder's styled surface), opened from the ending teaser. */
  async function e5Scene(): Promise<void> {
    try {
      const [content, st] = await Promise.all([
        fetchHootContent(),
        (await fetch('/api/campaign/hoot/state')).json() as Promise<HootStateApi>,
      ]);
      root.replaceChildren(bar('Ending E5', () => { void endingScreen(); }, 'Back'));
      const box = el('div');
      root.append(box);
      if (!mountEndingE5(box, content, st, () => { void goMap(); })) box.remove();
    } catch { toast('The page could not be turned. Try again.'); }
  }

  async function startCase(step: StepView, replay: boolean): Promise<void> {
    unlock(); play('doors');
    await hootSnapshot();
    await showHint(step.caseId, 'intro'); // the player reads Hoot's line before the case opens
    void openMystery(h, step.caseId, () => { void afterCase(step); }, campaignApi(step.caseId, replay));
  }

  function doneChooser(step: StepView, s: StateOk): void {
    void modal((box, close) => {
      box.append(el('h3', null, step.title));
      box.append(el('p', 'muted', `${step.location} - solved. Seal Marks can still be found here on a replay.`));
      const row = el('div', 'cp-modal-actions');
      const ruling = el('button', 'cp-opt', 'See my ruling'); ruling.type = 'button';
      ruling.addEventListener('click', () => { close(); startCase(step, false); });
      row.append(ruling);
      const replay = el('button', 'cp-opt', 'Replay the investigation'); replay.type = 'button';
      replay.addEventListener('click', () => { close(); startCase(step, true); });
      row.append(replay);
      if (step.choicePending) {
        const pc = s.pendingChoices.find((x) => x.id === step.choicePending);
        if (pc) {
          const dec = el('button', 'cp-opt', 'Make the decision that waits here'); dec.type = 'button';
          dec.addEventListener('click', () => { close(); void choiceCard(pc).then(() => goMap()); });
          row.append(dec);
        }
      }
      const cancel = el('button', 'ghost', 'Cancel'); cancel.type = 'button'; cancel.addEventListener('click', close);
      box.append(row, cancel);
    });
  }

  async function afterCase(step: StepView): Promise<void> {
    const s = await fetchState();
    if (!s) return;
    await hootToastNew();
    const now = s.view.steps.find((x) => x.caseId === step.caseId);
    const newly = !before.solved.has(step.caseId) && now?.state === 'done';
    const sealsUp = s.view.sealsFound > before.seals;
    const gotEnding = !!s.view.ending && !before.ending;
    before = snapshot(s);
    if (!newly) {
      if (sealsUp) { play('stamp'); toast(`Seal Mark recorded (${s.view.sealsFound} of ${s.view.sealsPossible}).`); }
      await goMap();
      if (gotEnding) { await confessionScene(); await endingScreen(); }
      return;
    }
    play('correct');
    await showHint(step.caseId, 'outro');
    const note = s.notes.find((n) => n.caseId === step.caseId && !n.opened);
    if (note) await noteCard(note);
    const pend = s.pendingChoices.find((pc) => pc.after === step.caseId);
    if (pend) await choiceCard(pend);
    await bookScreen(`page-${step.page.number}`);
    await goMap();
    if (gotEnding) { await confessionScene(); await endingScreen(); }
  }

  /** Earned-secret snapshot: toasts fire only for achievements earned during this visit. */
  let hootEarned: string[] | null = null;
  async function hootSnapshot(): Promise<void> {
    try { hootEarned = ((await (await fetch('/api/campaign/hoot/state')).json()) as HootStateApi).achievements ?? []; }
    catch { hootEarned = null; }
  }
  async function hootToastNew(): Promise<void> {
    if (!hootEarned) return;
    try {
      const r = (await (await fetch('/api/campaign/hoot/achievements')).json()) as { achievements: HootAchievementView[] };
      for (const v of r.achievements) if (v.unlocked && !hootEarned.includes(v.id)) { showHootAchievementToast(v); hootEarned.push(v.id); }
    } catch { /* toasts are additive */ }
  }

  /** The secret-achievement collection: locked tiles show no name or flavor. */
  async function hootCollection(): Promise<void> {
    try {
      const r = (await (await fetch('/api/campaign/hoot/achievements')).json()) as { achievements: HootAchievementView[] };
      await modal((box) => {
        box.append(el('h3', null, 'Keepsakes'));
        const grid = el('div'); box.append(grid);
        mountHootAchievements(grid, r.achievements);
      });
    } catch { toast('The secrets could not be read. Try again.'); }
  }

  /** Hoot's confession: once, after the correct finale verdict lands, before the ending card.
   *  Skipped when already chosen (replay path) or unavailable. Never blocks the ending. */
  async function confessionScene(): Promise<void> {
    try {
      const st = (await (await fetch('/api/campaign/hoot/state')).json()) as HootStateApi;
      if (!st.confessionAvailable || st.choice) return;
      await new Promise<void>((resolve) => {
        root.classList.remove('verdict-bg');
        root.replaceChildren();
        void startConfession(root, { onDone: () => resolve() }).then((ctl) => { if (!ctl) resolve(); });
      });
      await hootToastNew();
    } catch { /* additive scene; on any failure the ending still plays */ }
  }

  function lockNote(step: StepView, s: StateOk): string {
    if (step.missing.includes(PALACE_FLAG))
      return `The Palace is sealed. It opens at 4 Seal Marks; you hold ${s.view.sealsFound} of ${s.view.sealsPossible}. Replay earlier cases to find the marks you missed.`;
    return 'Solve the earlier cases of the Old City first.';
  }

  function renderMap(s: StateOk): void {
    before = snapshot(s);
    root.classList.remove('verdict-bg');
    root.replaceChildren(bar('The Old City', onBack, 'Back to the court'));

    const stage = el('section', 'mys-stage');
    stage.append(el('div', 'bg'));
    const hero = el('section', 'mys-hero');
    const hw = el('div', 'hoot-sprite'); hw.innerHTML = hootImg(s.view.steps.some((x) => x.state === 'done') ? 'hoot-hero' : 'hoot-welcome', 110);
    hero.append(hw);
    const t = el('div', 'mys-title');
    t.append(el('small', null, 'Season One'), el('h1', null, s.title));
    hero.append(t); stage.append(hero);
    root.append(stage);

    const chips = el('div', 'cp-chips');
    chips.append(el('span', 'cp-chip', `Seal Marks ${s.view.sealsFound}/${s.view.sealsPossible}`));
    chips.append(el('span', 'cp-chip', `Pages ${s.book.progress.recovered}/${s.book.progress.total}`));
    chips.append(el('span', 'cp-chip' + (s.view.palaceOpen ? ' cp-chip-gold' : ''), s.view.palaceOpen ? 'The Palace is open' : 'The Palace is sealed'));
    const secrets = el('button', 'cp-chip cp-chip-btn', 'Keepsakes'); secrets.type = 'button';
    secrets.addEventListener('click', () => { void hootCollection(); });
    chips.append(secrets);
    root.append(chips);

    // A pending story decision gets a banner (it can also be made from the case node).
    for (const pc of s.pendingChoices) {
      const step = s.view.steps.find((x) => x.caseId === pc.caseId);
      const b = el('button', 'cp-banner');
      b.append(el('span', null, '\u2756'));
      const d = el('span'); d.append(el('strong', null, 'A decision waits'), el('small', null, step ? `${step.location} - ${step.title}` : pc.id));
      b.append(d);
      b.addEventListener('click', () => { void choiceCard(pc).then(() => goMap()); });
      root.append(b);
    }
    const unread = s.notes.filter((n) => !n.opened);
    for (const n of unread) {
      const b = el('button', 'cp-banner');
      b.append(el('span', null, '\u2756'));
      const d = el('span'); d.append(el('strong', null, 'An unread wisdom note'), el('small', null, `Page ${n.page} - ${n.theme}`));
      b.append(d);
      b.addEventListener('click', () => { void noteCard(n).then(() => goMap()); });
      root.append(b);
    }

    const pathCard = el('section', 'mys-card cp-path-card');
    pathCard.append(el('h3', null, 'The road through the Old City'));
    const list = el('ol', 'cp-path');
    for (const step of s.view.steps) {
      const li = el('li', 'cp-node-wrap');
      const b = el('button', `cp-node cp-node-${step.state}`);
      b.type = 'button';
      b.append(el('span', 'cp-node-n', String(step.n)));
      const mid = el('span', 'cp-node-loc');
      mid.append(el('strong', null, step.location), el('small', null, step.title));
      if (step.choicePending) mid.append(el('span', 'cp-node-pending', 'Decision waits'));
      b.append(mid);
      const st = el('span', 'cp-node-state');
      if (step.state === 'done') st.innerHTML = `${ico('check', 16)}<span>Solved</span>`;
      else if (step.state === 'available') st.innerHTML = '<span>Enter</span>';
      else st.innerHTML = `${LOCK_SVG}<span>Locked</span>`;
      b.append(st);
      if (step.state === 'locked') {
        b.disabled = true;
        b.setAttribute('aria-label', `${step.location}, locked. ${lockNote(step, s)}`);
      } else {
        b.setAttribute('aria-label', `${step.location}: ${step.title}, ${step.state === 'done' ? 'solved' : 'available'}`);
        b.addEventListener('click', () => { play('paper'); if (step.state === 'available') startCase(step, false); else doneChooser(step, s); });
      }
      li.append(b);
      if (step.state === 'locked' && step.missing.includes(PALACE_FLAG)) li.append(el('p', 'cp-lock-note', lockNote(step, s)));
      list.append(li);
    }
    pathCard.append(list);
    root.append(pathCard);

    const row = el('div', 'foot');
    const bookBtn = el('button', 'ghost', `Book of Wisdom (${s.book.progress.recovered}/${s.book.progress.total})`);
    bookBtn.addEventListener('click', () => { play('paper'); void bookScreen().then(() => goMap()); });
    row.append(bookBtn);
    if (s.view.ending) {
      const end = el('button', 'cta', 'Read the ending');
      end.addEventListener('click', () => { play('doors'); void endingScreen(); });
      row.append(end);
    }
    root.append(row);
  }

  async function goMap(): Promise<void> {
    const s = await fetchState();
    if (s) renderMap(s);
  }

  root.replaceChildren(el('p', 'muted center', 'Walking to the Old City...'));
  await goMap();
}
