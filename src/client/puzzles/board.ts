import type { BoardAnswer, BoardPublic, PublicCard } from '../../shared/puzzles-v3c';
import { h, btn, statusLine, hintBlock } from './v3b-common';

export type Result = { correct: boolean; message?: string; detail?: unknown };
export type Submit = (answer: BoardAnswer) => Promise<Result>;

/** Case 8 finale. The player pins the season's records to the question each one answers. Tap a record, then tap a question. Nothing is computed here; the server says what holds. */
export function mount(root: HTMLElement, spec: BoardPublic, onSubmit: Submit): void {
  root.textContent = '';
  const card = h('section', 'pz pz-v3c pz-board');
  card.setAttribute('aria-label', 'Conspiracy reconstruction board');
  card.append(h('h3', 'pz-title', spec.title), h('p', 'pz-hint', spec.prompt));
  const status = statusLine();

  const pins = new Map<string, string>(); // cardId -> strandId
  let selected: string | null = null;
  let busy = false;
  let solved = false;

  // Reading panel for the selected record.
  const reader = h('div', 'pz-reader');
  reader.setAttribute('aria-live', 'polite');
  const readerTitle = h('p', 'pz-reader-title');
  const readerBody = h('p', 'pz-reader-body');
  reader.append(readerTitle, readerBody);
  reader.hidden = true;

  const chipBy = new Map<string, HTMLButtonElement>();
  const pinZones = new Map<string, HTMLElement>();

  function chip(c: PublicCard): HTMLButtonElement {
    const b = btn('pz-chip', c.title, `${c.title}, from ${c.caseTitle}`);
    b.dataset.card = c.id;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      if (busy || solved) return;
      if (pins.has(c.id)) { // pinned chip: tap lifts it back to the table
        pins.delete(c.id);
        selected = null;
        status.textContent = '';
        refresh();
        return;
      }
      selected = selected === c.id ? null : c.id;
      refresh();
    });
    chipBy.set(c.id, b);
    return b;
  }

  // The table: every record, grouped by the case it came from.
  const table = h('div', 'pz-table');
  const groups = new Map<string, { title: string; wrap: HTMLElement }>();
  for (const c of spec.cards) {
    let g = groups.get(c.caseId);
    if (!g) {
      const box = h('div', 'pz-case');
      const wrap = h('div', 'pz-chips');
      box.append(h('h4', 'pz-case-title', c.caseTitle), wrap);
      g = { title: c.caseTitle, wrap };
      groups.set(c.caseId, g);
      table.append(box);
    }
    g.wrap.append(chip(c));
  }

  // The four questions.
  const board = h('div', 'pz-strands');
  for (const s of spec.strands) {
    const sec = h('div', 'pz-strand');
    const pinsBox = h('div', 'pz-pins');
    pinZones.set(s.id, pinsBox);
    const drop = btn('pz-drop', `Pin the chosen record under "${s.label}"`, `Pin the chosen record under ${s.label}`);
    drop.addEventListener('click', () => {
      if (busy || solved || !selected) return;
      pins.set(selected, s.id);
      selected = null;
      status.textContent = '';
      refresh();
    });
    sec.append(h('h4', 'pz-sub', s.label), h('p', 'pz-strand-prompt', s.prompt), pinsBox, drop);
    board.append(sec);
  }

  function refresh(): void {
    // Move each chip to its home: a question's pin box or its case group on the table.
    for (const c of spec.cards) {
      const b = chipBy.get(c.id)!;
      const strand = pins.get(c.id);
      const home = strand ? pinZones.get(strand)! : groups.get(c.caseId)!.wrap;
      if (b.parentElement !== home) home.append(b);
      b.classList.toggle('pz-sel', selected === c.id);
      b.classList.toggle('pz-pinned', Boolean(strand));
      b.setAttribute('aria-pressed', String(selected === c.id));
      b.disabled = busy || solved;
    }
    for (const s of spec.strands) {
      const drop = pinZones.get(s.id)!.nextElementSibling as HTMLButtonElement;
      drop.disabled = busy || solved || !selected;
    }
    if (selected) {
      const c = spec.cards.find((x) => x.id === selected)!;
      readerTitle.textContent = `${c.title} (${c.caseTitle})`;
      readerBody.textContent = `${c.glance} ${c.text}`;
      reader.hidden = false;
    } else {
      reader.hidden = true;
    }
  }

  const submitBtn = btn('pz-btn-primary', 'Lay the board');
  submitBtn.addEventListener('click', async () => {
    busy = true;
    refresh();
    submitBtn.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const pin: Record<string, string> = {};
      for (const [cid, sid] of pins) pin[cid] = sid;
      const r = await onSubmit({ pin });
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'The board holds.' : 'Not quite.');
      if (r.correct) {
        solved = true;
        card.classList.add('pz-solved');
        if (typeof r.detail === 'string' && r.detail) status.append(h('span', 'pz-detail', r.detail));
      }
    } catch {
      status.className = 'pz-status pz-bad';
      status.textContent = 'Could not check that. Try again.';
    } finally {
      busy = false;
      submitBtn.disabled = false;
      refresh();
    }
  });

  card.append(reader, h('h4', 'pz-sub', 'The table'), table, h('h4', 'pz-sub', 'The board'), board, submitBtn, status, ...hintBlock(spec.hints));
  root.append(card);
  refresh();
}
