(function (global) {
  'use strict';

  const dataMod =
    global.ClimateSim && global.ClimateSim.CAUSAL_RULES
      ? global.ClimateSim
      : typeof require === 'function'
      ? require('./data.js')
      : null;

  if (!dataMod) {
    throw new Error('ClimateSim data layer must be loaded before engine.js');
  }

  const { FACTORS, CAUSAL_RULES } = dataMod;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getFactorName(factorId, lang) {
    const factor = FACTORS.find((f) => f.id === factorId);
    if (!factor) return factorId;
    return (factor.name && (factor.name[lang] || factor.name.en)) || factorId;
  }

  function findRule(fromId, toId) {
    return CAUSAL_RULES.find((r) => r.from === fromId && r.to === toId) || null;
  }

  /**
   * Validate a proposed causal link against CAUSAL_RULES.
   */
  function validateLink(fromId, toId, sign, existingEdges = [], lang = 'en') {
    if (fromId === toId) {
      return {
        ok: false,
        reason: 'self_loop',
        message:
          lang === 'zh'
            ? '不能把因素連向自己，請選擇另一個因素！'
            : 'A factor cannot link to itself. Try connecting to a different factor!'
      };
    }

    if (existingEdges.some((e) => e.from === fromId && e.to === toId)) {
      return {
        ok: false,
        reason: 'duplicate',
        message:
          lang === 'zh'
            ? '這兩個因素之間已經有連結了，點擊箭頭即可切換 +/− 或刪除。'
            : 'A link between these two factors already exists. Tap the arrow to flip +/− or delete it.'
      };
    }

    const rule = findRule(fromId, toId);
    if (rule) {
      if (rule.sign === sign) {
        return { ok: true, reason: 'valid', rule };
      }
      return {
        ok: false,
        reason: 'wrong_sign',
        rule,
        message: (rule.hintWrongSign && (rule.hintWrongSign[lang] || rule.hintWrongSign.en)) || ''
      };
    }

    const rev = findRule(toId, fromId);
    if (rev) {
      return {
        ok: false,
        reason: 'wrong_direction',
        rule: rev,
        message: (rev.hintWrongDir && (rev.hintWrongDir[lang] || rev.hintWrongDir.en)) || ''
      };
    }

    return {
      ok: false,
      reason: 'no_relation',
      message:
        lang === 'zh'
          ? '這兩者之間沒有直接關係，試試經過其他因素連接。'
          : "These two factors don't have a direct link here. Try connecting them through another factor!"
    };
  }

  /**
   * 2-step progressive hint generator.
   * Click 1: clue only (never reveals + or − answer).
   * Click 2+: reveals exact arrow, sign, and highlights cards.
   */
  function getProgressiveHint(mission, placedFactorIds = [], activeEdges = [], hintClicks = 1, lang = 'en') {
    if (!mission || !Array.isArray(mission.requiredEdges)) {
      return {
        level: 0,
        revealAnswer: false,
        message:
          lang === 'zh'
            ? '自由探索模式：從左側加入因素卡片，並嘗試用 + 或 − 箭頭連接它們！'
            : 'Sandbox Mode: Drag factors from the left panel and connect them with + or − arrows!',
        highlightIds: []
      };
    }

    const missing = mission.requiredEdges.find(
      (req) => !activeEdges.some((e) => e.from === req.from && e.to === req.to && e.sign === req.sign)
    );

    if (!missing) {
      return {
        level: 0,
        revealAnswer: false,
        message:
          lang === 'zh'
            ? '所有因果連結已完成！請按「檢查」或「運行」模擬。'
            : 'All causal links look complete! Click Check Answer or Run Simulation.',
        highlightIds: []
      };
    }

    const fromName = getFactorName(missing.from, lang);
    const toName = getFactorName(missing.to, lang);
    const fromPlaced = placedFactorIds.includes(missing.from);
    const toPlaced = placedFactorIds.includes(missing.to);

    if (hintClicks <= 1) {
      if (!fromPlaced || !toPlaced) {
        const missingName = !fromPlaced ? fromName : toName;
        return {
          level: 1,
          revealAnswer: false,
          message:
            lang === 'zh'
              ? `試試先把「${missingName}」拖曳到畫布上！`
              : `Try dragging "${missingName}" onto the canvas first!`,
          highlightIds: []
        };
      }

      return {
        level: 1,
        revealAnswer: false,
        message:
          lang === 'zh'
            ? `仔細看看「${fromName}」與「${toName}」。「${fromName}」會直接影響「${toName}」嗎？`
            : `Look closely at "${fromName}" and "${toName}". Does "${fromName}" directly influence "${toName}"?`,
        highlightIds: []
      };
    }

    const signSymbol = missing.sign === 1 ? '+' : '−';
    const rule = findRule(missing.from, missing.to);
    const explanation =
      rule && rule.explanation ? rule.explanation[lang] || rule.explanation.en : '';

    return {
      level: 2,
      revealAnswer: true,
      targetEdge: missing,
      message:
        lang === 'zh'
          ? `提示答案：用「${signSymbol}」箭頭連接「${fromName}」→「${toName}」！（${explanation}）`
          : `Hint Answer: Connect "${fromName}" → "${toName}" using a "${signSymbol}" arrow! (${explanation})`,
      highlightIds: [missing.from, missing.to]
    };
  }

  /**
   * Kahn's algorithm topological sort. Throws if a cycle exists.
   */
  function topologicalSort(nodeIds, edges) {
    const nodeSet = new Set(nodeIds);
    const inDegree = new Map();
    const adj = new Map();

    for (const id of nodeIds) {
      inDegree.set(id, 0);
      adj.set(id, []);
    }

    for (const e of edges) {
      if (nodeSet.has(e.from) && nodeSet.has(e.to)) {
        adj.get(e.from).push(e.to);
        inDegree.set(e.to, inDegree.get(e.to) + 1);
      }
    }

    const queue = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) queue.push(id);
    }

    const order = [];
    while (queue.length > 0) {
      const curr = queue.shift();
      order.push(curr);
      for (const nxt of adj.get(curr)) {
        const nextDeg = inDegree.get(nxt) - 1;
        inDegree.set(nxt, nextDeg);
        if (nextDeg === 0) {
          queue.push(nxt);
        }
      }
    }

    if (order.length !== nodeIds.length) {
      throw new Error('Cycle detected in causal graph');
    }

    return order;
  }

  /**
   * Pure deterministic monotonic simulation stepper.
   */
  function stepSimulation(nodesMap, edges, baseline = 50, alpha = 0.25) {
    const nodeIds = Object.keys(nodesMap);
    const order = topologicalSort(nodeIds, edges);
    const nextMap = {};

    for (const id of nodeIds) {
      nextMap[id] = { ...nodesMap[id] };
    }

    for (const id of order) {
      const node = nodesMap[id];
      const incoming = edges.filter((e) => e.to === id && nextMap[e.from]);

      if (incoming.length === 0) {
        nextMap[id].value = clamp(node.initial, 0, 100);
      } else {
        let delta = 0;
        for (const e of incoming) {
          const rule = findRule(e.from, e.to);
          const weight = rule ? rule.weight : typeof e.weight === 'number' ? e.weight : 0.5;
          delta += e.sign * weight * (nextMap[e.from].value - baseline);
        }
        const target = clamp(node.initial + delta, 0, 100);
        nextMap[id].value = clamp(node.value + alpha * (target - node.value), 0, 100);
      }
    }

    return nextMap;
  }

  function runSteps(nodesMap, edges, ticks) {
    let state = nodesMap;
    for (let i = 0; i < ticks; i += 1) {
      state = stepSimulation(state, edges);
    }
    return state;
  }

  /**
   * Automated scientific & causal fidelity self-test across all 17 CAUSAL_RULES.
   */
  function runSelfTest() {
    const failures = [];
    let passed = 0;
    let total = 0;

    function check(label, condition, detail) {
      total += 1;
      if (condition) {
        passed += 1;
      } else {
        failures.push({ label, detail });
      }
    }

    // 1. Schema & DAG check
    const factorIds = FACTORS.map((f) => f.id);
    const factorSet = new Set(factorIds);
    check('17 CAUSAL_RULES present', CAUSAL_RULES.length === 17, `Got ${CAUSAL_RULES.length}`);

    let dagOk = true;
    try {
      topologicalSort(factorIds, CAUSAL_RULES);
    } catch (err) {
      dagOk = false;
    }
    check('CAUSAL_RULES forms a valid DAG', dagOk, 'Cycle detected');

    for (const r of CAUSAL_RULES) {
      const validMeta =
        factorSet.has(r.from) &&
        factorSet.has(r.to) &&
        (r.sign === 1 || r.sign === -1) &&
        r.weight >= 0.3 &&
        r.weight <= 0.6;
      check(`Rule ${r.id} schema valid`, validMeta, JSON.stringify(r));

      // Test A: Source Up (80)
      const edge = [{ from: r.from, to: r.to, sign: r.sign }];
      const upState = runSteps(
        {
          [r.from]: { id: r.from, initial: 80, value: 80 },
          [r.to]: { id: r.to, initial: 50, value: 50 }
        },
        edge,
        30
      );
      const upOk = r.sign === 1 ? upState[r.to].value > 50 : upState[r.to].value < 50;
      check(
        `Rule ${r.id} (${r.from}->${r.to}, sign=${r.sign}) Source Up`,
        upOk,
        `to.value=${upState[r.to].value.toFixed(2)}`
      );

      // Test B: Source Down (20)
      const downState = runSteps(
        {
          [r.from]: { id: r.from, initial: 20, value: 20 },
          [r.to]: { id: r.to, initial: 50, value: 50 }
        },
        edge,
        30
      );
      const downOk = r.sign === 1 ? downState[r.to].value < 50 : downState[r.to].value > 50;
      check(
        `Rule ${r.id} (${r.from}->${r.to}, sign=${r.sign}) Source Down`,
        downOk,
        `to.value=${downState[r.to].value.toFixed(2)}`
      );

      // Test C: Equilibrium (50)
      const eqState = runSteps(
        {
          [r.from]: { id: r.from, initial: 50, value: 50 },
          [r.to]: { id: r.to, initial: 50, value: 50 }
        },
        edge,
        10
      );
      check(
        `Rule ${r.id} (${r.from}->${r.to}) Equilibrium`,
        eqState[r.to].value === 50,
        `to.value=${eqState[r.to].value}`
      );
    }

    // 2. End-to-end 12-core chain tests
    const coreFactors = FACTORS.filter((f) => f.scope === 'core');
    const coreRules = CAUSAL_RULES.filter((r) => r.scope === 'core');

    const makeCoreNodes = (overrides = {}) => {
      const map = {};
      for (const f of coreFactors) {
        const val = typeof overrides[f.id] === 'number' ? overrides[f.id] : 50;
        map[f.id] = { id: f.id, initial: val, value: val };
      }
      return map;
    };

    const q4State = runSteps(makeCoreNodes({ fossil_fuel: 85 }), coreRules, 40);
    check(
      'Chain Q4 (fossil_fuel=85) increases co2, ghg, temp, weather, floods and shrinks glaciers',
      q4State.co2.value > 50 &&
        q4State.ghg.value > 50 &&
        q4State.global_temp.value > 50 &&
        q4State.extreme_weather.value > 50 &&
        q4State.glacier_area.value < 50 &&
        q4State.flood_frequency.value > 50,
      `temp=${q4State.global_temp.value.toFixed(2)}, glacier=${q4State.glacier_area.value.toFixed(2)}, flood=${q4State.flood_frequency.value.toFixed(2)}`
    );

    const mitState = runSteps(makeCoreNodes({ forest_area: 85 }), coreRules, 40);
    check(
      'Chain Mitigation (forest_area=85) decreases co2, ghg, global_temp',
      mitState.co2.value < 50 && mitState.ghg.value < 50 && mitState.global_temp.value < 50,
      `co2=${mitState.co2.value.toFixed(2)}, ghg=${mitState.ghg.value.toFixed(2)}, temp=${mitState.global_temp.value.toFixed(2)}`
    );

    if (typeof console !== 'undefined') {
      console.log(`runSelfTest(): ${passed}/${total} checks passed (${failures.length} failures).`);
      if (failures.length > 0 && typeof console.table === 'function') {
        console.table(failures);
      }
    }

    return { passed, total, failures };
  }

  const Engine = {
    validateLink,
    getProgressiveHint,
    topologicalSort,
    stepSimulation,
    runSelfTest
  };

  global.ClimateSim = global.ClimateSim || {};
  global.ClimateSim.Engine = Engine;
  global.runSelfTest = runSelfTest;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Engine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
