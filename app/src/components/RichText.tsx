import type { ReactNode } from 'react';

/** Show a text that has `<strong>` tags. Other markup stays plain text. No HTML injection. */
export function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  const re = /<strong>(.*?)<\/strong>/gs;
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) nodes.push(text.slice(last, at));
    nodes.push(<strong key={key++}>{m[1]}</strong>);
    last = at + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}
