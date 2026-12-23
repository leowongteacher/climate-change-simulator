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
      nodes: state.nodes,
      edges: state.edges,
      savedAt: new Date().toISOString()
    };
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SANDBOX_KEY, JSON.stringify(payload));
      }
      renderToolbar();
    if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();
      if (CS.Sound && typeof CS.Sound.play === 'function') CS.Sound.play('checkPass');
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh' ? '模型已儲存到本機瀏覽器！' : 'Model saved locally in your browser!',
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

  function loadModel() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    try {
      const raw = global.localStorage && global.localStorage.getItem(SANDBOX_KEY);
      if (!raw) {
        if (CS.Coach) {
          CS.Coach.setMessage(
            lang === 'zh' ? '找不到已儲存的模型。' : 'No saved sandbox model found yet.',
            'thinking'
          );
        }
        return;
      }

      const parsed = JSON.parse(raw);
      if (CS.Charts) CS.Charts.pause();

      state.mode = 'sandbox';
      state.activeMissionId = null;
      state.allowedFactorIds = (CS.FACTORS || []).map((f) => f.id);
      state.ghostSlots = null;
      state.nodes = {};
      state.edges = [];
      state.pendingSourceId = null;

      if (parsed.nodes && typeof parsed.nodes === 'object') {
        for (const [id, n] of Object.entries(parsed.nodes)) {
          if (!getFactor(id)) continue;
          const initVal = Number.isFinite(n.initial) ? n.initial : 50;
          state.nodes[id] = {
            id,
            x: Number(n.x) || 60,
            y: Number(n.y) || 60,
            initial: initVal,
            value: initVal
          };
        }
      }

      if (Array.isArray(parsed.edges)) {
        for (const e of parsed.edges) {
          if (!state.nodes[e.from] || !state.nodes[e.to]) continue;
          const check = CS.Engine.validateLink(e.from, e.to, e.sign, state.edges, lang);
          if (check.ok) {
            state.edges.push({ from: e.from, to: e.to, sign: e.sign });
          }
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
        CS.Coach.setMessage(
          lang === 'zh' ? '已載入先前儲存的模型！' : 'Saved model restored onto the canvas!',
          'happy'
        );
      }
    } catch (err) {
      if (CS.Coach) {
        CS.Coach.setMessage(
          lang === 'zh' ? '載入模型時發生錯誤。' : 'Failed to load saved model.',
          'oops'
        );
      }
    }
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

  function doExportCanvasPNG() {
    const displayFont = '"Fredoka", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const bodyFont = '"Nunito Sans", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 860;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background + dot grid
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#CBD5E1';
    for (let gx = 20; gx < canvas.width; gx += 24) {
      for (let gy = 68; gy < canvas.height; gy += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Header
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, 56);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(canvas.width, 56);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 20px ${displayFont}`;
    ctx.fillText(
      lang === 'zh'
        ? '氣候變化模擬器 — 學生因果模型'
        : 'Climate Change Simulator — Student Model',
      24,
      35
    );

    const nodes = Object.values(state.nodes || {});
    let minX = Infinity;
    let minY = Infinity;
    let maxX = 0;
    let maxY = 0;
    for (const n of nodes) {
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x > maxX) maxX = n.x;
      if (n.y > maxY) maxY = n.y;
    }
    const offX = Number.isFinite(minX) ? Math.max(24, 40 - minX) : 40;
    const offY = Number.isFinite(minY) ? Math.max(76, 80 - minY) : 80;

    const neededW = Math.max(1200, (Number.isFinite(maxX) ? maxX + offX + 260 : 1200));
    const neededH = Math.max(860, (Number.isFinite(maxY) ? maxY + offY + 220 : 860));
    if (neededW !== canvas.width || neededH !== canvas.height) {
      canvas.width = neededW;
      canvas.height = neededH;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#CBD5E1';
      for (let gx = 20; gx < canvas.width; gx += 24) {
        for (let gy = 68; gy < canvas.height; gy += 24) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, 56);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 56);
      ctx.lineTo(canvas.width, 56);
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = `700 20px ${displayFont}`;
      ctx.fillText(
        lang === 'zh'
          ? '氣候變化模擬器 — 學生因果模型'
          : 'Climate Change Simulator — Student Model',
        24,
        35
      );
    }

    const cardW = 196;
    const cardH = 120;

    // Draw edges
    for (const edge of state.edges || []) {
      const fromN = state.nodes[edge.from];
      const toN = state.nodes[edge.to];
      if (!fromN || !toN) continue;

      const x1 = fromN.x + offX + cardW / 2;
      const y1 = fromN.y + offY + cardH / 2;
      const x2 = toN.x + offX + cardW / 2;
      const y2 = toN.y + offY + cardH / 2;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const sx = x1 + ux * 68;
      const sy = y1 + uy * 48;
      const ex = x2 - ux * 74;
      const ey = y2 - uy * 54;
      const isPos = edge.sign === 1;
      const color = isPos ? '#e85349' : '#2d82d6';

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      if (!isPos) ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.restore();

      // Arrowhead
      const angle = Math.atan2(ey - sy, ex - sx);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 12 * Math.cos(angle - Math.PI / 6), ey - 12 * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(ex - 12 * Math.cos(angle + Math.PI / 6), ey - 12 * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fill();

      // Midpoint badge
      const mx = (sx + ex) / 2;
      const my = (sy + ey) / 2;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mx, my, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 16px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isPos ? '+' : '−', mx, my + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    // Draw cards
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

      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = meta.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = meta.tint;
      roundRect(ctx, cx + 1, cy + 1, cardW - 2, 36, 9);
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.font = `700 14px ${bodyFont}`;
      const label = (factor.name && (factor.name[lang] || factor.name.en)) || factor.id;
      ctx.fillText(label.slice(0, 22), cx + 10, cy + 23);

      ctx.fillStyle = '#475569';
      ctx.font = `600 13px ${bodyFont}`;
      const setLbl = typeof CS.formatLevel === 'function' ? CS.formatLevel(n.initial, lang) : 'Normal';
      const liveLbl = typeof CS.formatLevel === 'function' ? CS.formatLevel(n.value, lang) : 'Normal';
      ctx.fillText(`${setLbl} → ${liveLbl}`, cx + 10, cy + 62);

      // Progress bar
      ctx.fillStyle = '#E2E8F0';
      roundRect(ctx, cx + 10, cy + 80, cardW - 20, 12, 6);
      ctx.fill();
      const pct = Math.max(0, Math.min(1, n.value / 100));
      ctx.fillStyle = meta.color;
      roundRect(ctx, cx + 10, cy + 80, Math.max(8, (cardW - 20) * pct), 12, 6);
      ctx.fill();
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
    exportCanvasPNG
  };
})(typeof window !== 'undefined' ? window : globalThis);
