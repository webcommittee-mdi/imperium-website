// One stroked word per headline (identity v2). Returns safe HTML with the last word wrapped.
// The outer span keeps the word and its full stop on one line.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function outlineLast(text: string): string {
  const m = text.match(/^(.*\s)?([^\s]+?)([.!?,]*)$/);
  if (!m) return esc(text);
  return `${esc(m[1] ?? '')}<span class="nw"><span class="out">${esc(m[2])}</span>${esc(m[3])}</span>`;
}
