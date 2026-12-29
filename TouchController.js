/**
 * TouchController.js
 * Unified Touch Mode, Virtual Touch Cursor, Tap Ripples, Stage Gestures,
 * and Adaptive On-Stage Touch Action Bar.
 *
 * Works seamlessly alongside Mouse clicking and Keyboard controls at all times.
 */
(function (window, document) {
	'use strict';

	var TOUCH_MODE_KEY = 'wwtbam_touch_mode';
	var TOUCH_CURSOR_KEY = 'wwtbam_touch_cursor';
	var TOUCH_BAR_KEY = 'wwtbam_touch_bar';
	var TOUCH_BAR_COLLAPSED_KEY = 'wwtbam_touch_bar_collapsed';

	var INTERACTIVE_SELECTOR = [
		'button',
		'a',
		'input[type="range"]',
		'input[type="checkbox"]',
		'input[type="radio"]',
		'input[type="color"]',
		'label',
		'[role="button"]',
		'.leftAnswerDiv',
		'.rightAnswerDiv',
		'.questionStrapDiv',
		'.winStrapDiv',
		'.lifelineStrapHolderDiv',
		'.lifelineTreeHolderDiv',
		'.shuffle-pool-chip',
		'.studio-light-card',
		'.hcp-header',
		'.hcp-neon-swatch',
		'.sq-tpm-input-strap',
		'.touch-action-btn',
		'.home-cta-primary',
		'.home-cta-secondary',
		'.home-row-btn',
		'.home-util-btn',
		'.moneyTreeCloseBtn',
		'#soundEnableHint'
	].join(',');

	var NATIVE_TEXT_SELECTOR = 'input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="button"]):not([type="submit"]), textarea, select, [contenteditable="true"]';

	var state = {
		modeSetting: 'auto', // 'auto' | 'on' | 'off'
		cursorEnabled: true,
		barEnabled: true,
		barCollapsed: false,
		lastInput: 'mouse',
		autoDetectedTouch: false,
		seenTouchEvent: false,
		initialized: false,
		pointerX: -200,
		pointerY: -200,
		cursorVisible: false,
		cursorHover: false,
		cursorDown: false,
		cursorInNativeInput: false,
		rafPending: false,
		swipeStart: null,
		lastStageTap: null,
		lastTouchNextAt: 0,
		longPressTimer: null,
		longPressStart: null,
		longPressTriggered: false,
		suppressNextClickUntil: 0,
		redirectingAnswerClick: false,
		multiTouchMax: 0,
		multiTouchStartT: 0,
		multiTouchStartPts: null,
		multiTouchMoved: false
	};

	var cursorEl = null;
	var rippleLayerEl = null;
	var ripplePool = [];
	var rippleIdx = 0;
	var touchBarEl = null;
	var touchBarTimer = null;
	var gestureBadgeEl = null;
	var gestureBadgeTimer = null;
	var activePressEl = null;
	var activePressTimer = null;

	function safeReadStorage(key) {
		try {
			return window.localStorage ? window.localStorage.getItem(key) : null;
		} catch (e) {
			return null;
		}
	}

	function safeWriteStorage(key, val) {
		try {
			if (window.localStorage) window.localStorage.setItem(key, String(val));
		} catch (e) {}
	}

	function detectTouchHardware() {
		try {
			var nav = window.navigator || {};
			var hasPoints = Number(nav.maxTouchPoints || nav.msMaxTouchPoints || 0) > 0;
			var hasOntouch = ('ontouchstart' in window);
			var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
			var anyCoarse = !!(window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches);
			return !!(hasPoints || hasOntouch || coarse || anyCoarse || state.seenTouchEvent);
		} catch (e) {
			return false;
		}
	}

	function prefersReducedMotion() {
		try {
			return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
		} catch (e) {
			return false;
		}
	}

	function normalizeTouchMode(val) {
		var s = String(val || 'auto').toLowerCase();
		return (s === 'on' || s === 'off') ? s : 'auto';
	}

	function isTouchModeActive() {
		if (state.modeSetting === 'on') return true;
		if (state.modeSetting === 'off') return false;
		return state.autoDetectedTouch || state.seenTouchEvent;
	}

	function isCursorActive() {
		return isTouchModeActive() && state.cursorEnabled;
	}

	function isBarShouldShow() {
		if (!isTouchModeActive() || !state.barEnabled) return false;
		var welcome = document.getElementById('stageWelcomeOverlay');
		if (welcome && welcome.style.display !== 'none') {
			var styleDisp = window.getComputedStyle ? window.getComputedStyle(welcome).display : welcome.style.display;
			var isDismissed = false;
			if (window.jQuery) {
				isDismissed = !!window.jQuery(welcome).data('dismissed');
			}
			if (styleDisp !== 'none' && !isDismissed) return false;
		}
		var hostPanel = document.getElementById('hostControlPanel');
		if (hostPanel && !hostPanel.classList.contains('minimized')) return false;
		var openModals = [
			'gameHistoryModal',
			'customQuestionImporterModal',
			'soloEndSummaryModal',
			'lifetimeStatsModal',
			'randomQuestionModal',
			'studioLightPickerModal',
			'keyboardHelpModal',
			'pictureZoomModal',
			'remixStudioModal',
			'shuffleAiExpandModal'
		];
		for (var m = 0; m < openModals.length; m++) {
			var modalEl = document.getElementById(openModals[m]);
			if (!modalEl) continue;
			if (modalEl.classList && modalEl.classList.contains('is-open')) return false;
			if (modalEl.style && modalEl.style.display && modalEl.style.display !== 'none') return false;
		}
		return true;
	}

	function loadInitialPreferences() {
		var mode = safeReadStorage(TOUCH_MODE_KEY);
		var cur = safeReadStorage(TOUCH_CURSOR_KEY);
		var bar = safeReadStorage(TOUCH_BAR_KEY);
		var col = safeReadStorage(TOUCH_BAR_COLLAPSED_KEY);

		try {
			var raw = safeReadStorage('wwtbam_studio_settings_v1');
			if (raw) {
				var parsed = JSON.parse(raw);
				if (parsed && typeof parsed === 'object') {
					if (!mode && parsed.touchMode) mode = parsed.touchMode;
					if (cur === null && typeof parsed.touchCursorEnabled === 'boolean') cur = parsed.touchCursorEnabled ? '1' : '0';
					if (bar === null && typeof parsed.touchBarEnabled === 'boolean') bar = parsed.touchBarEnabled ? '1' : '0';
				}
			}
		} catch (e) {}

		state.modeSetting = normalizeTouchMode(mode || 'auto');
		state.cursorEnabled = (cur === null) ? true : (cur !== '0' && cur !== 'false');
		state.barEnabled = (bar === null) ? true : (bar !== '0' && bar !== 'false');
		state.barCollapsed = (col === '1' || col === 'true');
		state.autoDetectedTouch = detectTouchHardware();
	}

	function syncVariables() {
		var gv = window.GameVariables;
		if (!gv) return;
		gv.TouchModeSetting = state.modeSetting;
		gv.TouchModeActive = isTouchModeActive();
		gv.TouchCursorEnabled = state.cursorEnabled;
		gv.TouchBarEnabled = state.barEnabled;
	}

	function applyDOMAttributes() {
		var root = document.documentElement;
		if (!root) return;
		var active = isTouchModeActive();
		var curOn = isCursorActive();
		root.setAttribute('data-touch-setting', state.modeSetting);
		root.setAttribute('data-touch-mode', active ? 'on' : 'off');
		root.setAttribute('data-touch-cursor', curOn ? 'on' : 'off');
		root.setAttribute('data-last-input', state.lastInput);
		root.setAttribute('data-touch-bar-collapsed', state.barCollapsed ? 'true' : 'false');
		if (!curOn) {
			state.cursorVisible = false;
			if (cursorEl) cursorEl.classList.remove('is-visible', 'is-hover', 'is-down');
		}
		syncVariables();
		syncTouchBarVisibility();
		syncUI();
	}

	function syncUI() {
		var active = isTouchModeActive();
		var sel = document.getElementById('hostTouchModeSelect');
		if (sel && sel.value !== state.modeSetting) sel.value = state.modeSetting;

		var cbCur = document.getElementById('hostTouchCursorToggle');
		if (cbCur) cbCur.checked = !!state.cursorEnabled;

		var cbBar = document.getElementById('hostTouchBarToggle');
		if (cbBar) cbBar.checked = !!state.barEnabled;

		var topBtn = document.getElementById('btnTopTouchMode');
		if (topBtn) {
			topBtn.classList.toggle('is-active', active);
			topBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
			topBtn.title = active
				? 'Touch Mode ON (Mouse + Finger + Keyboard) — Click to switch off'
				: 'Touch Mode OFF — Click to enable Touch Mode & Touch Cursor';
			var lbl = topBtn.querySelector('.touch-btn-label');
			if (lbl) lbl.textContent = active ? 'Touch: On' : 'Touch';
		}

		var mobBtn = document.getElementById('btnMobileTouchMode');
		if (mobBtn) {
			mobBtn.classList.toggle('is-active', active);
			mobBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
		}

		if (typeof window.syncStudioSettingsUI === 'function') {
			var statusBadge = document.getElementById('hostTouchStatusBadge');
			if (statusBadge) {
				statusBadge.textContent = state.modeSetting === 'auto'
					? ('Auto (' + (active ? 'On' : 'Off') + ')')
					: (active ? 'Forced On' : 'Off');
			}
		}
	}

	/* ------------------------------------------------------------------
	 * Virtual Touch Cursor & Ripple Pool
	 * ------------------------------------------------------------------ */
	function ensureCursorAndRipples() {
		if (!document.body) return;
		if (!rippleLayerEl) {
			rippleLayerEl = document.createElement('div');
			rippleLayerEl.id = 'touchRippleLayer';
			rippleLayerEl.setAttribute('aria-hidden', 'true');
			ripplePool = [];
			for (var i = 0; i < 6; i++) {
				var r = document.createElement('span');
				r.className = 'touch-ripple-ring';
				rippleLayerEl.appendChild(r);
				ripplePool.push(r);
			}
			document.body.appendChild(rippleLayerEl);
		}
		if (!cursorEl) {
			cursorEl = document.createElement('div');
			cursorEl.id = 'touchVirtualCursor';
			cursorEl.setAttribute('aria-hidden', 'true');
			cursorEl.innerHTML = '<span class="touch-cursor-core"></span>';
			document.body.appendChild(cursorEl);
		}
	}

	function scheduleCursorRender() {
		if (state.rafPending || !cursorEl) return;
		state.rafPending = true;
		var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 16); };
		raf(function () {
			state.rafPending = false;
			if (!cursorEl) return;
			var show = isCursorActive() && state.cursorVisible && !state.cursorInNativeInput && state.lastInput !== 'touch';
			cursorEl.classList.toggle('is-visible', show);
			cursorEl.classList.toggle('is-hover', show && state.cursorHover);
			cursorEl.classList.toggle('is-down', show && state.cursorDown);
			if (show) {
				cursorEl.style.transform = 'translate3d(' + state.pointerX.toFixed(1) + 'px,' + state.pointerY.toFixed(1) + 'px,0)';
			}
		});
	}

	function spawnRipple(x, y, opts) {
		if (!rippleLayerEl || !ripplePool.length || prefersReducedMotion()) return;
		if (!isTouchModeActive() && !(opts && opts.force)) return;
		var el = ripplePool[rippleIdx % ripplePool.length];
		rippleIdx++;
		el.classList.remove('is-bursting', 'is-accent', 'is-finger');
		el.style.left = Math.round(x) + 'px';
		el.style.top = Math.round(y) + 'px';
		if (opts && opts.accent) el.classList.add('is-accent');
		if (opts && opts.finger) el.classList.add('is-finger');
		void el.offsetWidth;
		el.classList.add('is-bursting');
	}

	function isInteractiveTarget(target) {
		if (!target || !target.closest) return false;
		var el = target.closest(INTERACTIVE_SELECTOR);
		if (!el) return false;
		if (el.disabled) return false;
		var pe = el.style && el.style.pointerEvents;
		if (pe === 'none') return false;
		return true;
	}

	function isNativeTextTarget(target) {
		if (!target || !target.closest) return false;
		return !!target.closest(NATIVE_TEXT_SELECTOR);
	}

	function ensureGestureBadge() {
		if (gestureBadgeEl || !document.body) return;
		gestureBadgeEl = document.createElement('div');
		gestureBadgeEl.id = 'touchGestureBadge';
		gestureBadgeEl.setAttribute('aria-live', 'polite');
		gestureBadgeEl.setAttribute('aria-hidden', 'true');
		document.body.appendChild(gestureBadgeEl);
	}

	function showGestureFeedback(text) {
		if (!text) return;
		ensureGestureBadge();
		if (!gestureBadgeEl) return;
		gestureBadgeEl.textContent = text;
		gestureBadgeEl.classList.add('is-visible');
		clearTimeout(gestureBadgeTimer);
		gestureBadgeTimer = setTimeout(function () {
			if (gestureBadgeEl) gestureBadgeEl.classList.remove('is-visible');
		}, 950);
	}

	function isBlockedByOverlayOrChrome(target) {
		if (target && target.closest) {
			if (target.closest('button, a, input, select, textarea, label, #topAppBar, #hostControlPanel, #touchActionBar, .custom-modal-overlay, #stageWelcomeOverlay, #studioLightPickerModal, #customQuestionImporterModal, .tourney-stage-hud, .shuffle-pool-board, .lifeLinesLeftStrapDiv, .moneyTreeDiv, .ataGraphDiv, .pafClockDiv')) {
				return true;
			}
		}
		var welcome = document.getElementById('stageWelcomeOverlay');
		if (welcome && window.getComputedStyle(welcome).display !== 'none') return true;
		var openModals = [
			'gameHistoryModal',
			'customQuestionImporterModal',
			'soloEndSummaryModal',
			'lifetimeStatsModal',
			'randomQuestionModal',
			'studioLightPickerModal',
			'keyboardHelpModal',
			'pictureZoomModal',
			'remixStudioModal',
			'shuffleAiExpandModal'
		];
		for (var m = 0; m < openModals.length; m++) {
			var el = document.getElementById(openModals[m]);
			if (!el) continue;
			if (el.classList && el.classList.contains('is-open')) return true;
			if (el.style && el.style.display && el.style.display !== 'none') return true;
		}
		return false;
	}

	/**
	 * Resolves exact full-lozenge hit target (#answerA..#answerD) using real rendered strap rects,
	 * fixing the 59px center overlap between left/right transparent PNG padding and the 11px vertical
	 * row padding between A/B and C/D.
	 */
	function resolveAnswerLozengeFromPoint(clientX, clientY, target) {
		if (target && isBlockedByOverlayOrChrome(target)) return null;
		var gv = window.GameVariables || {};
		if (gv.IsMoneyTreeShowing) return null;
		var stage = document.querySelector('.stageContainerDiv');
		if (stage && stage.classList.contains('is-money-tree-open')) return null;

		var straps = document.querySelectorAll('.answerGroupADiv .answerStrapDiv, .answerGroupBDiv .answerStrapDiv');
		if (!straps || !straps.length) return null;

		var best = null;
		var bestDistY = Infinity;

		for (var i = 0; i < straps.length; i++) {
			var strap = straps[i];
			var cs = window.getComputedStyle ? window.getComputedStyle(strap) : null;
			if (cs && (parseFloat(cs.opacity) < 0.05 || cs.visibility === 'hidden' || cs.display === 'none')) {
				continue;
			}
			var rect = strap.getBoundingClientRect();
			if (!rect || rect.width <= 0 || rect.height <= 0) continue;

			// Use the painted bevel vertical band (0.06..0.90 of 96px) so rows A/B and C/D never steal taps
			var bandTop = rect.top + rect.height * 0.06;
			var bandBottom = rect.top + rect.height * 0.90;
			if (clientY < bandTop || clientY > bandBottom) continue;

			var relX = (clientX - rect.left) / rect.width;
			if (relX < 0.074 || relX > 0.926) continue;

			var isLeft = relX < 0.5;
			var opt = strap.querySelector(isLeft ? '.leftAnswerDiv' : '.rightAnswerDiv');
			if (!opt) continue;
			if (opt.classList.contains('is-ff-eliminated')) continue;
			if (opt.style && opt.style.pointerEvents === 'none') continue;
			var optCs = window.getComputedStyle ? window.getComputedStyle(opt) : null;
			if (optCs && (parseFloat(optCs.opacity) < 0.05 || optCs.visibility === 'hidden' || optCs.display === 'none')) {
				continue;
			}

			var distY = Math.abs(clientY - (rect.top + rect.height * 0.48));
			if (distY < bestDistY) {
				bestDistY = distY;
				best = opt;
			}
		}
		return best;
	}

	function triggerPressFeedback(target, explicitEl) {
		var pressEl = explicitEl || (target && target.closest ? target.closest('.leftAnswerDiv, .rightAnswerDiv, .questionStrapDiv, .winStrapDiv, .lifelineStrapHolderDiv, .lifelineTreeHolderDiv, .shuffle-pool-chip, .touch-action-btn, .sq-tpm-input-strap') : null);
		if (!pressEl) return;
		if (activePressEl && activePressEl !== pressEl) {
			activePressEl.classList.remove('is-touch-pressed');
		}
		activePressEl = pressEl;
		pressEl.classList.add('is-touch-pressed');
		clearTimeout(activePressTimer);
		activePressTimer = setTimeout(function () {
			if (activePressEl) activePressEl.classList.remove('is-touch-pressed');
			activePressEl = null;
		}, 190);
	}

	/* ------------------------------------------------------------------
	 * On-Stage Touch Action Bar
	 * ------------------------------------------------------------------ */
	function ensureTouchActionBar() {
		if (touchBarEl || !document.body) return;
		touchBarEl = document.createElement('div');
		touchBarEl.id = 'touchActionBar';
		touchBarEl.setAttribute('role', 'toolbar');
		touchBarEl.setAttribute('aria-label', 'Touch Controls');
		touchBarEl.innerHTML = [
			'<button type="button" class="touch-action-btn touch-bar-collapse" id="tabCollapseBtn" title="Hide or show touch controls" aria-label="Toggle Touch Bar">▾</button>',
			'<div class="touch-bar-inner" id="tabInnerGroup">',
				'<button type="button" class="touch-action-btn touch-btn-menu" id="tabMenuBtn" title="Main Menu">Menu</button>',
				'<button type="button" class="touch-action-btn" id="tabTreeBtn" title="Toggle Money Tree (Swipe Left)">Tree</button>',
				'<button type="button" class="touch-action-btn" id="tabLevelStrapBtn" title="Money & Category Lozenge (Swipe Right)">M+C</button>',
				'<button type="button" class="touch-action-btn" id="tabLifeToggleBtn" title="Show/Hide Lifelines (Swipe Up/Down)">LL</button>',
				'<span class="touch-bar-sep" id="tabSepLife" aria-hidden="true"></span>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tab5050Btn" title="50:50 Lifeline">50:50</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabPafBtn" title="Phone A Friend">Phone</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabAtaBtn" title="Ask The Audience">Audience</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabStqBtn" title="Switch The Question">Switch</button>',
				'<button type="button" class="touch-action-btn touch-btn-life touch-btn-jump" id="tabJumpBtn" title="Jump The Question" style="display:none;">Jump</button>',
				'<button type="button" class="touch-action-btn touch-btn-super" id="tabBuzzerBtn" title="2x Superpower Buzzer" style="display:none;">2x</button>',
				'<button type="button" class="touch-action-btn touch-btn-warn" id="tabUndoLockBtn" title="Undo Locked Answer (Long-press locked option)" style="display:none;">Undo Lock</button>',
				'<button type="button" class="touch-action-btn touch-btn-warn" id="tabUndoLlBtn" title="Undo Last Lifeline" style="display:none;">Undo LL</button>',
				'<span class="touch-bar-sep" id="tabSepUtil" aria-hidden="true"></span>',
				'<button type="button" class="touch-action-btn" id="tabTimerBtn" title="Pause or Resume Timer (2-finger tap)">Timer</button>',
				'<button type="button" class="touch-action-btn touch-btn-walk" id="tabWalkBtn" title="Total Winnings / Walk Away">Walk</button>',
				'<button type="button" class="touch-action-btn touch-btn-deck" id="tabDeckBtn" title="Open Control Deck (3-finger tap)">Deck</button>',
				'<button type="button" class="touch-action-btn touch-btn-next" id="tabNextBtn" title="Reveal / Next Step (Double-tap stage)">Next →</button>',
			'</div>'
		].join('');
		document.body.appendChild(touchBarEl);

		bindTouchBarButtons();
	}

	function triggerKey(keyCode) {
		if (typeof window.pressKey === 'function') {
			window.pressKey(keyCode);
		} else if (window.jQuery) {
			window.jQuery(document).trigger(window.jQuery.Event('keydown', { keyCode: keyCode, fromControlDeck: true }));
		}
	}

	function toggleMoneyCategoryStrap() {
		var gv = window.GameVariables || {};
		if (!gv.QuestionInProgress) return false;
		if (gv.IsLevelStrapShowing) {
			if (typeof window.hideLevelStrap === 'function') window.hideLevelStrap();
			gv.IsLevelStrapShowing = false;
			showGestureFeedback('Money & Category Hidden');
		} else {
			if (typeof window.showLevelStrap === 'function') window.showLevelStrap();
			gv.IsLevelStrapShowing = true;
			showGestureFeedback('Money & Category');
		}
		return true;
	}

	function setLifelineStrapVisible(shouldShow) {
		var gv = window.GameVariables || {};
		if (shouldShow) {
			if (!gv.QuestionInProgress) return false;
			if (!gv.IsLifeLineStrapShowing) {
				if (typeof window.slideLifeLineStrapIn === 'function') window.slideLifeLineStrapIn();
				gv.IsLifeLineStrapShowing = true;
			}
			showGestureFeedback('Lifelines Shown');
			return true;
		} else {
			if (gv.IsLifeLineStrapShowing) {
				if (typeof window.slideLifeLineStrapOut === 'function') window.slideLifeLineStrapOut();
				gv.IsLifeLineStrapShowing = false;
				showGestureFeedback('Lifelines Hidden');
				return true;
			}
			return false;
		}
	}

	function triggerNextAction() {
		if (window.GameVariables && window.GameVariables.IsSuperQuestionOpen) {
			var sqInput = document.getElementById('sqAnswerInput');
			if (sqInput && sqInput.style.display !== 'none' && !window.GameVariables.SuperQuestionLocked && typeof window.lockInSuperQuestionAnswer === 'function') {
				window.lockInSuperQuestionAnswer();
				return true;
			}
			if (typeof window.advanceSuperQuestionStep === 'function') {
				window.advanceSuperQuestionStep();
				return true;
			}
		}
		if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
			window.ShuffleEngine.advanceStep();
			return true;
		} else if (window.TournamentEngine && window.TournamentEngine.isActive) {
			window.TournamentEngine.advanceStageStep();
			return true;
		} else if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
			if (window.RapidFireEngine.roundOver) {
				window.RapidFireEngine.startRapidFireGame();
				return true;
			}
			return false;
		} else {
			triggerKey(39);
			return true;
		}
	}

	function toggleHostDeckFromGesture() {
		if (typeof window.setHostDeckOpen === 'function') {
			var panel = document.getElementById('hostControlPanel');
			var isClosed = !panel || panel.classList.contains('minimized');
			window.setHostDeckOpen(isClosed);
			showGestureFeedback(isClosed ? 'Control Deck Open' : 'Control Deck Closed');
			return true;
		}
		return false;
	}

	function bindTouchBarButtons() {
		var bind = function (id, fn) {
			var el = document.getElementById(id);
			if (!el) return;
			el.addEventListener('click', function (e) {
				e.stopPropagation();
				fn();
				setTimeout(refreshTouchBarState, 60);
			});
		};

		bind('tabCollapseBtn', function () {
			state.barCollapsed = !state.barCollapsed;
			safeWriteStorage(TOUCH_BAR_COLLAPSED_KEY, state.barCollapsed ? '1' : '0');
			applyDOMAttributes();
		});
		bind('tabMenuBtn', function () {
			if (typeof window.showMainMenu === 'function') window.showMainMenu();
		});
		bind('tabTreeBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
				window.ShuffleEngine.toggleMoneyTree();
			} else if (typeof window.toggleMoneyTreeDisplay === 'function') {
				window.toggleMoneyTreeDisplay();
			} else {
				triggerKey(37);
			}
		});
		bind('tabLevelStrapBtn', function () {
			toggleMoneyCategoryStrap();
		});
		bind('tabLifeToggleBtn', function () {
			var gv = window.GameVariables || {};
			if (!gv.QuestionInProgress) return;
			setLifelineStrapVisible(!gv.IsLifeLineStrapShowing);
		});
		bind('tab5050Btn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) return;
			triggerKey(70);
		});
		bind('tabPafBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) return;
			triggerKey(80);
		});
		bind('tabAtaBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
				window.ShuffleEngine.useATA();
			} else {
				triggerKey(65);
			}
		});
		bind('tabStqBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) return;
			triggerKey(83);
		});
		bind('tabJumpBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
				window.ShuffleEngine.useJump();
			}
		});
		bind('tabBuzzerBtn', function () {
			if (typeof window.activateSuperpowerBuzzer === 'function') {
				window.activateSuperpowerBuzzer();
			} else {
				triggerKey(66);
			}
		});
		bind('tabUndoLockBtn', function () {
			if (typeof window.undoLockedAnswer === 'function') {
				window.undoLockedAnswer();
			} else {
				triggerKey(90);
			}
		});
		bind('tabUndoLlBtn', function () {
			if (typeof window.undoLastLifeline === 'function') {
				window.undoLastLifeline();
			}
		});
		bind('tabTimerBtn', function () {
			triggerKey(48);
		});
		bind('tabWalkBtn', function () {
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
				window.ShuffleEngine.requestWalkAway();
			} else {
				triggerKey(40);
			}
		});
		bind('tabDeckBtn', function () {
			toggleHostDeckFromGesture();
		});
		bind('tabNextBtn', function () {
			triggerNextAction();
		});
	}

	function setElDisplay(id, show) {
		var el = document.getElementById(id);
		if (el) el.style.display = show ? '' : 'none';
	}

	function refreshTouchBarState() {
		if (!touchBarEl) return;
		var show = isBarShouldShow();
		touchBarEl.classList.toggle('is-visible', show);
		touchBarEl.classList.toggle('is-collapsed', !!state.barCollapsed);

		var colBtn = document.getElementById('tabCollapseBtn');
		if (colBtn) {
			colBtn.textContent = state.barCollapsed ? 'Touch ▴' : '▾';
			colBtn.setAttribute('aria-expanded', state.barCollapsed ? 'false' : 'true');
		}
		if (!show) return;

		var gv = window.GameVariables || {};
		var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
		var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
		var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
		var isFFF = !!gv.IsPlayingFasestFinger;
		var isSQ = !!gv.IsSuperQuestionOpen;
		var isClassic = !isShuffle && !isTourney && !isRF && !isFFF && !isSQ;

		var showTree = isClassic || isShuffle;
		setElDisplay('tabTreeBtn', showTree);
		var showQInfo = isClassic && !!gv.QuestionInProgress;
		setElDisplay('tabLevelStrapBtn', showQInfo);
		setElDisplay('tabLifeToggleBtn', showQInfo);
		var lvlBtn = document.getElementById('tabLevelStrapBtn');
		if (lvlBtn) lvlBtn.classList.toggle('is-active', !!gv.IsLevelStrapShowing);
		var llBtn = document.getElementById('tabLifeToggleBtn');
		if (llBtn) llBtn.classList.toggle('is-active', !!gv.IsLifeLineStrapShowing);
		setElDisplay('tab5050Btn', isClassic);
		setElDisplay('tabPafBtn', isClassic);
		setElDisplay('tabAtaBtn', isClassic || isShuffle);
		setElDisplay('tabStqBtn', isClassic);
		setElDisplay('tabJumpBtn', isShuffle);
		var stqUnlockLvl = Number(gv.STQUnlockedLevel) || 11;
		var curLevel = Number(gv.QuestionLevel) || 1;
		var spUnlocked = isClassic && !!gv.IsSuperpowerUnlocked && !gv.IsSuperpowerConsumed && !gv.IsSuperpowerExpired && (curLevel >= 6 && curLevel <= 10);
		setElDisplay('tabBuzzerBtn', spUnlocked);
		var showUndoLock = isClassic && !!(gv.CurrentTargetAnswer && gv.CurrentTargetAnswer !== '' && gv.QuestionSequenceCounter === 7);
		setElDisplay('tabUndoLockBtn', showUndoLock);
		var showUndoLl = (isClassic || isShuffle) && !!(window.LifelineUndo && typeof window.LifelineUndo.canUndo === 'function' && window.LifelineUndo.canUndo());
		setElDisplay('tabUndoLlBtn', showUndoLl);
		setElDisplay('tabSepLife', isClassic || isShuffle);

		var cfgTimerSecs = (typeof window.getConfiguredTierTimerSeconds === 'function')
			? window.getConfiguredTierTimerSeconds(curLevel)
			: (curLevel < 11 ? 45 : 0);
		var showTimer = isClassic && !gv.IsNoTimerMode && !gv.IsSuperpowerActiveOnQuestion && cfgTimerSecs > 0;
		setElDisplay('tabTimerBtn', showTimer);
		var timerBtn = document.getElementById('tabTimerBtn');
		if (timerBtn && showTimer) {
			timerBtn.textContent = gv.TimerPaused ? 'Resume ▸' : 'Pause ‖';
			timerBtn.classList.toggle('is-paused', !!gv.TimerPaused);
		}
		setElDisplay('tabWalkBtn', isClassic || isShuffle);
		setElDisplay('tabSepUtil', showTimer || isClassic || isShuffle);

		var showNext = true;
		var nextLabel = 'Next →';
		if (isRF) {
			showNext = !!(window.RapidFireEngine && window.RapidFireEngine.roundOver);
			nextLabel = 'Replay ↻';
		} else if (isFFF) {
			nextLabel = (Number(gv.FastestFingerSequenceCounter) === 14) ? 'Start 20s' : 'Step →';
		} else if (isSQ) {
			var sqInput = document.getElementById('sqAnswerInput');
			if (sqInput && sqInput.style.display !== 'none' && !gv.SuperQuestionLocked) {
				nextLabel = 'Lock ✓';
			} else {
				nextLabel = 'Next →';
			}
		} else if (isClassic) {
			if (gv.IsMoneyTreeShowing) nextLabel = 'Hide Tree';
			else if (gv.QuestionSequenceCounter === 7 && gv.CurrentTargetAnswer) nextLabel = 'Reveal →';
			else if (gv.QuestionSequenceCounter === 2) nextLabel = 'Options →';
			else if (gv.QuestionSequenceCounter === 99) nextLabel = 'New?';
		}
		var nextBtn = document.getElementById('tabNextBtn');
		if (nextBtn) {
			nextBtn.style.display = showNext ? '' : 'none';
			nextBtn.textContent = nextLabel;
		}

		// Sync lifeline used & locked state accurately using real GameVariables / ShuffleEngine flags
		var setUsed = function (id, isUsed) {
			var btn = document.getElementById(id);
			if (!btn) return;
			btn.classList.toggle('is-used', !!isUsed);
			btn.disabled = !!isUsed;
		};
		if (isClassic) {
			setUsed('tab5050Btn', !!gv.IsFFLifeLineUsed);
			setUsed('tabPafBtn', !!gv.IsPAFLifeLineUsed);
			setUsed('tabAtaBtn', !!gv.IsATALifeLineUsed);
			var stqBtn = document.getElementById('tabStqBtn');
			if (stqBtn) {
				var stqUsed = !!gv.IsSTQLifeLineUsed;
				var stqLocked = !stqUsed && (curLevel < stqUnlockLvl);
				stqBtn.classList.toggle('is-used', stqUsed);
				stqBtn.classList.toggle('is-locked', stqLocked);
				stqBtn.disabled = stqUsed;
				stqBtn.textContent = stqLocked ? ('Switch Q' + stqUnlockLvl) : 'Switch';
				stqBtn.title = stqLocked
					? ('Unlocks after Question ' + (stqUnlockLvl - 1))
					: (stqUsed ? 'Switch The Question (Used)' : 'Switch The Question');
			}
		} else if (isShuffle) {
			var se = window.ShuffleEngine;
			setUsed('tabAtaBtn', !!(se && se.usedLifelines && se.usedLifelines.ata));
			setUsed('tabJumpBtn', !!(se && Number(se.jumpsRemaining) <= 0));
		}
	}

	function syncTouchBarVisibility() {
		if (!touchBarEl) return;
		refreshTouchBarState();
	}

	/* ------------------------------------------------------------------
	 * Unified Pointer & Swipe Listeners (Mouse + Touch + Pen)
	 * ------------------------------------------------------------------ */
	function canStartStageSwipe(target) {
		if (!target || !target.closest) return false;
		if (target.closest('button, a, input, select, textarea, label, #topAppBar, #hostControlPanel, #touchActionBar, .custom-modal-overlay, #stageWelcomeOverlay, #studioLightPickerModal, #customQuestionImporterModal, .tourney-stage-hud, .shuffle-pool-board, .leftAnswerDiv, .rightAnswerDiv, .questionStrapDiv, .winStrapDiv, .lifelineStrapHolderDiv, .lifelineTreeHolderDiv')) {
			return false;
		}
		var welcome = document.getElementById('stageWelcomeOverlay');
		if (welcome && window.getComputedStyle(welcome).display !== 'none') return false;
		return true;
	}

	function canDoubleTapNext(target, clientX, clientY) {
		if (!canStartStageSwipe(target)) return false;
		if (target && target.closest && target.closest('.moneyTreeDiv, .lifeLinesLeftStrapDiv, .ataGraphDiv, .pafClockDiv')) return false;
		if (resolveAnswerLozengeFromPoint(clientX, clientY, target)) return false;
		return true;
	}

	function clearLongPress() {
		if (state.longPressTimer) {
			clearTimeout(state.longPressTimer);
			state.longPressTimer = null;
		}
		state.longPressStart = null;
	}

	function handleStageSwipe(dx, dy, startedOnMoneyTree) {
		var gv = window.GameVariables || {};
		var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
		var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
		var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
		var absDx = Math.abs(dx);
		var absDy = Math.abs(dy);

		if (absDx >= absDy) {
			// Horizontal swipes
			if (dx < 0) {
				// Swipe Left -> Reveal Money Tree
				if (!isRF && !isTourney && !gv.IsPlayingFasestFinger && !gv.IsSuperQuestionOpen && !gv.IsMoneyTreeShowing) {
					if (isShuffle) window.ShuffleEngine.showMoneyTree();
					else if (typeof window.toggleMoneyTreeDisplay === 'function') window.toggleMoneyTreeDisplay();
					showGestureFeedback('Money Tree');
				}
			} else {
				// Swipe Right -> Close Money Tree if open, otherwise Money + Category lozenge
				if (gv.IsMoneyTreeShowing) {
					if (isShuffle) window.ShuffleEngine.hideMoneyTree();
					else if (typeof window.slideOutMoneyTree === 'function') window.slideOutMoneyTree();
					showGestureFeedback('Money Tree Closed');
				} else if (!startedOnMoneyTree && !isRF && !isTourney && !isShuffle && !gv.IsPlayingFasestFinger && !gv.IsSuperQuestionOpen) {
					toggleMoneyCategoryStrap();
				}
			}
		} else {
			// Vertical swipes (ignore inside Money Tree so scrolling/tapping tree stays clean)
			if (startedOnMoneyTree || gv.IsMoneyTreeShowing) return;
			if (isRF || isTourney || isShuffle || gv.IsPlayingFasestFinger || gv.IsSuperQuestionOpen) return;
			if (dy < 0) {
				// Swipe Up -> Show Lifeline lozenge
				setLifelineStrapVisible(true);
			} else {
				// Swipe Down -> Hide Lifeline lozenge
				setLifelineStrapVisible(false);
			}
		}
	}

	function bindGlobalEvents() {
		var onPointerMove = function (e) {
			var pType = e.pointerType || 'mouse';
			if (pType === 'touch') {
				if (!state.seenTouchEvent) {
					state.seenTouchEvent = true;
					if (state.modeSetting === 'auto') applyDOMAttributes();
				}
				state.lastInput = 'touch';
				document.documentElement.setAttribute('data-last-input', 'touch');
				state.cursorVisible = false;
				if (state.longPressStart) {
					var mdx = e.clientX - state.longPressStart.x;
					var mdy = e.clientY - state.longPressStart.y;
					if ((mdx * mdx + mdy * mdy) > 196) clearLongPress();
				}
				scheduleCursorRender();
				return;
			}
			state.lastInput = pType;
			document.documentElement.setAttribute('data-last-input', pType);
			state.pointerX = e.clientX;
			state.pointerY = e.clientY;
			state.cursorVisible = true;
			state.cursorInNativeInput = isNativeTextTarget(e.target);
			var lozengeHover = !state.cursorInNativeInput ? resolveAnswerLozengeFromPoint(e.clientX, e.clientY, e.target) : null;
			state.cursorHover = !state.cursorInNativeInput && (!!lozengeHover || isInteractiveTarget(e.target));
			scheduleCursorRender();
		};

		var onPointerDown = function (e) {
			var pType = e.pointerType || 'mouse';
			var resolvedLozenge = resolveAnswerLozengeFromPoint(e.clientX, e.clientY, e.target);
			var startedOnMoneyTree = !!(e.target && e.target.closest && e.target.closest('.moneyTreeDiv'));

			if (pType === 'touch') {
				if (!state.seenTouchEvent) {
					state.seenTouchEvent = true;
					if (state.modeSetting === 'auto') applyDOMAttributes();
				}
				state.lastInput = 'touch';
				state.cursorVisible = false;
				state.longPressTriggered = false;
				clearLongPress();

				if (e.isPrimary !== false && state.multiTouchMax <= 1) {
					if (!resolvedLozenge && canStartStageSwipe(e.target)) {
						state.swipeStart = {
							x: e.clientX,
							y: e.clientY,
							t: Date.now(),
							target: e.target,
							onMoneyTree: startedOnMoneyTree
						};
					} else if (startedOnMoneyTree && window.GameVariables && window.GameVariables.IsMoneyTreeShowing) {
						state.swipeStart = {
							x: e.clientX,
							y: e.clientY,
							t: Date.now(),
							target: e.target,
							onMoneyTree: true
						};
					} else {
						state.swipeStart = null;
					}

					// Long-press shortcuts: (1) on locked answer -> Undo Lock, (2) on empty stage -> Total Winnings
					var gv = window.GameVariables || {};
					var canLongUndo = !!(resolvedLozenge && gv.CurrentTargetAnswer && gv.CurrentTargetAnswer !== '' && gv.QuestionSequenceCounter === 7);
					var canLongWinnings = !!(state.swipeStart && !startedOnMoneyTree && canDoubleTapNext(e.target, e.clientX, e.clientY));
					if (canLongUndo || canLongWinnings) {
						state.longPressStart = { x: e.clientX, y: e.clientY };
						state.longPressTimer = setTimeout(function () {
							state.longPressTimer = null;
							state.longPressStart = null;
							if (state.multiTouchMax > 1) return;
							state.longPressTriggered = true;
							state.swipeStart = null;
							state.lastStageTap = null;
							state.suppressNextClickUntil = Date.now() + 450;
							if (canLongUndo) {
								if (typeof window.undoLockedAnswer === 'function') window.undoLockedAnswer();
								else triggerKey(90);
								showGestureFeedback('Undo Lock');
							} else if (canLongWinnings) {
								if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
									window.ShuffleEngine.toggleTotalPrizeMoney();
								} else {
									triggerKey(40);
								}
								showGestureFeedback('Total Winnings');
							}
							setTimeout(refreshTouchBarState, 60);
						}, 540);
					}
				} else {
					state.swipeStart = null;
				}
			} else {
				state.lastInput = pType;
				state.pointerX = e.clientX;
				state.pointerY = e.clientY;
				state.cursorVisible = true;
				state.cursorDown = true;
				state.cursorInNativeInput = isNativeTextTarget(e.target);
				state.cursorHover = !state.cursorInNativeInput && (!!resolvedLozenge || isInteractiveTarget(e.target));
				state.swipeStart = null;
			}
			document.documentElement.setAttribute('data-last-input', state.lastInput);

			var hitInteractive = !!resolvedLozenge || isInteractiveTarget(e.target);
			if (pType === 'touch' || isCursorActive()) {
				spawnRipple(e.clientX, e.clientY, {
					accent: hitInteractive,
					finger: pType === 'touch'
				});
			}
			if (hitInteractive) {
				triggerPressFeedback(e.target, resolvedLozenge);
			}
			scheduleCursorRender();
		};

		var onPointerUp = function (e) {
			var pType = e.pointerType || 'mouse';
			if (pType !== 'touch') {
				state.cursorDown = false;
				scheduleCursorRender();
				return;
			}
			clearLongPress();
			if (state.longPressTriggered) {
				state.longPressTriggered = false;
				state.swipeStart = null;
				return;
			}
			if (state.multiTouchMax > 1) {
				state.swipeStart = null;
				return;
			}
			if (state.swipeStart) {
				var start = state.swipeStart;
				var dx = e.clientX - start.x;
				var dy = e.clientY - start.y;
				var dt = Date.now() - start.t;
				state.swipeStart = null;

				if (dt < 620 && (Math.abs(dx) >= 54 || Math.abs(dy) >= 54)) {
					state.lastStageTap = null;
					handleStageSwipe(dx, dy, start.onMoneyTree);
					setTimeout(refreshTouchBarState, 80);
					return;
				}

				// Double-tap on empty stage -> Next
				if (dt < 300 && Math.abs(dx) < 26 && Math.abs(dy) < 26 && canDoubleTapNext(e.target, e.clientX, e.clientY)) {
					var now = Date.now();
					var prev = state.lastStageTap;
					if (prev && (now - prev.t) < 340 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 48) {
						state.lastStageTap = null;
						state.lastTouchNextAt = now;
						state.suppressNextClickUntil = now + 350;
						triggerNextAction();
						showGestureFeedback('Next →');
						setTimeout(refreshTouchBarState, 60);
					} else {
						state.lastStageTap = { x: e.clientX, y: e.clientY, t: now };
					}
				} else {
					state.lastStageTap = null;
				}
			}
		};

		var onPointerCancel = function () {
			state.cursorDown = false;
			state.swipeStart = null;
			state.lastStageTap = null;
			clearLongPress();
			if (activePressEl) {
				activePressEl.classList.remove('is-touch-pressed');
				activePressEl = null;
			}
			scheduleCursorRender();
		};

		var onPointerLeave = function () {
			state.cursorVisible = false;
			state.cursorDown = false;
			scheduleCursorRender();
		};

		var onKeyDown = function () {
			if (state.lastInput !== 'keyboard') {
				state.lastInput = 'keyboard';
				document.documentElement.setAttribute('data-last-input', 'keyboard');
			}
		};

		// Capture-phase click routing: guarantees full lozenge clicking with zero overlap steals
		var onCaptureClick = function (e) {
			if (state.redirectingAnswerClick) return;
			if (Date.now() < state.suppressNextClickUntil) {
				e.preventDefault();
				e.stopPropagation();
				return;
			}
			if (isBlockedByOverlayOrChrome(e.target)) return;
			var resolved = resolveAnswerLozengeFromPoint(e.clientX, e.clientY, e.target);
			if (resolved && e.target !== resolved) {
				e.preventDefault();
				e.stopPropagation();
				state.redirectingAnswerClick = true;
				try {
					resolved.click();
				} finally {
					state.redirectingAnswerClick = false;
				}
			}
		};

		// Double-click (mouse/pen) on empty stage -> Next
		var onDoubleClick = function (e) {
			if (Date.now() - state.lastTouchNextAt < 650) return;
			if (!canDoubleTapNext(e.target, e.clientX, e.clientY)) return;
			triggerNextAction();
			showGestureFeedback('Next →');
			setTimeout(refreshTouchBarState, 60);
		};

		// Multi-finger touch shortcuts: 2-finger tap = Pause/Resume Timer, 3-finger tap = Toggle Control Deck
		var onTouchStartMulti = function (e) {
			if (!e.touches) return;
			var count = e.touches.length;
			if (count === 1 && state.multiTouchMax === 0) {
				state.multiTouchStartT = Date.now();
				state.multiTouchMoved = false;
				state.multiTouchStartPts = [{ x: e.touches[0].clientX, y: e.touches[0].clientY }];
			}
			if (count > state.multiTouchMax) {
				state.multiTouchMax = count;
				state.multiTouchStartPts = [];
				for (var i = 0; i < count; i++) {
					state.multiTouchStartPts.push({ x: e.touches[i].clientX, y: e.touches[i].clientY });
				}
				if (count >= 2) {
					clearLongPress();
					state.swipeStart = null;
					state.lastStageTap = null;
				}
			}
		};

		var onTouchMoveMulti = function (e) {
			if (state.multiTouchMax < 2 || !e.touches || !state.multiTouchStartPts) return;
			for (var i = 0; i < Math.min(e.touches.length, state.multiTouchStartPts.length); i++) {
				var dx = e.touches[i].clientX - state.multiTouchStartPts[i].x;
				var dy = e.touches[i].clientY - state.multiTouchStartPts[i].y;
				if (dx * dx + dy * dy > 1024) { // > 32px
					state.multiTouchMoved = true;
					break;
				}
			}
		};

		var onTouchEndMulti = function (e) {
			if (!e.touches || e.touches.length > 0) return;
			var maxCount = state.multiTouchMax;
			var dt = Date.now() - state.multiTouchStartT;
			var moved = state.multiTouchMoved;
			state.multiTouchMax = 0;
			state.multiTouchStartPts = null;
			state.multiTouchMoved = false;

			if (maxCount < 2 || moved || dt > 430) return;
			if (isBlockedByOverlayOrChrome(e.target)) return;

			if (maxCount === 2) {
				var gv = window.GameVariables || {};
				var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
				var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
				var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
				if (!isShuffle && !isTourney && !isRF && !gv.IsNoTimerMode && !gv.IsPlayingFasestFinger && !gv.IsSuperQuestionOpen && gv.QuestionInProgress) {
					var curLvl = Number(gv.QuestionLevel) || 1;
					var cfgSecs = (typeof window.getConfiguredTierTimerSeconds === 'function')
						? window.getConfiguredTierTimerSeconds(curLvl)
						: (curLvl < 11 ? 45 : 0);
					if (cfgSecs > 0 && !gv.IsSuperpowerActiveOnQuestion) {
						triggerKey(48);
						showGestureFeedback(gv.TimerPaused ? 'Timer Paused' : 'Timer Resumed');
						setTimeout(refreshTouchBarState, 60);
					}
				}
			} else if (maxCount === 3) {
				toggleHostDeckFromGesture();
			}
		};

		document.addEventListener('click', onCaptureClick, true);
		document.addEventListener('dblclick', onDoubleClick);

		if (window.PointerEvent) {
			document.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
			document.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
			document.addEventListener('pointerup', onPointerUp, { passive: true, capture: true });
			document.addEventListener('pointercancel', onPointerCancel, { passive: true, capture: true });
			document.addEventListener('pointerleave', onPointerLeave, { passive: true });
		} else {
			document.addEventListener('mousemove', onPointerMove, { passive: true, capture: true });
			document.addEventListener('mousedown', onPointerDown, { passive: true, capture: true });
			document.addEventListener('mouseup', onPointerUp, { passive: true, capture: true });
			document.addEventListener('touchstart', function (e) {
				var t = e.touches && e.touches[0];
				if (t) onPointerDown({ pointerType: 'touch', clientX: t.clientX, clientY: t.clientY, target: e.target });
			}, { passive: true, capture: true });
			document.addEventListener('touchend', function (e) {
				var t = e.changedTouches && e.changedTouches[0];
				if (t) onPointerUp({ pointerType: 'touch', clientX: t.clientX, clientY: t.clientY, target: e.target });
			}, { passive: true, capture: true });
		}

		document.addEventListener('touchstart', onTouchStartMulti, { passive: true, capture: true });
		document.addEventListener('touchmove', onTouchMoveMulti, { passive: true, capture: true });
		document.addEventListener('touchend', onTouchEndMulti, { passive: true, capture: true });
		document.addEventListener('touchcancel', function () {
			state.multiTouchMax = 0;
			state.multiTouchStartPts = null;
			state.multiTouchMoved = false;
			clearLongPress();
		}, { passive: true, capture: true });

		document.addEventListener('keydown', onKeyDown, { passive: true, capture: true });
		window.addEventListener('blur', onPointerLeave);

		// Close Money Tree when tapping directly on its empty backdrop (not a lifeline or button)
		document.addEventListener('click', function (e) {
			var mt = e.target && e.target.closest ? e.target.closest('.moneyTreeDiv') : null;
			if (!mt || !mt.classList.contains('is-open')) return;
			if (e.target.closest('button, .lifelineTreeHolderDiv, .lifelineTreeDiv, a')) return;
			// Only close if the tap landed on the panel background itself
			if (e.target === mt || e.target.classList.contains('moneyTreeStageInner')) {
				if (window.ShuffleEngine && window.ShuffleEngine.isActive) window.ShuffleEngine.hideMoneyTree();
				else if (typeof window.slideOutMoneyTree === 'function') window.slideOutMoneyTree();
			}
		});

		// Refresh Touch Bar gently when state changes (lightweight 400ms poll only when bar is visible/touch on)
		if (touchBarTimer) clearInterval(touchBarTimer);
		touchBarTimer = setInterval(function () {
			if (!document.hidden && isTouchModeActive()) {
				refreshTouchBarState();
			}
		}, 400);

		// Also react immediately to any click or keyup
		document.addEventListener('click', function () {
			if (isTouchModeActive()) setTimeout(refreshTouchBarState, 40);
		}, { passive: true });
		document.addEventListener('keyup', function () {
			if (isTouchModeActive()) setTimeout(refreshTouchBarState, 40);
		}, { passive: true });

		// Listen for coarse/fine pointer media changes (e.g., detaching keyboard on Surface 2-in-1!)
		if (window.matchMedia) {
			try {
				var mq = window.matchMedia('(pointer: coarse)');
				var onMqChange = function () {
					state.autoDetectedTouch = detectTouchHardware();
					if (state.modeSetting === 'auto') applyDOMAttributes();
				};
				if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMqChange);
				else if (typeof mq.addListener === 'function') mq.addListener(onMqChange);
			} catch (e) {}
		}
	}

	/* ------------------------------------------------------------------
	 * Public API
	 * ------------------------------------------------------------------ */
	var TouchStudio = {
		getSetting: function () { return state.modeSetting; },
		isTouchActive: isTouchModeActive,
		isCursorActive: isCursorActive,
		isCursorEnabled: function () { return state.cursorEnabled; },
		isBarEnabled: function () { return state.barEnabled; },
		setMode: function (mode, opts) {
			state.modeSetting = normalizeTouchMode(mode);
			safeWriteStorage(TOUCH_MODE_KEY, state.modeSetting);
			applyDOMAttributes();
			if (!(opts && opts.skipSave) && typeof window.saveStudioSettings === 'function') {
				window.saveStudioSettings();
			}
			if (!(opts && opts.silent) && typeof window.showToastNotification === 'function') {
				var active = isTouchModeActive();
				var msg = state.modeSetting === 'auto'
					? ('👆 Touch Mode: Auto (' + (active ? 'Active' : 'Standby') + ') — Mouse, Touch & Keyboard ready.')
					: (active
						? '👆 Touch Mode ON — Finger taps, Touch Cursor & Touch Bar active (Mouse + Keyboard also work).'
						: '🖱️ Touch Mode OFF — Classic Mouse & Keyboard controls active.');
				window.showToastNotification(msg);
			}
		},
		toggleTouchMode: function () {
			var next = isTouchModeActive() ? 'off' : 'on';
			this.setMode(next);
		},
		setCursorEnabled: function (enabled, opts) {
			state.cursorEnabled = !!enabled;
			safeWriteStorage(TOUCH_CURSOR_KEY, state.cursorEnabled ? '1' : '0');
			applyDOMAttributes();
			if (!(opts && opts.skipSave) && typeof window.saveStudioSettings === 'function') {
				window.saveStudioSettings();
			}
		},
		setBarEnabled: function (enabled, opts) {
			state.barEnabled = !!enabled;
			safeWriteStorage(TOUCH_BAR_KEY, state.barEnabled ? '1' : '0');
			applyDOMAttributes();
			if (!(opts && opts.skipSave) && typeof window.saveStudioSettings === 'function') {
				window.saveStudioSettings();
			}
		},
		toggleBarCollapsed: function () {
			state.barCollapsed = !state.barCollapsed;
			safeWriteStorage(TOUCH_BAR_COLLAPSED_KEY, state.barCollapsed ? '1' : '0');
			applyDOMAttributes();
		},
		refreshBar: refreshTouchBarState,
		syncUI: syncUI,
		applyToDOM: applyDOMAttributes,
		spawnRipple: spawnRipple
	};

	window.TouchStudio = TouchStudio;

	loadInitialPreferences();
	applyDOMAttributes();

	function init() {
		if (state.initialized) return;
		state.initialized = true;
		ensureCursorAndRipples();
		ensureTouchActionBar();
		bindGlobalEvents();
		applyDOMAttributes();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}

})(window, document);
