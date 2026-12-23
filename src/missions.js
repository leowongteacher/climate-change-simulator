(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});
  const PROGRESS_KEY = 'climateSim_progress_v1';

  let callbacks = {
    getState: () => ({}),
    onEnterSandbox: () => {},
    onGoHome: () => {}
  };

  let progress = loadStoredProgress();

  function defaultProgress() {
    return {
      unlocked: 1,
      stars: { m1: 0, m2: 0, m3: 0, m4: 0 },
      scores: { m1: 0, m2: 0, m3: 0, m4: 0 },
      partScores: { m1_model: 0, m2_model: 0, m2_quiz: 0, m3_model: 0, m3_pred: 0, m4_model: 0, m4_rescue: 0 },
      lockedParts: {
        m1_model: false,
        m2_model: false,
        m2_quiz: false,
        m3_model: false,
        m3_pred: false,
        m4_model: false,
        m4_rescue: false
      },
      stageMeta: {
        m1: { hints: 0, wrongs: 0, completedAt: '' },
        m2: { hints: 0, wrongs: 0, completedAt: '' },
        m3: { hints: 0, wrongs: 0, completedAt: '' },
        m4: { hints: 0, wrongs: 0, completedAt: '' }
      },
      inquiryLog: { hypothesis: '', testedPlans: [], reasoningPassed: false },
      teacherDemoUnlock: false
    };
  }

  function loadStoredProgress() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return defaultProgress();
      const parsed = JSON.parse(raw);
      const def = defaultProgress();
      const stars = Object.assign(def.stars, parsed.stars || {});
      const scores = Object.assign(def.scores, parsed.scores || {});
      const partScores = Object.assign(def.partScores, parsed.partScores || {});
      const lockedParts = Object.assign(def.lockedParts, parsed.lockedParts || {});

      // Reconcile legacy saves where stars were recorded before numeric scores existed
      let reconciled = false;
      const hasLegacyScoresMissing = !parsed.scores || typeof parsed.scores !== 'object';
      ['m1', 'm2', 'm3', 'm4'].forEach((id) => {
        const starVal = Number(stars[id]) || 0;
        const scoreVal = Number(scores[id]) || 0;
        const isLocked = Boolean(
          lockedParts[`${id}_model`] ||
            (id === 'm2' && lockedParts.m2_quiz) ||
            (id === 'm3' && lockedParts.m3_pred) ||
            (id === 'm4' && lockedParts.m4_rescue)
        );
        const explicitScoreMissing =
          hasLegacyScoresMissing || typeof parsed.scores[id] !== 'number';
        if (starVal > 0 && scoreVal === 0 && !isLocked && explicitScoreMissing) {
          scores[id] = starVal >= 3 ? 100 : starVal === 2 ? 80 : 60;
          reconciled = true;
        } else if (starVal > 0 && scoreVal === 0 && !isLocked && (Number(partScores[`${id}_model`]) || 0) === 0) {
          // Safeguard against inconsistent saved state (e.g. 3/3 Stars with 0/100 score without reveal-answer lock)
          scores[id] = starVal >= 3 ? 100 : starVal === 2 ? 80 : 60;
          reconciled = true;
        }
      });

      const stageMeta = def.stageMeta;
      if (parsed.stageMeta && typeof parsed.stageMeta === 'object') {
        ['m1', 'm2', 'm3', 'm4'].forEach((id) => {
          if (parsed.stageMeta[id] && typeof parsed.stageMeta[id] === 'object') {
            stageMeta[id] = Object.assign(stageMeta[id], parsed.stageMeta[id]);
          }
        });
      }
      const inquiryLog = Object.assign(def.inquiryLog, parsed.inquiryLog || {});
      if (!Array.isArray(inquiryLog.testedPlans)) inquiryLog.testedPlans = [];

      const loaded = {
        unlocked: Math.max(1, Math.min(5, Number(parsed.unlocked) || 1)),
        stars,
        scores,
        partScores,
        lockedParts,
        stageMeta,
        inquiryLog,
        teacherDemoUnlock: Boolean(parsed.teacherDemoUnlock)
      };
      if (reconciled && global.localStorage) {
        try {
          global.localStorage.setItem(PROGRESS_KEY, JSON.stringify(loaded));
        } catch (err) {
          // ignore storage quota errors
        }
      }
      return loaded;
    } catch (err) {
      return defaultProgress();
    }
  }

  function saveProgress() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      }
    } catch (err) {
      // ignore storage quota errors
    }
  }

  function getProgress() {
    return progress;
  }

  function getMission(missionId) {
    return (CS.MISSIONS || []).find((m) => m.id === missionId) || null;
  }

  function computeStars(hintClicks, wrongAttempts, extra) {
    // Support encouraging 3-star milestone rubric when options object is passed:
    //   Star 1: Mission Complete (completing required links)
    //   Star 2: Smart Detective (no Show Answer & <= 2 hints)
    //   Star 3: Quiz Master (answered the stage question/challenge correctly)
    if (extra && typeof extra === 'object') {
      let s = 1; // Star 1: completed the stage causal model
      if (!extra.usedAnswer && (hintClicks || 0) <= 2) s += 1; // Star 2: independent detective
      if (extra.quizPassed) s += 1; // Star 3: answered the checkpoint/challenge correctly
      return s;
    }
    if (hintClicks === 0 && wrongAttempts <= 1) return 3;
    if (hintClicks <= 1 && wrongAttempts <= 3) return 2;
    return 1;
  }

  function countCompletedLinks(mission, edges) {
    if (!mission || !Array.isArray(mission.requiredEdges)) return 0;
    return mission.requiredEdges.filter((req) =>
      edges.some((e) => e.from === req.from && e.to === req.to && e.sign === req.sign)
    ).length;
  }

  function getTotalScore() {
    const s = progress.scores || {};
    return (Number(s.m1) || 0) + (Number(s.m2) || 0) + (Number(s.m3) || 0) + (Number(s.m4) || 0);
  }

  function updateScoreBadge() {
    const badge = document.getElementById('score-badge');
    if (!badge) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const totalStars = ['m1', 'm2', 'm3', 'm4'].reduce((acc, id) => acc + (Number(progress.stars && progress.stars[id]) || 0), 0);
    badge.textContent = lang === 'zh' ? `星數: ${totalStars}/12 ★` : `Stars: ${totalStars}/12 ★`;
  }

  function getEffectiveUnlocked() {
    return progress.teacherDemoUnlock ? 5 : (progress.unlocked || 1);
  }

  function setTeacherDemoUnlock(enabled) {
    progress.teacherDemoUnlock = Boolean(enabled);
    saveProgress();
    renderStageNav();
  }

  function resetAllStudentProgress() {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(PROGRESS_KEY);
        global.localStorage.removeItem('climateSim_sandbox_v1');
        global.localStorage.removeItem('cda_field_guide_seen');
        global.localStorage.removeItem('cda_student_info_v1');
      }
      if (global.sessionStorage) {
        global.sessionStorage.removeItem('cda_field_guide_seen');
      }
    } catch (err) {
      // ignore storage errors
    }
    progress = defaultProgress();
    updateScoreBadge();
    renderStageNav();
  }

  function renderStageNav() {
    const nav = document.getElementById('stage-nav');
    if (!nav) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const stageWord = (CS.I18N && CS.I18N[lang] && CS.I18N[lang].stageLabel) || 'Stage';
    const missions = CS.MISSIONS || [];
    const effectiveUnlocked = getEffectiveUnlocked();

    nav.innerHTML = '';
    for (const m of missions) {
      const isUnlocked = m.number <= effectiveUnlocked;
      const isActive = state.mode === 'mission' && state.activeMissionId === m.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-nav-btn${isActive ? ' is-active' : ''}${isUnlocked ? '' : ' is-locked'}`;
      btn.disabled = !isUnlocked;
      btn.setAttribute('aria-current', isActive ? 'step' : 'false');
      if (isUnlocked) {
        const starBadge = isActive
          ? `<span class="stage-active-star" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 2.2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" fill="#ffdb5c" stroke="#b87114" stroke-width="2" stroke-linejoin="round"/></svg></span>`
          : '';
        btn.innerHTML = `<span class="stage-nav-label">${stageWord} ${m.number}</span>${starBadge}`;
      } else {
        btn.textContent = `🔒 ${m.number}`;
      }
      btn.addEventListener('click', () => {
        if (isUnlocked) {
          playSfx('uiClick');
          if (CS.App && typeof CS.App.showWorkspace === 'function') {
            CS.App.showWorkspace();
          }
          loadMission(m.id);
        }
      });
      nav.appendChild(btn);
    }

    const reportBtn = document.createElement('button');
    reportBtn.type = 'button';
    reportBtn.id = 'btn-nav-report';
    const reportActive = state.mode === 'report';
    reportBtn.className = `stage-nav-btn stage-nav-report${reportActive ? ' is-active' : ''}`;
    reportBtn.setAttribute('aria-current', reportActive ? 'step' : 'false');
    reportBtn.textContent = lang === 'zh' ? '成績表' : 'Report Card';
    reportBtn.addEventListener('click', () => {
      playSfx('uiClick');
      if (CS.App && typeof CS.App.openReportCardModal === 'function') {
        CS.App.openReportCardModal();
      }
    });
    nav.appendChild(reportBtn);

    const sbBtn = document.createElement('button');
    sbBtn.type = 'button';
    const sbActive = state.mode === 'sandbox';
    sbBtn.className = `stage-nav-btn${sbActive ? ' is-active' : ''}`;
    sbBtn.setAttribute('aria-current', sbActive ? 'step' : 'false');
    sbBtn.textContent = lang === 'zh' ? '沙盒' : 'Sandbox';
    sbBtn.addEventListener('click', () => {
      playSfx('uiClick');
      callbacks.onEnterSandbox();
    });
    nav.appendChild(sbBtn);
  }

  function updateProgressBar() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const progressWrap = document.getElementById('progress-wrap');
    const progressText = document.getElementById('progress-text');
    const progressFill = document.getElementById('progress-fill');
    const titleEl = document.getElementById('mission-title');
    const showAnsBtn = document.getElementById('btn-show-answer');

    updateScoreBadge();
    renderStageNav();

    if (state.mode === 'sandbox') {
      if (titleEl) {
        titleEl.textContent =
          (CS.I18N && CS.I18N[lang] && CS.I18N[lang].sandboxTitle) || 'Free Explore (Sandbox)';
      }
      if (progressWrap) progressWrap.classList.add('is-slot-hidden');
      if (showAnsBtn) showAnsBtn.classList.add('is-slot-hidden');
      return;
    }

    if (progressWrap) progressWrap.classList.remove('is-slot-hidden');
    if (showAnsBtn) showAnsBtn.classList.remove('is-slot-hidden');
    const mission = getMission(state.activeMissionId);
    if (!mission) return;

    const stageWord = (CS.I18N && CS.I18N[lang] && CS.I18N[lang].stageLabel) || 'Stage';
    if (titleEl) {
      const mName = (mission.title && (mission.title[lang] || mission.title.en)) || mission.id;
      titleEl.textContent = `${stageWord} ${mission.number} · ${mName}`;
    }

    const total = mission.requiredEdges.length;
    const done = countCompletedLinks(mission, state.edges || []);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const label = (CS.I18N && CS.I18N[lang] && CS.I18N[lang].linksLabel) || 'Links';

    if (progressText) progressText.textContent = `${done}/${total}`;
    if (progressFill) progressFill.style.width = `${pct}%`;
    maybeAutoCheck();
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function getFactorDisplayName(id, lang) {
    const f = (CS.FACTORS || []).find((x) => x.id === id);
    return (f && f.name && (f.name[lang] || f.name.en)) || id;
  }

  function renderMissionExtra() {
    // Old side Mission Goal bar removed in favor of Mission Goal Modal & Pip top strip
    return;
  }

  function openMissionGoalModal(mission) {
    if (!mission) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const isZh = lang === 'zh';
    const stageWord = (CS.I18N && CS.I18N[lang] && CS.I18N[lang].stageLabel) || 'Stage';
    const mName = (mission.title && (mission.title[lang] || mission.title.en)) || mission.id;
    const goalText = (mission.goal && (mission.goal[lang] || mission.goal.en)) || '';
    const curStars = Number(progress.stars && progress.stars[mission.id]) || 0;
    const curScore = Number(progress.scores && progress.scores[mission.id]) || 0;
    const starHtml = `<span class="eco-star-display">${'★'.repeat(curStars)}<span class="eco-star-empty">${'☆'.repeat(3 - curStars)}</span></span>`;

    openModal(`
      <div class="eco-goal-modal-head">${stageWord} ${mission.number}</div>
      <h2 class="modal-title">${mName}</h2>
      <p class="modal-body-text">${goalText}</p>
      <div class="eco-current-stage-stars">
        <div class="eco-current-stage-label">${isZh ? '目前關卡紀錄' : 'Current Stage Progress'}</div>
        <div class="eco-current-stage-row">
          ${starHtml}
          <strong>${curStars}/3 ${isZh ? '星' : 'Stars'}</strong>
        </div>
      </div>
      <div class="eco-star-rules">
        <div class="eco-star-rules-title">${isZh ? '如何獲得 3 顆星？（每項各 1 星）' : 'How to Earn All 3 Stars (1 Star Each)'}</div>
        <div class="eco-star-rule-row"><span class="eco-star-display">★</span><span>${isZh ? '<strong>完成任務</strong>：完成所有必要因果連線' : '<strong>Mission Complete</strong>: finish required causal links'}</span></div>
        <div class="eco-star-rule-row"><span class="eco-star-display">★</span><span>${isZh ? '<strong>獨立思考</strong>：未使用查看答案，且提示 ≤ 2 次' : '<strong>Smart Detective</strong>: no Show Answer &amp; ≤ 2 hints'}</span></div>
        <div class="eco-star-rule-row"><span class="eco-star-display">★</span><span>${isZh ? '<strong>成功答題</strong>：答對該關科學檢查／挑戰問題' : '<strong>Quiz Master</strong>: answer the stage question correctly'}</span></div>
      </div>
      <div class="modal-actions" style="margin-top:16px;">
        <button id="btn-start-mission-goal" class="btn btn-primary eco-goal-start-btn" type="button">${isZh ? '開始任務！' : 'Start Mission!'}</button>
      </div>
    `);

    const startBtn = document.getElementById('btn-start-mission-goal');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        playSfx('missionStart');
        closeModal();
      });
    }
  }

  function loadMission(missionId, opts) {
    const mission = getMission(missionId) || (CS.MISSIONS && CS.MISSIONS[0]);
    if (!mission) return;
    const state = callbacks.getState();
    const lang = state.lang || 'en';

    if (CS.Charts) CS.Charts.pause();

    state.mode = 'mission';
    state.activeMissionId = mission.id;
    state.allowedFactorIds = mission.allowedFactors.slice();
    state.shuffledDeckOrder = shuffleArray(mission.allowedFactors.slice());
    state.ghostSlots = mission.ghostSlots ? mission.ghostSlots.map((s) => ({ ...s })) : null;
    state.sandboxRan = false;
    state.nodes = {};
    state.edges = [];
    state.pendingSourceId = null;
    state.hintClicks = 0;
    state.totalHintsUsed = 0;
    state.wrongAttempts = 0;
    state.autoCheckedMission = false;

    if (CS.Canvas) {
      if (typeof CS.Canvas.closeAllPopovers === 'function') CS.Canvas.closeAllPopovers();
      else CS.Canvas.closePopover();
      if (typeof CS.Canvas.setDeckTab === 'function') CS.Canvas.setDeckTab('All');
      CS.Canvas.renderAll();
    }
    if (CS.Charts) {
      CS.Charts.resetSim();
    }
    updateProgressBar();
    renderMissionExtra();
    if (CS.App && CS.App.updateTopBarLabels) CS.App.updateTopBarLabels();

    if (CS.Coach) {
      const goal = (mission.goal && (mission.goal[lang] || mission.goal.en)) || '';
      CS.Coach.setMessage(goal, 'happy', '', { collapse: true });
    }

    if (!opts || opts.showGoalModal !== false) {
      openMissionGoalModal(mission);
    }
  }

  function handleHint() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const mission = state.mode === 'mission' ? getMission(state.activeMissionId) : null;
    state.hintClicks = (state.hintClicks || 0) + 1;
    state.totalHintsUsed = (state.totalHintsUsed || 0) + 1;

    const placedIds = Object.keys(state.nodes || {});
    const hint = CS.Engine.getProgressiveHint(mission, placedIds, state.edges || [], state.hintClicks, lang);

    const badge =
      hint.level === 1
        ? lang === 'zh'
          ? '提示 1/2 — 再按一次查看更詳細提示'
          : 'Hint 1/2 — tap Hint again for a stronger clue'
        : hint.level === 2
        ? lang === 'zh'
          ? '提示 2/2'
          : 'Hint 2/2'
        : '';

    if (CS.Coach) {
      CS.Coach.setMessage(hint.message, hint.level === 0 ? 'happy' : 'thinking', badge);
    }
    if (hint.revealAnswer && hint.highlightIds && CS.Canvas) {
      CS.Canvas.pulseNodes(hint.highlightIds);
    }

    if (mission) {
      openModal(`
        <h2 class="modal-title">${lang === 'zh' ? '偵探提示' : 'Detective Hint'}</h2>
        ${badge ? `<div class="eco-goal-modal-head">${badge}</div>` : ''}
        <p class="modal-body-text">${hint.message}</p>
        <div class="modal-actions eco-hint-modal-actions">
          <button id="btn-hint-show-answer" class="btn eco-mini-muted" type="button">${lang === 'zh' ? '顯示答案' : 'Show Answer'}</button>
          <button id="btn-hint-goal" class="btn btn-secondary" type="button">${lang === 'zh' ? '查看任務目標' : 'Mission Goal'}</button>
          <button id="btn-hint-close" class="btn btn-primary" type="button">${lang === 'zh' ? '繼續解謎' : 'Keep Exploring'}</button>
        </div>
      `);
      const saBtn = document.getElementById('btn-hint-show-answer');
      const gBtn = document.getElementById('btn-hint-goal');
      const cBtn = document.getElementById('btn-hint-close');
      if (saBtn) saBtn.addEventListener('click', () => handleShowAnswer());
      if (gBtn) gBtn.addEventListener('click', () => openMissionGoalModal(mission));
      if (cBtn) cBtn.addEventListener('click', closeModal);
    }
  }

  function maybeAutoCheck() {
    const state = callbacks.getState();
    if (state.mode !== 'mission' || state.autoCheckedMission) return;
    const mission = getMission(state.activeMissionId);
    if (!mission) return;
    const edges = state.edges || [];
    const done = countCompletedLinks(mission, edges);
    const total = mission.requiredEdges.length;
    const invalidCount = edges.filter((e) => e.invalid).length;
    if (total > 0 && done >= total && invalidCount === 0 && edges.length === done) {
      state.autoCheckedMission = true;
      setTimeout(() => {
        if (callbacks.getState().mode === 'mission' && callbacks.getState().activeMissionId === mission.id) {
          handleCheck();
        }
      }, 450);
    }
  }

  function handleReset() {
    const state = callbacks.getState();
    if (state.mode === 'mission' && state.activeMissionId) {
      loadMission(state.activeMissionId);
    }
  }

  function playSfx(name) {
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      CS.Sound.play(name);
    }
  }

  function launchCelebrationFx(isGrand) {
    const fx = document.getElementById('celebration-fx');
    if (fx) {
      const colors = ['#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6', '#EF4444'];
      fx.innerHTML = '';
      for (let i = 0; i < 36; i += 1) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.left = `${(i * 2.8 + (i % 5) * 2) % 98}%`;
        piece.style.backgroundColor = colors[i % colors.length];
        piece.style.animationDelay = `${(i % 7) * 0.08}s`;
        piece.textContent = i % 3 === 0 ? '★' : '';
        fx.appendChild(piece);
      }
      fx.classList.remove('hidden');
      setTimeout(() => {
        fx.classList.add('hidden');
        fx.innerHTML = '';
      }, 2600);
    }

    document.querySelectorAll('.node-card').forEach((card) => {
      card.classList.add('celebrate-glow');
      setTimeout(() => card.classList.remove('celebrate-glow'), 2000);
    });

    playSfx(isGrand ? 'grandCelebrate' : 'celebrate');
  }

  function revealModelAnswer(mission) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const partKey = `${mission.id}_model`;
    progress.lockedParts[partKey] = true;
    saveProgress();

    for (const fid of mission.allowedFactors) {
      if (!state.nodes[fid] && CS.Canvas) {
        CS.Canvas.addFactorToCanvas(fid);
      }
    }

    for (const req of mission.requiredEdges) {
      const idx = state.edges.findIndex((e) => e.from === req.from && e.to === req.to);
      if (idx >= 0) {
        state.edges[idx].sign = req.sign;
        state.edges[idx].invalid = false;
        state.edges[idx].validationReason = '';
        state.edges[idx].validationMessage = '';
        state.edges[idx].checkState = 'correct';
      } else {
        state.edges.push({
          from: req.from,
          to: req.to,
          sign: req.sign,
          invalid: false,
          validationReason: '',
          validationMessage: '',
          checkState: 'correct'
        });
      }
    }

    if (CS.Canvas) CS.Canvas.renderAll();
    if (CS.Charts) CS.Charts.renderAll();
    updateProgressBar();

    const lockBadge = lang === 'zh' ? '🔒 本部分分數已鎖定' : '🔒 Score Locked';
    const msg =
      lang === 'zh'
        ? '已為你顯示正確的因果箭頭！試試拉動滑桿或按「運行」，觀察科學系統的變化吧。'
        : 'Answer revealed! Try dragging sliders or pressing Run to explore how the system responds.';
    if (CS.Coach) CS.Coach.setMessage(msg, 'thinking', lockBadge);
  }

  function handleShowAnswer() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    if (state.mode !== 'mission') return;
    const mission = getMission(state.activeMissionId);
    if (!mission) return;

    const partKey = `${mission.id}_model`;
    if (progress.lockedParts[partKey]) {
      revealModelAnswer(mission);
      return;
    }

    const title = lang === 'zh' ? '確定要查看答案嗎？' : 'Show Answer?';
    const warn =
      lang === 'zh'
        ? '查看答案後系統會自動完成因果連結，但此部分的分數將會永久鎖定，不能再增加！'
        : 'Viewing the answer will reveal all links, and your score for this part will be locked permanently!';
    const confirmTxt = lang === 'zh' ? '🔑 確定查看（鎖定分數）' : '🔑 Reveal Answer (Lock Score)';
    const cancelTxt = lang === 'zh' ? '先自己試試' : 'Keep Trying';

    openModal(`
      <h2 class="modal-title">${title}</h2>
      <p class="modal-body-text">${warn}</p>
      <div class="modal-actions">
        <button id="btn-confirm-answer" class="btn btn-danger" type="button">${confirmTxt}</button>
        <button id="btn-cancel-answer" class="btn btn-ghost" type="button">${cancelTxt}</button>
      </div>
    `);

    const cBtn = document.getElementById('btn-confirm-answer');
    const xBtn = document.getElementById('btn-cancel-answer');
    if (xBtn) xBtn.addEventListener('click', closeModal);
    if (cBtn) {
      cBtn.addEventListener('click', () => {
        closeModal();
        revealModelAnswer(mission);
      });
    }
  }

  function handleCheck() {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    if (state.mode !== 'mission') return;
    const mission = getMission(state.activeMissionId);
    if (!mission) return;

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

    const missingEdges = (mission.requiredEdges || []).filter(
      (req) => !edges.some((e) => e.from === req.from && e.to === req.to && e.sign === req.sign)
    );

    if (wrongEdges.length > 0) {
      state.wrongAttempts = (state.wrongAttempts || 0) + 1;
    }

    if (CS.Canvas) CS.Canvas.renderArrows();

    const isPerfect = wrongEdges.length === 0 && missingEdges.length === 0;
    if (isPerfect) playSfx('checkPass');
    else if (wrongEdges.length > 0) playSfx('error');
    else playSfx('checkWarn');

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

    const missingHtml =
      missingEdges.length > 0
        ? `<div class="eco-check-list">
            <div class="eco-check-list-title">${
              lang === 'zh' ? `尚缺 ${missingEdges.length} 條必要連結：` : `${missingEdges.length} Missing Required Link(s):`
            }</div>
            <div class="eco-check-item is-missing">${
              lang === 'zh'
                ? '試試檢查卡片或使用「提示」按鈕找出下一步！'
                : 'Try checking your cards on the board or tap Hint for a clue!'
            }</div>
          </div>`
        : '';

    openModal(`
      <h2 class="modal-title">${lang === 'zh' ? '檢查結果摘要' : 'Check Results Summary'}</h2>
      <div class="eco-check-pills">
        <span class="eco-check-pill is-ok">✓ ${lang === 'zh' ? '正確' : 'Correct'}: ${correctEdges.length}</span>
        <span class="eco-check-pill is-wrong">! ${lang === 'zh' ? '需修正' : 'Needs Fixing'}: ${wrongEdges.length}</span>
        <span class="eco-check-pill is-missing">${lang === 'zh' ? '尚缺' : 'Missing'}: ${missingEdges.length}</span>
      </div>
      ${
        isPerfect
          ? `<p class="modal-body-text eco-check-ok-msg">${
              lang === 'zh'
                ? '太棒了！所有因果連結都正確無誤，準備進入下一步！'
                : 'Awesome! Every required causal link is spot-on. Ready to continue!'
            }</p>`
          : ''
      }
      ${wrongListHtml}
      ${missingHtml}
      <div class="modal-actions eco-hint-modal-actions">
        ${
          isPerfect
            ? `<button id="btn-check-continue" class="btn btn-primary" type="button">${
                lang === 'zh' ? '繼續 →' : 'Continue →'
              }</button>`
            : `<button id="btn-check-hint" class="btn btn-secondary" type="button">${
                lang === 'zh' ? '提示' : 'Hint'
              }</button>
               <button id="btn-check-keep" class="btn btn-primary" type="button">${
                lang === 'zh' ? '繼續修正' : 'Keep Fixing'
              }</button>`
        }
      </div>
    `);

    const contBtn = document.getElementById('btn-check-continue');
    const keepBtn = document.getElementById('btn-check-keep');
    const hintBtn = document.getElementById('btn-check-hint');

    if (contBtn) {
      contBtn.addEventListener('click', () => {
        closeModal();
        if (mission.quiz) {
          openQuizModal(mission);
        } else if (mission.predictionChallenge) {
          openPredictionModal(mission);
        } else if (mission.rescueChallenge) {
          openRescueModal(mission);
        } else {
          completeMission(mission);
        }
      });
    }
    if (keepBtn) keepBtn.addEventListener('click', closeModal);
    if (hintBtn) hintBtn.addEventListener('click', () => handleHint());

    if (CS.Coach) {
      if (isPerfect) {
        CS.Coach.setMessage(
          lang === 'zh' ? '所有因果連結都正確！按「繼續 →」完成關卡挑戰！' : 'All causal links are correct! Click Continue → to move forward!',
          'celebrate'
        );
      } else {
        CS.Coach.setMessage(
          lang === 'zh'
            ? `正確 ${correctEdges.length} 條、需修正 ${wrongEdges.length} 條、尚缺 ${missingEdges.length} 條。點選 ! 箭頭即可修改。`
            : `${correctEdges.length} correct, ${wrongEdges.length} to fix, ${missingEdges.length} missing. Tap ! arrows to adjust.`,
          wrongEdges.length > 0 ? 'oops' : 'thinking'
        );
      }
    }
  }

  function openModal(html) {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    overlay.innerHTML = `<div class="modal-card">${html}</div>`;
    overlay.classList.remove('hidden');
  }

  function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }

  function openQuizModal(mission) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const q = mission.quiz;
    const qText = q.question[lang] || q.question.en;
    const heading = lang === 'zh' ? '科學思考檢查站' : 'Science Checkpoint Question';

    const optsHtml = q.options
      .map(
        (opt, idx) =>
          `<button type="button" class="btn modal-opt-btn" data-opt-idx="${idx}">${
            opt[lang] || opt.en
          }</button>`
      )
      .join('');

    openModal(`
      <h2 class="modal-title">${heading}</h2>
      <p class="modal-body-text">${qText}</p>
      <div class="modal-options">${optsHtml}</div>
      <div id="quiz-feedback" class="modal-feedback hidden"></div>
      <div class="modal-actions">
        <button id="btn-quiz-answer" class="btn btn-ghost" type="button">${
          lang === 'zh' ? '🔑 查看答案（鎖定此題分數）' : '🔑 Show Answer (Lock Score)'
        }</button>
        <button id="btn-quiz-continue" class="btn btn-primary hidden" type="button">${
          lang === 'zh' ? '查看任務成績' : 'Continue'
        }</button>
        <button id="btn-modal-close" class="btn btn-ghost" type="button">${
          lang === 'zh' ? '關閉' : 'Close'
        }</button>
      </div>
    `);

    const overlay = document.getElementById('modal-overlay');
    const fb = document.getElementById('quiz-feedback');
    const ansBtn = document.getElementById('btn-quiz-answer');
    const contBtn = document.getElementById('btn-quiz-continue');
    const closeBtn = document.getElementById('btn-modal-close');

    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    if (ansBtn) {
      ansBtn.addEventListener('click', () => {
        progress.lockedParts.m2_quiz = true;
        saveProgress();
        updateScoreBadge();
        fb.classList.remove('hidden', 'is-error', 'is-success');
        fb.classList.add('is-info');
        fb.textContent = `🔒 ${
          lang === 'zh' ? '此題分數已鎖定。' : 'Quiz score locked. '
        }${q.explanation[lang] || q.explanation.en}`;
        contBtn.classList.remove('hidden');
        ansBtn.disabled = true;
        overlay.querySelectorAll('.modal-opt-btn').forEach((b, idx) => {
          b.disabled = true;
          if (idx === q.correctIndex) b.classList.add('btn-primary');
        });
      });
    }

    overlay.querySelectorAll('.modal-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.optIdx);
        const isCorrect = idx === q.correctIndex;
        fb.classList.remove('hidden', 'is-error', 'is-success');
        if (isCorrect) {
          playSfx('checkPass');
          fb.classList.add('is-success');
          fb.textContent = q.explanation[lang] || q.explanation.en;
          contBtn.classList.remove('hidden');
          overlay.querySelectorAll('.modal-opt-btn').forEach((b) => {
            b.disabled = true;
          });
        } else {
          playSfx('error');
          state.wrongAttempts = (state.wrongAttempts || 0) + 1;
          fb.classList.add('is-error');
          fb.textContent =
            lang === 'zh'
              ? '再想一想：森林對二氧化碳是正 (+) 還是負 (−) 關係？'
              : 'Not quite! Remember: trees absorb CO₂ (negative − link). Try another answer!';
        }
      });
    });

    if (contBtn) {
      contBtn.addEventListener('click', () => completeMission(mission));
    }
  }

  function openPredictionModal(mission) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const pc = mission.predictionChallenge;
    const heading = lang === 'zh' ? '先預測、後模擬挑戰' : 'Predict-then-Simulate Challenge';
    const qText = pc.question[lang] || pc.question.en;

    const optsHtml = pc.options
      .map(
        (opt) =>
          `<button type="button" class="btn modal-opt-btn" data-pred-id="${opt.id}">${
            opt[lang] || opt.en
          }</button>`
      )
      .join('');

    openModal(`
      <h2 class="modal-title">${heading}</h2>
      <p class="modal-body-text">${qText}</p>
      <div class="modal-options">${optsHtml}</div>
      <div id="pred-result" class="modal-feedback hidden"></div>
      <div class="modal-actions">
        <button id="btn-pred-finish" class="btn btn-primary hidden" type="button">${
          lang === 'zh' ? '完成任務 3' : 'Finish Mission 3'
        }</button>
        <button id="btn-modal-close" class="btn btn-ghost" type="button">${
          lang === 'zh' ? '關閉' : 'Close'
        }</button>
      </div>
    `);

    const overlay = document.getElementById('modal-overlay');
    const resEl = document.getElementById('pred-result');
    const finishBtn = document.getElementById('btn-pred-finish');
    const closeBtn = document.getElementById('btn-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    overlay.querySelectorAll('.modal-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.predId;
        overlay.querySelectorAll('.modal-opt-btn').forEach((b) => {
          b.disabled = true;
        });

        // Lock prediction, set global_temp to 80 and run 20 ticks
        if (state.nodes[pc.driverId]) {
          state.nodes[pc.driverId].initial = pc.driverValue;
          state.nodes[pc.driverId].value = pc.driverValue;
        }
        if (CS.Charts) {
          CS.Charts.step(20);
        }
        if (CS.Canvas) {
          CS.Canvas.updateNodeLiveBars(state.nodes);
        }

        const floodVal = state.nodes[pc.targetId] ? Math.round(state.nodes[pc.targetId].value) : 50;
        const glacierVal = state.nodes.glacier_area ? Math.round(state.nodes.glacier_area.value) : 50;
        const matched = chosen === pc.expectedOutcome;
        btn.dataset.matched = matched ? '1' : '0';
        playSfx(matched ? 'checkPass' : 'checkWarn');

        const floodLvl =
          typeof CS.formatLevel === 'function' ? CS.formatLevel(floodVal, lang) : 'High';
        const glacierLvl =
          typeof CS.formatLevel === 'function' ? CS.formatLevel(glacierVal, lang) : 'Low';

        const chosenLabel = pc.options.find((o) => o.id === chosen);
        const chosenText = chosenLabel ? chosenLabel[lang] || chosenLabel.en : chosen;
        const obsText =
          lang === 'zh'
            ? `上升（洪水頻率變為「${floodLvl}」▲，冰川面積降至「${glacierLvl}」▼）`
            : `Increased (Flood Frequency rose to "${floodLvl}" ▲, Glacier Area fell to "${glacierLvl}" ▼)`;

        resEl.classList.remove('hidden', 'is-error', 'is-success');
        resEl.classList.add(matched ? 'is-success' : 'is-info');
        resEl.innerHTML =
          lang === 'zh'
            ? `<strong>你的預測：</strong>${chosenText}<br><strong>模擬結果：</strong>${obsText}<br><span>${
                matched
                  ? '太棒了！你的科學預測與模擬結果完全一致！'
                  : '觀察到沒有？溫度上升令冰川融化減少 (−)，兩者負負得正，使洪水頻率上升！'
              }</span>`
            : `<strong>Your Prediction:</strong> ${chosenText}<br><strong>Simulation Result:</strong> ${obsText}<br><span>${
                matched
                  ? 'Great job! Your scientific prediction matched the simulation!'
                  : 'Look at the chain: Global Temp ↑ melts Glacier Area ↓ (−), and shrinking glaciers increase Flood Frequency (−)!'
              }</span>`;

        finishBtn.classList.remove('hidden');
      });
    });

    if (finishBtn) {
      finishBtn.addEventListener('click', () => completeMission(mission));
    }
  }

  function openRescueModal(mission) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const isZh = lang === 'zh';
    const targetTemp = (mission.rescueChallenge && mission.rescueChallenge.targetTempMax) || 50;
    const demandCrisis = 95;
    const rescueEdges = [
      { from: 'energy_demand', to: 'fossil_fuel', sign: 1 },
      { from: 'solar_wind', to: 'renewable_capacity', sign: 1 },
      { from: 'renewable_capacity', to: 'fossil_fuel', sign: -1 },
      { from: 'reforestation', to: 'forest_area', sign: 1 },
      { from: 'fossil_fuel', to: 'co2', sign: 1 },
      { from: 'forest_area', to: 'co2', sign: -1 },
      { from: 'co2', to: 'ghg', sign: 1 },
      { from: 'ghg', to: 'global_temp', sign: 1 }
    ];

    function runTrial(solarVal, reforestVal) {
      const nodesMap = {
        energy_demand: { id: 'energy_demand', initial: demandCrisis, value: demandCrisis },
        solar_wind: { id: 'solar_wind', initial: solarVal, value: solarVal },
        reforestation: { id: 'reforestation', initial: reforestVal, value: reforestVal },
        renewable_capacity: { id: 'renewable_capacity', initial: 50, value: 50 },
        fossil_fuel: { id: 'fossil_fuel', initial: 50, value: 50 },
        forest_area: { id: 'forest_area', initial: 50, value: 50 },
        co2: { id: 'co2', initial: 50, value: 50 },
        ghg: { id: 'ghg', initial: 50, value: 50 },
        global_temp: { id: 'global_temp', initial: 50, value: 50 }
      };
      for (let i = 0; i < 24; i += 1) {
        const next = CS.Engine.stepSimulation(nodesMap, rescueEdges, 50, 0.25);
        for (const k of Object.keys(next)) {
          if (k === 'energy_demand' || k === 'solar_wind' || k === 'reforestation') continue;
          nodesMap[k].value = next[k].value;
        }
      }
      return nodesMap;
    }

    function miniBar(val) {
      const v = Math.max(0, Math.min(100, Number(val)));
      const cls = v >= 52.5 ? 'is-pos' : v <= 47.5 ? 'is-neg' : 'is-zero';
      const sym = v >= 66 ? '▲▲' : v >= 52.5 ? '▲' : v <= 34 ? '▼▼' : v <= 47.5 ? '▼' : '•';
      const fill = v >= 50 ? `left:50%;width:${(v - 50).toFixed(1)}%;` : `left:${v.toFixed(1)}%;width:${(50 - v).toFixed(1)}%;`;
      return `<div class="eco-inq-bar"><div class="eco-scale-track"><span class="eco-scale-zero"></span><span class="eco-scale-fill ${cls}" style="${fill}"></span><span class="eco-scale-thumb ${cls}" style="left:${v.toFixed(1)}%;"></span></div><span class="eco-scale-delta ${cls}">${sym}</span></div>`;
    }

    const plans = [
      { id: 'A', label: isZh ? '方案 A：只發展太陽能與風能' : 'Plan A: Solar & Wind Only', solar: 100, tree: 50 },
      { id: 'B', label: isZh ? '方案 B：只推行植樹造林' : 'Plan B: Reforestation Only', solar: 50, tree: 100 },
      { id: 'C', label: isZh ? '方案 C：潔淨能源＋植樹造林雙管齊下' : 'Plan C: Combine BOTH Actions', solar: 100, tree: 100 }
    ];

    let hypothesis = null;
    const tested = {};
    let reasoningCorrect = false;

    const modalHtml = `
      <h2 class="modal-title">${isZh ? '🌍 拯救地球科學探究挑戰' : '🌍 Earth Rescue Inquiry Challenge'}</h2>
      <div class="eco-inq-progress" aria-label="Inquiry Steps">
        <span class="eco-inq-pill is-active" id="inq-pill-1">${isZh ? '1. 假設' : '1. Hypothesis'}</span>
        <span class="eco-inq-pill" id="inq-pill-2">${isZh ? '2. 對照實驗' : '2. Experiment'}</span>
        <span class="eco-inq-pill" id="inq-pill-3">${isZh ? '3. 證據解說' : '3. Explain'}</span>
      </div>

      <div class="eco-inq-section" id="inq-step-1">
        <p class="eco-inq-q">${
          isZh
            ? '地球正因高化石燃料排放而暖化，你預測哪一個方案能降回安全基準以下？'
            : 'Earth is warming from heavy fossil fuel use. Which plan will cool Earth back to safe baseline?'
        }</p>
        <div class="eco-inq-opts" id="inq-hyp-opts">
          ${plans.map((p) => `<button type="button" class="btn eco-inq-opt" data-hyp="${p.id}">${p.label}</button>`).join('')}
        </div>
      </div>

      <div class="eco-inq-section hidden" id="inq-step-2">
        <div class="eco-inq-hyp-chip" id="inq-hyp-chip"></div>
        <p class="eco-inq-sub">${
          isZh
            ? '測試至少 2 個方案（須含 C），比較各指標變化：'
            : 'Run at least 2 trials (incl. Plan C) to compare real results:'
        }</p>
        <div class="eco-inq-trial-btns">
          ${plans.map((p) => `<button type="button" class="btn eco-inq-run-btn" data-run="${p.id}">${isZh ? `測試 ${p.id}` : `Run Plan ${p.id}`}</button>`).join('')}
        </div>
        <div class="eco-inq-table-wrap">
          <table class="eco-inq-table">
            <thead>
              <tr>
                <th>${isZh ? '方案' : 'Plan'}</th>
                <th>${isZh ? '化石燃料' : 'Fossil Fuel'}</th>
                <th>${isZh ? '森林面積' : 'Forests'}</th>
                <th>CO₂</th>
                <th>${isZh ? '全球溫度' : 'Global Temp.'}</th>
                <th>${isZh ? '結果' : 'Result'}</th>
              </tr>
            </thead>
            <tbody id="inq-table-body"></tbody>
          </table>
        </div>
        <div class="modal-actions" style="margin-top:10px;">
          <button id="btn-inq-to-step3" class="btn btn-primary" type="button" disabled>${isZh ? '下一步：科學解說 →' : 'Next: Explain Evidence →'}</button>
        </div>
      </div>

      <div class="eco-inq-section hidden" id="inq-step-3">
        <div class="eco-inq-mini-summary" id="inq-mini-summary"></div>
        <p class="eco-inq-q">${
          isZh
            ? '根據實驗結果，為何方案 C 的降溫效果遠比只做 A 或 B 更顯著？'
            : 'Based on your trials, WHY did Plan C cool Earth better than only A or B?'
        }</p>
        <div class="eco-inq-opts" id="inq-reason-opts">
          <button type="button" class="btn eco-inq-opt" data-ans="0">${
            isZh
              ? '樹木直接發電，完全取代太陽能。'
              : 'Trees directly generate electricity to replace solar.'
          }</button>
          <button type="button" class="btn eco-inq-opt" data-ans="1">${
            isZh
              ? '潔淨能源減少「新排放」CO₂，植樹造林吸收「現有」CO₂，雙管齊下！'
              : 'Clean energy cuts NEW CO₂ emissions while reforestation absorbs EXISTING CO₂!'
          }</button>
          <button type="button" class="btn eco-inq-opt" data-ans="2">${
            isZh
              ? '單靠任何一個行動都能令溫度立刻降到最低。'
              : 'Either single action alone cools Earth just as fast.'
          }</button>
        </div>
        <div id="inq-reason-feedback" class="eco-rescue-status"></div>
        <div class="modal-actions" style="margin-top:10px;">
          <button id="btn-inq-back-2" class="btn btn-ghost" type="button">${isZh ? '← 返回數據表' : '← Back to Table'}</button>
          <button id="btn-rescue-finish" class="btn btn-primary" type="button" disabled>${
            isZh ? '完成拯救地球任務！' : 'Complete Earth Rescue!'
          }</button>
        </div>
      </div>
    `;

    openModal(modalHtml);
    const card = document.querySelector('#modal-overlay .modal-card');
    if (card) card.style.maxWidth = '720px';

    const step1 = document.getElementById('inq-step-1');
    const step2 = document.getElementById('inq-step-2');
    const step3 = document.getElementById('inq-step-3');
    const pill1 = document.getElementById('inq-pill-1');
    const pill2 = document.getElementById('inq-pill-2');
    const pill3 = document.getElementById('inq-pill-3');
    const hypChip = document.getElementById('inq-hyp-chip');
    const tbody = document.getElementById('inq-table-body');
    const miniSum = document.getElementById('inq-mini-summary');
    const toStep3Btn = document.getElementById('btn-inq-to-step3');
    const backStep2Btn = document.getElementById('btn-inq-back-2');
    const reasonFb = document.getElementById('inq-reason-feedback');
    const finishBtn = document.getElementById('btn-rescue-finish');

    function setActiveStep(n) {
      if (step1) step1.classList.toggle('hidden', n !== 1);
      if (step2) step2.classList.toggle('hidden', n !== 2);
      if (step3) step3.classList.toggle('hidden', n !== 3);
      if (pill1) pill1.className = `eco-inq-pill${n === 1 ? ' is-active' : ' is-done'}`;
      if (pill2) pill2.className = `eco-inq-pill${n === 2 ? ' is-active' : n > 2 ? ' is-done' : ''}`;
      if (pill3) pill3.className = `eco-inq-pill${n === 3 ? ' is-active' : ''}`;
    }

    function renderEvidenceTable() {
      if (!tbody) return;
      tbody.innerHTML = plans
        .filter((p) => tested[p.id])
        .map((p) => {
          const sim = tested[p.id];
          const cooled = sim.global_temp.value <= targetTemp;
          const badge = cooled
            ? `<span class="eco-inq-verdict is-safe">${isZh ? '✓ 安全' : '✓ Safe!'}</span>`
            : `<span class="eco-inq-verdict is-warm">${isZh ? '⚠ 偏暖' : '⚠ Warm'}</span>`;
          return `<tr>
            <td><strong>${isZh ? `方案 ${p.id}` : `Plan ${p.id}`}</strong>${hypothesis === p.id ? ' <small>★</small>' : ''}</td>
            <td>${miniBar(sim.fossil_fuel.value)}</td>
            <td>${miniBar(sim.forest_area.value)}</td>
            <td>${miniBar(sim.co2.value)}</td>
            <td>${miniBar(sim.global_temp.value)}</td>
            <td>${badge}</td>
          </tr>`;
        })
        .join('');
    }

    document.querySelectorAll('[data-hyp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hypothesis = btn.dataset.hyp;
        playSfx('place');
        if (hypChip) {
          hypChip.textContent = isZh ? `★ 你的假設：方案 ${hypothesis}` : `★ Your Hypothesis: Plan ${hypothesis}`;
        }
        setActiveStep(2);
      });
    });

    document.querySelectorAll('[data-run]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.run;
        const plan = plans.find((p) => p.id === pid);
        if (!plan) return;
        playSfx('simStart');
        tested[pid] = runTrial(plan.solar, plan.tree);
        btn.classList.add('is-done');
        renderEvidenceTable();
        const count = Object.keys(tested).length;
        if (toStep3Btn) toStep3Btn.disabled = !(count >= 2 && tested.C);
      });
    });

    if (toStep3Btn) {
      toStep3Btn.addEventListener('click', () => {
        if (toStep3Btn.disabled) return;
        if (miniSum) {
          miniSum.innerHTML = plans
            .filter((p) => tested[p.id])
            .map((p) => {
              const safe = tested[p.id].global_temp.value <= targetTemp;
              return `<span class="eco-inq-verdict ${safe ? 'is-safe' : 'is-warm'}">${isZh ? `方案 ${p.id}` : `Plan ${p.id}`}: ${safe ? (isZh ? '✓ 降回安全' : '✓ Safe') : (isZh ? '⚠ 偏暖' : '⚠ Warming')}</span>`;
            })
            .join(' ');
        }
        setActiveStep(3);
      });
    }

    if (backStep2Btn) {
      backStep2Btn.addEventListener('click', () => setActiveStep(2));
    }

    document.querySelectorAll('[data-ans]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ans = Number(btn.dataset.ans);
        document.querySelectorAll('[data-ans]').forEach((b) => b.classList.remove('is-picked', 'is-wrong'));
        if (ans === 1) {
          playSfx('checkPass');
          btn.classList.add('is-picked');
          reasoningCorrect = true;
          const hypNote =
            hypothesis === 'C'
              ? isZh ? '你的假設也完全正確！' : 'Your hypothesis was spot on!'
              : isZh ? '透過實驗，我們用證據更新了原本的假設！' : 'Great science — evidence helped refine your hypothesis!';
          if (reasonFb) {
            reasonFb.className = 'eco-rescue-status is-safe';
            reasonFb.textContent = `✓ ${isZh ? '推論正確！減少排放＋增加吸收雙管齊下最有效。' : 'Spot on! Cutting emissions + absorbing CO₂ works best.'} ${hypNote}`;
          }
          if (finishBtn) finishBtn.disabled = false;
        } else {
          playSfx('error');
          btn.classList.add('is-wrong');
          if (reasonFb) {
            reasonFb.className = 'eco-rescue-status';
            reasonFb.textContent = isZh
              ? '再看看證據表：方案 A 只減少新排放，方案 B 只增加吸收，哪個答案結合了兩者？'
              : 'Look back at your table: Plan A cuts emissions while Plan B absorbs CO₂. Which answer explains both?';
          }
        }
      });
    });

    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        if (reasoningCorrect && !finishBtn.disabled) {
          progress.inquiryLog = {
            hypothesis: hypothesis || 'C',
            testedPlans: Object.keys(tested).sort(),
            reasoningPassed: true
          };
          saveProgress();
          completeMission(mission);
        }
      });
    }
  }

  function completeMission(mission) {
    const state = callbacks.getState();
    const lang = state.lang || 'en';
    const modelPartKey = `${mission.id}_model`;
    const usedAnswer = Boolean(
      progress.lockedParts[modelPartKey] ||
        (mission.id === 'm2' && progress.lockedParts.m2_quiz) ||
        (mission.id === 'm3' && progress.lockedParts.m3_pred) ||
        (mission.id === 'm4' && progress.lockedParts.m4_rescue)
    );
    const quizPassed =
      mission.id === 'm1'
        ? (state.wrongAttempts || 0) <= 2
        : mission.id === 'm2'
        ? !progress.lockedParts.m2_quiz
        : mission.id === 'm3'
        ? !progress.lockedParts.m3_pred
        : !progress.lockedParts.m4_rescue;
    const earned = computeStars(state.totalHintsUsed || 0, state.wrongAttempts || 0, {
      usedAnswer,
      quizPassed
    });

    const maxModel = mission.id === 'm1' ? 100 : 70;
    const penalty = (state.totalHintsUsed || 0) * 10 + (state.wrongAttempts || 0) * 5;
    const modelEarned = Math.max(30, maxModel - penalty);

    if (!progress.lockedParts[modelPartKey]) {
      progress.partScores[modelPartKey] = Math.max(
        progress.partScores[modelPartKey] || 0,
        modelEarned
      );
    }
    if (mission.id === 'm2' && !progress.lockedParts.m2_quiz) {
      progress.partScores.m2_quiz = 30;
    }
    if (mission.id === 'm3' && !progress.lockedParts.m3_pred) {
      progress.partScores.m3_pred = Math.max(progress.partScores.m3_pred || 0, 30);
    }
    if (mission.id === 'm4' && !progress.lockedParts.m4_rescue) {
      progress.partScores.m4_rescue = Math.max(progress.partScores.m4_rescue || 0, 30);
    }

    progress.scores.m1 = progress.partScores.m1_model || 0;
    progress.scores.m2 = (progress.partScores.m2_model || 0) + (progress.partScores.m2_quiz || 0);
    progress.scores.m3 = (progress.partScores.m3_model || 0) + (progress.partScores.m3_pred || 0);
    progress.scores.m4 = (progress.partScores.m4_model || 0) + (progress.partScores.m4_rescue || 0);

    progress.stars[mission.id] = Math.max(progress.stars[mission.id] || 0, earned);
    if (!progress.stageMeta) progress.stageMeta = defaultProgress().stageMeta;
    progress.stageMeta[mission.id] = {
      hints: state.totalHintsUsed || 0,
      wrongs: state.wrongAttempts || 0,
      completedAt: new Date().toISOString()
    };
    if (progress.unlocked < mission.number + 1) {
      progress.unlocked = Math.min(5, mission.number + 1);
    }
    saveProgress();
    updateScoreBadge();
    renderStageNav();
    launchCelebrationFx(mission.id === 'm4');

    const starStr = '★'.repeat(earned) + '☆'.repeat(3 - earned);
    const fact = (mission.scienceFact && (mission.scienceFact[lang] || mission.scienceFact.en)) || '';
    const nextMission = getMission(`m${mission.number + 1}`);
    const missionScore = progress.scores[mission.id] || 0;
    const isLockedAny =
      progress.lockedParts[modelPartKey] ||
      (mission.id === 'm2' && progress.lockedParts.m2_quiz);

    const heading =
      lang === 'zh' ? `🎉 恭喜完成關卡 ${mission.number}！` : `🎉 Stage ${mission.number} Complete!`;
    const factHeading = lang === 'zh' ? '科學小知識' : 'Science Fact';
    const totalStarsAll = ['m1', 'm2', 'm3', 'm4'].reduce((acc, id) => acc + (Number(progress.stars && progress.stars[id]) || 0), 0);
    const scoreLine =
      lang === 'zh'
        ? `獲得星數：<strong>${earned} / 3 ★</strong> · 累積總星數：<strong>${totalStarsAll} / 12 ★</strong>`
        : `Stage Stars: <strong>${earned} / 3 ★</strong> · Total Stars: <strong>${totalStarsAll} / 12 ★</strong>`;
    const nextLabel = nextMission
      ? lang === 'zh'
        ? `前往關卡 ${nextMission.number}`
        : `Next: Stage ${nextMission.number}`
      : lang === 'zh'
      ? '進入自由探索（沙盒模式）'
      : 'Enter Sandbox Mode';

    if (CS.Coach) {
      CS.Coach.setMessage(
        lang === 'zh'
          ? `太出色了！獲得 ${earned} 顆星，累積總星數 ${totalStarsAll} / 12 ★！`
          : `Awesome detective work! Earned ${earned} star(s)! Total: ${totalStarsAll} / 12 ★!`,
        'celebrate'
      );
    }

    const isStage4 = mission.id === 'm4';
    openModal(`
      <h2 class="modal-title">${heading}</h2>
      <div class="modal-stars" aria-label="${earned} of 3 stars">${starStr}</div>
      <div class="modal-score-line">${scoreLine}</div>
      <div class="science-fact-box">
        <strong>${factHeading}:</strong> ${fact}
      </div>
      <div class="modal-actions">
        <button id="btn-stay-explore" class="btn btn-secondary" type="button">${
          lang === 'zh' ? '留在此關探索' : 'Stay & Explore'
        }</button>
        ${isStage4
          ? `<button id="btn-stage4-report" class="btn btn-primary" type="button">${
              lang === 'zh' ? '前往成績表 →' : 'View Report Card →'
            }</button>
            <button id="btn-next-stage" class="btn btn-ghost" type="button">${
              lang === 'zh' ? '進入沙盒' : 'Sandbox'
            }</button>`
          : `<button id="btn-next-stage" class="btn btn-primary" type="button">${nextLabel}</button>
            <button id="btn-modal-home" class="btn btn-ghost" type="button">${
              lang === 'zh' ? '返回主頁' : 'Home'
            }</button>`}
      </div>
    `);

    const stayBtn = document.getElementById('btn-stay-explore');
    if (stayBtn) stayBtn.addEventListener('click', closeModal);
    const s4RepBtn = document.getElementById('btn-stage4-report');
    if (s4RepBtn) {
      s4RepBtn.addEventListener('click', () => {
        playSfx('uiClick');
        closeModal();
        if (CS.App && typeof CS.App.openReportCardModal === 'function') {
          CS.App.openReportCardModal({ fromStage4Complete: true, earned, missionScore, fact });
        }
      });
    }
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.onclick = (ev) => {
        if (ev.target === overlay) closeModal();
      };
    }

    const nextBtn = document.getElementById('btn-next-stage');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        closeModal();
        if (nextMission) {
          loadMission(nextMission.id);
        } else {
          callbacks.onEnterSandbox();
        }
      });
    }

    const homeBtn = document.getElementById('btn-modal-home');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        closeModal();
        callbacks.onGoHome();
      });
    }
  }

  function init(cbs) {
    callbacks = Object.assign({}, callbacks, cbs || {});
  }

  CS.Missions = {
    init,
    getProgress,
    saveProgress,
    getTotalScore,
    getEffectiveUnlocked,
    setTeacherDemoUnlock,
    resetAllStudentProgress,
    loadMission,
    updateProgressBar,
    renderMissionExtra,
    renderStageNav,
    updateScoreBadge,
    handleHint,
    handleShowAnswer,
    handleCheck,
    handleReset,
    closeModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
