import './styles.css';
import { requestExpandedMode } from '@devvit/web/client';

const root = document.getElementById('root')!;
root.innerHTML = `
<div class="splash">
  <div class="splash-badge" aria-hidden="true">
    <svg viewBox="0 0 200 200" width="120" height="120"><circle cx="100" cy="100" r="92" fill="#fff3d6" stroke="#f2b431" stroke-width="8"/><g transform="rotate(-30 100 100)"><rect x="52" y="56" width="96" height="44" rx="10" fill="#4a2c1a"/><rect x="42" y="60" width="18" height="52" rx="6" fill="#f2b431"/><rect x="140" y="44" width="18" height="52" rx="6" fill="#f2b431"/><rect x="92" y="96" width="16" height="74" rx="7" fill="#8a5a2b"/></g><rect x="50" y="158" width="100" height="20" rx="8" fill="#7a1f45"/></svg>
  </div>
  <h1>Daily <b>Verdict</b></h1>
  <p class="splash-sub">Put a weather proverb on trial. A new case every day.</p>
  <button class="cta" id="go">Enter the courtroom</button>
</div>`;
document.getElementById('go')!.addEventListener('click', (e) => requestExpandedMode(e, 'game'));
