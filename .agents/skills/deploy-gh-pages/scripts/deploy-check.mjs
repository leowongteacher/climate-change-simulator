import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function existsCaseSensitive(relPath) {
  const clean = relPath.replace(/^\.\//, '').split('?')[0].split('#')[0];
  const parts = clean.split('/').filter(Boolean);
  let cur = root;
  for (const part of parts) {
    if (!fs.existsSync(cur)) return { ok: false, reason: 'missing dir ' + cur };
    const entries = fs.readdirSync(cur);
    const exact = entries.find((e) => e === part);
    if (!exact) {
      const ci = entries.find((e) => e.toLowerCase() === part.toLowerCase());
      return ci
        ? { ok: false, reason: `CASE MISMATCH: ref=${part} disk=${ci}` }
        : { ok: false, reason: `NOT FOUND: ${clean}` };
    }
    cur = path.join(cur, exact);
  }
  return { ok: true, size: fs.statSync(cur).size };
}

const refRegex = /['"(\s](\.?\/?(?:assets|fonts|images)\/[a-zA-Z0-9._\-\/]+\.(?:png|jpe?g|webp|svg|woff2|mp3|wav|ogg))/g;
const refs = new Set();
let m;
while ((m = refRegex.exec(html)) !== null) {
  refs.add(m[1]);
}

const missing = [];
const absPaths = [];
let okCount = 0;
for (const r of [...refs].sort()) {
  if (r.startsWith('/')) absPaths.push(r);
  const res = existsCaseSensitive(r);
  if (!res.ok) missing.push(`${r} -> ${res.reason}`);
  else okCount++;
}

function dirStats(dir) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return { count: 0, bytes: 0, largest: [] };
  const files = [];
  function walk(d) {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) walk(p);
      else files.push({ rel: path.relative(root, p).replace(/\\/g, '/'), size: fs.statSync(p).size });
    }
  }
  walk(full);
  files.sort((a, b) => b.size - a.size);
  return { count: files.length, bytes: files.reduce((s, f) => s + f.size, 0), largest: files.slice(0, 5) };
}

const idxSize = fs.statSync(path.join(root, 'index.html')).size;
const assetsSt = dirStats('assets');
const fontsSt = dirStats('fonts');

console.log('=== GITHUB PAGES DEPLOYMENT CHECK ===');
console.log(`Referenced runtime files: ${refs.size} | OK (case-exact): ${okCount}`);
console.log(`Missing / case-mismatched: ${missing.length}`);
missing.forEach((x) => console.log('  [FAIL]', x));
console.log(`Absolute leading-slash paths: ${absPaths.length}`);
absPaths.forEach((x) => console.log('  [WARN]', x));
console.log(`index.html: ${(idxSize / 1024).toFixed(1)} KB | assets/: ${assetsSt.count} files (${(assetsSt.bytes / 1024 / 1024).toFixed(2)} MB) | fonts/: ${fontsSt.count} files (${(fontsSt.bytes / 1024).toFixed(1)} KB)`);
console.log(`.nojekyll: ${fs.existsSync(path.join(root, '.nojekyll'))} | .gitignore: ${fs.existsSync(path.join(root, '.gitignore'))}`);
console.log('Largest assets:');
assetsSt.largest.forEach((f) => console.log(`  ${(f.size / 1024 / 1024).toFixed(2)} MB  ${f.rel}`));

if (missing.length > 0 || absPaths.length > 0) {
  process.exit(1);
}
