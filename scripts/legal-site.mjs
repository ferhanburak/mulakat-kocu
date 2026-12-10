// Builds the public web pages of the legal texts (for the store listings) from docs/legal into site/.
// Run: npm run legal:site   — the Pages workflow runs it on every push that changes docs/legal.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const out = path.join(root, process.argv[2] ?? 'site');

const pages = [
  { file: 'gizlilik-politikasi', lang: 'tr', other: 'privacy-policy' },
  { file: 'privacy-policy', lang: 'en', other: 'gizlilik-politikasi' },
  { file: 'kullanim-sartlari', lang: 'tr', other: 'terms-of-use' },
  { file: 'terms-of-use', lang: 'en', other: 'kullanim-sartlari' },
];

/** Same text the app shows: without the "draft" note for us at the top (see scripts/legal.mjs). */
const forWeb = (md) =>
  md
    .replace(/\r\n/g, '\n')
    .replace(/^(# .*\n)\n(> .*\n)+\n/, '$1\n')
    .trim();

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Inline marks the texts use: **bold**, *italic* and `code` (like src/lib/markdown.ts). */
const inline = (text) =>
  esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');

const cells = (line, tag) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => `<${tag}>${inline(c.trim())}</${tag}>`)
    .join('');

/** Headings, paragraphs, lists, quotes and tables: the same blocks src/lib/markdown.ts reads. */
function toHtml(md) {
  const html = [];
  for (const chunk of md.split(/\n{2,}/)) {
    const lines = chunk.split('\n').filter((l) => l.trim());
    if (lines.length === 0) continue;
    const first = lines[0];
    if (/^# /.test(first)) html.push(`<h1>${inline(first.slice(2).trim())}</h1>`);
    else if (/^#{2,} /.test(first)) html.push(`<h2>${inline(first.replace(/^#+ /, '').trim())}</h2>`);
    else if (first.startsWith('>')) html.push(`<blockquote>${inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}</blockquote>`);
    else if (first.startsWith('|') && lines.length >= 2 && /^\|?\s*:?-+/.test(lines[1])) {
      const rows = lines.slice(2).map((l) => `<tr>${cells(l, 'td')}</tr>`).join('');
      html.push(`<div class="table"><table><thead><tr>${cells(first, 'th')}</tr></thead><tbody>${rows}</tbody></table></div>`);
    } else if (/^(- |\* |\d+\. )/.test(first)) {
      const tag = /^\d+\. /.test(first) ? 'ol' : 'ul';
      html.push(`<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^(- |\* |\d+\. )/, ''))}</li>`).join('')}</${tag}>`);
    } else html.push(`<p>${inline(lines.join('\n'))}</p>`);
  }
  return html.join('\n');
}

const css = `:root{--bg:#fff;--fg:#1f2937;--muted:#6b7280;--line:#e5e7eb;--accent:#5B4BDB}
@media (prefers-color-scheme:dark){:root{--bg:#111827;--fg:#e5e7eb;--muted:#9ca3af;--line:#374151;--accent:#a5a0f5}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}h1{font-size:1.7rem;line-height:1.25}h2{font-size:1.2rem;margin-top:2rem}
a{color:var(--accent)}nav{display:flex;justify-content:space-between;gap:12px;font-size:.95rem;color:var(--muted)}
blockquote{margin:0;padding:8px 14px;border-left:3px solid var(--accent);color:var(--muted)}
.table{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:.93rem}th,td{border:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}`;

function page({ lang, title, body, nav }) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Prova</title>
<style>${css}</style>
</head>
<body>
<main>
<nav>${nav}</nav>
${body}
</main>
</body>
</html>
`;
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const titles = {};
for (const p of pages) {
  const md = forWeb(fs.readFileSync(path.join(root, 'docs/legal', `${p.file}.md`), 'utf8'));
  titles[p.file] = md.match(/^# (.*)/)[1].trim();
}
for (const p of pages) {
  const md = forWeb(fs.readFileSync(path.join(root, 'docs/legal', `${p.file}.md`), 'utf8'));
  const nav = `<a href="./">Prova</a><a href="${p.other}.html" lang="${p.lang === 'tr' ? 'en' : 'tr'}">${p.lang === 'tr' ? 'English' : 'Türkçe'}</a>`;
  fs.writeFileSync(path.join(out, `${p.file}.html`), page({ lang: p.lang, title: titles[p.file], body: toHtml(md), nav }));
}

const link = (f) => `<li><a href="${f}.html">${esc(titles[f])}</a></li>`;
const index = `<h1>Prova: Mülakat Koçu</h1>
<h2>Türkçe</h2><ul>${link('gizlilik-politikasi')}${link('kullanim-sartlari')}</ul>
<h2>English</h2><ul>${link('privacy-policy')}${link('terms-of-use')}</ul>`;
fs.writeFileSync(path.join(out, 'index.html'), page({ lang: 'tr', title: 'Yasal metinler', body: index, nav: '<span>Prova</span>' }));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`${pages.length + 1} pages written to ${path.relative(root, out)}/`);
