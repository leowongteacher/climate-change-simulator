#!/usr/bin/env node
/**
 * tests/run-tests.mjs
 * Zero-dependency Node test suite for Climate Change Simulator.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

const data = require(path.join(ROOT, 'src', 'data.js'));
const Engine = require(path.join(ROOT, 'src', 'engine.js'));
const {
  CATEGORY_META,
  FACTORS,
  FACTOR_ICONS,
  CAUSAL_RULES,
  MISSIONS,
  SANDBOX_PRESETS,
  I18N
} = data;

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

test('FACTORS has 17 entries (12 core + 5 sandbox)', () => {
  assert.equal(FACTORS.length, 17);
  const core = FACTORS.filter((f) => f.scope === 'core');
  const sandbox = FACTORS.filter((f) => f.scope === 'sandbox');
  assert.equal(core.length, 12);
  assert.equal(sandbox.length, 5);
});

test('Every factor has valid bilingual names, category, baseline 50, and inline SVG icon', () => {
  const ids = new Set();
  for (const f of FACTORS) {
    assert.ok(f.id && !ids.has(f.id), `Duplicate or empty factor id: ${f.id}`);
    ids.add(f.id);
    assert.ok(f.name && typeof f.name.en === 'string' && f.name.en.length > 0);
    assert.ok(f.name && typeof f.name.zh === 'string' && f.name.zh.length > 0);
    assert.ok(CATEGORY_META[f.category], `Missing category meta for ${f.category}`);
    assert.equal(f.baseline, 50);
    assert.ok(FACTOR_ICONS[f.icon], `Missing icon '${f.icon}' in FACTOR_ICONS`);
    assert.ok(FACTOR_ICONS[f.icon].includes('<svg'), `Icon '${f.icon}' must be inline SVG`);
  }
  assert.ok(FACTOR_ICONS.polar_bear && FACTOR_ICONS.polar_bear.includes('<svg'), 'Missing polar_bear SVG');
});

test('CAUSAL_RULES has 17 entries (12 core + 5 sandbox) with valid endpoints, signs, and weights', () => {
  assert.equal(CAUSAL_RULES.length, 17);
  assert.equal(CAUSAL_RULES.filter((r) => r.scope === 'core').length, 12);
  assert.equal(CAUSAL_RULES.filter((r) => r.scope === 'sandbox').length, 5);

  const factorIds = new Set(FACTORS.map((f) => f.id));
  for (const r of CAUSAL_RULES) {
    assert.ok(factorIds.has(r.from), `Unknown rule.from: ${r.from}`);
    assert.ok(factorIds.has(r.to), `Unknown rule.to: ${r.to}`);
    assert.notEqual(r.from, r.to, `Self-loop rule found: ${r.id}`);
    assert.ok(r.sign === 1 || r.sign === -1, `Invalid sign on ${r.id}: ${r.sign}`);
    assert.ok(r.weight >= 0.3 && r.weight <= 0.6, `Weight out of [0.3, 0.6] on ${r.id}: ${r.weight}`);
    assert.ok(r.hintWrongDir?.en && r.hintWrongDir?.zh, `Missing hintWrongDir on ${r.id}`);
    assert.ok(r.hintWrongSign?.en && r.hintWrongSign?.zh, `Missing hintWrongSign on ${r.id}`);
    assert.ok(r.explanation?.en && r.explanation?.zh, `Missing explanation on ${r.id}`);
  }
});

test('MISSIONS has 4 entries and SANDBOX_PRESETS has 3 entries', () => {
  assert.equal(MISSIONS.length, 4);
  assert.equal(SANDBOX_PRESETS.length, 3);
  const factorIds = new Set(FACTORS.map((f) => f.id));
  for (const m of MISSIONS) {
    assert.ok(m.allowedFactors.length >= 4);
    for (const fid of m.allowedFactors) {
      assert.ok(factorIds.has(fid), `Unknown mission factor ${fid}`);
    }
    for (const edge of m.requiredEdges) {
      const rule = CAUSAL_RULES.find((r) => r.from === edge.from && r.to === edge.to && r.sign === edge.sign);
      assert.ok(rule, `Mission ${m.id} required edge ${edge.from} -> ${edge.to} (${edge.sign}) missing from CAUSAL_RULES`);
    }
  }
});

test('I18N has matching en and zh keys', () => {
  const enKeys = Object.keys(I18N.en).sort();
  const zhKeys = Object.keys(I18N.zh).sort();
  assert.deepEqual(enKeys, zhKeys);
});

test('Built index.html exists and contains TEACHER EDITABLE SECTION markers', () => {
  const indexPath = path.join(ROOT, 'index.html');
  assert.ok(fs.existsSync(indexPath), 'index.html must exist');
  const html = fs.readFileSync(indexPath, 'utf8');
  assert.ok(html.includes('TEACHER EDITABLE SECTION START'), 'Missing TEACHER EDITABLE SECTION START');
  assert.ok(html.includes('TEACHER EDITABLE SECTION END'), 'Missing TEACHER EDITABLE SECTION END');
});

test('Engine.runSelfTest() passes 100% of all 17 causal rules and multi-hop chains', () => {
  const res = Engine.runSelfTest();
  assert.equal(res.failures.length, 0, `SelfTest failures: ${JSON.stringify(res.failures)}`);
  assert.ok(res.passed > 0 && res.passed === res.total);
});

test('Engine.validateLink catches self_loop, duplicate, wrong_direction, wrong_sign, no_relation, and accepts valid', () => {
  const existing = [{ from: 'fossil_fuel', to: 'co2', sign: 1 }];

  const selfLoop = Engine.validateLink('co2', 'co2', 1, existing, 'en');
  assert.equal(selfLoop.ok, false);
  assert.equal(selfLoop.reason, 'self_loop');

  const dup = Engine.validateLink('fossil_fuel', 'co2', 1, existing, 'en');
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');

  const wrongSign = Engine.validateLink('co2', 'ghg', -1, existing, 'en');
  assert.equal(wrongSign.ok, false);
  assert.equal(wrongSign.reason, 'wrong_sign');

  const wrongDir = Engine.validateLink('ghg', 'co2', 1, existing, 'en');
  assert.equal(wrongDir.ok, false);
  assert.equal(wrongDir.reason, 'wrong_direction');

  const noRel = Engine.validateLink('fossil_fuel', 'flood_frequency', 1, existing, 'en');
  assert.equal(noRel.ok, false);
  assert.equal(noRel.reason, 'no_relation');

  const valid = Engine.validateLink('co2', 'ghg', 1, existing, 'en');
  assert.equal(valid.ok, true);
  assert.equal(valid.reason, 'valid');
  assert.equal(valid.rule.id, 'r06');
});

test('Engine.getProgressiveHint never reveals +/− on click 1 and reveals on click 2', () => {
  const m1 = MISSIONS[0];
  const hint1 = Engine.getProgressiveHint(m1, ['fossil_fuel', 'co2'], [], 1, 'en');
  assert.equal(hint1.level, 1);
  assert.equal(hint1.revealAnswer, false);
  assert.ok(!hint1.message.includes('(+)'), 'Click 1 must not reveal (+)');
  assert.ok(!hint1.message.includes('"+"'), 'Click 1 must not reveal "+"');
  assert.deepEqual(hint1.highlightIds, []);

  const hint2 = Engine.getProgressiveHint(m1, ['fossil_fuel', 'co2'], [], 2, 'en');
  assert.equal(hint2.level, 2);
  assert.equal(hint2.revealAnswer, true);
  assert.deepEqual(hint2.highlightIds, ['fossil_fuel', 'co2']);
  assert.ok(hint2.message.includes('+'));
});

test('Engine.topologicalSort throws on cycle', () => {
  assert.throws(
    () => Engine.topologicalSort(['a', 'b'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }]),
    /Cycle detected/
  );
});

test('QA #4: Built index.html is 100% offline with zero external http(s) script/link/img URLs', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const extRegex = /(<script[^>]+src\s*=|<link[^>]+href\s*=|<img[^>]+src\s*=|url\(\s*['"]?)\s*https?:\/\//i;
  assert.equal(extRegex.test(html), false, 'Found external HTTP/HTTPS asset URL in index.html');
});

test('QA #5: Stylesheet enforces >=16px base font and >=44px touch targets', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
  assert.ok(css.includes('font-size: 16px'), 'Base 16px font-size missing');
  assert.ok(css.includes('min-height: 44px'), '44px min-height touch target missing');
  assert.ok(css.includes('min-width: 44px'), '44px min-width touch target missing');
});

test('QA #6: Colorblind causal encoding (stroke-dasharray, #e85349, #2d82d6) present in canvas.js', () => {
  const canvasCode = fs.readFileSync(path.join(ROOT, 'src', 'canvas.js'), 'utf8');
  assert.ok(canvasCode.includes('stroke-dasharray'), 'Missing stroke-dasharray for negative arrows');
  assert.ok(canvasCode.includes('#e85349'), 'Missing #e85349 positive color');
  assert.ok(canvasCode.includes('#2d82d6'), 'Missing #2d82d6 negative color');
});

test('QA #7: All SANDBOX_PRESETS reference valid factor IDs and valid CAUSAL_RULES edges', () => {
  const factorIds = new Set(FACTORS.map((f) => f.id));
  for (const preset of SANDBOX_PRESETS) {
    assert.ok(preset.nodes.length >= 12, `Preset ${preset.id} has too few nodes`);
    const presetNodes = new Set(preset.nodes.map((n) => n.id));
    for (const n of preset.nodes) {
      assert.ok(factorIds.has(n.id), `Unknown factor ${n.id} in preset ${preset.id}`);
    }
    for (const e of preset.edges) {
      assert.ok(presetNodes.has(e.from) && presetNodes.has(e.to), `Preset ${preset.id} edge endpoint missing from nodes`);
      const valid = Engine.validateLink(e.from, e.to, e.sign, [], 'en');
      assert.equal(valid.ok, true, `Preset ${preset.id} invalid edge ${e.from}->${e.to}: ${valid.reason}`);
    }
  }
});

test('QA #8: Sandbox presets propagate driver values accurately to all downstream factors', () => {
  const sandboxCode = fs.readFileSync(path.join(ROOT, 'src', 'sandbox.js'), 'utf8');
  assert.ok(sandboxCode.includes('propagateLive'), 'src/sandbox.js must call propagateLive after loading a preset');

  function settlePreset(presetId) {
    const preset = SANDBOX_PRESETS.find((p) => p.id === presetId);
    assert.ok(preset, `Missing preset ${presetId}`);
    const nodes = {};
    for (const n of preset.nodes) {
      nodes[n.id] = { id: n.id, initial: n.value, value: n.value };
    }
    for (let i = 0; i < 24; i += 1) {
      const next = Engine.stepSimulation(nodes, preset.edges, 50, 0.25);
      for (const id of Object.keys(next)) nodes[id].value = next[id].value;
    }
    return nodes;
  }

  const hi = settlePreset('high_emission');
  assert.ok(hi.fossil_fuel.value > 50, 'high_emission fossil_fuel must rise');
  assert.ok(hi.forest_area.value < 50, 'high_emission forest_area must fall');
  assert.ok(hi.co2.value > 50, 'high_emission co2 must rise');
  assert.ok(hi.methane.value > 50, 'high_emission methane must rise');
  assert.ok(hi.ghg.value > 50, 'high_emission ghg must rise');
  assert.ok(hi.global_temp.value > 50, 'high_emission global_temp must rise');
  assert.ok(hi.glacier_area.value < 50, 'high_emission glacier_area must shrink');
  assert.ok(hi.extreme_weather.value > 50, 'high_emission extreme_weather must rise');
  assert.ok(hi.flood_frequency.value > 50, 'high_emission flood_frequency must rise');

  const lo = settlePreset('low_emission');
  assert.ok(lo.energy_demand.value < 50, 'low_emission energy_demand must fall');
  assert.ok(lo.renewable_capacity.value > 50, 'low_emission renewable_capacity must rise');
  assert.ok(lo.fossil_fuel.value < 50, 'low_emission fossil_fuel must fall');
  assert.ok(lo.forest_area.value > 50, 'low_emission forest_area must rise');
  assert.ok(lo.co2.value < 50, 'low_emission co2 must fall');
  assert.ok(lo.methane.value < 50, 'low_emission methane must fall');
  assert.ok(lo.ghg.value < 50, 'low_emission ghg must fall');
  assert.ok(lo.global_temp.value < 50, 'low_emission global_temp must fall');
  assert.ok(lo.glacier_area.value > 50, 'low_emission glacier_area must grow');
  assert.ok(lo.extreme_weather.value < 50, 'low_emission extreme_weather must fall');
  assert.ok(lo.flood_frequency.value < 50, 'low_emission flood_frequency must fall');
});

test('QA #9: Classroom toolkit (TEACHER_PIN, report card, teacher console, SFX) present', () => {
  assert.equal(data.TEACHER_PIN, 'Blmcsswcw', 'TEACHER_PIN must match Blmcsswcw');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('openReportCardModal'), 'Missing openReportCardModal');
  assert.ok(html.includes('openTeacherConsoleModal'), 'Missing openTeacherConsoleModal');
  assert.ok(html.includes('btn-nav-report'), 'Missing top bar Report Card button');
  assert.ok(html.includes('resetAllStudentProgress'), 'Missing shared iPad reset helper');
  assert.ok(html.includes('CS.Sound'), 'Missing CS.Sound Web Audio engine');
  assert.ok(html.includes('grandCelebrate'), 'Missing grandCelebrate Stage 4 fanfare');
  assert.ok(html.includes('gameEntry'), 'Missing gameEntry first-visit sound');
  assert.ok(html.includes('report-screen'), 'Missing dedicated report-screen page');
  assert.ok(!html.includes('(HK S1 Science)') && !html.includes('100% Offline Report'), 'Report card should be simplified without (HK S1 Science) or 100% Offline Report footer');
  assert.ok(html.includes('checkPass'), 'Missing checkPass SFX');
  assert.ok(data.SOUND_ASSETS && typeof data.SOUND_ASSETS === 'object', 'Missing SOUND_ASSETS map');
  assert.equal(data.SOUND_ASSETS.linkPos, 'assets/sounds/link.mp3', 'linkPos must use unified link.mp3');
  assert.equal(data.SOUND_ASSETS.linkNeg, 'assets/sounds/link.mp3', 'linkNeg must use unified link.mp3');
  assert.equal(data.SOUND_ASSETS.delete, 'assets/sounds/link.mp3', 'delete must use unified link.mp3');
  assert.equal(data.SOUND_ASSETS.sliderTick, undefined, 'sliderTick should stay built-in synth');
  assert.equal(data.SOUND_ASSETS.simStart, undefined, 'simStart should stay built-in synth');
  const soundKeys = Object.keys(data.SOUND_ASSETS);
  for (const k of soundKeys) {
    const p = data.SOUND_ASSETS[k];
    assert.ok(p.startsWith('assets/sounds/') && !p.includes('://'), `Invalid relative sound path for ${k}: ${p}`);
  }
});

test('QA #10: All 9 ordered source modules are bundled into index.html with valid JS syntax', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const expected = ['data.js', 'engine.js', 'canvas.js', 'charts.js', 'intro.js', 'coach.js', 'missions.js', 'sandbox.js', 'app.js'];
  for (const mod of expected) {
    assert.ok(html.includes(`/* --- ${mod} --- */`), `Missing bundled module ${mod} in index.html`);
  }
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match && match[1], 'Missing inline <script> in index.html');
  new vm.Script(match[1], { filename: 'index.html' });
});

test('QA #11: Report Card layout prevents input overflow, matches game theme, and Badges shows star rules', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
  const rcInputMatch = css.match(/\.rc-input\s*\{([^}]*)\}/);
  assert.ok(rcInputMatch, 'Missing .rc-input CSS rule');
  assert.ok(rcInputMatch[1].includes('box-sizing: border-box'), '.rc-input must set box-sizing: border-box');
  assert.ok(rcInputMatch[1].includes('width: 100%'), '.rc-input must set width: 100% to prevent grid overflow');
  assert.ok(rcInputMatch[1].includes('min-width: 0'), '.rc-input must set min-width: 0 to prevent grid overflow');

  const rcControlsMatch = css.match(/\.rc-page-controls\s*\{([^}]*)\}/);
  assert.ok(rcControlsMatch && rcControlsMatch[1].includes('min-width: 0'), '.rc-page-controls must set min-width: 0');
  const rcPreviewMatch = css.match(/\.rc-page-preview\s*\{([^}]*)\}/);
  assert.ok(rcPreviewMatch && rcPreviewMatch[1].includes('min-width: 0'), '.rc-page-preview must set min-width: 0');

  assert.ok(html.includes('rc-back-btn'), 'Report card must provide inline Back button while keeping real Top Bar visible');
  assert.ok(html.includes('rc-download-btn'), 'Report card must use glossy 3D-raised primary download button');
  assert.ok(html.includes('positionTrendDrawerSmart'), 'Charts must auto-place Trend drawer in clear canvas area on Run');
  assert.ok(html.includes('eco-current-stage-stars'), 'Badges modal must show current stage stars');
  assert.ok(html.includes('eco-star-rules'), 'Badges modal must show how to earn stars');
  assert.ok(html.includes('Mission Complete') && html.includes('Smart Detective') && html.includes('Quiz Master'), 'Badges star rules must show encouraging 3-star milestones');
  assert.ok(html.includes('openZoomInput'), 'Zoom % label must support keyboard editing via click/double-click');
  assert.ok(html.includes('btn-stage4-report'), 'Stage 4 completion must let user choose View Report Card or Stay & Explore');
  const scriptSection = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || '';
  assert.ok(!scriptSection.includes('eco-goal-chip-row'), 'Mission Goal modal must remove the green factor chip row');
  assert.ok(!scriptSection.includes('/400') && !scriptSection.includes('/ 400'), 'UI must use Stars-only system (no /400 score strings)');
  assert.ok(!scriptSection.includes('Score: ${') && !scriptSection.includes('得分：'), 'UI must use Stars-only system (no Score/得分 labels)');
  assert.ok(scriptSection.includes('midTop'), 'Trend drawer smart placement must prefer vertically centered slots');
  const appShellIdx = html.indexOf('id="app-shell"');
  const topBarIdx = html.indexOf('id="top-bar"');
  const reportIdx = html.indexOf('id="report-screen"');
  assert.ok(appShellIdx !== -1 && topBarIdx > appShellIdx && reportIdx > topBarIdx, '#report-screen must live inside #app-shell below #top-bar so Top Bar remains visible');
});

test('QA #12: Adventure-game UI polish (active stage star, gradient zone pills, Pip TIPS widget, floating HUD, wooden deck, drag-to-zone glow)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'src', 'styles.css'), 'utf8');
  const coachCode = fs.readFileSync(path.join(ROOT, 'src', 'coach.js'), 'utf8');
  const canvasCode = fs.readFileSync(path.join(ROOT, 'src', 'canvas.js'), 'utf8');
  const missionsCode = fs.readFileSync(path.join(ROOT, 'src', 'missions.js'), 'utf8');

  assert.ok(missionsCode.includes('stage-active-star'), 'Active stage tab must render a gold star badge');
  assert.ok(css.includes('.stage-active-star'), 'Missing .stage-active-star styling');

  assert.ok(canvasCode.includes('data-zone-id="${z.id}"'), 'Zone columns and pills must include data-zone-id');
  for (const zid of ['human_actions', 'energy_forest', 'carbon_gases', 'climate_impacts']) {
    assert.ok(css.includes(`.eco-zone-pill[data-zone-id="${zid}"]`), `Missing gradient capsule rule for ${zid}`);
  }

  assert.ok(coachCode.includes('let isCollapsed = true;'), 'Pip coach widget must start collapsed by default');
  assert.ok(coachCode.includes('tip-cue-pos') && coachCode.includes('tip-cue-neg'), 'Pip tips must color-code (+) red and (−) blue cues');
  assert.ok(coachCode.includes("currentMood === 'oops'") && coachCode.includes('is-shaking'), 'Pip must shake and auto-expand on oops');
  assert.ok(coachCode.includes("currentMood === 'celebrate'") && coachCode.includes('spawnPipConfetti'), 'Pip must cheer with confetti on celebrate');
  assert.ok(css.includes('user-select: none') && css.includes('pip-idle-float') && css.includes('pip-pop') && css.includes('pip-cheer') && css.includes('pip-shake'), 'Missing Pip animation keyframes or user-select: none');

  const bodySection = html.slice(html.indexOf('<body'));
  const stageIdx = bodySection.indexOf('id="canvas-stage"');
  const hudIdx = bodySection.indexOf('class="eco-hud-strip eco-floating-hud"');
  const badgesIdx = bodySection.indexOf('id="btn-badges"');
  const simControlsIdx = bodySection.indexOf('id="sim-controls"');
  assert.ok(stageIdx !== -1 && hudIdx > stageIdx, 'Floating control bar must live inside #canvas-stage');
  assert.ok(badgesIdx !== -1 && simControlsIdx > badgesIdx, 'Badges trophy button must sit left of Run controls');

  assert.ok(html.includes('eco-wood-desk'), 'Missing wooden desk card dock layer');
  assert.ok(canvasCode.includes('eco-deck-card-inner'), 'Deck cards must use tabletop card inner body');
  assert.ok(css.includes('4px solid var(--card-accent') && css.includes('#fffef6') && css.includes('#fdefd4'), 'Deck cards must match tabletop reference style (colored outer border, warm ivory body, peach-parchment icon frame)');
  assert.ok(canvasCode.includes('highlightTargetZone') && css.includes('.eco-zone-col.is-drop-target'), 'Drag-to-zone live glow feedback missing');

  // Trend drawer resize handle + board-game wooden card-slot holder + bottom corner swap checks
  const appCode = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
  assert.ok(bodySection.includes('id="trend-resize-handle"'), 'Trend drawer must include bottom-right resize handle');
  assert.ok(appCode.includes('trendResizeHandle') && appCode.includes('applyTrendSize'), 'Trend drawer resize Pointer Events logic missing');
  assert.ok(!bodySection.includes('class="eco-arrow-legend"'), 'Bottom-right Same/Opposite legend must be removed');
  assert.ok(/\.eco-zoom-pill\s*\{[^}]*right:\s*12px/.test(css), 'Zoom pill must be moved to bottom-right');
  assert.ok(/\.eco-pip-widget\s*\{[^}]*bottom:\s*10px[^}]*left:\s*12px/.test(css), 'Pip TIPS widget must be moved to bottom-left');
  const trayIdx = bodySection.indexOf('class="eco-wood-desk eco-wood-tray"');
  const grooveIdx = bodySection.indexOf('class="eco-wood-slot-groove"');
  const paletteListIdx = bodySection.indexOf('id="palette-list"');
  const lipIdx = bodySection.indexOf('class="eco-wood-slot-lip"');
  assert.ok(trayIdx !== -1 && grooveIdx > trayIdx && paletteListIdx > grooveIdx && lipIdx > paletteListIdx, 'Board-game slot groove, #palette-list, and front wooden lip must live inside .eco-wood-tray');
  assert.ok(css.includes('width: fit-content;') && css.includes('inset 0 4px 6px'), 'Wooden card-slot holder must use fit-content adaptive width and dark carved slot groove');
  assert.ok(!css.includes('rotateX(16deg)'), 'Old tilted trapezoid wooden board must be removed');
  assert.ok(/\.eco-pip-ring\s*\{[^}]*width:\s*84px/.test(css) && /\.eco-pip-ring\s*\{[^}]*overflow:\s*visible/.test(css), 'Pip avatar ring must be 84px with overflow: visible pop-out style');
  assert.ok(css.includes('inset 0 -4px 0 #7450bc'), 'Eco-zone pills must use cushioned 3D bevel style matching reference');
  assert.ok(/\.eco-hud-strip\.eco-floating-hud\s*\{[^}]*top:\s*4px/.test(css), 'Top-right floating control bar must be raised to top: 4px');
  assert.ok(bodySection.includes('class="eco-hud-divider"') && css.includes('inset 0 -4px 0 #c6d5e3') && css.includes('inset 0 -4px 0 #1f7d4e'), 'Floating HUD must match glossy 3D reference style with divider');
  assert.ok(css.includes('paint-order: stroke fill') && css.includes('#74c7f4') && css.includes('#f2cc7e') && css.includes('inset 0 -4px 0 #c6d8e6'), 'Top bar and outlined logo wordmark must match reference style');
  assert.ok(css.includes('inset 0 -3.5px 0 rgba(206, 142, 34, 0.45)'), 'Auto-Arrange button in zoom pill must use butter-gold 3D bevel style');
  assert.ok(/\.eco-top-bar\s*\{[^}]*flex-wrap:\s*nowrap\s*!important/.test(css), '.eco-top-bar must enforce flex-wrap: nowrap !important so right-side pills stay on one row on iPad 1024x768');
  const dataCode = fs.readFileSync(path.join(ROOT, 'src', 'data.js'), 'utf8');
  for (const hex of ['#e5dced', '#c9e5d5', '#badff0', '#cde9f4']) {
    assert.ok(dataCode.includes(hex), `src/data.js ZONES must use seamless top-edge sky color ${hex}`);
  }
  assert.ok(/\.eco-deck-card\s*\{[^}]*width:\s*96px\s*!important/.test(css), 'Option B: .eco-deck-card must restore compact 96px tabletop card width');
  assert.ok(/\.eco-deck-card\s+\.eco-deck-name[\s\S]*?overflow:\s*visible;/.test(css), 'Option B: .eco-deck-name must override overflow clipping');
  for (const label of ['Energy Saving', 'Energy Demand', 'Fossil Fuels', 'CO₂ Conc.', 'GHG Conc.']) {
    assert.ok(dataCode.includes(`deckLabel: { en: '${label}'`), `src/data.js missing Option B deckLabel: ${label}`);
  }
  for (const orig of ['Energy Conservation', 'Global Energy Demand', 'Fossil Fuel Combustion', 'CO₂ Concentration', 'Greenhouse Gas Conc.']) {
    assert.ok(dataCode.includes(`shortName: { en: '${orig}'`), `src/data.js must preserve original shortName: ${orig}`);
  }
  assert.ok(canvasCode.includes('function getFactorDeckLabel('), 'src/canvas.js must define getFactorDeckLabel');
  assert.ok(canvasCode.includes('eco-deck-name">${getFactorDeckLabel(f, lang)}'), 'renderPalette must use getFactorDeckLabel on bottom deck cards');
  assert.ok(canvasCode.includes('eco-tile-title">${getFactorShortName(factor, lang)}'), 'Canvas flat tiles must preserve original getFactorShortName');
  const namesDoc = fs.readFileSync(path.join(ROOT, 'FACTOR_NAMES.md'), 'utf8');
  for (const fid of [
    'energy_saving', 'solar_wind', 'deforestation', 'reforestation', 'reduce_beef',
    'energy_demand', 'renewable_capacity', 'fossil_fuel', 'forest_area', 'cattle_population',
    'co2', 'methane', 'ghg', 'extreme_weather', 'global_temp', 'glacier_area', 'flood_frequency'
  ]) {
    assert.ok(namesDoc.includes(`\`${fid}\``), `FACTOR_NAMES.md missing canonical factor ID: ${fid}`);
  }
});

if (!process.exitCode) {
  console.log(`\nAll ${passed} tests PASSED.`);
}
