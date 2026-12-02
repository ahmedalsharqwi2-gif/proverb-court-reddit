                                                                                     
import { h, btn, statusLine, hintBlock } from './v3b-common.js';
import { evArtSrc } from './ev-art.js';

                                                                              
                                                              

/** Case 8 finale. The player pins the season's records to the question each one answers. Tap a record, then tap a question. Nothing is computed here; the server says what holds. */
export function mount(root             , spec             , onSubmit        )       {
  root.textContent = '';
  const card = h('section', 'pz pz-v3c pz-board');
  card.setAttribute('aria-label', 'Conspiracy reconstruction board');
  const status = statusLine();

  const pins = new Map                (); // cardId -> strandId
  let selected                = null;
  let busy = false;
  let solved = false;

  // Reading panel for the selected record.
  const reader = h('div', 'pz-reader');
  reader.setAttribute('aria-live', 'polite');
  const readerTitle = h('p', 'pz-reader-title');
  const readerBody = h('p', 'pz-reader-body');
  reader.append(readerTitle, readerBody);
  reader.hidden = true;

  let zoomReady             = () => {};
  let listMode = false;
  const chipBy = new Map                           ();
  const pinZones = new Map                     ();

  function chip(c            )                    {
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
  const groups = new Map                                              ();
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

  function refresh()       {
    // Move each chip to its home: a question's pin box or its case group on the table.
    for (const c of spec.cards) {
      const b = chipBy.get(c.id) ;
      const strand = pins.get(c.id);
      const home = strand ? pinZones.get(strand)  : groups.get(c.caseId) .wrap;
      if (b.parentElement !== home) home.append(b);
      b.classList.toggle('pz-sel', selected === c.id);
      b.classList.toggle('pz-pinned', Boolean(strand));
      b.setAttribute('aria-pressed', String(selected === c.id));
      b.disabled = busy || solved;
    }
    for (const s of spec.strands) {
      const drop = pinZones.get(s.id) .nextElementSibling                     ;
      drop.disabled = busy || solved || !selected;
    }
    if (selected) {
      const c = spec.cards.find((x) => x.id === selected) ;
      readerTitle.textContent = `${c.title} (${c.caseTitle})`;
      readerBody.textContent = `${c.glance} ${c.text}`;
      reader.hidden = false;
    } else {
      reader.hidden = true;
    }
    drawBoard();
  }


  // ---------- Board view: a zoomable cork board. The list view above/below stays as the accessible alternative. ----------
  const CASE_COLORS = ['#7a1f45', '#2f6f73', '#a8641d', '#4a5f9a', '#5a7a3a', '#8a3d2b', '#6b4a8a', '#3d3d3d'];
  const caseOrder = [...new Set(spec.cards.map((c) => c.caseId))];
  const colorOf = (cid        )         => CASE_COLORS[caseOrder.indexOf(cid) % CASE_COLORS.length] ;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let zoom = 0.62;
  const bdWrap = h('section', 'cb');
  const bar = h('div', 'cb-bar');
  const zOut = btn('cb-z', '\u2212', 'Zoom out'); const zIn = btn('cb-z', '+', 'Zoom in'); const zFit = btn('cb-z', 'Fit', 'Fit the board to the screen');
  const viewBtn = btn('cb-z cb-mode', 'List view', 'Switch to the list view');
  const count = h('span', 'cb-count');
  bar.append(zOut, zIn, zFit, count, viewBtn);
  const view = h('div', 'cb-view'); view.setAttribute('role', 'group'); view.setAttribute('aria-label', 'Board. Scroll to move around, use the zoom buttons to resize.'); view.tabIndex = 0;
  const stage = h('div', 'cb-stage');
  const strings = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); strings.setAttribute('class', 'cb-strings'); strings.setAttribute('viewBox', '0 0 640 560'); strings.setAttribute('aria-hidden', 'true');
  const hub = h('div', 'cb-hub'); hub.append(h('strong', undefined, 'The Founding Ledger'), h('span', undefined, 'One plan'));
  const zoneBox = new Map                     ();
  const ZPOS = ['cb-z0', 'cb-z1', 'cb-z2', 'cb-z3'];
  spec.strands.forEach((st, i) => {
    const z = h('div', `cb-zone ${ZPOS[i % 4]}`);
    const hd = btn('cb-zone-head', st.label, `Pin the chosen record under ${st.label}`);
    hd.addEventListener('click', () => { if (busy || solved || !selected) return; pins.set(selected, st.id); selected = null; status.textContent = ''; refresh(); });
    const body = h('div', 'cb-zone-body');
    z.append(hd, h('p', 'cb-zone-q', st.prompt), body); zoneBox.set(st.id, body); stage.append(z);
  });
  stage.append(strings, hub);
  view.append(stage);
  const tray = h('div', 'cb-tray'); tray.setAttribute('aria-label', 'Records on the table');
  const focus = h('div', 'cb-focus'); focus.setAttribute('aria-live', 'polite'); focus.hidden = true;
  bdWrap.append(bar, view, focus, tray);

  function applyZoom()       {
    (stage.style                                          ).zoom = String(zoom);
    // Size the cork frame to the scaled stage so there is no dead board below the zones.
    view.style.height = `${Math.min(520, Math.max(280, Math.ceil(560 * zoom) + 8))}px`;
    zOut.disabled = zoom <= 0.36; zIn.disabled = zoom >= 1.3;
  }
  const fit = ()       => { zoom = Math.max(0.36, Math.min(1, ((view.clientWidth || 360) - 12) / 640)); applyZoom(); };
  zOut.addEventListener('click', () => { zoom = Math.max(0.36, +(zoom - 0.15).toFixed(2)); applyZoom(); });
  zIn.addEventListener('click', () => { zoom = Math.min(1.3, +(zoom + 0.15).toFixed(2)); applyZoom(); });
  zFit.addEventListener('click', fit);
  zoomReady = fit;

  function note(c            , pinned         )                    {
    const b = h('button', `cb-note${pinned ? ' cb-on' : ''}${selected === c.id ? ' cb-sel' : ''}`);
    b.type = 'button'; b.dataset.card = c.id; b.style.setProperty('--cc', colorOf(c.caseId));
    b.setAttribute('aria-label', `${c.title}, from ${c.caseTitle}${pinned ? ', pinned. Tap to lift it back' : ''}`);
    b.setAttribute('aria-pressed', String(selected === c.id));
    const art = evArtSrc(c.id);
    if (art) { const im = h('img', 'cb-art'); im.src = art; im.alt = ''; im.loading = 'lazy'; b.append(im); } else b.append(h('span', 'cb-art cb-art-none', '\u25C8'));
    b.append(h('span', 'cb-nt', c.title), h('span', 'cb-nc', c.caseTitle));
    b.disabled = busy || solved;
    b.addEventListener('click', () => {
      if (busy || solved) return;
      if (pins.has(c.id)) { pins.delete(c.id); selected = null; status.textContent = ''; refresh(); return; }
      selected = selected === c.id ? null : c.id; refresh();
    });
    return b;
  }

  function drawBoard()       {
    count.textContent = `${pins.size} of ${spec.cards.length} pinned`;
    tray.replaceChildren();
    for (const cid of caseOrder) {
      const cards = spec.cards.filter((c) => c.caseId === cid && !pins.has(c.id));
      if (!cards.length) continue;
      const g = h('div', 'cb-tg'); g.style.setProperty('--cc', colorOf(cid));
      g.append(h('span', 'cb-tt', cards[0] .caseTitle));
      const row = h('div', 'cb-trow'); for (const c of cards) row.append(note(c, false)); g.append(row); tray.append(g);
    }
    if (!tray.children.length) tray.append(h('p', 'cb-empty', 'Every record is on the board.'));
    for (const st of spec.strands) {
      const box = zoneBox.get(st.id) ; box.replaceChildren();
      for (const c of spec.cards.filter((x) => pins.get(x.id) === st.id).sort((a, b) => caseOrder.indexOf(a.caseId) - caseOrder.indexOf(b.caseId))) box.append(note(c, true));
    }
    // red strings: hub to each zone that holds something
    strings.replaceChildren();
    const ends = [[158, 128], [482, 128], [158, 432], [482, 432]];
    spec.strands.forEach((st, i) => {
      const e = ends[i % 4] ; const n = spec.cards.filter((c) => pins.get(c.id) === st.id).length;
      if (!n) return;
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      ln.setAttribute('d', `M320 280 Q ${(320 + e[0] ) / 2} ${(280 + e[1] ) / 2 + (i % 2 ? 24 : -24)} ${e[0]} ${e[1]}`);
      ln.setAttribute('class', 'cb-string'); ln.style.strokeWidth = String(1.5 + Math.min(n, 4) * 0.6); strings.append(ln);
    });
    if (selected) {
      const c = spec.cards.find((x) => x.id === selected) ;
      focus.hidden = false; focus.replaceChildren();
      focus.append(h('strong', 'cb-ft', c.title), h('span', 'cb-fc', c.caseTitle), h('p', 'cb-fb', `${c.glance} ${c.text}`));
      const row = h('div', 'cb-pickrow'); row.append(h('span', 'cb-pl', 'Pin under:'));
      for (const st of spec.strands) { const pb = btn('cb-pick', st.label); pb.addEventListener('click', () => { pins.set(c.id, st.id); selected = null; status.textContent = ''; refresh(); }); row.append(pb); }
      focus.append(row);
    } else focus.hidden = true;
    applyZoom();
  }

  function lightUp()       {
    // Gradual reconstruction: light the records case by case, then the strings.
    const notes = [...stage.querySelectorAll             ('.cb-note')];
    notes.sort((a, b) => caseOrder.indexOf(spec.cards.find((c) => c.id === a.dataset.card) .caseId) - caseOrder.indexOf(spec.cards.find((c) => c.id === b.dataset.card) .caseId));
    bdWrap.classList.add('cb-done');
    notes.forEach((n, i) => { if (reduce) n.classList.add('cb-lit'); else window.setTimeout(() => n.classList.add('cb-lit'), 260 * i); });
    hub.classList.add('cb-hub-lit');
    stage.querySelectorAll('.cb-string').forEach((l) => l.classList.add('cb-string-lit'));
  }

  const submitBtn = btn('pz-btn-primary', 'Lay the board');
  submitBtn.addEventListener('click', async () => {
    busy = true;
    refresh();
    submitBtn.disabled = true;
    status.className = 'pz-status';
    status.textContent = 'Checking...';
    try {
      const pin                         = {};
      for (const [cid, sid] of pins) pin[cid] = sid;
      const r = await onSubmit({ pin });
      status.className = `pz-status ${r.correct ? 'pz-ok' : 'pz-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'The board holds.' : 'Not quite.');
      if (r.correct) {
        solved = true;
        card.classList.add('pz-solved');
        lightUp();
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

  const listBox = h('div', 'cb-list'); listBox.append(reader, h('h4', 'pz-sub', 'The table'), table, h('h4', 'pz-sub', 'The board'), board);
  listBox.hidden = true;
  viewBtn.addEventListener('click', () => { listMode = !listMode; listBox.hidden = !listMode; bdWrap.hidden = listMode; viewBtn.textContent = 'List view'; listSwitch.hidden = !listMode; });
  const listSwitch = btn('cb-z cb-mode', 'Board view', 'Switch back to the board view'); listSwitch.hidden = true;
  listSwitch.addEventListener('click', () => { listMode = false; listBox.hidden = true; bdWrap.hidden = false; listSwitch.hidden = true; zoomReady(); });
  card.append(bdWrap, listSwitch, listBox, submitBtn, status, ...hintBlock(spec.hints));
  root.append(card);
  refresh();
  window.requestAnimationFrame(() => zoomReady());
}
