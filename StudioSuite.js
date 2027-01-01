/**
 * StudioSuite.js
 * Offline-first upgrades across all game modes:
 * 1. Accessibility & Visual Polish (High Contrast, Large Text, Clear Font, Reduced Motion, Focus Rings, ARIA Live)
 * 2. Custom Money Ladder Prize Editor (15 levels, presets, prefix/suffix, milestones, localStorage)
 * 3. Quick Soundboard (authentic studio .mp3 cues with Stop/Fade, obeys mute & master volume)
 * 4. Host Cheat-Sheet Drawer & Dual-Screen Companion Host View (BroadcastChannel + localStorage, no window.open)
 * 5. Unified Picture & Audio Clue Engine (works across Classic Solo, No-Timer, Shuffle, Tournament, Rapid Fire)
 */
(function (window, document) {
  'use strict';

  var A11Y_KEY = 'wwtbam_accessibility_v1';
  var LADDER_KEY = 'wwtbam_custom_ladder_v1';
  var SYNC_CHANNEL_NAME = 'wwtbam_studio_sync_v1';
  var SYNC_STORAGE_KEY = 'wwtbam_studio_sync_snapshot_v1';
  var CMD_STORAGE_KEY = 'wwtbam_studio_sync_cmd_v1';

  var DEFAULT_CLASSIC_LADDER = [500, 1000, 1500, 2000, 2500, 5000, 10000, 20000, 30000, 50000, 75000, 125000, 250000, 500000, 1000000];
  var LADDER_PRESETS = {
    classic: {
      label: 'Classic 500–1M',
      prefix: 'Pts ',
      suffix: '',
      amounts: [500, 1000, 1500, 2000, 2500, 5000, 10000, 20000, 30000, 50000, 75000, 125000, 250000, 500000, 1000000]
    },
    original: {
      label: 'Original 100–1M',
      prefix: '$',
      suffix: '',
      amounts: [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000]
    },
    highroller: {
      label: 'High Roller 1K–5M',
      prefix: '$',
      suffix: '',
      amounts: [1000, 2500, 5000, 10000, 25000, 50000, 100000, 150000, 250000, 500000, 750000, 1000000, 2000000, 3000000, 5000000]
    },
    quick10x: {
      label: 'Mega 1K–10M',
      prefix: 'Pts ',
      suffix: '',
      amounts: [1000, 2000, 5000, 10000, 20000, 40000, 75000, 150000, 250000, 500000, 1000000, 2000000, 3500000, 5000000, 10000000]
    }
  };

  var SOUNDBOARD_CUES = [
    { id: 'lights_down', label: 'Lights Down', file: 'lights_down_classic.mp3', cat: 'tension' },
    { id: 'q1_ld', label: 'Q1–Q5 Bed', file: 'q1_to_q5_lights_down.mp3', cat: 'tension' },
    { id: 'fff_stabs', label: 'FFF Stabs', file: 'fastest_finger_3_stabs.mp3', cat: 'show' },
    { id: 'rules', label: 'Explain Rules', file: 'explain_rules.mp3', cat: 'show' },
    { id: 'ff', label: '50:50', file: 'fifty_fifty.mp3', cat: 'life' },
    { id: 'paf', label: 'Phone Start', file: 'paf_start.mp3', cat: 'life' },
    { id: 'ata_s', label: 'Audience In', file: 'ata_start.mp3', cat: 'life' },
    { id: 'ata_v', label: 'Audience Vote', file: 'ata_vote.mp3', cat: 'life' },
    { id: 'ata_e', label: 'Audience End', file: 'ata_end.mp3', cat: 'life' },
    { id: 'stq', label: 'Switch Flip', file: 'stq_new_question_flip.mp3', cat: 'life' },
    { id: 'q5', label: 'Q5 Win', file: 'q5_correct.mp3', cat: 'win' },
    { id: 'q10', label: 'Q10 Win', file: 'q10_correct.mp3', cat: 'win' },
    { id: 'q15', label: 'Top Prize Win', file: 'q15_correct.mp3', cat: 'win' },
    { id: 'over', label: 'Wrong / Over', file: 'game_over.mp3', cat: 'out' },
    { id: 'walk', label: 'Walk Away', file: 'walk_away_large.mp3', cat: 'out' },
    { id: 'comm_in', label: 'Break In', file: 'commercial_in.mp3', cat: 'show' },
    { id: 'comm_out', label: 'Break Out', file: 'commercial_out.mp3', cat: 'show' },
    { id: 'close', label: 'Close Theme', file: 'close_theme.mp3', cat: 'show' }
  ];

  var SYNTH_MELODIES = {
    'synth:ode': {
      title: 'Mystery Melody #1',
      notes: [
        [329.63, 0.35], [329.63, 0.35], [349.23, 0.35], [392.00, 0.35],
        [392.00, 0.35], [349.23, 0.35], [329.63, 0.35], [293.66, 0.35],
        [261.63, 0.35], [261.63, 0.35], [293.66, 0.35], [329.63, 0.35],
        [329.63, 0.52], [293.66, 0.18], [293.66, 0.65]
      ]
    },
    'synth:fifth': {
      title: 'Famous Four-Note Motif',
      notes: [
        [392.00, 0.22], [392.00, 0.22], [392.00, 0.22], [311.13, 0.95],
        [0, 0.22],
        [349.23, 0.22], [349.23, 0.22], [349.23, 0.22], [293.66, 1.05]
      ]
    },
    'synth:fanfare': {
      title: 'Stage Brass Fanfare',
      notes: [
        [261.63, 0.2], [329.63, 0.2], [392.00, 0.2], [523.25, 0.55],
        [392.00, 0.18], [523.25, 0.8]
      ]
    }
  };

  function safeGet(key) {
    try { return window.localStorage ? window.localStorage.getItem(key) : null; } catch (e) { return null; }
  }
  function safeSet(key, val) {
    try { if (window.localStorage) window.localStorage.setItem(key, val); } catch (e) {}
  }
  function safeJsonParse(str, fallback) {
    try {
      var v = JSON.parse(str);
      return v && typeof v === 'object' ? v : fallback;
    } catch (e) { return fallback; }
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function stripHtml(s) {
    return String(s == null ? '' : s)
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }
  function getMasterVol() {
    if (window.isGameMuted) return 0;
    if (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number') {
      return Math.max(0, Math.min(1, window.MillionaireFeatures.masterVolume));
    }
    return 0.85;
  }
  function notify(msg) {
    if (typeof window.showToastNotification === 'function') {
      window.showToastNotification(msg);
    }
  }
  function getRoomIdFromUrl() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = String(params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      return raw.length >= 4 ? raw : '';
    } catch (e) {
      var m = /[?&]room=([A-Za-z0-9]{4,12})(?:&|$)/.exec(String(window.location.search || ''));
      return m ? m[1].toUpperCase() : '';
    }
  }
  function isHostMonitorMode() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      return params.get('view') === 'host' || params.get('role') === 'host';
    } catch (e) {
      return /[?&](?:view=host|role=host)(?:&|$)/.test(String(window.location.search || ''));
    }
  }
  function buildRoomUrls(roomId) {
    var base = window.location.origin + window.location.pathname;
    return {
      hostUrl: base + '?view=host&room=' + encodeURIComponent(roomId),
      playerUrl: base + '?room=' + encodeURIComponent(roomId) + '&role=player'
    };
  }
  function copyTextWithFeedback(text, btnEl, origLabel) {
    var done = function () {
      if (btnEl) {
        var prev = origLabel || btnEl.textContent;
        btnEl.textContent = 'Copied!';
        setTimeout(function () { btnEl.textContent = prev; }, 1600);
      }
      notify('Link copied to clipboard.');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text);
        done();
      });
    } else {
      fallbackCopy(text);
      done();
    }
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  /* =========================================================================
   * 1. ACCESSIBILITY & VISUAL POLISH
   * ========================================================================= */
  var a11yState = {
    highContrast: false,
    largeText: '1', // '1' | '1.12' | '1.24'
    clearFont: false,
    reducedMotion: false,
    focusRings: true,
    ariaAnnouncements: true
  };

  function loadA11y() {
    var saved = safeJsonParse(safeGet(A11Y_KEY), null);
    if (saved) {
      a11yState.highContrast = !!saved.highContrast;
      a11yState.largeText = (saved.largeText === '1.12' || saved.largeText === '1.24') ? saved.largeText : '1';
      a11yState.clearFont = !!saved.clearFont;
      a11yState.reducedMotion = !!saved.reducedMotion;
      a11yState.focusRings = saved.focusRings !== false;
      a11yState.ariaAnnouncements = saved.ariaAnnouncements !== false;
    }
  }

  function saveA11y() {
    safeSet(A11Y_KEY, JSON.stringify(a11yState));
  }

  function ensureAriaLiveRegion() {
    var el = document.getElementById('studioA11yLive');
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = 'studioA11yLive';
      el.className = 'sr-only-a11y';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function announce(text) {
    if (!a11yState.ariaAnnouncements || !text) return;
    var el = ensureAriaLiveRegion();
    if (!el) return;
    el.textContent = '';
    setTimeout(function () {
      if (el) el.textContent = stripHtml(text).slice(0, 320);
    }, 30);
  }

  function applyA11yToDOM() {
    var root = document.documentElement;
    if (!root) return;
    root.setAttribute('data-a11y-contrast', a11yState.highContrast ? 'high' : 'normal');
    root.setAttribute('data-a11y-text', a11yState.largeText || '1');
    root.setAttribute('data-a11y-font', a11yState.clearFont ? 'clear' : 'classic');
    root.setAttribute('data-a11y-motion', a11yState.reducedMotion ? 'reduced' : 'normal');
    root.setAttribute('data-a11y-focus', a11yState.focusRings ? 'strong' : 'normal');

    var hc = document.getElementById('a11yHighContrastToggle');
    if (hc) hc.checked = !!a11yState.highContrast;
    var lt = document.getElementById('a11yLargeTextSelect');
    if (lt) lt.value = a11yState.largeText;
    var cf = document.getElementById('a11yClearFontToggle');
    if (cf) cf.checked = !!a11yState.clearFont;
    var rm = document.getElementById('a11yReducedMotionToggle');
    if (rm) rm.checked = !!a11yState.reducedMotion;
    var fr = document.getElementById('a11yFocusRingsToggle');
    if (fr) fr.checked = !!a11yState.focusRings;

    var nr = document.getElementById('hostStrictNoRepeatToggle');
    if (nr && window.QuestionMemory && typeof window.QuestionMemory.isStrict === 'function') {
      nr.checked = !!window.QuestionMemory.isStrict();
    }
    updateSeenCounterUI();
  }

  function updateSeenCounterUI() {
    var cnt = (window.QuestionMemory && typeof window.QuestionMemory.count === 'function')
      ? window.QuestionMemory.count()
      : 0;
    var ids = ['hostSeenQuestionsCount', 'hcsSeenCount'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.textContent = String(cnt);
    }
  }

  window.StudioAccessibility = {
    getState: function () { return Object.assign({}, a11yState); },
    setOption: function (key, value, silent) {
      if (key === 'largeText') {
        a11yState.largeText = (value === '1.12' || value === '1.24') ? value : '1';
      } else if (Object.prototype.hasOwnProperty.call(a11yState, key)) {
        a11yState[key] = !!value;
      } else {
        return;
      }
      saveA11y();
      applyA11yToDOM();
      if (!silent) {
        var labels = {
          highContrast: a11yState.highContrast ? 'High Contrast ON' : 'High Contrast OFF',
          largeText: 'Text Size: ' + Math.round(Number(a11yState.largeText) * 100) + '%',
          clearFont: a11yState.clearFont ? 'Clear Sans Font ON' : 'Classic Broadcast Font',
          reducedMotion: a11yState.reducedMotion ? 'Reduced Motion ON' : 'Standard Motion',
          focusRings: a11yState.focusRings ? 'Enhanced Focus Rings ON' : 'Standard Focus Rings'
        };
        if (labels[key]) notify(labels[key]);
      }
    },
    announce: announce,
    apply: applyA11yToDOM,
    refreshSeenCount: updateSeenCounterUI
  };

  /* =========================================================================
   * 2. CUSTOM MONEY LADDER PRIZE EDITOR (Offline localStorage)
   * ========================================================================= */
  function loadCustomLadder() {
    var parsed = safeJsonParse(safeGet(LADDER_KEY), null);
    if (!parsed || !Array.isArray(parsed.amounts) || parsed.amounts.length !== 15) return null;
    var cleanAmounts = parsed.amounts.map(function (v, idx) {
      var n = Math.round(Number(v));
      return (isFinite(n) && n > 0) ? n : DEFAULT_CLASSIC_LADDER[idx];
    });
    return {
      prefix: typeof parsed.prefix === 'string' ? parsed.prefix.slice(0, 12) : 'Pts ',
      suffix: typeof parsed.suffix === 'string' ? parsed.suffix.slice(0, 12) : '',
      amounts: cleanAmounts
    };
  }

  function applyCustomLadderToGame(ladder, silent) {
    if (!ladder || !Array.isArray(ladder.amounts) || ladder.amounts.length !== 15) return;
    var gv = window.GameVariables;
    if (gv) {
      gv.PrizeAmounts = ladder.amounts.slice();
      gv.NoTimerPrizeAmounts = ladder.amounts.slice();
      gv.NumberPrefix = ladder.prefix;
      gv.NumberSuffix = ladder.suffix;
      gv._hasCustomMoneyLadder = true;
    }
    if (typeof window.renderMoneyTreeTable === 'function') {
      try { window.renderMoneyTreeTable(); } catch (e) {}
    }
    if (typeof window.setLevelOnMoneyTree === 'function' && gv && gv.QuestionLevel) {
      try { window.setLevelOnMoneyTree(gv.QuestionLevel); } catch (e) {}
    }
    if (gv && gv.IsLevelStrapShowing && typeof window.showLevelStrap === 'function') {
      try { window.showLevelStrap(); } catch (e) {}
    }
    if (!silent) {
      notify('Custom money ladder applied & saved offline.');
    }
    broadcastSnapshot();
  }

  function ensureLadderModal() {
    var modal = document.getElementById('customLadderModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'customLadderModal';
    modal.className = 'custom-modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'customLadderModalTitle');
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeLadderModal();
    });

    var rowsHtml = '';
    for (var i = 14; i >= 0; i--) {
      var isMilestone = (i + 1) === 5 || (i + 1) === 10 || (i + 1) === 15;
      rowsHtml +=
        '<div class="clm-row' + (isMilestone ? ' is-milestone' : '') + '">' +
          '<span class="clm-lvl">Q' + (i + 1) + (isMilestone ? ' ★' : '') + '</span>' +
          '<input type="number" min="1" step="1" class="clm-amt-input" id="clmInput' + (i + 1) + '" aria-label="Question ' + (i + 1) + ' prize" />' +
        '</div>';
    }

    var presetHtml = Object.keys(LADDER_PRESETS).map(function (k) {
      return '<button type="button" class="clm-preset-btn" data-preset="' + k + '">' + escHtml(LADDER_PRESETS[k].label) + '</button>';
    }).join('');

    modal.innerHTML =
      '<div class="custom-modal-card clm-card" onclick="event.stopPropagation();">' +
        '<div class="clm-head">' +
          '<div>' +
            '<h3 id="customLadderModalTitle">Custom Money Ladder</h3>' +
            '<p>Customize all 15 prize tiers offline. Stars mark milestone levels (Q5, Q10, Q15).</p>' +
          '</div>' +
          '<button type="button" class="clm-close-btn" id="clmCloseBtn" aria-label="Close Custom Money Ladder">✕</button>' +
        '</div>' +
        '<div class="clm-presets">' + presetHtml + '</div>' +
        '<div class="clm-affix-row">' +
          '<label>Prefix <input type="text" id="clmPrefixInput" maxlength="12" placeholder="Pts " /></label>' +
          '<label>Suffix <input type="text" id="clmSuffixInput" maxlength="12" placeholder=" (optional)" /></label>' +
        '</div>' +
        '<div class="clm-grid">' + rowsHtml + '</div>' +
        '<div class="clm-foot">' +
          '<button type="button" class="clm-btn clm-btn-ghost" id="clmResetBtn">Reset Default</button>' +
          '<div style="display:flex;gap:8px;">' +
            '<button type="button" class="clm-btn clm-btn-ghost" id="clmCancelBtn">Cancel</button>' +
            '<button type="button" class="clm-btn clm-btn-gold" id="clmSaveBtn">Save &amp; Apply Ladder</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    document.getElementById('clmCloseBtn').addEventListener('click', closeLadderModal);
    document.getElementById('clmCancelBtn').addEventListener('click', closeLadderModal);
    modal.querySelectorAll('.clm-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var preset = LADDER_PRESETS[btn.getAttribute('data-preset')];
        if (!preset) return;
        fillLadderInputs(preset);
      });
    });
    document.getElementById('clmResetBtn').addEventListener('click', function () {
      try { if (window.localStorage) window.localStorage.removeItem(LADDER_KEY); } catch (e) {}
      if (window.GameVariables) window.GameVariables._hasCustomMoneyLadder = false;
      fillLadderInputs(LADDER_PRESETS.classic);
      applyCustomLadderToGame(LADDER_PRESETS.classic, true);
      if (window.GameVariables) window.GameVariables._hasCustomMoneyLadder = false;
      notify('Money ladder reset to Classic defaults.');
      closeLadderModal();
    });
    document.getElementById('clmSaveBtn').addEventListener('click', function () {
      var prefix = String(document.getElementById('clmPrefixInput').value || '').slice(0, 12);
      var suffix = String(document.getElementById('clmSuffixInput').value || '').slice(0, 12);
      var amounts = [];
      for (var i = 0; i < 15; i++) {
        var inp = document.getElementById('clmInput' + (i + 1));
        var n = Math.round(Number(inp ? inp.value : 0));
        if (!isFinite(n) || n <= 0) {
          notify('Enter a valid positive prize amount for Q' + (i + 1) + '.');
          if (inp) inp.focus();
          return;
        }
        amounts.push(n);
      }
      var ladder = { prefix: prefix, suffix: suffix, amounts: amounts };
      safeSet(LADDER_KEY, JSON.stringify(ladder));
      applyCustomLadderToGame(ladder, false);
      closeLadderModal();
    });
    return modal;
  }

  function fillLadderInputs(ladder) {
    var pEl = document.getElementById('clmPrefixInput');
    var sEl = document.getElementById('clmSuffixInput');
    if (pEl) pEl.value = ladder.prefix !== undefined ? ladder.prefix : 'Pts ';
    if (sEl) sEl.value = ladder.suffix !== undefined ? ladder.suffix : '';
    for (var i = 0; i < 15; i++) {
      var inp = document.getElementById('clmInput' + (i + 1));
      if (inp) inp.value = String((ladder.amounts && ladder.amounts[i]) || DEFAULT_CLASSIC_LADDER[i]);
    }
  }

  function openLadderModal() {
    var modal = ensureLadderModal();
    var active = loadCustomLadder() || {
      prefix: (window.GameVariables && window.GameVariables.NumberPrefix !== undefined) ? window.GameVariables.NumberPrefix : 'Pts ',
      suffix: (window.GameVariables && window.GameVariables.NumberSuffix !== undefined) ? window.GameVariables.NumberSuffix : '',
      amounts: (window.GameVariables && Array.isArray(window.GameVariables.PrizeAmounts) && window.GameVariables.PrizeAmounts.length === 15)
        ? window.GameVariables.PrizeAmounts.slice()
        : DEFAULT_CLASSIC_LADDER.slice()
    };
    fillLadderInputs(active);
    modal.style.display = 'flex';
    modal.classList.add('is-open');
  }

  function closeLadderModal() {
    var modal = document.getElementById('customLadderModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.style.display = 'none';
  }

  window.CustomLadderEditor = {
    open: openLadderModal,
    close: closeLadderModal,
    load: loadCustomLadder,
    applySaved: function (silent) {
      var saved = loadCustomLadder();
      if (saved) applyCustomLadderToGame(saved, silent !== false);
    },
    getPresets: function () { return LADDER_PRESETS; }
  };

  /* =========================================================================
   * 3. QUICK SOUNDBOARD (Real studio .mp3 cues, obeys mute & master volume)
   * ========================================================================= */
  var sbAudio = null;
  var sbActiveId = '';

  function stopSoundboard() {
    if (sbAudio) {
      try {
        sbAudio.pause();
        sbAudio.currentTime = 0;
      } catch (e) {}
      sbAudio = null;
    }
    sbActiveId = '';
    updateSoundboardActiveUI();
  }

  function playSoundboardCue(id) {
    if (id === 'stop') {
      stopSoundboard();
      return;
    }
    var cue = null;
    for (var i = 0; i < SOUNDBOARD_CUES.length; i++) {
      if (SOUNDBOARD_CUES[i].id === id) { cue = SOUNDBOARD_CUES[i]; break; }
    }
    if (!cue) return;
    if (sbActiveId === id && sbAudio && !sbAudio.paused) {
      stopSoundboard();
      return;
    }
    stopSoundboard();
    var vol = getMasterVol();
    if (vol <= 0.001) {
      notify('Audio is muted. Unmute to play show cues.');
      return;
    }
    try {
      sbAudio = new Audio('Sounds/' + cue.file);
      sbAudio.volume = Math.max(0, Math.min(1, vol * 0.9));
      sbActiveId = id;
      updateSoundboardActiveUI();
      sbAudio.addEventListener('ended', function () {
        if (sbActiveId === id) {
          sbActiveId = '';
          updateSoundboardActiveUI();
        }
      });
      var p = sbAudio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          sbActiveId = '';
          updateSoundboardActiveUI();
          notify('Could not play cue: ' + cue.label);
        });
      }
    } catch (e) {
      sbActiveId = '';
      updateSoundboardActiveUI();
    }
  }

  function updateSoundboardActiveUI() {
    document.querySelectorAll('[data-sb-cue]').forEach(function (btn) {
      var id = btn.getAttribute('data-sb-cue');
      btn.classList.toggle('is-playing', id === sbActiveId && !!sbActiveId);
    });
  }

  function renderSoundboardButtons(container) {
    if (!container) return;
    var html = SOUNDBOARD_CUES.map(function (c) {
      return '<button type="button" class="sb-cue-btn sb-cat-' + c.cat + '" data-sb-cue="' + c.id + '">' + escHtml(c.label) + '</button>';
    }).join('');
    html += '<button type="button" class="sb-cue-btn sb-cue-stop" data-sb-cue="stop">■ Stop Cue</button>';
    container.innerHTML = html;
    container.querySelectorAll('[data-sb-cue]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cueId = btn.getAttribute('data-sb-cue');
        if (isHostMonitorMode()) {
          sendRemoteCommand('soundboard', cueId);
        } else {
          playSoundboardCue(cueId);
        }
      });
    });
  }

  function ensureSoundboardModal() {
    var modal = document.getElementById('soundboardModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'soundboardModal';
    modal.className = 'custom-modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'soundboardModalTitle');
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeSoundboardModal();
    });
    modal.innerHTML =
      '<div class="custom-modal-card sb-modal-card" onclick="event.stopPropagation();">' +
        '<div class="clm-head">' +
          '<div>' +
            '<h3 id="soundboardModalTitle">Quick Show Soundboard</h3>' +
            '<p>One-tap studio audio cues. Click an active cue again or press Stop to cut.</p>' +
          '</div>' +
          '<button type="button" class="clm-close-btn" id="sbCloseBtn" aria-label="Close Soundboard">✕</button>' +
        '</div>' +
        '<div class="sb-grid" id="sbModalGrid"></div>' +
      '</div>';
    document.body.appendChild(modal);
    document.getElementById('sbCloseBtn').addEventListener('click', closeSoundboardModal);
    renderSoundboardButtons(document.getElementById('sbModalGrid'));
    return modal;
  }

  function openSoundboardModal() {
    var modal = ensureSoundboardModal();
    modal.style.display = 'flex';
    modal.classList.add('is-open');
    updateSoundboardActiveUI();
  }

  function closeSoundboardModal() {
    var modal = document.getElementById('soundboardModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.style.display = 'none';
  }

  window.StudioSoundboard = {
    open: openSoundboardModal,
    close: closeSoundboardModal,
    play: playSoundboardCue,
    stop: stopSoundboard,
    cues: SOUNDBOARD_CUES
  };

  /* =========================================================================
   * 4. UNIFIED PICTURE & AUDIO CLUE ENGINE (All Modes)
   * ========================================================================= */
  var clueAudioEl = null;
  var clueAudioUrl = '';
  var clueSynthTimers = [];
  var clueSynthActive = false;
  var clueDuckPrev = false;

  function setClueDucking(duck) {
    if (duck === clueDuckPrev) return;
    clueDuckPrev = duck;
    if (typeof window.setMusicDucking === 'function') {
      try { window.setMusicDucking(!!duck); } catch (e) {}
    }
  }

  function clearSynthClue() {
    for (var i = 0; i < clueSynthTimers.length; i++) {
      clearTimeout(clueSynthTimers[i]);
    }
    clueSynthTimers = [];
    clueSynthActive = false;
  }

  function stopClueAudio() {
    clearSynthClue();
    if (clueAudioEl) {
      try {
        clueAudioEl.pause();
        clueAudioEl.currentTime = 0;
      } catch (e) {}
    }
    setClueDucking(false);
    var card = document.getElementById('questionAudioFrame');
    if (card) card.classList.remove('is-playing');
    var btn = document.getElementById('qAudioPlayBtn');
    if (btn) btn.textContent = '▶ Play Clue';
    var bar = document.getElementById('qAudioProgressFill');
    if (bar) bar.style.width = '0%';
  }

  function playSynthClue(key) {
    var spec = SYNTH_MELODIES[key];
    if (!spec) return;
    var vol = getMasterVol();
    if (vol <= 0.001) {
      notify('Audio is muted. Unmute to hear this audio clue.');
      return;
    }
    stopClueAudio();
    var ctx;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) { notify('Audio playback is not supported in this browser.'); return; }
      if (!window._globalAudioCtx) window._globalAudioCtx = new Ctx();
      ctx = window._globalAudioCtx;
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    } catch (e) { return; }

    var totalDur = spec.notes.reduce(function (sum, n) { return sum + n[1]; }, 0);
    var card = document.getElementById('questionAudioFrame');
    var btn = document.getElementById('qAudioPlayBtn');
    var timeEl = document.getElementById('qAudioTimeText');
    var fillEl = document.getElementById('qAudioProgressFill');
    if (card) card.classList.add('is-playing');
    if (btn) btn.textContent = '■ Stop Clue';
    setClueDucking(true);
    clueSynthActive = true;

    var startAt = Date.now();
    var t = ctx.currentTime + 0.05;
    for (var i = 0; i < spec.notes.length; i++) {
      var freq = spec.notes[i][0];
      var dur = spec.notes[i][1];
      if (freq > 0) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol * 0.24, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.06, dur - 0.03));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
      }
      t += dur;
    }

    var tick = function () {
      if (!clueSynthActive) return;
      var elapsed = (Date.now() - startAt) / 1000;
      var pct = Math.min(100, (elapsed / Math.max(0.1, totalDur)) * 100);
      if (fillEl) fillEl.style.width = pct.toFixed(1) + '%';
      if (timeEl) timeEl.textContent = formatSec(elapsed) + ' / ' + formatSec(totalDur);
      if (elapsed >= totalDur + 0.1) {
        stopClueAudio();
      } else {
        clueSynthTimers.push(setTimeout(tick, 100));
      }
    };
    clueSynthTimers.push(setTimeout(tick, 60));
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function ensureAudioClueFrame() {
    var frame = document.getElementById('questionAudioFrame');
    if (frame) return frame;
    var stage = document.querySelector('.stageContainerDiv');
    if (!stage) return null;

    frame = document.createElement('div');
    frame.id = 'questionAudioFrame';
    frame.className = 'question-audio-frame';
    frame.style.display = 'none';
    frame.innerHTML =
      '<div class="qaf-head">' +
        '<span class="qaf-badge">♪ AUDIO CLUE</span>' +
        '<span id="qAudioLabel" class="qaf-title">Listen carefully</span>' +
        '<span id="qAudioTimeText" class="qaf-time">0:00 / 0:00</span>' +
      '</div>' +
      '<div class="qaf-controls">' +
        '<button type="button" id="qAudioPlayBtn" class="qaf-btn qaf-btn-play">▶ Play Clue</button>' +
        '<button type="button" id="qAudioReplayBtn" class="qaf-btn" aria-label="Replay audio clue">↺ Replay</button>' +
        '<div class="qaf-progress-track" id="qAudioProgressTrack" role="progressbar" aria-label="Audio clue progress">' +
          '<div class="qaf-progress-fill" id="qAudioProgressFill"></div>' +
        '</div>' +
        '<div class="qaf-eq" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' +
      '</div>';
    stage.appendChild(frame);

    document.getElementById('qAudioPlayBtn').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleClueAudio();
    });
    document.getElementById('qAudioReplayBtn').addEventListener('click', function (e) {
      e.stopPropagation();
      stopClueAudio();
      toggleClueAudio();
    });
    document.getElementById('qAudioProgressTrack').addEventListener('click', function (e) {
      if (!clueAudioEl || !clueAudioEl.duration || clueAudioUrl.indexOf('synth:') === 0) return;
      var r = e.currentTarget.getBoundingClientRect();
      var pct = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      clueAudioEl.currentTime = pct * clueAudioEl.duration;
    });
    return frame;
  }

  function toggleClueAudio() {
    if (!clueAudioUrl) return;
    if (clueAudioUrl.indexOf('synth:') === 0) {
      if (clueSynthActive) stopClueAudio();
      else playSynthClue(clueAudioUrl);
      return;
    }
    var btn = document.getElementById('qAudioPlayBtn');
    var frame = document.getElementById('questionAudioFrame');
    if (!clueAudioEl) {
      clueAudioEl = new Audio();
      clueAudioEl.addEventListener('timeupdate', function () {
        var fill = document.getElementById('qAudioProgressFill');
        var timeEl = document.getElementById('qAudioTimeText');
        if (clueAudioEl.duration && isFinite(clueAudioEl.duration)) {
          if (fill) fill.style.width = ((clueAudioEl.currentTime / clueAudioEl.duration) * 100).toFixed(1) + '%';
          if (timeEl) timeEl.textContent = formatSec(clueAudioEl.currentTime) + ' / ' + formatSec(clueAudioEl.duration);
        }
      });
      clueAudioEl.addEventListener('loadedmetadata', function () {
        var timeEl = document.getElementById('qAudioTimeText');
        if (timeEl && isFinite(clueAudioEl.duration)) {
          timeEl.textContent = '0:00 / ' + formatSec(clueAudioEl.duration);
        }
      });
      clueAudioEl.addEventListener('ended', function () {
        stopClueAudio();
      });
      clueAudioEl.addEventListener('error', function () {
        stopClueAudio();
        notify('Could not load this audio clue URL.');
      });
    }
    if (!clueAudioEl.paused && clueAudioEl.currentSrc) {
      clueAudioEl.pause();
      setClueDucking(false);
      if (frame) frame.classList.remove('is-playing');
      if (btn) btn.textContent = '▶ Resume';
      return;
    }
    var vol = getMasterVol();
    if (vol <= 0.001) {
      notify('Audio is muted. Unmute to hear this audio clue.');
      return;
    }
    if (clueAudioEl.getAttribute('data-src') !== clueAudioUrl) {
      clueAudioEl.setAttribute('data-src', clueAudioUrl);
      clueAudioEl.src = clueAudioUrl;
    }
    clueAudioEl.volume = Math.max(0, Math.min(1, vol * 0.95));
    setClueDucking(true);
    if (frame) frame.classList.add('is-playing');
    if (btn) btn.textContent = '‖ Pause';
    var p = clueAudioEl.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () {
        setClueDucking(false);
        if (frame) frame.classList.remove('is-playing');
        if (btn) btn.textContent = '▶ Play Clue';
      });
    }
  }

  function sanitizeMediaUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (/^synth:(ode|fifth|fanfare)$/i.test(s)) return s.toLowerCase();
    if (/^(https?:|\/|\.?\.?\/|data:(image|audio)\/)/i.test(s)) return s;
    return '';
  }

  function displayAudioClue(audioUrl, label) {
    var url = sanitizeMediaUrl(audioUrl);
    var frame = ensureAudioClueFrame();
    if (!frame) return;
    stopClueAudio();
    clueAudioUrl = url;
    if (!url) {
      frame.style.display = 'none';
      return;
    }
    var lblEl = document.getElementById('qAudioLabel');
    var spec = SYNTH_MELODIES[url];
    if (lblEl) lblEl.textContent = label || (spec ? spec.title : 'Listen carefully');
    var timeEl = document.getElementById('qAudioTimeText');
    if (timeEl) timeEl.textContent = spec ? ('0:00 / ' + formatSec(spec.notes.reduce(function (a, n) { return a + n[1]; }, 0))) : '0:00 / --:--';
    frame.style.display = 'block';
    announce('Audio clue available. Use Play Clue to listen.');
  }

  function hideAllQuestionMedia() {
    if (typeof window.hideQuestionImage === 'function') {
      try { window.hideQuestionImage(); } catch (e) {}
    }
    clueAudioUrl = '';
    stopClueAudio();
    var af = document.getElementById('questionAudioFrame');
    if (af) af.style.display = 'none';
  }

  function applyMediaForQuestion(q) {
    if (!q || typeof q !== 'object') {
      hideAllQuestionMedia();
      return;
    }
    var imgUrl = sanitizeMediaUrl(q.ImageUrl || q.imageUrl || q.image || '');
    var audUrl = sanitizeMediaUrl(q.AudioUrl || q.audioUrl || q.audio || '');
    var audLabel = String(q.AudioLabel || q.audioLabel || '').trim();
    if (imgUrl && typeof window.displayQuestionImage === 'function') {
      window.displayQuestionImage(imgUrl);
    } else if (typeof window.hideQuestionImage === 'function') {
      window.hideQuestionImage();
    }
    var af = ensureAudioClueFrame();
    if (af) {
      af.classList.toggle('has-image-above', !!imgUrl);
    }
    if (audUrl) {
      displayAudioClue(audUrl, audLabel);
    } else {
      clueAudioUrl = '';
      stopClueAudio();
      if (af) af.style.display = 'none';
    }
  }

  window.QuestionMedia = {
    apply: applyMediaForQuestion,
    displayAudio: displayAudioClue,
    hideAll: hideAllQuestionMedia,
    stopAudio: stopClueAudio,
    toggleAudio: toggleClueAudio,
    sanitizeUrl: sanitizeMediaUrl,
    synthPresets: SYNTH_MELODIES
  };

  /* =========================================================================
   * 5. HOST CHEAT-SHEET DRAWER & DUAL-SCREEN COMPANION SYNC
   * ========================================================================= */
  var syncChannel = null;
  var cheatHideAnswer = false;
  var cheatDrawerOpen = false;
  var lastBroadcastAt = 0;
  var roomWs = null;
  var roomReconnectTimer = null;
  var roomReconnectDelay = 1000;
  var isRemoteExecution = false;
  var roomState = {
    roomId: getRoomIdFromUrl(),
    role: isHostMonitorMode() ? 'host' : 'player',
    connected: false,
    hostCount: 0,
    playerCount: 0,
    playerLocked: true,
    lastBuzz: null,
    seenEventIds: {}
  };

  try {
    if (typeof window.BroadcastChannel === 'function') {
      syncChannel = new window.BroadcastChannel(SYNC_CHANNEL_NAME);
    }
  } catch (e) {}

  function makeEventId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function sendWsJson(obj) {
    if (!roomWs || roomWs.readyState !== 1) return false;
    try {
      roomWs.send(JSON.stringify(obj));
      return true;
    } catch (e) {
      return false;
    }
  }

  function updateRoomPresenceUI() {
    // Host Monitor room bar
    var chmBar = document.getElementById('chmRoomBar');
    if (chmBar) {
      var codeEl = document.getElementById('chmRoomCode');
      var presEl = document.getElementById('chmRoomPresence');
      var lockBtn = document.getElementById('chmTogglePlayerLockBtn');
      var buzzEl = document.getElementById('chmPlayerBuzz');
      var activeWrap = document.getElementById('chmRoomActiveWrap');
      var createBtn = document.getElementById('chmCreateRoomBtn');
      if (roomState.roomId) {
        if (activeWrap) activeWrap.style.display = 'flex';
        if (createBtn) createBtn.style.display = 'none';
        if (codeEl) codeEl.textContent = roomState.roomId;
        if (presEl) {
          presEl.textContent = roomState.connected
            ? (roomState.playerCount > 0 ? ('Player Connected (' + roomState.playerCount + ')') : 'Waiting for Player…')
            : 'Reconnecting…';
          presEl.classList.toggle('is-online', roomState.connected && roomState.playerCount > 0);
        }
        if (lockBtn) {
          lockBtn.textContent = roomState.playerLocked ? 'Host Controls: ON' : 'Host Controls: OFF';
          lockBtn.classList.toggle('is-locked-on', !!roomState.playerLocked);
        }
      } else {
        if (activeWrap) activeWrap.style.display = 'none';
        if (createBtn) createBtn.style.display = '';
      }
      if (buzzEl) {
        if (roomState.lastBuzz && roomState.lastBuzz.choice) {
          buzzEl.style.display = '';
          buzzEl.textContent = 'Player Pick: ' + roomState.lastBuzz.choice;
        } else {
          buzzEl.style.display = 'none';
        }
      }
    }

    // Player Stage live room bar
    var pBar = document.getElementById('liveRoomPlayerBar');
    if (pBar && roomState.roomId) {
      var pMeta = document.getElementById('lrpMeta');
      var pLock = document.getElementById('lrpLockState');
      var pBuzz = document.getElementById('lrpBuzzGroup');
      if (pMeta) {
        pMeta.textContent = 'Room ' + roomState.roomId + ' · ' + (roomState.connected ? (roomState.hostCount > 0 ? 'Host Connected' : 'Waiting for Host…') : 'Reconnecting…');
      }
      if (pLock) {
        pLock.textContent = roomState.playerLocked ? 'Host Controlled' : 'Free Play';
        pLock.classList.toggle('is-host-locked', !!roomState.playerLocked);
      }
      if (pBuzz) {
        pBuzz.style.display = roomState.playerLocked ? 'inline-flex' : 'none';
      }
    }
  }

  function connectLiveRoomWs(explicitRoomId) {
    if (explicitRoomId) roomState.roomId = explicitRoomId;
    if (!roomState.roomId || typeof window.WebSocket !== 'function') return;
    if (roomReconnectTimer) { clearTimeout(roomReconnectTimer); roomReconnectTimer = null; }
    if (roomWs) {
      try { roomWs.onclose = null; roomWs.close(); } catch (e) {}
      roomWs = null;
    }
    var proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    var url = proto + '//' + window.location.host + '/ws/live-room?room=' + encodeURIComponent(roomState.roomId) + '&role=' + encodeURIComponent(roomState.role);
    try {
      roomWs = new window.WebSocket(url);
    } catch (e) {
      return;
    }

    roomWs.onopen = function () {
      roomState.connected = true;
      roomReconnectDelay = 1000;
      updateRoomPresenceUI();
      if (roomState.role === 'host') {
        sendWsJson({ type: 'request:snapshot' });
      } else {
        setTimeout(function () { broadcastSnapshot(true); }, 120);
      }
    };

    roomWs.onmessage = function (ev) {
      var msg = safeJsonParse(ev.data, null);
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'room:state') {
        roomState.hostCount = Number(msg.hostCount) || 0;
        roomState.playerCount = Number(msg.playerCount) || 0;
        roomState.playerLocked = !!msg.playerLocked;
        if (msg.lastBuzz) roomState.lastBuzz = msg.lastBuzz;
        updateRoomPresenceUI();
        if (roomState.role === 'host') {
          addHostFeedEvent('Connected to Room ' + roomState.roomId + ' (' + (roomState.playerCount ? 'Player online' : 'Waiting for Player') + ')', 'room');
          if (msg.snapshot) {
            applyHostMonitorSnapshot(msg.snapshot, 'Live Room Synced');
          }
        }
        return;
      }
      if (msg.type === 'room:presence') {
        var prevHosts = roomState.hostCount;
        var prevPlayers = roomState.playerCount;
        var prevLocked = roomState.playerLocked;
        roomState.hostCount = Number(msg.hostCount) || 0;
        roomState.playerCount = Number(msg.playerCount) || 0;
        roomState.playerLocked = !!msg.playerLocked;
        if (msg.lastBuzz !== undefined) roomState.lastBuzz = msg.lastBuzz;
        updateRoomPresenceUI();
        if (roomState.role === 'host') {
          if (roomState.playerCount > prevPlayers) addHostFeedEvent('Player joined the room', 'room');
          else if (roomState.playerCount < prevPlayers) addHostFeedEvent('Player disconnected', 'warn');
          if (roomState.playerLocked !== prevLocked) {
            addHostFeedEvent('Host Controls turned ' + (roomState.playerLocked ? 'ON' : 'OFF'), 'control');
          }
        }
        if (roomState.role === 'player' && roomState.hostCount > prevHosts) {
          broadcastSnapshot(true);
        }
        return;
      }
      if (msg.type === 'snapshot' && roomState.role === 'host' && msg.payload) {
        applyHostMonitorSnapshot(msg.payload, 'Synced ' + new Date().toLocaleTimeString());
        return;
      }
      if (msg.type === 'request:snapshot' && roomState.role === 'player') {
        broadcastSnapshot(true);
        return;
      }
      if (msg.type === 'player:buzz' && roomState.role === 'host') {
        var ch = String(msg.choice || '');
        roomState.lastBuzz = { choice: ch, ts: msg.ts || Date.now() };
        updateRoomPresenceUI();
        if (ch) addHostFeedEvent('Player buzzed option ' + ch, 'buzz');
        return;
      }
      if (msg.type === 'command' && roomState.role === 'player') {
        if (msg.eventId && roomState.seenEventIds[msg.eventId]) return;
        if (msg.eventId) roomState.seenEventIds[msg.eventId] = true;
        if (msg.action === 'lock' || msg.action === 'next' || msg.action === 'newGame') {
          roomState.lastBuzz = null;
          updateRoomPresenceUI();
        }
        executeRemoteCommand(msg.action, msg.value);
      }
    };

    roomWs.onclose = function () {
      roomState.connected = false;
      updateRoomPresenceUI();
      var wait = roomReconnectDelay;
      roomReconnectDelay = Math.min(5000, roomReconnectDelay * 1.6);
      roomReconnectTimer = setTimeout(function () { connectLiveRoomWs(); }, wait);
    };
  }

  function createNewLiveRoom(onDone) {
    fetch('/api/live-room/create', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok && data.roomId) {
          onDone(null, data.roomId, buildRoomUrls(data.roomId));
        } else {
          onDone(new Error('Could not create room.'));
        }
      })
      .catch(function (err) {
        onDone(err);
      });
  }

  function mountPlayerLiveRoomBar() {
    if (isHostMonitorMode() || !roomState.roomId) return;
    if (document.getElementById('liveRoomPlayerBar')) return;
    var bar = document.createElement('div');
    bar.id = 'liveRoomPlayerBar';
    bar.className = 'live-room-player-bar';
    bar.innerHTML =
      '<span id="lrpMeta" class="lrp-meta">Room ' + escHtml(roomState.roomId) + ' · Connecting…</span>' +
      '<span id="lrpLockState" class="lrp-lock">Host Controlled</span>' +
      '<div id="lrpBuzzGroup" class="lrp-buzz-group" role="group" aria-label="Send pick to host">' +
        '<span class="lrp-buzz-lbl">Buzz:</span>' +
        '<button type="button" class="lrp-buzz-btn" data-buzz="A">A</button>' +
        '<button type="button" class="lrp-buzz-btn" data-buzz="B">B</button>' +
        '<button type="button" class="lrp-buzz-btn" data-buzz="C">C</button>' +
        '<button type="button" class="lrp-buzz-btn" data-buzz="D">D</button>' +
      '</div>';
    document.body.appendChild(bar);
    bar.querySelectorAll('[data-buzz]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ch = btn.getAttribute('data-buzz');
        sendWsJson({ type: 'player:buzz', choice: ch });
        bar.querySelectorAll('[data-buzz]').forEach(function (b) { b.classList.toggle('is-buzzed', b === btn); });
        notify('Sent pick ' + ch + ' to the Host!');
      });
    });
    updateRoomPresenceUI();
  }

  function installPlayerHostLockGuard() {
    if (isHostMonitorMode() || !roomState.roomId) return;
    var isBlockedClickTarget = function (t) {
      if (!t || typeof t.closest !== 'function') return false;
      if (t.closest('#liveRoomPlayerBar') || t.closest('#topbarAudioPopover') || t.closest('#btnQuickAudioMenu') || t.closest('#btnToggleMute') || t.closest('#btnTopAudioToggle') || t.closest('#liveRoomModal')) {
        return false;
      }
      return !!t.closest('#answerA, #answerB, #answerC, #answerD, .leftAnswerDiv, .rightAnswerDiv, #tabNextBtn, #btnNext, #btnAnsA, #btnAnsB, #btnAnsC, #btnAnsD, #btn5050, #btnPAF, #btnATA, #btnSTQ, #btnTimer, #btnTree, #btnLightsDown, #btnTPM, #btnNewGame');
    };
    document.addEventListener('click', function (e) {
      if (isRemoteExecution || !roomState.playerLocked || !roomState.roomId) return;
      if (isBlockedClickTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        notify('Host controls this game — use Buzz A/B/C/D below to send your pick.');
      }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (isRemoteExecution || !roomState.playerLocked || !roomState.roomId) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
      var k = String(e.key || '').toLowerCase();
      var blockedKeys = { '1': 1, '2': 1, '3': 1, '4': 1, '0': 1, 'f': 1, 'p': 1, 'a': 1, 's': 1, 'arrowright': 1, 'arrowleft': 1, 'arrowdown': 1, 'enter': 1 };
      if (blockedKeys[k]) {
        e.preventDefault();
        e.stopPropagation();
        notify('Host controls this game — use Buzz A/B/C/D below to send your pick.');
      }
    }, true);
  }

  function closeLiveRoomModal() {
    var m = document.getElementById('liveRoomModal');
    if (m) { m.classList.remove('is-open'); m.style.display = 'none'; }
  }

  function openLiveRoomModal() {
    var modal = document.getElementById('liveRoomModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'liveRoomModal';
      modal.className = 'custom-modal-overlay';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.addEventListener('click', function (e) { if (e.target === modal) closeLiveRoomModal(); });
      modal.innerHTML =
        '<div class="custom-modal-card clm-card lrm-card" onclick="event.stopPropagation();">' +
          '<div class="clm-head">' +
            '<div>' +
              '<h3>Live 2-Player Room (Host + Player)</h3>' +
              '<p>Share the Player Link with your contestant, then open the Host Tab to run and control their screen live.</p>' +
            '</div>' +
            '<button type="button" class="clm-close-btn" id="lrmCloseBtn" aria-label="Close">✕</button>' +
          '</div>' +
          '<div id="lrmBody" class="lrm-body">' +
            '<div class="lrm-status">Creating live room…</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);
      document.getElementById('lrmCloseBtn').addEventListener('click', closeLiveRoomModal);
    }
    modal.style.display = 'flex';
    modal.classList.add('is-open');

    var renderRoom = function (roomId) {
      var urls = buildRoomUrls(roomId);
      var body = document.getElementById('lrmBody');
      body.innerHTML =
        '<div class="lrm-code-row">' +
          '<span class="lrm-label">Room Code</span>' +
          '<strong class="lrm-code">' + escHtml(roomId) + '</strong>' +
          '<button type="button" class="clm-btn clm-btn-ghost" id="lrmRegenBtn">New Room</button>' +
        '</div>' +
        '<div class="lrm-link-group">' +
          '<label class="lrm-label" for="lrmPlayerUrlInput">Player Link (send to player tab / device)</label>' +
          '<div class="lrm-link-row">' +
            '<input id="lrmPlayerUrlInput" type="text" readonly class="hcs-callout-input" value="' + escHtml(urls.playerUrl) + '" />' +
            '<button type="button" class="clm-btn clm-btn-ghost" id="lrmCopyPlayerBtn">Copy</button>' +
            '<a class="clm-btn clm-btn-ghost lrm-open-link" href="' + escHtml(urls.playerUrl) + '" target="_blank" rel="noopener">Open ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="lrm-link-group">' +
          '<label class="lrm-label" for="lrmHostUrlInput">Host Control Link (separate tab with answers &amp; remote controls)</label>' +
          '<div class="lrm-link-row">' +
            '<input id="lrmHostUrlInput" type="text" readonly class="hcs-callout-input" value="' + escHtml(urls.hostUrl) + '" />' +
            '<button type="button" class="clm-btn clm-btn-ghost" id="lrmCopyHostBtn">Copy</button>' +
            '<a class="clm-btn clm-btn-gold lrm-open-link" href="' + escHtml(urls.hostUrl) + '" target="_blank" rel="noopener">Open Host Tab ↗</a>' +
          '</div>' +
        '</div>' +
        '<div class="clm-foot">' +
          '<button type="button" class="clm-btn clm-btn-ghost" id="lrmConnectThisTabBtn">Use This Tab as Player</button>' +
          '<button type="button" class="clm-btn clm-btn-ghost" id="lrmDoneBtn">Done</button>' +
        '</div>';
      document.getElementById('lrmCopyPlayerBtn').addEventListener('click', function (e) { copyTextWithFeedback(urls.playerUrl, e.currentTarget, 'Copy'); });
      document.getElementById('lrmCopyHostBtn').addEventListener('click', function (e) { copyTextWithFeedback(urls.hostUrl, e.currentTarget, 'Copy'); });
      document.getElementById('lrmRegenBtn').addEventListener('click', function () {
        createNewLiveRoom(function (err, newId) { if (!err && newId) renderRoom(newId); else notify('Could not create room.'); });
      });
      document.getElementById('lrmConnectThisTabBtn').addEventListener('click', function () {
        roomState.roomId = roomId;
        roomState.role = 'player';
        try { window.history.replaceState(null, '', urls.playerUrl); } catch (e) {}
        connectLiveRoomWs(roomId);
        mountPlayerLiveRoomBar();
        installPlayerHostLockGuard();
        closeLiveRoomModal();
        notify('This tab is now connected to Room ' + roomId + ' as Player.');
      });
      document.getElementById('lrmDoneBtn').addEventListener('click', closeLiveRoomModal);
    };

    if (roomState.roomId) {
      renderRoom(roomState.roomId);
    } else {
      createNewLiveRoom(function (err, newId) {
        if (err || !newId) {
          var body = document.getElementById('lrmBody');
          if (body) body.innerHTML = '<div class="lrm-status">Could not start a live room right now. Please try again.</div>';
          return;
        }
        renderRoom(newId);
      });
    }
  }

  var hostFeed = [];
  var lastHostSnap = null;

  function formatMoneyCompact(val) {
    var n = Number(val);
    if (!isFinite(n) || n <= 0) return 'Pts 0';
    return 'Pts ' + Math.round(n).toLocaleString();
  }

  function addHostFeedEvent(text, kind) {
    var msg = String(text || '').trim();
    if (!msg) return;
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    var ss = String(now.getSeconds()).padStart(2, '0');
    hostFeed.unshift({ time: hh + ':' + mm + ':' + ss, text: msg, kind: kind || 'info' });
    if (hostFeed.length > 24) hostFeed.length = 24;
    renderHostFeedList();
  }

  function renderHostFeedList() {
    var list = document.getElementById('chmUpdatesList');
    if (!list) return;
    if (!hostFeed.length) {
      list.innerHTML = '<div class="chm-feed-empty">Live updates will appear here as the player selects a mode and plays.</div>';
      return;
    }
    list.innerHTML = hostFeed.map(function (ev) {
      return '<div class="chm-feed-item is-' + escHtml(ev.kind || 'info') + '">' +
        '<span class="chm-feed-time">' + escHtml(ev.time) + '</span>' +
        '<span class="chm-feed-msg">' + escHtml(ev.text) + '</span>' +
      '</div>';
    }).join('');
  }

  function readEliminatedOptions(isShuffle) {
    var out = { A: false, B: false, C: false, D: false };
    if (isShuffle && window.ShuffleEngine && window.ShuffleEngine.eliminated) {
      var se = window.ShuffleEngine.eliminated;
      out.A = !!se.a; out.B = !!se.b; out.C = !!se.c; out.D = !!se.d;
      return out;
    }
    ['A', 'B', 'C', 'D'].forEach(function (ltr) {
      var el = document.getElementById('answer' + ltr);
      if (!el) return;
      var txt = el.querySelector('.answerP');
      if (el.classList.contains('is-eliminated') || el.getAttribute('aria-disabled') === 'true' || (txt && txt.style.opacity === '0')) {
        out[ltr] = true;
      }
    });
    return out;
  }

  function readLiveGameSnapshot() {
    var gv = window.GameVariables || {};
    var welcomeEl = document.getElementById('stageWelcomeOverlay');
    var welcomeVisible = !!(welcomeEl && !welcomeEl.getAttribute('data-hidden') && window.getComputedStyle(welcomeEl).display !== 'none' && window.getComputedStyle(welcomeEl).visibility !== 'hidden' && Number(window.getComputedStyle(welcomeEl).opacity || '1') > 0.05);

    var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
    var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
    var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
    var isFFF = !!gv.IsPlayingFasestFinger;
    var isSQ = !!gv.IsSuperQuestionOpen;
    var isNoTimer = !!gv.IsNoTimerMode && !isShuffle && !isTourney && !isRF && !isFFF && !isSQ;

    var modeKey = isShuffle ? 'shuffle'
      : (isTourney ? 'tournament'
      : (isRF ? 'rapidfire'
      : (isFFF ? 'fff'
      : (isSQ ? 'superq'
      : ((welcomeVisible && !gv.QuestionInProgress) ? 'lobby'
      : (isNoTimer ? 'notimer' : 'classic'))))));

    var modeNames = {
      lobby: 'Main Screen',
      classic: 'Classic Solo',
      notimer: 'No-Timer Solo',
      shuffle: 'Shuffle Format',
      tournament: 'Tournament',
      rapidfire: 'Rapid Fire',
      fff: 'Fastest Finger',
      superq: 'Super Question'
    };
    var mode = modeNames[modeKey] || 'Classic Solo';

    var levelLabel = '';
    var qObj = null;
    var hostCue = 'Read the question aloud, pause, then reveal options.';
    var scoreboard = [];
    var locked = String(gv.CurrentTargetAnswer || '').toUpperCase();
    var timerText = '';
    var timerLabel = 'Question Clock';
    var timerMax = 0;
    var timerRemaining = null;
    var timerActive = false;
    var timerPaused = !!gv.TimerPaused;
    var phaseLabel = 'Question Live';
    var progressCur = 0;
    var progressTotal = 15;
    var modeMeta = {};
    var eliminated = readEliminatedOptions(isShuffle);

    var pafEl = document.querySelector('.pafClockDiv');
    var pafOpen = !!(pafEl && pafEl.classList.contains('is-open'));
    var sqState = (typeof window.getSuperQuestionHostState === 'function') ? window.getSuperQuestionHostState() : null;
    var superQInfo = null;

    if (modeKey === 'lobby') {
      levelLabel = 'Waiting';
      phaseLabel = 'Choosing Mode';
      timerText = '—';
      timerLabel = 'Waiting to Start';
      hostCue = 'Player is on the main screen choosing a mode. Stand by or start a new Classic game.';
      progressCur = 0;
      progressTotal = 15;
    } else if (modeKey === 'superq') {
      var sqDomQ = document.getElementById('sqQuestionText');
      var sqDomInp = document.getElementById('sqAnswerInput');
      var sqStage = (sqState && sqState.stage) || 'lights_down';
      var sqStageLabels = {
        lights_down: 'Lights Down',
        question: 'Question Shown',
        typing: 'Player Typing',
        locked: 'Answer Locked',
        revealed: (sqState && sqState.resultState === 'correct') ? 'Correct!' : 'Incorrect'
      };
      var sqCues = {
        lights_down: 'Lights down for the Super Question! Press Next → to reveal the question.',
        question: 'Read the Super Question aloud (no options). Press Next → to open the answer box.',
        typing: 'Player is typing their answer. Wait for them to lock it in with Enter.',
        locked: 'Answer locked in! Hold suspense, then press Next → to reveal if they win 2x Superpower!',
        revealed: (sqState && sqState.resultState === 'correct')
          ? 'Correct! 2x Superpower unlocked for Q6–Q10. Press Next → for Question 6.'
          : 'Incorrect. Press Next → to continue to Question 6.'
      };
      levelLabel = 'Bonus · After Q5';
      phaseLabel = sqStageLabels[sqStage] || 'Super Question';
      progressCur = 5;
      progressTotal = 15;
      timerLabel = 'Untimed · Bonus';
      timerText = 'OFF';
      hostCue = sqCues[sqStage] || 'Super Question in progress — no multiple-choice options.';
      locked = (sqState && sqState.lockedAnswer) ? sqState.lockedAnswer : '';
      superQInfo = {
        stage: sqStage,
        resultState: (sqState && sqState.resultState) || null,
        category: (sqState && sqState.category) || 'General Knowledge',
        question: (sqState && sqState.question) || (sqDomQ ? sqDomQ.textContent.trim() : ''),
        answer: (sqState && sqState.answer) || '',
        aliases: (sqState && sqState.aliases) || [],
        hint: (sqState && sqState.hint) || '',
        typedAnswer: (sqState && sqState.typedAnswer) || (sqDomInp ? String(sqDomInp.value || '').trim() : ''),
        lockedAnswer: locked,
        superpowerUnlocked: !!(sqState && sqState.superpowerUnlocked)
      };
      modeMeta = {
        superStage: phaseLabel,
        resultState: superQInfo.resultState,
        reward: '2x Superpower (Q6–Q10)',
        nextLevel: 'Q6'
      };
    } else if (isShuffle && window.ShuffleEngine) {
      var sh = window.ShuffleEngine;
      var si = Number(sh.qIndex) || 0;
      var sRound = Number(sh.round) || 1;
      var sList = sh.questions || [];
      var sPhase = String(sh.phase || 'question');
      var sJumps = (sh.jumpsRemaining != null) ? Math.max(0, Number(sh.jumpsRemaining) || 0) : Math.max(0, 2 - (Number(sh.jumpsUsed) || 0));
      var sJumpStep = Number(sh._jumpStep) || 0;
      var sCanJump = typeof sh.canJumpNow === 'function' ? !!sh.canJumpNow() : (sJumps > 0 && si < 13 && !sh.lockedOption);
      var sBank = Number(sh.bank) || 0;
      levelLabel = 'Round ' + sRound + ' · Q' + (si + 1) + ' / 14';
      progressCur = Math.min(14, si + 1);
      progressTotal = 14;
      phaseLabel = sPhase.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      if (sList[si]) qObj = sList[si];
      if (sh.lockedOption) locked = String(sh.lockedOption).toUpperCase();
      timerLabel = 'Untimed Format';
      timerText = 'OFF';
      hostCue = sJumpStep > 0
        ? 'Jump in progress — press Jump or Next → to continue revealing.'
        : (locked ? 'Ask: "Final answer?" Hold the beat, then reveal!' : 'Keep energy high — ' + sJumps + ' Jump' + (sJumps === 1 ? '' : 's') + ' left.');
      modeMeta = {
        round: sRound,
        bank: sBank,
        jumpsRemaining: sJumps,
        jumpStep: sJumpStep,
        canJump: sCanJump,
        ataUsed: !!(sh.usedLifelines && sh.usedLifelines.ata),
        phase: sPhase
      };
    } else if (isTourney && window.TournamentEngine) {
      var te = window.TournamentEngine;
      var ti = Number(te.currentQuestionIndex != null ? te.currentQuestionIndex : (te.questionIndex || te.qIndex)) || 0;
      var tList = (te.activeQuestions && te.activeQuestions.length)
        ? te.activeQuestions
        : (te.questions || []);
      progressCur = Math.min(tList.length || 10, ti + 1);
      progressTotal = tList.length || 10;
      levelLabel = 'Q' + progressCur + ' / ' + progressTotal;
      if (tList[ti]) qObj = tList[ti];
      if (te.pendingReveal && te.pendingReveal.optUpper) {
        locked = String(te.pendingReveal.optUpper).toUpperCase();
      }
      var tTimerEl = document.getElementById('tourneyStageTimerDisplay');
      if (tTimerEl && tTimerEl.textContent) {
        timerText = tTimerEl.textContent.trim();
        var parsedT = parseFloat(timerText);
        if (isFinite(parsedT)) timerRemaining = parsedT;
      }
      timerLabel = 'Reaction Timer';
      timerActive = !!timerText && timerText !== '0.00s';
      var tPlayers = Array.isArray(te.players) ? te.players : [];
      var aliveCount = tPlayers.filter(function (p) { return !p.isEliminated; }).length;
      scoreboard = tPlayers.slice().sort(function (a, b) {
        if (!!a.isEliminated !== !!b.isEliminated) return a.isEliminated ? 1 : -1;
        return (Number(b.score) || 0) - (Number(a.score) || 0);
      }).slice(0, 10).map(function (p) {
        return {
          name: p.name || (p.isUser ? 'Player' : 'CPU'),
          score: Number(p.score) || 0,
          isUser: !!p.isUser,
          eliminated: !!p.isEliminated
        };
      });
      phaseLabel = locked ? 'Answer Locked' : 'Knockout Live';
      hostCue = locked ? 'Pause for dramatic effect, then reveal everyone\'s fate!' : 'Call out the standings (' + aliveCount + ' left) before revealing options.';
      modeMeta = {
        playersAlive: aliveCount,
        playersTotal: tPlayers.length || 10,
        leaderScore: scoreboard.length ? scoreboard[0].score : 0
      };
    } else if (isRF && window.RapidFireEngine) {
      var rf = window.RapidFireEngine;
      var ri = Number(rf.currentIndex != null ? rf.currentIndex : rf.qIndex) || 0;
      var rMax = Number(rf.maxQuestions) || 100;
      var rStreak = Number(rf.streak) || 0;
      var rBest = Number(rf.bestStreak) || 0;
      var rPhase = String(rf.phase || 'question_ready');
      var rSec = (typeof rf.timerSecondsLeft === 'number') ? Math.max(0, Math.round(rf.timerSecondsLeft)) : 30;
      progressCur = Math.min(rMax, ri + 1);
      progressTotal = rMax;
      levelLabel = 'Streak ' + rStreak + ' · Q' + progressCur + ' / ' + rMax;
      var rList = rf.questions || [];
      if (rList[ri]) qObj = rList[ri];
      if (rPhase === 'question_ready') phaseLabel = 'Ready to Reveal';
      else if (rPhase === 'question_prompt') phaseLabel = 'Question On Screen';
      else if (rPhase === 'question') phaseLabel = rf.timerPaused ? 'Clock Paused' : 'Timer Running';
      else if (rPhase === 'locked') phaseLabel = 'Locked — Q2 Final';
      else if (rPhase === 'correct_revealed') phaseLabel = 'Correct! Press →';
      else if (rPhase === 'wrong_revealed') phaseLabel = 'Wrong Answer';
      else if (rPhase === 'timed_out') phaseLabel = 'Time Up';
      else if (rPhase === 'summary') phaseLabel = 'Run Summary';
      else phaseLabel = 'Speed Blitz';
      locked = (rPhase === 'locked') ? String(rf.lockedOption || '').toUpperCase() : '';
      timerLabel = rPhase === 'question' ? (rf.timerPaused ? 'Paused (30s)' : 'Timer Bed (30s)') : '30s Timer + Bed';
      timerMax = 30;
      timerRemaining = rSec;
      timerText = rSec + 's';
      timerPaused = !!rf.timerPaused;
      timerActive = (rPhase === 'question' && !rf.timerPaused && rSec > 0);
      hostCue = rPhase === 'question_ready'
        ? 'Press → to reveal the question.'
        : (rPhase === 'question_prompt'
          ? 'Press → to reveal options and start the 30s synced timer.'
          : (rPhase === 'locked'
            ? 'Q2 Final Answer locked (' + locked + ')! Press → to reveal.'
            : (rPhase === 'correct_revealed'
              ? 'Correct! Press → to drop the question down and load the next.'
              : '30s clock synced to timer music · Streak: ' + rStreak + '.')));
      modeMeta = {
        streak: rStreak,
        bestStreak: rBest,
        maxQuestions: rMax,
        timerSeconds: rSec,
        phase: rPhase,
        freezeVisible: ri < 10,
        freezeUsed: !!rf.freezeUsed,
        freezeActive: !!rf.isFrozen,
        freezeLeft: Number(rf.freezeSecondsLeft) || 0
      };
    } else {
      var lvl = Number(gv.QuestionLevel) || 1;
      var ladder = isNoTimer && Array.isArray(gv.NoTimerPrizeAmounts) && gv.NoTimerPrizeAmounts.length
        ? gv.NoTimerPrizeAmounts
        : ((Array.isArray(gv.PrizeAmounts) && gv.PrizeAmounts.length) ? gv.PrizeAmounts : [500, 1000, 1500, 2000, 2500, 5000, 10000, 20000, 30000, 50000, 75000, 125000, 250000, 500000, 1000000]);
      var maxLvl = ladder.length;
      progressCur = Math.min(maxLvl, lvl);
      progressTotal = maxLvl;
      levelLabel = 'Q' + lvl + ' / ' + maxLvl;
      if (Array.isArray(gv.QuestionsAndAnswers) && gv.QuestionsAndAnswers[lvl - 1]) {
        qObj = gv.QuestionsAndAnswers[lvl - 1];
      }
      var safeVal = lvl > 10 ? ladder[9] : (lvl > 5 ? ladder[4] : 0);
      var currentPrize = ladder[Math.max(0, lvl - 1)] || 0;

      if (gv.IsInCommercial) phaseLabel = 'Commercial Break';
      else if (locked) phaseLabel = 'Answer Locked';
      else if (gv.QuestionInProgress) phaseLabel = 'Question Live';
      else phaseLabel = 'Lights Down / Ready';

      if (isNoTimer) {
        timerLabel = 'No-Timer Mode';
        timerText = 'OFF';
      } else {
        if (typeof window.getConfiguredTierTimerSeconds === 'function') {
          timerMax = Number(window.getConfiguredTierTimerSeconds(lvl)) || 0;
        } else {
          timerMax = lvl >= 11 ? 0 : (lvl < 6 ? 45 : 60);
        }
        if (timerMax <= 0) {
          timerLabel = 'Untimed Level';
          timerText = 'OFF';
        }
      }

      if (locked) {
        hostCue = lvl >= 10
          ? 'Big money! Hold silence after "Final answer?" before revealing.'
          : 'Confirm with the player: "Locking ' + locked + ' — let\'s see if you\'re right!"';
      } else if (lvl >= 11) {
        hostCue = 'High-stakes zone. Let the tension breathe before offering a lifeline.';
      } else if (lvl === 5 || lvl === 10) {
        hostCue = 'Milestone question! Remind the room of the guaranteed safety net (' + formatMoneyCompact(currentPrize) + ').';
      }

      modeMeta = {
        currentPrize: currentPrize,
        safeHaven: safeVal,
        freezeVisible: (!isNoTimer && lvl <= 10),
        freezeUsed: (typeof window.isClassicFreezeUsed === 'function') ? !!window.isClassicFreezeUsed() : false,
        freezeActive: (typeof window.isClassicFreezeActive === 'function') ? !!window.isClassicFreezeActive() : false,
        freezeLeft: (typeof window.getClassicFreezeSecondsLeft === 'function') ? (Number(window.getClassicFreezeSecondsLeft()) || 0) : 0,
        lifelines: {
          '5050': !!gv.IsFFLifeLineUsed,
          paf: !!gv.IsPAFLifeLineUsed,
          ata: !!gv.IsATALifeLineUsed,
          stq: !!gv.IsSTQLifeLineUsed,
          freeze: (typeof window.isClassicFreezeUsed === 'function') ? !!window.isClassicFreezeUsed() : false
        }
      };
    }

    // Host Tab prominent clock strictly shows Question Timers (never Phone-a-Friend)
    if (!isTourney && !isShuffle && !isRF && !isNoTimer && modeKey !== 'lobby' && modeKey !== 'superq') {
      var tDigits = document.getElementById('timerSecondsText') || document.querySelector('.timerSecondsDiv > span') || document.querySelector('.timerSecondsP');
      var strap = document.querySelector('.timerStrapDiv');
      var strapVisible = !!(strap && window.getComputedStyle(strap).display !== 'none' && Number(window.getComputedStyle(strap).opacity || '1') > 0.05);
      timerLabel = 'Question Clock';
      if (tDigits && tDigits.textContent && tDigits.textContent.trim()) {
        var rawTxt = tDigits.textContent.trim();
        var numVal = parseFloat(rawTxt.replace(/[^0-9.]/g, ''));
        if (isFinite(numVal)) {
          timerText = rawTxt;
          timerRemaining = numVal;
          timerActive = strapVisible && !timerPaused && numVal > 0;
        }
      }
      if (!timerText && timerMax > 0) {
        timerText = String(timerMax);
        timerRemaining = timerMax;
      }
      if (timerMax <= 0) {
        timerLabel = 'Untimed Level';
        timerText = 'OFF';
        timerActive = false;
      }
    }

    var timerUrgent = !!(timerActive && !isTourney && isFinite(timerRemaining) && timerRemaining !== null && timerRemaining > 0 && timerRemaining <= 10);

    var prompt = modeKey === 'lobby' ? ''
      : (modeKey === 'superq' && superQInfo ? stripHtml(superQInfo.question)
      : stripHtml((qObj && (qObj.Question || qObj.q || qObj.question)) || document.querySelector('.questionTd')?.textContent || ''));
    var optA = (modeKey === 'lobby' || modeKey === 'superq') ? '' : stripHtml((qObj && (qObj.AnswerA || qObj.a || (qObj.options && qObj.options.A))) || document.querySelector('#answerA .answerP')?.textContent || '');
    var optB = (modeKey === 'lobby' || modeKey === 'superq') ? '' : stripHtml((qObj && (qObj.AnswerB || qObj.b || (qObj.options && qObj.options.B))) || document.querySelector('#answerB .answerP')?.textContent || '');
    var optC = (modeKey === 'lobby' || modeKey === 'superq') ? '' : stripHtml((qObj && (qObj.AnswerC || qObj.c || (qObj.options && qObj.options.C))) || document.querySelector('#answerC .answerP')?.textContent || '');
    var optD = (modeKey === 'lobby' || modeKey === 'superq') ? '' : stripHtml((qObj && (qObj.AnswerD || qObj.d || (qObj.options && qObj.options.D))) || document.querySelector('#answerD .answerP')?.textContent || '');
    var correct = modeKey === 'lobby' ? ''
      : (modeKey === 'superq' && superQInfo ? superQInfo.answer
      : String((qObj && (qObj.CorrectAnswer || qObj.correct)) || gv.CurrentCorrectAnswer || '').replace(/[^a-dA-D]/g, '').toUpperCase().slice(0, 1));
    var category = modeKey === 'lobby' ? 'Ready'
      : (modeKey === 'superq' && superQInfo ? stripHtml(superQInfo.category)
      : stripHtml((qObj && (qObj.Category || qObj.category)) || gv.CurrentQuestionCategory || 'General Knowledge'));
    var explanation = modeKey === 'lobby' ? ''
      : (modeKey === 'superq' && superQInfo ? stripHtml(superQInfo.hint)
      : stripHtml((qObj && (qObj.Explanation || qObj.explanation || qObj.note || qObj.fact)) || ''));
    var hasImage = modeKey !== 'lobby' && modeKey !== 'superq' && !!((qObj && (qObj.ImageUrl || qObj.imageUrl)) || (document.getElementById('questionImageFrame')?.style.display === 'block'));
    var hasAudio = modeKey !== 'lobby' && modeKey !== 'superq' && !!((qObj && (qObj.AudioUrl || qObj.audioUrl)) || !!clueAudioUrl);

    var seenCount = (window.QuestionMemory && typeof window.QuestionMemory.count === 'function') ? window.QuestionMemory.count() : 0;
    var pacing = (typeof window.getPacingMode === 'function') ? window.getPacingMode() : 'slow';
    var fullName = ((gv.ContestantFirstName || '') + ' ' + (gv.ContestantLastName || '')).trim();
    if (!fullName || fullName === 'Contestant Name') fullName = 'Contestant';
    var diffFilter = String(gv.QuestionDifficultyFilter || 'progressive');
    var langCode = (typeof window.getGameLanguage === 'function') ? String(window.getGameLanguage() || 'en') : String(gv.SelectedLanguage || 'en');

    return {
      ts: Date.now(),
      modeKey: modeKey,
      mode: mode,
      levelLabel: levelLabel,
      phaseLabel: phaseLabel,
      category: category,
      prompt: prompt,
      options: { A: optA, B: optB, C: optC, D: optD },
      eliminated: eliminated,
      correct: correct,
      locked: locked,
      superQ: superQInfo,
      explanation: explanation,
      hostCue: hostCue,
      scoreboard: scoreboard,
      pacing: pacing,
      hasImage: hasImage,
      hasAudio: hasAudio,
      timerPaused: timerPaused,
      timerActive: timerActive,
      timerUrgent: timerUrgent,
      timerText: timerText,
      timerLabel: timerLabel,
      timerMax: timerMax,
      timerRemaining: timerRemaining,
      pafOpen: pafOpen,
      progressCur: progressCur,
      progressTotal: progressTotal,
      modeMeta: modeMeta,
      contestantName: fullName,
      difficulty: diffFilter,
      language: langCode.toUpperCase(),
      seenCount: seenCount,
      questionInProgress: !!gv.QuestionInProgress
    };
  }

  function renderHostCheatSheetInto(targetPrefix, snap) {
    var modeEl = document.getElementById(targetPrefix + 'Mode');
    var lvlEl = document.getElementById(targetPrefix + 'Level');
    var catEl = document.getElementById(targetPrefix + 'Cat');
    var qEl = document.getElementById(targetPrefix + 'Question');
    var optsEl = document.getElementById(targetPrefix + 'Options');
    var expEl = document.getElementById(targetPrefix + 'Explanation');
    var mediaEl = document.getElementById(targetPrefix + 'Media');
    var seenEl = document.getElementById(targetPrefix + 'SeenCount');
    var lockEl = document.getElementById(targetPrefix + 'Locked');
    var timerEl = document.getElementById(targetPrefix + 'Timer');
    var cueEl = document.getElementById(targetPrefix + 'Cue');
    var boardWrapEl = document.getElementById(targetPrefix + 'ScoreboardWrap');
    var boardEl = document.getElementById(targetPrefix + 'Scoreboard');
    var paceSel = document.getElementById(targetPrefix + 'PacingSelect');

    if (modeEl) modeEl.textContent = snap.mode || 'Classic Solo';
    if (lvlEl) lvlEl.textContent = snap.levelLabel || '—';
    if (catEl) catEl.textContent = snap.category || 'General Knowledge';
    if (qEl) {
      qEl.textContent = snap.modeKey === 'lobby'
        ? 'Player is on the main screen choosing a game mode. This view will update automatically as soon as they start.'
        : (snap.prompt || 'Waiting for active question...');
    }
    if (seenEl) seenEl.textContent = String(snap.seenCount || 0);
    if (paceSel && snap.pacing && paceSel.value !== snap.pacing) paceSel.value = snap.pacing;
    if (timerEl) {
      timerEl.textContent = snap.timerText ? ('⏱ ' + snap.timerText + (snap.timerPaused && snap.timerText !== 'OFF' && snap.timerText !== '—' ? ' (Paused)' : '')) : '⏱ —';
    }
    if (cueEl) cueEl.textContent = snap.hostCue || 'Read the question aloud and build suspense before revealing.';
    if (lockEl) {
      lockEl.textContent = snap.locked ? ('Locked: ' + snap.locked) : 'Not locked yet';
      lockEl.classList.toggle('is-locked', !!snap.locked);
    }
    if (mediaEl) {
      var tags = [];
      if (snap.hasImage) tags.push('Image Clue');
      if (snap.hasAudio) tags.push('Audio Clue');
      mediaEl.textContent = tags.length ? tags.join(' · ') : 'Text Only';
    }
    if (optsEl) {
      if (snap.modeKey === 'lobby' || snap.modeKey === 'superq') {
        optsEl.innerHTML = '';
        optsEl.style.display = 'none';
      } else {
        optsEl.style.display = '';
        var letters = ['A', 'B', 'C', 'D'];
        var elim = snap.eliminated || {};
        optsEl.innerHTML = letters.map(function (ltr) {
          var isCorrect = !cheatHideAnswer && snap.correct === ltr;
          var isLocked = snap.locked === ltr;
          var isOut = !!elim[ltr];
          return '<div class="hcs-opt' + (isCorrect ? ' is-correct' : '') + (isLocked ? ' is-locked' : '') + (isOut ? ' is-out' : '') + '">' +
            '<span class="hcs-opt-ltr">' + ltr + '</span>' +
            '<span class="hcs-opt-txt">' + escHtml((snap.options && snap.options[ltr]) || '—') + '</span>' +
            (isOut ? '<span class="hcs-opt-badge out">OUT</span>' : (isCorrect ? '<span class="hcs-opt-badge">✓ ANSWER</span>' : (isLocked ? '<span class="hcs-opt-badge lock">LOCKED</span>' : ''))) +
          '</div>';
        }).join('');
      }
    }
    if (expEl) {
      expEl.textContent = snap.explanation || (snap.modeKey === 'lobby' ? 'Stand by for the player to pick a format.' : (snap.modeKey === 'superq' ? 'Typed-answer bonus round.' : 'No extra host note for this question.'));
    }
    if (boardWrapEl && boardEl) {
      if (Array.isArray(snap.scoreboard) && snap.scoreboard.length) {
        boardWrapEl.style.display = '';
        boardEl.innerHTML = snap.scoreboard.map(function (p, i) {
          return '<div class="hcs-score-row' + (p.isUser ? ' is-user' : '') + (p.eliminated ? ' is-out' : '') + '">' +
            '<span>' + (i + 1) + '. ' + escHtml(p.name) + (p.eliminated ? ' (Out)' : '') + '</span>' +
            '<strong>' + Number(p.score || 0) + '</strong>' +
          '</div>';
        }).join('');
      } else {
        boardWrapEl.style.display = 'none';
      }
    }
  }

  function applyHostMonitorSnapshot(snap, statusLabel) {
    if (!snap) return;
    var prev = lastHostSnap;
    lastHostSnap = snap;

    // Generate concise live feed updates when state transitions happen
    if (!prev) {
      addHostFeedEvent('Synced with player (' + (snap.mode || 'Lobby') + (snap.levelLabel ? ' · ' + snap.levelLabel : '') + ')', 'room');
    } else {
      if (snap.modeKey !== prev.modeKey) {
        addHostFeedEvent('Mode changed to ' + (snap.mode || snap.modeKey), 'mode');
      }
      if (snap.prompt && snap.prompt !== prev.prompt) {
        addHostFeedEvent('New question: ' + (snap.levelLabel || '—') + ' (' + (snap.category || 'Trivia') + ')', 'question');
      }
      if (snap.locked && snap.locked !== prev.locked) {
        addHostFeedEvent('Answer locked: ' + snap.locked, 'lock');
      }
      if (snap.pafOpen && !prev.pafOpen) {
        addHostFeedEvent('Phone-a-Friend 30s clock started', 'lifeline');
      }
      if (snap.timerText !== 'OFF' && snap.timerText !== '—' && snap.modeKey !== 'lobby') {
        if (snap.timerPaused !== prev.timerPaused) {
          addHostFeedEvent(snap.timerPaused ? 'Clock paused at ' + (snap.timerText || '—') : 'Clock resumed (' + (snap.timerText || '—') + ')', 'timer');
        }
        if (snap.timerUrgent && !prev.timerUrgent) {
          addHostFeedEvent('Timer under 10 seconds (' + snap.timerText + ')', 'warn');
        }
      }
      var prevLL = (prev.modeMeta && prev.modeMeta.lifelines) || {};
      var curLL = (snap.modeMeta && snap.modeMeta.lifelines) || {};
      var llNames = { '5050': '50:50', paf: 'Phone-a-Friend', ata: 'Ask the Audience', stq: 'Switch Question' };
      Object.keys(llNames).forEach(function (k) {
        if (curLL[k] && !prevLL[k]) addHostFeedEvent('Lifeline used: ' + llNames[k], 'lifeline');
      });
      if (snap.modeKey === 'shuffle' && prev.modeKey === 'shuffle') {
        if ((snap.modeMeta.jumpsRemaining || 0) < (prev.modeMeta.jumpsRemaining || 0)) {
          addHostFeedEvent('Jump the Question used (' + snap.modeMeta.jumpsRemaining + ' left)', 'lifeline');
        }
        if (snap.modeMeta.round && snap.modeMeta.round !== prev.modeMeta.round) {
          addHostFeedEvent('Advanced to Shuffle Round ' + snap.modeMeta.round, 'mode');
        }
      }
      if (snap.modeKey === 'rapidfire' && prev.modeKey === 'rapidfire') {
        if ((snap.modeMeta.streak || 0) > (prev.modeMeta.streak || 0) && (snap.modeMeta.streak % 5 === 0)) {
          addHostFeedEvent('Rapid Fire streak hit ' + snap.modeMeta.streak + '!', 'mode');
        }
      }
    }

    var root = document.getElementById('companionHostMonitor');
    if (root) root.setAttribute('data-chm-mode', snap.modeKey || 'classic');

    renderHostCheatSheetInto('chm', snap);

    var st = document.getElementById('chmSyncStatus');
    if (st && statusLabel) st.textContent = statusLabel;

    // Mode Banner + Context Strip
    var badgeEl = document.getElementById('chmModeBadge');
    if (badgeEl) badgeEl.textContent = snap.mode || 'Classic Solo';
    var phaseEl = document.getElementById('chmPhasePill');
    if (phaseEl) phaseEl.textContent = snap.phaseLabel || 'Live';
    var metaLineEl = document.getElementById('chmPlayerMeta');
    if (metaLineEl) {
      metaLineEl.textContent = [snap.contestantName || 'Contestant', String(snap.difficulty || 'progressive').toUpperCase(), snap.language || 'EN'].join(' · ');
    }

    // Prominent Live Timer Card
    var timerCard = document.getElementById('chmTimerCard');
    var timerBig = document.getElementById('chmTimerBig');
    var timerLbl = document.getElementById('chmTimerLabel');
    var timerState = document.getElementById('chmTimerState');
    var timerBarFill = document.getElementById('chmTimerBarFill');
    var timerToggleBtn = document.getElementById('chmTimerToggleBtn');

    var isTimedNumeric = snap.timerText && snap.timerText !== 'OFF' && snap.timerText !== '—';
    var stateText = snap.modeKey === 'lobby' ? 'LOBBY'
      : (!isTimedNumeric ? 'UNTIMED'
      : (snap.timerPaused ? 'PAUSED'
      : (snap.timerUrgent ? 'HURRY'
      : (snap.timerActive ? 'RUNNING' : 'READY'))));

    if (timerBig) {
      timerBig.textContent = !isTimedNumeric
        ? (snap.timerText || '—')
        : (snap.modeKey === 'tournament' ? snap.timerText : (snap.timerText.indexOf('s') !== -1 ? snap.timerText : snap.timerText + 's'));
    }
    if (timerLbl) timerLbl.textContent = snap.timerLabel || 'Question Clock';
    if (timerState) timerState.textContent = stateText;
    if (timerCard) {
      timerCard.classList.toggle('is-running', !!snap.timerActive && !snap.timerUrgent);
      timerCard.classList.toggle('is-urgent', !!snap.timerUrgent);
      timerCard.classList.toggle('is-paused', !!snap.timerPaused && isTimedNumeric);
      timerCard.classList.toggle('is-untimed', !isTimedNumeric);
    }
    if (timerBarFill) {
      if (snap.timerMax > 0 && snap.timerRemaining !== null && isFinite(snap.timerRemaining)) {
        var pct = Math.max(0, Math.min(100, (snap.timerRemaining / snap.timerMax) * 100));
        timerBarFill.style.width = pct.toFixed(1) + '%';
      } else {
        timerBarFill.style.width = isTimedNumeric ? '100%' : '0%';
      }
    }
    if (timerToggleBtn) {
      timerToggleBtn.disabled = !isTimedNumeric || snap.modeKey === 'tournament' || snap.modeKey === 'lobby';
      timerToggleBtn.textContent = snap.timerPaused ? 'Resume Clock' : 'Pause Clock';
    }

    // Mode-Adaptive Stats & Progress Card
    var statsGrid = document.getElementById('chmModeStatsGrid');
    var progFill = document.getElementById('chmModeProgressFill');
    var progText = document.getElementById('chmModeProgressText');
    var modeBadges = document.getElementById('chmModeStatusBadges');
    var mm = snap.modeMeta || {};
    var pCur = Number(snap.progressCur) || 0;
    var pTot = Number(snap.progressTotal) || 15;
    var progPct = pTot > 0 ? Math.max(0, Math.min(100, (pCur / pTot) * 100)) : 0;
    if (progFill) progFill.style.width = progPct.toFixed(1) + '%';
    if (progText) progText.textContent = snap.modeKey === 'lobby' ? 'Waiting to begin' : (pCur + ' / ' + pTot);

    var cards = [];
    var badgesHtml = '';
    if (snap.modeKey === 'superq') {
      cards = [
        { k: 'Stage', v: mm.superStage || snap.phaseLabel || 'Live' },
        { k: 'Reward', v: mm.reward || '2x Superpower' },
        { k: 'Typed', v: (snap.superQ && (snap.superQ.lockedAnswer || snap.superQ.typedAnswer)) ? (snap.superQ.lockedAnswer || snap.superQ.typedAnswer) : '—' },
        { k: 'Next', v: mm.nextLevel || 'Q6' }
      ];
      badgesHtml = '<span class="chm-ll-chip is-ready">Super Question · Typed Answer</span>';
    } else if (snap.modeKey === 'shuffle') {
      var shJumps = mm.jumpsRemaining != null ? mm.jumpsRemaining : 2;
      cards = [
        { k: 'Round', v: 'R' + (mm.round || 1) },
        { k: 'Question', v: pCur + ' / 14' },
        { k: 'Bank', v: formatMoneyCompact(mm.bank || 0) },
        { k: 'Jumps', v: shJumps + ' left' }
      ];
      badgesHtml = '<span class="chm-ll-chip ' + (mm.ataUsed ? 'is-used' : 'is-ready') + '">Audience: ' + (mm.ataUsed ? 'Used' : 'Ready') + '</span>' +
        '<span class="chm-ll-chip ' + (shJumps > 0 || mm.jumpStep > 0 ? 'is-ready' : 'is-used') + '">Jump: ' + (mm.jumpStep > 0 ? 'Active' : (shJumps > 0 ? shJumps + ' Left' : 'Used')) + '</span>';
    } else if (snap.modeKey === 'tournament') {
      cards = [
        { k: 'Question', v: pCur + ' / ' + pTot },
        { k: 'Alive', v: (mm.playersAlive != null ? mm.playersAlive : 10) + ' / ' + (mm.playersTotal || 10) },
        { k: 'Leader', v: String(mm.leaderScore || 0) + ' pts' },
        { k: 'Clock', v: snap.timerText || '0.00s' }
      ];
      badgesHtml = '<span class="chm-ll-chip is-ready">Bracket Knockout</span>';
    } else if (snap.modeKey === 'rapidfire') {
      cards = [
        { k: 'Question', v: pCur + ' / ' + (mm.maxQuestions || 100) },
        { k: 'Streak', v: String(mm.streak || 0) },
        { k: 'Best Streak', v: String(mm.bestStreak || 0) },
        { k: 'Timer', v: (mm.timerSeconds != null ? mm.timerSeconds : 30) + 's' }
      ];
      badgesHtml = '<span class="chm-ll-chip is-ready">30s Synced Timer · Q2 Final Lock</span>';
    } else if (snap.modeKey === 'lobby') {
      cards = [
        { k: 'Status', v: 'Main Screen' },
        { k: 'Contestant', v: snap.contestantName || 'Contestant' },
        { k: 'Difficulty', v: String(snap.difficulty || 'progressive').toUpperCase() },
        { k: 'Language', v: snap.language || 'EN' }
      ];
      badgesHtml = '<span class="chm-ll-chip is-ready">Updates automatically on mode start</span>';
    } else {
      var ll = mm.lifelines || {};
      var leftCount = ['5050', 'paf', 'ata', 'stq'].filter(function (k) { return !ll[k]; }).length;
      cards = [
        { k: 'Question', v: pCur + ' / ' + pTot },
        { k: 'Playing For', v: formatMoneyCompact(mm.currentPrize || 0) },
        { k: 'Safe Haven', v: mm.safeHaven ? formatMoneyCompact(mm.safeHaven) : 'None yet' },
        { k: 'Lifelines', v: leftCount + ' / 4' }
      ];
      var defs = [
        { k: '5050', l: '50:50' },
        { k: 'paf', l: 'Phone' },
        { k: 'ata', l: 'Audience' },
        { k: 'stq', l: 'Switch' }
      ];
      badgesHtml = defs.map(function (d) {
        return '<span class="chm-ll-chip ' + (ll[d.k] ? 'is-used' : 'is-ready') + '">' + d.l + ': ' + (ll[d.k] ? 'Used' : 'Ready') + '</span>';
      }).join('');
    }
    if (statsGrid) {
      statsGrid.innerHTML = cards.map(function (c) {
        return '<div class="chm-stat-tile"><span class="chm-stat-k">' + escHtml(c.k) + '</span><strong class="chm-stat-v">' + escHtml(c.v) + '</strong></div>';
      }).join('');
    }
    if (modeBadges) modeBadges.innerHTML = badgesHtml;

    // Super Question Answer & Live Input Card (only visible during Super Question)
    var sqCard = document.getElementById('chmSuperQCard');
    var lockRow = document.getElementById('chmLockRow');
    if (lockRow) lockRow.style.display = (snap.modeKey === 'superq' || snap.modeKey === 'lobby') ? 'none' : '';
    if (sqCard) {
      if (snap.modeKey === 'superq' && snap.superQ) {
        sqCard.style.display = '';
        var sq = snap.superQ;
        var sqAnsEl = document.getElementById('chmSqAnswer');
        var sqTypedEl = document.getElementById('chmSqTyped');
        var sqAliasesEl = document.getElementById('chmSqAliases');
        var sqStateEl = document.getElementById('chmSqResult');
        if (sqAnsEl) sqAnsEl.textContent = cheatHideAnswer ? 'Hidden (click Show Answer)' : (sq.answer || '—');
        if (sqTypedEl) {
          sqTypedEl.textContent = sq.lockedAnswer
            ? (sq.lockedAnswer + ' (Locked)')
            : (sq.typedAnswer ? (sq.typedAnswer + ' (Typing…)') : 'Nothing typed yet');
        }
        if (sqAliasesEl) {
          sqAliasesEl.textContent = (Array.isArray(sq.aliases) && sq.aliases.length && !cheatHideAnswer)
            ? ('Accepted: ' + sq.aliases.join(', '))
            : (cheatHideAnswer ? 'Aliases hidden' : 'Accepted: exact answer');
        }
        if (sqStateEl) {
          sqStateEl.textContent = sq.resultState === 'correct' ? 'CORRECT' : (sq.resultState === 'wrong' ? 'INCORRECT' : (sq.lockedAnswer ? 'LOCKED IN' : (snap.phaseLabel || 'LIVE').toUpperCase()));
          sqStateEl.className = 'chm-sq-state' + (sq.resultState === 'correct' ? ' is-correct' : (sq.resultState === 'wrong' ? ' is-wrong' : ''));
        }
      } else {
        sqCard.style.display = 'none';
      }
    }

    // Adapt Remote Lifelines section to the player's chosen mode
    var llWrap = document.getElementById('chmLifelinesWrap');
    if (llWrap) {
      var showRFLL = (snap.modeKey === 'rapidfire' && !!mm.freezeVisible);
      var showLL = (snap.modeKey === 'classic' || snap.modeKey === 'notimer' || snap.modeKey === 'shuffle' || showRFLL);
      llWrap.style.display = showLL ? '' : 'none';
      if (showLL) {
        var llMap = snap.modeKey === 'shuffle'
          ? { '5050': true, paf: true, ata: !!(mm.ataUsed), stq: true, jump: !(mm.canJump || mm.jumpStep > 0), freeze: true }
          : (mm.lifelines || {});
        llWrap.querySelectorAll('[data-chm-cmd="lifeline"]').forEach(function (btn) {
          var key = btn.getAttribute('data-chm-val');
          if (key === 'freeze') {
            var showFreeze = ((snap.modeKey === 'classic' || snap.modeKey === 'rapidfire') && !!mm.freezeVisible);
            btn.style.display = showFreeze ? '' : 'none';
            if (showFreeze) {
              var fActive = !!mm.freezeActive;
              var fUsed = !!mm.freezeUsed;
              var fLeft = Number(mm.freezeLeft) || 0;
              btn.textContent = fActive ? ('Frozen ' + fLeft + 's') : (fUsed ? 'Freeze Used' : 'Freeze 10s');
              btn.disabled = fUsed || fActive;
              btn.classList.toggle('is-used-ll', fUsed && !fActive);
              btn.classList.toggle('is-frozen-ll', fActive);
            }
            return;
          }
          if (snap.modeKey === 'rapidfire') {
            btn.style.display = 'none';
            return;
          }
          if (snap.modeKey === 'shuffle') {
            var showInShuffle = (key === 'ata' || key === 'jump');
            btn.style.display = showInShuffle ? '' : 'none';
            if (key === 'jump') {
              var rem = mm.jumpsRemaining != null ? mm.jumpsRemaining : 2;
              btn.textContent = mm.jumpStep > 0 ? 'Jump Step →' : ('Jump (' + rem + ' left)');
              btn.disabled = !(mm.canJump || mm.jumpStep > 0);
              btn.classList.toggle('is-used-ll', rem <= 0 && !mm.jumpStep);
              return;
            }
          } else {
            btn.style.display = (key === 'jump') ? 'none' : '';
          }
          var isUsed = !!llMap[key];
          btn.disabled = isUsed;
          btn.classList.toggle('is-used-ll', isUsed);
        });
      }
    }
  }

  function showHostStageCallout(text) {
    var msg = String(text || '').trim();
    if (!msg) return;
    var existing = document.getElementById('hostPartyCalloutBanner');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var banner = document.createElement('div');
    banner.id = 'hostPartyCalloutBanner';
    banner.className = 'host-party-callout';
    banner.setAttribute('role', 'status');
    banner.textContent = msg;
    document.body.appendChild(banner);
    requestAnimationFrame(function () { banner.classList.add('is-visible'); });
    clearTimeout(window._hostCalloutTimer);
    window._hostCalloutTimer = setTimeout(function () {
      banner.classList.remove('is-visible');
      setTimeout(function () { if (banner.parentNode) banner.parentNode.removeChild(banner); }, 320);
    }, 3200);
  }

  function broadcastSnapshot(force) {
    if (isHostMonitorMode()) return;
    var now = Date.now();
    if (!force && now - lastBroadcastAt < 180) return;
    lastBroadcastAt = now;
    var snap = readLiveGameSnapshot();
    if (cheatDrawerOpen) renderHostCheatSheetInto('hcs', snap);
    try {
      if (syncChannel) syncChannel.postMessage({ type: 'snapshot', payload: snap });
    } catch (e) {}
    if (roomState.roomId && roomState.role === 'player') {
      sendWsJson({ type: 'snapshot', payload: snap });
    }
    safeSet(SYNC_STORAGE_KEY, JSON.stringify(snap));
  }

  function sendRemoteCommand(action, value) {
    var eventId = makeEventId();
    var msg = { type: 'command', eventId: eventId, action: action, value: value || '', ts: Date.now() };
    if (roomState.roomId && roomState.role === 'host') {
      sendWsJson(msg);
      if (action === 'lock' || action === 'next' || action === 'newGame') {
        roomState.lastBuzz = null;
        updateRoomPresenceUI();
      }
      return;
    }
    try {
      if (syncChannel) syncChannel.postMessage(msg);
    } catch (e) {}
    safeSet(CMD_STORAGE_KEY, JSON.stringify(msg));
  }

  function executeRemoteCommand(action, value) {
    if (isHostMonitorMode()) return;
    isRemoteExecution = true;
    try {
      if (action === 'next') {
        var nextBtn = document.getElementById('tabNextBtn') || document.getElementById('btnNext');
        if (nextBtn) nextBtn.click();
        else if (typeof window.pressKey === 'function') window.pressKey(39);
      } else if (action === 'timer') {
        if (typeof window.pressKey === 'function') window.pressKey(48);
      } else if (action === 'tree') {
        if (typeof window.toggleMoneyTreeDisplay === 'function') window.toggleMoneyTreeDisplay();
        else { var tBtn = document.getElementById('btnTree'); if (tBtn) tBtn.click(); }
      } else if (action === 'lightsDown') {
        var ldBtn = document.getElementById('btnLightsDown');
        if (ldBtn) ldBtn.click();
      } else if (action === 'winnings') {
        var wBtn = document.getElementById('btnTPM');
        if (wBtn) wBtn.click();
        else if (typeof window.pressKey === 'function') window.pressKey(40);
      } else if (action === 'newGame') {
        if (typeof window.dismissWelcomeOverlay === 'function') {
          window.dismissWelcomeOverlay(function () {
            var ng = document.getElementById('btnNewGame');
            if (ng) ng.click();
          });
        } else {
          var ng2 = document.getElementById('btnNewGame');
          if (ng2) ng2.click();
        }
      } else if (action === 'lifeline') {
        if (value === 'jump') {
          if (window.ShuffleEngine && window.ShuffleEngine.isActive && typeof window.ShuffleEngine.useJump === 'function') {
            window.ShuffleEngine.useJump();
          } else {
            var jBtn = document.getElementById('shuffleBtnJump');
            if (jBtn) jBtn.click();
          }
        } else if (value === 'freeze') {
          if (window.RapidFireEngine && window.RapidFireEngine.isActive && typeof window.RapidFireEngine.triggerFreezeTimer === 'function') {
            window.RapidFireEngine.triggerFreezeTimer();
          } else if (typeof window.triggerClassicFreezeTimer === 'function') {
            window.triggerClassicFreezeTimer();
          }
        } else {
          var map = { '5050': 'btn5050', paf: 'btnPAF', ata: 'btnATA', stq: 'btnSTQ' };
          var llBtn = map[value] ? document.getElementById(map[value]) : null;
          if (llBtn) llBtn.click();
        }
      } else if (action === 'undoLock') {
        if (typeof window.undoLockedAnswer === 'function') window.undoLockedAnswer();
      } else if (action === 'undoLl') {
        if (typeof window.undoLastLifeline === 'function') window.undoLastLifeline();
      } else if (action === 'playClue') {
        toggleClueAudio();
      } else if (action === 'soundboard') {
        playSoundboardCue(value);
      } else if (action === 'pacing' && typeof window.setPacingMode === 'function') {
        window.setPacingMode(value);
      } else if (action === 'callout') {
        showHostStageCallout(value);
      } else if (action === 'audience') {
        if (value === 'applause' && window.AudienceAudio && window.AudienceAudio.playApplause) window.AudienceAudio.playApplause({ durationMs: 2600, intensity: 0.88 });
        else if (value === 'gasp' && window.AudienceAudio && window.AudienceAudio.playGasp) window.AudienceAudio.playGasp({ intensity: 0.85 });
        else if (value === 'murmur' && window.AudienceAudio && window.AudienceAudio.playMurmur) window.AudienceAudio.playMurmur({ durationMs: 2400, intensity: 0.72, tension: 0.65 });
        else if (value === 'lightsDown') playSoundboardCue('lights_down');
      } else if (action === 'lock' && /^[ABCD]$/.test(String(value || ''))) {
        var el = document.getElementById('answer' + value);
        if (el) el.click();
      }
    } finally {
      isRemoteExecution = false;
    }
    setTimeout(function () { broadcastSnapshot(true); }, 120);
  }

  function ensureHostCheatSheetDrawer() {
    var drawer = document.getElementById('hostCheatSheetDrawer');
    if (drawer) return drawer;
    drawer = document.createElement('aside');
    drawer.id = 'hostCheatSheetDrawer';
    drawer.setAttribute('aria-label', 'Host Cheat-Sheet');
    drawer.innerHTML =
      '<div class="hcs-head">' +
        '<div>' +
          '<div class="hcs-title">Host Cheat-Sheet</div>' +
          '<div class="hcs-meta"><span id="hcsMode">Classic Solo</span> · <span id="hcsLevel">Q1</span> · <span id="hcsCat">General</span></div>' +
        '</div>' +
        '<div style="display:flex;gap:6px;align-items:center;">' +
          '<a class="hcs-popout-link" href="?view=host" target="_blank" rel="noopener" title="Open dedicated Host Monitor in a separate tab (dual-screen)">Host Tab ↗</a>' +
          '<button type="button" class="hcs-icon-btn" id="hcsCloseBtn" aria-label="Close Host Cheat-Sheet">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="hcs-body">' +
        '<div class="hcs-pill-row">' +
          '<span class="hcs-pill" id="hcsLocked">Not locked yet</span>' +
          '<span class="hcs-pill" id="hcsTimer">⏱ —</span>' +
          '<span class="hcs-pill" id="hcsMedia">Text Only</span>' +
          '<button type="button" class="hcs-pill-btn" id="hcsHideAnsBtn">Hide Answer</button>' +
        '</div>' +
        '<div class="hcs-cue-card">' +
          '<div class="hcs-sub">LIVE HOST CUE</div>' +
          '<div id="hcsCue" class="hcs-cue-text">Read the question aloud and pause before revealing options.</div>' +
        '</div>' +
        '<div class="hcs-q-card">' +
          '<div id="hcsQuestion" class="hcs-q-text">Waiting for active question...</div>' +
          '<div id="hcsOptions" class="hcs-opts"></div>' +
        '</div>' +
        '<div class="hcs-lock-row" aria-label="Remote Lock Option">' +
          '<button type="button" class="hcs-lock-btn" data-hcs-cmd="lock" data-hcs-val="A">Lock A</button>' +
          '<button type="button" class="hcs-lock-btn" data-hcs-cmd="lock" data-hcs-val="B">Lock B</button>' +
          '<button type="button" class="hcs-lock-btn" data-hcs-cmd="lock" data-hcs-val="C">Lock C</button>' +
          '<button type="button" class="hcs-lock-btn" data-hcs-cmd="lock" data-hcs-val="D">Lock D</button>' +
        '</div>' +
        '<div class="hcs-note-card" id="hcsScoreboardWrap" style="display:none;">' +
          '<div class="hcs-sub">PARTY STANDINGS</div>' +
          '<div id="hcsScoreboard" class="hcs-scoreboard"></div>' +
        '</div>' +
        '<div class="hcs-note-card">' +
          '<div class="hcs-sub">HOST NOTE / FUN FACT</div>' +
          '<div id="hcsExplanation" class="hcs-note-text">No extra host note for this question.</div>' +
        '</div>' +
        '<div class="hcs-quick-actions">' +
          '<button type="button" class="hcs-act-btn is-gold" data-hcs-cmd="next">Next / Reveal →</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="timer">Timer ‖</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="tree">Tree</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="playClue">♪ Play Clue</button>' +
          '<button type="button" class="hcs-act-btn is-warn" data-hcs-cmd="undoLock">Undo Lock</button>' +
          '<button type="button" class="hcs-act-btn is-warn" data-hcs-cmd="undoLl">Undo LL</button>' +
        '</div>' +
        '<div class="hcs-sub-row">' +
          '<span class="hcs-sub">PARTY REACTIONS &amp; PACING</span>' +
          '<select id="hcsPacingSelect" class="hcs-pace-select" aria-label="Show pacing">' +
            '<option value="slow">Authentic TV</option>' +
            '<option value="normal">Classic</option>' +
            '<option value="fast">Fast</option>' +
          '</select>' +
        '</div>' +
        '<div class="hcs-party-row">' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="audience" data-hcs-val="applause">Applause</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="audience" data-hcs-val="murmur">Tension</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="audience" data-hcs-val="gasp">Gasp</button>' +
          '<button type="button" class="hcs-act-btn" data-hcs-cmd="audience" data-hcs-val="lightsDown">Lights ↓</button>' +
        '</div>' +
        '<div class="hcs-callout-row">' +
          '<input type="text" id="hcsCalloutInput" class="hcs-callout-input" maxlength="64" placeholder="Flash stage banner (e.g. Final Answer?)" />' +
          '<button type="button" class="hcs-act-btn is-gold" id="hcsCalloutSendBtn">Flash</button>' +
        '</div>' +
        '<div class="hcs-sub-row">' +
          '<span class="hcs-sub">QUICK SOUNDBOARD</span>' +
          '<button type="button" class="hcs-link-btn" id="hcsOpenLadderBtn">Edit Ladder</button>' +
        '</div>' +
        '<div class="sb-grid sb-grid-compact" id="hcsSoundboardGrid"></div>' +
        '<div class="hcs-foot-stats">Seen memory: <strong id="hcsSeenCount">0</strong> questions (offline) · <button type="button" class="hcs-link-btn" id="hcsResetSeenBtn">Reset Seen</button></div>' +
      '</div>';
    document.body.appendChild(drawer);

    document.getElementById('hcsCloseBtn').addEventListener('click', function () {
      toggleCheatSheet(false);
    });
    document.getElementById('hcsHideAnsBtn').addEventListener('click', function (e) {
      cheatHideAnswer = !cheatHideAnswer;
      e.currentTarget.textContent = cheatHideAnswer ? 'Show Answer' : 'Hide Answer';
      broadcastSnapshot(true);
    });
    document.getElementById('hcsPacingSelect').addEventListener('change', function (e) {
      if (typeof window.setPacingMode === 'function') window.setPacingMode(e.target.value);
    });
    var sendHcsCallout = function () {
      var inp = document.getElementById('hcsCalloutInput');
      if (!inp || !inp.value.trim()) return;
      showHostStageCallout(inp.value.trim());
      inp.value = '';
    };
    document.getElementById('hcsCalloutSendBtn').addEventListener('click', sendHcsCallout);
    document.getElementById('hcsCalloutInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendHcsCallout(); }
    });
    document.getElementById('hcsOpenLadderBtn').addEventListener('click', openLadderModal);
    document.getElementById('hcsResetSeenBtn').addEventListener('click', function () {
      if (window.QuestionMemory && typeof window.QuestionMemory.clear === 'function') {
        window.QuestionMemory.clear();
      }
      updateSeenCounterUI();
      notify('Seen question history cleared.');
    });
    drawer.querySelectorAll('[data-hcs-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        executeRemoteCommand(btn.getAttribute('data-hcs-cmd'), btn.getAttribute('data-hcs-val') || '');
      });
    });
    renderSoundboardButtons(document.getElementById('hcsSoundboardGrid'));
    return drawer;
  }

  function toggleCheatSheet(forceState) {
    var drawer = ensureHostCheatSheetDrawer();
    cheatDrawerOpen = (typeof forceState === 'boolean') ? forceState : !cheatDrawerOpen;
    drawer.classList.toggle('is-open', cheatDrawerOpen);
    document.documentElement.setAttribute('data-host-cheatsheet', cheatDrawerOpen ? 'open' : 'closed');
    if (cheatDrawerOpen) {
      broadcastSnapshot(true);
    }
  }

  function mountCompanionHostMonitorPage() {
    document.documentElement.setAttribute('data-view-mode', 'host-monitor');
    var savedCompact = safeGet('wwtbam_host_compact') === '1';
    var root = document.createElement('div');
    root.id = 'companionHostMonitor';
    root.setAttribute('data-chm-mode', 'lobby');
    root.setAttribute('data-chm-density', savedCompact ? 'compact' : 'standard');
    root.innerHTML =
      '<div class="chm-shell">' +
        '<header class="chm-head">' +
          '<div class="chm-head-left">' +
            '<div class="chm-head-title-row">' +
              '<h1>Host Console</h1>' +
              '<span id="chmModeBadge" class="chm-mode-badge">Waiting…</span>' +
              '<span id="chmPhasePill" class="chm-phase-pill">Main Screen</span>' +
            '</div>' +
            '<p class="chm-head-sub"><span id="chmMode">Waiting for player...</span> · <span id="chmLevel">—</span> · <span id="chmCat">—</span> · <span id="chmPlayerMeta">Contestant</span></p>' +
          '</div>' +
          '<div class="chm-head-right">' +
            '<span class="chm-live-dot" id="chmSyncStatus">Ready</span>' +
            '<button type="button" class="hcs-pill-btn" id="chmCompactBtn" title="Toggle compact minimized layout">' + (savedCompact ? 'Full' : 'Compact') + '</button>' +
            '<button type="button" class="hcs-pill-btn" id="chmHideAnsBtn">Hide Answer</button>' +
          '</div>' +
        '</header>' +
        '<div id="chmRoomBar" class="chm-room-bar">' +
          '<div id="chmRoomActiveWrap" class="chm-room-active" style="display:none;">' +
            '<span class="chm-room-code-badge">Room <strong id="chmRoomCode">—</strong></span>' +
            '<span id="chmRoomPresence" class="chm-room-presence">Waiting for Player…</span>' +
            '<button type="button" class="hcs-act-btn" id="chmCopyPlayerLinkBtn">Player Link</button>' +
            '<button type="button" class="hcs-act-btn" id="chmCopyHostLinkBtn">Host Link</button>' +
            '<button type="button" class="hcs-act-btn is-warn" id="chmTogglePlayerLockBtn">Host Controls: ON</button>' +
          '</div>' +
          '<button type="button" class="hcs-act-btn is-gold" id="chmCreateRoomBtn">Create 2-Player Room Link</button>' +
        '</div>' +
        '<main class="chm-grid">' +
          '<section class="chm-card chm-main">' +
            '<div class="hcs-pill-row chm-pill-row">' +
              '<span class="hcs-pill" id="chmLocked">Not locked yet</span>' +
              '<span class="hcs-pill is-buzz" id="chmPlayerBuzz" style="display:none;">Player Pick: —</span>' +
              '<span class="hcs-pill" id="chmTimer">⏱ —</span>' +
              '<span class="hcs-pill chm-hide-compact" id="chmMedia">Text Only</span>' +
              '<span class="hcs-pill chm-hide-compact">Seen: <strong id="chmSeenCount">0</strong></span>' +
              '<select id="chmPacingSelect" class="hcs-pace-select chm-hide-compact" aria-label="Show pacing">' +
                '<option value="slow">Authentic TV</option>' +
                '<option value="normal">Classic</option>' +
                '<option value="fast">Fast</option>' +
              '</select>' +
            '</div>' +
            '<div class="hcs-cue-card chm-cue-card">' +
              '<span class="hcs-sub chm-cue-k">CUE</span>' +
              '<span id="chmCue" class="hcs-cue-text">Open the Player Link in another tab or device to sync live.</span>' +
            '</div>' +
            '<div id="chmQuestion" class="chm-q-text">Waiting for the Player tab to join and start a game.</div>' +
            '<div id="chmOptions" class="hcs-opts chm-opts"></div>' +
            '<div id="chmSuperQCard" class="chm-sq-card" style="display:none;">' +
              '<div class="chm-sq-head">' +
                '<span class="hcs-sub">SUPER QUESTION — ANSWER KEY</span>' +
                '<span id="chmSqResult" class="chm-sq-state">LIVE</span>' +
              '</div>' +
              '<div class="chm-sq-grid">' +
                '<div class="chm-stat-tile is-sq-ans"><span class="chm-stat-k">Correct Answer</span><strong id="chmSqAnswer" class="chm-stat-v">—</strong></div>' +
                '<div class="chm-stat-tile"><span class="chm-stat-k">Player Input</span><strong id="chmSqTyped" class="chm-stat-v">Nothing typed yet</strong></div>' +
              '</div>' +
              '<div id="chmSqAliases" class="chm-sq-aliases">Accepted: —</div>' +
            '</div>' +
            '<div id="chmLockRow" class="hcs-lock-row" aria-label="Remote Lock Option">' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="A">Lock A</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="B">Lock B</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="C">Lock C</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="D">Lock D</button>' +
            '</div>' +
            '<div class="hcs-note-card" id="chmScoreboardWrap" style="display:none;">' +
              '<div class="hcs-sub">PARTY STANDINGS</div>' +
              '<div id="chmScoreboard" class="hcs-scoreboard"></div>' +
            '</div>' +
            '<div class="chm-actions">' +
              '<button type="button" class="hcs-act-btn is-gold" data-chm-cmd="next">Next →</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="timer">Timer ‖</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="tree">Tree</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="lightsDown">Lights ↓</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="winnings">Winnings</button>' +
              '<button type="button" class="hcs-act-btn chm-hide-compact" data-chm-cmd="playClue">Play Clue</button>' +
              '<button type="button" class="hcs-act-btn is-warn" data-chm-cmd="undoLock">Undo Lock</button>' +
              '<button type="button" class="hcs-act-btn is-warn" data-chm-cmd="undoLl">Undo LL</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="newGame">New Game</button>' +
            '</div>' +
            '<div id="chmLifelinesWrap" class="chm-lifelines-wrap">' +
              '<div class="hcs-sub">LIFELINES</div>' +
              '<div class="chm-ll-btn-row" aria-label="Remote Lifelines">' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="lifeline" data-chm-val="5050">50:50</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="lifeline" data-chm-val="paf">Phone</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="lifeline" data-chm-val="ata">Audience</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="lifeline" data-chm-val="stq">Switch</button>' +
                '<button type="button" class="hcs-act-btn chm-freeze-btn" id="chmFreezeBtn" data-chm-cmd="lifeline" data-chm-val="freeze">Freeze 10s</button>' +
                '<button type="button" class="hcs-act-btn chm-jump-btn" id="chmJumpBtn" data-chm-cmd="lifeline" data-chm-val="jump" style="display:none;">Jump (2 left)</button>' +
              '</div>' +
            '</div>' +
            '<div class="hcs-note-card chm-hide-compact" id="chmHostNoteCard">' +
              '<div class="hcs-sub">HOST NOTE</div>' +
              '<div id="chmExplanation" class="chm-note-text">—</div>' +
            '</div>' +
            '<div class="hcs-callout-row chm-hide-compact" id="chmCalloutRow">' +
              '<input type="text" id="chmCalloutInput" class="hcs-callout-input" maxlength="64" placeholder="Send stage banner to player screen..." />' +
              '<button type="button" class="hcs-act-btn is-gold" id="chmCalloutSendBtn">Flash</button>' +
            '</div>' +
          '</section>' +
          '<aside class="chm-card chm-side">' +
            '<div id="chmTimerCard" class="chm-timer-card is-untimed">' +
              '<div class="chm-timer-top">' +
                '<span id="chmTimerLabel" class="hcs-sub">WAITING TO START</span>' +
                '<span id="chmTimerState" class="chm-timer-state">LOBBY</span>' +
              '</div>' +
              '<div class="chm-timer-main-row">' +
                '<strong id="chmTimerBig" class="chm-timer-big">—</strong>' +
                '<button type="button" id="chmTimerToggleBtn" class="hcs-act-btn" data-chm-cmd="timer" disabled>Pause</button>' +
              '</div>' +
              '<div class="chm-timer-bar"><div id="chmTimerBarFill" class="chm-timer-bar-fill" style="width:0%;"></div></div>' +
            '</div>' +
            '<div class="chm-side-section">' +
              '<div class="chm-side-head">' +
                '<span class="hcs-sub">MODE &amp; PROGRESS</span>' +
                '<span id="chmModeProgressText" class="chm-progress-txt">0 / 15</span>' +
              '</div>' +
              '<div class="chm-mode-progress"><div id="chmModeProgressFill" class="chm-mode-progress-fill" style="width:0%;"></div></div>' +
              '<div id="chmModeStatsGrid" class="chm-stats-grid"></div>' +
              '<div id="chmModeStatusBadges" class="chm-ll-row"></div>' +
            '</div>' +
            '<div class="chm-side-section chm-hide-compact" id="chmReactionsSection">' +
              '<div class="hcs-sub">REACTIONS</div>' +
              '<div class="hcs-party-row">' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="applause">Applause</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="murmur">Tension</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="gasp">Gasp</button>' +
                '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="lightsDown">Lights ↓</button>' +
              '</div>' +
            '</div>' +
            '<div class="chm-side-section chm-feed-section chm-hide-compact" id="chmFeedSection">' +
              '<div class="chm-side-head">' +
                '<span class="hcs-sub">LIVE UPDATES</span>' +
                '<button type="button" class="hcs-link-btn" id="chmClearFeedBtn">Clear</button>' +
              '</div>' +
              '<div id="chmUpdatesList" class="chm-feed-list">' +
                '<div class="chm-feed-empty">Live updates will appear here as the player plays.</div>' +
              '</div>' +
            '</div>' +
          '</aside>' +
        '</main>' +
      '</div>';
    document.body.innerHTML = '';
    document.body.appendChild(root);

    document.getElementById('chmCompactBtn').addEventListener('click', function (e) {
      var isCompact = root.getAttribute('data-chm-density') === 'compact';
      var next = isCompact ? 'standard' : 'compact';
      root.setAttribute('data-chm-density', next);
      safeSet('wwtbam_host_compact', next === 'compact' ? '1' : '0');
      e.currentTarget.textContent = next === 'compact' ? 'Full' : 'Compact';
    });
    document.getElementById('chmHideAnsBtn').addEventListener('click', function (e) {
      cheatHideAnswer = !cheatHideAnswer;
      e.currentTarget.textContent = cheatHideAnswer ? 'Show Answer' : 'Hide Answer';
      if (lastHostSnap) renderHostCheatSheetInto('chm', lastHostSnap);
      else {
        var saved = safeJsonParse(safeGet(SYNC_STORAGE_KEY), null);
        if (saved) renderHostCheatSheetInto('chm', saved);
      }
    });
    document.getElementById('chmClearFeedBtn').addEventListener('click', function () {
      hostFeed.length = 0;
      renderHostFeedList();
    });
    document.getElementById('chmPacingSelect').addEventListener('change', function (e) {
      sendRemoteCommand('pacing', e.target.value);
      addHostFeedEvent('Pacing set to ' + e.target.options[e.target.selectedIndex].text, 'control');
    });
    document.getElementById('chmCreateRoomBtn').addEventListener('click', function () {
      createNewLiveRoom(function (err, newId, urls) {
        if (err || !newId) { notify('Could not create room.'); return; }
        roomState.roomId = newId;
        try { window.history.replaceState(null, '', urls.hostUrl); } catch (e) {}
        connectLiveRoomWs(newId);
        updateRoomPresenceUI();
        addHostFeedEvent('Created Live Room ' + newId, 'room');
      });
    });
    document.getElementById('chmCopyPlayerLinkBtn').addEventListener('click', function (e) {
      if (!roomState.roomId) return;
      copyTextWithFeedback(buildRoomUrls(roomState.roomId).playerUrl, e.currentTarget, 'Copy Player Link');
    });
    document.getElementById('chmCopyHostLinkBtn').addEventListener('click', function (e) {
      if (!roomState.roomId) return;
      copyTextWithFeedback(buildRoomUrls(roomState.roomId).hostUrl, e.currentTarget, 'Copy Host Link');
    });
    document.getElementById('chmTogglePlayerLockBtn').addEventListener('click', function () {
      var nextLocked = !roomState.playerLocked;
      roomState.playerLocked = nextLocked;
      sendWsJson({ type: 'control:lock', locked: nextLocked });
      updateRoomPresenceUI();
      addHostFeedEvent('Host Controls turned ' + (nextLocked ? 'ON' : 'OFF'), 'control');
    });
    var sendChmCallout = function () {
      var inp = document.getElementById('chmCalloutInput');
      if (!inp || !inp.value.trim()) return;
      var msg = inp.value.trim();
      sendRemoteCommand('callout', msg);
      addHostFeedEvent('Flashed banner: "' + msg + '"', 'control');
      inp.value = '';
    };
    document.getElementById('chmCalloutSendBtn').addEventListener('click', sendChmCallout);
    document.getElementById('chmCalloutInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendChmCallout(); }
    });
    root.querySelectorAll('[data-chm-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cmd = btn.getAttribute('data-chm-cmd');
        var val = btn.getAttribute('data-chm-val') || '';
        sendRemoteCommand(cmd, val);
        var label = (btn.textContent || cmd).trim();
        addHostFeedEvent('Host sent: ' + label, 'control');
      });
    });

    if (!roomState.roomId) {
      var savedSnap = safeJsonParse(safeGet(SYNC_STORAGE_KEY), null);
      if (savedSnap) applyHostMonitorSnapshot(savedSnap, 'Synced ' + new Date().toLocaleTimeString());
    } else {
      connectLiveRoomWs(roomState.roomId);
    }
    updateRoomPresenceUI();
    if (syncChannel) {
      syncChannel.addEventListener('message', function (ev) {
        if (!roomState.roomId && ev && ev.data && ev.data.type === 'snapshot') {
          applyHostMonitorSnapshot(ev.data.payload, 'Synced ' + new Date().toLocaleTimeString());
        }
      });
    }
    window.addEventListener('storage', function (ev) {
      if (!roomState.roomId && ev.key === SYNC_STORAGE_KEY && ev.newValue) {
        applyHostMonitorSnapshot(safeJsonParse(ev.newValue, null), 'Synced ' + new Date().toLocaleTimeString());
      }
    });
  }

  window.HostMonitor = {
    toggleCheatSheet: toggleCheatSheet,
    openCheatSheet: function () { toggleCheatSheet(true); },
    closeCheatSheet: function () { toggleCheatSheet(false); },
    openLiveRoom: openLiveRoomModal,
    closeLiveRoom: closeLiveRoomModal,
    broadcast: function () { broadcastSnapshot(true); },
    isHostMode: isHostMonitorMode
  };

  /* =========================================================================
   * 6. BOOTSTRAP & LIVE LISTENERS
   * ========================================================================= */
  function initStageSuite() {
    loadA11y();
    applyA11yToDOM();
    ensureAriaLiveRegion();

    if (isHostMonitorMode()) {
      mountCompanionHostMonitorPage();
      return;
    }

    ensureAudioClueFrame();
    var savedLadder = loadCustomLadder();
    if (savedLadder) {
      setTimeout(function () { applyCustomLadderToGame(savedLadder, true); }, 250);
    }

    // Wrap registerActiveQuestionText so every mode updates media clues, ARIA & Host Monitor automatically
    if (typeof window.registerActiveQuestionText === 'function' && !window._suiteWrappedRegisterQ) {
      window._suiteWrappedRegisterQ = true;
      var origRegister = window.registerActiveQuestionText;
      window.registerActiveQuestionText = function (payload) {
        var res = origRegister.apply(this, arguments);
        if (payload && payload.question) {
          announce('Question: ' + stripHtml(payload.question));
        }
        setTimeout(function () {
          broadcastSnapshot(true);
          updateSeenCounterUI();
        }, 80);
        return res;
      };
    }

    if (roomState.roomId) {
      connectLiveRoomWs(roomState.roomId);
      mountPlayerLiveRoomBar();
      installPlayerHostLockGuard();
    }

    if (syncChannel) {
      syncChannel.addEventListener('message', function (ev) {
        if (!roomState.roomId && ev && ev.data && ev.data.type === 'command') {
          executeRemoteCommand(ev.data.action, ev.data.value);
        }
      });
    }
    window.addEventListener('storage', function (ev) {
      if (!roomState.roomId && ev.key === CMD_STORAGE_KEY && ev.newValue) {
        var cmd = safeJsonParse(ev.newValue, null);
        if (cmd && cmd.action) executeRemoteCommand(cmd.action, cmd.value);
      }
    });

    // Keyboard Escape closes Cheat-Sheet / Soundboard / Ladder / Live Room modals
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeLadderModal();
        closeSoundboardModal();
        closeLiveRoomModal();
        if (cheatDrawerOpen) toggleCheatSheet(false);
      }
    });

    // Live snapshot heartbeat while Cheat-Sheet, Host Tab, or Live Room could be listening
    setInterval(function () {
      if (!document.hidden && (cheatDrawerOpen || syncChannel || roomState.connected)) {
        broadcastSnapshot(false);
      }
    }, 400);

    document.addEventListener('click', function () {
      setTimeout(function () { broadcastSnapshot(false); }, 90);
    }, { passive: true });
    document.addEventListener('keyup', function () {
      setTimeout(function () { broadcastSnapshot(false); }, 90);
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStageSuite);
  } else {
    initStageSuite();
  }
})(window, document);
