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
		'.welcome-mode-pane',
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
		swipeStart: null
	};

	var cursorEl = null;
	var rippleLayerEl = null;
	var ripplePool = [];
	var rippleIdx = 0;
	var touchBarEl = null;
	var touchBarTimer = null;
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
		var openModals = ['gameHistoryModal', 'customQuestionImporterModal', 'soloEndSummaryModal'];
		for (var m = 0; m < openModals.length; m++) {
			var modalEl = document.getElementById(openModals[m]);
			if (modalEl && modalEl.style.display && modalEl.style.display !== 'none') return false;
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

	function triggerPressFeedback(target) {
		if (!target || !target.closest) return;
		var pressEl = target.closest('.leftAnswerDiv, .rightAnswerDiv, .questionStrapDiv, .winStrapDiv, .lifelineStrapHolderDiv, .lifelineTreeHolderDiv, .shuffle-pool-chip, .touch-action-btn, .sq-tpm-input-strap');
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
				'<button type="button" class="touch-action-btn" id="tabTreeBtn" title="Toggle Money Tree">Tree</button>',
				'<span class="touch-bar-sep" id="tabSepLife" aria-hidden="true"></span>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tab5050Btn" title="50:50 Lifeline">50:50</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabPafBtn" title="Phone A Friend">Phone</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabAtaBtn" title="Ask The Audience">Audience</button>',
				'<button type="button" class="touch-action-btn touch-btn-life" id="tabStqBtn" title="Switch The Question">Switch</button>',
				'<button type="button" class="touch-action-btn touch-btn-life touch-btn-jump" id="tabJumpBtn" title="Jump The Question" style="display:none;">Jump</button>',
				'<button type="button" class="touch-action-btn touch-btn-super" id="tabBuzzerBtn" title="2x Superpower Buzzer" style="display:none;">2x</button>',
				'<span class="touch-bar-sep" id="tabSepUtil" aria-hidden="true"></span>',
				'<button type="button" class="touch-action-btn" id="tabTimerBtn" title="Pause or Resume Timer">Timer</button>',
				'<button type="button" class="touch-action-btn touch-btn-walk" id="tabWalkBtn" title="Total Winnings / Walk Away">Walk</button>',
				'<button type="button" class="touch-action-btn touch-btn-deck" id="tabDeckBtn" title="Open Control Deck">Deck</button>',
				'<button type="button" class="touch-action-btn touch-btn-next" id="tabNextBtn" title="Reveal / Next Step">Next →</button>',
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
			if (typeof window.setHostDeckOpen === 'function') {
				var panel = document.getElementById('hostControlPanel');
				var isClosed = !panel || panel.classList.contains('minimized');
				window.setHostDeckOpen(isClosed);
			}
		});
		bind('tabNextBtn', function () {
			if (window.GameVariables && window.GameVariables.IsSuperQuestionOpen) {
				var sqInput = document.getElementById('sqAnswerInput');
				if (sqInput && sqInput.style.display !== 'none' && !window.GameVariables.SuperQuestionLocked && typeof window.lockInSuperQuestionAnswer === 'function') {
					window.lockInSuperQuestionAnswer();
					return;
				}
				if (typeof window.advanceSuperQuestionStep === 'function') {
					window.advanceSuperQuestionStep();
					return;
				}
			}
			if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
				window.ShuffleEngine.advanceStep();
			} else if (window.TournamentEngine && window.TournamentEngine.isActive) {
				window.TournamentEngine.advanceStageStep();
			} else if (window.GauntletEngine && window.GauntletEngine.isActive) {
				if (window.GauntletEngine.phase === 'summary') window.GauntletEngine.startGauntletGame();
				else window.GauntletEngine.advanceStep();
			} else if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
				if (window.RapidFireEngine.roundOver) window.RapidFireEngine.startRapidFireGame();
			} else {
				triggerKey(39);
			}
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
		var isGauntlet = !!(window.GauntletEngine && window.GauntletEngine.isActive);
		var isFFF = !!gv.IsPlayingFasestFinger;
		var isSQ = !!gv.IsSuperQuestionOpen;
		var isClassic = !isShuffle && !isTourney && !isRF && !isGauntlet && !isFFF && !isSQ;

		var showTree = isClassic || isShuffle;
		setElDisplay('tabTreeBtn', showTree);
		setElDisplay('tab5050Btn', isClassic);
		setElDisplay('tabPafBtn', isClassic);
		setElDisplay('tabAtaBtn', isClassic || isShuffle);
		setElDisplay('tabStqBtn', isClassic);
		setElDisplay('tabJumpBtn', isShuffle);
		var spUnlocked = isClassic && !!gv.SuperpowerUnlocked && !gv.SuperpowerUsed && (Number(gv.QuestionLevel) >= 6 && Number(gv.QuestionLevel) <= 10);
		setElDisplay('tabBuzzerBtn', spUnlocked);
		setElDisplay('tabSepLife', isClassic || isShuffle);

		var showTimer = isClassic && !gv.IsNoTimerMode && Number(gv.QuestionLevel || 1) < 11;
		setElDisplay('tabTimerBtn', showTimer);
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
		} else if (isGauntlet && window.GauntletEngine && window.GauntletEngine.phase === 'summary') {
			nextLabel = 'Replay ↻';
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

		// Sync lifeline used state visually
		var setUsed = function (id, isUsed) {
			var btn = document.getElementById(id);
			if (!btn) return;
			btn.classList.toggle('is-used', !!isUsed);
			btn.disabled = !!isUsed;
		};
		if (isClassic) {
			setUsed('tab5050Btn', gv.FiftyFiftyLifeLineUsed);
			setUsed('tabPafBtn', gv.PAFLifeLineUsed);
			setUsed('tabAtaBtn', gv.ATALifeLineUsed);
			setUsed('tabStqBtn', gv.STQLifeLineUsed || (Number(gv.QuestionLevel || 1) < Number(gv.STQUnlockedLevel || 6)));
		} else if (isShuffle) {
			setUsed('tabAtaBtn', !!(window.ShuffleEngine && window.ShuffleEngine.ataUsed));
			setUsed('tabJumpBtn', !!(window.ShuffleEngine && (window.ShuffleEngine.jumpsLeft <= 0)));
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
		if (target.closest('button, a, input, select, textarea, label, #topAppBar, #hostControlPanel, #touchActionBar, .custom-modal-overlay, #stageWelcomeOverlay, #studioLightPickerModal, #customQuestionImporterModal, .tourney-stage-hud, .shuffle-pool-board')) {
			return false;
		}
		var welcome = document.getElementById('stageWelcomeOverlay');
		if (welcome && window.getComputedStyle(welcome).display !== 'none') return false;
		return true;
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
				scheduleCursorRender();
				return;
			}
			state.lastInput = pType;
			document.documentElement.setAttribute('data-last-input', pType);
			state.pointerX = e.clientX;
			state.pointerY = e.clientY;
			state.cursorVisible = true;
			state.cursorInNativeInput = isNativeTextTarget(e.target);
			state.cursorHover = !state.cursorInNativeInput && isInteractiveTarget(e.target);
			scheduleCursorRender();
		};

		var onPointerDown = function (e) {
			var pType = e.pointerType || 'mouse';
			if (pType === 'touch') {
				if (!state.seenTouchEvent) {
					state.seenTouchEvent = true;
					if (state.modeSetting === 'auto') applyDOMAttributes();
				}
				state.lastInput = 'touch';
				state.cursorVisible = false;
				if (canStartStageSwipe(e.target)) {
					state.swipeStart = { x: e.clientX, y: e.clientY, t: Date.now() };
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
				state.cursorHover = !state.cursorInNativeInput && isInteractiveTarget(e.target);
				state.swipeStart = null;
			}
			document.documentElement.setAttribute('data-last-input', state.lastInput);

			var hitInteractive = isInteractiveTarget(e.target);
			if (pType === 'touch' || isCursorActive()) {
				spawnRipple(e.clientX, e.clientY, {
					accent: hitInteractive,
					finger: pType === 'touch'
				});
			}
			if (hitInteractive) {
				triggerPressFeedback(e.target);
			}
			scheduleCursorRender();
		};

		var onPointerUp = function (e) {
			var pType = e.pointerType || 'mouse';
			if (pType !== 'touch') {
				state.cursorDown = false;
				scheduleCursorRender();
			}
			if (pType === 'touch' && state.swipeStart) {
				var dx = e.clientX - state.swipeStart.x;
				var dy = e.clientY - state.swipeStart.y;
				var dt = Date.now() - state.swipeStart.t;
				state.swipeStart = null;
				if (dt < 550 && Math.abs(dx) > 78 && Math.abs(dy) < 52) {
					var gv = window.GameVariables || {};
					var isRF = !!(window.RapidFireEngine && window.RapidFireEngine.isActive);
					var isTourney = !!(window.TournamentEngine && window.TournamentEngine.isActive);
					var isGauntlet = !!(window.GauntletEngine && window.GauntletEngine.isActive);
					var isShuffle = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
					if (!isRF && !isTourney && !isGauntlet && !gv.IsPlayingFasestFinger && !gv.IsSuperQuestionOpen) {
						if (dx < 0 && !gv.IsMoneyTreeShowing) {
							if (isShuffle) window.ShuffleEngine.showMoneyTree();
							else if (typeof window.toggleMoneyTreeDisplay === 'function') window.toggleMoneyTreeDisplay();
						} else if (dx > 0 && gv.IsMoneyTreeShowing) {
							if (isShuffle) window.ShuffleEngine.hideMoneyTree();
							else if (typeof window.slideOutMoneyTree === 'function') window.slideOutMoneyTree();
						}
					}
				}
			}
		};

		var onPointerCancel = function () {
			state.cursorDown = false;
			state.swipeStart = null;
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
		}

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
