import './styles.css';
import { requestExpandedMode } from '@devvit/web/client';

const root = document.getElementById('root')!;
root.innerHTML = `
<div class="splash2">
  <div class="sp-head">
    <img class="sp-hoot" src="art/hoot/hoot-welcome.webp" alt="" aria-hidden="true" width="96" height="96" decoding="async">
    <div>
      <h1>Daily <b>Verdict</b></h1>
      <p class="sp-goal">Put a weather proverb on trial. Read the clues, pick the saying that fits.</p>
    </div>
  </div>
  <ol class="sp-steps" aria-label="How to play">
    <li><b>1</b><span>Read the case</span></li>
    <li><b>2</b><span>Flip the clues</span></li>
    <li><b>3</b><span>Pick the saying</span></li>
  </ol>
  <button class="cta" id="go">Enter the courtroom</button>
  <p class="sp-note">A new case every day. Takes about two minutes.</p>
  <p class="sp-note">Log in to Reddit to deliver your verdict.</p>
</div>`;
document.getElementById('go')!.addEventListener('click', (e) => requestExpandedMode(e, 'game'));
