/* ============================================================================
   CameraControl.js — Static studio framing (no camera depth zoom or parallax)
   Keeps non-motion outcome & Lights-Down lighting overlay hooks intact.
   ============================================================================ */
(function(global) {
  'use strict';

  var dipTimer = null;

  function getBackdrop() {
    return document.getElementById('studioStageBackdrop');
  }

  function resetCameraTransform() {
    var backdrop = getBackdrop();
    if (!backdrop) return;
    backdrop.style.removeProperty('--cam-scale');
    backdrop.style.removeProperty('--cam-x');
    backdrop.style.removeProperty('--cam-y');
    backdrop.style.removeProperty('--cam-px');
    backdrop.style.removeProperty('--cam-py');
    backdrop.style.removeProperty('--cam-dur');
    backdrop.removeAttribute('data-camera-shot');
    backdrop.classList.remove('is-cam-shake');
  }

  function triggerLightsDownDip() {
    var backdrop = getBackdrop();
    if (!backdrop) return;
    var lite = document.documentElement && document.documentElement.getAttribute('data-perf-mode') === 'lite';
    if (lite) return;
    backdrop.classList.remove('is-lights-down-dip');
    void backdrop.offsetWidth;
    backdrop.classList.add('is-lights-down-dip');
    clearTimeout(dipTimer);
    dipTimer = setTimeout(function() {
      backdrop.classList.remove('is-lights-down-dip');
    }, 1150);
  }

  function triggerOutcomePulse(kind) {
    var backdrop = getBackdrop();
    if (!backdrop) return;
    backdrop.classList.remove('is-outcome-hit-win', 'is-outcome-hit-grand', 'is-outcome-hit-wrong');
    var lite = document.documentElement && document.documentElement.getAttribute('data-perf-mode') === 'lite';
    if (lite) return;
    void backdrop.offsetWidth;
    if (kind === 'grand') {
      backdrop.classList.add('is-outcome-hit-grand');
    } else if (kind === 'win') {
      backdrop.classList.add('is-outcome-hit-win');
    } else if (kind === 'wrong') {
      backdrop.classList.add('is-outcome-hit-wrong');
    }
  }

  global.StudioCamera = {
    setShot: resetCameraTransform,
    syncFromPhase: resetCameraTransform,
    triggerShake: function() {},
    triggerLightsDownDip: triggerLightsDownDip,
    triggerOutcomePulse: triggerOutcomePulse,
    getCurrentShot: function() { return 'static'; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', resetCameraTransform);
  } else {
    resetCameraTransform();
  }
})(window);