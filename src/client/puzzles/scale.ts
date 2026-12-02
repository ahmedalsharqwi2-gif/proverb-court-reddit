import type { ScalePublic } from '../../shared/puzzles-v3';
import { btn, DEFAULT_ASSETS, h, img, reducedMotion, statusEl } from './v3-util';
import type { MountOptions, Submit } from './v3-util';

type Pan = 'left' | 'right';

/** Interactive balance. The player loads weights onto two pans and reads the tilt the server returns. No answer is computed here. */
export function mount(root: HTMLElement, spec: ScalePublic, submit: Submit, opts: MountOptions = {}): void {
  const assets = opts.assetBase ?? DEFAULT_ASSETS;
  root.textContent = '';
  const card = h('section', 'pv3 pv3-scale');
  card.setAttribute('aria-label', 'Weighing scale');
  const head = h('div', 'pv3-head');
  head.append(img(`${assets}ev_scale.webp`, 'pv3-ico'), h('h3', 'pv3-title', 'The balance'));
  card.append(head, h('p', 'pv3-intro', spec.intro));

  const label = (id: string) => { const it = spec.items.find((i) => i.id === id)!; return `${it.side === 'ref' ? 'Board' : 'Stall'} ${it.stamp}`; };
  const pans: Record<Pan, string[]> = { left: [], right: [] };
  let selected: string | null = null;
  let busy = false;

  const stage = h('div', 'pv3-balance');
  const beam = h('div', 'pv3-beam');
  const stand = h('div', 'pv3-stand');
  const panBtn = (side: Pan): HTMLButtonElement => {
    const b = btn('', `pv3-pan pv3-pan-${side}`);
    b.addEventListener('click', () => placeSelected(side));
    return b;
  };
  const left = panBtn('left'); const right = panBtn('right');
  beam.append(left, right);
  stage.append(stand, beam);

  const tray = h('div', 'pv3-tray');
  tray.setAttribute('role', 'group'); tray.setAttribute('aria-label', 'Weights');
  const actions = h('div', 'pv3-actions');
  const toLeft = btn('To left pan'); const toRight = btn('To right pan'); const accuse = btn('This one is false', 'pv3-btn-danger');
  actions.append(toLeft, toRight);
  const weigh = btn('Weigh', 'pv3-btn-primary');
  const clear = btn('Clear pans', 'pv3-btn-ghost');
  const status = statusEl();
  const log = h('ol', 'pv3-log'); log.setAttribute('aria-label', 'Weighings so far');

  const trayBtns = new Map<string, HTMLButtonElement>();
  for (const side of ['stall', 'ref'] as const) {
    const row = h('div', 'pv3-row');
    row.append(h('span', 'pv3-rowlabel', side === 'stall' ? "Ahti's stall set" : "The board's reference set"));
    const wrap = h('div', 'pv3-weights');
    for (const it of spec.items.filter((i) => i.side === side)) {
      const b = btn(String(it.stamp), `pv3-weight pv3-${side}`, `${label(it.id)} weight`);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => { selected = selected === it.id ? null : it.id; refresh(); });
      trayBtns.set(it.id, b); wrap.append(b);
    }
    row.append(wrap); tray.append(row);
  }

  function placeSelected(side: Pan): void {
    if (selected) {
      for (const p of ['left', 'right'] as Pan[]) pans[p] = pans[p].filter((x) => x !== selected);
      pans[side].push(selected); selected = null;
    } else if (pans[side].length) {
      pans[side].pop();
    }
    status.textContent = ''; refresh();
  }
  const onPan = (id: string) => pans.left.includes(id) || pans.right.includes(id);
  function refresh(): void {
    for (const [id, b] of trayBtns) {
      b.classList.toggle('pv3-used', onPan(id));
      b.setAttribute('aria-pressed', String(selected === id));
      b.classList.toggle('pv3-sel', selected === id);
    }
    const txt = (p: Pan) => pans[p].length ? pans[p].map(label).join(', ') : 'empty';
    left.textContent = pans.left.map((i) => String(spec.items.find((x) => x.id === i)!.stamp)).join(' + ') || '+';
    right.textContent = pans.right.map((i) => String(spec.items.find((x) => x.id === i)!.stamp)).join(' + ') || '+';
    left.setAttribute('aria-label', `Left pan: ${txt('left')}. Tap to ${selected ? 'put the chosen weight here' : 'take the last one off'}`);
    right.setAttribute('aria-label', `Right pan: ${txt('right')}. Tap to ${selected ? 'put the chosen weight here' : 'take the last one off'}`);
    const none = !selected;
    toLeft.disabled = none; toRight.disabled = none;
    const stallSel = selected !== null && spec.items.find((i) => i.id === selected)!.side === 'stall';
    if (stallSel && !actions.contains(accuse)) actions.append(accuse);
    if (!stallSel && actions.contains(accuse)) accuse.remove();
    weigh.disabled = busy || pans.left.length === 0 || pans.right.length === 0;
    clear.disabled = busy || (!pans.left.length && !pans.right.length);
  }
  function setTilt(t: string): void {
    const deg = t === 'left' ? -9 : t === 'right' ? 9 : 0; // left pan sinks = beam tilts down on the left
    beam.style.setProperty('--tilt', `${deg}deg`);
    stage.dataset.tilt = t;
    if (reducedMotion()) beam.style.transition = 'none';
  }
  toLeft.addEventListener('click', () => placeSelected('left'));
  toRight.addEventListener('click', () => placeSelected('right'));
  clear.addEventListener('click', () => { pans.left = []; pans.right = []; setTilt('level'); status.textContent = ''; refresh(); });
  weigh.addEventListener('click', async () => {
    busy = true; refresh(); status.className = 'pv3-status'; status.textContent = 'Weighing...';
    try {
      const r = await submit({ weigh: { left: [...pans.left], right: [...pans.right] } });
      const tilt = (r.detail as { tilt?: string } | undefined)?.tilt;
      if (tilt) {
        setTilt(tilt);
        const li = h('li', 'pv3-log-line', `${pans.left.map(label).join(' + ')}  vs  ${pans.right.map(label).join(' + ')}: ${tilt === 'level' ? 'level' : `${tilt} pan heavier`}`);
        log.prepend(li);
      }
      status.textContent = r.message ?? '';
    } catch { status.className = 'pv3-status pv3-bad'; status.textContent = 'Could not weigh that. Try again.'; }
    finally { busy = false; refresh(); }
  });
  accuse.addEventListener('click', async () => {
    if (!selected) return;
    busy = true; refresh(); status.className = 'pv3-status'; status.textContent = 'Checking...';
    try {
      const r = await submit({ pick: selected });
      status.className = `pv3-status ${r.correct ? 'pv3-ok' : 'pv3-bad'}`;
      status.textContent = r.message ?? (r.correct ? 'Found it.' : 'Not that one.');
      if (r.correct) card.classList.add('pv3-solved');
    } catch { status.className = 'pv3-status pv3-bad'; status.textContent = 'Could not check that. Try again.'; }
    finally { busy = false; refresh(); }
  });

  card.append(stage, tray, actions, weigh, clear, status, h('h4', 'pv3-sub', 'Weighings'), log);
  root.append(card);
  setTilt('level'); refresh();
}
