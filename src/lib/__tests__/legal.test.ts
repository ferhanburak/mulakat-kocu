import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { LEGAL } from '@/data/legal';
import { parseMarkdown, spans } from '@/lib/markdown';

describe('legal texts in the app', () => {
  it('match docs/legal (run npm run legal after editing them)', () => {
    const root = path.resolve(__dirname, '../../..');
    expect(() => execFileSync('node', [path.join(root, 'scripts/legal.mjs'), '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  it('leave out the draft note meant for us', () => {
    for (const doc of Object.values(LEGAL)) for (const text of Object.values(doc)) expect(text).not.toMatch(/Taslak\.|Draft\./);
  });

  it('read as headings, lists and tables, with nothing left unparsed', () => {
    for (const doc of Object.values(LEGAL)) {
      for (const text of Object.values(doc)) {
        const blocks = parseMarkdown(text);
        expect(blocks[0].kind).toBe('title');
        expect(blocks.some((b) => b.kind === 'heading')).toBe(true);
        // A list line glued to a paragraph would show its "- " as text.
        for (const b of blocks) if (b.kind === 'paragraph') expect(b.spans.map((s) => s.text).join('')).not.toMatch(/\n- /);
      }
    }
    const privacy = parseMarkdown(LEGAL.privacy.tr);
    const table = privacy.find((b) => b.kind === 'table');
    expect(table?.kind === 'table' && table.rows.length).toBeGreaterThan(3);
  });
});

describe('spans', () => {
  it('reads bold, italic and code', () => {
    expect(spans('a **b** *c* `d` e')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' ' },
      { text: 'c', italic: true },
      { text: ' ' },
      { text: 'd' },
      { text: ' e' },
    ]);
  });
});
