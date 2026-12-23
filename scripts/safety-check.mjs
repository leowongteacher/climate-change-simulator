#!/usr/bin/env node
/**
 * scripts/safety-check.mjs
 * Zero-dependency harness & security guard for Climate Change Simulator.
 * Checks:
 *  1. Workspace jail (no paths/symlinks escaping project root)
 *  2. Read-only docs/ reference files exist and are intact
 *  3. No forbidden git push / remote / network install/fetch commands in code or hooks
 *  4. Offline compliance in index.html & src/ (no external CDN scripts, links, or images)
 *  5. Canonical CAUSAL_RULES immutability if src/data.js exists
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = fs.realpathSync(process.cwd());
const errors = [];
const passes = [];

function ok(msg) {
  passes.push(`PASS: ${msg}`);
}

function fail(msg) {
  errors.push(`FAIL: ${msg}`);
}

// 1. Workspace jail check
const expectedDirName = 'climate-change-simulator';
if (path.basename(ROOT).toLowerCase() !== expectedDirName) {
  fail(`Must run from '${expectedDirName}' root. Current: ${ROOT}`);
} else {
  ok(`Workspace root verified: ${ROOT}`);
}

function walkAndCheckJail(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const fullPath = path.join(dir, entry.name);
    let realPath;
    try {
      realPath = fs.realpathSync(fullPath);
    } catch (err) {
      fail(`Unresolvable path/symlink: ${fullPath} (${err.message})`);
      continue;
    }
    const rel = path.relative(ROOT, realPath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      fail(`Path escapes workspace jail: ${fullPath} -> ${realPath}`);
    }
    if (entry.isDirectory()) {
      walkAndCheckJail(fullPath);
    }
  }
}

walkAndCheckJail(ROOT);
if (!errors.some((e) => e.includes('escapes workspace jail'))) {
  ok('All workspace entries resolve strictly inside project root');
}

// 2. docs/ integrity check
const requiredDocs = [
  'docs/map concept.png',
  'docs/map.png',
  'docs/Building_an_interactive_system_to_explore_socio-scientific_issues_Ws_Chi.pdf',
  'docs/Reference_Material.pdf'
];
let docsAllPresent = true;
for (const docRel of requiredDocs) {
  const full = path.join(ROOT, docRel);
  if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
    fail(`Missing or empty reference file: ${docRel}`);
    docsAllPresent = false;
  }
}
if (docsAllPresent) {
  ok('All 4 read-only reference files in docs/ are present and non-empty');
}

// 3. Forbidden command/network pattern scan in code, scripts, tests, and git hooks
const forbiddenPatterns = [
  { label: 'git push', regex: /\bgit\s+push\b/i },
  { label: 'git remote add/set-url', regex: /\bgit\s+remote\s+(add|set-url)\b/i },
  { label: 'gh cli', regex: /\bgh\s+(pr|repo|auth|gist)\b/i },
  { label: 'npm/pnpm/yarn install', regex: /\b(npm|pnpm|yarn)\s+(install|add|dlx)\b/i },
  { label: 'curl/wget/Invoke-WebRequest', regex: /\b(curl|wget|Invoke-WebRequest|iwr)\b/i },
  { label: 'fetch() network call', regex: /\bfetch\s*\(\s*['"`]https?:/i }
];

function scanCodeDirs(relDirs) {
  let clean = true;
  for (const relDir of relDirs) {
    const absDir = path.join(ROOT, relDir);
    if (!fs.existsSync(absDir)) continue;
    const files = fs.readdirSync(absDir, { withFileTypes: true });
    for (const f of files) {
      const full = path.join(absDir, f.name);
      if (f.isDirectory()) {
        scanCodeDirs([path.join(relDir, f.name)]);
        continue;
      }
      // Do not scan this guard script against its own regex definitions
      if (path.resolve(full) === path.resolve(ROOT, 'scripts', 'safety-check.mjs')) {
        continue;
      }
      // Skip default git sample hook templates created by `git init`
      if (relDir === '.git/hooks' && f.name.endsWith('.sample')) {
        continue;
      }
      if (!/\.(js|mjs|cjs|html|css|sh|ps1)$/i.test(f.name) && relDir !== '.git/hooks') {
        continue;
      }
      const content = fs.readFileSync(full, 'utf8');
      for (const pat of forbiddenPatterns) {
        if (pat.regex.test(content)) {
          fail(`Forbidden pattern '${pat.label}' found in ${path.relative(ROOT, full)}`);
          clean = false;
        }
      }
    }
  }
  return clean;
}

if (scanCodeDirs(['src', 'scripts', 'tests', '.git/hooks'])) {
  ok('No forbidden git push, remote, package-install, or network patterns in code/scripts');
}

// 4. Offline compliance check for index.html & src/
const offlineCheckFiles = [];
if (fs.existsSync(path.join(ROOT, 'index.html'))) {
  offlineCheckFiles.push('index.html');
}
for (const sub of ['src/template.html', 'src/styles.css']) {
  if (fs.existsSync(path.join(ROOT, sub))) {
    offlineCheckFiles.push(sub);
  }
}

const externalAssetRegex = /(<script[^>]+src\s*=|<link[^>]+href\s*=|<img[^>]+src\s*=|url\(\s*['"]?)\s*https?:\/\//i;
let offlineClean = true;
for (const relFile of offlineCheckFiles) {
  const content = fs.readFileSync(path.join(ROOT, relFile), 'utf8');
  if (externalAssetRegex.test(content)) {
    fail(`External HTTP/HTTPS asset reference found in ${relFile} (must be 100% offline)`);
    offlineClean = false;
  }
}
if (offlineCheckFiles.length > 0 && offlineClean) {
  ok(`Offline compliance verified (${offlineCheckFiles.join(', ')})`);
} else if (offlineCheckFiles.length === 0) {
  ok('Offline asset check skipped (Phase 0: index.html and src/ not yet created)');
}

// 5. Canonical CAUSAL_RULES immutability check (once src/data.js exists)
const CANONICAL_RULES = [
  ['energy_demand', 'fossil_fuel', 1, 'core'],
  ['renewable_capacity', 'fossil_fuel', -1, 'core'],
  ['fossil_fuel', 'co2', 1, 'core'],
  ['forest_area', 'co2', -1, 'core'],
  ['cattle_population', 'methane', 1, 'core'],
  ['co2', 'ghg', 1, 'core'],
  ['methane', 'ghg', 1, 'core'],
  ['ghg', 'global_temp', 1, 'core'],
  ['global_temp', 'extreme_weather', 1, 'core'],
  ['global_temp', 'glacier_area', -1, 'core'],
  ['glacier_area', 'flood_frequency', -1, 'core'],
  ['extreme_weather', 'flood_frequency', 1, 'core'],
  ['deforestation', 'forest_area', -1, 'sandbox'],
  ['reforestation', 'forest_area', 1, 'sandbox'],
  ['energy_saving', 'energy_demand', -1, 'sandbox'],
  ['solar_wind', 'renewable_capacity', 1, 'sandbox'],
  ['reduce_beef', 'cattle_population', -1, 'sandbox']
];

const dataFile = path.join(ROOT, 'src', 'data.js');
if (fs.existsSync(dataFile)) {
  try {
    const require = createRequire(import.meta.url);
    const dataMod = require(dataFile);
    const rules = dataMod.CAUSAL_RULES;
    if (!Array.isArray(rules) || rules.length !== CANONICAL_RULES.length) {
      fail(`CAUSAL_RULES length mismatch: expected ${CANONICAL_RULES.length}, got ${Array.isArray(rules) ? rules.length : typeof rules}`);
    } else {
      let rulesOk = true;
      for (const [from, to, sign, scope] of CANONICAL_RULES) {
        const match = rules.find((r) => r.from === from && r.to === to);
        if (!match) {
          fail(`Missing canonical causal rule: ${from} -> ${to}`);
          rulesOk = false;
        } else if (match.sign !== sign || match.scope !== scope) {
          fail(`Modified canonical rule ${from} -> ${to}: expected sign=${sign}, scope=${scope}`);
          rulesOk = false;
        } else if (typeof match.weight !== 'number' || match.weight < 0.3 || match.weight > 0.6) {
          fail(`Rule weight out of [0.3, 0.6] bounds on ${from} -> ${to}: ${match.weight}`);
          rulesOk = false;
        }
      }
      if (rulesOk) {
        ok('All 17 canonical CAUSAL_RULES verified immutable and within weight bounds');
      }
    }
  } catch (err) {
    fail(`Failed to load src/data.js for causal rule verification: ${err.message}`);
  }
} else {
  ok('CAUSAL_RULES immutability check deferred (Phase 0: src/data.js not yet created)');
}

for (const p of passes) console.log(p);
for (const e of errors) console.error(e);

if (errors.length > 0) {
  console.error(`\nSafety check FAILED with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`\nSafety check PASSED (${passes.length} checks).`);
