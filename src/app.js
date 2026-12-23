(function (global) {
  'use strict';

  const CS = (global.ClimateSim = global.ClimateSim || {});

  const TROPHY_SVG = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`;
  const STUDENT_INFO_KEY = 'cda_student_info_v1';
  const TEACHER_SESSION_KEY = 'cda_teacher_unlocked';
  let trendModalOpen = false;

  let audioCtx = null;
  let audioBus = null;
  let noiseBuffer = null;
  let audioUnlocked = false;
  let customSoundsProbed = false;
  let lastSliderTickAt = 0;
  let gameEntryPlayed = false;
  let gameEntryAudioEl = null;
  let reportReturnTarget = { mode: 'intro', missionId: null };
  let lastReportOpts = null;
  const customAudioState = {};
  const customAudioPool = {};

  function getAudioContext() {
    if (audioCtx) return audioCtx;
    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      audioCtx = new AudioCtx();
    } catch (err) {
      return null;
    }
    return audioCtx;
  }

  function getAudioBus(ctx) {
    if (audioBus) return audioBus;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.36;

    const warmth = ctx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 5200;
    warmth.Q.value = 0.7;

    masterGain.connect(warmth);
    warmth.connect(ctx.destination);

    // Subtle slapback room-shimmer bus for wooden marimba & celebration sparkle
    const echoIn = ctx.createGain();
    echoIn.gain.value = 1;
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.095;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = 'lowpass';
    echoTone.frequency.value = 2400;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.18;
    const echoFb = ctx.createGain();
    echoFb.gain.value = 0.15;

    echoIn.connect(delay);
    delay.connect(echoTone);
    echoTone.connect(echoWet);
    echoWet.connect(masterGain);
    echoTone.connect(echoFb);
    echoFb.connect(delay);

    audioBus = { master: masterGain, echo: echoIn };
    return audioBus;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuffer) return noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return noiseBuffer;
  }

  function probeCustomSound(name) {
    if (customAudioState[name] || typeof Audio === 'undefined') return;
    const map = CS.SOUND_ASSETS || {};
    const url = map[name];
    if (!url) {
      customAudioState[name] = 'missing';
      return;
    }
    customAudioState[name] = 'loading';
    try {
      const el = new Audio();
      el.preload = 'auto';
      const markReady = () => {
        if (customAudioState[name] === 'ready') return;
        customAudioState[name] = 'ready';
        customAudioPool[name] = el;
      };
      el.addEventListener('canplaythrough', markReady, { once: true });
      el.addEventListener('loadeddata', markReady, { once: true });
      el.addEventListener(
        'error',
        () => {
          customAudioState[name] = 'missing';
        },
        { once: true }
      );
      el.src = url;
      if (typeof el.load === 'function') el.load();
    } catch (err) {
      customAudioState[name] = 'missing';
    }
  }

  function probeAllCustomSounds() {
    if (customSoundsProbed) return;
    customSoundsProbed = true;
    const map = CS.SOUND_ASSETS || {};
    Object.keys(map).forEach((k) => probeCustomSound(k));
  }

  function unlockAudio() {
    const ctx = getAudioContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume();
        }
        if (!audioUnlocked) {
          getAudioBus(ctx);
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          gain.gain.value = 0.0001;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + 0.02);
          audioUnlocked = true;
        }
      } catch (err) {
        // ignore audio unlock errors
      }
    }
    probeAllCustomSounds();
    playGameEntryOnce();
  }

  function playGameEntryOnce() {
    if (gameEntryPlayed || typeof Audio === 'undefined') return;
    const url = CS.SOUND_ASSETS && CS.SOUND_ASSETS.gameEntry;
    if (!url) return;
    gameEntryPlayed = true;
    try {
      const el = new Audio(url);
      el.volume = 0.45;
      gameEntryAudioEl = el;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Autoplay blocked before first user gesture: allow retry on first interaction
          gameEntryPlayed = false;
        });
      }
    } catch (err) {
      gameEntryPlayed = false;
    }
  }

  // Bandpass-filtered noise sweep for soft paper card brushes, swooshes & woody taps
  function noiseBurst(ctx, startOffset, duration, startFreq, endFreq, q, peakGain) {
    try {
      const bus = getAudioBus(ctx);
      const now = ctx.currentTime + (startOffset || 0);
      const dur = Math.max(0.015, duration || 0.06);
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.max(80, startFreq || 1200), now);
      if (typeof endFreq === 'number' && endFreq > 0) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + dur);
      }
      filter.Q.value = q || 1.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.004, peakGain || 0.2), now + Math.min(0.01, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus.master);
      src.start(now);
      src.stop(now + dur + 0.02);
    } catch (err) {
      // ignore
    }
  }

  // Warm woody cartoon marimba / xylophone note (sine body + filtered triangle + short mallet ping)
  function marimbaNote(ctx, freq, startOffset, duration, peakGain, sendEcho) {
    try {
      const bus = getAudioBus(ctx);
      const now = ctx.currentTime + (startOffset || 0);
      const dur = Math.max(0.03, duration || 0.18);
      const vol = Math.max(0.005, peakGain || 0.26);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(6000, freq * 6.5), now);
      lp.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.6), now + Math.min(dur, 0.12));

      const oscMain = ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(freq, now);

      const oscBody = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      oscBody.type = 'triangle';
      oscBody.frequency.setValueAtTime(freq * 1.002, now);
      bodyGain.gain.value = 0.42;

      const oscPing = ctx.createOscillator();
      const pingGain = ctx.createGain();
      oscPing.type = 'sine';
      oscPing.frequency.setValueAtTime(Math.min(7000, freq * 4), now);
      pingGain.gain.setValueAtTime(vol * 0.24, now);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

      oscMain.connect(env);
      oscBody.connect(bodyGain);
      bodyGain.connect(lp);
      lp.connect(env);
      oscPing.connect(pingGain);
      pingGain.connect(bus.master);

      env.connect(bus.master);
      if (sendEcho) {
        const send = ctx.createGain();
        send.gain.value = typeof sendEcho === 'number' ? sendEcho : 0.45;
        env.connect(send);
        send.connect(bus.echo);
      }

      oscMain.start(now);
      oscBody.start(now);
      oscPing.start(now);
      oscMain.stop(now + dur + 0.02);
      oscBody.stop(now + dur + 0.02);
      oscPing.stop(now + 0.04);
    } catch (err) {
      // ignore
    }
  }

  // Bouncy cartoon pitch-bent bubble pop / bloop / boing
  function bubblePop(ctx, startFreq, endFreq, startOffset, duration, peakGain, sendEcho) {
    try {
      const bus = getAudioBus(ctx);
      const now = ctx.currentTime + (startOffset || 0);
      const dur = Math.max(0.025, duration || 0.08);
      const vol = Math.max(0.005, peakGain || 0.26);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(Math.max(55, startFreq), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(55, endFreq), now + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(vol, now + Math.min(0.009, dur * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(env);
      env.connect(bus.master);
      if (sendEcho) {
        const send = ctx.createGain();
        send.gain.value = typeof sendEcho === 'number' ? sendEcho : 0.28;
        env.connect(send);
        send.connect(bus.echo);
      }

      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (err) {
      // ignore
    }
  }

  function playCartoonSynth(name) {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume();
      }
    } catch (err) {
      // ignore
    }

    switch (name) {
      case 'pickup':
        // Soft paper brush + bouncy bubble lift
        noiseBurst(ctx, 0, 0.055, 1400, 2600, 1.8, 0.14);
        bubblePop(ctx, 310, 640, 0, 0.075, 0.3, 0.18);
        break;
      case 'place':
        // Crisp card tap + warm woody drop + tiny marimba ping
        noiseBurst(ctx, 0, 0.038, 900, 420, 1.4, 0.18);
        bubblePop(ctx, 320, 175, 0, 0.085, 0.3, 0);
        marimbaNote(ctx, 523.25, 0.015, 0.11, 0.14, 0.2);
        break;
      case 'snap':
        // Magnetic bubble-click + bright two-note xylophone sparkle
        bubblePop(ctx, 520, 920, 0, 0.05, 0.22, 0.2);
        marimbaNote(ctx, 783.99, 0.01, 0.09, 0.22, 0.35);
        marimbaNote(ctx, 1174.66, 0.045, 0.12, 0.18, 0.4);
        break;
      case 'returnCard':
        // Silky downward card swoosh + cute slide back into deck
        noiseBurst(ctx, 0, 0.14, 2400, 700, 2.0, 0.18);
        bubblePop(ctx, 580, 280, 0.01, 0.12, 0.25, 0.2);
        break;
      case 'linkPos':
        // Joyful bouncy ascending "+" marimba triad + kalimba sparkle
        marimbaNote(ctx, 523.25, 0.0, 0.16, 0.26, 0.35);
        marimbaNote(ctx, 659.25, 0.055, 0.18, 0.28, 0.4);
        marimbaNote(ctx, 783.99, 0.11, 0.24, 0.26, 0.5);
        bubblePop(ctx, 1046.5, 1318.5, 0.11, 0.09, 0.12, 0.3);
        break;
      case 'linkNeg':
        // Playful cool water-drop descending "−" marimba
        marimbaNote(ctx, 783.99, 0.0, 0.16, 0.25, 0.35);
        marimbaNote(ctx, 587.33, 0.06, 0.18, 0.26, 0.4);
        marimbaNote(ctx, 523.25, 0.12, 0.24, 0.22, 0.45);
        bubblePop(ctx, 660, 420, 0.02, 0.09, 0.14, 0.2);
        break;
      case 'delete':
        // Quick cartoon bubble-pop out + light puff
        noiseBurst(ctx, 0, 0.045, 1500, 600, 1.5, 0.12);
        bubblePop(ctx, 480, 190, 0, 0.09, 0.26, 0.12);
        break;
      case 'uiClick':
        // Crisp, bubbly cartoon button tap
        bubblePop(ctx, 460, 720, 0, 0.055, 0.24, 0.15);
        marimbaNote(ctx, 783.99, 0.008, 0.065, 0.14, 0.2);
        break;
      case 'missionStart':
        // Cheerful adventure launch chime for Start / Replay Mission
        marimbaNote(ctx, 523.25, 0.0, 0.11, 0.25, 0.3);
        marimbaNote(ctx, 659.25, 0.055, 0.11, 0.26, 0.35);
        marimbaNote(ctx, 783.99, 0.11, 0.14, 0.28, 0.4);
        marimbaNote(ctx, 1046.5, 0.165, 0.24, 0.28, 0.5);
        break;
      case 'sliderTick': {
        const nowMs = Date.now();
        if (nowMs - lastSliderTickAt < 95) return;
        lastSliderTickAt = nowMs;
        marimbaNote(ctx, 980, 0, 0.032, 0.11, 0);
        break;
      }
      case 'simStart':
        // Nimble adventure marimba launch
        marimbaNote(ctx, 523.25, 0.0, 0.11, 0.24, 0.3);
        marimbaNote(ctx, 659.25, 0.055, 0.11, 0.24, 0.3);
        marimbaNote(ctx, 783.99, 0.11, 0.13, 0.26, 0.35);
        marimbaNote(ctx, 880.0, 0.17, 0.22, 0.28, 0.45);
        break;
      case 'checkPass':
        // Duolingo-style bubbly marimba + sparkling bell chime
        marimbaNote(ctx, 523.25, 0.0, 0.18, 0.28, 0.4);
        marimbaNote(ctx, 659.25, 0.075, 0.2, 0.28, 0.45);
        marimbaNote(ctx, 783.99, 0.15, 0.24, 0.3, 0.5);
        marimbaNote(ctx, 1046.5, 0.225, 0.38, 0.32, 0.6);
        bubblePop(ctx, 1318.5, 1567.98, 0.24, 0.12, 0.13, 0.45);
        break;
      case 'checkWarn':
        // Cute curious wooden two-note bounce
        marimbaNote(ctx, 659.25, 0.0, 0.14, 0.26, 0.35);
        marimbaNote(ctx, 587.33, 0.11, 0.2, 0.24, 0.38);
        break;
      case 'error':
        // Playful rubbery cartoon "boing-uh-oh!" (friendly, never harsh)
        bubblePop(ctx, 330, 235, 0.0, 0.12, 0.32, 0.15);
        bubblePop(ctx, 255, 160, 0.11, 0.17, 0.32, 0.18);
        noiseBurst(ctx, 0.02, 0.05, 520, 280, 2.2, 0.08);
        break;
      case 'celebrate':
        // Cheerful Nintendo/Animal-Crossing-style xylophone fanfare
        marimbaNote(ctx, 261.63, 0.0, 0.35, 0.22, 0.25);
        marimbaNote(ctx, 392.0, 0.3, 0.42, 0.22, 0.25);
        [
          [523.25, 0.0, 0.14],
          [659.25, 0.09, 0.14],
          [783.99, 0.18, 0.14],
          [880.0, 0.27, 0.15],
          [783.99, 0.37, 0.14],
          [1046.5, 0.48, 0.54]
        ].forEach(([f, t, d]) => {
          marimbaNote(ctx, f, t, d, 0.29, 0.48);
        });
        // Warm harmony third + sparkles
        marimbaNote(ctx, 659.25, 0.48, 0.48, 0.2, 0.5);
        marimbaNote(ctx, 783.99, 0.48, 0.48, 0.18, 0.5);
        bubblePop(ctx, 1318.5, 1567.98, 0.5, 0.14, 0.12, 0.5);
        break;
      case 'grandCelebrate':
        // Stage 4 Grand Adventure Fanfare + major-9th marimba bloom
        marimbaNote(ctx, 130.81, 0.0, 0.35, 0.2, 0.2);
        marimbaNote(ctx, 196.0, 0.28, 0.35, 0.2, 0.2);
        marimbaNote(ctx, 261.63, 0.62, 0.72, 0.22, 0.3);
        [
          [523.25, 0.0, 0.13],
          [587.33, 0.075, 0.13],
          [659.25, 0.15, 0.13],
          [783.99, 0.23, 0.14],
          [1046.5, 0.32, 0.18],
          [987.77, 0.43, 0.12],
          [1046.5, 0.52, 0.16],
          [1318.5, 0.62, 0.72]
        ].forEach(([f, t, d]) => {
          marimbaNote(ctx, f, t, d, 0.29, 0.52);
        });
        // Major-9th warm chord bloom + twinkle chimes
        [392.0, 523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((f, idx) => {
          marimbaNote(ctx, f, 0.62 + idx * 0.018, 0.72, 0.15, 0.58);
        });
        bubblePop(ctx, 1567.98, 2093.0, 0.68, 0.16, 0.11, 0.55);
        bubblePop(ctx, 1318.5, 1567.98, 0.82, 0.16, 0.09, 0.55);
        break;
      default:
        break;
    }
  }

  function playSfx(name) {
    // Prefer user-dropped MP3 in assets/sounds/ when ready; otherwise instant cartoon synth fallback
    if (customAudioState[name] === 'ready' && customAudioPool[name]) {
      try {
        const clone = customAudioPool[name].cloneNode(true);
        clone.volume = name === 'celebrate' || name === 'grandCelebrate' || name === 'checkPass' ? 0.55 : 0.45;
        const p = clone.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => playCartoonSynth(name));
        }
        return;
      } catch (err) {
        // fall through to synth
      }
    } else if (!customAudioState[name]) {
      probeCustomSound(name);
    }
    playCartoonSynth(name);
  }

  CS.Sound = {
    play: playSfx,
    unlock: unlockAudio
  };

  function showNoticeToast(message) {
    const old = document.getElementById('cda-notice-toast');
    if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'cda-notice-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.textContent = message;
    el.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:10000;background:#0f766e;color:#fff;font-family:var(--font-display);font-weight:700;font-size:16px;padding:12px 22px;border-radius:999px;border:2px solid #99f6e4;box-shadow:0 10px 26px rgba(15,45,74,0.28);pointer-events:none;transition:opacity 0.25s ease;';
    document.body.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; }, 2600);
    setTimeout(() => { el.remove(); }, 2950);
  }

  function loadStudentInfo() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STUDENT_INFO_KEY);
      if (!raw) return { cls: '', no: '', name: '' };
      const parsed = JSON.parse(raw);
      return {
        cls: String(parsed.cls || ''),
        no: String(parsed.no || ''),
        name: String(parsed.name || '')
      };
    } catch (err) {
      return { cls: '', no: '', name: '' };
    }
  }

  function saveStudentInfo(info) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STUDENT_INFO_KEY, JSON.stringify(info));
      }
    } catch (err) {
      // ignore storage errors
    }
  }

  function computeVerifyCode(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return `CDA-${hash.toString(16).toUpperCase().padStart(8, '0').slice(0, 4)}`;
  }

  function getRankLabel(completedCount, totalStars, lang) {
    if (completedCount === 4 && totalStars >= 10) return lang === 'zh' ? 'Level 5 • 地球守護者' : 'Level 5 • Earth Guardian';
    if (completedCount >= 3) return lang === 'zh' ? 'Level 4 • 首席氣候偵探' : 'Level 4 • Master Detective';
    if (completedCount >= 2) return lang === 'zh' ? 'Level 3 • 氣候偵探' : 'Level 3 • Climate Detective';
    if (completedCount >= 1) return lang === 'zh' ? 'Level 2 • 初級偵探' : 'Level 2 • Junior Detective';
    return lang === 'zh' ? 'Level 1 • 見習偵探' : 'Level 1 • Rookie Detective';
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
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

  function hasCjkChars(str) {
    return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(String(str || ''));
  }

  function generateReportCardDataUrl(info) {
    const l = state.lang || 'en';
    const isZh = l === 'zh';
    const p = CS.Missions ? CS.Missions.getProgress() : { stars: {}, scores: {}, lockedParts: {}, stageMeta: {}, inquiryLog: {} };
    const missions = CS.MISSIONS || [];
    const stars = p.stars || {};
    const scores = p.scores || {};
    const locked = p.lockedParts || {};
    const meta = p.stageMeta || {};
    const inq = p.inquiryLog || { hypothesis: '', testedPlans: [], reasoningPassed: false };

    const totalScore = (Number(scores.m1) || 0) + (Number(scores.m2) || 0) + (Number(scores.m3) || 0) + (Number(scores.m4) || 0);
    const totalStars = (Number(stars.m1) || 0) + (Number(stars.m2) || 0) + (Number(stars.m3) || 0) + (Number(stars.m4) || 0);
    const completed = ['m1', 'm2', 'm3', 'm4'].filter((id) => (Number(stars[id]) || 0) > 0).length;
    const rankStr = getRankLabel(completed, totalStars, l);
    const stamp = new Date().toLocaleString(isZh ? 'zh-HK' : 'en-GB', { hour12: false });
    const verifyCode = computeVerifyCode(`${info.cls}|${info.no}|${info.name}|${totalScore}|${totalStars}|${completed}`);

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    const displayFont = '"Fredoka", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const bodyFont = '"Nunito Sans", "Chiron GoRound TC", "PingFang TC", "Hiragino Maru Gothic ProN", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", Arial, sans-serif';
    const studentCjkFont = '"PingFang TC", "Hiragino Sans CNS", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans CJK TC", "Heiti TC", "Chiron GoRound TC", Arial, sans-serif';
    const font = bodyFont;

    // Background
    ctx.fillStyle = '#F0F7FC';
    ctx.fillRect(0, 0, 1200, 760);

    // Card frame
    ctx.fillStyle = '#FFFFFF';
    drawRoundRect(ctx, 28, 28, 1144, 704, 24);
    ctx.fill();
    ctx.strokeStyle = '#CBE0F2';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header banner
    const grad = ctx.createLinearGradient(28, 28, 1172, 168);
    grad.addColorStop(0, '#154E96');
    grad.addColorStop(0.55, '#1E72BF');
    grad.addColorStop(1, '#20B2AA');
    ctx.save();
    drawRoundRect(ctx, 28, 28, 1144, 144, 24);
    ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(28, 28, 1144, 144);
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 34px ${displayFont}`;
    ctx.fillText('CLIMATE DETECTIVE ADVENTURE', 64, 88);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = `700 22px ${font}`;
    ctx.fillText(isZh ? '學生學習成績表' : 'Student Learning Report Card', 64, 128);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#DBEAFE';
    ctx.font = `600 18px ${font}`;
    ctx.fillText(stamp, 1136, 90);
    ctx.fillStyle = '#FDE047';
    ctx.font = `700 18px ${displayFont}`;
    ctx.fillText(rankStr, 1136, 126);
    ctx.textAlign = 'left';

    // Student info strip
    ctx.fillStyle = '#F8FAFC';
    drawRoundRect(ctx, 56, 196, 1088, 66, 14);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `700 16px ${font}`;
    ctx.fillText(isZh ? '班別 Class' : 'Class', 82, 222);
    ctx.fillText(isZh ? '學號 No.' : 'Class No.', 290, 222);
    ctx.fillText(isZh ? '學生姓名 Name' : 'Student Name', 490, 222);
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${font}`;
    ctx.fillText(info.cls || '—', 82, 249);
    ctx.fillText(info.no || '—', 290, 249);
    const displayName = info.name || (isZh ? '未填寫' : 'Not Entered');
    ctx.font = `700 22px ${hasCjkChars(displayName) ? studentCjkFont : bodyFont}`;
    ctx.fillText(displayName, 490, 249);

    // 2 KPI summary cards (Stars-only system)
    const kpis = [
      { label: isZh ? '完成關卡 Missions' : 'Missions Completed', val: `${completed} / 4`, bg: '#ECFDF5', border: '#6EE7B7', color: '#047857' },
      { label: isZh ? '獲得星數 Total Stars' : 'Total Stars', val: `${totalStars} / 12 ★`, bg: '#FFFBEB', border: '#FCD34D', color: '#B45309' }
    ];
    kpis.forEach((k, idx) => {
      const kx = 56 + idx * 556;
      ctx.fillStyle = k.bg;
      drawRoundRect(ctx, kx, 286, 532, 92, 16);
      ctx.fill();
      ctx.strokeStyle = k.border;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.font = `700 17px ${font}`;
      ctx.fillText(k.label, kx + 24, 318);
      ctx.fillStyle = k.color;
      ctx.font = `700 32px ${displayFont}`;
      ctx.fillText(k.val, kx + 24, 358);
    });

    // Stage breakdown table header (clean 4-column Stars-only layout)
    const cols = [78, 600, 770, 960];
    ctx.fillStyle = '#1E3A5F';
    drawRoundRect(ctx, 56, 404, 1088, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 17px ${displayFont}`;
    const headers = isZh
      ? ['任務關卡', '狀態', '星等', '完成紀錄']
      : ['Mission', 'Status', 'Stars', 'Record'];
    headers.forEach((h, i) => ctx.fillText(h, cols[i], 432));

    missions.forEach((m, idx) => {
      const ry = 456 + idx * 58;
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      drawRoundRect(ctx, 56, ry, 1088, 52, 8);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const st = Number(stars[m.id]) || 0;
      const done = st > 0;
      const usedAnswer = Boolean(
        locked[`${m.id}_model`] ||
          (m.id === 'm2' && locked.m2_quiz) ||
          (m.id === 'm3' && locked.m3_pred) ||
          (m.id === 'm4' && locked.m4_rescue)
      );
      const rawTitle = (m.title && (m.title[l] || m.title.en)) || m.id;
      const shortTitle = rawTitle.length > 48 ? `${rawTitle.slice(0, 47)}…` : rawTitle;

      ctx.fillStyle = '#0F172A';
      ctx.font = `700 17px ${font}`;
      ctx.fillText(shortTitle, cols[0], ry + 32);

      ctx.fillStyle = done ? '#15803D' : '#64748B';
      ctx.font = `700 16px ${font}`;
      ctx.fillText(done ? (isZh ? '已完成' : 'Done') : (isZh ? '未完成' : 'Pending'), cols[1], ry + 32);

      ctx.fillStyle = '#D97706';
      ctx.font = `700 20px ${displayFont}`;
      ctx.fillText('★'.repeat(st) + '☆'.repeat(3 - st), cols[2], ry + 32);

      ctx.fillStyle = !done ? '#94A3B8' : usedAnswer ? '#B45309' : '#059669';
      ctx.font = `700 16px ${font}`;
      ctx.fillText(
        !done ? (isZh ? '未開始' : 'Not started') : usedAnswer ? (isZh ? '曾看答案' : 'Used Answer') : (isZh ? '獨立完成' : 'Independent'),
        cols[3],
        ry + 32
      );
    });

    // Footer (clean Verify ID only)
    ctx.textAlign = 'right';
    ctx.fillStyle = '#154E96';
    ctx.font = `700 17px ${displayFont}`;
    ctx.fillText(`Verify ID: ${verifyCode}`, 1144, 712);
    ctx.textAlign = 'left';

    return { dataUrl: canvas.toDataURL('image/png'), verifyCode };
  }

  function setReportViewVisible(visible) {
    const reportEl = document.getElementById('report-screen');
    const hudEl = document.querySelector('#app-shell .eco-hud-strip');
    const stageEl = document.getElementById('canvas-stage');
    const deckEl = document.getElementById('palette-panel');
    if (reportEl) reportEl.classList.toggle('hidden', !visible);
    if (hudEl) hudEl.classList.toggle('hidden', visible);
    if (stageEl) stageEl.classList.toggle('hidden', visible);
    if (deckEl) deckEl.classList.toggle('hidden', visible);
  }

  function returnFromReportPage() {
    playSfx('uiClick');
    const target = reportReturnTarget || { mode: 'intro', missionId: null };
    if (target.mode === 'sandbox') {
      showWorkspace();
      if (CS.Sandbox) CS.Sandbox.enterSandbox();
      updateTopBarLabels();
      return;
    }
    if (target.mode === 'mission' && target.missionId && CS.Missions) {
      showWorkspace();
      CS.Missions.loadMission(target.missionId);
      updateTopBarLabels();
      return;
    }
    showIntro();
  }

  function openReportCardModal(opts) {
    const page = document.getElementById('report-screen');
    if (!page || !CS.Missions) return;
    if (CS.Charts) CS.Charts.pause();
    if (state.mode !== 'report') {
      reportReturnTarget = {
        mode: state.mode === 'intro' ? 'intro' : (state.mode === 'sandbox' ? 'sandbox' : 'mission'),
        missionId: state.activeMissionId || 'm1'
      };
    }
    lastReportOpts = opts || null;
    state.mode = 'report';

    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
    }
    const introEl = document.getElementById('intro-screen');
    const appEl = document.getElementById('app-shell');
    if (introEl) introEl.classList.add('hidden');
    if (appEl) appEl.classList.remove('hidden');
    setReportViewVisible(true);
    updateTopBarLabels();
    if (CS.Missions && typeof CS.Missions.renderStageNav === 'function') {
      CS.Missions.renderStageNav();
    }

    const l = state.lang || 'en';
    const isZh = l === 'zh';
    const fromComplete = Boolean(opts && opts.fromStage4Complete);
    const info = loadStudentInfo();
    const p = CS.Missions.getProgress() || { stars: {}, scores: {} };
    const totalScore = CS.Missions.getTotalScore ? CS.Missions.getTotalScore() : 0;
    const totalStars = ['m1', 'm2', 'm3', 'm4'].reduce((acc, id) => acc + (Number(p.stars && p.stars[id]) || 0), 0);

    const completedCount = ['m1', 'm2', 'm3', 'm4'].filter((id) => (Number(p.stars && p.stars[id]) || 0) > 0).length;
    const completeBannerHtml = fromComplete
      ? `<div class="rc-complete-banner">
          <strong>${isZh ? `🎉 恭喜完成全部 4 關！（Stage 4：${'★'.repeat(opts.earned || 0)}${'☆'.repeat(3 - (opts.earned || 0))} ${opts.earned || 0}/3 星）` : `🎉 Stage 4 Complete! (${'★'.repeat(opts.earned || 0)}${'☆'.repeat(3 - (opts.earned || 0))} ${opts.earned || 0}/3 Stars)`}</strong>
          ${opts.fact ? `<div class="rc-complete-fact">${opts.fact}</div>` : ''}
        </div>`
      : '';

    const initialPng = generateReportCardDataUrl(info);

    page.innerHTML = `
      <main class="rc-page-main">
        <div class="rc-page-card">
          <div class="rc-card-topbar">
            <button type="button" id="btn-rc-back" class="btn rc-back-btn">
              ← ${isZh ? '返回' : 'Back'}
            </button>
            <h1 class="rc-card-title">${isZh ? '學生學習成績表' : 'Student Report Card'}</h1>
            <div class="rc-card-topbar-spacer" aria-hidden="true"></div>
          </div>
          ${completeBannerHtml}
          <div class="rc-page-top-grid">
            <div class="rc-page-controls">
              <div class="rc-page-kpi-row">
                <div class="rc-mini-kpi rc-mini-kpi-green">
                  <span>${isZh ? '完成關卡' : 'Missions'}</span>
                  <strong>${completedCount}/4</strong>
                </div>
                <div class="rc-mini-kpi rc-mini-kpi-amber">
                  <span>${isZh ? '獲得星數' : 'Total Stars'}</span>
                  <strong>${totalStars}/12 ★</strong>
                </div>
              </div>
              <p class="rc-page-intro">
                ${isZh ? '填寫學生資料後，右側會即時更新成績表預覽，點擊即可下載 PNG。' : 'Enter your student details below. The preview updates live and is ready to download as PNG.'}
              </p>
              <div class="rc-form-grid">
                <label class="rc-field">
                  <span>${isZh ? '班別' : 'Class'}</span>
                  <input id="rc-class" class="rc-input" type="text" maxlength="12" placeholder="1A" value="${info.cls.replace(/"/g, '&quot;')}">
                </label>
                <label class="rc-field">
                  <span>${isZh ? '學號' : 'No.'}</span>
                  <input id="rc-no" class="rc-input" type="text" maxlength="6" placeholder="05" value="${info.no.replace(/"/g, '&quot;')}">
                </label>
                <label class="rc-field rc-field-wide">
                  <span>${isZh ? '學生姓名' : 'Student Name'}</span>
                  <input id="rc-name" class="rc-input" type="text" maxlength="32" placeholder="${isZh ? '陳大文 / Chan Tai Man' : 'Chan Tai Man'}" value="${info.name.replace(/"/g, '&quot;')}">
                </label>
              </div>
              <div class="rc-page-actions">
                <button type="button" class="btn rc-download-btn" id="btn-rc-download">${isZh ? '下載 PNG 成績表' : 'Download PNG Report Card'}</button>
                ${fromComplete ? `<button type="button" class="btn rc-sandbox-btn" id="btn-rc-sandbox">${isZh ? '進入沙盒探索' : 'Enter Sandbox'}</button>` : ''}
              </div>
              <div class="rc-ipad-tip-box">
                ${isZh ? 'iPad 提示：如未自動下載，可長按成績表圖片儲存至「相片」。' : 'iPad tip: if download does not start automatically, press and hold the preview image to Save to Photos.'}
              </div>
            </div>
            <div id="rc-preview-wrap" class="rc-preview-wrap rc-page-preview">
              <img id="rc-preview-img" class="rc-preview-img" src="${initialPng.dataUrl}" alt="Report Card Preview">
            </div>
          </div>
        </div>
      </main>
    `;

    const backBtn = document.getElementById('btn-rc-back');
    const sbBtn = document.getElementById('btn-rc-sandbox');
    const dlBtn = document.getElementById('btn-rc-download');
    const clsInput = document.getElementById('rc-class');
    const noInput = document.getElementById('rc-no');
    const nameInput = document.getElementById('rc-name');
    const pImg = document.getElementById('rc-preview-img');

    const readFormInfo = () => ({
      cls: (clsInput && clsInput.value.trim()) || '',
      no: (noInput && noInput.value.trim()) || '',
      name: (nameInput && nameInput.value.trim()) || ''
    });

    const refreshPreview = () => {
      const nextInfo = readFormInfo();
      saveStudentInfo(nextInfo);
      const { dataUrl } = generateReportCardDataUrl(nextInfo);
      if (pImg) pImg.src = dataUrl;
      return { nextInfo, dataUrl };
    };

    [clsInput, noInput, nameInput].forEach((inp) => {
      if (inp) inp.addEventListener('input', refreshPreview);
    });

    // Re-render preview once self-hosted fonts finish loading so text metrics & glyphs stay sharp
    waitForFontsReady(1000).then(() => {
      if (document.getElementById('rc-preview-img')) {
        refreshPreview();
      }
    });

    if (backBtn) backBtn.addEventListener('click', returnFromReportPage);
    if (sbBtn) {
      sbBtn.addEventListener('click', () => {
        playSfx('uiClick');
        showWorkspace();
        if (CS.Sandbox) CS.Sandbox.enterSandbox();
        updateTopBarLabels();
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        waitForFontsReady(1000).then(() => {
          const { nextInfo, dataUrl } = refreshPreview();
          const safeCls = (nextInfo.cls || 'S1').replace(/[^a-zA-Z0-9_-]/g, '');
          const safeNo = (nextInfo.no || '00').replace(/[^a-zA-Z0-9_-]/g, '');
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `climate-report-${safeCls}-${safeNo}.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          playSfx('checkPass');
        });
      });
    }
  }

  function renderTeacherConsoleBody() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay || !CS.Missions) return;
    const l = state.lang || 'en';
    const isZh = l === 'zh';
    const p = CS.Missions.getProgress();
    const demoOn = Boolean(p && p.teacherDemoUnlock);

    overlay.innerHTML = `
      <div class="modal-card tc-modal" style="max-width:500px;">
        <h2 class="modal-title">${isZh ? '教師課堂控制台' : 'Teacher Classroom Console'}</h2>
        <div class="tc-list">
          <div class="tc-row">
            <div>
              <strong>${isZh ? '示範全解鎖（4 關全開）' : 'Unlock All 4 Stages (Demo Mode)'}</strong>
              <p>${isZh ? '方便老師講解任意關卡，不會改動學生星數。' : 'Jump to any stage for class demos without changing stars.'}</p>
            </div>
            <button id="btn-tc-unlock" class="btn tc-toggle-btn${demoOn ? ' is-on' : ''}" type="button">${demoOn ? (isZh ? '已開啟' : 'ON') : (isZh ? '已關閉' : 'OFF')}</button>
          </div>
          <div class="tc-row">
            <div>
              <strong>${isZh ? '學生成績表' : 'Student Report Card'}</strong>
              <p>${isZh ? '檢視或匯出本機學生的 PNG 成績表。' : 'Preview or export this device’s PNG report card.'}</p>
            </div>
            <button id="btn-tc-report" class="btn btn-secondary" type="button">${isZh ? '開啟' : 'Open'}</button>
          </div>
          <div class="tc-row tc-row-danger">
            <div>
              <strong>${isZh ? '清除本機進度' : "Clear This Device's Progress"}</strong>
              <p>${isZh ? '重設此裝置的星等、沙盒存檔、姓名與教學紀錄，供下一位學生使用。' : 'Wipe stars, sandbox save, student name & guide flag on this device for the next student.'}</p>
            </div>
            <button id="btn-tc-reset" class="btn btn-danger" type="button">${isZh ? '清除本機' : 'Clear Device'}</button>
          </div>
        </div>
        <div class="modal-actions" style="margin-top:14px;">
          <button id="btn-tc-close" class="btn btn-primary" type="button">${isZh ? '完成' : 'Done'}</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    const closeTc = () => {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
    };
    const closeBtn = document.getElementById('btn-tc-close');
    if (closeBtn) closeBtn.addEventListener('click', closeTc);
    overlay.onclick = (ev) => { if (ev.target === overlay) closeTc(); };

    const unlockBtn = document.getElementById('btn-tc-unlock');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        const next = !CS.Missions.getProgress().teacherDemoUnlock;
        CS.Missions.setTeacherDemoUnlock(next);
        if (state.mode === 'intro') renderIntro();
        renderTeacherConsoleBody();
      });
    }

    const reportBtn = document.getElementById('btn-tc-report');
    if (reportBtn) {
      reportBtn.addEventListener('click', () => openReportCardModal());
    }

    const resetBtn = document.getElementById('btn-tc-reset');
    if (resetBtn) {
      let armed = false;
      resetBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          resetBtn.classList.add('tc-danger-confirm');
          resetBtn.textContent = isZh ? '確定清除本機？' : 'Confirm Clear?';
          return;
        }
        CS.Missions.resetAllStudentProgress();
        closeTc();
        showIntro();
        showNoticeToast(isZh ? '已清除本機進度，回到全新狀態！' : 'This device has been reset for the next student!');
        playSfx('checkPass');
      });
    }
  }

  function openTeacherConsoleModal() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    let unlocked = false;
    try {
      unlocked = Boolean(global.sessionStorage && global.sessionStorage.getItem(TEACHER_SESSION_KEY) === 'true');
    } catch (err) {
      unlocked = false;
    }
    if (unlocked) {
      renderTeacherConsoleBody();
      return;
    }
    const l = state.lang || 'en';
    const isZh = l === 'zh';
    overlay.innerHTML = `
      <div class="modal-card tc-modal" style="max-width:400px;">
        <h2 class="modal-title">${isZh ? '教師驗證' : 'Teacher Verification'}</h2>
        <p class="modal-body-text">${isZh ? '請輸入教師 PIN 碼以開啟課堂控制台：' : 'Enter the Teacher PIN to open the Classroom Console:'}</p>
        <input id="tc-pin-input" class="rc-input tc-pin-input" type="password" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="24" placeholder="PIN" aria-label="Teacher PIN">
        <div id="tc-pin-err" class="eco-rescue-status hidden"></div>
        <div class="modal-actions" style="margin-top:14px;">
          <button id="btn-tc-cancel" class="btn btn-ghost" type="button">${isZh ? '取消' : 'Cancel'}</button>
          <button id="btn-tc-submit" class="btn btn-primary" type="button">${isZh ? '解鎖' : 'Unlock'}</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    const closePin = () => {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
    };
    const pinInput = document.getElementById('tc-pin-input');
    const pinErr = document.getElementById('tc-pin-err');
    const cancelBtn = document.getElementById('btn-tc-cancel');
    const submitBtn = document.getElementById('btn-tc-submit');

    const tryUnlock = () => {
      const expected = String(CS.TEACHER_PIN || 'Blmcsswcw');
      const entered = pinInput ? pinInput.value.trim() : '';
      if (entered === expected) {
        try {
          if (global.sessionStorage) global.sessionStorage.setItem(TEACHER_SESSION_KEY, 'true');
        } catch (err) {
          // ignore
        }
        playSfx('checkPass');
        renderTeacherConsoleBody();
      } else if (pinErr) {
        playSfx('error');
        pinErr.classList.remove('hidden');
        pinErr.textContent = isZh ? 'PIN 碼不正確，請再試一次。' : 'Incorrect PIN. Please try again.';
        if (pinInput) {
          pinInput.value = '';
          pinInput.focus();
        }
      }
    };

    if (cancelBtn) cancelBtn.addEventListener('click', closePin);
    if (submitBtn) submitBtn.addEventListener('click', tryUnlock);
    if (pinInput) {
      pinInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') tryUnlock();
      });
      pinInput.focus({ preventScroll: true });
    }
    overlay.onclick = (ev) => { if (ev.target === overlay) closePin(); };
  }

  const state = {
    lang: 'en',
    mode: 'intro',
    activeMissionId: null,
    allowedFactorIds: [],
    shuffledDeckOrder: null,
    ghostSlots: null,
    sandboxRan: false,
    nodes: {},
    edges: [],
    pendingSourceId: null,
    hintClicks: 0,
    totalHintsUsed: 0,
    wrongAttempts: 0
  };

  function getText(key) {
    const lang = state.lang || 'en';
    const dict = (CS.I18N && (CS.I18N[lang] || CS.I18N.en)) || {};
    return dict[key] || key;
  }

  function showIntro() {
    if (CS.Charts) CS.Charts.pause();
    if (CS.Canvas && typeof CS.Canvas.closeAllPopovers === 'function') {
      CS.Canvas.closeAllPopovers();
    }
    state.mode = 'intro';
    setReportViewVisible(false);
    const introEl = document.getElementById('intro-screen');
    const appEl = document.getElementById('app-shell');
    if (introEl) introEl.classList.remove('hidden');
    if (appEl) appEl.classList.add('hidden');
    renderIntro();
  }

  function showWorkspace() {
    setReportViewVisible(false);
    const introEl = document.getElementById('intro-screen');
    const appEl = document.getElementById('app-shell');
    if (introEl) introEl.classList.add('hidden');
    if (appEl) appEl.classList.remove('hidden');
  }

  function renderIntro() {
    if (!CS.Intro || !CS.Missions) return;
    CS.Intro.render(state.lang, CS.Missions.getProgress(), {
      onToggleLang: toggleLanguage,
      onOpenReport: openReportCardModal,
      onOpenTeacher: openTeacherConsoleModal,
      onStartMission: (missionId) => {
        showWorkspace();
        CS.Missions.loadMission(missionId || 'm1');
        updateTopBarLabels();
      },
      onStartSandbox: () => {
        showWorkspace();
        if (CS.Sandbox) CS.Sandbox.enterSandbox();
        updateTopBarLabels();
      }
    });
  }

  function updateTopBarLabels() {
    const isSandbox = state.mode === 'sandbox';
    const l = state.lang || 'en';
    const hintBtn = document.getElementById('btn-hint');
    const checkBtn = document.getElementById('btn-check');
    const resetBtn = document.getElementById('btn-reset');
    const badgesBtn = document.getElementById('btn-badges');
    const wsGuideBtn = document.getElementById('btn-ws-guide');
    const presetsBtn = document.getElementById('btn-presets');
    const langBtn = document.getElementById('btn-lang');
    const homeBtn = document.getElementById('btn-home');
    const arrangeText = document.getElementById('auto-arrange-text');
    const exportToggle = document.getElementById('btn-export-toggle');
    const saveHudBtn = document.getElementById('btn-hud-save');
    const loadHudBtn = document.getElementById('btn-hud-load');
    const importHudBtn = document.getElementById('btn-hud-import');
    const pngHudBtn = document.getElementById('btn-hud-png');
    const combosLbl = document.getElementById('combos-label');
    const trendHead = document.getElementById('trend-chart-heading');

    const hudMissionBtns = document.getElementById('hud-mission-btns');
    const hudSandboxBtns = document.getElementById('hud-sandbox-btns');
    if (hudMissionBtns) hudMissionBtns.classList.toggle('hidden', isSandbox);
    if (hudSandboxBtns) hudSandboxBtns.classList.toggle('hidden', !isSandbox);

    if (hintBtn) {
      hintBtn.textContent = l === 'zh' ? '💡 提示' : '💡 Hint';
      hintBtn.classList.toggle('hidden', isSandbox);
    }
    if (checkBtn) {
      checkBtn.textContent = l === 'zh' ? '檢查 ✓' : 'Check ✓';
      checkBtn.classList.remove('hidden');
    }
    if (resetBtn) {
      resetBtn.textContent = l === 'zh' ? '重設關卡' : 'Reset Stage';
      resetBtn.classList.toggle('hidden', isSandbox);
    }

    const trendBtnLabel = document.getElementById('trend-btn-label');
    const trendBtn = document.getElementById('btn-hud-trend');
    if (trendBtnLabel) trendBtnLabel.textContent = l === 'zh' ? '趨勢' : 'Trend';
    if (trendBtn) trendBtn.setAttribute('aria-label', l === 'zh' ? '開啟趨勢圖' : 'Open Trend Graph');

    if (badgesBtn) {
      const p = CS.Missions ? CS.Missions.getProgress() : { stars: {} };
      const done = ['m1', 'm2', 'm3', 'm4'].filter((id) => (p.stars && p.stars[id]) > 0).length;
      badgesBtn.innerHTML = `${TROPHY_SVG}<span id="badges-count">${done}/4</span>`;
      badgesBtn.setAttribute('aria-label', l === 'zh' ? `徽章與連結 (${done}/4)` : `Badges and Combos (${done}/4)`);
    }
    if (wsGuideBtn) {
      wsGuideBtn.textContent = l === 'zh' ? '偵探手冊' : 'Field Guide';
      wsGuideBtn.classList.remove('hidden');
    }
    if (presetsBtn) {
      presetsBtn.textContent = l === 'zh' ? '預設情境' : 'Presets';
      presetsBtn.classList.toggle('hidden', !isSandbox);
    }

    if (langBtn) langBtn.textContent = 'EN / 中文';
    if (homeBtn) {
      const homeLabel = getText('homeBtn');
      homeBtn.setAttribute('aria-label', homeLabel);
      homeBtn.setAttribute('title', homeLabel);
    }
    if (arrangeText) arrangeText.textContent = l === 'zh' ? '自動排列' : 'Auto-Arrange';
    if (exportToggle) exportToggle.textContent = l === 'zh' ? '匯出 ▾' : 'Export ▾';
    if (saveHudBtn) saveHudBtn.textContent = l === 'zh' ? '儲存專案 (.json)' : 'Save Project (.json)';
    if (loadHudBtn) loadHudBtn.textContent = l === 'zh' ? '載入本機存檔' : 'Load Saved';
    if (importHudBtn) importHudBtn.textContent = l === 'zh' ? '匯入 .json 檔案' : 'Import .json';
    if (pngHudBtn) pngHudBtn.textContent = l === 'zh' ? '匯出 PNG' : 'Export PNG';
    if (combosLbl) combosLbl.textContent = l === 'zh' ? '連結：' : 'Combos:';
    if (trendHead) trendHead.textContent = getText('trendChartHeading');
    const trendResize = document.getElementById('trend-resize-handle');
    if (trendResize) {
      const resizeLabel = l === 'zh' ? '拖曳調整趨勢圖大小' : 'Drag to resize Trend Graph';
      trendResize.setAttribute('aria-label', resizeLabel);
      trendResize.setAttribute('title', l === 'zh' ? '拖曳調整大小' : 'Drag to resize');
    }
  }

  function openPresetsModal() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay || !CS.SANDBOX_PRESETS) return;
    const l = state.lang || 'en';
    const items = CS.SANDBOX_PRESETS.map(
      (p) => `<button type="button" class="btn modal-opt-btn eco-preset-pick" data-preset-id="${p.id}">${p.name[l] || p.name.en}</button>`
    ).join('');
    overlay.innerHTML = `
      <div class="modal-card">
        <h2 class="modal-title">${l === 'zh' ? '選擇沙盒情境預設' : 'Choose Sandbox Preset'}</h2>
        <div class="modal-options">${items}</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="btn-close-presets">${l === 'zh' ? '關閉' : 'Close'}</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');
    overlay.querySelectorAll('.eco-preset-pick').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (CS.Sandbox) CS.Sandbox.loadPreset(btn.dataset.presetId);
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        if (CS.Canvas) CS.Canvas.autoArrangeNodes();
      });
    });
    const cb = document.getElementById('btn-close-presets');
    if (cb) cb.addEventListener('click', () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; });
    overlay.onclick = (ev) => { if (ev.target === overlay) { overlay.classList.add('hidden'); overlay.innerHTML = ''; } };
  }

  function syncTrendModal() {
    if (!trendModalOpen) return;
    const modalSvg = document.getElementById('trend-modal-svg');
    const modalLegend = document.getElementById('trend-modal-legend');
    const srcSvg = document.getElementById('trend-chart');
    const srcLegend = document.getElementById('trend-legend');
    if (modalSvg && srcSvg) {
      modalSvg.innerHTML = srcSvg.innerHTML;
    }
    if (modalLegend && srcLegend) {
      modalLegend.innerHTML = '';
      srcLegend.querySelectorAll('.legend-pill').forEach((pill, idx) => {
        const clone = pill.cloneNode(true);
        const factorId = Object.keys(state.nodes || {})[idx];
        if (factorId && CS.Charts && typeof CS.Charts.toggleSeries === 'function') {
          clone.addEventListener('click', () => {
            CS.Charts.toggleSeries(factorId);
          });
        }
        modalLegend.appendChild(clone);
      });
    }
  }

  function closeTrendModal() {
    trendModalOpen = false;
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
    }
  }

  function openTrendExpandModal() {
    const overlay = document.getElementById('modal-overlay');
    const srcSvg = document.getElementById('trend-chart');
    if (!overlay || !srcSvg) return;
    if (CS.Charts) CS.Charts.renderTrendChart();
    const l = state.lang || 'en';
    trendModalOpen = true;
    overlay.innerHTML = `
      <div class="modal-card eco-trend-modal" style="max-width:740px;">
        <h2 class="modal-title">${getText('trendChartHeading')}</h2>
        <div class="eco-trend-modal-stage">
          <svg id="trend-modal-svg" viewBox="0 0 320 200" style="width:100%;height:auto;display:block;"></svg>
        </div>
        <div id="trend-modal-legend" class="trend-legend eco-trend-modal-legend"></div>
        <div class="modal-actions" style="margin-top:14px;">
          <button type="button" class="btn btn-primary" id="btn-close-trend-modal">${l === 'zh' ? '關閉' : 'Close'}</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');
    syncTrendModal();
    const cb = document.getElementById('btn-close-trend-modal');
    if (cb) cb.addEventListener('click', closeTrendModal);
    overlay.onclick = (ev) => {
      if (ev.target === overlay) closeTrendModal();
    };
  }

  function toggleLanguage() {
    state.lang = state.lang === 'en' ? 'zh' : 'en';
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hant' : 'en';

    if (state.mode === 'intro') {
      renderIntro();
      return;
    }
    if (state.mode === 'report') {
      openReportCardModal(lastReportOpts);
      return;
    }

    updateTopBarLabels();
    if (CS.Canvas) CS.Canvas.renderAll();
    if (CS.Charts) CS.Charts.renderAll();
    if (CS.Coach) CS.Coach.render(state.lang);
    if (CS.Missions) {
      CS.Missions.updateProgressBar();
      if (state.mode === 'mission') {
        CS.Missions.renderMissionExtra();
      }
    }
    if (CS.Sandbox && state.mode === 'sandbox') {
      CS.Sandbox.renderToolbar();
    }
  }

  function setupKeyboardNavigation() {
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (state.mode === 'report') {
          returnFromReportPage();
          return;
        }
        if (CS.Canvas) {
          CS.Canvas.closePopover();
          if (CS.Canvas.closeSliderPopover) CS.Canvas.closeSliderPopover();
        }
        if (CS.Intro && CS.Intro.isFieldGuideOpen && CS.Intro.isFieldGuideOpen()) {
          CS.Intro.closeFieldGuideModal();
        }
        if (CS.Missions) CS.Missions.closeModal();
        trendModalOpen = false;
        if (state.pendingSourceId) {
          state.pendingSourceId = null;
          if (CS.Canvas) CS.Canvas.renderNodes();
        }
        return;
      }

      const active = document.activeElement;
      if (
        active &&
        active.classList &&
        active.classList.contains('node-card') &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.key)
      ) {
        const nodeId = active.dataset.nodeId;
        const node = state.nodes[nodeId];
        if (!node) return;
        ev.preventDefault();
        const step = 20;
        if (ev.key === 'ArrowUp') node.y = Math.max(24, node.y - step);
        if (ev.key === 'ArrowDown') node.y = Math.min(600, node.y + step);
        if (ev.key === 'ArrowLeft') node.x = Math.max(24, node.x - step);
        if (ev.key === 'ArrowRight') node.x = Math.min(760, node.x + step);
        active.style.left = `${node.x}px`;
        active.style.top = `${node.y}px`;
        if (CS.Canvas) CS.Canvas.renderArrows();
      }
    });
  }

  function bootstrap() {
    if (typeof document !== 'undefined') {
      ['pointerdown', 'touchstart', 'keydown'].forEach((evt) => {
        document.addEventListener(evt, unlockAudio, { once: true, passive: true });
      });
    }
    if (CS.Engine && typeof CS.Engine.runSelfTest === 'function') {
      global.runSelfTest = CS.Engine.runSelfTest;
      const summary = CS.Engine.runSelfTest();
      console.log(`[SelfTest] ${summary.passed}/${summary.total} checks verified (${summary.failures.length} failures).`);
    }

    if (CS.Coach) CS.Coach.render(state.lang);

    if (CS.Canvas) {
      CS.Canvas.init({
        getState: () => state,
        onNodesChange: () => {
          if (CS.Charts) CS.Charts.renderAll();
          if (CS.Missions) CS.Missions.updateProgressBar();
        },
        onEdgesChange: () => {
          state.hintClicks = 0;
          if (CS.Missions) CS.Missions.updateProgressBar();
          if (CS.Charts && typeof CS.Charts.propagateLive === 'function') {
            CS.Charts.propagateLive();
          } else if (CS.Charts) {
            CS.Charts.renderAll();
          }
        },
        onSliderChange: (nodeId) => {
          if (CS.Charts && typeof CS.Charts.propagateLive === 'function') {
            CS.Charts.propagateLive(nodeId);
          } else if (CS.Charts) {
            CS.Charts.renderSimBars();
          }
        },
        onValidationFeedback: (res) => {
          if (!res.ok) {
            state.wrongAttempts = (state.wrongAttempts || 0) + 1;
            if (CS.Coach) CS.Coach.setMessage(res.message, 'oops');
          } else if (res.message && CS.Coach) {
            CS.Coach.setMessage(res.message, 'happy');
          }
        }
      });
    }

    if (CS.Charts) {
      CS.Charts.init({
        getState: () => state,
        onTick: () => {}
      });
    }

    if (CS.Missions) {
      CS.Missions.init({
        getState: () => state,
        onEnterSandbox: () => {
          showWorkspace();
          if (CS.Sandbox) CS.Sandbox.enterSandbox();
          updateTopBarLabels();
        },
        onGoHome: showIntro
      });
    }

    if (CS.Sandbox) {
      CS.Sandbox.init({
        getState: () => state
      });
    }

    const btnHint = document.getElementById('btn-hint');
    const btnCheck = document.getElementById('btn-check');
    const btnReset = document.getElementById('btn-reset');
    const btnLang = document.getElementById('btn-lang');
    const btnHome = document.getElementById('btn-home');
    const btnLogoHome = document.getElementById('btn-logo-home');
    const btnBadges = document.getElementById('btn-badges');
    const btnWsGuide = document.getElementById('btn-ws-guide');
    const btnPresets = document.getElementById('btn-presets');
    const btnExportToggle = document.getElementById('btn-export-toggle');
    const exportMenu = document.getElementById('export-menu');
    const btnHudSave = document.getElementById('btn-hud-save');
    const btnHudLoad = document.getElementById('btn-hud-load');
    const btnHudImport = document.getElementById('btn-hud-import');
    const sandboxFileInput = document.getElementById('sandbox-file-input');
    const btnHudPng = document.getElementById('btn-hud-png');
    const btnHudTrend = document.getElementById('btn-hud-trend');
    const trendDrawer = document.getElementById('trend-drawer');
    const trendDrawerHead = document.getElementById('trend-drawer-head');
    const btnTrendFocus = document.getElementById('btn-trend-focus');
    const btnTrendClose = document.getElementById('btn-trend-close');
    const btnTrendToggle = document.getElementById('btn-trend-toggle');
    const btnTrendExpand = document.getElementById('btn-trend-expand');

    if (btnHint) {
      btnHint.addEventListener('click', () => {
        playSfx('uiClick');
        if (CS.Missions) CS.Missions.handleHint();
      });
    }
    const canvasStageEl = document.getElementById('canvas-stage');
    if (canvasStageEl) {
      canvasStageEl.addEventListener('pointerdown', (ev) => {
        const t = ev.target;
        if (t && t.closest && t.closest('#coach-box, .eco-floating-hud, .node-card, .eco-slider-popover, .eco-arrow-popover, .eco-trend-drawer, .eco-zoom-pill')) {
          return;
        }
        if (CS.Coach && typeof CS.Coach.isCollapsed === 'function' && !CS.Coach.isCollapsed()) {
          CS.Coach.setCollapsed(true);
        }
      });
    }
    if (btnCheck) {
      btnCheck.addEventListener('click', () => {
        if (state.mode === 'sandbox' && CS.Sandbox && typeof CS.Sandbox.handleCheck === 'function') {
          CS.Sandbox.handleCheck();
        } else if (CS.Missions) {
          CS.Missions.handleCheck();
        }
      });
    }
    if (btnHudTrend && trendDrawer) {
      btnHudTrend.addEventListener('click', () => {
        playSfx('uiClick');
        const opening = trendDrawer.classList.contains('hidden');
        trendDrawer.classList.toggle('hidden', !opening);
        btnHudTrend.classList.toggle('is-active', opening);
        if (opening && CS.Charts) CS.Charts.renderTrendChart();
      });
    }
    if (btnTrendClose && trendDrawer) {
      btnTrendClose.addEventListener('click', () => {
        trendDrawer.classList.add('hidden');
        if (btnHudTrend) btnHudTrend.classList.remove('is-active');
      });
    }
    if (btnTrendFocus) {
      btnTrendFocus.addEventListener('click', () => {
        if (!CS.Charts || !CS.Charts.toggleFocusMode) return;
        const isFocus = CS.Charts.toggleFocusMode();
        const l = state.lang || 'en';
        btnTrendFocus.classList.toggle('is-active', isFocus);
        btnTrendFocus.textContent = isFocus ? (l === 'zh' ? '重點' : 'Focus') : (l === 'zh' ? '全部' : 'All');
      });
    }
    if (trendDrawer && trendDrawerHead) {
      let draggingDrawer = false;
      let dStartX = 0;
      let dStartY = 0;
      let dOrigLeft = 0;
      let dOrigTop = 0;
      trendDrawerHead.addEventListener('pointerdown', (ev) => {
        if (ev.target && ev.target.closest('button')) return;
        const stage = document.getElementById('canvas-stage');
        if (!stage) return;
        const sRect = stage.getBoundingClientRect();
        const dRect = trendDrawer.getBoundingClientRect();
        draggingDrawer = true;
        dStartX = ev.clientX;
        dStartY = ev.clientY;
        dOrigLeft = dRect.left - sRect.left;
        dOrigTop = dRect.top - sRect.top;
        trendDrawer.style.right = 'auto';
        trendDrawer.style.bottom = 'auto';
        trendDrawer.style.left = `${dOrigLeft}px`;
        trendDrawer.style.top = `${dOrigTop}px`;
        try {
          trendDrawerHead.setPointerCapture(ev.pointerId);
        } catch (err) {
          // ignore
        }
      });
      trendDrawerHead.addEventListener('pointermove', (ev) => {
        if (!draggingDrawer) return;
        const stage = document.getElementById('canvas-stage');
        if (!stage) return;
        const maxX = Math.max(8, stage.clientWidth - trendDrawer.offsetWidth - 8);
        const maxY = Math.max(8, stage.clientHeight - trendDrawer.offsetHeight - 8);
        const nextL = Math.max(8, Math.min(maxX, dOrigLeft + (ev.clientX - dStartX)));
        const nextT = Math.max(8, Math.min(maxY, dOrigTop + (ev.clientY - dStartY)));
        trendDrawer.style.left = `${nextL}px`;
        trendDrawer.style.top = `${nextT}px`;
      });
      const endDrawerDrag = () => { draggingDrawer = false; };
      trendDrawerHead.addEventListener('pointerup', endDrawerDrag);
      trendDrawerHead.addEventListener('pointercancel', endDrawerDrag);
    }

    const trendResizeHandle = document.getElementById('trend-resize-handle');
    if (trendDrawer && trendResizeHandle) {
      let resizingDrawer = false;
      let rStartX = 0;
      let rStartY = 0;
      let rOrigW = 0;
      let rOrigH = 0;
      let rCurLeft = 0;
      let rCurTop = 0;

      const applyTrendSize = (nextW, nextH) => {
        const stage = document.getElementById('canvas-stage');
        const maxW = stage ? Math.min(680, Math.max(260, stage.clientWidth - rCurLeft - 10)) : 680;
        const maxH = stage ? Math.min(540, Math.max(210, stage.clientHeight - rCurTop - 10)) : 540;
        const w = Math.max(260, Math.min(maxW, Math.round(nextW)));
        const h = Math.max(210, Math.min(maxH, Math.round(nextH)));
        trendDrawer.style.width = `${w}px`;
        trendDrawer.style.height = `${h}px`;
      };

      trendResizeHandle.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        const stage = document.getElementById('canvas-stage');
        if (!stage) return;
        const sRect = stage.getBoundingClientRect();
        const dRect = trendDrawer.getBoundingClientRect();
        resizingDrawer = true;
        rStartX = ev.clientX;
        rStartY = ev.clientY;
        rOrigW = dRect.width;
        rOrigH = dRect.height;
        rCurLeft = Math.max(8, dRect.left - sRect.left);
        rCurTop = Math.max(8, dRect.top - sRect.top);
        trendDrawer.style.right = 'auto';
        trendDrawer.style.bottom = 'auto';
        trendDrawer.style.left = `${rCurLeft}px`;
        trendDrawer.style.top = `${rCurTop}px`;
        trendDrawer.classList.add('is-resizing');
        try {
          trendResizeHandle.setPointerCapture(ev.pointerId);
        } catch (err) {
          // ignore
        }
      });

      trendResizeHandle.addEventListener('pointermove', (ev) => {
        if (!resizingDrawer) return;
        applyTrendSize(rOrigW + (ev.clientX - rStartX), rOrigH + (ev.clientY - rStartY));
      });

      const endResize = (ev) => {
        if (!resizingDrawer) return;
        resizingDrawer = false;
        trendDrawer.classList.remove('is-resizing');
        if (ev && ev.pointerId !== undefined) {
          try {
            trendResizeHandle.releasePointerCapture(ev.pointerId);
          } catch (err) {
            // ignore
          }
        }
        if (CS.Charts && typeof CS.Charts.renderTrendChart === 'function') {
          CS.Charts.renderTrendChart();
        }
      };

      trendResizeHandle.addEventListener('pointerup', endResize);
      trendResizeHandle.addEventListener('pointercancel', endResize);
      trendResizeHandle.addEventListener('keydown', (ev) => {
        const step = 20;
        const stage = document.getElementById('canvas-stage');
        const dRect = trendDrawer.getBoundingClientRect();
        if (stage) {
          const sRect = stage.getBoundingClientRect();
          rCurLeft = Math.max(8, dRect.left - sRect.left);
          rCurTop = Math.max(8, dRect.top - sRect.top);
        }
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          applyTrendSize(dRect.width + step, dRect.height);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          applyTrendSize(dRect.width - step, dRect.height);
        } else if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          applyTrendSize(dRect.width, dRect.height + step);
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          applyTrendSize(dRect.width, dRect.height - step);
        }
      });
    }
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        playSfx('uiClick');
        if (state.mode === 'sandbox' && CS.Sandbox) {
          CS.Sandbox.enterSandbox();
        } else if (CS.Missions) {
          CS.Missions.handleReset();
        }
      });
    }
    if (btnLang) {
      btnLang.addEventListener('click', () => {
        playSfx('uiClick');
        toggleLanguage();
      });
    }
    if (btnHome) {
      btnHome.addEventListener('click', () => {
        playSfx('uiClick');
        showIntro();
      });
    }
    if (btnLogoHome) {
      let pressTimer = null;
      let longPressed = false;
      const cancelPress = () => {
        if (pressTimer) {
          clearTimeout(pressTimer);
          pressTimer = null;
        }
      };
      btnLogoHome.addEventListener('pointerdown', () => {
        longPressed = false;
        cancelPress();
        pressTimer = setTimeout(() => {
          longPressed = true;
          openTeacherConsoleModal();
        }, 1200);
      });
      btnLogoHome.addEventListener('pointerup', cancelPress);
      btnLogoHome.addEventListener('pointerleave', cancelPress);
      btnLogoHome.addEventListener('pointercancel', cancelPress);
      btnLogoHome.addEventListener('click', () => {
        if (longPressed) {
          longPressed = false;
          return;
        }
        playSfx('uiClick');
        showIntro();
      });
    }
    if (btnBadges) {
      btnBadges.addEventListener('click', () => {
        playSfx('uiClick');
        const overlay = document.getElementById('modal-overlay');
        if (!overlay || !CS.Missions) return;
        const l = state.lang || 'en';
        const isZh = l === 'zh';
        const p = CS.Missions.getProgress() || { stars: {}, scores: {} };
        const edgesCount = (state.edges || []).length;
        const validCount = (state.edges || []).filter((e) => !e.invalid).length;
        const isMission = state.mode === 'mission' && state.activeMissionId;
        const currentMission = isMission ? (CS.MISSIONS || []).find((m) => m.id === state.activeMissionId) : null;
        const curStars = currentMission ? (Number(p.stars && p.stars[currentMission.id]) || 0) : 0;
        const curScore = currentMission ? (Number(p.scores && p.scores[currentMission.id]) || 0) : 0;
        const totalStars = ['m1', 'm2', 'm3', 'm4'].reduce((acc, id) => acc + (Number(p.stars && p.stars[id]) || 0), 0);

        const starIcons = (count) =>
          `<span class="eco-star-display" aria-label="${count} of 3 stars">${'★'.repeat(count)}<span class="eco-star-empty">${'☆'.repeat(3 - count)}</span></span>`;

        const currentStageBox = currentMission
          ? `<div class="eco-current-stage-stars">
              <div class="eco-current-stage-label">${isZh ? '目前關卡星星' : 'Current Stage Stars'}</div>
              <div class="eco-current-stage-name">${currentMission.title[l] || currentMission.title.en}</div>
              <div class="eco-current-stage-row">
                ${starIcons(curStars)}
                <strong>${curStars}/3 ${isZh ? '星' : 'Stars'}</strong>
              </div>
            </div>`
          : `<div class="eco-current-stage-stars">
              <div class="eco-current-stage-label">${isZh ? '目前總星數' : 'Total Earned Stars'}</div>
              <div class="eco-current-stage-row">
                <strong>${totalStars}/12 ★</strong>
              </div>
            </div>`;

        const starRulesHtml = `
          <div class="eco-star-rules">
            <div class="eco-star-rules-title">${isZh ? '如何獲得 3 顆星？（每項各 1 星）' : 'How to Earn All 3 Stars (1 Star Each)'}</div>
            <div class="eco-star-rule-row">${starIcons(1)}<span>${isZh ? '<strong>完成任務</strong>：完成所有必要因果連線' : '<strong>Mission Complete</strong>: finish required causal links'}</span></div>
            <div class="eco-star-rule-row">${starIcons(1)}<span>${isZh ? '<strong>獨立思考</strong>：未使用查看答案，且提示 ≤ 2 次' : '<strong>Smart Detective</strong>: no Show Answer &amp; ≤ 2 hints'}</span></div>
            <div class="eco-star-rule-row">${starIcons(1)}<span>${isZh ? '<strong>成功答題</strong>：答對該關科學檢查／挑戰問題' : '<strong>Quiz Master</strong>: answer the stage question correctly'}</span></div>
          </div>
        `;

        const items = (CS.MISSIONS || []).map((m) => {
          const stars = (p.stars && p.stars[m.id]) || 0;
          const score = (p.scores && p.scores[m.id]) || 0;
          const done = stars > 0;
          const isCur = currentMission && m.id === currentMission.id;
          return `<div class="eco-badge-row${done ? ' is-done' : ''}${isCur ? ' is-current' : ''}"><strong>${m.title[l] || m.title.en}</strong><span>${done ? `${stars}/3 ★` : (isZh ? '0/3 ☆ • 未完成' : '0/3 ☆ • Incomplete')}</span></div>`;
        }).join('');
        overlay.innerHTML = `
          <div class="modal-card" style="max-width:500px;">
            <h2 class="modal-title eco-title-with-icon">${TROPHY_SVG}<span>${isZh ? '徽章與目前連結' : 'Badges & Combos'}</span></h2>
            ${currentStageBox}
            ${starRulesHtml}
            <div class="eco-combo-summary">
              <span>${isZh ? '畫布有效連結' : 'Active Valid Combos'}:</span>
              <strong>${validCount}${edgesCount > validCount ? ` (+${edgesCount - validCount} !)` : ''}</strong>
            </div>
            <div class="eco-badge-list">${items}</div>
            <div class="modal-actions" style="margin-top:14px;">
              <button type="button" class="btn btn-secondary" id="btn-badges-report">${isZh ? '匯出成績表 (PNG)' : 'Export Report Card (PNG)'}</button>
              <button type="button" class="btn btn-primary" id="btn-close-badges">${isZh ? '關閉' : 'Close'}</button>
            </div>
          </div>
        `;
        overlay.classList.remove('hidden');
        const repBtn = document.getElementById('btn-badges-report');
        if (repBtn) repBtn.addEventListener('click', openReportCardModal);
        const cb = document.getElementById('btn-close-badges');
        if (cb) cb.addEventListener('click', () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; });
        overlay.onclick = (ev) => { if (ev.target === overlay) { overlay.classList.add('hidden'); overlay.innerHTML = ''; } };
      });
    }
    if (btnExportToggle && exportMenu) {
      btnExportToggle.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const isOpen = !exportMenu.classList.contains('hidden');
        exportMenu.classList.toggle('hidden', isOpen);
        btnExportToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      });
      document.addEventListener('click', (ev) => {
        if (!ev.target.closest || !ev.target.closest('.eco-export-wrap')) {
          exportMenu.classList.add('hidden');
          btnExportToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }
    if (btnWsGuide) {
      btnWsGuide.addEventListener('click', () => {
        playSfx('uiClick');
        if (CS.Intro) CS.Intro.openFieldGuideModal(state.lang);
      });
    }
    if (btnPresets) {
      btnPresets.addEventListener('click', () => {
        playSfx('uiClick');
        openPresetsModal();
      });
    }
    if (btnHudSave) {
      btnHudSave.addEventListener('click', () => {
        if (exportMenu) exportMenu.classList.add('hidden');
        if (btnExportToggle) btnExportToggle.setAttribute('aria-expanded', 'false');
        if (CS.Sandbox) CS.Sandbox.saveModel();
      });
    }
    if (btnHudLoad) {
      btnHudLoad.addEventListener('click', () => {
        if (exportMenu) exportMenu.classList.add('hidden');
        if (btnExportToggle) btnExportToggle.setAttribute('aria-expanded', 'false');
        if (CS.Sandbox) CS.Sandbox.loadModel();
      });
    }
    if (btnHudImport && sandboxFileInput) {
      btnHudImport.addEventListener('click', () => {
        if (exportMenu) exportMenu.classList.add('hidden');
        if (btnExportToggle) btnExportToggle.setAttribute('aria-expanded', 'false');
        sandboxFileInput.value = '';
        sandboxFileInput.click();
      });
      sandboxFileInput.addEventListener('change', () => {
        const file = sandboxFileInput.files && sandboxFileInput.files[0];
        if (file && CS.Sandbox && typeof CS.Sandbox.importModelFile === 'function') {
          CS.Sandbox.importModelFile(file);
        }
      });
    }
    if (btnHudPng) {
      btnHudPng.addEventListener('click', () => {
        if (exportMenu) exportMenu.classList.add('hidden');
        if (btnExportToggle) btnExportToggle.setAttribute('aria-expanded', 'false');
        if (CS.Sandbox) CS.Sandbox.exportCanvasPNG();
      });
    }
    if (btnTrendToggle) {
      btnTrendToggle.addEventListener('click', () => {
        const body = document.getElementById('trend-chart-body');
        if (body) body.classList.toggle('hidden');
      });
    }
    if (btnTrendExpand) {
      btnTrendExpand.addEventListener('click', openTrendExpandModal);
    }

    setupKeyboardNavigation();
    updateTopBarLabels();
    showIntro();
    playGameEntryOnce();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }

  CS.App = {
    getState: () => state,
    toggleLanguage,
    openReportCardModal,
    openTeacherConsoleModal,
    showIntro,
    showWorkspace,
    updateTopBarLabels,
    syncTrendModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
