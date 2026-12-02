import type { ScalePublic } from '../../shared/puzzles-v3';
import { btn, DEFAULT_ASSETS, h, img, reducedMotion, statusEl } from './v3-util';
import type { MountOptions, Submit } from './v3-util';
import { play } from '../audio';

type Pan = 'left' | 'right';

const NS = 'http://www.w3.org/2000/svg';
const HANG: Record<Pan, number> = { left: 60, right: 260 };

function svgEl<K extends keyof SVGElementTagNameMap>(t: K, attrs: Record<string, string>): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, t);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

/** Interactive brass balance. The player loads weights onto two pans and reads the tilt the server returns. No answer is computed here. */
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

  // The brass balance, drawn once; pans and the beam move with the server's verdict.
  const stage = h('div', 'pv3-balance pv3-brass');
  const svg = svgEl('svg', { viewBox: '0 0 320 210', class: 'pv3-svg', role: 'img', 'aria-label': 'A brass balance, level' });
  const defs = svgEl('defs', {});
  defs.innerHTML =
    '<linearGradient id="pv3-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c56a"/><stop offset=".55" stop-color="#c9a24b"/><stop offset="1" stop-color="#8a6a22"/></linearGradient>' +
    '<linearGradient id="pv3-brassd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87f2e"/><stop offset="1" stop-color="#6b4d18"/></linearGradient>';
  svg.append(defs);
  svg.append(svgEl('ellipse', { cx: '160', cy: '203', rx: '92', ry: '5', fill: 'rgba(0,0,0,.16)' }));
  svg.append(svgEl('path', { d: 'M112 200 h96 l-9 -13 h-78 z', fill: 'url(#pv3-brassd)', stroke: '#4a2c1a', 'stroke-width': '1.5' }));
  svg.append(svgEl('rect', { x: '126', y: '183', width: '68', height: '6', rx: '3', fill: 'url(#pv3-brass)', stroke: '#6b4d18', 'stroke-width': '1' }));
  svg.append(svgEl('rect', { x: '154', y: '70', width: '12', height: '116', rx: '5', fill: 'url(#pv3-brass)', stroke: '#6b4d18', 'stroke-width': '1.5' }));
  const beamG = svgEl('g', { class: 'pv3-beamG' });
  beamG.append(svgEl('rect', { x: '44', y: '56', width: '232', height: '7', rx: '3.5', fill: 'url(#pv3-brass)', stroke: '#6b4d18', 'stroke-width': '1.5' }));
  beamG.append(svgEl('circle', { cx: '48', cy: '59.5', r: '5', fill: 'url(#pv3-brassd)', stroke: '#4a2c1a', 'stroke-width': '1' }));
  beamG.append(svgEl('circle', { cx: '272', cy: '59.5', r: '5', fill: 'url(#pv3-brassd)', stroke: '#4a2c1a', 'stroke-width': '1' }));
  beamG.append(svgEl('circle', { cx: '160', cy: '59.5', r: '7', fill: 'url(#pv3-brassd)', stroke: '#4a2c1a', 'stroke-width': '1.5' }));
  svg.append(beamG);

  const panGs = {} as Record<Pan, SVGGElement>;
  const panWeights = {} as Record<Pan, SVGGElement>;
  for (const side of ['left', 'right'] as Pan[]) {
    const hx = HANG[side];
    const g = svgEl('g', { class: `pv3-panG pv3-panG-${side}` });
    for (const [x2, y2] of [[hx - 22, 102], [hx, 106], [hx + 22, 102]] as const) {
      g.append(svgEl('line', { x1: String(hx), y1: '64', x2: String(x2), y2: String(y2), stroke: '#4a2c1a', 'stroke-width': '1.6' }));
    }
    g.append(svgEl('path', { d: `M${hx - 26} 104 h52 c-2 11 -11 17 -26 17 s-24 -6 -26 -17 z`, fill: 'url(#pv3-brass)', stroke: '#4a2c1a', 'stroke-width': '1.5' }));
    const wg = svgEl('g', { class: 'pv3-panw' });
    g.append(wg);
    beamG.append(g);
    panGs[side] = g; panWeights[side] = wg;
  }
  stage.append(svg);

  // Tap targets over the pans (the SVG itself is presentational).
  const panBtn = (side: Pan): HTMLButtonElement => {
    const b = btn('', `pv3-hit pv3-hit-${side}`);
    b.addEventListener('click', () => placeSelected(side));
    return b;
  };
  const left = panBtn('left'); const right = panBtn('right');
  stage.append(left, right);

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
      play('weightClink');
    } else if (pans[side].length) {
      pans[side].pop();
      play('weightClink');
    }
    status.textContent = ''; refresh();
  }
  const onPan = (id: string) => pans.left.includes(id) || pans.right.includes(id);

  function drawPan(p: Pan): void {
    const wg = panWeights[p]; const hx = HANG[p];
    wg.replaceChildren();
    pans[p].forEach((id, i) => {
      const it = spec.items.find((x) => x.id === id)!;
      const w = 34 - Math.min(i * 2, 10);
      const y = 96 - i * 8;
      wg.append(svgEl('rect', { x: String(hx - w / 2), y: String(y - 7), width: String(w), height: '7', rx: '3', class: `pv3-wdisc ${it.side === 'stall' ? 'pv3-wdisc-stall' : 'pv3-wdisc-ref'}` }));
      const t = svgEl('text', { x: String(hx), y: String(y - 1.6), class: 'pv3-wstamp' });
      t.textContent = String(it.stamp);
      wg.append(t);
    });
  }

  function refresh(): void {
    for (const [id, b] of trayBtns) {
      b.classList.toggle('pv3-used', onPan(id));
      b.setAttribute('aria-pressed', String(selected === id));
      b.classList.toggle('pv3-sel', selected === id);
    }
    drawPan('left'); drawPan('right');
    const txt = (p: Pan) => pans[p].length ? pans[p].map(label).join(', ') : 'empty';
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
    const deg = t === 'left' ? -9 : t === 'right' ? 9 : 0; // counterclockwise rotation puts the left end down when the left pan sinks
    const calm = reducedMotion();
    for (const g of [beamG, panGs.left, panGs.right]) g.style.transition = calm ? 'none' : '';
    beamG.style.transform = `rotate(${deg}deg)`;
    panGs.left.style.transform = `rotate(${-deg}deg)`;
    panGs.right.style.transform = `rotate(${-deg}deg)`;
    stage.dataset.tilt = t;
    svg.setAttribute('aria-label', `A brass balance, ${t === 'level' ? 'level' : `${t} pan lower`}`);
  }
  toLeft.addEventListener('click', () => placeSelected('left'));
  toRight.addEventListener('click', () => placeSelected('right'));
  clear.addEventListener('click', () => { pans.left = []; pans.right = []; setTilt('level'); status.textContent = ''; refresh(); });
  weigh.addEventListener('click', async () => {
    busy = true; refresh(); status.className = 'pv3-status'; status.textContent = 'Weighing...';
    play('balanceCreak');
    try {
      const r = await submit({ weigh: { left: [...pans.left], right: [...pans.right] } });
      const tilt = (r.detail as { tilt?: string } | undefined)?.tilt;
      if (tilt) {
        setTilt(tilt);
        play('balanceSettle');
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
      if (r.correct) { card.classList.add('pv3-solved'); play('gavel'); }
    } catch { status.className = 'pv3-status pv3-bad'; status.textContent = 'Could not check that. Try again.'; }
    finally { busy = false; refresh(); }
  });

  card.append(stage, tray, actions, weigh, clear, status, h('h4', 'pv3-sub', 'Weighings'), log);
  root.append(card);
  setTilt('level'); refresh();
}
