import type { InnPublic } from '../../shared/puzzles-v3';
import { btn, DEFAULT_ASSETS, h, img, statusEl } from './v3-util';
import type { MountOptions, Submit } from './v3-util';

/** Inn floor plan. Pick a bell to see where the records place people, then say who could open Room 6 at the seventh bell. */
export function mount(root: HTMLElement, spec: InnPublic, submit: Submit, opts: MountOptions = {}): void {
  const assets = opts.assetBase ?? DEFAULT_ASSETS;
  root.textContent = '';
  const card = h('section', 'pv3 pv3-inn');
  card.setAttribute('aria-label', 'Inn floor plan');
  card.style.setProperty('--pv3-scene', `url("${assets}scene_inn.webp")`);
  const head = h('div', 'pv3-head');
  head.append(img(`${assets}ev_key.webp`, 'pv3-ico'), h('h3', 'pv3-title', 'The Gull and Lantern'));
  card.append(head, h('p', 'pv3-intro', spec.intro));

  const nameOf = (id: string | null) => spec.people.find((p) => p.id === id)?.name ?? '';
  let bell = spec.bells.includes(7) ? 7 : spec.bells[0]!;
  let room: string | null = null;
  const at = (r: InnPublic['records'][number]) => r.bell <= bell && bell <= (r.bellTo ?? r.bell);

  const bells = h('div', 'pv3-bells'); bells.setAttribute('role', 'group'); bells.setAttribute('aria-label', 'Bell');
  const bellBtns = spec.bells.map((b) => {
    const x = btn(`${b}`, 'pv3-bell', `Bell ${b}`); x.setAttribute('aria-pressed', 'false');
    x.addEventListener('click', () => { bell = b; render(); }); bells.append(x); return x;
  });
  const plan = h('div', 'pv3-plan');
  const roomEls = new Map<string, HTMLButtonElement>();
  for (const r of spec.rooms) {
    const b = btn('', `pv3-room pv3-room-${r.id}`, r.name);
    b.addEventListener('click', () => { room = room === r.id ? null : r.id; render(); });
    roomEls.set(r.id, b); plan.append(b);
  }
  const recTitle = h('h4', 'pv3-sub');
  const recs = h('ul', 'pv3-records');
  const status = statusEl();

  const answers: Record<string, boolean | null> = Object.fromEntries(spec.people.map((p) => [p.id, null]));
  const qbox = h('div', 'pv3-q');
  qbox.append(h('h4', 'pv3-sub', 'Who could open Room 6 at the seventh bell?'));
  const submitBtn = btn('Submit', 'pv3-btn-primary');
  const rows = spec.people.map((p) => {
    const row = h('div', 'pv3-person'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', p.name);
    const yes = btn('Could', 'pv3-yn', `${p.name} could open Room 6 at the seventh bell`);
    const no = btn('Could not', 'pv3-yn', `${p.name} could not open Room 6 at the seventh bell`);
    for (const [b, v] of [[yes, true], [no, false]] as const) {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { answers[p.id] = v; status.textContent = ''; render(); });
    }
    row.append(h('span', 'pv3-pname', p.name), yes, no); qbox.append(row);
    return { p, yes, no };
  });
  qbox.append(submitBtn, status);

  function render(): void {
    bellBtns.forEach((b, i) => { const on = spec.bells[i] === bell; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('pv3-on', on); });
    const now = spec.records.filter(at);
    for (const r of spec.rooms) {
      const el = roomEls.get(r.id)!;
      el.textContent = '';
      el.append(h('span', 'pv3-roomname', r.name));
      for (const rec of now.filter((x) => x.place === r.id && x.who)) el.append(h('span', 'pv3-token', nameOf(rec.who).split(' ')[0]!));
      el.classList.toggle('pv3-on', room === r.id);
      el.setAttribute('aria-pressed', String(room === r.id));
    }
    const shown = room ? spec.records.filter((x) => x.place === room) : now;
    recTitle.textContent = room ? `Records for ${spec.rooms.find((r) => r.id === room)!.name}` : `Records at bell ${bell}`;
    recs.textContent = '';
    if (!shown.length) recs.append(h('li', 'pv3-rec pv3-rec-empty', 'Nothing is written for this bell.'));
    for (const rec of shown) {
      const li = h('li', 'pv3-rec');
      li.append(h('span', 'pv3-recbell', rec.bellTo ? `Bells ${rec.bell} to ${rec.bellTo}` : `Bell ${rec.bell}`), document.createTextNode(` ${rec.text}`));
      recs.append(li);
    }
    for (const { p, yes, no } of rows) {
      const v = answers[p.id];
      yes.setAttribute('aria-pressed', String(v === true)); no.setAttribute('aria-pressed', String(v === false));
      yes.classList.toggle('pv3-on', v === true); no.classList.toggle('pv3-on', v === false);
    }
    submitBtn.disabled = Object.values(answers).some((v) => v === null);
  }
  submitBtn.addEventListener('click', async () => {
    submitBtn.disabled = true; status.className = 'pv3-status'; status.textContent = 'Checking...';
    try {
      const r = await submit({ canOpen: { ...answers } });
      status.className = `pv3-status ${r.correct ? 'pv3-ok' : 'pv3-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'That fits the records.' : 'Not quite.');
      if (r.correct) card.classList.add('pv3-solved');
    } catch { status.className = 'pv3-status pv3-bad'; status.textContent = 'Could not check that. Try again.'; }
    finally { render(); }
  });
  card.append(bells, plan, recTitle, recs, qbox);
  root.append(card);
  render();
}
