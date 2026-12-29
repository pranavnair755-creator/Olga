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
    { id: 'theme', label: 'Main Theme', file: 'main_theme.mp3', cat: 'show' },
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
  function isHostMonitorMode() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      return params.get('view') === 'host';
    } catch (e) {
      return /[?&]view=host(?:&|$)/.test(String(window.location.search || ''));
    }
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

  try {
    if (typeof window.BroadcastChannel === 'function') {
      syncChannel = new window.BroadcastChannel(SYNC_CHANNEL_NAME);
    }
  } catch (e) {}

  function readLiveGameSnapshot() {
    var gv = window.GameVariables || {};
    var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
    var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
    var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
    var isFFF = !!gv.IsPlayingFasestFinger;
    var isSQ = !!gv.IsSuperQuestionOpen;
    var mode = isShuffle ? 'Shuffle Format' : (isTourney ? 'Tournament' : (isRF ? 'Rapid Fire' : (isFFF ? 'Fastest Finger' : (isSQ ? 'Super Question' : (gv.IsNoTimerMode ? 'No-Timer Solo' : 'Classic Solo')))));

    var levelLabel = '';
    var qObj = null;
    var hostCue = 'Read the question aloud, pause, then reveal options.';
    var scoreboard = [];
    var locked = String(gv.CurrentTargetAnswer || '').toUpperCase();
    var timerText = '';

    if (isShuffle && window.ShuffleEngine) {
      var si = Number(window.ShuffleEngine.qIndex) || 0;
      levelLabel = 'Round ' + (Number(window.ShuffleEngine.round) || 1) + ' · Q' + (si + 1);
      var sList = window.ShuffleEngine.questions || [];
      if (sList[si]) qObj = sList[si];
      if (window.ShuffleEngine.lockedOption) locked = String(window.ShuffleEngine.lockedOption).toUpperCase();
      hostCue = locked ? 'Ask: "Final answer?" Hold the beat, then reveal!' : 'Keep energy high — invite the room before locking in.';
    } else if (isTourney && window.TournamentEngine) {
      var ti = Number(window.TournamentEngine.currentQuestionIndex != null ? window.TournamentEngine.currentQuestionIndex : (window.TournamentEngine.questionIndex || window.TournamentEngine.qIndex)) || 0;
      var tList = (window.TournamentEngine.activeQuestions && window.TournamentEngine.activeQuestions.length)
        ? window.TournamentEngine.activeQuestions
        : (window.TournamentEngine.questions || []);
      levelLabel = 'Q' + (ti + 1) + (tList.length ? ' / ' + tList.length : '');
      if (tList[ti]) qObj = tList[ti];
      if (window.TournamentEngine.pendingReveal && window.TournamentEngine.pendingReveal.optUpper) {
        locked = String(window.TournamentEngine.pendingReveal.optUpper).toUpperCase();
      }
      var tTimerEl = document.getElementById('tourneyStageTimerDisplay');
      if (tTimerEl && tTimerEl.textContent) timerText = tTimerEl.textContent.trim();
      var tPlayers = Array.isArray(window.TournamentEngine.players) ? window.TournamentEngine.players : [];
      scoreboard = tPlayers.slice().sort(function (a, b) {
        return (Number(b.score) || 0) - (Number(a.score) || 0);
      }).slice(0, 5).map(function (p) {
        return {
          name: p.name || (p.isUser ? 'Player' : 'CPU'),
          score: Number(p.score) || 0,
          isUser: !!p.isUser,
          eliminated: !!p.isEliminated
        };
      });
      hostCue = locked ? 'Pause for dramatic effect, then reveal everyone\'s fate!' : 'Call out the standings before unlocking options.';
    } else if (isRF && window.RapidFireEngine) {
      var ri = Number(window.RapidFireEngine.currentIndex != null ? window.RapidFireEngine.currentIndex : window.RapidFireEngine.qIndex) || 0;
      var rStreak = Number(window.RapidFireEngine.streak) || 0;
      levelLabel = 'Streak ' + rStreak + ' · Q' + (ri + 1);
      var rList = window.RapidFireEngine.questions || [];
      if (rList[ri]) qObj = rList[ri];
      hostCue = 'Fast blitz! Keep reading rapidly to keep the streak alive.';
    } else {
      var lvl = Number(gv.QuestionLevel) || 1;
      var maxLvl = (Array.isArray(gv.PrizeAmounts) && gv.PrizeAmounts.length) ? gv.PrizeAmounts.length : 15;
      levelLabel = 'Q' + lvl + ' / ' + maxLvl;
      if (Array.isArray(gv.QuestionsAndAnswers) && gv.QuestionsAndAnswers[lvl - 1]) {
        qObj = gv.QuestionsAndAnswers[lvl - 1];
      }
      if (locked) {
        hostCue = lvl >= 10
          ? 'Big money! Hold silence after "Final answer?" before revealing.'
          : 'Confirm with the player: "Locking ' + locked + ' — let\'s see if you\'re right!"';
      } else if (lvl >= 11) {
        hostCue = 'High-stakes zone. Let the tension breathe before offering a lifeline.';
      } else if (lvl === 5 || lvl === 10) {
        hostCue = 'Milestone question! Remind the room of the guaranteed safety net.';
      }
    }

    var prompt = stripHtml((qObj && (qObj.Question || qObj.q || qObj.question)) || document.querySelector('.questionTd')?.textContent || '');
    var optA = stripHtml((qObj && (qObj.AnswerA || qObj.a || (qObj.options && qObj.options.A))) || document.querySelector('#answerA .answerP')?.textContent || '');
    var optB = stripHtml((qObj && (qObj.AnswerB || qObj.b || (qObj.options && qObj.options.B))) || document.querySelector('#answerB .answerP')?.textContent || '');
    var optC = stripHtml((qObj && (qObj.AnswerC || qObj.c || (qObj.options && qObj.options.C))) || document.querySelector('#answerC .answerP')?.textContent || '');
    var optD = stripHtml((qObj && (qObj.AnswerD || qObj.d || (qObj.options && qObj.options.D))) || document.querySelector('#answerD .answerP')?.textContent || '');
    var correct = String((qObj && (qObj.CorrectAnswer || qObj.correct)) || gv.CurrentCorrectAnswer || '').replace(/[^a-dA-D]/g, '').toUpperCase().slice(0, 1);
    var category = stripHtml((qObj && (qObj.Category || qObj.category)) || gv.CurrentQuestionCategory || 'General Knowledge');
    var explanation = stripHtml((qObj && (qObj.Explanation || qObj.explanation || qObj.note || qObj.fact)) || '');
    var hasImage = !!((qObj && (qObj.ImageUrl || qObj.imageUrl)) || (document.getElementById('questionImageFrame')?.style.display === 'block'));
    var hasAudio = !!((qObj && (qObj.AudioUrl || qObj.audioUrl)) || !!clueAudioUrl);

    var seenCount = (window.QuestionMemory && typeof window.QuestionMemory.count === 'function') ? window.QuestionMemory.count() : 0;
    if (!timerText) {
      var tDigits = document.getElementById('timerSecondsText') || document.querySelector('.timerSecondsDiv > span') || document.querySelector('.timerSecondsP');
      if (tDigits && tDigits.textContent) timerText = tDigits.textContent.trim();
    }
    var pacing = (typeof window.getPacingMode === 'function') ? window.getPacingMode() : 'slow';

    return {
      ts: Date.now(),
      mode: mode,
      levelLabel: levelLabel,
      category: category,
      prompt: prompt,
      options: { A: optA, B: optB, C: optC, D: optD },
      correct: correct,
      locked: locked,
      explanation: explanation,
      hostCue: hostCue,
      scoreboard: scoreboard,
      pacing: pacing,
      hasImage: hasImage,
      hasAudio: hasAudio,
      timerPaused: !!gv.TimerPaused,
      timerText: timerText,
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
    if (qEl) qEl.textContent = snap.prompt || 'Waiting for active question...';
    if (seenEl) seenEl.textContent = String(snap.seenCount || 0);
    if (paceSel && snap.pacing && paceSel.value !== snap.pacing) paceSel.value = snap.pacing;
    if (timerEl) {
      timerEl.textContent = snap.timerText ? ('⏱ ' + snap.timerText + (snap.timerPaused ? ' (Paused)' : '')) : '⏱ —';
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
      var letters = ['A', 'B', 'C', 'D'];
      optsEl.innerHTML = letters.map(function (ltr) {
        var isCorrect = !cheatHideAnswer && snap.correct === ltr;
        var isLocked = snap.locked === ltr;
        return '<div class="hcs-opt' + (isCorrect ? ' is-correct' : '') + (isLocked ? ' is-locked' : '') + '">' +
          '<span class="hcs-opt-ltr">' + ltr + '</span>' +
          '<span class="hcs-opt-txt">' + escHtml((snap.options && snap.options[ltr]) || '—') + '</span>' +
          (isCorrect ? '<span class="hcs-opt-badge">✓ ANSWER</span>' : (isLocked ? '<span class="hcs-opt-badge lock">LOCKED</span>' : '')) +
        '</div>';
      }).join('');
    }
    if (expEl) {
      expEl.textContent = snap.explanation || 'No extra host note for this question.';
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
    safeSet(SYNC_STORAGE_KEY, JSON.stringify(snap));
  }

  function sendRemoteCommand(action, value) {
    var msg = { type: 'command', action: action, value: value || '', ts: Date.now() };
    try {
      if (syncChannel) syncChannel.postMessage(msg);
    } catch (e) {}
    safeSet(CMD_STORAGE_KEY, JSON.stringify(msg));
  }

  function executeRemoteCommand(action, value) {
    if (isHostMonitorMode()) return;
    if (action === 'next') {
      var nextBtn = document.getElementById('tabNextBtn');
      if (nextBtn) nextBtn.click();
      else if (typeof window.pressKey === 'function') window.pressKey(39);
    } else if (action === 'timer') {
      if (typeof window.pressKey === 'function') window.pressKey(48);
    } else if (action === 'tree') {
      if (typeof window.toggleMoneyTreeDisplay === 'function') window.toggleMoneyTreeDisplay();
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
    var root = document.createElement('div');
    root.id = 'companionHostMonitor';
    root.innerHTML =
      '<div class="chm-shell">' +
        '<header class="chm-head">' +
          '<div>' +
            '<h1>Companion Host Monitor</h1>' +
            '<p><span id="chmMode">Waiting for stage tab...</span> · <span id="chmLevel">—</span> · <span id="chmCat">—</span></p>' +
          '</div>' +
          '<div class="chm-head-right">' +
            '<span class="chm-live-dot" id="chmSyncStatus">Offline Sync Ready</span>' +
            '<button type="button" class="hcs-pill-btn" id="chmHideAnsBtn">Hide Answer</button>' +
          '</div>' +
        '</header>' +
        '<main class="chm-grid">' +
          '<section class="chm-card chm-main">' +
            '<div class="hcs-pill-row">' +
              '<span class="hcs-pill" id="chmLocked">Not locked yet</span>' +
              '<span class="hcs-pill" id="chmTimer">⏱ —</span>' +
              '<span class="hcs-pill" id="chmMedia">Text Only</span>' +
              '<span class="hcs-pill">Seen: <strong id="chmSeenCount">0</strong></span>' +
              '<select id="chmPacingSelect" class="hcs-pace-select" aria-label="Show pacing">' +
                '<option value="slow">Authentic TV</option>' +
                '<option value="normal">Classic</option>' +
                '<option value="fast">Fast</option>' +
              '</select>' +
            '</div>' +
            '<div class="hcs-cue-card" style="margin-top:10px;">' +
              '<div class="hcs-sub">LIVE HOST CUE</div>' +
              '<div id="chmCue" class="hcs-cue-text">Open the Stage window in another tab to sync live.</div>' +
            '</div>' +
            '<div id="chmQuestion" class="chm-q-text">Open the Stage window in another tab to begin live offline syncing.</div>' +
            '<div id="chmOptions" class="hcs-opts chm-opts"></div>' +
            '<div class="hcs-lock-row" style="margin-top:10px;" aria-label="Remote Lock Option">' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="A">Lock A</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="B">Lock B</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="C">Lock C</button>' +
              '<button type="button" class="hcs-lock-btn" data-chm-cmd="lock" data-chm-val="D">Lock D</button>' +
            '</div>' +
            '<div class="hcs-note-card" id="chmScoreboardWrap" style="display:none;margin-top:12px;">' +
              '<div class="hcs-sub">PARTY STANDINGS</div>' +
              '<div id="chmScoreboard" class="hcs-scoreboard"></div>' +
            '</div>' +
            '<div class="hcs-note-card" style="margin-top:12px;">' +
              '<div class="hcs-sub">HOST NOTE / FUN FACT</div>' +
              '<div id="chmExplanation" class="chm-note-text">—</div>' +
            '</div>' +
            '<div class="chm-actions">' +
              '<button type="button" class="hcs-act-btn is-gold" data-chm-cmd="next">Next / Reveal →</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="timer">Timer ‖</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="tree">Tree</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="playClue">♪ Play Clue</button>' +
              '<button type="button" class="hcs-act-btn is-warn" data-chm-cmd="undoLock">Undo Lock</button>' +
              '<button type="button" class="hcs-act-btn is-warn" data-chm-cmd="undoLl">Undo LL</button>' +
            '</div>' +
            '<div class="hcs-callout-row" style="margin-top:12px;">' +
              '<input type="text" id="chmCalloutInput" class="hcs-callout-input" maxlength="64" placeholder="Send stage banner to audience screen (e.g. Drumroll please!)" />' +
              '<button type="button" class="hcs-act-btn is-gold" id="chmCalloutSendBtn">Flash Stage</button>' +
            '</div>' +
          '</section>' +
          '<aside class="chm-card chm-side">' +
            '<div class="hcs-sub" style="margin-bottom:8px;">PARTY REACTIONS</div>' +
            '<div class="hcs-party-row" style="margin-bottom:14px;">' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="applause">Applause</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="murmur">Tension</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="gasp">Gasp</button>' +
              '<button type="button" class="hcs-act-btn" data-chm-cmd="audience" data-chm-val="lightsDown">Lights ↓</button>' +
            '</div>' +
            '<div class="hcs-sub" style="margin-bottom:8px;">REMOTE SOUNDBOARD</div>' +
            '<div class="sb-grid" id="chmSoundboardGrid"></div>' +
          '</aside>' +
        '</main>' +
      '</div>';
    document.body.innerHTML = '';
    document.body.appendChild(root);

    renderSoundboardButtons(document.getElementById('chmSoundboardGrid'));
    document.getElementById('chmHideAnsBtn').addEventListener('click', function (e) {
      cheatHideAnswer = !cheatHideAnswer;
      e.currentTarget.textContent = cheatHideAnswer ? 'Show Answer' : 'Hide Answer';
      var saved = safeJsonParse(safeGet(SYNC_STORAGE_KEY), null);
      if (saved) renderHostCheatSheetInto('chm', saved);
    });
    document.getElementById('chmPacingSelect').addEventListener('change', function (e) {
      sendRemoteCommand('pacing', e.target.value);
    });
    var sendChmCallout = function () {
      var inp = document.getElementById('chmCalloutInput');
      if (!inp || !inp.value.trim()) return;
      sendRemoteCommand('callout', inp.value.trim());
      inp.value = '';
    };
    document.getElementById('chmCalloutSendBtn').addEventListener('click', sendChmCallout);
    document.getElementById('chmCalloutInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendChmCallout(); }
    });
    root.querySelectorAll('[data-chm-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sendRemoteCommand(btn.getAttribute('data-chm-cmd'), btn.getAttribute('data-chm-val') || '');
      });
    });

    var applySnap = function (snap) {
      if (!snap) return;
      renderHostCheatSheetInto('chm', snap);
      var st = document.getElementById('chmSyncStatus');
      if (st) st.textContent = 'Synced ' + new Date().toLocaleTimeString();
    };
    var savedSnap = safeJsonParse(safeGet(SYNC_STORAGE_KEY), null);
    if (savedSnap) applySnap(savedSnap);
    if (syncChannel) {
      syncChannel.addEventListener('message', function (ev) {
        if (ev && ev.data && ev.data.type === 'snapshot') applySnap(ev.data.payload);
      });
    }
    window.addEventListener('storage', function (ev) {
      if (ev.key === SYNC_STORAGE_KEY && ev.newValue) {
        applySnap(safeJsonParse(ev.newValue, null));
      }
    });
  }

  window.HostMonitor = {
    toggleCheatSheet: toggleCheatSheet,
    openCheatSheet: function () { toggleCheatSheet(true); },
    closeCheatSheet: function () { toggleCheatSheet(false); },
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

    if (syncChannel) {
      syncChannel.addEventListener('message', function (ev) {
        if (ev && ev.data && ev.data.type === 'command') {
          executeRemoteCommand(ev.data.action, ev.data.value);
        }
      });
    }
    window.addEventListener('storage', function (ev) {
      if (ev.key === CMD_STORAGE_KEY && ev.newValue) {
        var cmd = safeJsonParse(ev.newValue, null);
        if (cmd && cmd.action) executeRemoteCommand(cmd.action, cmd.value);
      }
    });

    // Keyboard Escape closes Cheat-Sheet / Soundboard / Ladder modals
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeLadderModal();
        closeSoundboardModal();
        if (cheatDrawerOpen) toggleCheatSheet(false);
      }
    });

    // Lightweight snapshot heartbeat while Cheat-Sheet or Host Tab could be listening
    setInterval(function () {
      if (!document.hidden && (cheatDrawerOpen || syncChannel)) {
        broadcastSnapshot(false);
      }
    }, 1000);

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
