/** Share card: renders spoiler-free text from numbers only. Holds no answers. */
import { buildShare } from '../shared/share';
import type { ShareInput } from '../shared/share';
import { shareTextFor } from '../shared/hoot-hints';
import type { HootContent } from '../shared/hoot-types';

export type ShareHost = {
  el: <K extends keyof HTMLElementTagNameMap>(t: K, c?: string | null, x?: string) => HTMLElementTagNameMap[K];
  root: HTMLElement;
  onExit?: () => void;
};

async function copy(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/** Renders the card into h.root (replacing its content). Returns the card element. */
export function openShareCard(h: ShareHost, input: ShareInput): HTMLElement {
  const { el, root } = h;
  const { text, lines } = buildShare(input);
  const card = el('section', `share-card share-${input.mode}`);
  card.setAttribute('aria-label', 'Share card');
  card.append(el('span', 'share-tag', input.mode === 'ranked' ? 'RANKED' : 'PERSONAL'));
  lines.forEach((l, i) => card.append(el('p', i === 0 ? 'share-title' : 'share-line', l)));
  const status = el('p', 'share-status muted');
  status.setAttribute('role', 'status');
  const btn = el('button', 'cta share-copy', 'Copy text');
  btn.type = 'button';
  btn.onclick = async () => {
    const ok = await copy(text);
    status.textContent = ok ? 'Copied!' : 'Copy failed. Select the text above and copy it by hand.';
  };
  card.append(btn, status);
  if (h.onExit) { const back = el('button', 'ghost', 'Back'); back.type = 'button'; back.onclick = h.onExit; card.append(back); }
  root.replaceChildren(card);
  return card;
}

/** Spoiler-free Season text from the Hoot content's shareTexts, shown verbatim ([score] filled). Returns null when unavailable. */
export async function openHootShareCard(h: ShareHost, id: 'share-daily' | 'share-perfect' | 'share-season' | 'share-seals', score?: number): Promise<HTMLElement | null> {
  let content: HootContent | null = null;
  try { const r = await fetch('/api/campaign/hoot/content'); content = r.ok ? ((await r.json()) as HootContent) : null; } catch { content = null; }
  const text = content ? shareTextFor(content.shareTexts, id, score) : null;
  if (!text) return null;
  const { el, root } = h;
  const card = el('section', 'share-card share-ranked');
  card.setAttribute('aria-label', 'Share card');
  card.append(el('p', 'share-line', text));
  const status = el('p', 'share-status muted'); status.setAttribute('role', 'status');
  const btn = el('button', 'cta share-copy', 'Copy text'); btn.type = 'button';
  btn.onclick = async () => { status.textContent = (await copy(text)) ? 'Copied!' : 'Copy failed. Select the text above and copy it by hand.'; };
  card.append(btn, status);
  if (h.onExit) { const back = el('button', 'ghost', 'Back'); back.type = 'button'; back.onclick = h.onExit; card.append(back); }
  root.replaceChildren(card);
  return card;
}
