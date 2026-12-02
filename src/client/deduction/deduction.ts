/**
 * Deduction board component. Every action works by tapping; dragging a grip is an optional shortcut for the same actions.
 * State lives in a shared Board (src/shared/deduction.ts). This file only draws it and calls apply().
 * The server decides the hint count, the tier and the score; nothing here is trusted for those.
 */
import './deduction.css';
import { LIMITS, apply, compareLanes, emptyBoard, toSubmission, unplaced } from '../../shared/deduction.ts';
import type { Action, Board, BoardContext, Submission } from '../../shared/deduction.ts';
import { DIFFICULTY, HINT_RULES, hintDecision } from '../../shared/deduction-scoring.ts';
import type { Hint, Tier } from '../../shared/deduction-scoring.ts';
import type { NotebookEntry, PublicMystery, Ref } from '../../shared/mystery-types.ts';

export type HintReply = { ok: true; hint: Hint; hintsUsed: number } | { ok: false; message: string };
export type DeductionProps = {
  mystery: PublicMystery;
  notebook: NotebookEntry[];
  tier: Tier;
  board?: Board | null;
  /** Server-stored hint count for this player and case. Display only. */
  hintsUsed: number;
  onChange: (b: Board) => void;
  /** Must call the server hint route. The server picks the level, counts it and may refuse. */
  requestHint: () => Promise<HintReply>;
  /** Called with the submission built from the leading idea; the integrator posts it to the existing verdict route. */
  onSubmit?: (s: Submission) => void;
  /** Base URL of the Hoot pose images, default '/art/hoot/'. */
  hootBase?: string;
  /** Tab to open first. Defaults to the desk. */
  startTab?: Tab;
};
export type Tab = 'desk' | 'links' | 'time' | 'ideas';
const TABS: Array<[Tab, string]> = [['desk', 'Desk'], ['links', 'Links'], ['time', 'Timelines'], ['ideas', 'Ideas']];

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const short = (s: string, n = 56): string => (s.length > n ? `${s.slice(0, n - 1)}\u2026` : s);

export function mount(root: HTMLElement, props: DeductionProps): { destroy: () => void; board: () => Board } {
  const m = props.mystery;
  const entries = new Map(props.notebook.map((e) => [e.ref, e]));
  const ctx: BoardContext = {
    caseId: m.id, known: new Set(entries.keys()), verdictIds: m.verdicts.map((v) => v.id), reasonIds: m.reasons.map((r) => r.id),
    maxSupport: m.maxSupport, maxContradictions: m.maxContradictions,
  };
  let board: Board = props.board && props.board.caseId === m.id ? props.board : emptyBoard(m.id);
  let tab: Tab = props.startTab ?? 'desk';
  let selected: Ref | null = null;
  let pick: { kind: 'backs' | 'mark'; from: Ref } | null = null;
  let status = '';
  let hintText: Hint | null = null;
  let hintsUsed = props.hintsUsed;
  let hintBusy = false;
  let cmp: [string, string] | null = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rule = DIFFICULTY[props.tier];

  const who = (r: Ref): string => entries.get(r)?.label ?? r;
  const verdictText = (id: string): string => m.verdicts.find((v) => v.id === id)?.text ?? id;
  const reasonText = (id: string | null): string => (id ? (m.reasons.find((v) => v.id === id)?.text ?? id) : 'No reason chosen yet');
  const all = (): Ref[] => props.notebook.map((e) => e.ref);

  function act(a: Action, ok?: string): boolean {
    const r = apply(board, a, ctx);
    if (!r.ok) { status = r.message.charAt(0).toUpperCase() + r.message.slice(1) + '.'; render(); return false; }
    board = r.board; status = ok ?? ''; props.onChange(board); render(); return true;
  }

  // ---------- small builders ----------
  const btn = (label: string, cls: string, fn: () => void, fk?: string, aria?: string): HTMLButtonElement => {
    const b = h('button', `dd-btn ${cls}`, label); b.type = 'button'; b.addEventListener('click', fn);
    if (fk) b.dataset.fk = fk; if (aria) b.setAttribute('aria-label', aria); return b;
  };
  const select = (opts: Array<[string, string]>, placeholder: string, label: string, fn: (v: string) => void, fk: string): HTMLSelectElement => {
    const s = h('select', 'dd-select'); s.setAttribute('aria-label', label); s.dataset.fk = fk;
    const p = h('option', null, placeholder); p.value = ''; s.append(p);
    for (const [v, t] of opts) { const o = h('option', null, short(t, 48)); o.value = v; s.append(o); }
    s.addEventListener('change', () => { if (s.value) fn(s.value); });
    return s;
  };
  const refOpts = (filter: (r: Ref) => boolean): Array<[string, string]> => all().filter(filter).map((r) => [r, who(r)]);

  // ---------- clue card ----------
  function card(r: Ref, opts: { target?: boolean } = {}): HTMLElement {
    const e = entries.get(r)!;
    const isSel = selected === r; const pinned = board.pinned.includes(r);
    const links = board.links.filter((l) => l.a === r || l.b === r);
    const c = h('div', `dd-card${isSel ? ' dd-sel' : ''}${opts.target ? ' dd-target' : ''}${r.startsWith('e:') ? ' dd-obj' : ' dd-stmt'}`);
    c.dataset.ref = r;
    const grip = h('button', 'dd-grip', '\u283F'); grip.type = 'button'; grip.setAttribute('aria-hidden', 'true'); grip.tabIndex = -1; grip.title = 'Drag onto the pin tray, a folder or a timeline';
    grip.addEventListener('pointerdown', (ev) => startDrag(ev, r));
    const main = h('button', 'dd-main'); main.type = 'button'; main.dataset.fk = `card:${r}`;
    main.setAttribute('aria-pressed', String(isSel));
    main.append(h('span', 'dd-who', e.who), h('strong', 'dd-title', e.label), h('span', 'dd-text', e.text));
    main.addEventListener('click', () => {
      if (pick) { choose(r); return; }
      selected = selected === r ? null : r; status = ''; render();
    });
    const tags = h('div', 'dd-tags');
    if (pinned) tags.append(h('span', 'dd-tag', 'Pinned'));
    const f = board.folders.find((x) => x.refs.includes(r)); if (f) tags.append(h('span', 'dd-tag', f.name));
    if (links.length) tags.append(h('span', 'dd-tag', `${links.length} link${links.length === 1 ? '' : 's'}`));
    c.append(grip, main, tags);
    return c;
  }

  function choose(r: Ref): void {
    if (!pick) return;
    const p = pick; if (r === p.from) { pick = null; status = ''; render(); return; }
    pick = null;
    if (p.kind === 'backs') act({ type: 'connect', statement: p.from, evidence: r }, 'Connected. Only you decide whether it holds.');
    else act({ type: 'mark', a: p.from, b: r }, 'Clash marked by you. Hoot never marks clashes for you.');
  }

  // ---------- action bar for the selected clue ----------
  function actionBar(): HTMLElement | null {
    if (pick) {
      const bar = h('div', 'dd-bar dd-pick'); bar.setAttribute('role', 'group');
      bar.append(h('p', 'dd-bar-text', pick.kind === 'backs' ? `Tap the object that backs "${short(who(pick.from), 40)}".` : `Tap the clue that cannot be true together with "${short(who(pick.from), 40)}".`),
        btn('Cancel', 'dd-ghost', () => { pick = null; render(); }, 'pick-cancel'));
      return bar;
    }
    if (!selected) return null;
    const r = selected; const bar = h('div', 'dd-bar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Actions for the selected clue');
    bar.append(h('p', 'dd-bar-text', short(who(r), 60)));
    const row = h('div', 'dd-row');
    row.append(board.pinned.includes(r) ? btn('Unpin', 'dd-ghost', () => act({ type: 'unpin', ref: r }), 'bar-pin') : btn('Pin', 'dd-go', () => act({ type: 'pin', ref: r }, 'Pinned.'), 'bar-pin'));
    if (r.startsWith('q:')) row.append(btn('Back it with\u2026', 'dd-ghost', () => { pick = { kind: 'backs', from: r }; render(); }, 'bar-backs'));
    row.append(btn('Clashes with\u2026', 'dd-ghost', () => { pick = { kind: 'mark', from: r }; render(); }, 'bar-mark'));
    bar.append(row);
    const row2 = h('div', 'dd-row');
    if (board.folders.length) row2.append(select(board.folders.map((f) => [f.id, f.name]), 'To folder\u2026', 'Move to folder', (v) => act({ type: 'folderAdd', id: v, ref: r }, 'Moved.'), 'bar-folder'));
    if (board.lanes.length) row2.append(select(board.lanes.map((l) => [l.id, l.label]), 'To timeline\u2026', 'Add to timeline', (v) => act({ type: 'laneAdd', id: v, ref: r }, 'Added to the timeline.'), 'bar-lane'));
    const lead = board.hypotheses.find((x) => x.id === board.leading);
    if (lead) row2.append(btn(lead.support.includes(r) ? 'Uncite' : 'Cite for idea', 'dd-ghost', () => act({ type: lead.support.includes(r) ? 'uncite' : 'cite', hypothesisId: lead.id, ref: r }), 'bar-cite'));
    if (row2.children.length) bar.append(row2);
    return bar;
  }

  // ---------- tabs ----------
  function desk(): HTMLElement {
    const s = h('section', 'dd-sec');
    const tray = h('div', 'dd-drop dd-tray'); tray.dataset.drop = 'pin';
    tray.append(h('h3', null, `Pinned (${board.pinned.length}/${LIMITS.pinned})`));
    if (!board.pinned.length) tray.append(h('p', 'dd-muted', 'Pin the documents you want in sight. Tap a clue, then Pin.'));
    for (const r of board.pinned) { const c = h('div', 'dd-pin'); c.append(h('span', null, short(who(r), 52)), btn('\u2715', 'dd-x', () => act({ type: 'unpin', ref: r }), `unpin:${r}`, `Unpin ${who(r)}`)); tray.append(c); }
    s.append(tray);

    const fh = h('div', 'dd-rowhead'); fh.append(h('h3', null, 'Folders'));
    const name = h('input', 'dd-input'); name.type = 'text'; name.maxLength = LIMITS.groupName; name.placeholder = 'New folder name'; name.setAttribute('aria-label', 'New folder name'); name.dataset.fk = 'folder-name';
    const add = () => { const id = `f${Date.now().toString(36)}${board.folders.length}`; if (act({ type: 'folder', id, name: name.value || 'Folder' }, 'Folder added.')) focusKey = 'folder-name'; };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    fh.append(name, btn('Add folder', 'dd-ghost', add, 'folder-add'));
    s.append(fh);
    for (const f of board.folders) {
      const box = h('div', 'dd-drop dd-folder'); box.dataset.drop = `folder:${f.id}`;
      const top = h('div', 'dd-rowhead'); top.append(h('h4', null, `${f.name} (${f.refs.length})`), btn('Delete', 'dd-ghost dd-small', () => act({ type: 'folderDelete', id: f.id }), `fdel:${f.id}`, `Delete folder ${f.name}`));
      box.append(top);
      if (!f.refs.length) box.append(h('p', 'dd-muted', 'Empty. Select a clue, then Move to folder.'));
      for (const r of f.refs) { const c = h('div', 'dd-pin'); c.append(h('span', null, short(who(r), 52)), btn('\u2715', 'dd-x', () => act({ type: 'folderRemove', ref: r }), `fr:${r}`, `Take ${who(r)} out of ${f.name}`)); box.append(c); }
      s.append(box);
    }
    const left = unplaced(board, all());
    s.append(h('h3', null, `Clues (${props.notebook.length})`));
    if (rule.unreadMarkers && left.length) s.append(h('p', 'dd-muted', `${left.length} not placed on the board yet.`));
    for (const r of all()) { const c = card(r, { target: !!pick && pick.from !== r && (pick.kind === 'mark' || r.startsWith('e:')) }); if (rule.unreadMarkers && left.includes(r)) c.classList.add('dd-new'); s.append(c); }
    const unopened = m.evidence.filter((e) => !ctx.known.has(`e:${e.id}`));
    if (unopened.length) {
      s.append(h('h3', null, 'Not opened yet'));
      for (const e of unopened) { const c = h('div', 'dd-card dd-closed'); c.append(h('span', 'dd-who', e.kind), h('strong', 'dd-title', e.title), h('span', 'dd-text', rule.unreadMarkers ? 'Unopened. Inspect it in the case file to add it here.' : 'Unopened.')); s.append(c); }
    }
    return s;
  }

  function links(): HTMLElement {
    const s = h('section', 'dd-sec');
    s.append(h('h3', null, 'Connect a statement to an object'));
    const row = h('div', 'dd-row');
    let st = '', ob = '';
    row.append(select(refOpts((r) => r.startsWith('q:')), 'Statement', 'Statement', (v) => { st = v; }, 'lk-st'), select(refOpts((r) => r.startsWith('e:')), 'Object', 'Object', (v) => { ob = v; }, 'lk-ob'),
      btn('Connect', 'dd-go', () => { if (st && ob) act({ type: 'connect', statement: st, evidence: ob }, 'Connected.'); else { status = 'Pick a statement and an object first.'; render(); } }, 'lk-go'));
    s.append(row);
    const backs = board.links.filter((l) => l.kind === 'backs');
    if (!backs.length) s.append(h('p', 'dd-muted', 'No connections yet.'));
    for (const l of backs) {
      const c = h('div', 'dd-link'); c.append(h('span', 'dd-lk', short(who(l.a), 40)), h('span', 'dd-arrow', '\u2192'), h('span', 'dd-lk', short(who(l.b), 40)),
        btn('\u2715', 'dd-x', () => act({ type: 'disconnect', statement: l.a, evidence: l.b }), `dc:${l.id}`, 'Remove this connection')); s.append(c);
    }
    s.append(h('h3', null, `Clashes you mark (${board.links.filter((l) => l.kind === 'contradicts').length}/${LIMITS.marks})`));
    s.append(h('p', 'dd-muted', `Two things that cannot both be true. You mark them. Hoot never does, and the court only counts up to ${m.maxContradictions} when you deliver.`));
    const row2 = h('div', 'dd-row'); let a = '', b = '';
    row2.append(select(refOpts(() => true), 'First clue', 'First clue', (v) => { a = v; }, 'mk-a'), select(refOpts(() => true), 'Second clue', 'Second clue', (v) => { b = v; }, 'mk-b'),
      btn('Mark clash', 'dd-go', () => { if (a && b) act({ type: 'mark', a, b }, 'Clash marked by you.'); else { status = 'Pick two clues first.'; render(); } }, 'mk-go'));
    s.append(row2);
    const marks = board.links.filter((l) => l.kind === 'contradicts');
    if (!marks.length) s.append(h('p', 'dd-muted', 'No clashes marked yet.'));
    marks.forEach((l, i) => {
      const c = h('div', 'dd-link dd-clash'); c.append(h('span', 'dd-lk', short(who(l.a), 40)), h('span', 'dd-arrow', '\u2260'), h('span', 'dd-lk', short(who(l.b), 40)));
      if (i >= m.maxContradictions) c.append(h('span', 'dd-tag', 'Over the limit: not cited'));
      c.append(btn('\u2715', 'dd-x', () => act({ type: 'unmark', a: l.a, b: l.b }), `um:${l.id}`, 'Remove this clash'));
      s.append(c);
    });
    return s;
  }

  function time(): HTMLElement {
    const s = h('section', 'dd-sec');
    s.append(h('p', 'dd-muted', 'Order what happened, as each account tells it. Use two timelines to compare two accounts. Only your own ordering is compared.'));
    const nm = h('input', 'dd-input'); nm.type = 'text'; nm.maxLength = LIMITS.laneLabel; nm.placeholder = 'Timeline name, for example a witness'; nm.setAttribute('aria-label', 'Timeline name'); nm.dataset.fk = 'lane-name';
    const addLane = () => { const id = `l${board.lanes.length + 1}${Date.now().toString(36)}`; if (act({ type: 'lane', id, label: nm.value || 'Timeline', refs: [] }, 'Timeline added.')) focusKey = 'lane-name'; };
    nm.addEventListener('keydown', (e) => { if (e.key === 'Enter') addLane(); });
    const top = h('div', 'dd-rowhead'); top.append(nm, btn('Add timeline', 'dd-go', addLane, 'lane-add')); s.append(top);
    for (const l of board.lanes) {
      const box = h('div', 'dd-drop dd-lane'); box.dataset.drop = `lane:${l.id}`;
      const head = h('div', 'dd-rowhead'); head.append(h('h4', null, `${l.label} (${l.refs.length}/${LIMITS.laneItems})`), btn('Delete', 'dd-ghost dd-small', () => act({ type: 'laneDelete', id: l.id }), `ld:${l.id}`, `Delete timeline ${l.label}`));
      box.append(head);
      if (!l.refs.length) box.append(h('p', 'dd-muted', 'Empty. Add a clue below, or select one on the Desk.'));
      const ol = h('ol', 'dd-steps');
      l.refs.forEach((r, i) => {
        const li = h('li', 'dd-step'); li.append(h('span', 'dd-n', String(i + 1)), h('span', 'dd-lk', short(who(r), 52)));
        const mv = h('span', 'dd-mv');
        const up = btn('\u2191', 'dd-x', () => act({ type: 'laneMove', id: l.id, ref: r, by: -1 }), `up:${l.id}:${r}`, `Move ${who(r)} earlier`); up.disabled = i === 0;
        const dn = btn('\u2193', 'dd-x', () => act({ type: 'laneMove', id: l.id, ref: r, by: 1 }), `dn:${l.id}:${r}`, `Move ${who(r)} later`); dn.disabled = i === l.refs.length - 1;
        mv.append(up, dn, btn('\u2715', 'dd-x', () => act({ type: 'laneRemove', id: l.id, ref: r }), `lx:${l.id}:${r}`, `Remove ${who(r)} from ${l.label}`));
        li.append(mv); ol.append(li);
      });
      box.append(ol);
      box.append(select(refOpts((r) => !l.refs.includes(r)), 'Add a clue\u2026', `Add a clue to ${l.label}`, (v) => act({ type: 'laneAdd', id: l.id, ref: v }), `la:${l.id}`));
      s.append(box);
    }
    if (board.lanes.length >= 2) {
      const ids = board.lanes.map((l) => l.id);
      const cur: [string, string] = cmp && ids.includes(cmp[0]) && ids.includes(cmp[1]) && cmp[0] !== cmp[1] ? cmp : [ids[0]!, ids[1]!];
      const bx = h('div', 'dd-cmp'); bx.append(h('h3', null, 'Compare two timelines'));
      const row = h('div', 'dd-row');
      const opts = board.lanes.map((l): [string, string] => [l.id, l.label]);
      const sa = select(opts, 'First', 'First timeline', (v) => { cmp = [v, cur[1] === v ? cur[0] : cur[1]]; render(); }, 'cmp-a'); sa.value = cur[0];
      const sb = select(opts, 'Second', 'Second timeline', (v) => { cmp = [cur[0] === v ? cur[1] : cur[0], v]; render(); }, 'cmp-b'); sb.value = cur[1];
      row.append(sa, sb); bx.append(row);
      const A = board.lanes.find((l) => l.id === cur[0])!; const B = board.lanes.find((l) => l.id === cur[1])!;
      const r = compareLanes(A, B);
      const out = h('div', 'dd-cmp-out'); out.setAttribute('aria-live', 'polite');
      out.append(h('p', null, r.shared.length ? (r.reordered.length ? `${r.reordered.length} pair${r.reordered.length === 1 ? ' is' : 's are'} in a different order.` : 'Everything both timelines share is in the same order.') : 'These two timelines share no clues yet.'));
      for (const [x, y] of r.reordered) out.append(h('p', 'dd-diff', `${short(who(x), 34)} comes before ${short(who(y), 34)} in ${A.label}, after it in ${B.label}.`));
      if (r.onlyA.length) out.append(h('p', 'dd-muted', `Only in ${A.label}: ${r.onlyA.map((x) => short(who(x), 28)).join('; ')}`));
      if (r.onlyB.length) out.append(h('p', 'dd-muted', `Only in ${B.label}: ${r.onlyB.map((x) => short(who(x), 28)).join('; ')}`));
      out.append(h('p', 'dd-muted', 'A different order is something to look at, not proof. You decide what it means.'));
      bx.append(out); s.append(bx);
    }
    return s;
  }

  function ideas(): HTMLElement {
    const s = h('section', 'dd-sec');
    s.append(h('p', 'dd-muted', 'An idea is a possible verdict with the evidence you cite for it. Form more than one, test them, set aside the ones that fail. Cite what backs your leading idea: proof earns full marks, a guess earns less.'));
    const formed = new Set(board.hypotheses.map((x) => x.verdictId));
    const open = m.verdicts.filter((v) => !formed.has(v.id));
    if (open.length && board.hypotheses.length < LIMITS.hypotheses) s.append(select(open.map((v): [string, string] => [v.id, v.text]), 'Form an idea\u2026', 'Form an idea about a verdict', (v) => act({ type: 'hypothesis', verdictId: v }, 'Idea formed.'), 'hyp-new'));
    for (const x of board.hypotheses) {
      const lead = board.leading === x.id; const rej = x.status === 'rejected';
      const c = h('div', `dd-idea${lead ? ' dd-lead' : ''}${rej ? ' dd-rej' : ''}`);
      const top = h('div', 'dd-rowhead'); top.append(h('h4', null, verdictText(x.verdictId)), h('span', 'dd-tag', rej ? 'Set aside' : lead ? 'Leading' : 'Open')); c.append(top);
      if (rej) {
        c.append(h('p', 'dd-muted', x.rejectedBecause ? `Set aside because of: ${short(who(x.rejectedBecause), 60)}` : 'Set aside.'));
        c.append(btn('Reopen', 'dd-ghost', () => act({ type: 'reopen', hypothesisId: x.id }, 'Idea reopened.'), `reopen:${x.id}`));
      } else {
        c.append(select(m.reasons.map((r): [string, string] => [r.id, r.text]), x.reasonId ? `Reason: ${short(reasonText(x.reasonId), 40)}` : 'What carries this idea?', 'Reason for this idea', (v) => act({ type: 'setReason', hypothesisId: x.id, reasonId: v }), `reason:${x.id}`));
        c.append(h('p', 'dd-sub', `Cited (${x.support.length}/${m.maxSupport})`));
        if (!x.support.length) c.append(h('p', 'dd-muted', 'Nothing cited yet. A verdict with nothing cited is a guess.'));
        for (const r of x.support) { const li = h('div', 'dd-pin'); li.append(h('span', null, short(who(r), 52)), btn('\u2715', 'dd-x', () => act({ type: 'uncite', hypothesisId: x.id, ref: r }), `uc:${x.id}:${r}`, `Stop citing ${who(r)}`)); c.append(li); }
        c.append(select(refOpts((r) => !x.support.includes(r)), 'Cite a clue\u2026', 'Cite a clue for this idea', (v) => act({ type: 'cite', hypothesisId: x.id, ref: v }), `cite:${x.id}`));
        const row = h('div', 'dd-row');
        if (!lead) row.append(btn('Make leading', 'dd-go', () => act({ type: 'lead', hypothesisId: x.id }, 'This idea now leads.'), `lead:${x.id}`));
        const why = select(refOpts(() => true), 'Because of\u2026', 'Set aside because of', (v) => act({ type: 'reject', hypothesisId: x.id, because: v }, 'Idea set aside.'), `rejwhy:${x.id}`);
        row.append(why, btn('Set aside', 'dd-ghost', () => act({ type: 'reject', hypothesisId: x.id }, 'Idea set aside.'), `rej:${x.id}`));
        c.append(row);
      }
      s.append(c);
    }
    if (!board.hypotheses.length) s.append(h('p', 'dd-muted', 'No ideas yet.'));
    if (props.onSubmit) {
      const sub = toSubmission(board, ctx);
      const box = h('div', 'dd-deliver');
      if (sub.ok) {
        box.append(h('p', null, `You will deliver: ${verdictText(sub.submission.verdictId)}. ${sub.submission.support.length} cited, ${sub.submission.contradictions.length} clash${sub.submission.contradictions.length === 1 ? '' : 'es'}.`));
        box.append(btn('Deliver this verdict', 'dd-primary', () => props.onSubmit!(sub.submission), 'deliver'));
      } else box.append(h('p', 'dd-muted', `Not ready: ${sub.message}.`));
      s.append(box);
    }
    return s;
  }

  // ---------- hint ----------
  const dec = (): ReturnType<typeof hintDecision> => hintDecision(props.tier, hintsUsed);
  function hintArea(): HTMLElement {
    const d = dec(); const box = h('div', 'dd-hint');
    const b = h('button', 'dd-btn dd-hootbtn'); b.type = 'button'; b.dataset.fk = 'hint';
    b.disabled = !d.allowed || hintBusy;
    b.textContent = !d.allowed ? 'No hints left' : hintBusy ? 'Hoot is thinking\u2026' : d.cost === 0 ? 'Ask Hoot (free)' : `Ask Hoot (-${d.cost} points)`;
    b.addEventListener('click', async () => {
      if (hintBusy) return; hintBusy = true; render();
      try {
        const r = await props.requestHint();
        if (r.ok) { hintText = r.hint; hintsUsed = r.hintsUsed; status = ''; } else status = r.message;
      } catch { status = 'Hoot could not answer. Try again.'; }
      hintBusy = false; focusKey = 'hint'; render();
    });
    box.append(b, h('span', 'dd-muted', `${Math.max(0, rule.maxHints - hintsUsed)} left. First free, then ${HINT_RULES.cost} each.`));
    if (hintText) {
      const note = h('div', 'dd-hoot'); note.setAttribute('role', 'status');
      const img = h('img', 'dd-hoot-img'); img.src = `${props.hootBase ?? '/art/hoot/'}${hintText.pose}.webp`; img.alt = ''; img.width = 56; img.height = 56;
      note.append(img, h('p', null, hintText.text)); box.append(note);
    }
    return box;
  }

  // ---------- render ----------
  let focusKey: string | null = null;
  function render(): void {
    const ae = document.activeElement as HTMLElement | null;
    const key = focusKey ?? (ae && root.contains(ae) ? (ae.dataset.fk ?? null) : null); focusKey = null;
    const scroll = window.scrollY;
    const wrap = h('div', `dd dd-${props.tier}${reduced ? ' dd-reduced' : ''}`);
    wrap.setAttribute('aria-label', 'Deduction board');
    const head = h('header', 'dd-head'); head.append(h('h2', null, 'Deduction board'), h('span', 'dd-tier', rule.label)); wrap.append(head, hintArea());
    const tl = h('div', 'dd-tabs'); tl.setAttribute('role', 'tablist');
    for (const [id, label] of TABS) {
      const t = h('button', `dd-tab${tab === id ? ' on' : ''}`, label); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(tab === id)); t.dataset.fk = `tab:${id}`;
      t.addEventListener('click', () => { tab = id; pick = null; render(); }); tl.append(t);
    }
    wrap.append(tl);
    const live = h('p', 'dd-status', status); live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); wrap.append(live);
    const body = h('div', 'dd-body'); body.setAttribute('role', 'tabpanel');
    body.append(tab === 'desk' ? desk() : tab === 'links' ? links() : tab === 'time' ? time() : ideas());
    wrap.append(body);
    const bar = actionBar(); if (bar && tab === 'desk') wrap.append(bar);
    root.replaceChildren(wrap);
    window.scrollTo({ top: scroll });
    if (key) { const t = [...root.querySelectorAll<HTMLElement>('[data-fk]')].find((x) => x.dataset.fk === key); t?.focus({ preventScroll: true }); }
  }

  // ---------- optional drag (pointer events). Dragging only starts from the grip, so the page still scrolls. ----------
  let dragCleanup: (() => void) | null = null;
  function startDrag(ev: PointerEvent, r: Ref): void {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    ev.preventDefault();
    const sx = ev.clientX, sy = ev.clientY; let ghost: HTMLElement | null = null; let over: HTMLElement | null = null;
    const at = (x: number, y: number): HTMLElement | null => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-drop]') ?? null;
    const move = (e: PointerEvent): void => {
      if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) < 8) return;
      if (!ghost) { ghost = h('div', 'dd-dragghost', short(who(r), 40)); document.body.append(ghost); root.classList.add('dd-dragging'); }
      ghost.style.transform = `translate(${e.clientX + 8}px, ${e.clientY + 8}px)`;
      const t = at(e.clientX, e.clientY); if (t !== over) { over?.classList.remove('dd-over'); over = t; over?.classList.add('dd-over'); }
    };
    const end = (e: PointerEvent): void => {
      cleanup();
      if (!ghost) return;
      const t = at(e.clientX, e.clientY)?.dataset.drop; if (!t) return;
      if (t === 'pin') act({ type: 'pin', ref: r }, 'Pinned.');
      else if (t.startsWith('folder:')) act({ type: 'folderAdd', id: t.slice(7), ref: r }, 'Moved.');
      else if (t.startsWith('lane:')) act({ type: 'laneAdd', id: t.slice(5), ref: r }, 'Added to the timeline.');
    };
    const cleanup = (): void => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', cleanup);
      ghost?.remove(); over?.classList.remove('dd-over'); root.classList.remove('dd-dragging'); dragCleanup = null;
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', cleanup);
    dragCleanup = cleanup;
  }

  render();
  return { destroy: () => { dragCleanup?.(); root.replaceChildren(); }, board: () => board };
}
