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
    importModelFile
  };
})(typeof window !== 'undefined' ? window : globalThis);
