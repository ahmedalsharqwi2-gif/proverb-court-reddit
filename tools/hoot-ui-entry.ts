// Harness entry (NOT shipped): real Book, achievements, hoot motion and lens model in one page.
import '../src/client/book/book.css';
import '../src/client/hoot/achievements.css';
import '../src/client/fx/hoot-motion.css';
import '../src/client/styles.css';
import { mountBook } from '../src/client/book/book.ts';
import { mountHootAchievements, showHootAchievementToast } from '../src/client/hoot/achievements.ts';
import { achievementViews } from '../src/server/mystery/hoot/achievements.ts';
import { bookViewFor } from '../src/server/mystery/book.ts';
import { CAMPAIGN } from '../src/server/mystery/campaign.ts';
import { lensMore, lensToggle, lensView } from '../src/client/lens-model.ts';
import { CAMPAIGN_CASES } from '../src/server/mystery/campaign.ts';
import { hootReact } from '../src/client/fx/hoot-motion.ts';
import { ACHIEVEMENTS, achievementProgress } from '../src/shared/progress.ts';

const q = new URLSearchParams(location.search);
const view = q.get('v') ?? 'ach';
const root = document.getElementById('r')!;
const el = (t: string, c?: string, x?: string) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const report: Record<string, unknown> = {};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
(async () => {
  if (view === 'ach') {
    const host = el('div'); root.append(host);
    const ctl = mountHootAchievements(host, achievementViews(['plain-words', 'second-perch']));
    if (q.get('unlock')) { await wait(50); ctl.update(achievementViews(['plain-words', 'second-perch', 'a-friends-eye'])); await wait(2200); }
    report.tiles = [...host.querySelectorAll('li')].map((li) => ({ cls: li.className, label: li.getAttribute('aria-label'), text: li.textContent }));
    report.live = host.querySelector('.hoot-ach-live')?.textContent;
    report.bar = host.querySelector('[role=progressbar]')?.getAttribute('aria-valuetext');
  }
  if (view === 'profile') {
    const card = el('section', 'mys-card'); card.append(el('h3', null, 'Achievements'));
    const prof = { played: 4, perfect: 0, streak: 2 };
    const earned = ['first-case', 'sharp-eye'];
    card.append(el('p', 'muted ach-count', `${earned.length} of ${ACHIEVEMENTS.length} earned`));
    const ul = el('ul', 'ach-list');
    ACHIEVEMENTS.forEach((a) => { const e = earned.includes(a.id); const pr = e ? null : achievementProgress(a.id, prof); const r = el('li', 'ach ' + (e ? 'earned' : 'locked')); const t = el('span', 'ach-text'); t.append(el('b', null, a.name), el('small', null, a.desc)); if (pr) t.append(el('small', 'ach-prog', `Progress: ${pr.have} of ${pr.need}`)); r.append(el('span', 'ach-state', e ? 'Earned' : 'Locked'), t); ul.append(r); });
    card.append(ul); root.append(card);
  }
  if (view === 'book') {
    const solved: Record<string, unknown> = {};
    CAMPAIGN.order.slice(0, 3).forEach((s, i) => { solved[s.caseId] = { correct: true, correctReason: i < 2, at: '2026-12-01T10:00:00Z', score: 90 }; });
    const bv = bookViewFor({ flags: {}, solved: solved as never, choices: {}, notesOpened: [], endingSeen: null });
    const host = el('div', 'cp-book'); root.append(host);
    const ctl = mountBook(host, bv, {});
    if (q.get('celebrate')) ctl.celebrate('page-' + CAMPAIGN.order[1]!.page.number);
    report.progress = bv.progress;
    report.missingLeak = JSON.stringify(bv.chapters.flatMap((c) => c.pages).filter((p) => p.status === 'missing'));
  }
  if (view === 'lens') {
    const c = CAMPAIGN_CASES['mystery-s1-03']!;
    let stage: 0 | 1 | 2 = Number(q.get('stage') ?? 0) as 0 | 1 | 2;
    const draw = () => {
      root.replaceChildren(); const guide = el('div', 'guide'); root.append(guide);
      const v = lensView(c.lens, stage)!;
      const b = el('button', 'ghost lens-btn', v.toggleLabel); b.setAttribute('aria-expanded', String(v.expanded)); b.addEventListener('click', () => { stage = lensToggle(stage); draw(); }); guide.append(b);
      if (v.card) { const p = el('div', 'lens-card'); p.id = 'lens-card'; p.append(el('strong', null, v.card.heading), el('p', null, v.card.text)); if (v.card.step) { const st = el('div', 'lens-step'); st.append(el('strong', null, v.card.stepHeading), el('p', null, v.card.step)); p.append(st); } if (v.moreLabel) { const mb = el('button', 'ghost lens-more', v.moreLabel); mb.addEventListener('click', () => { stage = lensMore(stage); draw(); }); p.append(mb); } p.append(el('small', 'muted', v.card.note)); guide.append(p); }
    };
    draw();
    if (q.get('click')) { (document.querySelector('.lens-btn') as HTMLElement).click(); await wait(20); (document.querySelector('.lens-more') as HTMLElement)?.click(); }
    report.stage = stage; report.text = root.textContent;
  }
  if (view === 'hoot') {
    const img = el('img', 'hoot-img') as HTMLImageElement; img.src = 'art/hoot/hoot-hero.webp'; img.width = 160; root.append(img);
    const seq: boolean[] = []; const names = ['concern', 'hesitation', 'regret', 'relief', 'pride'] as const;
    for (const n of names) { seq.push(hootReact(img, n, 0 + names.indexOf(n) * 3000)); }
    seq.push(hootReact(img, 'pride', 100000)); seq.push(hootReact(img, 'pride', 100100));
    report.seq = seq; report.src = img.getAttribute('src');
  }
  document.title = 'done';
  const pre = el('pre'); pre.id = 'report'; pre.hidden = true; pre.textContent = JSON.stringify(report); document.body.append(pre);
})();
