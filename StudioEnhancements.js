(function(window, $) {
  'use strict';

  /* =========================================================================
   * 1. WEB AUDIO STUDIO SFX ENGINE (Zero external files, obeys mute & volume)
   * ========================================================================= */
  function getSfxGainValue(multiplier) {
    if (window.isGameMuted) return 0;
    var master = (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
      ? Math.max(0, Math.min(1, window.MillionaireFeatures.masterVolume))
      : 0.85;
    return master * (multiplier || 0.12);
  }

  function ensureAudioCtx() {
    if (window.isGameMuted) return null;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!window._globalAudioCtx) {
        window._globalAudioCtx = new Ctx();
      }
      if (window._globalAudioCtx.state === 'suspended') {
        window._globalAudioCtx.resume().catch(function() {});
      }
      return window._globalAudioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTone(freq, durationSec, type, gainVal, delaySec, endFreq) {
    var ctx = ensureAudioCtx();
    var vol = getSfxGainValue(gainVal);
    if (!ctx || vol <= 0.001) return;
    try {
      var now = ctx.currentTime + (delaySec || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch (e) {}
  }

  function getNoiseBuffer(ctx) {
    if (!ctx) return null;
    if (ctx._studioSfxNoiseBuf) return ctx._studioSfxNoiseBuf;
    try {
      var len = Math.floor(ctx.sampleRate * 0.45);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      ctx._studioSfxNoiseBuf = buf;
      return buf;
    } catch (e) {
      return null;
    }
  }

  function playNoiseBurst(filterType, startFreq, endFreq, qVal, durationSec, gainVal, delaySec) {
    var ctx = ensureAudioCtx();
    var vol = getSfxGainValue(gainVal);
    var buf = getNoiseBuffer(ctx);
    if (!ctx || !buf || vol <= 0.001) return;
    try {
      var now = ctx.currentTime + (delaySec || 0);
      var src = ctx.createBufferSource();
      src.buffer = buf;

      var filter = ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.setValueAtTime(startFreq, now);
      if (endFreq && endFreq !== startFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + durationSec);
      }
      filter.Q.setValueAtTime(qVal || 1.8, now);

      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.014, durationSec * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + durationSec + 0.03);
    } catch (e) {}
  }

  window.StudioSFX = {
    uiTick: function() {
      playTone(620, 0.055, 'triangle', 0.07, 0, 740);
    },
    lifeline: function() {
      playTone(523.25, 0.18, 'sine', 0.11, 0);
      playTone(659.25, 0.20, 'sine', 0.11, 0.07);
      playTone(1046.5, 0.28, 'triangle', 0.09, 0.14);
    },
    timerWarningTick: function(secLeft) {
      var s = (typeof secLeft === 'number') ? secLeft : 8;
      var boost = Math.max(0, Math.min(1, (10 - s) / 5));
      var baseFreq = 490 + boost * 130;
      playTone(baseFreq, 0.055, 'triangle', 0.048 + boost * 0.02, 0, baseFreq * 0.88);
    },
    timerCriticalTick: function(secLeft) {
      var s = (typeof secLeft === 'number') ? Math.max(1, Math.min(5, secLeft)) : 3;
      var urgency = (6 - s) / 5; // 0.2 at 5s -> 1.0 at 1s
      var freq = 760 + urgency * 320;
      playTone(freq, 0.075, 'triangle', 0.065 + urgency * 0.035, 0, freq * 0.82);
      playTone(freq * 1.5, 0.045, 'sine', 0.035 + urgency * 0.02, 0.01);
      if (s <= 2) {
        playTone(110, 0.18, 'sine', 0.09, 0, 68);
      }
    },
    jumpActivate: function() {
      playTone(135, 0.72, 'sine', 0.16, 0, 42);
      playTone(270, 0.45, 'triangle', 0.07, 0.04, 110);
      playNoiseBurst('bandpass', 2200, 420, 2.2, 0.42, 0.045, 0);
      playTone(880, 0.24, 'sine', 0.055, 0.12, 1320);
    },
    jumpMoneyOut: function() {
      playTone(392.00, 0.26, 'triangle', 0.10, 0, 349.23);
      playTone(261.63, 0.52, 'sine', 0.13, 0.14, 196.00);
      playTone(130.81, 0.60, 'sine', 0.10, 0.16, 98.00);
    },
    moneySpinTick: function(progress) {
      var p = Math.max(0, Math.min(1, Number(progress) || 0));
      var freq = 420 + p * 540;
      playTone(freq, 0.038, 'triangle', 0.036 + p * 0.022, 0, freq * 1.06);
    },
    moneyRevealStinger: function(value) {
      var v = Number(value) || 0;
      if (v >= 250000) {
        playTone(523.25, 0.34, 'triangle', 0.13, 0);
        playTone(659.25, 0.36, 'triangle', 0.12, 0.07);
        playTone(783.99, 0.42, 'triangle', 0.12, 0.14);
        playTone(1046.5, 0.72, 'sine', 0.15, 0.22);
        playTone(1318.5, 0.65, 'sine', 0.09, 0.28);
        playNoiseBurst('highpass', 2400, 4200, 1.4, 0.36, 0.04, 0.12);
      } else if (v >= 25000) {
        playTone(440.00, 0.26, 'triangle', 0.11, 0);
        playTone(554.37, 0.28, 'triangle', 0.10, 0.08);
        playTone(659.25, 0.40, 'sine', 0.12, 0.16);
        playTone(880.00, 0.48, 'sine', 0.09, 0.22);
      } else if (v >= 1000) {
        playTone(392.00, 0.22, 'sine', 0.10, 0);
        playTone(493.88, 0.32, 'triangle', 0.09, 0.10);
      } else {
        playTone(220.00, 0.28, 'triangle', 0.10, 0, 146.83);
        playTone(146.83, 0.42, 'sine', 0.11, 0.12, 110.00);
      }
    },
    walkAway: function() {
      playTone(587.33, 0.24, 'triangle', 0.10, 0);
      playTone(493.88, 0.26, 'triangle', 0.10, 0.11);
      playTone(392.00, 0.42, 'sine', 0.12, 0.22);
    },
    summaryStinger: function(isVictory) {
      if (isVictory) {
        playTone(523.25, 0.20, 'triangle', 0.11, 0);
        playTone(659.25, 0.20, 'triangle', 0.11, 0.10);
        playTone(783.99, 0.24, 'triangle', 0.11, 0.20);
        playTone(1046.5, 0.48, 'sine', 0.12, 0.30);
      } else {
        playTone(392.00, 0.24, 'sine', 0.09, 0);
        playTone(349.23, 0.36, 'sine', 0.09, 0.14);
      }
    }
  };

  /* =========================================================================
   * 2. LOCAL CAREER LEDGER & SOLO RUN ANALYTICS
   * ========================================================================= */
  var LOCAL_HISTORY_KEY = 'wwtbam_local_history_v1';

  function readLocalHistory() {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(LOCAL_HISTORY_KEY) : null;
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeLocalHistory(list) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify((list || []).slice(0, 50)));
      }
    } catch (e) {}
  }

  window.getLocalGameplayHistory = function() {
    return readLocalHistory();
  };

  window.computeCareerStats = function(records) {
    var list = Array.isArray(records) && records.length ? records : readLocalHistory();
    var finished = list.filter(function(r) { return r && (r.isGameOver || r.isWalkAway || Number(r.currentPrize) >= 1000000); });
    var bestPrize = 0;
    var millionaires = 0;
    var bestLevel = 0;
    var sumTime = 0;
    var countTime = 0;

    for (var i = 0; i < finished.length; i++) {
      var g = finished[i];
      var p = Number(g.currentPrize) || 0;
      var q = Number(g.currentQuestionIndex) || 1;
      if (p > bestPrize) bestPrize = p;
      if (p >= 1000000) millionaires++;
      if (q > bestLevel) bestLevel = q;
      if (typeof g.avgAnswerSec === 'number' && g.avgAnswerSec > 0) {
        sumTime += g.avgAnswerSec;
        countTime++;
      }
    }
    return {
      gamesPlayed: finished.length,
      bestPrize: bestPrize,
      millionaires: millionaires,
      bestLevel: bestLevel,
      avgTimeSec: countTime > 0 ? Math.round((sumTime / countTime) * 10) / 10 : 0
    };
  };

  var _state = {
    runId: -1,
    questionStartMs: 0,
    runStartMs: 0,
    questionTimesSec: [],
    lifelinesUsed: [],
    finalSummaryShownForRunId: -1,
    summaryTimeout: null,
    walkAwayConfirmArmed: false,
    walkAwayConfirmTimer: null,
    lastHudKey: ''
  };

  var _seUsFormatter = new Intl.NumberFormat('en-US');
  function formatMoneyShort(num) {
    var n = Number(num) || 0;
    if (n >= 1000000) return '$1,000,000';
    return '$' + _seUsFormatter.format(n);
  }

  window.StudioAnalytics = {
    resetRun: function() {
      clearTimeout(_state.summaryTimeout);
      clearTimeout(_state.walkAwayConfirmTimer);
      _state.runId = (window.GameVariables && window.GameVariables.SoloRunId) || 0;
      _state.questionStartMs = 0;
      _state.runStartMs = Date.now();
      _state.questionTimesSec = [];
      _state.lifelinesUsed = [];
      _state.finalSummaryShownForRunId = -1;
      _state.walkAwayConfirmArmed = false;
      $('#soloEndSummaryModal').hide();
      window.pafCallerClose(true);
      window.updateSoloHotSeatHud();
    },
    markQuestionStart: function() {
      var gv = window.GameVariables || {};
      if (_state.runId !== gv.SoloRunId) {
        _state.runId = gv.SoloRunId || 0;
        _state.runStartMs = Date.now();
        _state.questionTimesSec = [];
        _state.lifelinesUsed = [];
        _state.finalSummaryShownForRunId = -1;
      }
      _state.questionStartMs = Date.now();
      _state.walkAwayConfirmArmed = false;
      window.updateSoloHotSeatHud();
    },
    markQuestionAnswered: function() {
      if (_state.questionStartMs > 0) {
        var elapsedSec = Math.max(0.4, Math.min(300, (Date.now() - _state.questionStartMs) / 1000));
        _state.questionTimesSec.push(Math.round(elapsedSec * 10) / 10);
        _state.questionStartMs = 0;
      }
    },
    recordLifeline: function(name) {
      if (!name) return;
      if (_state.lifelinesUsed.indexOf(name) === -1) {
        _state.lifelinesUsed.push(name);
      }
    },
    finishSoloRun: function(outcome, prizeText, delayMs) {
      var gv = window.GameVariables || {};
      var currentRunId = gv.SoloRunId || 0;
      if (_state.finalSummaryShownForRunId === currentRunId) return;
      _state.finalSummaryShownForRunId = currentRunId;

      if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
          (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
          (window.GauntletEngine && window.GauntletEngine.isActive) ||
          (window.ShuffleEngine && window.ShuffleEngine.isActive)) {
        return;
      }

      var level = Number(gv.QuestionLevel) || 1;
      var amounts = Array.isArray(gv.PrizeAmounts) ? gv.PrizeAmounts : [500,1000,1500,2000,2500,5000,10000,20000,30000,50000,75000,125000,250000,500000,1000000];
      var maxQ = gv.TopPrizeQuestionNumber || amounts.length || 15;
      var earnedBonus = (!gv.IsTenQuestionFormat && gv.SuperpowerEarnedBonus) ? gv.SuperpowerEarnedBonus : 0;

      var numericPrize = 0;
      var clearedCount = 0;
      if (outcome === 'millionaire') {
        numericPrize = (amounts[maxQ - 1] || 1000000) + earnedBonus;
        clearedCount = maxQ;
      } else if (outcome === 'walked') {
        numericPrize = level > 1 ? ((amounts[level - 2] || 0) + earnedBonus) : 0;
        clearedCount = Math.max(0, level - 1);
      } else {
        var q5Safe = amounts[4] || 2500;
        var q10Safe = amounts[9] || 50000;
        if (outcome === 'timeup' && !gv.ReduceAmountAfterTimeUp) {
          numericPrize = level > 1 ? ((amounts[level - 2] || 0) + earnedBonus) : 0;
        } else {
          numericPrize = level <= 5 ? 0 : (level <= 10 ? q5Safe : q10Safe);
        }
        clearedCount = Math.max(0, level - 1);
      }

      if (prizeText && typeof prizeText === 'string') {
        var parsedDigits = parseInt(prizeText.replace(/[^0-9]/g, ''), 10);
        if (/million/i.test(prizeText)) parsedDigits = 1000000;
        if (!isNaN(parsedDigits) && outcome !== 'millionaire') {
          numericPrize = parsedDigits;
        }
      }

      var qObj = (Array.isArray(gv.QuestionsAndAnswers) && gv.QuestionsAndAnswers[level - 1]) ? gv.QuestionsAndAnswers[level - 1] : null;
      var correctKey = (gv.CurrentCorrectAnswer || (qObj && qObj.CorrectAnswer) || '').toLowerCase();
      var correctAnswerText = '';
      if (qObj && correctKey) {
        correctAnswerText = qObj['Answer' + correctKey.toUpperCase()] || '';
      }

      var times = _state.questionTimesSec.slice();
      var avgSec = times.length ? Math.round((times.reduce(function(a, b) { return a + b; }, 0) / times.length) * 10) / 10 : 0;
      var fastestSec = times.length ? Math.min.apply(null, times) : 0;

      var prevStats = window.computeCareerStats();
      var isPersonalBest = numericPrize > 0 && numericPrize > prevStats.bestPrize;

      // Save to local career ledger
      var record = {
        id: 'local_' + Date.now(),
        userName: ((gv.ContestantFirstName || 'Contestant') + ' ' + (gv.ContestantLastName || '')).trim(),
        currentQuestionIndex: level,
        clearedCount: clearedCount,
        currentPrize: numericPrize,
        isGameOver: true,
        isWalkAway: outcome === 'walked',
        outcome: outcome,
        avgAnswerSec: avgSec,
        fastestAnswerSec: fastestSec,
        lifelinesUsed: _state.lifelinesUsed.slice(),
        topic: gv.QuestionTopicFilter || 'all',
        difficulty: gv.QuestionDifficultyFilter || 'progressive',
        updatedAt: new Date().toISOString()
      };
      var existing = readLocalHistory();
      existing.unshift(record);
      writeLocalHistory(existing);

      if (typeof window.refreshLocalCareerDisplay === 'function') {
        window.refreshLocalCareerDisplay();
      }

      var summaryData = {
        outcome: outcome,
        numericPrize: numericPrize,
        prizeFormatted: numericPrize >= 1000000 ? '$1,000,000' : formatMoneyShort(numericPrize),
        clearedCount: clearedCount,
        maxQ: maxQ,
        levelReached: level,
        avgSec: avgSec,
        fastestSec: fastestSec,
        superpowerBonus: earnedBonus,
        lifelinesUsed: _state.lifelinesUsed.slice(),
        isPersonalBest: isPersonalBest,
        questionText: qObj ? String(qObj.Question || '').replace(/<br\s*\/?>/gi, ' ') : '',
        correctOptionLetter: correctKey ? correctKey.toUpperCase() : '',
        correctOptionText: correctAnswerText,
        topic: gv.QuestionTopicFilter || 'all',
        difficulty: gv.QuestionDifficultyFilter || 'progressive'
      };

      clearTimeout(_state.summaryTimeout);
      _state.summaryTimeout = setTimeout(function() {
        if (!window.GameVariables || window.GameVariables.SoloRunId !== currentRunId) return;
        if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
            (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
            (window.GauntletEngine && window.GauntletEngine.isActive) ||
            (window.ShuffleEngine && window.ShuffleEngine.isActive)) return;
        window.showSoloEndSummaryModal(summaryData);
      }, typeof delayMs === 'number' ? delayMs : 2200);
    }
  };

  /* =========================================================================
   * 3. HOT-SEAT LIVE BROADCAST HUD & SAFE WALK-AWAY BUTTON
   * ========================================================================= */
  var _hudCache = null;
  function getHudNodes() {
    if (_hudCache && _hudCache.hud && document.body && document.body.contains(_hudCache.hud)) {
      return _hudCache;
    }
    _hudCache = {
      hud: document.getElementById('soloHotSeatHud'),
      level: document.getElementById('hudSoloLevel'),
      playingFor: document.getElementById('hudSoloPlayingFor'),
      safetyNet: document.getElementById('hudSoloSafetyNet'),
      topic: document.getElementById('hudSoloTopic'),
      streak: document.getElementById('hudSoloStreak'),
      progressFill: document.getElementById('hudSoloProgressFill'),
      walkBtn: document.getElementById('btnHudWalkAway'),
      welcome: document.getElementById('stageWelcomeOverlay')
    };
    return _hudCache;
  }

  window.updateSoloHotSeatHud = function() {
    if (document.hidden) return;
    var nodes = getHudNodes();
    var hud = nodes.hud;
    if (!hud) return;

    var gv = window.GameVariables || {};
    var isSpecialMode = !!(
      (window.TournamentEngine && window.TournamentEngine.isActive) ||
      (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
      (window.GauntletEngine && window.GauntletEngine.isActive) ||
      (window.ShuffleEngine && window.ShuffleEngine.isActive) ||
      gv.IsPlayingFasestFinger ||
      gv.IsSuperQuestionOpen
    );
    var welcomeVisible = !!(nodes.welcome && nodes.welcome.style.display !== 'none');
    var shouldShow = !isSpecialMode && !welcomeVisible && !gv.IsInCommercial && gv.QuestionSequenceCounter !== 99;

    if (!shouldShow) {
      if (_state.lastHudKey !== 'hidden') {
        _state.lastHudKey = 'hidden';
        hud.style.display = 'none';
      }
      return;
    }

    var level = Math.max(1, Number(gv.QuestionLevel) || 1);
    var amounts = Array.isArray(gv.PrizeAmounts) && gv.PrizeAmounts.length ? gv.PrizeAmounts : [500,1000,1500,2000,2500,5000,10000,20000,30000,50000,75000,125000,250000,500000,1000000];
    var totalQ = amounts.length;
    var playingFor = amounts[Math.min(level - 1, totalQ - 1)] || 500;
    var earnedBonus = (!gv.IsTenQuestionFormat && gv.SuperpowerEarnedBonus) ? gv.SuperpowerEarnedBonus : 0;
    var bankedNow = level > 1 ? ((amounts[level - 2] || 0) + earnedBonus) : 0;
    var safeNet = level > 10 ? (amounts[9] || 50000) : (level > 5 ? (amounts[4] || 2500) : 0);

    var qText = 'Q' + level + ' / ' + totalQ;
    var forText = formatMoneyShort(playingFor);
    var safeText = formatMoneyShort(safeNet);
    var topicLabel = (gv.QuestionTopicFilter && gv.QuestionTopicFilter !== 'all') ? gv.QuestionTopicFilter : 'Mixed Trivia';
    var canWalk = !!(gv.QuestionInProgress && level >= 2 && gv.QuestionSequenceCounter === -1 && !gv.IsWalkingAway);
    var curStreak = (window.StudioStats && typeof window.StudioStats.getStreak === 'function') ? window.StudioStats.getStreak() : 0;
    var pct = Math.max(4, Math.min(100, (level / totalQ) * 100));
    var hudKey = [shouldShow, qText, forText, safeText, topicLabel, canWalk, _state.walkAwayConfirmArmed, bankedNow, curStreak, pct.toFixed(1)].join('|');

    if (_state.lastHudKey === hudKey) return;
    _state.lastHudKey = hudKey;

    if (hud.style.display !== 'flex') hud.style.display = 'flex';
    if (nodes.level) nodes.level.textContent = qText;
    if (nodes.playingFor) nodes.playingFor.textContent = forText;
    if (nodes.safetyNet) nodes.safetyNet.textContent = safeText;
    if (nodes.streak) nodes.streak.textContent = String(curStreak);
    if (nodes.progressFill) nodes.progressFill.style.width = pct.toFixed(2) + '%';
    if (nodes.topic) {
      nodes.topic.textContent = topicLabel;
      var showTopic = !!(gv.QuestionTopicFilter && gv.QuestionTopicFilter !== 'all');
      var topicWrap = hud.querySelector('.hud-topic-wrap');
      var topicSep = hud.querySelector('.hud-topic-sep');
      if (topicWrap) topicWrap.style.display = showTopic ? '' : 'none';
      if (topicSep) topicSep.style.display = showTopic ? '' : 'none';
    }

    var walkBtn = nodes.walkBtn;
    if (walkBtn) {
      walkBtn.disabled = !canWalk;
      if (!canWalk) {
        _state.walkAwayConfirmArmed = false;
        walkBtn.classList.remove('is-armed');
        walkBtn.textContent = level < 2 ? 'Walk Away (Q2+)' : 'Walk Away (W)';
      } else if (_state.walkAwayConfirmArmed) {
        walkBtn.classList.add('is-armed');
        walkBtn.textContent = 'Confirm Walk (' + formatMoneyShort(bankedNow) + ')';
      } else {
        walkBtn.classList.remove('is-armed');
        walkBtn.textContent = 'Walk Away (' + formatMoneyShort(bankedNow) + ')';
      }
    }
  };

  window.triggerHudWalkAway = function() {
    var gv = window.GameVariables || {};
    if (!gv.QuestionInProgress || (gv.QuestionLevel || 1) < 2 || gv.QuestionSequenceCounter !== -1 || gv.IsWalkingAway) {
      return;
    }
    if (!_state.walkAwayConfirmArmed) {
      _state.walkAwayConfirmArmed = true;
      window.StudioSFX.uiTick();
      window.updateSoloHotSeatHud();
      clearTimeout(_state.walkAwayConfirmTimer);
      _state.walkAwayConfirmTimer = setTimeout(function() {
        _state.walkAwayConfirmArmed = false;
        window.updateSoloHotSeatHud();
      }, 4500);
      return;
    }

    clearTimeout(_state.walkAwayConfirmTimer);
    _state.walkAwayConfirmArmed = false;
    window.StudioSFX.walkAway();

    // Execute clean 3-step Walk Away sequence automatically
    var runIdWalk = gv.SoloRunId;
    if (typeof pressKey === 'function') {
      pressKey(87); // Step 0: Pause + applause + IsWalkingAway
      setTimeout(function() {
        if (!window.GameVariables || window.GameVariables.SoloRunId !== runIdWalk) return;
        pressKey(87); // Step 1: Reveal what would have been correct
        setTimeout(function() {
          if (!window.GameVariables || window.GameVariables.SoloRunId !== runIdWalk) return;
          pressKey(87); // Step 2: Close straps & finish + Total Prize + Summary
        }, 1700);
      }, 750);
    }
  };

  /* =========================================================================
   * 4. PHONE-A-FRIEND LIVE CALLER CARD
   * ========================================================================= */
  var _pafState = {
    hintData: null,
    talkRevealed: false,
    fetchRunId: -1,
    talkTimeout: null
  };

  function chooseLocalPersona(cat) {
    var c = String(cat || '').toLowerCase();
    if (c.indexOf('science') !== -1 || c.indexOf('space') !== -1 || c.indexOf('tech') !== -1) {
      return { name: 'Dr. Elena Vance', title: 'Astrophysicist & Quiz Captain' };
    }
    if (c.indexOf('history') !== -1 || c.indexOf('geograph') !== -1) {
      return { name: 'Marcus Reid', title: 'World Historian' };
    }
    if (c.indexOf('art') !== -1 || c.indexOf('literature') !== -1 || c.indexOf('music') !== -1 || c.indexOf('film') !== -1) {
      return { name: 'Priya Nair', title: 'Arts & Culture Critic' };
    }
    return { name: 'Sam Chen', title: 'Encyclopedia Enthusiast' };
  }

  function pafGetInitials(name) {
    var cleaned = String(name || 'Friend').replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s+/i, '').trim();
    var parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return cleaned.slice(0, 2).toUpperCase() || 'PF';
  }

  function pafSetConfidenceVisual(pct, label) {
    var fill = document.getElementById('pafCallerConfidenceFill');
    var txt = document.getElementById('pafCallerConfidence');
    var clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    if (fill) {
      fill.style.transform = 'scaleX(' + (clamped / 100).toFixed(3) + ')';
    }
    if (txt) {
      txt.textContent = label || (clamped > 0 ? clamped + '% Confident' : 'Standby');
    }
  }
  window.pafSetConfidenceVisual = pafSetConfidenceVisual;

  window.pafSyncCallerAvatar = function(name) {
    var av = document.getElementById('pafCallerAvatar');
    if (av) av.textContent = pafGetInitials(name);
  };

  window.pafSyncTension = function(secondsLeft, paused, isRunning) {
    var left = Math.max(0, Math.min(30, Number(secondsLeft)));
    if (isNaN(left)) left = 30;
    var isWarn = !!isRunning && !paused && left <= 10 && left > 5;
    var isCrit = !!isRunning && !paused && left <= 5;
    var clockEl = document.querySelector('.pafClockDiv');
    if (clockEl) {
      clockEl.classList.toggle('is-running', !!isRunning && !paused);
      clockEl.classList.toggle('is-paused', !!paused);
      clockEl.classList.toggle('is-warning', isWarn);
      clockEl.classList.toggle('is-critical', isCrit);
    }
    var card = document.getElementById('pafCallerCard');
    if (card) {
      card.classList.toggle('is-paused', !!paused);
      card.classList.toggle('is-warning', isWarn);
      card.classList.toggle('is-critical', isCrit);
    }
    var fill = document.getElementById('pafTimerFill');
    if (fill) {
      fill.style.transform = 'scaleX(' + (left / 30).toFixed(4) + ')';
    }
    var ring = document.getElementById('pafRingProgress');
    if (ring) {
      var circ = 1156.1;
      var offset = circ * (1 - left / 30);
      ring.style.strokeDasharray = String(circ);
      ring.style.strokeDashoffset = offset.toFixed(2);
    }
    var status = document.getElementById('pafCallerStatus');
    if (status) {
      if (!isRunning) status.textContent = 'CONNECTED · READY';
      else if (paused) status.textContent = 'PAUSED · ' + left + 's LEFT';
      else if (isCrit) status.textContent = 'FINAL SECONDS · ' + left + 's';
      else if (isWarn) status.textContent = '10s REMAINING · ' + left + 's';
      else status.textContent = 'LIVE CALL · ' + left + 's LEFT';
    }
    var actionBtn = document.getElementById('pafCallerActionBtn');
    if (actionBtn) {
      actionBtn.textContent = isRunning ? 'End Call' : 'Start 30s';
      actionBtn.classList.toggle('is-live', !!isRunning);
    }
  };

  window.pafCardActionClick = function() {
    if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
      window.ShuffleEngine.usePAF();
      return;
    }
    if (window.GameVariables && window.GameVariables.QuestionInProgress) {
      $(document).trigger($.Event('keydown', { keyCode: 80 }));
    }
  };

  window.pafCallerConnect = function() {
    var card = document.getElementById('pafCallerCard');
    if (!card) return;
    var gv = window.GameVariables || {};
    var level = Math.max(1, Number(gv.QuestionLevel) || 1);
    var qObj = (Array.isArray(gv.QuestionsAndAnswers) && gv.QuestionsAndAnswers[level - 1]) ? gv.QuestionsAndAnswers[level - 1] : null;
    var cat = (qObj && qObj.Category) || 'General Knowledge';
    var persona = chooseLocalPersona(cat);

    _pafState.hintData = null;
    _pafState.talkRevealed = false;
    _pafState.fetchRunId = gv.SoloRunId || 0;

    $('#pafCallerName').text(persona.name);
    $('#pafCallerRole').text(persona.title);
    window.pafSyncCallerAvatar(persona.name);
    $('#pafCallerMessage').text('"Hey! Read me the question and hit Start 30s when you\'re ready."');
    pafSetConfidenceVisual(0, 'Awaiting Clock');
    card.classList.remove('is-talking', 'is-thinking', 'is-warning', 'is-critical', 'is-paused');
    card.style.display = 'flex';
    void card.offsetWidth;
    card.classList.add('is-open');
    window.pafSyncTension(30, false, false);
    window.StudioSFX.lifeline();

    if (window.StudioAnalytics) {
      window.StudioAnalytics.recordLifeline('Phone-A-Friend');
    }

    if (qObj && typeof fetch === 'function') {
      var eliminated = [];
      if (gv.AnswerAIsOut) eliminated.push('a');
      if (gv.AnswerBIsOut) eliminated.push('b');
      if (gv.AnswerCIsOut) eliminated.push('c');
      if (gv.AnswerDIsOut) eliminated.push('d');

      fetch('/api/lifeline-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lifeline: 'paf',
          question: qObj.Question || '',
          options: { a: qObj.AnswerA || '', b: qObj.AnswerB || '', c: qObj.AnswerC || '', d: qObj.AnswerD || '' },
          eliminated: eliminated,
          correct: qObj.CorrectAnswer || gv.CurrentCorrectAnswer || 'a',
          level: level,
          category: cat
        })
      }).then(function(r) { return r.json(); }).then(function(res) {
        if (!window.GameVariables || window.GameVariables.SoloRunId !== _pafState.fetchRunId) return;
        if (res && res.advice) {
          _pafState.hintData = res;
          if (res.persona && res.persona.name) {
            $('#pafCallerName').text(res.persona.name);
            $('#pafCallerRole').text(res.persona.title || persona.title);
            window.pafSyncCallerAvatar(res.persona.name);
          }
          if (_pafState.talkRevealed && !_pafState.talkTimeout) {
            $('#pafCallerMessage').text('"' + res.advice + '"');
            pafSetConfidenceVisual(res.confidence || 80);
          }
        }
      }).catch(function() {});
    }
  };

  window.pafCallerStartTalk = function() {
    var card = document.getElementById('pafCallerCard');
    if (!card) return;
    _pafState.talkRevealed = true;
    card.style.display = 'flex';
    card.classList.add('is-open', 'is-talking', 'is-thinking');
    $('#pafCallerMessage').html('<span class="paf-thinking-dots"><span>Listening &amp; thinking</span><i>.</i><i>.</i><i>.</i></span>');
    pafSetConfidenceVisual(0, 'Analyzing...');

    var gv = window.GameVariables || {};
    var level = Math.max(1, Number(gv.QuestionLevel) || 1);
    var qObj = (Array.isArray(gv.QuestionsAndAnswers) && gv.QuestionsAndAnswers[level - 1]) ? gv.QuestionsAndAnswers[level - 1] : null;
    var activeLetters = ['a', 'b', 'c', 'd'].filter(function(l) {
      return !gv['Answer' + l.toUpperCase() + 'IsOut'];
    });
    var corr = String((qObj && qObj.CorrectAnswer) || gv.CurrentCorrectAnswer || 'a').toLowerCase();
    if (activeLetters.indexOf(corr) === -1 && activeLetters.length) corr = activeLetters[0];

    clearTimeout(_pafState.talkTimeout);
    _pafState.talkTimeout = setTimeout(function() {
      _pafState.talkTimeout = null;
      var curCard = document.getElementById('pafCallerCard');
      if (!_pafState.talkRevealed || !curCard || !curCard.classList.contains('is-open')) return;
      curCard.classList.remove('is-thinking');
      var msgEl = document.getElementById('pafCallerMessage');
      if (msgEl) {
        msgEl.classList.remove('is-msg-fresh');
        void msgEl.offsetWidth;
      }
      if (_pafState.hintData && _pafState.hintData.advice) {
        $('#pafCallerMessage').text('"' + _pafState.hintData.advice + '"');
        pafSetConfidenceVisual(_pafState.hintData.confidence || 82);
      } else {
        var conf = level <= 5 ? 92 : (level <= 10 ? 79 : 68);
        var optTxt = qObj ? (qObj['Answer' + corr.toUpperCase()] || '') : '';
        $('#pafCallerMessage').text('"I\'m leaning strongly toward Option ' + corr.toUpperCase() + (optTxt ? ' (' + optTxt + ')' : '') + ' — lock it in!"');
        pafSetConfidenceVisual(conf);
      }
      if (msgEl) msgEl.classList.add('is-msg-fresh');
    }, 900);
  };

  window.pafCallerClose = function(immediate) {
    clearTimeout(_pafState.talkTimeout);
    _pafState.talkTimeout = null;
    var card = document.getElementById('pafCallerCard');
    if (!card) return;
    _pafState.talkRevealed = false;
    card.classList.remove('is-open', 'is-talking', 'is-thinking', 'is-warning', 'is-critical', 'is-paused');
    if (immediate) {
      card.style.display = 'none';
    }
  };

  /* =========================================================================
   * 5. END-OF-RUN SUMMARY MODAL & CAREER RECORDS UI
   * ========================================================================= */
  window.showSoloEndSummaryModal = function(data) {
    var $modal = $('#soloEndSummaryModal');
    if (!$modal.length || !data) return;

    var isWin = data.outcome === 'millionaire';
    var isWalk = data.outcome === 'walked';
    window.StudioSFX.summaryStinger(isWin || isWalk);

    var titleMap = {
      millionaire: 'MILLIONAIRE CHAMPION!',
      walked: 'WALKED AWAY WITH BANKED WINNINGS',
      timeup: 'TIME EXPIRED IN THE HOT SEAT',
      wrong: 'FINAL RUN COMPLETE'
    };
    $('#soloEndOutcomeKicker').text(titleMap[data.outcome] || 'RUN SUMMARY');
    $('#soloEndPrizeValue').text(data.prizeFormatted || '$0')
      .toggleClass('is-million', isWin)
      .toggleClass('is-zero', data.numericPrize === 0);

    var pbBadge = document.getElementById('soloEndPersonalBest');
    if (pbBadge) {
      pbBadge.style.display = data.isPersonalBest ? 'inline-block' : 'none';
    }

    $('#soloEndClearedStat').text(data.clearedCount + ' / ' + data.maxQ);
    $('#soloEndAvgSpeedStat').text(data.avgSec > 0 ? (data.avgSec + 's') : '—');
    $('#soloEndFastestStat').text(data.fastestSec > 0 ? (data.fastestSec + 's') : '—');
    $('#soloEndBonusStat').text(data.superpowerBonus > 0 ? ('+' + formatMoneyShort(data.superpowerBonus)) : '$0');

    var lifelinesText = (data.lifelinesUsed && data.lifelinesUsed.length)
      ? data.lifelinesUsed.join(' · ')
      : 'None Used';
    $('#soloEndLifelinesStat').text(lifelinesText);

    var recapBox = document.getElementById('soloEndRecapBox');
    if (recapBox) {
      if (!isWin && data.questionText && data.correctOptionLetter) {
        $('#soloEndRecapQuestion').text('Q' + data.levelReached + ': ' + data.questionText);
        $('#soloEndRecapAnswer').text('Correct Answer: ' + data.correctOptionLetter + (data.correctOptionText ? (' — ' + data.correctOptionText) : ''));
        recapBox.style.display = 'block';
      } else {
        recapBox.style.display = 'none';
      }
    }

    $modal.css('display', 'flex').hide().fadeIn(220);
  };

  window.refreshLocalCareerDisplay = function() {
    var localList = readLocalHistory();
    var stats = window.computeCareerStats(localList);
    $('#careerStatPlayed').text(stats.gamesPlayed);
    $('#careerStatBest').text(stats.bestPrize >= 1000000 ? '$1M' : formatMoneyShort(stats.bestPrize));
    $('#careerStatMillionaires').text(stats.millionaires);
    $('#careerStatBestQ').text(stats.bestLevel > 0 ? ('Q' + stats.bestLevel) : '—');
  };

  // Interactive audio polish on answer lozenges
  $(document).ready(function() {
    $(document).on('click', '.leftAnswerDiv, .rightAnswerDiv', function() {
      var gv = window.GameVariables || {};
      if (gv.QuestionInProgress && gv.QuestionSequenceCounter === -1 && !gv.CannotLockInFinalAnswer) {
        window.StudioSFX.uiTick();
      }
    });

    // Periodic lightweight sync for Hot-Seat HUD without touching game loops
    setInterval(function() {
      window.updateSoloHotSeatHud();
    }, 900);

    window.refreshLocalCareerDisplay();
  });

})(window, window.jQuery);
