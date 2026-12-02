import type { ConfrontPublic } from '../../shared/puzzles-v3';
import { btn, DEFAULT_ASSETS, h, img, statusEl } from './v3-util';
import type { MountOptions, Submit } from './v3-util';
import { play } from '../audio';

type Reply = { statement: string; evidence: string; state: 'holds' | 'wavers' | 'cracks'; line: string; note?: string };

/** Courtroom confrontation. Pick one of the witness's statements and one piece of evidence. Replies come from the server. */
export function mount(root: HTMLElement, spec: ConfrontPublic, submit: Submit, opts: MountOptions = {}): void {
  const assets = opts.assetBase ?? DEFAULT_ASSETS;
  root.textContent = '';
  const card = h('section', 'pv3 pv3-confront');
  card.setAttribute('aria-label', 'Courtroom confrontation');
  card.style.setProperty('--pv3-scene', `url("${assets}scene_courthouse.webp")`);
  const head = h('div', 'pv3-head');
  head.append(img(`${assets}ev_lock.webp`, 'pv3-ico'), h('h3', 'pv3-title', `Confront ${spec.witnessName}`));
  card.append(head, h('p', 'pv3-intro', spec.intro));

  const challenges: Array<{ statement: string; evidence: string }> = [];
  let stmt: string | null = null; let ev: string | null = null; let busy = false; let broken = 0; let solved = false;

  const stage = h('div', 'pv3-witness');
  const bubble = h('p', 'pv3-bubble', 'The clerk waits, hands folded.');
  const state = h('p', 'pv3-state', '');
  stage.append(h('span', 'pv3-wname', spec.witnessName), bubble, state);
  const note = h('p', 'pv3-note'); note.hidden = true;

  card.append(stage, note, h('h4', 'pv3-sub', '1. Pick his statement'));
  const sBox = h('div', 'pv3-stmts'); sBox.setAttribute('role', 'radiogroup'); sBox.setAttribute('aria-label', 'Statements');
  const sBtns = spec.statements.map((s) => {
    const b = h('button', 'pv3-stmt'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.append(h('span', 'pv3-q', s.text), h('span', 'pv3-a', `"${s.answer}"`));
    b.addEventListener('click', () => { stmt = s.id; render(); }); sBox.append(b); return { s, b };
  });
  if (!spec.statements.length) sBox.append(h('p', 'pv3-empty', `${spec.witnessName} has not said anything yet. Close this, open People, and ask him his questions. What he says will be listed here to challenge.`));
  card.append(sBox, h('h4', 'pv3-sub', '2. Lay evidence before him'));
  const eBox = h('div', 'pv3-evs'); eBox.setAttribute('role', 'radiogroup'); eBox.setAttribute('aria-label', 'Evidence');
  const eBtns = spec.evidence.map((e) => {
    const b = h('button', 'pv3-ev'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
    b.append(h('span', 'pv3-evt', e.title), h('span', 'pv3-evg', e.glance));
    b.addEventListener('click', () => { ev = e.id; render(); }); eBox.append(b); return { e, b };
  });
  const go = btn('Challenge', 'pv3-btn-primary');
  const status = statusEl();
  const log = h('ol', 'pv3-log'); log.setAttribute('aria-label', 'Challenges so far');
  card.append(eBox, go, status, h('h4', 'pv3-sub', 'Your challenges'), log);

  function render(): void {
    for (const { s, b } of sBtns) { const on = stmt === s.id; b.setAttribute('aria-checked', String(on)); b.classList.toggle('pv3-on', on); }
    for (const { e, b } of eBtns) { const on = ev === e.id; b.setAttribute('aria-checked', String(on)); b.classList.toggle('pv3-on', on); }
    go.disabled = busy || solved || !stmt || !ev;
  }
  go.addEventListener('click', async () => {
    if (!stmt || !ev) return;
    busy = true; render(); status.className = 'pv3-status'; status.textContent = '';
    const next = [...challenges, { statement: stmt, evidence: ev }];
    try {
      const r = await submit({ challenges: next });
      const d = r.detail as { replies?: Reply[]; broken?: number } | undefined;
      const last = d?.replies?.[d.replies.length - 1];
      if (last) play(last.state === 'holds' ? 'confrontHold' : last.state === 'wavers' ? 'confrontWaver' : 'confrontCrack');
      if (!last) { status.className = 'pv3-status pv3-bad'; status.textContent = r.message ?? 'That could not be read.'; return; }
      challenges.push(next[next.length - 1]!);
      broken = d?.broken ?? broken;
      bubble.textContent = `"${last.line}"`;
      state.textContent = last.state === 'cracks' ? 'He falters.' : last.state === 'wavers' ? 'He hesitates, then holds.' : 'He does not move.';
      state.dataset.state = last.state;
      if (last.note) { note.hidden = false; note.textContent = last.note; }
      const li = h('li', `pv3-log-line pv3-${last.state}`);
      const sName = spec.statements.find((s) => s.id === last.statement)!.text;
      const eName = spec.evidence.find((x) => x.id === last.evidence)!.title;
      li.textContent = `${eName} against "${sName}": ${last.state === 'cracks' ? 'broke the claim' : last.state === 'wavers' ? 'he wavered' : 'no effect'}`;
      log.prepend(li);
      status.className = `pv3-status ${r.correct ? 'pv3-ok' : ''}`;
      status.textContent = r.message ?? `${broken} claims broken.`;
      if (r.correct) { solved = true; card.classList.add('pv3-solved'); }
    } catch { status.className = 'pv3-status pv3-bad'; status.textContent = 'Could not check that. Try again.'; }
    finally { busy = false; render(); }
  });
  root.append(card);
  render();
}
