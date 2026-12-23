(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});

  const SPEED_MS = {
    0.5: 600,
    1: 300,
    2: 150
  };

  const MAX_HISTORY = 40;

  const SERIES_COLORS = [
    '#2563EB',
    '#DC2626',
    '#059669',
    '#EA580C',
    '#7C3AED',
    '#0891B2',
    '#D97706',
    '#BE185D',
    '#15803D',
    '#4F46E5',
    '#B91C1C',
    '#0F766E'
  ];

  let callbacks = {
    getState: () => ({
      lang: 'en',
      nodes: {},
      edges: []
    }),
    onTick: () => {}
  };

  let isRunning = false;
  let speed = 1;
  let tickCount = 0;
  let history = [];
  let hiddenSeries = new Set();
  let focusMode = true;
  let lastChangedNodeId = null;
  let timerId = null;

  function getText(key) {
    const lang = callbacks.getState().lang || 'en';
    const dict = (CS.I18N && CS.I18N[lang]) || (CS.I18N && CS.I18N.en) || {};
    return dict[key] || key;
  }

  function getFactor(id) {
    return CS.FACTORS ? CS.FACTORS.find((f) => f.id === id) : null;
  }

  function getFactorName(factor, lang) {
    if (!factor) return '';
    return (factor.name && (factor.name[lang] || factor.name.en)) || factor.id;
  }

  function levelLabel(val, lang) {
    if (typeof CS.formatLevel === 'function') return CS.formatLevel(val, lang);
    return val >= 60 ? 'High' : val < 40 ? 'Low' : 'Normal';
  }

  function deltaInfo(val, lang) {
    if (typeof CS.formatDelta === 'function') return CS.formatDelta(val, lang);
    return { symbol: '—', cls: 'is-flat', label: 'Steady' };
  }

  function propagateLive(changedNodeId) {
    const state = callbacks.getState();
    if (!state || !state.nodes || Object.keys(state.nodes).length === 0) return;

    if (changedNodeId) lastChangedNodeId = changedNodeId;
    ensureInitialHistory();

    const pinnedVal =
      changedNodeId && state.nodes[changedNodeId] ? state.nodes[changedNodeId].initial : null;

    const validEdges = (state.edges || []).filter((e) => !e.invalid);
    // Fast reactive settle so downstream nodes adjust smoothly right as the student drags
    for (let i = 0; i < 18; i += 1) {
      const nextMap = CS.Engine.stepSimulation(state.nodes, validEdges, 50, 0.25);
      for (const id of Object.keys(nextMap)) {
        if (id === changedNodeId && pinnedVal !== null) {
          state.nodes[id].value = pinnedVal;
        } else {
          state.nodes[id].value = nextMap[id].value;
        }
      }
    }

    tickCount += 1;
    history.push({ tick: tickCount, values: snapshotValues(state.nodes) });
    if (history.length > MAX_HISTORY) {
      history.shift();
    }

    if (CS.Canvas && typeof CS.Canvas.updateNodeLiveBars === 'function') {
      CS.Canvas.updateNodeLiveBars(state.nodes);
    }
    if (CS.Canvas && typeof CS.Canvas.triggerFlowPulse === 'function') {
      CS.Canvas.triggerFlowPulse(950);
    }
    renderControls();
    renderSimBars();
    renderTrendChart();
  }

  function snapshotValues(nodesMap) {
    const values = {};
    for (const [id, node] of Object.entries(nodesMap)) {
      values[id] = Number(node.value);
    }
    return values;
  }

  function ensureInitialHistory() {
    const state = callbacks.getState();
    const ids = Object.keys(state.nodes);
    if (ids.length > 0 && history.length === 0) {
      history.push({ tick: 0, values: snapshotValues(state.nodes) });
    }
  }

  function step(ticks = 1) {
    const state = callbacks.getState();
    if (!state || !state.nodes || Object.keys(state.nodes).length === 0) return;

    ensureInitialHistory();

    const validEdges = (state.edges || []).filter((e) => !e.invalid);
    for (let i = 0; i < ticks; i += 1) {
      const nextMap = CS.Engine.stepSimulation(state.nodes, validEdges, 50, 0.25);
      for (const id of Object.keys(nextMap)) {
        state.nodes[id].value = nextMap[id].value;
      }
      tickCount += 1;
      history.push({ tick: tickCount, values: snapshotValues(state.nodes) });
      if (history.length > MAX_HISTORY) {
        history.shift();
      }
    }

    if (CS.Canvas && typeof CS.Canvas.updateNodeLiveBars === 'function') {
      CS.Canvas.updateNodeLiveBars(state.nodes);
    }
    renderSimBars();
    renderTrendChart();
    callbacks.onTick(tickCount, state.nodes);
  }

  function scheduleNextTick() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (!isRunning) return;
    const delay = SPEED_MS[speed] || 300;
    timerId = setTimeout(() => {
      if (!isRunning) return;
      step(1);
      scheduleNextTick();
    }, delay);
  }

  function start() {
    if (isRunning) return;
    const state = callbacks.getState();
    if (!state.nodes || Object.keys(state.nodes).length === 0) return;

    // Sandbox free-play check: flag any scientifically invalid links clearly when running!
    if (state.mode === 'sandbox' && Array.isArray(state.edges)) {
      state.sandboxRan = true;
      state.edges.forEach((e) => {
        if (e.invalid && e.checkState == null) {
          e.checkState = 'wrong';
        }
      });
      if (CS.Canvas && typeof CS.Canvas.renderArrows === 'function') {
        CS.Canvas.renderArrows();
      }
      const bad = state.edges.filter((e) => e.invalid);
      if (bad.length > 0 && CS.Coach) {
        const lang = state.lang || 'en';
        CS.Coach.setMessage(
          lang === 'zh'
            ? `偵測到 ${bad.length} 條不符合科學模型的連線（已用 ! 標示）。點擊該箭頭查看提示或修改！`
            : `Heads up! ${bad.length} link(s) marked with ! don't match the climate model. Tap them for clues!`,
          'oops'
        );
      }
    }

    const hasSandboxErrors =
      state.mode === 'sandbox' &&
      Array.isArray(state.edges) &&
      state.edges.some((e) => e.invalid);
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      CS.Sound.play(hasSandboxErrors ? 'error' : 'simStart');
    }

    isRunning = true;
    ensureInitialHistory();
    const drawer = document.getElementById('trend-drawer');
    const trendBtn = document.getElementById('btn-hud-trend');
    if (drawer) drawer.classList.remove('hidden');
    if (trendBtn) trendBtn.classList.add('is-active');
    renderTrendChart();
    if (drawer) {
      // Position AFTER renderTrendChart() so actual rendered SVG + legend height is measured
      positionTrendDrawerSmart(drawer);
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(() => positionTrendDrawerSmart(drawer));
      }
    }
    if (CS.Canvas && typeof CS.Canvas.setFlowActive === 'function') {
      CS.Canvas.setFlowActive(true);
    }
    renderControls();
    scheduleNextTick();
  }

  function positionTrendDrawerSmart(drawer) {
    if (!drawer || typeof document === 'undefined') return;
    const stage = drawer.offsetParent || document.getElementById('canvas-stage');
    if (!stage) return;
    const sRect = stage.getBoundingClientRect();
    if (!sRect.width || !sRect.height) return;

    const dRect = drawer.getBoundingClientRect();
    const dw = Math.max(240, dRect.width || drawer.offsetWidth || Math.min(312, sRect.width - 24));
    const dh = Math.max(180, dRect.height || drawer.offsetHeight || 250);
    const marginX = 14;
    const safeTop = 106;   // below Pip, floating top-right HUD & gradient zone pills
    const safeBottom = 108; // above enlarged bottom-left Pip medallion & bottom-right zoom pill

    const maxLeft = Math.max(marginX, sRect.width - dw - marginX);
    const maxTop = Math.max(safeTop, sRect.height - dh - safeBottom);
    const midLeft = Math.round((sRect.width - dw) / 2);
    const midTop = Math.round(Math.max(safeTop, Math.min(maxTop, (sRect.height - dh) / 2)));

    // Prefer vertically centered left/right slots first so Trend never sits on top of the bottom zoom pill
    const candidates = [
      { left: marginX, top: midTop },   // center-left (ideal when left zone is empty)
      { left: maxLeft, top: midTop },   // center-right (ideal when right zone is empty)
      { left: marginX, top: safeTop },  // top-left
      { left: maxLeft, top: safeTop },  // top-right
      { left: marginX, top: maxTop },   // bottom-left
      { left: maxLeft, top: maxTop },   // bottom-right
      { left: midLeft, top: safeTop },  // top-center
      { left: midLeft, top: maxTop }    // bottom-center
    ];

    const cards = Array.from(document.querySelectorAll('#canvas-world .node-card'))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left - sRect.left - 14,
          top: r.top - sRect.top - 14,
          right: r.right - sRect.left + 14,
          bottom: r.bottom - sRect.top + 14
        };
      });

    let best = candidates[0];
    let bestOverlap = Infinity;
    for (const c of candidates) {
      const cRect = { left: c.left, top: c.top, right: c.left + dw, bottom: c.top + dh };
      let overlap = 0;
      for (const card of cards) {
        const ox = Math.max(0, Math.min(cRect.right, card.right) - Math.max(cRect.left, card.left));
        const oy = Math.max(0, Math.min(cRect.bottom, card.bottom) - Math.max(cRect.top, card.top));
        overlap += ox * oy;
      }
      if (overlap < bestOverlap) {
        bestOverlap = overlap;
        best = c;
      }
    }

    drawer.style.left = `${Math.round(Math.max(marginX, Math.min(best.left, maxLeft)))}px`;
    drawer.style.top = `${Math.round(Math.max(safeTop, Math.min(best.top, maxTop)))}px`;
    drawer.style.right = 'auto';
    drawer.style.bottom = 'auto';
  }

  function pause() {
    isRunning = false;
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
    if (CS.Canvas && typeof CS.Canvas.setFlowActive === 'function') {
      CS.Canvas.setFlowActive(false);
    }
    renderControls();
  }

  function toggle() {
    if (isRunning) pause();
    else start();
  }

  function setSpeed(nextSpeed) {
    if (!SPEED_MS[nextSpeed]) return;
    speed = nextSpeed;
    renderControls();
    if (isRunning) {
      scheduleNextTick();
    }
  }

  function resetSim() {
    pause();
    const state = callbacks.getState();
    if (state && state.nodes) {
      for (const node of Object.values(state.nodes)) {
        node.value = node.initial;
      }
    }
    tickCount = 0;
    history = [];
    ensureInitialHistory();
    if (CS.Canvas && typeof CS.Canvas.updateNodeLiveBars === 'function') {
      CS.Canvas.updateNodeLiveBars(state.nodes);
    }
    renderAll();
  }

  function updatePlanetMeter() {
    // Planet Meter removed from workspace HUD to avoid misleading standalone factor readings.
  }

  function renderControls() {
    const controlsWrap = document.getElementById('sim-controls');
    if (!controlsWrap) return;
    const row = controlsWrap.querySelector('.eco-sim-btns') || controlsWrap;
    const state = callbacks.getState();
    const lang = state.lang || 'en';

    row.innerHTML = '';

    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'btn-sim-toggle';
    toggleBtn.type = 'button';
    toggleBtn.className = `btn eco-3d-btn eco-btn-blue${isRunning ? ' is-running' : ''}`;
    toggleBtn.setAttribute('aria-pressed', isRunning ? 'true' : 'false');
    toggleBtn.innerHTML = isRunning
      ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg><span>${getText('pauseBtn')}</span>`
      : `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg><span>${getText('runBtn')}</span>`;
    toggleBtn.addEventListener('click', toggle);

    const resetBtn = document.createElement('button');
    resetBtn.id = 'btn-sim-reset';
    resetBtn.type = 'button';
    resetBtn.className = 'btn eco-3d-btn eco-btn-slate eco-icon-only-btn';
    resetBtn.setAttribute('aria-label', lang === 'zh' ? '重設模擬' : 'Reset Simulation');
    resetBtn.setAttribute('title', lang === 'zh' ? '重設模擬' : 'Reset Sim');
    resetBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;
    resetBtn.addEventListener('click', resetSim);

    // Single cycling speed pill: 1x -> 2x -> 0.5x -> 1x
    const speedCycleOrder = [1, 2, 0.5];
    const speedBtn = document.createElement('button');
    speedBtn.id = 'btn-sim-speed';
    speedBtn.type = 'button';
    speedBtn.className = 'btn eco-3d-btn eco-speed-cycle-btn';
    speedBtn.setAttribute('aria-label', `${lang === 'zh' ? '速度' : 'Speed'} ${speed}x (${lang === 'zh' ? '點擊切換' : 'tap to cycle'})`);
    speedBtn.setAttribute('title', lang === 'zh' ? '點擊切換速度 (1x → 2x → 0.5x)' : 'Cycle Speed (1x → 2x → 0.5x)');
    speedBtn.textContent = `${speed}x`;
    speedBtn.addEventListener('click', () => {
      const idx = speedCycleOrder.indexOf(speed);
      const next = speedCycleOrder[(idx + 1) % speedCycleOrder.length];
      setSpeed(next);
    });

    row.appendChild(toggleBtn);
    row.appendChild(resetBtn);
    row.appendChild(speedBtn);
    updatePlanetMeter();
  }

  function renderSimBars() {
    updatePlanetMeter();
    const container = document.getElementById('sim-bars');
    if (!container) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const nodes = Object.values(state.nodes || {});

    const heading = document.getElementById('sim-bars-heading');
    if (heading) heading.textContent = getText('liveBarsHeading');

    container.innerHTML = '';
    if (nodes.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'sim-empty-note';
      empty.textContent =
        lang === 'zh' ? '請先在畫布加入因素卡片。' : 'Add factor cards to the canvas to monitor values.';
      container.appendChild(empty);
      return;
    }

    for (const node of nodes) {
      const factor = getFactor(node.id);
      if (!factor) continue;
      const meta = (CS.CATEGORY_META && CS.CATEGORY_META[factor.category]) || { color: '#2563EB' };
      const val = Math.round(node.value);
      const dInfo = deltaInfo(node.value, lang);
      const lvlText = levelLabel(node.value, lang);

      const row = document.createElement('div');
      row.className = 'sim-bar-row';

      const top = document.createElement('div');
      top.className = 'sim-bar-top';

      const labelWrap = document.createElement('span');
      labelWrap.className = 'sim-bar-label';
      labelWrap.innerHTML = `<span class="sim-bar-icon">${(CS.FACTOR_ICONS && CS.FACTOR_ICONS[factor.icon]) || ''}</span><span>${getFactorName(factor, lang)}</span>`;

      const nums = document.createElement('span');
      nums.className = 'sim-bar-nums';
      nums.innerHTML = `<span class="sim-delta ${dInfo.cls}">${dInfo.symbol}</span> <strong class="sim-level-tag">${lvlText}</strong>`;

      top.appendChild(labelWrap);
      top.appendChild(nums);

      const track = document.createElement('div');
      track.className = 'sim-bar-track';
      const fill = document.createElement('div');
      fill.className = 'sim-bar-fill';
      fill.style.width = `${Math.max(0, Math.min(100, val))}%`;
      fill.style.backgroundColor = meta.color;
      track.appendChild(fill);

      row.appendChild(top);
      row.appendChild(track);
      container.appendChild(row);
    }
  }

  function renderTrendChart() {
    const svg = document.getElementById('trend-chart');
    const legendEl = document.getElementById('trend-legend');
    const tooltipEl = document.getElementById('trend-tooltip');
    if (!svg) return;

    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const heading = document.getElementById('trend-chart-heading');
    if (heading) heading.textContent = getText('trendChartHeading');

    if (tooltipEl) tooltipEl.classList.add('hidden');

    const ns = 'http://www.w3.org/2000/svg';
    svg.setAttribute('viewBox', '0 0 320 200');
    svg.innerHTML = '';

    const padL = 48;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const plotW = 320 - padL - padR;
    const plotH = 200 - padT - padB;

    const xToPx = (idx, totalTicks) => padL + (idx / Math.max(1, totalTicks)) * plotW;
    const yToPx = (val) => padT + ((100 - Math.max(0, Math.min(100, val))) / 100) * plotH;

    // Gridlines & unit-free qualitative Y-axis labels (Lower / Baseline / Higher)
    const yTicks = [
      { v: 10, label: lang === 'zh' ? '較低' : 'Lower' },
      { v: 50, label: lang === 'zh' ? '基準' : 'Baseline' },
      { v: 90, label: lang === 'zh' ? '較高' : 'Higher' }
    ];
    for (const yt of yTicks) {
      const py = yToPx(yt.v);
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', String(padL));
      line.setAttribute('x2', String(320 - padR));
      line.setAttribute('y1', py.toFixed(1));
      line.setAttribute('y2', py.toFixed(1));
      line.setAttribute('stroke', yt.v === 50 ? '#94A3B8' : '#E2E8F0');
      line.setAttribute('stroke-width', yt.v === 50 ? '1.5' : '1');
      if (yt.v === 50) line.setAttribute('stroke-dasharray', '4 4');
      svg.appendChild(line);

      const lbl = document.createElementNS(ns, 'text');
      lbl.setAttribute('x', String(padL - 6));
      lbl.setAttribute('y', (py + 4).toFixed(1));
      lbl.setAttribute('text-anchor', 'end');
      lbl.setAttribute('font-size', '11');
      lbl.setAttribute('fill', '#475569');
      lbl.textContent = yt.label;
      svg.appendChild(lbl);
    }

    const allIds = Object.keys(state.nodes || {});
    let activeIds = allIds;
    if (focusMode && allIds.length > 4) {
      const keySet = new Set(['global_temp', 'co2', 'ghg', 'flood_frequency']);
      if (lastChangedNodeId) keySet.add(lastChangedNodeId);
      const filtered = allIds.filter((id) => keySet.has(id));
      if (filtered.length > 0) activeIds = filtered;
    }
    if (history.length < 2 || allIds.length === 0) {
      const msg = document.createElementNS(ns, 'text');
      msg.setAttribute('x', '175');
      msg.setAttribute('y', '48');
      msg.setAttribute('text-anchor', 'middle');
      msg.setAttribute('font-size', '11.5');
      msg.setAttribute('font-weight', '600');
      msg.setAttribute('fill', '#64748B');
      msg.textContent =
        lang === 'zh'
          ? '拉動滑桿或按「運行」查看趨勢'
          : 'Tap a tile or press Run to see trends';
      svg.appendChild(msg);
      if (legendEl) legendEl.innerHTML = '';
      return;
    }

    const maxXSpan = Math.max(1, history.length - 1);
    const minTick = history[0].tick;
    const maxTick = history[history.length - 1].tick;

    // X-axis labels
    const xStart = document.createElementNS(ns, 'text');
    xStart.setAttribute('x', String(padL));
    xStart.setAttribute('y', '192');
    xStart.setAttribute('font-size', '11');
    xStart.setAttribute('fill', '#475569');
    xStart.textContent = lang === 'zh' ? '開始' : 'Start';
    svg.appendChild(xStart);

    const xEnd = document.createElementNS(ns, 'text');
    xEnd.setAttribute('x', String(320 - padR));
    xEnd.setAttribute('y', '192');
    xEnd.setAttribute('text-anchor', 'end');
    xEnd.setAttribute('font-size', '11');
    xEnd.setAttribute('fill', '#475569');
    xEnd.textContent = lang === 'zh' ? `步驟 ${maxTick}` : `Step ${maxTick}`;
    svg.appendChild(xEnd);

    const crosshair = document.createElementNS(ns, 'line');
    crosshair.setAttribute('y1', String(padT));
    crosshair.setAttribute('y2', String(200 - padB));
    crosshair.setAttribute('stroke', '#334155');
    crosshair.setAttribute('stroke-width', '1.5');
    crosshair.setAttribute('stroke-dasharray', '3 3');
    crosshair.style.display = 'none';
    svg.appendChild(crosshair);

    if (legendEl) legendEl.innerHTML = '';

    const seriesMeta = [];

    function highlightSeries(focusId) {
      svg.querySelectorAll('polyline[data-series-id]').forEach((pl) => {
        if (!focusId) {
          pl.setAttribute('stroke-width', '2.5');
          pl.setAttribute('opacity', '1');
        } else if (pl.dataset.seriesId === focusId) {
          pl.setAttribute('stroke-width', '4.5');
          pl.setAttribute('opacity', '1');
        } else {
          pl.setAttribute('stroke-width', '2');
          pl.setAttribute('opacity', '0.25');
        }
      });
    }

    activeIds.forEach((id, idx) => {
      const factor = getFactor(id);
      const color = SERIES_COLORS[idx % SERIES_COLORS.length];
      const isHidden = hiddenSeries.has(id);

      if (legendEl && factor) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `legend-pill${isHidden ? ' is-muted' : ''}`;
        pill.setAttribute('aria-pressed', isHidden ? 'false' : 'true');
        pill.innerHTML = `<span class="legend-dot" style="background:${color}"></span><span>${getFactorName(factor, lang)}</span>`;
        pill.addEventListener('click', () => {
          if (hiddenSeries.has(id)) hiddenSeries.delete(id);
          else hiddenSeries.add(id);
          renderTrendChart();
        });
        pill.addEventListener('pointerenter', () => {
          if (!hiddenSeries.has(id)) highlightSeries(id);
        });
        pill.addEventListener('pointerleave', () => highlightSeries(null));
        legendEl.appendChild(pill);
      }

      if (isHidden) return;

      const pts = [];
      let lastPx = null;
      let lastPy = null;
      history.forEach((snap, hIdx) => {
        if (typeof snap.values[id] !== 'number') return;
        const px = xToPx(hIdx, maxXSpan);
        const py = yToPx(snap.values[id]);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        lastPx = px;
        lastPy = py;
      });

      if (pts.length >= 2) {
        const poly = document.createElementNS(ns, 'polyline');
        poly.dataset.seriesId = id;
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', color);
        poly.setAttribute('stroke-width', '2.5');
        poly.setAttribute('stroke-linejoin', 'round');
        poly.setAttribute('stroke-linecap', 'round');
        poly.setAttribute('points', pts.join(' '));
        svg.appendChild(poly);

        const dot = document.createElementNS(ns, 'circle');
        dot.setAttribute('cx', lastPx.toFixed(1));
        dot.setAttribute('cy', lastPy.toFixed(1));
        dot.setAttribute('r', '3.5');
        dot.setAttribute('fill', color);
        svg.appendChild(dot);

        seriesMeta.push({ id, factor, color });
      }
    });

    svg.onpointermove = (ev) => {
      if (!tooltipEl || seriesMeta.length === 0) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0) return;
      const svgX = ((ev.clientX - rect.left) / rect.width) * 320;
      const svgY = ((ev.clientY - rect.top) / rect.height) * 200;

      const ratio = Math.max(0, Math.min(1, (svgX - padL) / plotW));
      const hIdx = Math.round(ratio * maxXSpan);
      const snap = history[hIdx] || history[history.length - 1];
      if (!snap) return;

      const cx = xToPx(hIdx, maxXSpan);
      crosshair.setAttribute('x1', cx.toFixed(1));
      crosshair.setAttribute('x2', cx.toFixed(1));
      crosshair.style.display = 'block';

      let closestId = null;
      let bestDist = Infinity;
      const rows = [];
      for (const s of seriesMeta) {
        const val = snap.values[s.id];
        if (typeof val !== 'number') continue;
        const py = yToPx(val);
        const dist = Math.abs(py - svgY);
        if (dist < bestDist) {
          bestDist = dist;
          closestId = s.id;
        }
        rows.push({ ...s, val, dist });
      }

      highlightSeries(closestId);
      rows.sort((a, b) => a.dist - b.dist);

      const linesHtml = rows
        .slice(0, 5)
        .map((r) => {
          const isFocus = r.id === closestId;
          const d = deltaInfo(r.val, lang);
          return `<div class="tt-row${isFocus ? ' is-focus' : ''}">
            <span class="legend-dot" style="background:${r.color}"></span>
            <span class="tt-name">${getFactorName(r.factor, lang)}</span>
            <span class="tt-val ${d.cls}">${levelLabel(r.val, lang)} ${d.symbol}</span>
          </div>`;
        })
        .join('');

      tooltipEl.innerHTML = `<div class="tt-head">${
        lang === 'zh' ? `步驟 ${snap.tick}` : `Step ${snap.tick}`
      }</div>${linesHtml}`;
      tooltipEl.classList.remove('hidden');
    };

    svg.onpointerleave = () => {
      crosshair.style.display = 'none';
      highlightSeries(null);
      if (tooltipEl) tooltipEl.classList.add('hidden');
    };

    if (CS.App && typeof CS.App.syncTrendModal === 'function') {
      CS.App.syncTrendModal();
    }
  }

  function renderAll() {
    ensureInitialHistory();
    renderControls();
    renderSimBars();
    renderTrendChart();
  }

  function init(cbs) {
    callbacks = Object.assign({}, callbacks, cbs || {});
    renderAll();
  }

  CS.Charts = {
    init,
    renderAll,
    renderControls,
    renderSimBars,
    renderTrendChart,
    propagateLive,
    start,
    pause,
    toggle,
    step,
    resetSim,
    setSpeed,
    toggleFocusMode: () => {
      focusMode = !focusMode;
      renderTrendChart();
      return focusMode;
    },
    isFocusMode: () => focusMode,
    toggleSeries: (id) => {
      if (hiddenSeries.has(id)) hiddenSeries.delete(id);
      else hiddenSeries.add(id);
      renderTrendChart();
    },
    getTickCount: () => tickCount
  };
})(typeof window !== 'undefined' ? window : globalThis);
