/**
 * A small Markdown reader for the legal texts (src/data/legal.ts): headings, paragraphs, lists,
 * quotes and tables, with **bold**, *italic* and `code` inside them. Nothing else is needed.
 */

export type Span = { text: string; bold?: boolean; italic?: boolean };
export type Block =
  | { kind: 'title' | 'heading' | 'paragraph' | 'quote'; spans: Span[] }
  | { kind: 'list'; ordered: boolean; items: Span[][] }
  | { kind: 'table'; header: Span[][]; rows: Span[][][] };

/** Inline marks: **bold**, *italic* and `code` (shown as plain text). */
export function spans(text: string): Span[] {
  const out: Span[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ text: m[1], bold: true });
    else if (m[2] !== undefined) out.push({ text: m[2], italic: true });
    else out.push({ text: m[3] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => spans(c.trim()));

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  // Blank lines separate blocks; lines inside a paragraph keep their line breaks (addresses).
  for (const chunk of md.replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const lines = chunk.split('\n').filter((l) => l.trim());
    if (lines.length === 0) continue;
    const first = lines[0];
    if (/^# /.test(first)) blocks.push({ kind: 'title', spans: spans(first.slice(2).trim()) });
    else if (/^#{2,} /.test(first)) blocks.push({ kind: 'heading', spans: spans(first.replace(/^#+ /, '').trim()) });
    else if (first.startsWith('>')) blocks.push({ kind: 'quote', spans: spans(lines.map((l) => l.replace(/^>\s?/, '')).join(' ')) });
    else if (first.startsWith('|') && lines.length >= 2 && /^\|?\s*:?-+/.test(lines[1])) {
      blocks.push({ kind: 'table', header: cells(first), rows: lines.slice(2).map(cells) });
    } else if (/^(- |\* |\d+\. )/.test(first)) {
      blocks.push({ kind: 'list', ordered: /^\d+\. /.test(first), items: lines.map((l) => spans(l.replace(/^(- |\* |\d+\. )/, ''))) });
    } else blocks.push({ kind: 'paragraph', spans: spans(lines.join('\n')) });
  }
  return blocks;
}
