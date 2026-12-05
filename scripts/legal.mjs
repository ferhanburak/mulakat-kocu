// Copies the legal texts in docs/legal into the app (src/data/legal.ts), so they can be read offline.
// Run after editing them: npm run legal   (a test fails while the copy is out of date)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const docs = {
  terms: { tr: 'kullanim-sartlari.md', en: 'terms-of-use.md' },
  privacy: { tr: 'gizlilik-politikasi.md', en: 'privacy-policy.md' },
};

/** The text the app shows: without the "draft" note for us at the top. */
function forApp(md) {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/^(# .*\n)\n(> .*\n)+\n/, '$1\n')
    .trim();
}

function legalSource() {
  const out = {};
  for (const [doc, files] of Object.entries(docs)) {
    out[doc] = {};
    for (const [lang, file] of Object.entries(files)) out[doc][lang] = forApp(fs.readFileSync(path.join(root, 'docs/legal', file), 'utf8'));
  }
  return `// Generated from docs/legal by scripts/legal.mjs. Don't edit: change the .md files and run npm run legal.\n\nexport const LEGAL = ${JSON.stringify(out, null, 2)} as const;\n\nexport type LegalDoc = keyof typeof LEGAL;\n`;
}

const target = path.join(root, 'src/data/legal.ts');
if (process.argv.includes('--check')) {
  // Used by a test: fails while the app's copy differs from docs/legal.
  const now = fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
  if (now !== legalSource()) {
    console.error('src/data/legal.ts is out of date: run npm run legal');
    process.exit(1);
  }
} else {
  fs.writeFileSync(target, legalSource());
  console.log('src/data/legal.ts updated');
}
