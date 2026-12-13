/**
 * AudienceAudio.js
 * Synthesizes realistic broadcast studio audience reactions (murmurs, applause, gasps)
 * via Web Audio API and syncs cleanly with master volume, mute state, and studio preferences.
 */
(function() {
  'use strict';

  var _pinkNoiseBuffer = null;
  var _whiteNoiseBuffer = null;
  var _masterBus = null;
  var _activeSources = [];
  var _activeTimers = [];
  var _lastPlayedByType = {};

  function getAudioContext() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!window._globalAudioCtx) {
      window._globalAudioCtx = new AudioCtx();
    }
    var ctx = window._globalAudioCtx;
    if (ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch (e) {}
    }
    return ctx;
  }

  function getTargetMasterGain() {
    if (window.isGameMuted) return 0;
    if (window.GameVariables && window.GameVariables.AudienceReactionsEnabled === false) return 0;
    var mv = (typeof getEffectiveMasterVolume === 'function')
      ? getEffectiveMasterVolume()
      : ((window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
        ? window.MillionaireFeatures.masterVolume
        : 0.85);
    return Math.max(0, Math.min(1, mv));
  }

  function ensureMasterBus(ctx) {
    if (!ctx) return null;
    if (!_masterBus || _masterBus.context !== ctx) {
      _masterBus = ctx.createGain();
      _masterBus.gain.setValueAtTime(getTargetMasterGain(), ctx.currentTime);
      _masterBus.connect(ctx.destination);
    }
    return _masterBus;
  }

  function ensureNoiseBuffers(ctx) {
    if (!_pinkNoiseBuffer || _pinkNoiseBuffer.context !== ctx) {
      var pinkLen = Math.floor(ctx.sampleRate * 4.5);
      _pinkNoiseBuffer = ctx.createBuffer(2, pinkLen, ctx.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var out = _pinkNoiseBuffer.getChannelData(ch);
        var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (var i = 0; i < pinkLen; i++) {
          var white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
          b6 = white * 0.115926;
        }
      }
    }
    if (!_whiteNoiseBuffer || _whiteNoiseBuffer.context !== ctx) {
      var whiteLen = Math.floor(ctx.sampleRate * 2.5);
      _whiteNoiseBuffer = ctx.createBuffer(2, whiteLen, ctx.sampleRate);
      for (var wch = 0; wch < 2; wch++) {
        var wout = _whiteNoiseBuffer.getChannelData(wch);
        for (var j = 0; j < whiteLen; j++) {
          wout[j] = (Math.random() * 2 - 1) * 0.85;
        }
      }
    }
  }

  function registerSource(node, cleanupMs) {
    _activeSources.push(node);
    var tId = setTimeout(function() {
      var tIdx = _activeTimers.indexOf(tId);
      if (tIdx !== -1) _activeTimers.splice(tIdx, 1);
      var idx = _activeSources.indexOf(node);
      if (idx !== -1) _activeSources.splice(idx, 1);
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch (e) {}
    }, cleanupMs);
    _activeTimers.push(tId);
  }

  function canPlay(type, cooldownMs) {
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (getTargetMasterGain() <= 0.001) return false;
    var now = Date.now();
    var last = _lastPlayedByType[type] || 0;
    if (now - last < (cooldownMs || 350)) return false;
    _lastPlayedByType[type] = now;
    return true;
  }

  function playMurmur(opts) {
    opts = opts || {};
    if (!canPlay('murmur', opts.cooldownMs || 450)) return false;
    var ctx = getAudioContext();
    if (!ctx) return false;
    var bus = ensureMasterBus(ctx);
    ensureNoiseBuffers(ctx);

    var now = ctx.currentTime;
    var duration = Math.max(0.7, Math.min(5.0, (opts.durationMs || 1900) / 1000));
    var intensity = Math.max(0.2, Math.min(1.2, typeof opts.intensity === 'number' ? opts.intensity : 0.65));
    var tension = Math.max(0, Math.min(1, typeof opts.tension === 'number' ? opts.tension : 0.35));

    var mixGain = ctx.createGain();
    var peakGain = 0.24 * intensity;
    mixGain.gain.setValueAtTime(0.0001, now);
    mixGain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.32, duration * 0.22));
    mixGain.gain.setValueAtTime(peakGain * 0.88, now + Math.max(0.35, duration * 0.65));
    mixGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    var warmthLp = ctx.createBiquadFilter();
    warmthLp.type = 'lowpass';
    warmthLp.frequency.setValueAtTime(2400 + tension * 800, now);
    warmthLp.Q.setValueAtTime(0.7, now);
    mixGain.connect(warmthLp);
    warmthLp.connect(bus);

    // Three crowd voice formant bands with slight LFO modulation for organic chatter
    var bands = [
      { freq: 290, q: 2.2, gain: 0.72, rate: 4.8 },
      { freq: 640, q: 2.6, gain: 0.62, rate: 6.4 },
      { freq: 1220, q: 2.8, gain: 0.36, rate: 7.9 }
    ];

    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      var src = ctx.createBufferSource();
      src.buffer = _pinkNoiseBuffer;
      src.loop = true;

      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(b.freq * (1 + tension * 0.08), now);
      bp.Q.setValueAtTime(b.q, now);

      var bandGain = ctx.createGain();
      bandGain.gain.setValueAtTime(b.gain, now);

      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(b.rate + Math.random() * 1.1, now);
      var lfoDepth = ctx.createGain();
      lfoDepth.gain.setValueAtTime(b.gain * 0.28, now);
      lfo.connect(lfoDepth);
      lfoDepth.connect(bandGain.gain);

      src.connect(bp);
      bp.connect(bandGain);
      bandGain.connect(mixGain);

      var offset = Math.random() * 2.0;
      src.start(now, offset);
      src.stop(now + duration + 0.05);
      lfo.start(now);
      lfo.stop(now + duration + 0.05);

      registerSource(src, Math.ceil((duration + 0.25) * 1000));
      registerSource(lfo, Math.ceil((duration + 0.25) * 1000));
    }

    registerSource(mixGain, Math.ceil((duration + 0.3) * 1000));
    return true;
  }

  function playApplause(opts) {
    opts = opts || {};
    if (!canPlay('applause', opts.cooldownMs || 450)) return false;
    var ctx = getAudioContext();
    if (!ctx) return false;
    var bus = ensureMasterBus(ctx);
    ensureNoiseBuffers(ctx);

    var now = ctx.currentTime;
    var duration = Math.max(0.9, Math.min(5.5, (opts.durationMs || 2400) / 1000));
    var intensity = Math.max(0.25, Math.min(1.25, typeof opts.intensity === 'number' ? opts.intensity : 0.78));

    // Layer 1: Wide audience applause wash (mid-high filtered noise swell)
    var washGain = ctx.createGain();
    var washPeak = 0.22 * intensity;
    washGain.gain.setValueAtTime(0.0001, now);
    washGain.gain.linearRampToValueAtTime(washPeak, now + 0.18);
    washGain.gain.setValueAtTime(washPeak * 0.92, now + Math.max(0.25, duration * 0.48));
    washGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    var washHp = ctx.createBiquadFilter();
    washHp.type = 'highpass';
    washHp.frequency.setValueAtTime(560, now);

    var washBp = ctx.createBiquadFilter();
    washBp.type = 'bandpass';
    washBp.frequency.setValueAtTime(1750, now);
    washBp.Q.setValueAtTime(0.75, now);

    var washSrc = ctx.createBufferSource();
    washSrc.buffer = _pinkNoiseBuffer;
    washSrc.loop = true;
    washSrc.connect(washHp);
    washHp.connect(washBp);
    washBp.connect(washGain);
    washGain.connect(bus);
    washSrc.start(now, Math.random() * 1.6);
    washSrc.stop(now + duration + 0.05);
    registerSource(washSrc, Math.ceil((duration + 0.25) * 1000));
    registerSource(washGain, Math.ceil((duration + 0.25) * 1000));

    // Layer 2: Stochastic overlapping hand-clap transients across stereo field
    var isLiteAud = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
    var clapCount = isLiteAud
      ? Math.min(24, Math.max(10, Math.round(duration * 9 * intensity)))
      : Math.min(64, Math.max(18, Math.round(duration * 16 * intensity)));
    for (var i = 0; i < clapCount; i++) {
      var progress = i / clapCount;
      // Denser in the swell peak, tapering off smoothly in the tail
      var tOffset = progress * (duration * 0.86) + (Math.random() * 0.06);
      var envFactor = progress < 0.15
        ? (0.45 + (progress / 0.15) * 0.55)
        : (progress > 0.6 ? Math.max(0.15, 1 - ((progress - 0.6) / 0.4) * 0.82) : 1.0);

      var clapSrc = ctx.createBufferSource();
      clapSrc.buffer = _whiteNoiseBuffer;
      var clapBp = ctx.createBiquadFilter();
      clapBp.type = 'bandpass';
      clapBp.frequency.setValueAtTime(950 + Math.random() * 1950, now + tOffset);
      clapBp.Q.setValueAtTime(1.4 + Math.random() * 1.8, now + tOffset);

      var clapEnv = ctx.createGain();
      var amp = (0.045 + Math.random() * 0.065) * intensity * envFactor;
      clapEnv.gain.setValueAtTime(0.0001, now + tOffset);
      clapEnv.gain.linearRampToValueAtTime(amp, now + tOffset + 0.003);
      clapEnv.gain.exponentialRampToValueAtTime(0.0001, now + tOffset + 0.022 + Math.random() * 0.018);

      if (typeof ctx.createStereoPanner === 'function') {
        var panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime((Math.random() * 1.7) - 0.85, now + tOffset);
        clapSrc.connect(clapBp);
        clapBp.connect(clapEnv);
        clapEnv.connect(panner);
        panner.connect(bus);
      } else {
        clapSrc.connect(clapBp);
        clapBp.connect(clapEnv);
        clapEnv.connect(bus);
      }

      clapSrc.start(now + tOffset, Math.random() * 1.4, 0.05);
      registerSource(clapSrc, Math.ceil((tOffset + 0.1) * 1000));
    }

    return true;
  }

  function playGasp(opts) {
    opts = opts || {};
    if (!canPlay('gasp', opts.cooldownMs || 450)) return false;
    var ctx = getAudioContext();
    if (!ctx) return false;
    var bus = ensureMasterBus(ctx);
    ensureNoiseBuffers(ctx);

    var now = ctx.currentTime;
    var intensity = Math.max(0.3, Math.min(1.25, typeof opts.intensity === 'number' ? opts.intensity : 0.82));
    var totalDur = 1.05;

    // Sharp collective intake breath with rising "ooh/ahh" vocal formant sweep
    var gaspGain = ctx.createGain();
    var peak = 0.34 * intensity;
    gaspGain.gain.setValueAtTime(0.0001, now);
    gaspGain.gain.linearRampToValueAtTime(peak, now + 0.14);
    gaspGain.gain.exponentialRampToValueAtTime(peak * 0.38, now + 0.42);
    gaspGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);
    gaspGain.connect(lp);
    lp.connect(bus);

    var formants = [
      { startFreq: 380, endFreq: 860, q: 3.1, gain: 0.78 },
      { startFreq: 1120, endFreq: 1780, q: 2.6, gain: 0.56 }
    ];

    for (var i = 0; i < formants.length; i++) {
      var f = formants[i];
      var src = ctx.createBufferSource();
      src.buffer = _pinkNoiseBuffer;
      src.loop = true;

      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f.startFreq, now);
      bp.frequency.exponentialRampToValueAtTime(f.endFreq, now + 0.22);
      bp.Q.setValueAtTime(f.q, now);

      var fg = ctx.createGain();
      fg.gain.setValueAtTime(f.gain, now);

      src.connect(bp);
      bp.connect(fg);
      fg.connect(gaspGain);

      src.start(now, Math.random() * 1.8);
      src.stop(now + totalDur + 0.05);
      registerSource(src, Math.ceil((totalDur + 0.25) * 1000));
    }

    registerSource(gaspGain, Math.ceil((totalDur + 0.25) * 1000));

    // Brief hushed crowd murmur immediately following the shock intake
    var followTimer = setTimeout(function() {
      var fIdx = _activeTimers.indexOf(followTimer);
      if (fIdx !== -1) _activeTimers.splice(fIdx, 1);
      playMurmur({ durationMs: 1150, intensity: 0.42 * intensity, tension: 0.65, cooldownMs: 100 });
    }, 260);
    _activeTimers.push(followTimer);
    return true;
  }

  function stopAll() {
    while (_activeTimers.length > 0) {
      clearTimeout(_activeTimers.pop());
    }
    while (_activeSources.length > 0) {
      var node = _activeSources.pop();
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch (e) {}
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch (e) {}
    }
  }

  function syncMuteAndVolume() {
    var target = getTargetMasterGain();
    if (_masterBus && _masterBus.context) {
      try {
        _masterBus.gain.setValueAtTime(target, _masterBus.context.currentTime);
      } catch (e) {}
    }
    if (target <= 0.001) {
      stopAll();
    }
  }

  function playReaction(type, opts) {
    if (type === 'applause') return playApplause(opts);
    if (type === 'gasp') return playGasp(opts);
    return playMurmur(opts);
  }

  window.AudienceAudio = {
    isEnabled: function() {
      return getTargetMasterGain() > 0.001;
    },
    setEnabled: function(enabled) {
      var flag = !!enabled;
      if (window.GameVariables) {
        window.GameVariables.AudienceReactionsEnabled = flag;
      }
      if (!flag) {
        stopAll();
      }
      if (typeof window.saveStudioSettings === 'function') {
        window.saveStudioSettings();
      }
      if (typeof window.syncStudioSettingsUI === 'function') {
        window.syncStudioSettingsUI();
      }
    },
    playMurmur: playMurmur,
    playApplause: playApplause,
    playGasp: playGasp,
    playReaction: playReaction,
    syncMuteAndVolume: syncMuteAndVolume,
    stopAll: stopAll
  };
})();
