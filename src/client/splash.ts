import './styles.css';
import { requestExpandedMode } from '@devvit/web/client';

const root = document.getElementById('root')!;
root.innerHTML = '';

const wrap = document.createElement('div');
wrap.style.textAlign = 'center';
wrap.style.padding = '24px 8px';

const gavel = document.createElement('div');
gavel.innerHTML =
  '<svg width="72" height="72" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M14 26 L26 14"/><path d="M20 32 L38 14"/><rect x="24" y="8" width="20" height="12" rx="3" transform="rotate(45 34 14)"/><path d="M34 30 L50 46"/><path d="M12 56 h24"/></g></svg>';
gavel.style.color = 'var(--gold)';
wrap.append(gavel);

const h = document.createElement('h1');
h.textContent = 'Daily Verdict';
wrap.append(h);

const p = document.createElement('p');
p.className = 'muted';
p.textContent = 'One case. A few proverbs. Your verdict. New courtroom every day.';
wrap.append(p);

const btn = document.createElement('button');
btn.className = 'primary';
btn.style.width = 'auto';
btn.textContent = 'Enter the courtroom';
btn.addEventListener('click', (e) => requestExpandedMode(e, 'game'));
wrap.append(btn);

root.append(wrap);
