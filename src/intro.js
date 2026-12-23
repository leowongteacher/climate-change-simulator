(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});

  function playSfx(name) {
    if (CS.Sound && typeof CS.Sound.play === 'function') {
      CS.Sound.play(name);
    }
  }

  const ICONS = {
    star: (filled) =>
      `<svg viewBox="0 0 24 24" width="17" height="17" fill="${
        filled ? '#F5A623' : '#CBD5E1'
      }" stroke="${
        filled ? '#D9820B' : '#94A3B8'
      }" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.4 15.09 8.66 22 9.66 17 14.53 18.18 21.41 12 18.16 5.82 21.41 7 14.53 2 9.66 8.91 8.66 12 2.4"/></svg>`,
    rank: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V6l-8-4z"/><path d="m9 12 2 2 4-4"/></svg>`,
    bookOpen: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/></svg>`,
    bookOpenLg: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19"/><path d="M12 2.5a14.5 14.5 0 0 1 0 19"/><path d="M12 2.5a14.5 14.5 0 0 0 0 19"/></svg>`,
    lockOpen: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="11" width="17" height="10" rx="2.5"/><path d="M7.5 11V7a4.5 4.5 0 0 1 8.5-2"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="11" width="17" height="10" rx="2.5"/><path d="M7.5 11V7a4.5 4.5 0 0 1 9 0v4"/></svg>`,
    checkCircle: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/></svg>`,
    play: `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`,
    flask: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v7.3L4.7 18.1A2 2 0 0 0 6.4 21h11.2a2 2 0 0 0 1.7-2.9L14 9.3V2"/><path d="M8.5 2h7"/><path d="M7.2 15h9.6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    starOutline: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.4 15.09 8.66 22 9.66 17 14.53 18.18 21.41 12 18.16 5.82 21.41 7 14.53 2 9.66 8.91 8.66 12 2.4"/></svg>`,
    sun: `<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="7.5" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.6"/><g stroke="#F59E0B" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="3" x2="18" y2="7"/><line x1="18" y1="29" x2="18" y2="33"/><line x1="3" y1="18" x2="7" y2="18"/><line x1="29" y1="18" x2="33" y2="18"/><line x1="7.4" y1="7.4" x2="10.2" y2="10.2"/><line x1="25.8" y1="25.8" x2="28.6" y2="28.6"/><line x1="28.6" y1="7.4" x2="25.8" y2="10.2"/><line x1="10.2" y1="25.8" x2="7.4" y2="28.6"/></g></svg>`,
    sprout: `<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><ellipse cx="18" cy="29" rx="9" ry="3.2" fill="#9A6B4C"/><path d="M18 28V16" stroke="#22A055" stroke-width="2.8" stroke-linecap="round"/><path d="M18 19c-6 0-10-4-10-9 5.5 0 10 3.5 10 9z" fill="#4ADE80" stroke="#1E8A48" stroke-width="1.6" stroke-linejoin="round"/><path d="M18 16c0-5.5 4.2-9 9.5-9 0 5.4-4 9-9.5 9z" fill="#22C55E" stroke="#1E8A48" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    umbrella: `<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><path d="M18 6v2" stroke="#1E6FD9" stroke-width="2.4" stroke-linecap="round"/><path d="M5.5 19c0-6.8 5.6-11.5 12.5-11.5S30.5 12.2 30.5 19c-2-1.8-4.2-1.8-6.2 0-2-1.8-4.2-1.8-6.3 0-2-1.8-4.2-1.8-6.3 0-2-1.8-4.2-1.8-6.2 0z" fill="#60A5FA" stroke="#1D6FD1" stroke-width="1.7" stroke-linejoin="round"/><path d="M18 19v8.5a2.5 2.5 0 0 1-5 0" stroke="#1D4ED8" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    droplet: `<svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><path d="M18 4.5C13 12 8.5 17 8.5 22.2a9.5 9.5 0 0 0 19 0C27.5 17 23 12 18 4.5z" fill="#60A5FA" stroke="#2563EB" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 22.5a4.5 4.5 0 0 0 3.2 4.3" stroke="#E0F2FE" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    stepDashArrow: `<svg viewBox="0 0 28 18" width="24" height="16" fill="none" aria-hidden="true"><path d="M1 9h21" stroke="#94A3B8" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/><path d="m19 4 6 5-6 5" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    gapArrow: `<svg viewBox="0 0 24 20" width="20" height="17" fill="none" aria-hidden="true"><path d="M2 10h15" stroke="#94A3B8" stroke-width="2.2" stroke-dasharray="3.5 3" stroke-linecap="round"/><path d="m14 5 6 5-6 5" stroke="#7B8FA6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    reportCard: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h4"/></svg>`,
    teacherCap: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/></svg>`
  };

  const MISSION_IMAGES = {
    m1: 'assets/mission-1-greenhouse.jpeg',
    m2: 'assets/mission-2-forests-cattle.jpeg',
    m3: 'assets/mission-3-global-warming.jpeg',
    m4: 'assets/mission-4-earth-rescue.jpeg'
  };

  const DIFFICULTY_META = {
    m1: { en: 'Easy', zh: '入門', cls: 'diff-easy' },
    m2: { en: 'Medium', zh: '進階', cls: 'diff-medium' },
    m3: { en: 'Challenge', zh: '挑戰', cls: 'diff-hard' },
    m4: { en: 'Earth Rescue', zh: '終極任務', cls: 'diff-rescue' }
  };

  // In Shared iPad Mode (toggled in Teacher Console), Field Guide reopens once per new tab/lesson via sessionStorage.
  const FIELD_GUIDE_SEEN_KEY = 'cda_field_guide_seen';
  const SHARED_IPAD_KEY = 'cda_shared_ipad_mode';
  let fieldGuideOpen = false;

  function isSharedIpadMode() {
    try {
      return Boolean(global.localStorage && global.localStorage.getItem(SHARED_IPAD_KEY) === 'true');
    } catch (err) {
      return false;
    }
  }

  function hasSeenFieldGuide() {
    try {
      const store = isSharedIpadMode() ? global.sessionStorage : global.localStorage;
      return Boolean(store && store.getItem(FIELD_GUIDE_SEEN_KEY) === 'true');
    } catch (err) {
      return true;
    }
  }

  function markFieldGuideSeen() {
    try {
      const store = isSharedIpadMode() ? global.sessionStorage : global.localStorage;
      if (store) {
        store.setItem(FIELD_GUIDE_SEEN_KEY, 'true');
      }
    } catch (err) {
      // ignore storage quota errors
    }
  }

  function worldMapBgSvg() {
    return `<svg class="qm-world-bg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="#154E96" stroke-width="1.2" opacity="0.08">
        <ellipse cx="720" cy="450" rx="680" ry="390"/>
        <ellipse cx="720" cy="450" rx="490" ry="390"/>
        <ellipse cx="720" cy="450" rx="280" ry="390"/>
        <line x1="40" y1="290" x2="1400" y2="290"/>
        <line x1="40" y1="450" x2="1400" y2="450"/>
        <line x1="40" y1="610" x2="1400" y2="610"/>
      </g>
      <g fill="#1B6AA8" opacity="0.075">
        <path d="M165 210c45-35 120-40 165-15 35 20 25 65-10 85-25 15-45 30-55 58-8 22-36 30-52 12-18-20-35-30-60-42-22-11-18-72 12-98z"/>
        <path d="M310 420c28-18 68-8 82 22 14 30-4 72-18 108-14 38-18 82-42 96-24 14-48-18-48-56 0-38-18-62-12-102 5-30 12-50 38-68z"/>
        <path d="M620 190c52-32 138-36 184-6 36 24 22 68-14 82-32 12-56 4-82 24-22 18-62 12-86-14-26-26-30-66-2-86z"/>
        <path d="M665 360c40-26 98-18 118 22 18 36 10 92-12 136-18 38-46 72-78 68-30-4-42-48-48-90-6-42-16-112 20-136z"/>
        <path d="M875 205c68-34 195-30 265 18 46 32 32 94-12 118-40 22-78 14-122 36-38 18-92 10-128-24-38-36-50-122-3-148z"/>
        <path d="M1115 515c34-20 82-12 102 18 16 24 6 62-22 76-28 14-72 6-88-20-16-24-18-58 8-74z"/>
      </g>
      <g fill="none" stroke="#154E96" stroke-width="2" stroke-dasharray="7 7" opacity="0.09" stroke-linecap="round">
        <path d="M290 290 C440 210, 560 270, 680 250"/>
        <path d="M740 430 C870 360, 990 420, 1140 530"/>
      </g>
      <g transform="translate(88 730)" opacity="0.1" fill="none" stroke="#154E96" stroke-width="1.8">
        <circle cx="0" cy="0" r="36"/>
        <circle cx="0" cy="0" r="28" stroke-dasharray="4 4"/>
        <polygon points="0,-32 6,-4 0,0 -6,-4" fill="#154E96" stroke="none"/>
        <polygon points="0,32 6,4 0,0 -6,4" fill="none"/>
        <polygon points="32,0 4,6 0,0 4,-6" fill="none"/>
        <polygon points="-32,0 -4,6 0,0 -4,-6" fill="none"/>
      </g>
    </svg>`;
  }

  function oceanIcebergFooterSvg() {
    return `<svg class="qm-bottom-waves" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 155 C200 120, 380 185, 620 148 C880 108, 1120 176, 1440 132 L1440 220 L0 220 Z" fill="#A8D5EE" opacity="0.34"/>
      <path d="M120 165 L178 96 Q192 80 210 98 L244 128 Q260 140 278 134 L318 168 Z" fill="#FFFFFF" opacity="0.52"/>
      <path d="M178 96 L205 164 L120 165 Z" fill="#DCEEFB" opacity="0.55"/>
      <path d="M1110 170 L1164 114 Q1180 96 1198 112 L1234 142 Q1254 118 1276 130 L1326 172 Z" fill="#FFFFFF" opacity="0.5"/>
      <path d="M1164 114 L1196 170 L1110 170 Z" fill="#DCEEFB" opacity="0.52"/>
      <path d="M0 172 C240 148, 490 198, 760 168 C1020 138, 1230 186, 1440 158 L1440 220 L0 220 Z" fill="#8BC4E6" opacity="0.32"/>
      <path d="M0 194 C280 176, 560 210, 860 188 C1130 168, 1290 198, 1440 184 L1440 220 L0 220 Z" fill="#6BB1DC" opacity="0.26"/>
    </svg>`;
  }

  function heroTopoBgSvg() {
    return `<svg class="qm-hero-topo" viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.5">
        <path d="M-40 185 C180 120, 320 225, 560 160 C800 95, 960 200, 1240 130"/>
        <path d="M-40 145 C190 78, 360 190, 620 120 C870 55, 990 162, 1240 92"/>
        <path d="M-40 100 C210 38, 390 150, 650 82 C910 14, 1020 120, 1240 50"/>
        <circle cx="1085" cy="85" r="70"/>
        <circle cx="1085" cy="85" r="46"/>
        <circle cx="240" cy="145" r="56"/>
      </g>
    </svg>`;
  }

  function renderStarsSvg(count) {
    const filled = Math.max(0, Math.min(3, Number(count) || 0));
    let html = '<span class="qm-stars-row" aria-hidden="true">';
    for (let i = 0; i < 3; i += 1) {
      html += ICONS.star(i < filled);
    }
    html += '</span>';
    return html;
  }

  function computePlayerStats(progress) {
    const starsObj = (progress && progress.stars) || {};
    const scoresObj = (progress && progress.scores) || {};
    const s1 = Number(starsObj.m1) || 0;
    const s2 = Number(starsObj.m2) || 0;
    const s3 = Number(starsObj.m3) || 0;
    const s4 = Number(starsObj.m4) || 0;
    const totalStars = s1 + s2 + s3 + s4;

    const totalScore =
      (Number(scoresObj.m1) || 0) +
      (Number(scoresObj.m2) || 0) +
      (Number(scoresObj.m3) || 0) +
      (Number(scoresObj.m4) || 0);

    const completedCount = [s1, s2, s3, s4].filter((v) => v > 0).length;
    const pct = Math.round((completedCount / 4) * 100);

    let level = 1;
    let rankEn = 'Rookie Detective';
    let rankZh = '見習偵探';
    if (completedCount === 4 && totalStars >= 10) {
      level = 5;
      rankEn = 'Earth Guardian';
      rankZh = '地球守護者';
    } else if (completedCount >= 3) {
      level = 4;
      rankEn = 'Master Detective';
      rankZh = '首席氣候偵探';
    } else if (completedCount >= 2) {
      level = 3;
      rankEn = 'Climate Detective';
      rankZh = '氣候偵探';
    } else if (completedCount >= 1) {
      level = 2;
      rankEn = 'Junior Detective';
      rankZh = '初級偵探';
    }

    return { totalStars, totalScore, completedCount, pct, level, rankEn, rankZh };
  }

  function isFieldGuideOpen() {
    return fieldGuideOpen;
  }

  function previewStep1Svg() {
    return `<svg viewBox="0 0 188 76" width="100%" height="72" aria-hidden="true">
      <defs>
        <filter id="fg-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1A2E44" flood-opacity="0.12"/>
        </filter>
      </defs>
      <rect x="26" y="12" width="104" height="52" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="5 4"/>
      <g filter="url(#fg-shadow)">
        <rect x="76" y="19" width="76" height="36" rx="11" fill="#FFFFFF" stroke="#53B76B" stroke-width="2.2"/>
      </g>
      <path d="M98 31c-6.5 1-9.5 6.2-9.5 11.4 5.4 0 10.6-3.4 9.5-11.4z" fill="#22C55E"/>
      <path d="M89.5 41.5c2.2-2.6 5.2-5 7.8-6.6" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>
      <text x="106" y="42" font-size="14" font-weight="800" fill="#1A2E44" font-family="system-ui, -apple-system, sans-serif">CO₂</text>
      <path d="M144 45 L144 63 L149 58.5 L153 66 L156.5 64.2 L152.5 56.8 L158.5 56.8 Z" fill="#FFFFFF" stroke="#1A2E44" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }

  function previewStep2Svg() {
    return `<svg viewBox="0 0 188 76" width="100%" height="72" aria-hidden="true">
      <rect x="14" y="19" width="40" height="38" rx="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <text x="34" y="44" text-anchor="middle" font-size="17" font-weight="800" fill="#1A2E44" font-family="system-ui, -apple-system, sans-serif">A</text>
      <line x1="59" y1="38" x2="122" y2="38" stroke="#E74C3C" stroke-width="4" stroke-linecap="round"/>
      <polygon points="118,30 132,38 118,46" fill="#E74C3C"/>
      <circle cx="91" cy="38" r="11.5" fill="#E74C3C" stroke="#FFFFFF" stroke-width="2"/>
      <line x1="91" y1="32.5" x2="91" y2="43.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="85.5" y1="38" x2="96.5" y2="38" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="135" y="19" width="40" height="38" rx="9" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      <text x="155" y="44" text-anchor="middle" font-size="17" font-weight="800" fill="#1A2E44" font-family="system-ui, -apple-system, sans-serif">B</text>
    </svg>`;
  }

  function previewStep3Svg() {
    return `<svg viewBox="0 0 188 76" width="100%" height="72" aria-hidden="true">
      <rect x="24" y="12" width="140" height="8" rx="4" fill="#FDE68A"/>
      <rect x="24" y="12" width="84" height="8" rx="4" fill="#F59E0B"/>
      <circle cx="108" cy="16" r="8" fill="#FFFFFF" stroke="#F59E0B" stroke-width="2.6"/>
      <line x1="28" y1="64" x2="88" y2="64" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="34" y="42" width="10" height="22" rx="2" fill="#3B82F6"/>
      <rect x="48" y="34" width="10" height="30" rx="2" fill="#2563EB"/>
      <rect x="62" y="38" width="10" height="26" rx="2" fill="#F59E0B"/>
      <rect x="76" y="29" width="10" height="35" rx="2" fill="#27AE60"/>
      <rect x="104" y="29" width="60" height="36" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
      <polyline points="111,56 122,49 132,52 145,42 156,36" fill="none" stroke="#2589F5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="150,36 156,36 156,42" fill="none" stroke="#2589F5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function closeFieldGuideModal() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    fieldGuideOpen = false;
    markFieldGuideSeen();
    overlay.classList.remove('fg-overlay-active', 'is-open');
    overlay.removeAttribute('aria-labelledby');
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
    overlay.onclick = null;
  }

  function openFieldGuideModal(l) {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;

    fieldGuideOpen = true;
    const isZh = l === 'zh';

    const copy = isZh
      ? {
          title: '偵探實戰手冊',
          subtitle: '遊戲玩法與因果箭頭規則',
          stepsHeading: '三步輕鬆上手',
          steps: [
            { num: '1', title: '拖曳因素卡', desc: '將因素卡片拖曳或點選放入畫布。' },
            { num: '2', title: '連接 + / − 箭頭', desc: '繪製箭頭並選擇同向 (+) 或反向 (−)。' },
            { num: '3', title: '運行模擬', desc: '滑動數值，觀察即時量條與趨勢折線圖！' }
          ],
          rulesHeading: '箭頭規則：+ 與 −',
          posTitle: '紅色實線箭頭：同向變化',
          posPill: '陽光 ↑ → 植物生長 ↑',
          posSub: '一起變化！',
          negTitle: '藍色虛線箭頭：反向變化',
          negPill: '撐開雨傘 ↑ → 淋濕 ↓',
          negSub: '相反變化！',
          tipPrefix: '小提示：',
          tipText: '隨時點選任何箭頭即可在 + 與 − 之間切換！',
          closeLabel: '關閉',
          ctaLabel: '明白了！開始挑戰'
        }
      : {
          title: 'Detective Field Guide',
          subtitle: 'How to Play & Causal Arrow Rules',
          stepsHeading: 'HOW TO PLAY IN 3 EASY STEPS',
          steps: [
            { num: '1', title: 'Drag Factor Cards', desc: 'Drag or tap factor cards onto the canvas.' },
            { num: '2', title: 'Connect + / − Arrows', desc: 'Draw arrows and choose Same (+) or Opposite (−).' },
            { num: '3', title: 'Run Simulation', desc: 'Slide values & watch live bars and trend graphs!' }
          ],
          rulesHeading: 'ARROW RULES: + VS −',
          posTitle: 'Solid Red Arrow: Same Direction',
          posPill: 'Sunlight ↑ → Plant Growth ↑',
          posSub: 'Move together!',
          negTitle: 'Dashed Blue Arrow: Opposite Direction',
          negPill: 'Umbrellas Open ↑ → Getting Wet ↓',
          negSub: 'Move opposite!',
          tipPrefix: 'Tip:',
          tipText: 'Tap any arrow anytime to switch between + and −!',
          closeLabel: 'Close',
          ctaLabel: "Got It! Let's Play"
        };

    overlay.setAttribute('aria-labelledby', 'field-guide-modal-title');
    overlay.innerHTML = `
      <div class="modal-card fg-modal" role="document">
        <header class="fg-header">
          ${heroTopoBgSvg()}
          <div class="fg-header-left">
            <span class="fg-header-icon" aria-hidden="true">${ICONS.bookOpenLg}</span>
            <div class="fg-header-titles">
              <h2 id="field-guide-modal-title" class="fg-title">${copy.title}</h2>
              <p class="fg-subtitle">${copy.subtitle}</p>
            </div>
          </div>
          <button type="button" class="fg-close-circle" id="btn-close-guide-x" aria-label="${copy.closeLabel}">
            ${ICONS.close}
          </button>
        </header>

        <div class="fg-body">
          <section class="fg-section" aria-label="${copy.stepsHeading}">
            <h3 class="fg-section-heading">
              <span class="fg-heading-icon" aria-hidden="true">${ICONS.starOutline}</span>
              <span>${copy.stepsHeading}</span>
            </h3>
            <div class="fg-steps-grid">
              <div class="fg-step-slot">
                <article class="fg-step-card">
                  <div class="fg-step-head">
                    <span class="fg-step-num">${copy.steps[0].num}</span>
                    <strong class="fg-step-title">${copy.steps[0].title}</strong>
                  </div>
                  <div class="fg-preview-box">${previewStep1Svg()}</div>
                  <p class="fg-step-caption">${copy.steps[0].desc}</p>
                </article>
                <span class="fg-step-arrow" aria-hidden="true">${ICONS.stepDashArrow}</span>
              </div>

              <div class="fg-step-slot">
                <article class="fg-step-card">
                  <div class="fg-step-head">
                    <span class="fg-step-num">${copy.steps[1].num}</span>
                    <strong class="fg-step-title">${copy.steps[1].title}</strong>
                  </div>
                  <div class="fg-preview-box">${previewStep2Svg()}</div>
                  <p class="fg-step-caption">${copy.steps[1].desc}</p>
                </article>
                <span class="fg-step-arrow" aria-hidden="true">${ICONS.stepDashArrow}</span>
              </div>

              <div class="fg-step-slot">
                <article class="fg-step-card">
                  <div class="fg-step-head">
                    <span class="fg-step-num">${copy.steps[2].num}</span>
                    <strong class="fg-step-title">${copy.steps[2].title}</strong>
                  </div>
                  <div class="fg-preview-box">${previewStep3Svg()}</div>
                  <p class="fg-step-caption">${copy.steps[2].desc}</p>
                </article>
              </div>
            </div>
          </section>

          <section class="fg-section" aria-label="${copy.rulesHeading}">
            <h3 class="fg-section-heading">
              <span class="fg-heading-icon" aria-hidden="true">${ICONS.arrowRight}</span>
              <span>${copy.rulesHeading}</span>
            </h3>
            <div class="fg-rules-grid">
              <article class="fg-rule-card is-pos">
                <div class="fg-rule-visual">
                  ${ICONS.sun}
                  <svg viewBox="0 0 88 28" width="84" height="26" aria-hidden="true">
                    <line x1="2" y1="14" x2="73" y2="14" stroke="#E74C3C" stroke-width="3.6" stroke-linecap="round"/>
                    <polygon points="71,7.5 84,14 71,20.5" fill="#E74C3C"/>
                    <circle cx="40" cy="14" r="10.5" fill="#E74C3C" stroke="#FFFFFF" stroke-width="1.8"/>
                    <line x1="40" y1="9.2" x2="40" y2="18.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
                    <line x1="35.2" y1="14" x2="44.8" y2="14" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
                  </svg>
                  ${ICONS.sprout}
                </div>
                <strong class="fg-rule-title"><span class="fg-sign-accent is-pos">+</span> ${copy.posTitle}</strong>
                <span class="fg-rule-pill is-pos">${copy.posPill}</span>
                <span class="fg-rule-sub">${copy.posSub}</span>
              </article>

              <article class="fg-rule-card is-neg">
                <div class="fg-rule-visual">
                  ${ICONS.umbrella}
                  <svg viewBox="0 0 88 28" width="84" height="26" aria-hidden="true">
                    <line x1="2" y1="14" x2="73" y2="14" stroke="#2589F5" stroke-width="3.6" stroke-dasharray="7 5" stroke-linecap="round"/>
                    <polygon points="71,7.5 84,14 71,20.5" fill="#2589F5"/>
                    <circle cx="40" cy="14" r="10.5" fill="#2589F5" stroke="#FFFFFF" stroke-width="1.8"/>
                    <line x1="35.2" y1="14" x2="44.8" y2="14" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
                  </svg>
                  ${ICONS.droplet}
                </div>
                <strong class="fg-rule-title"><span class="fg-sign-accent is-neg">−</span> ${copy.negTitle}</strong>
                <span class="fg-rule-pill is-neg">${copy.negPill}</span>
                <span class="fg-rule-sub">${copy.negSub}</span>
              </article>
            </div>
          </section>

          <div class="fg-tip-banner" role="note">
            <span class="fg-tip-avatar">
              <img src="assets/ui/pip-mascot.png" alt="Pip the Polar Bear">
            </span>
            <p class="fg-tip-text"><strong>${copy.tipPrefix}</strong> ${copy.tipText}</p>
          </div>
        </div>

        <footer class="fg-footer">
          <button type="button" class="btn fg-btn-primary" id="btn-got-it-guide">
            <span>${copy.ctaLabel}</span>
            ${ICONS.arrowRight}
          </button>
        </footer>
      </div>
    `;

    overlay.classList.remove('hidden');
    overlay.classList.add('fg-overlay-active');
    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
    });

    const btnX = document.getElementById('btn-close-guide-x');
    const btnGotIt = document.getElementById('btn-got-it-guide');
    if (btnX) btnX.addEventListener('click', closeFieldGuideModal);
    if (btnGotIt) btnGotIt.addEventListener('click', closeFieldGuideModal);
    overlay.onclick = (ev) => {
      if (ev.target === overlay) closeFieldGuideModal();
    };
    if (btnGotIt) btnGotIt.focus({ preventScroll: true });
  }

  function render(lang, progress, callbacks) {
    const screen = document.getElementById('intro-screen');
    if (!screen) return;

    const l = lang === 'zh' ? 'zh' : 'en';
    const prog = progress || { unlocked: 1, stars: { m1: 0, m2: 0, m3: 0, m4: 0 }, scores: { m1: 0, m2: 0, m3: 0, m4: 0 } };
    const cbs = callbacks || {};
    const stats = computePlayerStats(prog);

    const copy =
      l === 'zh'
        ? {
            brandAlt: '氣候小偵探大冒險',
            brandLine1: '氣候小偵探',
            brandLine2: '大冒險',
            starsSuffix: '星',
            levelPrefix: '等級',
            rankName: stats.rankZh,
            fieldGuideBtn: '偵探手冊',
            langToggle: 'EN / 中文',
            speech: '嗨，偵探！準備好發掘線索、守護我們的地球了嗎？',
            subtitle: '和 Pip 一起連接因果箭頭，揭開地球暖化的原因，並測試降溫方案！',
            missionsLabel: `任務進度：已完成 ${stats.completedCount}/4`,
            scoreTotalLabel: `總星數：${stats.totalStars}/12 ★`,
            questMapHeading: '任務地圖',
            sandboxPill: '沙盒模式',
            reportPill: '成績表',
            teacherLabel: '教師控制台',
            demoBadge: '示範全解鎖',
            stagePrefix: '關卡',
            currentBadge: '目前任務',
            completedBadge: '已完成',
            readyBadge: '可挑戰',
            unlocksAfter: (n) => `完成任務 ${n} 後解鎖`,
            starsOfThree: (s) => `(${s}/3 星)`,
            lockedParen: '（未解鎖）',
            scoreLabel: '得分',
            startMission: '開始任務',
            replayMission: '再次挑戰',
            lockedBtn: (n) => (n === 2 ? '未解鎖（完成任務 1）' : '未解鎖'),
            lockedSimple: '未解鎖'
          }
        : {
            brandAlt: 'Climate Detective Adventure',
            brandLine1: 'CLIMATE DETECTIVE',
            brandLine2: 'ADVENTURE',
            starsSuffix: 'Stars',
            levelPrefix: 'Level',
            rankName: stats.rankEn,
            fieldGuideBtn: 'Field Guide',
            langToggle: 'EN / 中文',
            speech: 'Hey Detective! Ready to uncover clues and save our planet?',
            subtitle: 'Team up with Pip to connect causal arrows, uncover why Earth is warming, and test cooling solutions!',
            missionsLabel: `Missions: ${stats.completedCount}/4 Completed`,
            scoreTotalLabel: `Stars: ${stats.totalStars}/12 ★`,
            questMapHeading: 'QUEST MAP',
            sandboxPill: 'Sandbox Mode',
            reportPill: 'Report Card',
            teacherLabel: 'Teacher Console',
            demoBadge: 'Demo Unlock',
            stagePrefix: 'STAGE',
            currentBadge: 'CURRENT MISSION',
            completedBadge: 'COMPLETED',
            readyBadge: 'READY',
            unlocksAfter: (n) => `Unlocks after Mission ${n}`,
            starsOfThree: (s) => `(${s}/3 Stars)`,
            lockedParen: '(Locked)',
            scoreLabel: 'Score',
            startMission: 'START MISSION',
            replayMission: 'REPLAY MISSION',
            lockedBtn: (n) => (n === 2 ? 'Locked (Complete Mission 1)' : 'Locked'),
            lockedSimple: 'Locked'
          };

    const missions = CS.MISSIONS || [];
    const effectiveUnlocked = prog.teacherDemoUnlock ? 5 : (prog.unlocked || 1);
    const currentStageNum = Math.min(4, prog.unlocked || 1);

    const missionCardsHtml = missions
      .map((m, idx) => {
        const isUnlocked = m.number <= effectiveUnlocked;
        const stars = (prog.stars && prog.stars[m.id]) || 0;
        const score = (prog.scores && prog.scores[m.id]) || 0;
        const isCompleted = isUnlocked && stars > 0;
        const isCurrent = isUnlocked && m.number === currentStageNum && stars === 0;
        const diff = DIFFICULTY_META[m.id] || DIFFICULTY_META.m1;
        const mTitle = m.title && (m.title[l] || m.title.en);
        const imgSrc = MISSION_IMAGES[m.id] || MISSION_IMAGES.m1;

        const statusHtml = isCompleted
          ? `<div class="qm-status-pill is-done">
               ${ICONS.checkCircle}
               <span>${copy.completedBadge}</span>
             </div>`
          : isUnlocked
          ? `<div class="qm-status-pill is-open">
               ${ICONS.lockOpen}
               <span>${isCurrent ? copy.currentBadge : copy.readyBadge}</span>
             </div>`
          : `<div class="qm-status-pill is-locked">
               ${ICONS.lock}
               <span>${copy.unlocksAfter(m.number - 1)}</span>
             </div>`;

        const btnHtml = isCompleted
          ? `<button type="button" class="btn qm-btn-replay qm-card-action" data-mission-id="${m.id}">
               ${ICONS.play}
               <span>${copy.replayMission}</span>
               ${ICONS.arrowRight}
             </button>`
          : isUnlocked
          ? `<button type="button" class="btn qm-btn-start qm-card-action" data-mission-id="${m.id}">
               ${ICONS.play}
               <span>${copy.startMission}</span>
               ${ICONS.arrowRight}
             </button>`
          : `<button type="button" class="btn qm-btn-locked qm-card-action" disabled>
               ${ICONS.lock}
               <span>${copy.lockedBtn(m.number)}</span>
             </button>`;

        const connectorHtml =
          idx < missions.length - 1
            ? `<div class="qm-path-connector" aria-hidden="true">${ICONS.gapArrow}</div>`
            : '';

        const stateCls = !isUnlocked
          ? 'is-locked'
          : isCompleted
          ? 'is-unlocked is-completed'
          : isCurrent
          ? 'is-unlocked is-current'
          : 'is-unlocked';

        return `
          <div class="qm-card-slot">
            <article
              class="qm-mission-card ${stateCls}"
              data-mission-card="${m.id}"
              ${isUnlocked ? `role="button" tabindex="0" aria-label="${mTitle}"` : `aria-label="${mTitle} (${copy.lockedSimple})"`}>
              <span class="qm-diff-pill ${diff.cls}">
                <span class="qm-diff-dot" aria-hidden="true"></span>
                <span>${diff[l]}</span>
              </span>

              <div class="qm-thumb-wrap">
                <span class="qm-stage-pill">${copy.stagePrefix} ${m.number}</span>
                <img class="qm-thumb-img" src="${imgSrc}" alt="${mTitle}" loading="eager">
              </div>

              ${statusHtml}

              <h3 class="qm-card-title">${mTitle}</h3>

              <div class="qm-card-meta">
                <div class="qm-stars-meta">
                  ${renderStarsSvg(stars)}
                  <span class="qm-stars-label">${isUnlocked ? copy.starsOfThree(stars) : copy.lockedParen}</span>
                </div>
              </div>

              <div class="qm-card-footer">
                ${btnHtml}
              </div>
            </article>
            ${connectorHtml}
          </div>
        `;
      })
      .join('');

    screen.innerHTML = `
      <div class="qm-page">
        <div class="qm-scene-bg" aria-hidden="true">
          ${worldMapBgSvg()}
          <span class="qm-cloud qm-cloud-1"></span>
          <span class="qm-cloud qm-cloud-2"></span>
          <span class="qm-cloud qm-cloud-3"></span>
          ${oceanIcebergFooterSvg()}
        </div>

        <header class="qm-header">
          <div class="qm-header-inner">
            <a class="qm-brand-lockup" href="#quest-map" id="qm-brand-link" aria-label="${copy.brandAlt}">
              <img class="qm-logo-icon" src="assets/ui/logo-icon.png" alt="${copy.brandAlt}">
              <span class="qm-brand-wordmark">
                <span class="qm-brand-line-1">${copy.brandLine1}</span>
                <span class="qm-brand-line-2">${copy.brandLine2}</span>
              </span>
            </a>
            <h1 id="intro-title" class="sr-only">${copy.brandAlt}</h1>
            <nav class="qm-header-actions" aria-label="Tools">
              <button type="button" id="btn-field-guide" class="qm-top-btn">
                ${ICONS.bookOpen}
                <span>${copy.fieldGuideBtn}</span>
              </button>
              <button type="button" id="btn-intro-lang" class="qm-top-btn" aria-label="Switch language">
                ${ICONS.globe}
                <span>${copy.langToggle}</span>
              </button>
            </nav>
          </div>
        </header>

        <main class="qm-main">
          <section class="qm-hero" aria-label="Welcome Banner">
            ${heroTopoBgSvg()}
            <div class="qm-hero-mascot">
              <img src="assets/ui/pip-mascot.png" alt="Pip the Polar Bear Detective" class="qm-pip-img">
            </div>
            <div class="qm-hero-content">
              <div class="qm-speech-bubble">
                <p id="intro-subtitle" class="qm-speech-text">${copy.speech}</p>
              </div>
              <p class="qm-hero-sub">${copy.subtitle}</p>
              <div class="qm-hero-bottom-row">
                <div class="qm-progress-block">
                  <div class="qm-progress-labels">
                    <span>${copy.missionsLabel}</span>
                  </div>
                  <div class="qm-progress-track" role="progressbar" aria-valuenow="${stats.pct}" aria-valuemin="0" aria-valuemax="100">
                    <div class="qm-progress-fill" style="width: ${stats.pct}%;"></div>
                  </div>
                </div>
                <div class="qm-hero-stats" aria-label="Player Progress">
                  <div class="qm-stat-chip">
                    ${ICONS.star(true)}
                    <span><strong>${stats.totalStars}/12</strong> ${copy.starsSuffix}</span>
                  </div>
                  <div class="qm-stat-chip">
                    ${ICONS.rank}
                    <span>${copy.levelPrefix} ${stats.level} • ${copy.rankName}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="quest-map" class="qm-quest-section" aria-label="${copy.questMapHeading}">
            <div class="qm-quest-header">
              <div class="qm-quest-title-group">
                <h2 class="qm-section-title">${copy.questMapHeading}</h2>
                ${prog.teacherDemoUnlock ? `<span class="qm-demo-badge">${copy.demoBadge}</span>` : ''}
              </div>
              <div class="qm-quest-tools">
                <button id="btn-intro-report" class="btn qm-report-pill" type="button">
                  ${ICONS.reportCard}
                  <span>${copy.reportPill}</span>
                </button>
                <button id="btn-intro-teacher" class="btn qm-tool-icon-btn is-teacher-subtle" type="button" aria-label="${copy.teacherLabel}" title="${copy.teacherLabel}">
                  ${ICONS.teacherCap}
                </button>
                <button id="btn-start-sandbox" class="btn qm-sandbox-pill" type="button">
                  ${ICONS.flask}
                  <span>${copy.sandboxPill}</span>
                  ${ICONS.arrowRight}
                </button>
              </div>
            </div>
            <div class="qm-cards-grid">${missionCardsHtml}</div>
          </section>
        </main>
      </div>
    `;

    const langBtn = document.getElementById('btn-intro-lang');
    if (langBtn && cbs.onToggleLang) {
      langBtn.addEventListener('click', () => {
        playSfx('uiClick');
        cbs.onToggleLang();
      });
    }

    const brandLink = document.getElementById('qm-brand-link');
    if (brandLink) {
      let pressTimer = null;
      let longPressed = false;
      const cancelPress = () => {
        if (pressTimer) {
          clearTimeout(pressTimer);
          pressTimer = null;
        }
      };
      brandLink.addEventListener('pointerdown', () => {
        longPressed = false;
        cancelPress();
        pressTimer = setTimeout(() => {
          longPressed = true;
          if (cbs.onOpenTeacher) cbs.onOpenTeacher();
        }, 1200);
      });
      brandLink.addEventListener('pointerup', cancelPress);
      brandLink.addEventListener('pointerleave', cancelPress);
      brandLink.addEventListener('pointercancel', cancelPress);
      brandLink.addEventListener('click', (ev) => {
        ev.preventDefault();
        if (longPressed) {
          longPressed = false;
          return;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const introReportBtn = document.getElementById('btn-intro-report');
    if (introReportBtn && cbs.onOpenReport) {
      introReportBtn.addEventListener('click', () => {
        playSfx('uiClick');
        cbs.onOpenReport();
      });
    }
    const introTeacherBtn = document.getElementById('btn-intro-teacher');
    if (introTeacherBtn && cbs.onOpenTeacher) {
      introTeacherBtn.addEventListener('click', () => {
        playSfx('uiClick');
        cbs.onOpenTeacher();
      });
    }

    const guideBtn = document.getElementById('btn-field-guide');
    if (guideBtn) {
      guideBtn.addEventListener('click', () => {
        playSfx('uiClick');
        openFieldGuideModal(l);
      });
    }

    const sandboxBtn = document.getElementById('btn-start-sandbox');
    if (sandboxBtn && cbs.onStartSandbox) {
      sandboxBtn.addEventListener('click', () => {
        playSfx('uiClick');
        cbs.onStartSandbox();
      });
    }

    screen.querySelectorAll('.qm-mission-card.is-unlocked').forEach((card) => {
      const mId = card.dataset.missionCard;
      card.addEventListener('click', (ev) => {
        if (ev.target && ev.target.closest('button')) return;
        playSfx('missionStart');
        if (cbs.onStartMission) cbs.onStartMission(mId);
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          playSfx('missionStart');
          if (cbs.onStartMission) cbs.onStartMission(mId);
        }
      });
    });

    screen.querySelectorAll('.qm-card-action[data-mission-id]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!btn.disabled && cbs.onStartMission) {
          playSfx('missionStart');
          cbs.onStartMission(btn.dataset.missionId);
        }
      });
    });

    if (!hasSeenFieldGuide()) {
      openFieldGuideModal(l);
    }
  }

  CS.Intro = {
    render,
    openFieldGuideModal,
    closeFieldGuideModal,
    isFieldGuideOpen,
    hasSeenFieldGuide,
    markFieldGuideSeen
  };
})(typeof window !== 'undefined' ? window : globalThis);
