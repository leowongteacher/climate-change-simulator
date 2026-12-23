(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TILE_WIDTH = 176;
  const TILE_HEIGHT = 58;

  let callbacks = {
    getState: () => ({}),
    onNodesChange: () => {},
    onEdgesChange: () => {},
    onSliderChange: () => {},
    onValidationFeedback: () => {}
  };

  let activeDeckTab = 'All';
  let linkMode = false;
  let zoomLevel = 1;
  let openSliderNodeId = null;
  let resizeObserver = null;
  let pinchStartDist = null;
  let pinchStartZoom = 1;
  let rubberBandLine = null;
  let lastGridW = 0;
  let lastGridH = 0;

  function getTileSize() {
    const sample = typeof document !== 'undefined' ? document.querySelector('.node-card.eco-tile') : null;
    if (sample && sample.offsetWidth > 0 && sample.offsetHeight > 0) {
      return { w: sample.offsetWidth, h: sample.offsetHeight };
    }
    const vw = typeof window !== 'undefined' && window.innerWidth ? window.innerWidth : 1280;
    if (vw <= 860) return { w: 148, h: 54 };
    if (vw <= 1120) return { w: 160, h: 56 };
    return { w: TILE_WIDTH, h: TILE_HEIGHT };
  }

  function getData() {
    return {
      CATEGORY_META: CS.CATEGORY_META || {},
      FACTORS: CS.FACTORS || [],
      FACTOR_ICONS: CS.FACTOR_ICONS || {},
      ZONES: CS.ZONES || [],
      DECK_TABS: CS.DECK_TABS || [],
      ARROW_STYLES: CS.ARROW_STYLES || {},
      ASSET_META: CS.FACTOR_ASSET_META || {},
      I18N: CS.I18N || { en: {}, zh: {} }
    };
  }

  function playSfx(name) {
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      CS.Sound.play(name);
    }
  }

  function getFactor(id) {
    return getData().FACTORS.find((f) => f.id === id) || null;
  }

  function getAssetMeta(id) {
    return getData().ASSET_META[id] || {};
  }

  function getFactorName(factor, lang) {
    if (!factor) return '';
    return (factor.name && (factor.name[lang] || factor.name.en)) || factor.id;
  }

  function getFactorShortName(factor, lang) {
    if (!factor) return '';
    const meta = getAssetMeta(factor.id);
    if (meta.shortName) return meta.shortName[lang] || meta.shortName.en;
    return getFactorName(factor, lang);
  }

  function getFactorDeckLabel(factor, lang) {
    if (!factor) return '';
    const meta = getAssetMeta(factor.id);
    if (meta.deckLabel) return meta.deckLabel[lang] || meta.deckLabel.en;
    return getFactorShortName(factor, lang);
  }

  function getText(key) {
    const lang = (callbacks.getState().lang) || 'en';
    const dict = getData().I18N[lang] || getData().I18N.en || {};
    return dict[key] || key;
  }

  function levelBucket(val) {
    const v = Number(val);
    if (v < 45) return 0; // Low
    if (v > 55) return 2; // High
    return 1; // Normal
  }

  function levelTagClass(bucket) {
    return bucket === 0 ? 'is-low' : bucket === 2 ? 'is-high' : 'is-norm';
  }

  function formatLevelBadgeText(val, lang) {
    const v = Number(val);
    const base = formatLevel(v, lang);
    const arrow = v >= 52.5 ? ' ▲' : v <= 47.5 ? ' ▼' : '';
    return `${base}${arrow}`;
  }

  function formatLevel(val, lang) {
    const b = levelBucket(val);
    if (lang === 'zh') {
      return b === 0 ? '偏低' : b === 2 ? '偏高' : '正常';
    }
    return b === 0 ? 'Low' : b === 2 ? 'High' : 'Normal';
  }

  function formatDelta(val, lang) {
    const diff = Number(val) - 50;
    if (diff >= 12) return { symbol: '▲▲', label: lang === 'zh' ? '顯著上升' : 'Rising Fast', cls: 'is-up' };
    if (diff >= 4) return { symbol: '▲', label: lang === 'zh' ? '上升' : 'Rising', cls: 'is-up' };
    if (diff <= -12) return { symbol: '▼▼', label: lang === 'zh' ? '顯著下降' : 'Falling Fast', cls: 'is-down' };
    if (diff <= -4) return { symbol: '▼', label: lang === 'zh' ? '下降' : 'Falling', cls: 'is-down' };
    return { symbol: '—', label: lang === 'zh' ? '穩定' : 'Steady', cls: 'is-flat' };
  }

  function formatSignedDelta(val) {
    const v = Number(val);
    if (v >= 66) return '▲▲';
    if (v >= 52.5) return '▲';
    if (v <= 34) return '▼▼';
    if (v <= 47.5) return '▼';
    return '•';
  }

  function scaleDirClass(val) {
    const v = Number(val);
    if (v >= 52.5) return 'is-pos';
    if (v <= 47.5) return 'is-neg';
    return 'is-zero';
  }

  function scaleFillStyle(val) {
    const clamped = Math.max(0, Math.min(100, Number(val)));
    if (clamped >= 50) {
      return `left:50%;width:${(clamped - 50).toFixed(1)}%;`;
    }
    return `left:${clamped.toFixed(1)}%;width:${(50 - clamped).toFixed(1)}%;`;
  }

  function energyBarHtml(val) {
    const clamped = Math.max(0, Math.min(100, Number(val)));
    const cls = scaleDirClass(clamped);
    return `
      <div class="eco-scale-row" aria-label="Scale delta: ${formatSignedDelta(clamped)}">
        <div class="eco-scale-track">
          <span class="eco-scale-zero" aria-hidden="true"></span>
          <span class="eco-scale-fill ${cls}" style="${scaleFillStyle(clamped)}"></span>
          <span class="eco-scale-thumb ${cls}" style="left:${clamped.toFixed(1)}%;"></span>
        </div>
        <span class="eco-scale-delta ${cls}">${formatSignedDelta(clamped)}</span>
      </div>
    `;
  }

  function getZoneIndex(zoneId) {
    const zones = getData().ZONES;
    const idx = zones.findIndex((z) => z.id === zoneId);
    return idx >= 0 ? idx : 1;
  }

  const ZONE_X_OFFSET = {
    energy_demand: -16,
    renewable_capacity: -16,
    fossil_fuel: 18,
    forest_area: 18,
    cattle_population: -10,
    co2: -16,
    methane: -16,
    ghg: 18,
    global_temp: -18,
    extreme_weather: 0,
    glacier_area: 0,
    flood_frequency: 18
  };

  function singleColSlotPos(colIdx, colW, gridH, orderIdx, count, factorId) {
    const { w: tileW, h: tileH } = getTileSize();
    const baseCenter = colIdx * colW + (colW - tileW) / 2;
    const microShift = count >= 2 && factorId && ZONE_X_OFFSET[factorId] ? ZONE_X_OFFSET[factorId] : 0;
    const minX = colIdx * colW + 10;
    const maxX = Math.max(minX, (colIdx + 1) * colW - tileW - 10);
    const x = Math.round(Math.max(minX, Math.min(maxX, baseCenter + microShift)));
    const topPad = 104;
    const bottomPad = 56;
    const usableH = Math.max(260, gridH - topPad - bottomPad);

    if (count <= 1) {
      return { x: Math.round(baseCenter), y: Math.round(topPad + (usableH - tileH) / 2) };
    }

    const gapY = Math.max(10, Math.min(24, Math.floor((usableH - count * tileH) / Math.max(1, count + 1))));
    const totalH = count * tileH + (count - 1) * gapY;
    const baseY = Math.round(topPad + Math.max(0, (usableH - totalH) / 2));
    const y = Math.round(baseY + orderIdx * (tileH + gapY));
    return { x, y };
  }

  function stage1SlotPos(stepNum, colW, gridH) {
    const { w: tileW, h: tileH } = getTileSize();
    const topPad = 104;
    const bottomPad = 56;
    const usableH = Math.max(260, gridH - topPad - bottomPad);
    const x = Math.round((stepNum - 1) * colW + (colW - tileW) / 2);
    const y = Math.round(topPad + (usableH - tileH) * 0.44);
    return { x, y };
  }

  function snapToStage1Slot(factorId, pos, gridW, gridH) {
    const state = callbacks.getState();
    if (!(state.mode === 'mission' && state.activeMissionId === 'm1')) return pos;
    const meta = getAssetMeta(factorId);
    if (!meta.stage1Order) return pos;
    const { w: tileW, h: tileH } = getTileSize();
    const colW = gridW / 4;
    const colIdx = getZoneIndex(meta.zoneId);
    const slotPos = computeZonePosition(factorId, {}, gridW, gridH);
    const cx = pos.x + tileW / 2;
    const cy = pos.y + tileH / 2;
    const sx = slotPos.x + tileW / 2;
    const sy = slotPos.y + tileH / 2;
    const inMatchingCol = cx >= colIdx * colW && cx <= (colIdx + 1) * colW;
    if (inMatchingCol || Math.hypot(cx - sx, cy - sy) <= 110) {
      return slotPos;
    }
    return pos;
  }

  function computeZonePosition(factorId, existingNodes, gridWidth, gridHeight) {
    const meta = getAssetMeta(factorId);
    const state = callbacks.getState();
    const colIdx = getZoneIndex(meta.zoneId);
    const colW = gridWidth / 4;
    const zoneFactors = getData().FACTORS.filter((f) => {
      const m = getAssetMeta(f.id);
      return m.zoneId === meta.zoneId && (state.allowedFactorIds || []).includes(f.id);
    }).sort((a, b) => (getAssetMeta(a.id).orderInZone || 0) - (getAssetMeta(b.id).orderInZone || 0));

    const orderIdx = Math.max(0, zoneFactors.findIndex((f) => f.id === factorId));
    const count = Math.max(1, zoneFactors.length);
    return singleColSlotPos(colIdx, colW, gridHeight, orderIdx, count, factorId);
  }

  function renderZones() {
    const container = document.getElementById('zone-bg-grid');
    if (!container) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const zones = getData().ZONES;

    container.innerHTML = zones
      .map((z) => {
        const label = z.label[lang] || z.label.en;
        return `
          <div class="eco-zone-col" data-zone-id="${z.id}" style="background-color:${z.bgColor};background-image:url('${z.bgImage}');">
            <span class="eco-zone-pill" data-zone-id="${z.id}">${label}</span>
          </div>
        `;
      })
      .join('');

    // Bulky top banner removed in favor of the concise auto-popup Mission Goal modal
    const s1Banner = document.getElementById('stage1-banner');
    if (s1Banner) s1Banner.classList.add('hidden');
  }

  function renderGhostSlots() {
    const ghostLayer = document.getElementById('ghost-layer');
    if (!ghostLayer) return;
    ghostLayer.innerHTML = '';

    const state = callbacks.getState();
    if (!state.ghostSlots || !Array.isArray(state.ghostSlots)) return;
    const lang = state.lang || 'en';
    const grid = document.getElementById('canvas-grid');
    const gridW = (grid && grid.clientWidth) || 960;
    const gridH = (grid && grid.clientHeight) || 560;

    state.ghostSlots.forEach((slot, idx) => {
      const factor = getFactor(slot.factorId);
      if (!factor) return;
      const meta = getAssetMeta(slot.factorId);
      const isFilled = Boolean(state.nodes[slot.factorId]);
      const stepNum = meta.stage1Order || idx + 1;
      const { w: tileW, h: tileH } = getTileSize();
      const pos = computeZonePosition(slot.factorId, {}, gridW, gridH);
      const ghostW = tileW + 14;
      const ghostH = tileH + 14;
      const x = pos.x - 7;
      const y = pos.y - 7;

      const box = document.createElement('div');
      box.className = `eco-ghost-slot${isFilled ? ' is-filled' : ''}`;
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
      box.style.width = `${ghostW}px`;
      box.style.height = `${ghostH}px`;
      box.innerHTML = `<span class="eco-ghost-num">${stepNum}</span><span class="eco-ghost-label">${getFactorShortName(factor, lang)}</span>`;
      ghostLayer.appendChild(box);
    });
  }

  function addFactorToCanvas(factorId, x, y) {
    const state = callbacks.getState();
    if (state.nodes[factorId]) {
      // Focus / highlight existing tile
      const card = document.querySelector(`.node-card[data-node-id="${factorId}"]`);
      if (card) {
        card.classList.remove('hint-pulse');
        void card.offsetWidth;
        card.classList.add('hint-pulse');
        card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
      return state.nodes[factorId];
    }

    const factor = getFactor(factorId);
    if (!factor) return null;
    const grid = document.getElementById('canvas-grid');
    const gridW = (grid && grid.clientWidth) || 960;
    const gridH = (grid && grid.clientHeight) || 560;

    let pos = { x, y };
    let didSnap = false;
    if (typeof x !== 'number' || typeof y !== 'number') {
      pos = computeZonePosition(factorId, state.nodes, gridW, gridH);
    } else {
      const snapped = snapToStage1Slot(factorId, pos, gridW, gridH);
      didSnap = snapped.x !== pos.x || snapped.y !== pos.y;
      pos = snapped;
    }

    const { w: tileW, h: tileH } = getTileSize();
    state.nodes[factorId] = {
      id: factorId,
      x: Math.max(10, Math.min(Math.max(10, gridW - tileW - 14), pos.x)),
      y: Math.max(52, Math.min(Math.max(52, gridH - tileH - 54), pos.y)),
      initial: factor.baseline,
      value: factor.baseline
    };

    playSfx(didSnap ? 'snap' : 'place');
    renderAll();
    callbacks.onNodesChange(state.nodes);
    return state.nodes[factorId];
  }

  function removeFactorFromCanvas(factorId) {
    const state = callbacks.getState();
    if (!state.nodes[factorId]) return;
    delete state.nodes[factorId];
    state.edges = state.edges.filter((e) => e.from !== factorId && e.to !== factorId);
    if (state.pendingSourceId === factorId) state.pendingSourceId = null;
    if (openSliderNodeId === factorId) closeSliderPopover();
    closePopover();
    renderAll();
    callbacks.onNodesChange(state.nodes);
    callbacks.onEdgesChange(state.edges);
  }

  function autoArrangeNodes() {
    const state = callbacks.getState();
    const grid = document.getElementById('canvas-grid');
    const gridW = (grid && grid.clientWidth) || 960;
    const gridH = (grid && grid.clientHeight) || 560;
    const nodeIds = Object.keys(state.nodes || {});
    if (nodeIds.length === 0) return;

    const grouped = { human_actions: [], energy_forest: [], carbon_gases: [], climate_impacts: [] };
    nodeIds.forEach((id) => {
      const zId = getAssetMeta(id).zoneId || 'energy_forest';
      if (!grouped[zId]) grouped[zId] = [];
      grouped[zId].push(id);
    });
    const colW = gridW / 4;
    getData().ZONES.forEach((z, colIdx) => {
      const list = (grouped[z.id] || []).sort(
        (a, b) => (getAssetMeta(a).orderInZone || 0) - (getAssetMeta(b).orderInZone || 0)
      );
      if (list.length === 0) return;
      list.forEach((id, i) => {
        const pos = singleColSlotPos(colIdx, colW, gridH, i, list.length, id);
        state.nodes[id].x = pos.x;
        state.nodes[id].y = pos.y;
      });
    });

    renderNodes();
    renderArrows();
    closeSliderPopover();
    closePopover();
  }

  function closeSliderPopover() {
    openSliderNodeId = null;
    const pop = document.getElementById('slider-popover');
    if (pop) {
      pop.classList.add('hidden');
      pop.innerHTML = '';
    }
  }

  function openSliderPopover(nodeId, cardEl) {
    const pop = document.getElementById('slider-popover');
    const stage = document.getElementById('canvas-stage');
    const state = callbacks.getState();
    const node = state.nodes[nodeId];
    const factor = getFactor(nodeId);
    if (!pop || !stage || !node || !factor) return;

    openSliderNodeId = nodeId;
    const lang = state.lang || 'en';
    const meta = getAssetMeta(nodeId);

    pop.innerHTML = `
      <div class="eco-sp-head">
        <strong class="eco-sp-title">${getFactorShortName(factor, lang)}</strong>
        <button type="button" class="eco-sp-remove" id="btn-sp-remove" title="${lang === 'zh' ? '關閉' : 'Close'}" aria-label="${lang === 'zh' ? '關閉' : 'Close'}">×</button>
      </div>
      <input type="range" id="eco-sp-range" class="eco-sp-range" min="0" max="100" value="${Math.round(node.value)}" aria-label="${getFactorName(factor, lang)} scale">
      <div class="eco-sp-ticks">
        <span>${lang === 'zh' ? '減少' : 'Less'}</span>
        <span>${lang === 'zh' ? '基準' : 'Baseline'}</span>
        <span>${lang === 'zh' ? '增加' : 'More'}</span>
      </div>
      <div class="eco-sp-status">
        <span id="eco-sp-level-pill" class="eco-sp-pill">${formatLevel(node.value, lang)}</span>
        <span id="eco-sp-delta" class="eco-sp-delta">${formatDelta(node.value, lang).symbol} ${formatDelta(node.value, lang).label}</span>
      </div>
    `;

    // Position neatly next to the tile inside viewport
    const stageRect = stage.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    let left = cardRect.left - stageRect.left + cardRect.width / 2 - 116;
    let top = cardRect.bottom - stageRect.top + 8;
    if (top + 132 > stageRect.height) {
      top = Math.max(8, cardRect.top - stageRect.top - 134);
    }
    left = Math.max(8, Math.min(stageRect.width - 242, left));
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    pop.style.borderColor = meta.borderColor || '#2589F5';
    pop.classList.remove('hidden');

    const range = document.getElementById('eco-sp-range');
    const levelPill = document.getElementById('eco-sp-level-pill');
    const deltaEl = document.getElementById('eco-sp-delta');
    const rmBtn = document.getElementById('btn-sp-remove');

    if (range) {
      range.addEventListener('input', () => {
        const val = Number(range.value);
        node.initial = val;
        node.value = val;
        if (levelPill) levelPill.textContent = formatLevel(val, lang);
        const d = formatDelta(val, lang);
        if (deltaEl) deltaEl.textContent = `${d.symbol} ${d.label}`;
        updateSingleNodeBar(cardEl, val);
        playSfx('sliderTick');
        callbacks.onSliderChange(nodeId, val);
      });
    }

    if (rmBtn) {
      rmBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeSliderPopover();
      });
    }
  }

  function updateSingleNodeBar(card, value) {
    const clamped = Math.max(0, Math.min(100, Number(value)));
    const prevVal = Number(card.dataset.liveVal);
    const cls = scaleDirClass(clamped);

    const fill = card.querySelector('.eco-scale-fill');
    const thumb = card.querySelector('.eco-scale-thumb');
    const delta = card.querySelector('.eco-scale-delta');
    const row = card.querySelector('.eco-scale-row');

    if (fill) {
      fill.classList.remove('is-pos', 'is-neg', 'is-zero');
      fill.classList.add(cls);
      if (clamped >= 50) {
        fill.style.left = '50%';
        fill.style.width = `${(clamped - 50).toFixed(1)}%`;
      } else {
        fill.style.left = `${clamped.toFixed(1)}%`;
        fill.style.width = `${(50 - clamped).toFixed(1)}%`;
      }
    }
    if (thumb) {
      thumb.classList.remove('is-pos', 'is-neg', 'is-zero');
      thumb.classList.add(cls);
      thumb.style.left = `${clamped.toFixed(1)}%`;
    }
    if (delta) {
      delta.classList.remove('is-pos', 'is-neg', 'is-zero');
      delta.classList.add(cls);
      delta.textContent = formatSignedDelta(clamped);
    }
    if (row) row.setAttribute('aria-label', `Scale delta: ${formatSignedDelta(clamped)}`);

    if (!Number.isNaN(prevVal) && Math.abs(clamped - prevVal) >= 2) {
      card.classList.remove('is-value-changed');
      void card.offsetWidth;
      card.classList.add('is-value-changed');
      setTimeout(() => card.classList.remove('is-value-changed'), 480);
    }
    card.dataset.liveVal = String(Math.round(clamped));
  }

  function updateNodeLiveBars(nodes) {
    if (!nodes) return;
    for (const [id, node] of Object.entries(nodes)) {
      const card = document.querySelector(`.node-card[data-node-id="${id}"]`);
      if (card) updateSingleNodeBar(card, node.value);
    }
  }

  function highlightTargetZone(factorId) {
    clearTargetZoneHighlight();
    if (!factorId) return;
    const meta = getAssetMeta(factorId);
    if (!meta || !meta.zoneId) return;
    const col = document.querySelector(`.eco-zone-col[data-zone-id="${meta.zoneId}"]`);
    if (col) col.classList.add('is-drop-target');
  }

  function clearTargetZoneHighlight() {
    document.querySelectorAll('.eco-zone-col.is-drop-target').forEach((el) => {
      el.classList.remove('is-drop-target');
    });
  }

  function attachTileInteraction(card, node) {
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;
    let dragging = false;
    let moved = false;
    let overDeck = false;
    let returnGhost = null;
    let morphRevertTimer = null;

    function cleanupReturnGhost() {
      if (morphRevertTimer) {
        clearTimeout(morphRevertTimer);
        morphRevertTimer = null;
      }
      if (returnGhost && returnGhost.parentNode) {
        returnGhost.parentNode.removeChild(returnGhost);
      }
      returnGhost = null;
      card.classList.remove('is-returning-hidden');
    }

    function createReturnGhost(clientX, clientY, tileW, tileH) {
      const state = callbacks.getState();
      const lang = state.lang || 'en';
      const factor = getFactor(node.id);
      const meta = getAssetMeta(node.id);
      const shortName = getFactorShortName(factor, lang);
      const ghost = document.createElement('div');
      ghost.className = 'eco-return-ghost';
      ghost.style.borderColor = meta.borderColor || '#3B82C4';
      ghost.style.width = `${tileW}px`;
      ghost.style.height = `${tileH}px`;
      ghost.style.left = `${clientX}px`;
      ghost.style.top = `${clientY}px`;
      ghost.innerHTML = `
        <div class="eco-rg-flat">
          <div class="eco-tile-icon-wrap">
            <img class="eco-tile-img" src="${meta.iconPath || ''}" alt="" draggable="false">
          </div>
          <div class="eco-tile-body">
            <div class="eco-tile-title">${shortName}</div>
            ${energyBarHtml(node.value, lang)}
          </div>
        </div>
        <div class="eco-rg-deck">
          <div class="eco-deck-icon-wrap">
            <img class="eco-deck-img" src="${meta.iconPath || ''}" alt="" draggable="false">
          </div>
          <span class="eco-deck-name">${getFactorDeckLabel(factor, lang)}</span>
        </div>
      `;
      document.body.appendChild(ghost);
      return ghost;
    }

    card.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      if (ev.target && ev.target.closest('button, .eco-port-btn')) return;
      dragging = true;
      moved = false;
      overDeck = false;
      startX = ev.clientX;
      startY = ev.clientY;
      origX = node.x;
      origY = node.y;
      try {
        card.setPointerCapture(ev.pointerId);
      } catch (err) {
        // ignore
      }
    });

    card.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const dx = (ev.clientX - startX) / zoomLevel;
      const dy = (ev.clientY - startY) / zoomLevel;
      if (!moved && Math.hypot(dx, dy) > 6) {
        moved = true;
        playSfx('pickup');
        if (CS.Coach && typeof CS.Coach.setCollapsed === 'function') {
          CS.Coach.setCollapsed(true);
        }
      }
      if (!moved) return;

      closeSliderPopover();
      const paletteEl = document.getElementById('palette-panel');
      const pRect = paletteEl ? paletteEl.getBoundingClientRect() : null;
      const nextOverDeck = overDeck
        ? Boolean(pRect && ev.clientY >= pRect.top - 48)
        : Boolean(pRect && ev.clientY >= pRect.top - 34);
      overDeck = nextOverDeck;
      if (paletteEl) paletteEl.classList.toggle('is-return-target', overDeck);
      card.classList.toggle('is-returning', overDeck);
      if (overDeck) clearTargetZoneHighlight();
      else highlightTargetZone(node.id);

      const grid = document.getElementById('canvas-grid');
      const { w: tileW, h: tileH } = getTileSize();
      const maxX = Math.max(10, ((grid && grid.clientWidth) || 960) - tileW - 14);
      const maxY = Math.max(52, ((grid && grid.clientHeight) || 520) - tileH - 54);
      node.x = Math.max(10, Math.min(maxX, origX + dx));

      if (overDeck) {
        if (morphRevertTimer) {
          clearTimeout(morphRevertTimer);
          morphRevertTimer = null;
        }
        card.classList.add('is-returning-hidden');
        if (!returnGhost) {
          returnGhost = createReturnGhost(ev.clientX, ev.clientY, tileW, tileH);
          const gRef = returnGhost;
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => {
              if (returnGhost === gRef) gRef.classList.add('is-card-shape');
            });
          } else {
            gRef.classList.add('is-card-shape');
          }
        } else {
          returnGhost.classList.add('is-card-shape');
          returnGhost.style.left = `${ev.clientX}px`;
          returnGhost.style.top = `${ev.clientY}px`;
        }
      } else {
        if (returnGhost) {
          const gRef = returnGhost;
          gRef.classList.remove('is-card-shape');
          gRef.style.left = `${ev.clientX}px`;
          gRef.style.top = `${ev.clientY}px`;
          if (!morphRevertTimer) {
            morphRevertTimer = setTimeout(() => {
              morphRevertTimer = null;
              if (returnGhost === gRef) {
                if (gRef.parentNode) gRef.parentNode.removeChild(gRef);
                returnGhost = null;
              }
              card.classList.remove('is-returning-hidden');
            }, 160);
          }
        }
        node.y = Math.max(96, Math.min(maxY, origY + dy));
        card.style.left = `${node.x}px`;
        card.style.top = `${node.y}px`;
        renderArrows();
      }
    });

    const onEnd = (ev) => {
      if (!dragging) return;
      dragging = false;
      clearTargetZoneHighlight();
      const paletteEl = document.getElementById('palette-panel');
      if (paletteEl) paletteEl.classList.remove('is-return-target');
      card.classList.remove('is-returning');
      try {
        card.releasePointerCapture(ev.pointerId);
      } catch (err) {
        // ignore
      }
      if (ev.type === 'pointerup' && moved && overDeck) {
        overDeck = false;
        if (morphRevertTimer) {
          clearTimeout(morphRevertTimer);
          morphRevertTimer = null;
        }
        const ghost = returnGhost;
        returnGhost = null;
        card.classList.remove('is-returning-hidden');
        const returningId = node.id;
        playSfx('returnCard');
        removeFactorFromCanvas(returningId);

        if (ghost) {
          ghost.classList.add('is-card-shape', 'is-landing');
          const landedCard = document.querySelector(
            `#palette-list .eco-deck-card[data-factor-id="${returningId}"]`
          );
          if (landedCard) {
            const tRect = landedCard.getBoundingClientRect();
            const tx = tRect.left + tRect.width / 2;
            const ty = tRect.top + tRect.height / 2;
            landedCard.classList.add('is-landing-slot');
            const fly = () => {
              ghost.style.left = `${tx}px`;
              ghost.style.top = `${ty}px`;
            };
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fly);
            else fly();
            setTimeout(() => {
              if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
              landedCard.classList.remove('is-landing-slot');
              landedCard.classList.add('is-just-returned');
              setTimeout(() => landedCard.classList.remove('is-just-returned'), 280);
            }, 190);
          } else {
            const rail = document.getElementById('palette-list') || document.getElementById('palette-panel');
            if (rail) {
              const rRect = rail.getBoundingClientRect();
              ghost.style.left = `${rRect.left + rRect.width / 2}px`;
              ghost.style.top = `${rRect.top + rRect.height / 2}px`;
            }
            ghost.classList.add('is-landing-fade');
            setTimeout(() => {
              if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
            }, 190);
          }
        }
        return;
      }
      overDeck = false;
      cleanupReturnGhost();
      if (moved) {
        const grid = document.getElementById('canvas-grid');
        const gridW = (grid && grid.clientWidth) || 960;
        const gridH = (grid && grid.clientHeight) || 560;
        const snapped = snapToStage1Slot(node.id, { x: node.x, y: node.y }, gridW, gridH);
        if (snapped.x !== node.x || snapped.y !== node.y) {
          node.x = snapped.x;
          node.y = snapped.y;
          card.style.left = `${node.x}px`;
          card.style.top = `${node.y}px`;
          playSfx('snap');
          renderArrows();
        } else {
          card.style.top = `${node.y}px`;
          playSfx('place');
        }
        return;
      }
      if (!moved) {
        const state = callbacks.getState();
        ev.stopPropagation();
        if (state.pendingSourceId && state.pendingSourceId !== node.id) {
          const fromId = state.pendingSourceId;
          state.pendingSourceId = null;
          renderNodes();
          openSignPickerPopover(fromId, node.id);
          return;
        }
        if (state.pendingSourceId === node.id) {
          state.pendingSourceId = null;
          renderNodes();
          return;
        }
        if (openSliderNodeId === node.id) {
          closeSliderPopover();
        } else {
          openSliderPopover(node.id, card);
        }
      }
    };

    card.addEventListener('pointerup', onEnd);
    card.addEventListener('pointercancel', onEnd);
  }

  function removeRubberBand() {
    if (rubberBandLine && rubberBandLine.parentNode) {
      rubberBandLine.parentNode.removeChild(rubberBandLine);
    }
    rubberBandLine = null;
  }

  function drawRubberBand(sx, sy, ex, ey) {
    const svg = document.getElementById('arrow-layer');
    if (!svg) return;
    if (!rubberBandLine) {
      rubberBandLine = document.createElementNS(SVG_NS, 'path');
      rubberBandLine.setAttribute('class', 'edge-preview-line');
      rubberBandLine.setAttribute('fill', 'none');
      rubberBandLine.setAttribute('stroke', '#2589f5');
      rubberBandLine.setAttribute('stroke-width', '4');
      rubberBandLine.setAttribute('stroke-dasharray', '7 5');
      rubberBandLine.setAttribute('stroke-linecap', 'round');
      svg.appendChild(rubberBandLine);
    }
    const bend = Math.min(48, Math.hypot(ex - sx, ey - sy) * 0.28);
    const d = `M ${sx} ${sy} C ${sx + bend} ${sy}, ${ex - bend} ${ey}, ${ex} ${ey}`;
    rubberBandLine.setAttribute('d', d);
  }

  function clearNearbyPorts() {
    document.querySelectorAll('.eco-port-btn.is-port-nearby').forEach((el) => {
      el.classList.remove('is-port-nearby');
    });
  }

  function findNearbyPortTarget(sourceNodeId, clientX, clientY, portSide) {
    const cards = document.querySelectorAll('.node-card');
    let best = null;
    let bestDist = Infinity;

    for (const card of cards) {
      const id = card.dataset && card.dataset.nodeId;
      if (!id || id === sourceNodeId) continue;
      const portSel = portSide === 'in' ? '.eco-port-out' : '.eco-port-in';
      const portEl = card.querySelector(portSel) || card.querySelector('.eco-port-in');
      const targetRect = portEl ? portEl.getBoundingClientRect() : card.getBoundingClientRect();
      const px = targetRect.left + targetRect.width / 2;
      const py = targetRect.top + targetRect.height / 2;
      const d = Math.hypot(clientX - px, clientY - py);

      const cRect = card.getBoundingClientRect();
      const insideCard =
        clientX >= cRect.left - 14 &&
        clientX <= cRect.right + 14 &&
        clientY >= cRect.top - 10 &&
        clientY <= cRect.bottom + 10;

      if ((insideCard || d <= 76) && d < bestDist) {
        bestDist = d;
        best = { nodeId: id, portEl: portEl || null };
      }
    }
    return best;
  }

  function attachPortInteraction(portBtn, node, side) {
    const portSide = side === 'in' ? 'in' : 'out';
    let startX = 0;
    let startY = 0;
    let isDraggingPort = false;
    let moved = false;
    let nearbyTargetId = null;

    portBtn.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      ev.stopPropagation();
      ev.preventDefault();
      closeSliderPopover();
      closePopover();
      isDraggingPort = true;
      moved = false;
      nearbyTargetId = null;
      startX = ev.clientX;
      startY = ev.clientY;
      try {
        portBtn.setPointerCapture(ev.pointerId);
      } catch (err) {
        // ignore
      }
    });

    portBtn.addEventListener('pointermove', (ev) => {
      if (!isDraggingPort) return;
      ev.stopPropagation();
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) moved = true;
      if (!moved) return;

      const grid = document.getElementById('canvas-grid');
      if (!grid) return;
      const gRect = grid.getBoundingClientRect();
      const fromRect = getNodeRectInGrid(node.id);
      if (!fromRect) return;
      const sx = portSide === 'in' ? fromRect.x : fromRect.x + fromRect.w;
      const sy = fromRect.y + fromRect.h / 2;
      const ex = (ev.clientX - gRect.left) / zoomLevel;
      const ey = (ev.clientY - gRect.top) / zoomLevel;
      if (portSide === 'in') {
        drawRubberBand(ex, ey, sx, sy);
      } else {
        drawRubberBand(sx, sy, ex, ey);
      }

      clearNearbyPorts();
      const near = findNearbyPortTarget(node.id, ev.clientX, ev.clientY, portSide);
      if (near && near.portEl) {
        near.portEl.classList.add('is-port-nearby');
        if (near.nodeId !== nearbyTargetId) {
          playSfx('snap');
        }
        nearbyTargetId = near.nodeId;
      } else {
        nearbyTargetId = null;
      }
    });

    const onPortEnd = (ev) => {
      if (!isDraggingPort) return;
      ev.stopPropagation();
      isDraggingPort = false;
      removeRubberBand();
      clearNearbyPorts();
      const snapTargetId = nearbyTargetId;
      nearbyTargetId = null;
      try {
        portBtn.releasePointerCapture(ev.pointerId);
      } catch (err) {
        // ignore
      }

      const state = callbacks.getState();
      if (moved) {
        let targetId = snapTargetId;
        if (!targetId) {
          const hit = document.elementFromPoint(ev.clientX, ev.clientY);
          const targetCard = hit && hit.closest ? hit.closest('.node-card') : null;
          targetId = targetCard && targetCard.dataset ? targetCard.dataset.nodeId : null;
        }
        if (targetId && targetId !== node.id) {
          state.pendingSourceId = null;
          renderNodes();
          if (portSide === 'in') {
            openSignPickerPopover(targetId, node.id);
          } else {
            openSignPickerPopover(node.id, targetId);
          }
        }
        return;
      }

      // Quick tap fallback (iPad friendly)
      if (state.pendingSourceId === node.id) {
        state.pendingSourceId = null;
      } else if (state.pendingSourceId && state.pendingSourceId !== node.id) {
        const fromId = state.pendingSourceId;
        state.pendingSourceId = null;
        renderNodes();
        openSignPickerPopover(fromId, node.id);
        return;
      } else {
        state.pendingSourceId = node.id;
      }
      renderNodes();
    };

    portBtn.addEventListener('pointerup', onPortEnd);
    portBtn.addEventListener('pointercancel', () => {
      isDraggingPort = false;
      nearbyTargetId = null;
      clearNearbyPorts();
      removeRubberBand();
    });
  }

  function renderNodes() {
    const nodeLayer = document.getElementById('node-layer');
    if (!nodeLayer) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const isStage1 = state.mode === 'mission' && state.activeMissionId === 'm1';

    nodeLayer.innerHTML = '';

    for (const node of Object.values(state.nodes || {})) {
      const factor = getFactor(node.id);
      if (!factor) continue;
      const meta = getAssetMeta(node.id);
      const isPending = state.pendingSourceId === node.id;
      const hasEdge = (state.edges || []).some((e) => e.from === node.id || e.to === node.id);

      const isCandidate = Boolean(state.pendingSourceId && state.pendingSourceId !== node.id);
      const card = document.createElement('article');
      card.className = `node-card eco-tile${isPending ? ' is-connecting' : ''}${isCandidate ? ' is-link-target' : ''}${openSliderNodeId === node.id ? ' is-selected' : ''}`;
      card.dataset.nodeId = node.id;
      card.dataset.liveVal = String(Math.round(node.value));
      card.tabIndex = 0;
      card.setAttribute('role', 'group');
      card.setAttribute('aria-label', getFactorName(factor, lang));
      card.style.left = `${node.x}px`;
      card.style.top = `${node.y}px`;
      card.style.borderColor = meta.borderColor || '#3B82C4';

      const stepBadge =
        isStage1 && meta.stage1Order
          ? `<span class="eco-tile-step">${meta.stage1Order}</span>`
          : '';

      const linkedBadge = hasEdge
        ? `<span class="eco-tile-linked" aria-hidden="true">✓</span>`
        : '';

      card.innerHTML = `
        ${stepBadge}
        ${linkedBadge}
        <button type="button" class="eco-port-btn eco-port-in" aria-label="${lang === 'zh' ? '連接至此卡片（或拖回原因卡片）' : 'Connect to this card (or drag back to a cause)'}" title="${lang === 'zh' ? '點選或拖拉連接此卡片' : 'Tap or drag to connect this card'}">
          <svg viewBox="0 0 16 16" width="10" height="10" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.2" fill="currentColor"/></svg>
        </button>
        <div class="eco-tile-icon-wrap">
          <img class="eco-tile-img" src="${meta.iconPath || ''}" alt="" draggable="false">
        </div>
        <div class="eco-tile-body">
          <div class="eco-tile-title">${getFactorShortName(factor, lang)}</div>
          ${energyBarHtml(node.value, lang)}
        </div>
        <button type="button" class="eco-port-btn eco-port-out" aria-label="${lang === 'zh' ? '從此卡片拉出因果連線' : 'Drag or tap to link from this card'}" title="${lang === 'zh' ? '拖拉或點選建立連線' : 'Drag or tap to link'}">
          <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><line x1="8" y1="3" x2="8" y2="13"/><line x1="3" y1="8" x2="13" y2="8"/></svg>
        </button>
      `;

      const inPortBtn = card.querySelector('.eco-port-in');
      const outPortBtn = card.querySelector('.eco-port-out');
      if (inPortBtn) attachPortInteraction(inPortBtn, node, 'in');
      if (outPortBtn) attachPortInteraction(outPortBtn, node, 'out');
      attachTileInteraction(card, node);
      nodeLayer.appendChild(card);
    }
  }

  function showDeckInspect(cardEl, factor, meta, isPlaced, lang) {
    const portal = document.getElementById('deck-inspect-portal');
    if (!portal || !cardEl || !factor) return;
    const rect = cardEl.getBoundingClientRect();
    const tray = document.querySelector('.eco-deck-tray') || document.getElementById('palette-panel');
    const trayRect = tray ? tray.getBoundingClientRect() : rect;
    const tip = isPlaced
      ? lang === 'zh' ? '點選定位至畫布' : 'Tap to focus'
      : lang === 'zh' ? '拖拉上板' : 'Drag to board';

    portal.innerHTML = `
      <div class="eco-deck-portal-card" style="--card-accent:${meta.borderColor || '#f59e0b'};">
        <div class="eco-deck-portal-tip">${tip}</div>
        <div class="eco-deck-card-inner" style="--card-accent:${meta.borderColor || '#f59e0b'};">
          ${isPlaced ? `<span class="eco-on-board-badge">${lang === 'zh' ? '已放置 ✓' : 'On Board ✓'}</span>` : ''}
          <div class="eco-deck-icon-wrap">
            <img class="eco-deck-img" src="${meta.iconPath || ''}" alt="" draggable="false">
          </div>
          <span class="eco-deck-name">${getFactorShortName(factor, lang)}</span>
        </div>
      </div>
    `;
    const cx = Math.max(92, Math.min(window.innerWidth - 92, rect.left + rect.width / 2));
    const bottomPx = Math.max(12, Math.round(window.innerHeight - trayRect.top + 14));
    portal.style.left = `${cx}px`;
    portal.style.top = 'auto';
    portal.style.bottom = `${bottomPx}px`;
    portal.classList.remove('hidden');
  }

  function hideDeckInspect() {
    const portal = document.getElementById('deck-inspect-portal');
    if (portal) portal.classList.add('hidden');
  }

  function setDeckTab(tabId) {
    activeDeckTab = tabId || 'All';
    renderPalette();
  }

  function attachDeckCardPointer(card, factor, meta, isPlaced, lang) {
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let moved = false;
    let isUpwardDrag = false;
    let captured = false;
    let activePointerId = null;
    let currentHoverId = factor.id;
    let dragGhost = null;

    card.addEventListener('mouseenter', () => {
      if (!dragging) {
        showDeckInspect(card, factor, meta, isPlaced, lang);
      }
    });
    card.addEventListener('mouseleave', () => {
      if (!dragging) hideDeckInspect();
    });
    card.addEventListener('focus', () => {
      if (!dragging) {
        showDeckInspect(card, factor, meta, isPlaced, lang);
      }
    });
    card.addEventListener('blur', () => {
      if (!dragging) hideDeckInspect();
    });

    const onMove = (ev) => {
      if (!dragging || (activePointerId !== null && ev.pointerId !== activePointerId)) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!isUpwardDrag && dy < -18 && Math.abs(dy) > Math.abs(dx)) {
        isUpwardDrag = true;
        moved = true;
        playSfx('pickup');
        if (!captured) {
          try {
            card.setPointerCapture(ev.pointerId);
            captured = true;
          } catch (err) {
            // ignore
          }
        }
        hideDeckInspect();
        highlightTargetZone(factor.id);
        if (CS.Coach && typeof CS.Coach.setCollapsed === 'function') {
          CS.Coach.setCollapsed(true);
        }
        if (!dragGhost) {
          dragGhost = document.createElement('div');
          dragGhost.className = 'eco-drag-ghost';
          dragGhost.style.setProperty('--card-accent', meta.borderColor || '#2589f5');
          dragGhost.innerHTML = `<div class="eco-deck-card-inner"><div class="eco-deck-icon-wrap"><img class="eco-deck-img" src="${meta.iconPath || ''}" alt="" draggable="false"></div><span class="eco-deck-name">${getFactorDeckLabel(factor, lang)}</span></div>`;
          document.body.appendChild(dragGhost);
        }
      }

      if (isUpwardDrag && dragGhost) {
        dragGhost.style.left = `${ev.clientX}px`;
        dragGhost.style.top = `${ev.clientY}px`;
        return;
      }

      if (Math.hypot(dx, dy) > 8) moved = true;

      // Touch-slide preview switching across sibling cards
      if (Math.abs(dx) >= Math.abs(dy)) {
        const hit = document.elementFromPoint(ev.clientX, ev.clientY);
        const hoveredCard = hit && hit.closest ? hit.closest('.eco-deck-card') : null;
        if (hoveredCard && hoveredCard.dataset && hoveredCard.dataset.factorId) {
          const hId = hoveredCard.dataset.factorId;
          if (hId !== currentHoverId) {
            currentHoverId = hId;
            const hFactor = getFactor(hId);
            const hMeta = getAssetMeta(hId);
            const st = callbacks.getState();
            const hPlaced = Boolean(st.nodes && st.nodes[hId]);
            showDeckInspect(hoveredCard, hFactor, hMeta, hPlaced, lang);
          }
        }
      }
    };

    const finishDrag = (ev) => {
      if (!dragging) return;
      dragging = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      hideDeckInspect();
      clearTargetZoneHighlight();

      if (captured) {
        try {
          card.releasePointerCapture(ev.pointerId);
        } catch (err) {
          // ignore
        }
        captured = false;
      }
      activePointerId = null;

      if (dragGhost) {
        dragGhost.remove();
        dragGhost = null;
        const grid = document.getElementById('canvas-grid');
        if (grid) {
          const gRect = grid.getBoundingClientRect();
          if (
            ev.clientX >= gRect.left &&
            ev.clientX <= gRect.right &&
            ev.clientY >= gRect.top &&
            ev.clientY <= gRect.bottom
          ) {
            const { w: tileW, h: tileH } = getTileSize();
            const x = (ev.clientX - gRect.left) / zoomLevel - tileW / 2;
            const y = (ev.clientY - gRect.top) / zoomLevel - tileH / 2;
            addFactorToCanvas(factor.id, x, y);
            return;
          }
        }
        return;
      }

      if (!moved) {
        addFactorToCanvas(factor.id);
      }
    };

    card.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      startX = ev.clientX;
      startY = ev.clientY;
      dragging = true;
      moved = false;
      isUpwardDrag = false;
      captured = false;
      activePointerId = ev.pointerId;
      currentHoverId = factor.id;
      showDeckInspect(card, factor, meta, isPlaced, lang);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
    });
  }

  function renderPalette() {
    const rail = document.getElementById('palette-list');
    if (!rail) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const isMission = state.mode === 'mission';
    const allowed = new Set(state.allowedFactorIds || []);
    let allAllowed = getData().FACTORS.filter((f) => allowed.has(f.id));

    if (isMission && Array.isArray(state.shuffledDeckOrder) && state.shuffledDeckOrder.length > 0) {
      const orderMap = new Map(state.shuffledDeckOrder.map((id, idx) => [id, idx]));
      allAllowed = allAllowed.slice().sort((a, b) => {
        const ai = orderMap.has(a.id) ? orderMap.get(a.id) : 999;
        const bi = orderMap.has(b.id) ? orderMap.get(b.id) : 999;
        return ai - bi;
      });
    }

    // Hide ALL category tabs in Stage 1-3, show in Sandbox
    const tabsBar = document.querySelector('.eco-deck-tabs');
    if (tabsBar) {
      tabsBar.classList.toggle('hidden', isMission);
    }

    // Card-game mechanic: played cards disappear from hand; returned cards reappear
    const inHand = allAllowed.filter((f) => !state.nodes[f.id]);

    // Update tab labels & keep Sandbox tabs accessible even when temporarily empty
    const deckTabs = getData().DECK_TABS || [];
    const tabCounts = { All: inHand.length };
    inHand.forEach((f) => {
      const dt = getAssetMeta(f.id).deckTab;
      if (dt) tabCounts[dt] = (tabCounts[dt] || 0) + 1;
    });

    if (isMission) {
      activeDeckTab = 'All';
    }

    document.querySelectorAll('.eco-deck-tab').forEach((tab) => {
      const t = tab.dataset.deckTab;
      if (t === 'All') {
        tab.textContent = lang === 'zh' ? `全部 ${inHand.length}` : `All ${inHand.length}`;
        tab.classList.remove('hidden');
        tab.disabled = false;
      } else {
        const meta = deckTabs.find((d) => d.id === t);
        if (meta && meta.label) {
          tab.textContent = meta.label[lang] || meta.label.en;
        }
        tab.classList.remove('hidden');
        tab.disabled = false;
      }
      tab.classList.toggle('is-active', t === activeDeckTab);
      tab.setAttribute('aria-selected', t === activeDeckTab ? 'true' : 'false');
    });

    const factors = inHand.filter((f) => {
      if (isMission || activeDeckTab === 'All') return true;
      return getAssetMeta(f.id).deckTab === activeDeckTab;
    });

    rail.innerHTML = '';
    const n = factors.length;

    if (n === 0) {
      const hint = document.createElement('div');
      hint.className = 'eco-deck-empty-hint';
      hint.textContent =
        inHand.length === 0
          ? lang === 'zh'
            ? '所有卡片已打出！將上方卡片拖回此處即可收回手牌。'
            : 'All cards on board! Drag any card down here to return it to your hand.'
          : lang === 'zh'
          ? '此分類的卡片已全數打出，拖回卡片即可收回。'
          : 'All cards in this category are on board. Drag any card down to return it.';
      rail.appendChild(hint);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(updateDeckScrollArrows);
      else updateDeckScrollArrows();
      return;
    }

    factors.forEach((f, idx) => {
      const meta = getAssetMeta(f.id);
      const mid = (n - 1) / 2;
      const norm = n > 1 ? (idx - mid) / Math.max(1, mid) : 0;
      const rot = Math.round(norm * Math.min(2.2, n * 0.35) * 10) / 10;
      const liftY = Math.round(Math.abs(norm) * Math.min(3, n * 0.45));

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'eco-deck-card';
      card.dataset.factorId = f.id;
      card.style.setProperty('--card-accent', meta.borderColor || '#3B82C4');
      card.style.setProperty('--fan-rot', `${rot}deg`);
      card.style.setProperty('--fan-y', `${liftY}px`);
      card.setAttribute('aria-label', getFactorName(f, lang));

      card.innerHTML = `
        <div class="eco-deck-card-inner" style="--card-accent:${meta.borderColor || '#3B82C4'};">
          <div class="eco-deck-icon-wrap">
            <img class="eco-deck-img" src="${meta.iconPath || ''}" alt="" draggable="false">
          </div>
          <span class="eco-deck-name">${getFactorDeckLabel(f, lang)}</span>
        </div>
      `;

      attachDeckCardPointer(card, f, meta, false, lang);
      rail.appendChild(card);
    });
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(updateDeckScrollArrows);
    else updateDeckScrollArrows();
  }

  function updateDeckScrollArrows() {
    const rail = document.getElementById('palette-list');
    const leftBtn = document.getElementById('btn-deck-left');
    const rightBtn = document.getElementById('btn-deck-right');
    const panel = document.getElementById('palette-panel');
    if (!rail) return;
    const cardCount = rail.querySelectorAll('.eco-deck-card').length;
    const isEmpty = cardCount === 0;
    if (panel) panel.classList.toggle('is-deck-empty', isEmpty);
    const canScroll = !isEmpty && rail.scrollWidth > rail.clientWidth + 6;
    if (leftBtn) leftBtn.classList.toggle('is-scroll-hidden', !canScroll);
    if (rightBtn) rightBtn.classList.toggle('is-scroll-hidden', !canScroll);
  }
  function getNodeRectInGrid(nodeId) {
    const state = callbacks.getState();
    const fallback = state.nodes && state.nodes[nodeId];
    const grid = document.getElementById('canvas-grid');
    const card = document.querySelector(`.node-card[data-node-id="${nodeId}"]`);
    if (grid && card) {
      const gRect = grid.getBoundingClientRect();
      const cRect = card.getBoundingClientRect();
      if (gRect.width > 0 && cRect.width > 0) {
        return {
          x: (cRect.left - gRect.left) / zoomLevel,
          y: (cRect.top - gRect.top) / zoomLevel,
          w: cRect.width / zoomLevel,
          h: cRect.height / zoomLevel
        };
      }
    }
    if (!fallback) return null;
    const { w: tileW, h: tileH } = getTileSize();
    return { x: fallback.x, y: fallback.y, w: tileW, h: tileH };
  }

  let flowPulseTimer = null;
  let flowRunningActive = false;

  function setFlowActive(active) {
    flowRunningActive = Boolean(active);
    const svg = document.getElementById('arrow-layer');
    if (svg) svg.classList.toggle('is-flowing', flowRunningActive || Boolean(flowPulseTimer));
  }

  function triggerFlowPulse(durationMs = 950) {
    const svg = document.getElementById('arrow-layer');
    if (svg) svg.classList.add('is-flowing');
    if (flowPulseTimer) clearTimeout(flowPulseTimer);
    flowPulseTimer = setTimeout(() => {
      flowPulseTimer = null;
      if (svg && !flowRunningActive) svg.classList.remove('is-flowing');
    }, durationMs);
  }

  function segmentHitsRect(x1, y1, x2, y2, rect, pad = 10) {
    for (let i = 1; i <= 7; i += 1) {
      const t = i / 8;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (
        px >= rect.x - pad &&
        px <= rect.x + rect.w + pad &&
        py >= rect.y - pad &&
        py <= rect.y + rect.h + pad
      ) {
        return true;
      }
    }
    return false;
  }

  function computeBezier(fromNode, toNode) {
    const state = callbacks.getState();
    const r1 = getNodeRectInGrid(fromNode.id) || { x: fromNode.x, y: fromNode.y, w: TILE_WIDTH, h: TILE_HEIGHT };
    const r2 = getNodeRectInGrid(toNode.id) || { x: toNode.x, y: toNode.y, w: TILE_WIDTH, h: TILE_HEIGHT };
    const x1 = r1.x + r1.w / 2;
    const y1 = r1.y + r1.h / 2;
    const x2 = r2.x + r2.w / 2;
    const y2 = r2.y + r2.h / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;

    // Collect rects of other cards to detect blocked paths (Smart Bypass Arc!)
    const blockers = [];
    for (const id of Object.keys(state.nodes || {})) {
      if (id === fromNode.id || id === toNode.id) continue;
      const br = getNodeRectInGrid(id);
      if (br && segmentHitsRect(x1, y1, x2, y2, br, 10)) {
        blockers.push(br);
      }
    }

    const sameColumn = Math.abs(x2 - x1) < r1.w * 0.42;
    if (sameColumn && blockers.length > 0) {
      // Case A: Smart right-side bypass arc around intermediate card(s)
      const sx = r1.x + r1.w + 9;
      const sy = r1.y + r1.h / 2;
      const ex = r2.x + r2.w + 17;
      const ey = r2.y + r2.h / 2;
      const maxRight = Math.max(r1.x + r1.w, r2.x + r2.w, ...blockers.map((b) => b.x + b.w));
      const arcX = maxRight + 48;
      const cx1 = arcX;
      const cy1 = sy;
      const cx2 = arcX;
      const cy2 = ey;
      const midX = 0.125 * sx + 0.375 * cx1 + 0.375 * cx2 + 0.125 * ex;
      const midY = 0.125 * sy + 0.375 * cy1 + 0.375 * cy2 + 0.125 * ey;
      return { sx, sy, cx1, cy1, cx2, cy2, ex, ey, midX, midY };
    }

    if (sameColumn) {
      // Case B: Adjacent same-column vertical link — clean top/bottom center anchor
      const goingDown = y2 >= y1;
      const sx = r1.x + r1.w / 2;
      const sy = goingDown ? r1.y + r1.h + 2 : r1.y - 2;
      const ex = r2.x + r2.w / 2;
      const ey = goingDown ? r2.y - 3 : r2.y + r2.h + 3;
      const vBend = Math.max(20, Math.abs(ey - sy) * 0.45);
      const dirY = goingDown ? 1 : -1;
      const cx1 = sx;
      const cy1 = sy + dirY * vBend;
      const cx2 = ex;
      const cy2 = ey - dirY * vBend;
      const midX = 0.125 * sx + 0.375 * cx1 + 0.375 * cx2 + 0.125 * ex;
      const midY = 0.125 * sy + 0.375 * cy1 + 0.375 * cy2 + 0.125 * ey;
      return { sx, sy, cx1, cy1, cx2, cy2, ex, ey, midX, midY };
    }

    // Case C & D: Cross-column / diagonal — anchor from right '+' rim to outer rim of left '•' port (or reverse)
    const leftToRight = x2 >= x1;
    const sx = leftToRight ? r1.x + r1.w + 9 : r1.x - 9;
    const sy = r1.y + r1.h / 2;
    const ex = leftToRight ? r2.x - 18 : r2.x + r2.w + 18;
    const ey = r2.y + r2.h / 2;
    const forwardGap = leftToRight ? ex - sx : sx - ex;
    let cx1;
    let cy1;
    let cx2;
    let cy2;
    if (forwardGap >= 20) {
      const hBend = Math.max(18, Math.min(76, forwardGap * 0.42));
      cx1 = leftToRight ? sx + hBend : sx - hBend;
      cy1 = sy;
      cx2 = leftToRight ? ex - hBend : ex + hBend;
      cy2 = ey;
    } else {
      // Gentle S-ease when diagonal cards are closely staggered so arrows never form a backward kink
      const hBend = 26;
      cx1 = leftToRight ? sx + hBend : sx - hBend;
      cy1 = sy + (ey - sy) * 0.25;
      cx2 = leftToRight ? ex - hBend : ex + hBend;
      cy2 = ey - (ey - sy) * 0.25;
    }

    // Cross-column bypass if another card sits along the diagonal/horizontal path
    if (blockers.length > 0) {
      const b = blockers[0];
      const lineMidY = (sy + ey) / 2;
      const bCenterY = b.y + b.h / 2;
      const pushDir = lineMidY <= bCenterY ? -1 : 1;
      const shift = 46 * pushDir;
      cy1 += shift;
      cy2 += shift;
    }

    const midX = 0.125 * sx + 0.375 * cx1 + 0.375 * cx2 + 0.125 * ex;
    const midY = 0.125 * sy + 0.375 * cy1 + 0.375 * cy2 + 0.125 * ey;

    return { sx, sy, cx1, cy1, cx2, cy2, ex, ey, midX, midY };
  }

  function renderArrows() {
    const svg = document.getElementById('arrow-layer');
    if (!svg) return;
    const grid = document.getElementById('canvas-grid');
    if (grid) {
      svg.setAttribute('viewBox', `0 0 ${grid.clientWidth || 960} ${grid.clientHeight || 560}`);
    }
    svg.querySelectorAll('.edge-group').forEach((g) => g.remove());

    const state = callbacks.getState();
    for (const edge of state.edges || []) {
      const fromNode = state.nodes[edge.from];
      const toNode = state.nodes[edge.to];
      if (!fromNode || !toNode) continue;

      const isPos = edge.sign === 1;
      const checkState = edge.checkState || null;
      const isCorrect = checkState === 'correct';
      const isWrong = checkState === 'wrong' || (state.mode === 'sandbox' && state.sandboxRan && edge.invalid);
      const styles = getData().ARROW_STYLES || {};
      const styleCfg = styles[isPos ? '+' : '-'] || {};
      const baseColor = styleCfg.color || (isPos ? '#e85349' : '#2d82d6');
      // Always keep red (+) / blue (−) polarity color on valid arrows; attach mini green ✓ separately!
      const color = isWrong ? '#dc2626' : baseColor;
      const isDashed = isWrong || Boolean(styleCfg.dashed != null ? styleCfg.dashed : !isPos);
      const markerEnd = isWrong
        ? 'url(#arrowhead-warn)'
        : isPos
        ? 'url(#arrowhead-pos)'
        : 'url(#arrowhead-neg)';
      const badgeLabel = isWrong ? '!' : isPos ? '+' : '−';
      const geom = computeBezier(fromNode, toNode);
      const d = `M ${geom.sx} ${geom.sy} C ${geom.cx1} ${geom.cy1}, ${geom.cx2} ${geom.cy2}, ${geom.ex} ${geom.ey}`;

      const group = document.createElementNS(SVG_NS, 'g');
      group.setAttribute(
        'class',
        `edge-group${isCorrect ? ' is-correct-edge' : ''}${isWrong ? ' is-invalid-edge' : ''}`
      );
      group.style.pointerEvents = 'auto';
      group.style.cursor = 'pointer';

      const hit = document.createElementNS(SVG_NS, 'path');
      hit.setAttribute('d', d);
      hit.setAttribute('fill', 'none');
      hit.setAttribute('stroke', 'transparent');
      hit.setAttribute('stroke-width', '22');

      // Crisp white cartoon casing so arrows pop cleanly over zone artwork
      const casing = document.createElementNS(SVG_NS, 'path');
      casing.setAttribute('d', d);
      casing.setAttribute('fill', 'none');
      casing.setAttribute('stroke', 'rgba(255,255,255,0.9)');
      casing.setAttribute('stroke-width', '7.5');
      casing.setAttribute('stroke-linecap', 'round');
      casing.setAttribute('stroke-linejoin', 'round');
      if (isDashed) casing.setAttribute('stroke-dasharray', '9 6');

      const line = document.createElementNS(SVG_NS, 'path');
      line.setAttribute('d', d);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '4.2');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('stroke-linejoin', 'round');
      if (isDashed) line.setAttribute('stroke-dasharray', isWrong ? '6 5' : '9 6');
      line.setAttribute('marker-end', markerEnd);

      // Animated flowing droplet overlay along valid causal arrows
      const flowLine = document.createElementNS(SVG_NS, 'path');
      flowLine.setAttribute('d', d);
      flowLine.setAttribute('class', 'edge-flow-pulse');
      flowLine.setAttribute('fill', 'none');
      flowLine.setAttribute('stroke', '#FFFFFF');
      flowLine.setAttribute('stroke-width', '2.5');
      flowLine.setAttribute('stroke-dasharray', '4 18');
      flowLine.setAttribute('stroke-linecap', 'round');

      const badge = document.createElementNS(SVG_NS, 'circle');
      badge.setAttribute('cx', String(geom.midX));
      badge.setAttribute('cy', String(geom.midY));
      badge.setAttribute('r', '12.5');
      badge.setAttribute('fill', color);
      badge.setAttribute('stroke', '#FFFFFF');
      badge.setAttribute('stroke-width', '2.4');

      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', String(geom.midX));
      text.setAttribute('y', String(geom.midY + 5.5));
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('fill', '#FFFFFF');
      text.setAttribute('font-size', '16');
      text.setAttribute('font-weight', '900');
      text.textContent = badgeLabel;

      group.appendChild(hit);
      group.appendChild(casing);
      group.appendChild(line);
      if (!isWrong) group.appendChild(flowLine);
      group.appendChild(badge);
      group.appendChild(text);

      // Attach mini green checkmark badge on top-right shoulder when verified correct
      if (isCorrect) {
        const okCircle = document.createElementNS(SVG_NS, 'circle');
        okCircle.setAttribute('cx', String(geom.midX + 10.5));
        okCircle.setAttribute('cy', String(geom.midY - 10.5));
        okCircle.setAttribute('r', '6.8');
        okCircle.setAttribute('fill', '#16a34a');
        okCircle.setAttribute('stroke', '#FFFFFF');
        okCircle.setAttribute('stroke-width', '1.8');

        const okTick = document.createElementNS(SVG_NS, 'path');
        okTick.setAttribute(
          'd',
          `M ${geom.midX + 7.4} ${geom.midY - 10.5} L ${geom.midX + 9.6} ${geom.midY - 8.2} L ${geom.midX + 13.7} ${geom.midY - 12.6}`
        );
        okTick.setAttribute('fill', 'none');
        okTick.setAttribute('stroke', '#FFFFFF');
        okTick.setAttribute('stroke-width', '1.9');
        okTick.setAttribute('stroke-linecap', 'round');
        okTick.setAttribute('stroke-linejoin', 'round');

        group.appendChild(okCircle);
        group.appendChild(okTick);
      }

      group.addEventListener('click', (ev) => {
        ev.stopPropagation();
        closeSliderPopover();
        openEdgeEditPopover(edge, geom.midX, geom.midY);
      });

      svg.appendChild(group);
    }
  }

  function flashErrorEdge(fromId, toId) {
    const svg = document.getElementById('arrow-layer');
    const state = callbacks.getState();
    const fromNode = state.nodes[fromId];
    const toNode = state.nodes[toId];
    if (!svg || !fromNode || !toNode) return;

    const geom = computeBezier(fromNode, toNode);
    const errPath = document.createElementNS(SVG_NS, 'path');
    errPath.setAttribute('d', `M ${geom.sx} ${geom.sy} C ${geom.cx1} ${geom.cy1}, ${geom.cx2} ${geom.cy2}, ${geom.ex} ${geom.ey}`);
    errPath.setAttribute('fill', 'none');
    errPath.setAttribute('stroke', '#EF4444');
    errPath.setAttribute('stroke-width', '4.5');
    errPath.setAttribute('stroke-dasharray', '6 4');
    errPath.setAttribute('marker-end', 'url(#arrowhead-err)');
    errPath.setAttribute('class', 'edge-error-flash');
    svg.appendChild(errPath);

    const targetCard = document.querySelector(`.node-card[data-node-id="${toId}"]`);
    if (targetCard) targetCard.classList.add('node-error-flash');

    setTimeout(() => {
      errPath.remove();
      if (targetCard) targetCard.classList.remove('node-error-flash');
    }, 750);
  }

  function pulseNodes(factorIds) {
    if (!Array.isArray(factorIds)) return;
    for (const id of factorIds) {
      const card = document.querySelector(`.node-card[data-node-id="${id}"]`);
      if (card) {
        card.classList.remove('hint-pulse');
        void card.offsetWidth;
        card.classList.add('hint-pulse');
        setTimeout(() => card.classList.remove('hint-pulse'), 2200);
      }
    }
  }

  function attemptCreateEdge(fromId, toId, sign) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const res = CS.Engine.validateLink(fromId, toId, sign, state.edges, lang);

    if (res.reason === 'self_loop' || res.reason === 'duplicate') {
      closePopover();
      playSfx('error');
      flashErrorEdge(fromId, toId);
      callbacks.onValidationFeedback(res);
      return;
    }

    // Free-play linking in BOTH Stage 1-3 and Sandbox; explicit Check evaluates arrows
    state.edges.push({
      from: fromId,
      to: toId,
      sign,
      invalid: !res.ok,
      validationReason: res.ok ? '' : res.reason,
      validationMessage: res.ok ? '' : res.message,
      checkState: null
    });
    playSfx(sign === 1 ? 'linkPos' : 'linkNeg');
    closePopover();
    renderNodes();
    renderArrows();
    callbacks.onEdgesChange(state.edges);
    callbacks.onValidationFeedback({
      ok: true,
      reason: 'placed',
      message:
        lang === 'zh'
          ? '已建立連線！按「檢查 ✓」來驗證你的因果模型。'
          : 'Link added! Tap Check ✓ when you are ready to verify your model.'
    });
  }

  function positionPopover(popover, x, y) {
    const stage = document.getElementById('canvas-stage');
    const maxW = stage ? stage.clientWidth - 290 : 500;
    const clampedX = Math.max(12, Math.min(maxW, x * zoomLevel - 90));
    const clampedY = Math.max(12, y * zoomLevel - 22);
    popover.style.left = `${clampedX}px`;
    popover.style.top = `${clampedY}px`;
  }

  function openSignPickerPopover(fromId, toId) {
    const popover = document.getElementById('arrow-popover');
    const state = callbacks.getState();
    if (!popover || !state.nodes[fromId] || !state.nodes[toId]) return;
    const geom = computeBezier(state.nodes[fromId], state.nodes[toId]);
    const lang = state.lang || 'en';

    popover.innerHTML = '';
    const label = document.createElement('span');
    label.className = 'popover-title';
    label.textContent = lang === 'zh' ? '選擇因果：' : 'Link Type:';

    const posBtn = document.createElement('button');
    posBtn.type = 'button';
    posBtn.className = 'btn btn-pos-pick';
    posBtn.textContent = lang === 'zh' ? '+ 同向' : '+ Same';
    posBtn.addEventListener('click', () => attemptCreateEdge(fromId, toId, 1));

    const negBtn = document.createElement('button');
    negBtn.type = 'button';
    negBtn.className = 'btn btn-neg-pick';
    negBtn.textContent = lang === 'zh' ? '− 反向' : '− Opposite';
    negBtn.addEventListener('click', () => attemptCreateEdge(fromId, toId, -1));

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = getText('closeBtn');
    cancelBtn.addEventListener('click', closePopover);

    popover.appendChild(label);
    popover.appendChild(posBtn);
    popover.appendChild(negBtn);
    popover.appendChild(cancelBtn);

    positionPopover(popover, geom.midX, geom.midY);
    popover.classList.remove('hidden');
  }

  function openEdgeEditPopover(edge, midX, midY) {
    const popover = document.getElementById('arrow-popover');
    if (!popover) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    popover.innerHTML = '';

    const showWarn =
      (edge.checkState === 'wrong' || (state.mode === 'sandbox' && state.sandboxRan && edge.invalid)) &&
      edge.validationMessage;
    if (showWarn) {
      const warnNote = document.createElement('div');
      warnNote.className = 'eco-edge-warn-note';
      warnNote.textContent = `⚠ ${edge.validationMessage}`;
      popover.appendChild(warnNote);
    }

    const flipBtn = document.createElement('button');
    flipBtn.type = 'button';
    flipBtn.className = 'btn btn-secondary';
    flipBtn.textContent = getText('flipLink');
    flipBtn.addEventListener('click', () => {
      const others = state.edges.filter((e) => !(e.from === edge.from && e.to === edge.to));
      const newSign = edge.sign === 1 ? -1 : 1;
      const res = CS.Engine.validateLink(edge.from, edge.to, newSign, others, lang);
      edge.sign = newSign;
      edge.invalid = !res.ok;
      edge.validationReason = res.ok ? '' : res.reason;
      edge.validationMessage = res.ok ? '' : res.message;
      edge.checkState = null;
      playSfx(newSign === 1 ? 'linkPos' : 'linkNeg');
      closePopover();
      renderArrows();
      callbacks.onEdgesChange(state.edges);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = getText('deleteLink');
    delBtn.addEventListener('click', () => {
      state.edges = state.edges.filter((e) => !(e.from === edge.from && e.to === edge.to));
      playSfx('delete');
      closePopover();
      renderNodes();
      renderArrows();
      callbacks.onEdgesChange(state.edges);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-ghost';
    closeBtn.textContent = getText('closeBtn');
    closeBtn.addEventListener('click', closePopover);

    popover.appendChild(flipBtn);
    popover.appendChild(delBtn);
    popover.appendChild(closeBtn);

    positionPopover(popover, midX, midY);
    popover.classList.remove('hidden');
  }

  function closePopover() {
    const popover = document.getElementById('arrow-popover');
    if (popover) popover.classList.add('hidden');
  }

  function closeAllPopovers() {
    closeSliderPopover();
    closePopover();
    hideDeckInspect();
    removeRubberBand();
    document.querySelectorAll('.eco-drag-ghost, .eco-return-ghost').forEach((el) => el.remove());
    const exportMenu = document.getElementById('export-menu');
    const exportToggle = document.getElementById('btn-export-toggle');
    if (exportMenu) exportMenu.classList.add('hidden');
    if (exportToggle) exportToggle.setAttribute('aria-expanded', 'false');
    const trendDrawer = document.getElementById('trend-drawer');
    if (trendDrawer) trendDrawer.classList.add('hidden');
  }

  function setZoom(next) {
    let clamped = Math.max(0.5, Math.min(1.5, Math.round(next * 100) / 100));
    if (Math.abs(clamped - 1) <= 0.04) clamped = 1;
    zoomLevel = clamped;
    const wrap = document.getElementById('canvas-zoom-wrap');
    const lbl = document.getElementById('zoom-pct-label');
    if (wrap) {
      // Scale around the centroid of placed cards (or viewport center) so cards stay on-screen
      const state = callbacks.getState();
      const nodes = Object.values((state && state.nodes) || {});
      let origin = 'center center';
      if (nodes.length > 0 && wrap.clientWidth > 0 && wrap.clientHeight > 0) {
        const { w: tileW, h: tileH } = getTileSize();
        const avgX = nodes.reduce((sum, n) => sum + (n.x + tileW / 2), 0) / nodes.length;
        const avgY = nodes.reduce((sum, n) => sum + (n.y + tileH / 2), 0) / nodes.length;
        const ox = Math.max(10, Math.min(90, Math.round((avgX / wrap.clientWidth) * 100)));
        const oy = Math.max(10, Math.min(90, Math.round((avgY / wrap.clientHeight) * 100)));
        origin = `${ox}% ${oy}%`;
      }
      wrap.style.transformOrigin = origin;
      wrap.style.transform = `scale(${zoomLevel})`;
    }
    if (lbl) lbl.textContent = `${Math.round(zoomLevel * 100)}%`;
  }

  function openZoomInput() {
    const lbl = document.getElementById('zoom-pct-label');
    if (!lbl || lbl.querySelector('input')) return;
    const prevText = `${Math.round(zoomLevel * 100)}%`;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '50';
    input.max = '150';
    input.step = '5';
    input.value = String(Math.round(zoomLevel * 100));
    input.className = 'eco-zoom-input';
    input.setAttribute('aria-label', 'Zoom percentage (50 to 150)');
    lbl.textContent = '';
    lbl.appendChild(input);
    input.focus();
    input.select();

    let committed = false;
    const finish = (apply) => {
      if (committed) return;
      committed = true;
      if (apply) {
        const raw = Number(input.value);
        if (Number.isFinite(raw) && raw > 0) {
          setZoom(raw / 100);
          return;
        }
      }
      lbl.textContent = prevText;
    };
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        finish(true);
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        finish(false);
      }
    });
    input.addEventListener('blur', () => finish(true));
  }

  function reconcileNodesToViewport() {
    const grid = document.getElementById('canvas-grid');
    if (!grid) return;
    const gridW = grid.clientWidth;
    const gridH = grid.clientHeight;
    if (gridW <= 0 || gridH <= 0) return;

    const state = callbacks.getState();
    const nodes = state.nodes || {};
    const nodeIds = Object.keys(nodes);
    const { w: tileW, h: tileH } = getTileSize();
    const maxX = Math.max(10, gridW - tileW - 14);
    const maxY = Math.max(52, gridH - tileH - 54);
    const shouldScale =
      lastGridW > 0 &&
      lastGridH > 0 &&
      (Math.abs(gridW - lastGridW) >= 6 || Math.abs(gridH - lastGridH) >= 6);

    for (const id of nodeIds) {
      const node = nodes[id];
      if (!node) continue;
      if (shouldScale) {
        node.x = Math.round(node.x * (gridW / lastGridW));
        node.y = Math.round(node.y * (gridH / lastGridH));
      }
      node.x = Math.max(10, Math.min(maxX, node.x));
      node.y = Math.max(52, Math.min(maxY, node.y));
      const card = document.querySelector(`.node-card[data-node-id="${id}"]`);
      if (card) {
        card.style.left = `${node.x}px`;
        card.style.top = `${node.y}px`;
      }
    }

    lastGridW = gridW;
    lastGridH = gridH;
    renderGhostSlots();
    renderArrows();
    updateDeckScrollArrows();
  }

  function fitAll() {
    const stage = document.getElementById('canvas-stage');
    const grid = document.getElementById('canvas-grid');
    if (!stage || !grid) return;
    const state = callbacks.getState();
    const nodes = state.nodes || {};
    const { w: tileW, h: tileH } = getTileSize();
    const gridW = grid.clientWidth || 960;
    const gridH = grid.clientHeight || 440;
    const maxX = Math.max(10, gridW - tileW - 14);
    const maxY = Math.max(52, gridH - tileH - 54);
    let nodeMaxRight = gridW;
    let nodeMaxBottom = gridH;
    let clampedAny = false;

    for (const id of Object.keys(nodes)) {
      const node = nodes[id];
      if (!node) continue;
      const nx = Math.max(10, Math.min(maxX, node.x));
      const ny = Math.max(52, Math.min(maxY, node.y));
      if (nx !== node.x || ny !== node.y) {
        node.x = nx;
        node.y = ny;
        clampedAny = true;
        const card = document.querySelector(`.node-card[data-node-id="${id}"]`);
        if (card) {
          card.style.left = `${node.x}px`;
          card.style.top = `${node.y}px`;
        }
      }
      nodeMaxRight = Math.max(nodeMaxRight, node.x + tileW + 24);
      nodeMaxBottom = Math.max(nodeMaxBottom, node.y + tileH + 54);
    }

    if (clampedAny) {
      renderGhostSlots();
      renderArrows();
    }

    const availW = Math.max(300, stage.clientWidth - 16);
    const availH = Math.max(260, stage.clientHeight - 16);
    const baseW = Math.max(gridW, nodeMaxRight);
    const baseH = Math.max(gridH, nodeMaxBottom);
    const scaleW = availW / baseW;
    const scaleH = availH / baseH;
    setZoom(Math.min(1, Math.min(scaleW, scaleH)));
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
  }

  function setLinkMode(enabled) {
    linkMode = Boolean(enabled);
    const btn = document.getElementById('btn-link-mode');
    const grid = document.getElementById('canvas-grid');
    const state = callbacks.getState();
    if (!linkMode) state.pendingSourceId = null;
    if (btn) {
      btn.setAttribute('aria-pressed', linkMode ? 'true' : 'false');
      btn.classList.toggle('is-active', linkMode);
    }
    if (grid) grid.classList.toggle('is-link-mode', linkMode);
    closeSliderPopover();
    renderNodes();
  }

  function renderAll() {
    renderZones();
    renderGhostSlots();
    renderPalette();
    renderNodes();
    renderArrows();
  }

  function init(cbs) {
    callbacks = Object.assign({}, callbacks, cbs || {});

    const stage = document.getElementById('canvas-stage');
    if (stage) {
      stage.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest('#slider-popover, #arrow-popover, .node-card, .edge-group, .eco-port-btn')) {
          return;
        }
        const st = callbacks.getState();
        if (st.pendingSourceId) {
          st.pendingSourceId = null;
          renderNodes();
        }
        closeSliderPopover();
        closePopover();
      });

      // Touch pinch-to-zoom
      stage.addEventListener(
        'touchstart',
        (ev) => {
          if (ev.touches.length === 2) {
            pinchStartDist = Math.hypot(
              ev.touches[0].clientX - ev.touches[1].clientX,
              ev.touches[0].clientY - ev.touches[1].clientY
            );
            pinchStartZoom = zoomLevel;
          }
        },
        { passive: true }
      );
      stage.addEventListener(
        'touchmove',
        (ev) => {
          if (ev.touches.length === 2 && pinchStartDist) {
            const dist = Math.hypot(
              ev.touches[0].clientX - ev.touches[1].clientX,
              ev.touches[0].clientY - ev.touches[1].clientY
            );
            setZoom(pinchStartZoom * (dist / pinchStartDist));
          }
        },
        { passive: true }
      );
      stage.addEventListener('touchend', () => {
        pinchStartDist = null;
      });
    }

    // ResizeObserver for dynamic node re-clamping & SVG causal arrow recalculation
    const grid = document.getElementById('canvas-grid');
    if (grid) {
      lastGridW = grid.clientWidth || 0;
      lastGridH = grid.clientHeight || 0;
      if (typeof ResizeObserver !== 'undefined') {
        if (resizeObserver) resizeObserver.disconnect();
        resizeObserver = new ResizeObserver(() => reconcileNodesToViewport());
        resizeObserver.observe(grid);
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('orientationchange', () => {
        setTimeout(() => reconcileNodesToViewport(), 120);
      });
    }

    // Deck Category Filter Tabs
    document.querySelectorAll('.eco-deck-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeDeckTab = tab.dataset.deckTab || 'All';
        renderPalette();
      });
    });

    // Deck Swipe Arrow Buttons
    const rail = document.getElementById('palette-list');
    const leftBtn = document.getElementById('btn-deck-left');
    const rightBtn = document.getElementById('btn-deck-right');
    if (leftBtn && rail) {
      leftBtn.addEventListener('click', () => rail.scrollBy({ left: -240, behavior: 'smooth' }));
    }
    if (rightBtn && rail) {
      rightBtn.addEventListener('click', () => rail.scrollBy({ left: 240, behavior: 'smooth' }));
    }

    // Link Mode & Auto-Arrange Buttons
    const linkBtn = document.getElementById('btn-link-mode');
    if (linkBtn) {
      linkBtn.addEventListener('click', () => setLinkMode(!linkMode));
    }
    const arrangeBtn = document.getElementById('btn-auto-arrange');
    if (arrangeBtn) {
      arrangeBtn.addEventListener('click', autoArrangeNodes);
    }

    // Zoom Pill Controls
    const zOut = document.getElementById('btn-zoom-out');
    const zIn = document.getElementById('btn-zoom-in');
    const zFit = document.getElementById('btn-zoom-fit');
    const zLbl = document.getElementById('zoom-pct-label');
    if (zOut) zOut.addEventListener('click', () => setZoom(Math.round((zoomLevel - 0.1) * 10) / 10));
    if (zIn) zIn.addEventListener('click', () => setZoom(Math.round((zoomLevel + 0.1) * 10) / 10));
    if (zFit) zFit.addEventListener('click', fitAll);
    if (zLbl) {
      zLbl.title = 'Double-click or click to type zoom % (50–150)';
      zLbl.style.cursor = 'pointer';
      zLbl.addEventListener('dblclick', openZoomInput);
      zLbl.addEventListener('click', (ev) => {
        if (ev.target && ev.target.tagName !== 'INPUT') openZoomInput();
      });
    }
  }

  CS.formatLevel = formatLevel;
  CS.formatDelta = formatDelta;

  CS.Canvas = {
    init,
    renderAll,
    renderZones,
    renderPalette,
    setDeckTab,
    renderNodes,
    renderArrows,
    renderGhostSlots,
    addFactorToCanvas,
    removeFactorFromCanvas,
    autoArrangeNodes,
    updateNodeLiveBars,
    flashErrorEdge,
    pulseNodes,
    triggerFlowPulse,
    setFlowActive,
    closePopover,
    closeSliderPopover,
    closeAllPopovers,
    setLinkMode,
    setZoom,
    fitAll
  };
})(typeof window !== 'undefined' ? window : globalThis);
