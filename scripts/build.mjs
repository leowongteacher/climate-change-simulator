#!/usr/bin/env node
/**
 * scripts/build.mjs
 * Zero-dependency offline bundler for Climate Change Simulator.
 * Combines src/template.html, src/styles.css, and ordered src/*.js modules
 * into a single standalone index.html that works offline via file://.
 *
 * Module pattern: Each src/*.js module attaches exports to window.ClimateSim
 * inside an IIFE and optionally exports via module.exports for Node tests.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const OUT_FILE = path.join(ROOT, 'index.html');

const MODULE_ORDER = [
  'data.js',
  'engine.js',
  'canvas.js',
  'charts.js',
  'intro.js',
  'coach.js',
  'missions.js',
  'sandbox.js',
  'app.js'
];

const templatePath = path.join(SRC_DIR, 'template.html');
const stylesPath = path.join(SRC_DIR, 'styles.css');

if (!fs.existsSync(templatePath)) {
  console.error(`Missing template: ${templatePath}`);
  process.exit(1);
}
if (!fs.existsSync(stylesPath)) {
  console.error(`Missing stylesheet: ${stylesPath}`);
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf8');
const styles = fs.readFileSync(stylesPath, 'utf8');

const includedModules = [];
const scriptChunks = [];

for (const modName of MODULE_ORDER) {
  const modPath = path.join(SRC_DIR, modName);
  if (!fs.existsSync(modPath)) {
    continue;
  }
  const code = fs.readFileSync(modPath, 'utf8');
  includedModules.push(modName);
  scriptChunks.push(`/* --- ${modName} --- */\n${code}`);
}

const styleBlock = `<style>\n${styles}\n</style>`;
const scriptBlock = `<script>\n${scriptChunks.join('\n\n')}\n</script>`;

const bundledHtml = template
  .replace('<!-- {{STYLE_INJECT}} -->', () => styleBlock)
  .replace('<!-- {{SCRIPT_INJECT}} -->', () => scriptBlock);

fs.writeFileSync(OUT_FILE, bundledHtml, 'utf8');

const bytes = Buffer.byteLength(bundledHtml, 'utf8');
console.log(`Built ${path.basename(OUT_FILE)} (${bytes} bytes)`);
console.log(`Included modules (${includedModules.length}): ${includedModules.join(', ')}`);
