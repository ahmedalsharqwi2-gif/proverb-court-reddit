// Dev harness entry (not shipped): plays the finale with the real mystery-s1-08 text, advanced N beats via ?beat=N.
import { mountFinale } from '../src/client/finale/finale';
import { portraitImg } from '../src/client/art';
import c from '../src/server/mystery/campaign/mystery-s1-08.json';
const n = Number(new URLSearchParams(location.search).get('beat') ?? 0);
const host = document.getElementById('r')!;
mountFinale(host, { explanation: c.explanation, genuineContradictions: c.solution.contradictions.map((x: { summary: string }) => x.summary), truth: c.solution.truth, verdictText: c.verdicts[0]!.text, proverb: c.proverb, learned: c.learned }, { verdictArtHtml: portraitImg('man-concerned', 96, ''), onDone: () => { host.textContent = 'DONE'; } });
for (let i = 0; i < n; i++) (document.querySelector('.fin-next') as HTMLButtonElement).click();
