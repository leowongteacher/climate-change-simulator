(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});
  const SANDBOX_KEY = 'climateSim_sandbox_v1';

  let callbacks = {
    getState: () => ({})
  };

  function getFactor(id) {
    return (CS.FACTORS || []).find((f) => f.id === id) || null;
  }

  function enterSandbox() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    if (CS.Charts) CS.Charts.pause();

    state.mode = 'sandbox';
    state.activeMissionId = null;
    state.allowedFactorIds = (CS.FACTORS || []).map((f) => f.id);
    state.ghostSlots = null;
    state.shuffledDeckOrder = null;
    state.sandboxRan = false;
    state.nodes = {};
    state.edges = [];
    state.pendingSourceId = null;
    state.hintClicks = 0;
    state.wrongAttempts = 0;

    if (CS.Canvas) {
      if (typeof CS.Canvas.closeAllPopovers === 'function') CS.Canvas.closeAllPopovers();
      else CS.Canvas.closePopover();
      CS.Canvas.renderAll();
    }
    if (CS.Charts) {
      CS.Charts.resetSim();
      if (typeof CS.Charts.propagateLive === 'function') CS.Charts.propagateLive();
    }
    if (CS.Missions) CS.Missions.updateProgressBar();
    renderToolbar();
    if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();

    if (CS.Coach) {
      CS.Coach.setMessage(
        lang === 'zh'
          ? '歡迎來到沙盒模式！你可以使用全部 17 個因素，或載入預設氣候情境實驗看看！'
          : 'Welcome to Sandbox Mode! Use all 17 factors or load a climate scenario preset below to experiment!',
        'happy',
        '',
        { collapse: true }
      );
    }
  }

  function loadPreset(presetId) {
    const preset = (CS.SANDBOX_PRESETS || []).find((p) => p.id === presetId);
    if (!preset) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';

    if (CS.Charts) CS.Charts.pause();

    state.mode = 'sandbox';
    state.activeMissionId = null;
    state.allowedFactorIds = (CS.FACTORS || []).map((f) => f.id);
    state.ghostSlots = null;
    state.shuffledDeckOrder = null;
    state.sandboxRan = false;
    state.nodes = {};
    state.edges = [];
    state.pendingSourceId = null;

    for (const n of preset.nodes) {
      state.nodes[n.id] = {
        id: n.id,
        x: n.x,
        y: n.y,
        initial: n.value,
        value: n.value
      };
    }

    for (const e of preset.edges) {
      const check = CS.Engine.validateLink(e.from, e.to, e.sign, state.edges, lang);
      if (check.ok) {
        state.edges.push({ from: e.from, to: e.to, sign: e.sign });
      }
    }

    if (CS.Canvas) {
      if (typeof CS.Canvas.closeAllPopovers === 'function') CS.Canvas.closeAllPopovers();
      CS.Canvas.renderAll();
      if (typeof CS.Canvas.autoArrangeNodes === 'function') CS.Canvas.autoArrangeNodes();
    }
    if (CS.Charts) {
      CS.Charts.resetSim();
      if (typeof CS.Charts.propagateLive === 'function') CS.Charts.propagateLive();
    }
    if (CS.Missions) CS.Missions.updateProgressBar();
    renderToolbar();
    if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();
    if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('simStart');

    if (CS.Coach) {
      const pName = (preset.name && (preset.name[lang] || preset.name.en)) || preset.id;
      CS.Coach.setMessage(
        lang === 'zh'
          ? `已載入「${pName}」！按「運行」觀察系統如何變化。`
          : `Loaded "${pName}"! Press Run Simulation to watch how the climate system responds.`,
        'happy'
      );
    }
  }

  function saveModel() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const payload = {
      app: 'climate-detective-adventure',
      version: 1,
      savedAt: new Date().toISOString(),
      nodes: state.nodes,
      edges: state.edges
    };
    const jsonText = JSON.stringify(payload, null, 2);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SANDBOX_KEY, jsonText);
      }
      // Also download a portable .json project file for cross-device / Classroom submission
      try {
        const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'climate-sandbox-project.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (dlErr) {
        // localStorage save still succeeded
      }
      renderToolbar();
      if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();
      if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('checkPass');
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh'
            ? '已儲存到本機並下載 climate-sandbox-project.json！'
            : 'Saved locally & downloaded climate-sandbox-project.json!',
          'celebrate'
        );
      }
    } catch (err) {
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh' ? '儲存失敗，請檢查瀏覽器空間。' : 'Could not save model to local storage.',
          'oops'
        );
      }
    }
  }

  function applyLoadedModel(parsed, lang, sourceLabel) {
    const state = callbacks.getState();
    if (!parsed || typeof parsed !== 'object' || !parsed.nodes || typeof parsed.nodes !== 'object') {
      throw new Error('Invalid project file');
    }
    if (CS.Charts) CS.Charts.pause();

    state.mode = 'sandbox';
    state.activeMissionId = null;
    state.allowedFactorIds = (CS.FACTORS || []).map((f) => f.id);
    state.ghostSlots = null;
    state.nodes = {};
    state.edges = [];
    state.pendingSourceId = null;

    let loadedNodes = 0;
    for (const [id, n] of Object.entries(parsed.nodes)) {
      if (!getFactor(id) || !n || typeof n !== 'object') continue;
      const initVal = Number.isFinite(n.initial) ? Math.max(0, Math.min(100, n.initial)) : 50;
      state.nodes[id] = {
        id,
        x: Number.isFinite(Number(n.x)) ? Number(n.x) : 60,
        y: Number.isFinite(Number(n.y)) ? Number(n.y) : 110,
        initial: initVal,
        value: initVal
      };
      loadedNodes++;
    }
    if (loadedNodes === 0) {
      throw new Error('No valid factor nodes found');
    }

    if (Array.isArray(parsed.edges)) {
      for (const e of parsed.edges) {
        if (!e || !state.nodes[e.from] || !state.nodes[e.to]) continue;
        const sign = e.sign === -1 ? -1 : 1;
        const check = CS.Engine.validateLink(e.from, e.to, sign, state.edges, lang);
        if (check.ok) {
          state.edges.push({ from: e.from, to: e.to, sign });
        }
      }
    }

    // Persist imported file locally as well so Reload / Load Saved stays in sync
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SANDBOX_KEY, JSON.stringify({
          app: 'climate-detective-adventure',
          version: 1,
          savedAt: new Date().toISOString(),
          nodes: state.nodes,
          edges: state.edges
        }));
      }
    } catch (err) {
      // ignore storage quota errors
    }

    if (CS.Canvas) {
      if (typeof CS.Canvas.closeAllPopovers === 'function') CS.Canvas.closeAllPopovers();
      CS.Canvas.renderAll();
      if (typeof CS.Canvas.fitAll === 'function') CS.Canvas.fitAll();
    }
    if (CS.Charts) {
      CS.Charts.resetSim();
      if (typeof CS.Charts.propagateLive === 'function') CS.Charts.propagateLive();
    }
    if (CS.Missions) CS.Missions.updateProgressBar();
    renderToolbar();
    if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();
    if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('simStart');

    if (CS.Coach) {
      CS.Coach.setMessage(
        sourceLabel === 'file'
          ? (lang === 'zh' ? `已成功匯入專案（${loadedNodes} 張卡片、${state.edges.length} 條連線）！` : `Imported project (${loadedNodes} cards, ${state.edges.length} links)!`)
          : (lang === 'zh' ? '已載入先前儲存的模型！' : 'Saved model restored onto the canvas!'),
        'happy'
      );
    }
  }

  function loadModel() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    try {
      const raw = global.localStorage && global.localStorage.getItem(SANDBOX_KEY);
      if (!raw) {
        if (CS.Coach) {
          CS.Coach.setMessage(
            lang === 'zh' ? '找不到本機存檔，請先儲存專案或匯入 .json 檔案。' : 'No local save found. Save a project or import a .json file first.',
            'thinking'
          );
        }
        return;
      }
      applyLoadedModel(JSON.parse(raw), lang, 'local');
    } catch (err) {
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh' ? '載入本機存檔時發生錯誤。' : 'Failed to load saved model.',
          'oops'
        );
      }
    }
  }

  function importModelFile(file) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        applyLoadedModel(parsed, lang, 'file');
      } catch (err) {
        if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('error');
        if (CS.Coach) {
          CS.Coach.setMessage(
            lang === 'zh' ? '匯入失敗：請確認選擇的是有效的 .json 專案檔。' : 'Import failed: please select a valid .json project file.',
            'oops'
          );
        }
      }
    };
    reader.onerror = () => {
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh' ? '讀取檔案失敗，請再試一次。' : 'Could not read the selected file.',
          'oops'
        );
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function waitForFontsReady(timeoutMs) {
    const ms = timeoutMs || 900;
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      const timer = setTimeout(done, ms);
      document.fonts.ready.then(() => {
        clearTimeout(timer);
        done();
      }, () => {
        clearTimeout(timer);
        done();
      });
    });
  }

  function exportCanvasPNG() {
    waitForFontsReady(900).then(doExportCanvasPNG);
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const str = String(text || '');
    if (/[\u3400-\u9FFF]/.test(str)) {
      const lines = [];
      let cur = '';
      for (const ch of str) {
        if (ctx.measureText(cur + ch).width > maxWidth && cur) {
          lines.push(cur);
          cur = ch;
        } else {
          cur += ch;
        }
      }
      if (cur) lines.push(cur);
      return lines.slice(0, 2);
    }
    const words = str.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const candidate = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(candidate).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = candidate;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 2);
  }

  function evalCubicPoint(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y
    };
  }

  function doExportCanvasPNG() {
    const displayFont = '"Fredoka", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const bodyFont = '"Nunito Sans", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const isZh = lang === 'zh';

    const cardW = 176;
    const cardH = 58;
    const headerH = 66;
    const zoneBarH = 44;
    const padX = 48;
    const padBottom = 46;

    const nodes = Object.values(state.nodes || {});
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x + cardW > maxX) maxX = n.x + cardW;
      if (n.y + cardH > maxY) maxY = n.y + cardH;
    }
    if (!Number.isFinite(minX)) {
      minX = 0; minY = 0; maxX = 960; maxY = 480;
    }

    const logicalW = Math.max(1060, Math.ceil((maxX - minX) + padX * 2 + 60));
    const logicalH = Math.max(540, Math.ceil((maxY - minY) + headerH + zoneBarH + 34 + padBottom));
    const offX = padX + (logicalW - padX * 2 - (maxX - minX)) / 2 - minX;
    const offY = headerH + zoneBarH + 28 - minY;

    const dpr = 2;
    const canvas = document.createElement('canvas');
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // 4-zone soft background columns
    const zoneSpecs = [
      { bg: '#f1eaf7', pillTop: '#b894f5', pillBot: '#7c53d8', border: '#5c3ba8', en: 'Human Choices', zh: '人類選擇' },
      { bg: '#e0f2e7', pillTop: '#8ad46e', pillBot: '#46a34a', border: '#2e7d32', en: 'Energy, Land & Farming', zh: '能源、森林與畜牧' },
      { bg: '#d8eef9', pillTop: '#72bbf5', pillBot: '#3388d9', border: '#1d62a8', en: 'Gases', zh: '溫室氣體' },
      { bg: '#e4f2f8', pillTop: '#f5a55e', pillBot: '#df6c24', border: '#a8470d', en: 'Impacts', zh: '氣候影響' }
    ];
    const colW = logicalW / 4;
    zoneSpecs.forEach((z, idx) => {
      const zx = idx * colW;
      ctx.fillStyle = z.bg;
      ctx.fillRect(zx, headerH, colW, logicalH - headerH);
      if (idx > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(26, 46, 68, 0.12)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(zx, headerH);
        ctx.lineTo(zx, logicalH);
        ctx.stroke();
        ctx.restore();
      }

      // Zone header pill
      const pillLabel = isZh ? z.zh : z.en;
      ctx.font = `700 13px ${displayFont}`;
      const pillW = Math.min(colW - 18, Math.max(104, ctx.measureText(pillLabel).width + 32));
      const pillH = 30;
      const px = zx + (colW - pillW) / 2;
      const py = headerH + 10;
      const pGrad = ctx.createLinearGradient(px, py, px, py + pillH);
      pGrad.addColorStop(0, z.pillTop);
      pGrad.addColorStop(1, z.pillBot);
      ctx.save();
      ctx.fillStyle = pGrad;
      roundRect(ctx, px, py, pillW, pillH, 15);
      ctx.fill();
      ctx.strokeStyle = z.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillLabel, px + pillW / 2, py + pillH / 2 + 0.5);
      ctx.restore();
    });

    // Top Header Bar
    const hGrad = ctx.createLinearGradient(0, 0, logicalW, 0);
    hGrad.addColorStop(0, '#154E96');
    hGrad.addColorStop(0.55, '#1E72BF');
    hGrad.addColorStop(1, '#20B2AA');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, logicalW, headerH);
    ctx.fillStyle = '#12466F';
    ctx.fillRect(0, headerH - 3, logicalW, 3);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 21px ${displayFont}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      isZh ? '氣候小偵探大冒險 — 學生因果模型' : 'Climate Detective Adventure — Student Causal Model',
      24,
      headerH / 2 - 1
    );

    // Compact legend pill on header right
    const legW = isZh ? 256 : 272;
    const legH = 34;
    const lx = logicalW - legW - 20;
    const ly = (headerH - legH) / 2 - 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    roundRect(ctx, lx, ly, legW, legH, 17);
    ctx.fill();

    // + Same legend
    ctx.strokeStyle = '#e85349';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx + 14, ly + legH / 2);
    ctx.lineTo(lx + 38, ly + legH / 2);
    ctx.stroke();
    ctx.fillStyle = '#e85349';
    ctx.beginPath();
    ctx.arc(lx + 26, ly + legH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 11px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText('+', lx + 26, ly + legH / 2 + 0.5);
    ctx.fillStyle = '#1A2E44';
    ctx.font = `700 12px ${bodyFont}`;
    ctx.textAlign = 'left';
    ctx.fillText(isZh ? '同向變化' : 'Same (+)', lx + 46, ly + legH / 2 + 0.5);

    // - Opposite legend
    const ox = lx + (isZh ? 124 : 132);
    ctx.save();
    ctx.strokeStyle = '#2d82d6';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(ox, ly + legH / 2);
    ctx.lineTo(ox + 24, ly + legH / 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#2d82d6';
    ctx.beginPath();
    ctx.arc(ox + 12, ly + legH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 11px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText('−', ox + 12, ly + legH / 2 + 0.5);
    ctx.fillStyle = '#1A2E44';
    ctx.font = `700 12px ${bodyFont}`;
    ctx.textAlign = 'left';
    ctx.fillText(isZh ? '反向變化' : 'Opposite (−)', ox + 32, ly + legH / 2 + 0.5);

    ctx.textBaseline = 'alphabetic';

    // Draw smooth curved port-to-port edges (with white halo outline)
    const edgeList = state.edges || [];
    for (let ei = 0; ei < edgeList.length; ei++) {
      const edge = edgeList[ei];
      const fromN = state.nodes[edge.from];
      const toN = state.nodes[edge.to];
      if (!fromN || !toN) continue;

      const r1x = fromN.x + offX;
      const r1y = fromN.y + offY;
      const r2x = toN.x + offX;
      const r2y = toN.y + offY;
      const cx1 = r1x + cardW / 2;
      const cx2 = r2x + cardW / 2;
      const dx = cx2 - cx1;
      const isSameCol = Math.abs(dx) < cardW * 0.65;

      let p0, p1, p2, p3;
      if (isSameCol) {
        const goRight = (ei % 2 === 0);
        const sideOffset = goRight ? 42 : -42;
        p0 = { x: goRight ? r1x + cardW : r1x, y: r1y + cardH / 2 };
        p3 = { x: goRight ? r2x + cardW + 4 : r2x - 4, y: r2y + cardH / 2 };
        p1 = { x: p0.x + sideOffset, y: p0.y };
        p2 = { x: p3.x + sideOffset, y: p3.y };
      } else if (dx >= 0) {
        p0 = { x: r1x + cardW, y: r1y + cardH / 2 };
        p3 = { x: r2x - 4, y: r2y + cardH / 2 };
        const span = Math.max(36, Math.abs(p3.x - p0.x) * 0.45);
        p1 = { x: p0.x + span, y: p0.y };
        p2 = { x: p3.x - span, y: p3.y };
      } else {
        p0 = { x: r1x, y: r1y + cardH / 2 };
        p3 = { x: r2x + cardW + 4, y: r2y + cardH / 2 };
        const span = Math.max(36, Math.abs(p3.x - p0.x) * 0.45);
        p1 = { x: p0.x - span, y: p0.y };
        p2 = { x: p3.x + span, y: p3.y };
      }

      const isPos = edge.sign === 1;
      const color = isPos ? '#e85349' : '#2d82d6';

      // White halo
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      ctx.restore();

      // Main curve
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      if (!isPos) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();
      ctx.restore();

      // Proportional arrowhead
      const prevPt = evalCubicPoint(p0, p1, p2, p3, 0.96);
      const angle = Math.atan2(p3.y - prevPt.y, p3.x - prevPt.x);
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p3.x, p3.y);
      ctx.lineTo(p3.x - 11 * Math.cos(angle - Math.PI / 6), p3.y - 11 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(p3.x - 11 * Math.cos(angle + Math.PI / 6), p3.y - 11 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Midpoint +/- badge
      const mid = evalCubicPoint(p0, p1, p2, p3, 0.5);
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 15px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isPos ? '+' : '−', mid.x, mid.y + 0.5);
      ctx.restore();
    }

    // Draw crisp compact horizontal cards matching workspace
    for (const n of nodes) {
      const factor = getFactor(n.id);
      if (!factor) continue;
      const meta = (CS.CATEGORY_META && CS.CATEGORY_META[factor.category]) || {
        color: '#2563EB',
        tint: '#EFF6FF',
        border: '#93C5FD'
      };
      const cx = n.x + offX;
      const cy = n.y + offY;

      // Soft card shadow
      ctx.save();
      ctx.fillStyle = 'rgba(15, 45, 74, 0.14)';
      roundRect(ctx, cx, cy + 3, cardW, cardH, 12);
      ctx.fill();
      ctx.restore();

      // Card body
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = meta.border || meta.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Left color accent bar
      ctx.save();
      roundRect(ctx, cx + 1, cy + 1, cardW - 2, cardH - 2, 11);
      ctx.clip();
      ctx.fillStyle = meta.color;
      ctx.fillRect(cx, cy, 8, cardH);
      ctx.restore();

      // Full wrapped factor label (never slices mid-word!)
      const rawLabel = (factor.shortName && (factor.shortName[lang] || factor.shortName.en))
        || (factor.name && (factor.name[lang] || factor.name.en))
        || factor.id;
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 12.5px ${bodyFont}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const lines = wrapTextLines(ctx, rawLabel, cardW - 28);
      if (lines.length === 1) {
        ctx.fillText(lines[0], cx + 16, cy + 20);
      } else {
        ctx.font = `700 11.5px ${bodyFont}`;
        ctx.fillText(lines[0], cx + 16, cy + 14);
        ctx.fillText(lines[1], cx + 16, cy + 28);
      }

      // Midline bidirectional energy bar (blue decrease left / baseline center / red increase right)
      const barX = cx + 16;
      const barY = cy + 41;
      const barW = cardW - 32;
      const barH = 8;
      ctx.fillStyle = '#E2E8F0';
      roundRect(ctx, barX, barY, barW, barH, 4);
      ctx.fill();

      const midX = barX + barW / 2;
      const val = Number.isFinite(n.value) ? Math.max(0, Math.min(100, n.value)) : 50;
      const delta = (val - 50) / 50;
      if (delta > 0.02) {
        const fw = Math.max(4, delta * (barW / 2));
        ctx.fillStyle = '#e85349';
        roundRect(ctx, midX, barY, fw, barH, 4);
        ctx.fill();
      } else if (delta < -0.02) {
        const fw = Math.max(4, Math.abs(delta) * (barW / 2));
        ctx.fillStyle = '#2d82d6';
        roundRect(ctx, midX - fw, barY, fw, barH, 4);
        ctx.fill();
      }
      // Center baseline tick
      ctx.fillStyle = '#475569';
      ctx.fillRect(midX - 1, barY - 2, 2, barH + 4);
    }

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'climate-change-model.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('checkPass');

    if (CS.Coach) {
      CS.Coach.setMessage(
        lang === 'zh' ? '已匯出模型圖片 (climate-change-model.png)！' : 'Exported model diagram as climate-change-model.png!',
        'celebrate'
      );
    }
  }

  function getFactorDisplayName(id, lang) {
    const f = getFactor(id);
    return (f && f.name && (f.name[lang] || f.name.en)) || id;
  }

  function handleCheck() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const edges = state.edges || [];
    const correctEdges = [];
    const wrongEdges = [];

    for (const edge of edges) {
      const others = edges.filter((e) => e !== edge);
      const res = CS.Engine.validateLink(edge.from, edge.to, edge.sign, others, lang);
      edge.invalid = !res.ok;
      edge.validationReason = res.ok ? '' : res.reason;
      edge.validationMessage = res.ok ? '' : res.message;
      edge.checkState = res.ok ? 'correct' : 'wrong';
      if (res.ok) correctEdges.push(edge);
      else wrongEdges.push(edge);
    }

    if (CS.Canvas) CS.Canvas.renderArrows();

    const wrongListHtml =
      wrongEdges.length > 0
        ? `<div class="eco-check-list">
            <div class="eco-check-list-title">${lang === 'zh' ? '需要修正的連結：' : 'Links to Fix:'}</div>
            ${wrongEdges
              .map((e) => {
                const fromName = getFactorDisplayName(e.from, lang);
                const toName = getFactorDisplayName(e.to, lang);
                const signTxt = e.sign === 1 ? '+' : '−';
                const reason =
                  e.validationMessage ||
                  (lang === 'zh' ? '這兩個因素之間不符合直接因果關係。' : 'Not a direct causal link in the climate model.');
                return `<div class="eco-check-item is-wrong"><strong>${fromName} (${signTxt}) → ${toName}:</strong> ${reason}</div>`;
              })
              .join('')}
          </div>`
        : '';

    const emptyNote =
      edges.length === 0
        ? `<p class="modal-body-text">${
            lang === 'zh'
              ? '畫布上還沒有任何連線！先從卡片拖出箭頭連結兩個因素吧。'
              : 'No links on the board yet! Drag from a card’s + dot to connect two factors.'
          }</p>`
        : '';

    const allOk = edges.length > 0 && wrongEdges.length === 0;
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      if (allOk) CS.Sound.play('checkPass');
      else if (wrongEdges.length > 0) CS.Sound.play('error');
      else CS.Sound.play('checkWarn');
    }
    const summaryMsg = allOk
      ? lang === 'zh'
        ? '太棒了！你建立的所有因果連結都符合氣候科學模型！'
        : 'Awesome! Every causal link on your board matches the climate science model!'
      : '';

    const html = `
      <h2 class="modal-title">${lang === 'zh' ? '檢查結果摘要' : 'Check Results Summary'}</h2>
      <div class="eco-check-pills">
        <span class="eco-check-pill is-ok">✓ ${lang === 'zh' ? '正確' : 'Correct'}: ${correctEdges.length}</span>
        <span class="eco-check-pill is-wrong">! ${lang === 'zh' ? '需修正' : 'Needs Fixing'}: ${wrongEdges.length}</span>
      </div>
      ${emptyNote}
      ${summaryMsg ? `<p class="modal-body-text eco-check-ok-msg">${summaryMsg}</p>` : ''}
      ${wrongListHtml}
      <div class="modal-actions" style="margin-top:14px;">
        <button id="btn-check-close" class="btn btn-primary" type="button">${
          allOk ? (lang === 'zh' ? '太好了！' : 'Awesome!') : (lang === 'zh' ? '繼續修正' : 'Keep Fixing')
        }</button>
      </div>
    `;

    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.innerHTML = `<div class="modal-card eco-check-modal">${html}</div>`;
      overlay.classList.remove('hidden');
      const closeBtn = document.getElementById('btn-check-close');
      const close = () => {
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
      };
      if (closeBtn) closeBtn.addEventListener('click', close);
      overlay.onclick = (ev) => {
        if (ev.target === overlay) close();
      };
    }

    if (CS.Coach) {
      if (allOk) {
        CS.Coach.setMessage(
          lang === 'zh' ? `所有 ${correctEdges.length} 條連結都正確！` : `All ${correctEdges.length} link(s) are correct!`,
          'celebrate'
        );
      } else if (wrongEdges.length > 0) {
        CS.Coach.setMessage(
          lang === 'zh'
            ? `有 ${wrongEdges.length} 條連結需要修正（紅色 !），點選箭頭即可修改或刪除。`
            : `${wrongEdges.length} link(s) need fixing (marked !). Tap them to flip or remove.`,
          'oops'
        );
      }
    }
  }

  function renderToolbar() {
    // Side mission/sandbox toolbar removed in favor of HUD Controls & Modals
    return;
  }

  function init(cbs) {
    callbacks = Object.assign({}, callbacks, cbs || {});
  }

  CS.Sandbox = {
    init,
    enterSandbox,
    renderToolbar,
    handleCheck,
    loadPreset,
    saveModel,
    loadModel,
    importModelFile,
    exportCanvasPNG
  };
})(typeof window !== 'undefined' ? window : globalThis);
