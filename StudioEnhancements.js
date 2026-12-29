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
    },
    finalLockConfirm: function() {
      playTone(196.00, 0.16, 'triangle', 0.09, 0, 146.83);
      playTone(293.66, 0.22, 'sine', 0.06, 0.02, 261.63);
    },
    correctRevealChime: function(level) {
      var lv = Number(level) || 1;
      if (lv >= 11) {
        playTone(523.25, 0.24, 'triangle', 0.10, 0);
        playTone(659.25, 0.26, 'triangle', 0.10, 0.06);
        playTone(783.99, 0.30, 'sine', 0.11, 0.12);
        playTone(1046.5, 0.56, 'sine', 0.12, 0.18);
      } else if (lv >= 6) {
        playTone(493.88, 0.20, 'triangle', 0.08, 0);
        playTone(659.25, 0.26, 'sine', 0.09, 0.07);
        playTone(987.77, 0.38, 'sine', 0.08, 0.14);
      } else {
        playTone(523.25, 0.18, 'sine', 0.07, 0);
        playTone(783.99, 0.28, 'sine', 0.07, 0.06);
      }
    },
    wrongRevealThud: function() {
      playTone(120, 0.42, 'sine', 0.11, 0, 52);
      playNoiseBurst('lowpass', 480, 140, 1.4, 0.26, 0.04, 0);
    },
    leaderboardFanfare: function() {
      playTone(587.33, 0.18, 'triangle', 0.09, 0);
      playTone(739.99, 0.18, 'triangle', 0.09, 0.08);
      playTone(880.00, 0.24, 'triangle', 0.10, 0.16);
      playTone(1174.66, 0.52, 'sine', 0.11, 0.24);
    },
    deckSharedChime: function() {
      playTone(659.25, 0.14, 'sine', 0.08, 0);
      playTone(987.77, 0.24, 'triangle', 0.08, 0.07);
    }
  };

  /* =========================================================================
   * 1B. RECENT QUESTION MEMORY (Prevents repeated questions across games)
   * ========================================================================= */
  var RECENT_QS_KEY = 'wwtbam_recent_questions_v1';
  var NO_REPEAT_PREF_KEY = 'wwtbam_no_repeat_v1';
  var MAX_RECENT_QS = 1000;

  function isStrictNoRepeat() {
    try {
      var v = window.localStorage ? window.localStorage.getItem(NO_REPEAT_PREF_KEY) : null;
      return v === null ? true : (v !== '0' && v !== 'false');
    } catch (e) {
      return true;
    }
  }

  function normalizeQuestionStem(raw) {
    var text = '';
    if (typeof raw === 'string') text = raw;
    else if (raw && typeof raw === 'object') text = raw.question || raw.Question || raw.q || raw.text || '';
    return String(text || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&[a-z#0-9]+;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .slice(0, 120);
  }

  function readRecentQuestions() {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(RECENT_QS_KEY) : null;
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeRecentQuestions(list) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(RECENT_QS_KEY, JSON.stringify((list || []).slice(-MAX_RECENT_QS)));
      }
    } catch (e) {}
  }

  window.QuestionMemory = {
    remember: function(itemOrList) {
      var items = Array.isArray(itemOrList) ? itemOrList : [itemOrList];
      if (!items.length) return;
      var store = readRecentQuestions();
      var changed = false;
      for (var i = 0; i < items.length; i++) {
        var stem = normalizeQuestionStem(items[i]);
        if (!stem || stem.length < 8) continue;
        var existingIdx = store.indexOf(stem);
        if (existingIdx !== -1) store.splice(existingIdx, 1);
        store.push(stem);
        changed = true;
      }
      if (changed) {
        writeRecentQuestions(store);
        if (window.StudioAccessibility && typeof window.StudioAccessibility.refreshSeenCount === 'function') {
          window.StudioAccessibility.refreshSeenCount();
        }
      }
    },
    isStrict: isStrictNoRepeat,
    setStrict: function(enabled) {
      try {
        if (window.localStorage) window.localStorage.setItem(NO_REPEAT_PREF_KEY, enabled ? '1' : '0');
      } catch (e) {}
      if (typeof window.showToastNotification === 'function') {
        window.showToastNotification(enabled ? 'No-Repeat Mode ON — avoids recently seen questions.' : 'No-Repeat Mode OFF — all questions eligible.');
      }
    },
    hasSeen: function(item) {
      var stem = normalizeQuestionStem(item);
      if (!stem) return false;
      return readRecentQuestions().indexOf(stem) !== -1;
    },
    filterFresh: function(list, minKeep) {
      var src = Array.isArray(list) ? list : [];
      if (!src.length) return [];
      if (!isStrictNoRepeat()) return src.slice();
      var store = readRecentQuestions();
      var seenSet = {};
      for (var s = 0; s < store.length; s++) seenSet[store[s]] = true;
      var fresh = [];
      var stale = [];
      for (var i = 0; i < src.length; i++) {
        var stem = normalizeQuestionStem(src[i]);
        if (stem && seenSet[stem]) stale.push(src[i]);
        else fresh.push(src[i]);
      }
      var keep = Math.max(1, Number(minKeep) || src.length);
      return fresh.length >= keep ? fresh : fresh.concat(stale);
    },
    getExcludeList: function(maxCount) {
      if (!isStrictNoRepeat()) return [];
      var limit = Math.max(10, Math.min(400, Number(maxCount) || 120));
      return readRecentQuestions().slice(-limit);
    },
    count: function() {
      return readRecentQuestions().length;
    },
    clear: function() {
      writeRecentQuestions([]);
      if (window.StudioAccessibility && typeof window.StudioAccessibility.refreshSeenCount === 'function') {
        window.StudioAccessibility.refreshSeenCount();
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

  window.appendLocalHistoryRecord = function(record) {
    if (!record) return;
    var existing = readLocalHistory();
    existing.unshift(record);
    writeLocalHistory(existing);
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
    if (typeof window.formatMoneyForLanguage === 'function') {
      return window.formatMoneyForLanguage(n);
    }
    if (n >= 1000000) return 'Pts 1,000,000';
    return 'Pts ' + _seUsFormatter.format(n);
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
      if (window.StudioStats && typeof window.StudioStats.recordGameEnd === 'function') {
        window.StudioStats.recordGameEnd({
          mode: gv.IsNoTimerMode ? 'notimer' : 'solo',
          prize: numericPrize,
          won: outcome === 'millionaire'
        });
      }

      var remainingLifelines = [];
      var usedSet = {};
      _state.lifelinesUsed.forEach(function(lbl) { usedSet[lbl] = true; });
      ['50:50', 'Phone-A-Friend', 'Ask The Audience', 'Switch'].forEach(function(lbl) {
        if (!usedSet[lbl]) remainingLifelines.push(lbl);
      });
      var rawName = ((gv.ContestantFirstName || '') + ' ' + (gv.ContestantLastName || '')).trim() || 'Contestant';
      var diffRaw = String(gv.QuestionDifficultyFilter || 'progressive');
      var diffLabel = diffRaw.charAt(0).toUpperCase() + diffRaw.slice(1);
      var recapExplanation = qObj ? String(qObj.Explanation || qObj.explanation || '').trim() : '';

      var summaryData = {
        outcome: outcome,
        contestantName: rawName,
        modeLabel: gv.IsTenQuestionFormat ? '10-Question' : 'Classic 15Q',
        difficultyLabel: diffLabel,
        numericPrize: numericPrize,
        prizeFormatted: formatMoneyShort(numericPrize),
        clearedCount: clearedCount,
        maxQ: maxQ,
        levelReached: level,
        avgSec: avgSec,
        fastestSec: fastestSec,
        superpowerBonus: earnedBonus,
        lifelinesUsed: _state.lifelinesUsed.slice(),
        lifelinesRemaining: remainingLifelines,
        isPersonalBest: isPersonalBest,
        questionText: qObj ? String(qObj.Question || '').replace(/<br\s*\/?>/gi, ' ') : '',
        correctOptionLetter: correctKey ? correctKey.toUpperCase() : '',
        correctOptionText: correctAnswerText,
        explanation: recapExplanation,
        topic: gv.QuestionTopicFilter || 'all',
        difficulty: diffRaw
      };

      clearTimeout(_state.summaryTimeout);
      _state.summaryTimeout = setTimeout(function() {
        if (!window.GameVariables || window.GameVariables.SoloRunId !== currentRunId) return;
        if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
            (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
            (window.ShuffleEngine && window.ShuffleEngine.isActive)) return;
        window.showSoloEndSummaryModal(summaryData);
      }, typeof delayMs === 'number' ? delayMs : 2200);
    }
  };

  /* =========================================================================
   * 3. HOT-SEAT SAFE WALK-AWAY HELPER (floating HUD bar removed)
   * ========================================================================= */
  window.updateSoloHotSeatHud = function() {
    // Floating Hot-Seat HUD bar removed.
    return;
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
  var _lastSummaryData = null;

  window.copySoloEndRecap = function() {
    if (!_lastSummaryData) return;
    var d = _lastSummaryData;
    var lines = [
      (d.contestantName || 'Contestant') + ' — ' + (d.prizeFormatted || 'Pts 0'),
      (d.modeLabel || 'Classic 15Q') + ' · ' + (d.difficultyLabel || 'Progressive') + ' · Cleared ' + d.clearedCount + '/' + d.maxQ,
      'Avg: ' + (d.avgSec > 0 ? d.avgSec + 's' : '—') + ' · Fastest: ' + (d.fastestSec > 0 ? d.fastestSec + 's' : '—'),
      'Lifelines Used: ' + (d.lifelinesUsed && d.lifelinesUsed.length ? d.lifelinesUsed.join(', ') : 'None')
    ];
    if (d.questionText && d.correctOptionLetter && d.outcome !== 'millionaire') {
      lines.push('Missed Q' + d.levelReached + ': ' + d.correctOptionLetter + (d.correctOptionText ? (' — ' + d.correctOptionText) : ''));
    }
    var txt = lines.join('\n');
    var btn = document.getElementById('soloEndCopyBtn');
    var markCopied = function(label) {
      if (!btn) return;
      btn.textContent = label;
      setTimeout(function() { if (btn) btn.textContent = 'Copy Recap'; }, 1800);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(txt).then(function() { markCopied('Copied'); }).catch(function() { markCopied('Copy Failed'); });
    } else {
      markCopied('Unavailable');
    }
  };

  window.shareFinalScoreCard = function() {
    if (!_lastSummaryData) return;
    var d = _lastSummaryData;
    var btn = document.getElementById('soloEndShareBtn');
    var setBtn = function(label) {
      if (!btn) return;
      btn.textContent = label;
      setTimeout(function() { if (btn) btn.textContent = 'Share Score Card'; }, 2200);
    };
    try {
      var W = 1080, H = 608;
      var canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext('2d');
      // Royal-blue broadcast gradient backdrop
      var bg = ctx.createRadialGradient(W * 0.5, H * 0.32, 40, W * 0.5, H * 0.5, W * 0.72);
      bg.addColorStop(0, '#13316b');
      bg.addColorStop(0.5, '#071433');
      bg.addColorStop(1, '#020612');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Concentric gold stage rings
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.14)';
      ctx.lineWidth = 2;
      [180, 260, 350].forEach(function(r) {
        ctx.beginPath();
        ctx.arc(W / 2, H * 0.48, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      // Outer metallic broadcast border
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.7)';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      // Header kicker
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 20px system-ui, -apple-system, Segoe UI, sans-serif';
      var outcomeMap = {
        millionaire: 'MILLIONAIRE CHAMPION',
        walked: 'WALKED AWAY WITH BANKED PRIZE',
        timeup: 'TIME EXPIRED',
        wrong: 'FINAL RUN COMPLETE'
      };
      ctx.fillText(outcomeMap[d.outcome] || 'FINAL SCORE CARD', W / 2, 96);
      // Contestant name
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 42px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText((d.contestantName || 'Contestant').slice(0, 28), W / 2, 152);
      // Mode / Topic / Difficulty meta line
      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
      var metaParts = [d.modeLabel || 'Classic 15Q', d.difficultyLabel || 'Progressive'];
      if (d.topic && d.topic !== 'all') metaParts.push(String(d.topic).slice(0, 26));
      ctx.fillText(metaParts.join('  •  '), W / 2, 192);
      // Prize Lozenge bar
      var lx = 170, ly = 236, lw = W - 340, lh = 128;
      var lGrad = ctx.createLinearGradient(lx, ly, lx, ly + lh);
      lGrad.addColorStop(0, d.outcome === 'millionaire' ? '#713f12' : '#0b2559');
      lGrad.addColorStop(1, d.outcome === 'millionaire' ? '#3b1d06' : '#040e27');
      ctx.fillStyle = lGrad;
      ctx.beginPath();
      ctx.moveTo(lx + 42, ly);
      ctx.lineTo(lx + lw - 42, ly);
      ctx.lineTo(lx + lw, ly + lh / 2);
      ctx.lineTo(lx + lw - 42, ly + lh);
      ctx.lineTo(lx + 42, ly + lh);
      ctx.lineTo(lx, ly + lh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d.outcome === 'millionaire' ? '#fde047' : '#d9a441';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = d.outcome === 'millionaire' ? '#fef08a' : '#f8fafc';
      ctx.font = '900 62px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText(d.prizeFormatted || formatMoneyShort(0), W / 2, ly + 84);
      // Stats row
      var stats = [
        { k: 'CLEARED', v: (d.clearedCount || 0) + ' / ' + (d.maxQ || 15) },
        { k: 'AVG SPEED', v: d.avgSec > 0 ? d.avgSec + 's' : '—' },
        { k: 'FASTEST', v: d.fastestSec > 0 ? d.fastestSec + 's' : '—' },
        { k: 'LIFELINES', v: (d.lifelinesUsed && d.lifelinesUsed.length) ? String(d.lifelinesUsed.length) + ' used' : 'None' }
      ];
      var colW = (W - 140) / 4;
      stats.forEach(function(st, idx) {
        var cx = 70 + colW * idx + colW / 2;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(cx - 102, 408, 204, 88);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 102, 408, 204, 88);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '700 15px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(st.k, cx, 439);
        ctx.fillStyle = '#fde68a';
        ctx.font = '800 28px system-ui, -apple-system, Segoe UI, sans-serif';
        ctx.fillText(st.v, cx, 476);
      });
      // Footer date & subtitle
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 17px system-ui, -apple-system, Segoe UI, sans-serif';
      ctx.fillText('Hot Seat Studio Score Card  •  ' + new Date().toLocaleDateString(), W / 2, 548);

      canvas.toBlob(function(blob) {
        if (!blob) { setBtn('Export Failed'); return; }
        var downloadFallback = function(label) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = 'wwtbam-score-card.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
          setBtn(label || 'Saved PNG!');
          if (typeof window.showToastNotification === 'function') {
            window.showToastNotification('Score card downloaded as wwtbam-score-card.png');
          }
        };
        if (navigator.share && typeof File === 'function') {
          var file = new File([blob], 'wwtbam-score-card.png', { type: 'image/png' });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: 'Final Score Card', text: (d.contestantName || 'Contestant') + ' — ' + (d.prizeFormatted || '') })
              .then(function() { setBtn('Shared!'); })
              .catch(function() { downloadFallback('Saved PNG!'); });
            return;
          }
        }
        if (navigator.clipboard && typeof window.ClipboardItem === 'function') {
          navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })])
            .then(function() {
              setBtn('Copied Image!');
              if (typeof window.showToastNotification === 'function') {
                window.showToastNotification('Score card PNG copied to clipboard!');
              }
            })
            .catch(function() { downloadFallback('Saved PNG!'); });
        } else {
          downloadFallback('Saved PNG!');
        }
      }, 'image/png');
    } catch (_err) {
      setBtn('Export Failed');
    }
  };

  window.showSoloEndSummaryModal = function(data) {
    var $modal = $('#soloEndSummaryModal');
    if (!$modal.length || !data) return;
    _lastSummaryData = data;

    var isWin = data.outcome === 'millionaire';
    var isWalk = data.outcome === 'walked';
    window.StudioSFX.summaryStinger(isWin || isWalk);

    var titleMap = {
      millionaire: 'Millionaire Champion',
      walked: 'Walked Away with Banked Winnings',
      timeup: 'Time Expired in the Hot Seat',
      wrong: 'Final Run Complete'
    };
    $('#soloEndOutcomeKicker').text(titleMap[data.outcome] || 'Run Summary');
    $('#soloEndMetaLine').text(
      (data.contestantName || 'Contestant') + ' · ' +
      (data.modeLabel || 'Classic 15Q') + ' · ' +
      (data.difficultyLabel || 'Progressive') +
      (data.topic && data.topic !== 'all' ? (' · ' + data.topic) : '')
    );
    $('#soloEndPrizeValue').text(data.prizeFormatted || formatMoneyShort(0))
      .toggleClass('is-million', isWin)
      .toggleClass('is-zero', data.numericPrize === 0);

    var pct = data.maxQ > 0 ? Math.max(0, Math.min(1, data.clearedCount / data.maxQ)) : 0;
    $('#soloEndProgressFill').css('transform', 'scaleX(' + pct.toFixed(3) + ')');

    var pbBadge = document.getElementById('soloEndPersonalBest');
    if (pbBadge) {
      pbBadge.style.display = data.isPersonalBest ? 'inline-block' : 'none';
    }

    $('#soloEndClearedStat').text(data.clearedCount + ' / ' + data.maxQ);
    $('#soloEndAvgSpeedStat').text(data.avgSec > 0 ? (data.avgSec + 's') : '—');
    $('#soloEndFastestStat').text(data.fastestSec > 0 ? (data.fastestSec + 's') : '—');
    $('#soloEndBonusStat').text(data.superpowerBonus > 0 ? ('+' + formatMoneyShort(data.superpowerBonus)) : formatMoneyShort(0));

    var lifelinesText = (data.lifelinesUsed && data.lifelinesUsed.length)
      ? data.lifelinesUsed.join(' · ')
      : 'None used';
    $('#soloEndLifelinesStat').text(lifelinesText);

    var remainingText = (data.lifelinesRemaining && data.lifelinesRemaining.length)
      ? data.lifelinesRemaining.join(' · ')
      : 'None left';
    $('#soloEndLifelinesLeftStat').text(remainingText);

    var recapBox = document.getElementById('soloEndRecapBox');
    if (recapBox) {
      if (!isWin && data.questionText && data.correctOptionLetter) {
        $('#soloEndRecapQuestion').text('Q' + data.levelReached + ': ' + data.questionText);
        $('#soloEndRecapAnswer').text('Correct Answer: ' + data.correctOptionLetter + (data.correctOptionText ? (' — ' + data.correctOptionText) : ''));
        var expEl = document.getElementById('soloEndRecapExplanation');
        if (expEl) {
          if (data.explanation) {
            expEl.textContent = data.explanation;
            expEl.style.display = 'block';
          } else {
            expEl.style.display = 'none';
          }
        }
        recapBox.style.display = 'block';
      } else {
        recapBox.style.display = 'none';
      }
    }

    var copyBtn = document.getElementById('soloEndCopyBtn');
    if (copyBtn) copyBtn.textContent = 'Copy Recap';

    $modal.css('display', 'flex').hide().fadeIn(220);
  };

  window.refreshLocalCareerDisplay = function() {
    var localList = readLocalHistory();
    var stats = window.computeCareerStats(localList);
    $('#careerStatPlayed').text(stats.gamesPlayed);
    var _bestLbl = (typeof window.formatMoneyForLanguage === 'function' && stats.bestPrize >= 1000000)
      ? window.formatMoneyForLanguage(stats.bestPrize, undefined, { compact: true })
      : (stats.bestPrize >= 1000000 ? 'Pts 1M' : formatMoneyShort(stats.bestPrize));
    $('#careerStatBest').text(_bestLbl);
    $('#careerStatMillionaires').text(stats.millionaires);
    $('#careerStatBestQ').text(stats.bestLevel > 0 ? ('Q' + stats.bestLevel) : '—');
  };

  /* =========================================================================
   * LIFELINE QUICK-UNDO CONTROLLER (Classic, No-Timer, 2x Superpower, Shuffle)
   * ========================================================================= */
  (function initLifelineUndo() {
    var stack = [];
    var LABELS = {
      ff: '50:50',
      paf: 'PAF',
      ata: 'ATA',
      stq: 'Switch',
      superpower: '2x',
      shuffle_ata: 'ATA'
    };

    function restoreLifelineVisuals(clsPrefix, btnSel, labelText) {
      $('.' + clsPrefix + 'LifeLine .lifelineUsedImg').css('opacity', 0);
      $('.' + clsPrefix + 'LifeLine .lifelineTreeImg').css('opacity', 1);
      $('.' + clsPrefix + 'StrapLifeLine .lifelineUsedStrapImg').css('opacity', 0);
      $('.' + clsPrefix + 'StrapLifeLine .lifelineStrapImg').css('opacity', 1);
      if (btnSel) {
        $(btnSel).removeClass('btn-used');
        if (labelText) $(btnSel + ' .btn-text').text(labelText);
      }
    }

    function syncButton() {
      var btn = document.getElementById('btnDeckUndoLifeline');
      if (!btn) return;
      if (!stack.length) {
        btn.disabled = true;
        btn.textContent = 'Undo LL [⇧Z]';
        return;
      }
      var top = stack[stack.length - 1];
      var lbl = LABELS[top.type] || 'LL';
      btn.disabled = false;
      btn.textContent = 'Undo ' + lbl + ' [⇧Z]';
    }

    function resumeClassicTimerIfNeeded(savedSecs) {
      var gv = window.GameVariables;
      if (!gv || !gv.QuestionInProgress || gv.IsNoTimerMode || gv.IsSuperpowerActiveOnQuestion) return;
      var level = gv.QuestionLevel || 1;
      var cfgSecs = (typeof window.getConfiguredTierTimerSeconds === 'function')
        ? window.getConfiguredTierTimerSeconds(level)
        : (level < 11 ? 45 : 0);
      if (cfgSecs <= 0) return;
      if (savedSecs > 0 && typeof window.restoreTimerSeconds === 'function') {
        window.restoreTimerSeconds(savedSecs);
      }
      if (typeof startTimer === 'function') {
        startTimer();
      }
    }

    function restoreClassicLifeline(snap) {
      var gv = window.GameVariables || {};
      var type = snap.type;

      if (type === 'ff') {
        gv.IsFFLifeLineUsed = false;
        window.__ffLifelineActive = false;
        clearTimeout(window.__ffFlashTimer);
        var bd = document.getElementById('studioStageBackdrop');
        if (bd) bd.classList.remove('is-ff-flash');
        restoreLifelineVisuals('ff', '#btn5050', '50:50');
        var prevOut = snap.prevOut || {};
        ['A', 'B', 'C', 'D'].forEach(function(l) {
          var isOut = !!prevOut[l];
          gv['Answer' + l + 'IsOut'] = isOut;
          var $ans = $('#answer' + l);
          if (!isOut) {
            $ans.removeClass('is-ff-eliminating is-ff-eliminated').css('pointer-events', 'auto');
            $ans.find('.letterP, .answerP, .diagonalImg').css('opacity', 1);
          }
        });
      } else if (type === 'paf') {
        if (typeof pafEndClockEarly === 'function') {
          try { pafEndClockEarly(true); } catch (e) {}
        }
        if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
        if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
        if (typeof hideLifeLineCentered === 'function') hideLifeLineCentered();
        gv.IsPAFLifeLineUsed = false;
        gv.pafLifeLineSequenceCounter = 0;
        gv.PAFClockPaused = false;
        gv.CannotLockInFinalAnswer = false;
        restoreLifelineVisuals('paf', '#btnPAF', 'PAF');
        if (typeof playBackgroundSound === 'function') playBackgroundSound();
        resumeClassicTimerIfNeeded(snap.savedTimerSeconds);
      } else if (type === 'ata') {
        if (typeof window.stopATAVotingSimulation === 'function') {
          try { window.stopATAVotingSimulation(); } catch (e) {}
        }
        if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
          window.setStudioLightsAudienceVotingPulse(false);
        }
        if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
        if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
        if (typeof slideOutATAGraph === 'function') {
          try { slideOutATAGraph(false); } catch (e) {}
        }
        gv.IsATALifeLineUsed = false;
        gv.ataLifeLineSequenceCounter = 0;
        gv.CannotLockInFinalAnswer = false;
        restoreLifelineVisuals('ata', '#btnATA', 'ATA');
        if (typeof playBackgroundSound === 'function') playBackgroundSound();
        resumeClassicTimerIfNeeded(snap.savedTimerSeconds);
      } else if (type === 'stq') {
        if (typeof hideLifeLineCentered === 'function') hideLifeLineCentered();
        if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
        if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
        if (typeof resetAnswerStraps === 'function') {
          try { resetAnswerStraps(); } catch (e) {}
        }
        if (snap.prevQuestion && Array.isArray(gv.QuestionsAndAnswers) && snap.level >= 1) {
          gv.QuestionsAndAnswers[snap.level - 1] = snap.prevQuestion;
        }
        if (Array.isArray(snap.prevSwitchQueue)) {
          gv.SwitchQuestionsAndAnswers = snap.prevSwitchQueue;
        }
        gv.IsSTQLifeLineUsed = false;
        gv.stqLifeLineSequenceCounter = 0;
        gv.CannotLockInFinalAnswer = false;
        restoreLifelineVisuals('stq', '#btnSTQ', 'Switch');
        if (snap.wasSwapped && typeof setQuestion === 'function') {
          setQuestion(false);
          if (typeof revealQuestionAndAnswerStraps === 'function') revealQuestionAndAnswerStraps();
        }
        if (typeof playBackgroundSound === 'function') playBackgroundSound();
        resumeClassicTimerIfNeeded(snap.savedTimerSeconds);
      } else if (type === 'superpower') {
        gv.IsSuperpowerActiveOnQuestion = false;
        gv.IsSuperpowerUnlocked = true;
        gv.IsSuperpowerConsumed = false;
        gv.SuperpowerPendingBonus = 0;
        gv.TimerReady = !gv.IsNoTimerMode;
        $('.stageContainerDiv').removeClass('superpower-gold-glint');
        $('#superpowerPromptStrap').removeClass('is-open');
        if (typeof stopLongPassiveSound === 'function' && gv.LongPassiveSound && gv.LongPassiveSound.src && gv.LongPassiveSound.src.indexOf('2x_Super_Power_a62b7bf8.mpeg') !== -1) {
          stopLongPassiveSound();
        }
        if (typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
        if (typeof playBackgroundSound === 'function') playBackgroundSound();
        resumeClassicTimerIfNeeded(snap.savedTimerSeconds);
      } else if (type === 'shuffle_ata') {
        var se = window.ShuffleEngine;
        if (se && se.isActive) {
          clearTimeout(se._ataVoteTimeout);
          clearTimeout(se._ataRevealTimeout);
          se._ataVoteTimeout = null;
          se._ataRevealTimeout = null;
          se._ataStep = 0;
          if (se.usedLifelines) se.usedLifelines.ata = false;
          if (typeof window.stopATAVotingSimulation === 'function') {
            try { window.stopATAVotingSimulation(); } catch (e) {}
          }
          if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
            window.setStudioLightsAudienceVotingPulse(false);
          }
          if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
          if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
          if (typeof slideOutATAGraph === 'function') {
            try { slideOutATAGraph(false); } catch (e) {}
          }
          $('#shuffleBtnATA').removeClass('btn-used');
          restoreLifelineVisuals('ata', '#btnATA', 'ATA');
          if (typeof se.syncLifelineButtons === 'function') se.syncLifelineButtons();
          if (typeof se.resumeQuestionBed === 'function') se.resumeQuestionBed();
        }
      }

      if (typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
      if (typeof window.syncLifelineAvailabilityPulse === 'function') window.syncLifelineAvailabilityPulse();
      if (typeof window.updateStudioLighting === 'function') window.updateStudioLighting();
    }

    window.LifelineUndo = {
      capture: function(snapshot) {
        if (!snapshot || !snapshot.type) return;
        stack.push({
          type: snapshot.type,
          level: snapshot.level || (window.GameVariables && window.GameVariables.QuestionLevel) || 1,
          prevOut: snapshot.prevOut || null,
          prevQuestion: snapshot.prevQuestion || null,
          prevSwitchQueue: Array.isArray(snapshot.prevSwitchQueue) ? snapshot.prevSwitchQueue.slice() : null,
          wasSwapped: !!snapshot.wasSwapped,
          savedTimerSeconds: Number(snapshot.savedTimerSeconds) || 0,
          ts: Date.now()
        });
        if (stack.length > 6) stack.shift();
        if (window.StudioStats && typeof window.StudioStats.adjustLifelinesUsed === 'function') {
          window.StudioStats.adjustLifelinesUsed(1);
        }
        syncButton();
      },
      markStqSwapped: function() {
        for (var i = stack.length - 1; i >= 0; i--) {
          if (stack[i].type === 'stq') {
            stack[i].wasSwapped = true;
            break;
          }
        }
      },
      undo: function() {
        if (!stack.length) {
          if (typeof showToastNotification === 'function') {
            showToastNotification('No lifeline to undo on this question.');
          }
          return false;
        }
        var gv = window.GameVariables || {};
        if (gv.CurrentTargetAnswer && gv.CurrentTargetAnswer !== '' && !(window.ShuffleEngine && window.ShuffleEngine.isActive)) {
          if (typeof showToastNotification === 'function') {
            showToastNotification('Undo the locked answer first [Z] before undoing a lifeline.');
          }
          return false;
        }
        var snap = stack.pop();
        restoreClassicLifeline(snap);
        if (window.StudioStats && typeof window.StudioStats.adjustLifelinesUsed === 'function') {
          window.StudioStats.adjustLifelinesUsed(-1);
        }
        var lbl = LABELS[snap.type] || 'Lifeline';
        if (typeof showToastNotification === 'function') {
          showToastNotification('↩ Undid ' + lbl + ' lifeline — restored and ready to use again.');
        }
        syncButton();
        return true;
      },
      clear: function() {
        if (!stack.length) return;
        stack = [];
        syncButton();
      },
      canUndo: function() {
        return stack.length > 0;
      },
      syncButton: syncButton
    };

    window.undoLastLifeline = function() {
      return window.LifelineUndo.undo();
    };
  })();

  // Interactive audio polish on answer lozenges
  $(document).ready(function() {
    $(document).on('click', '.leftAnswerDiv, .rightAnswerDiv', function() {
      var gv = window.GameVariables || {};
      if (gv.QuestionInProgress && gv.QuestionSequenceCounter === -1 && !gv.CannotLockInFinalAnswer) {
        window.StudioSFX.uiTick();
      }
    });

    window.refreshLocalCareerDisplay();
    if (window.LifelineUndo && typeof window.LifelineUndo.syncButton === 'function') {
      window.LifelineUndo.syncButton();
    }
  });

})(window, window.jQuery);
