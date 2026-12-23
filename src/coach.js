(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});

  let currentLang = 'en';
  let currentMood = 'happy';
  let currentText = '';
  let currentHintBadge = '';
  let isCollapsed = true;
  let hasUnread = false;
  let animTimer = null;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTipHtml(rawText) {
    const escaped = escapeHtml(rawText);
    return escaped
      .replace(
        /((?:CO₂|CO2|二氧化碳)\s*\(\s*[−-]\s*\))/g,
        '<strong class="tip-cue-neg">$1</strong>'
      )
      .replace(
        /((?:methane|Methane|甲烷)\s*\(\s*\+\s*\))/g,
        '<strong class="tip-cue-pos">$1</strong>'
      )
      .replace(/(?<!">)(\(\s*[−-]\s*\))/g, '<strong class="tip-cue-neg">$1</strong>')
      .replace(/(?<!">)(\(\s*\+\s*\))/g, '<strong class="tip-cue-pos">$1</strong>');
  }

  function prefersReducedMotion() {
    return (
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function playUiSound(key) {
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      CS.Sound.play(key);
    }
  }

  function triggerPipAnim(cls, durationMs) {
    const box = document.getElementById('coach-box');
    if (!box || prefersReducedMotion()) return;
    box.classList.remove('is-pop', 'is-cheering', 'is-shaking');
    if (animTimer) {
      clearTimeout(animTimer);
      animTimer = null;
    }
    void box.offsetWidth;
    box.classList.add(cls);
    animTimer = setTimeout(() => {
      box.classList.remove(cls);
      animTimer = null;
    }, durationMs || 650);
  }

  function spawnPipConfetti() {
    const fxLayer = document.getElementById('coach-fx-layer');
    if (!fxLayer || prefersReducedMotion()) return;
    fxLayer.innerHTML = '';
    const colors = ['#facc15', '#38bdf8', '#4ade80', '#fb7185', '#a78bfa', '#fb923c'];
    const glyphs = ['★', '✦', '●', '◆'];
    const count = 12;
    for (let i = 0; i < count; i += 1) {
      const p = document.createElement('span');
      p.className = 'eco-pip-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const dist = 36 + Math.random() * 28;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist - 10);
      p.style.setProperty('--dx', `${dx}px`);
      p.style.setProperty('--dy', `${dy}px`);
      p.style.color = colors[i % colors.length];
      p.textContent = glyphs[i % glyphs.length];
      fxLayer.appendChild(p);
    }
    setTimeout(() => {
      if (fxLayer) fxLayer.innerHTML = '';
    }, 950);
  }

  function bindEventsOnce() {
    const toggleBtn = document.getElementById('btn-coach-toggle');
    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = 'true';
      toggleBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        playUiSound('uiClick');
        isCollapsed = !isCollapsed;
        if (!isCollapsed) hasUnread = false;
        triggerPipAnim('is-pop', 420);
        render(currentLang);
      });
    }
    const closeBtn = document.getElementById('btn-coach-close');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = 'true';
      closeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        playUiSound('uiClick');
        isCollapsed = true;
        render(currentLang);
      });
    }
  }

  function render(lang) {
    if (lang) currentLang = lang;
    const box = document.getElementById('coach-box');
    if (!box) return;

    const dict = (CS.I18N && (CS.I18N[currentLang] || CS.I18N.en)) || {};
    const msg = currentText || dict.coachWelcome || '';
    const pipSrc =
      (CS.UI_ASSETS && (CS.UI_ASSETS.pipMascot || CS.UI_ASSETS.pipPolarBear)) ||
      'assets/ui/pip-mascot.png';

    const stateAnimClasses = ['is-pop', 'is-cheering', 'is-shaking'].filter((c) =>
      box.classList.contains(c)
    );
    box.className = [
      'coach-box',
      'eco-pip-widget',
      `coach-mood-${currentMood}`,
      isCollapsed ? 'is-collapsed' : 'is-expanded',
      ...stateAnimClasses
    ].join(' ');

    const pipImg = document.getElementById('coach-pip-img');
    if (pipImg && pipImg.getAttribute('src') !== pipSrc) {
      pipImg.setAttribute('src', pipSrc);
    }

    const tipsLabel = document.getElementById('coach-tips-label');
    if (tipsLabel) tipsLabel.textContent = currentLang === 'zh' ? '提示' : 'TIPS';

    const toggleBtn = document.getElementById('btn-coach-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
      toggleBtn.setAttribute(
        'aria-label',
        isCollapsed
          ? currentLang === 'zh'
            ? '展開 Pip 提示'
            : 'Open Pip Tips'
          : currentLang === 'zh'
          ? '收合 Pip 提示'
          : 'Collapse Pip Tips'
      );
    }

    const closeBtn = document.getElementById('btn-coach-close');
    if (closeBtn) {
      closeBtn.setAttribute('aria-label', currentLang === 'zh' ? '收合提示' : 'Collapse Tips');
      closeBtn.setAttribute('title', currentLang === 'zh' ? '收合' : 'Collapse');
    }

    const msgEl = document.getElementById('coach-message');
    if (msgEl) {
      msgEl.innerHTML = formatTipHtml(msg);
    }

    const badgeEl = document.getElementById('coach-hint-badge');
    if (badgeEl) {
      badgeEl.textContent = currentHintBadge || '';
      badgeEl.classList.toggle('hidden', !currentHintBadge);
    }

    const unreadDot = document.getElementById('coach-unread-dot');
    if (unreadDot) {
      unreadDot.classList.toggle('hidden', !(isCollapsed && hasUnread));
    }

    const moodBadge = document.getElementById('coach-mood-badge');
    if (moodBadge) {
      if (currentMood === 'oops' || currentMood === 'thinking') {
        moodBadge.textContent = '?';
        moodBadge.className = 'eco-pip-mood-badge is-oops';
      } else if (currentMood === 'celebrate') {
        moodBadge.textContent = '★';
        moodBadge.className = 'eco-pip-mood-badge is-cheer';
      } else {
        moodBadge.textContent = '';
        moodBadge.className = 'eco-pip-mood-badge hidden';
      }
    }

    bindEventsOnce();
  }

  function setMessage(text, mood = 'happy', hintBadge = '', opts = {}) {
    currentText = text || '';
    currentMood = mood || 'happy';
    currentHintBadge = hintBadge || '';

    if (opts && opts.collapse === true) {
      isCollapsed = true;
      hasUnread = Boolean(currentText);
    } else if (currentMood === 'oops') {
      isCollapsed = false;
      hasUnread = false;
    } else if (opts && opts.autoExpand === true) {
      isCollapsed = false;
      hasUnread = false;
    } else {
      hasUnread = isCollapsed && Boolean(currentText);
    }

    render(currentLang);

    if (currentMood === 'oops') {
      triggerPipAnim('is-shaking', 620);
    } else if (currentMood === 'celebrate') {
      triggerPipAnim('is-cheering', 850);
      spawnPipConfetti();
    }
  }

  function setCollapsed(val) {
    isCollapsed = Boolean(val);
    if (!isCollapsed) hasUnread = false;
    render(currentLang);
  }

  CS.Coach = {
    render,
    setMessage,
    setCollapsed,
    isCollapsed: () => isCollapsed,
    formatTipHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
