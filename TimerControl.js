let seconds = 0;
let milliseconds = 0;
let timerBottomBarMilliseconds = 0;
let timerBarSeconds = 0;
let timerBarMilliSeconds = 0;
let timerBottomBarLength = seconds;
let tierSetting = 0;
let timerInterval;
let timerBarInterval;
let timerBottomBarInterval;
let timerRafId = 0;
let soloTimerStartMs = 0;
let soloTimerTotalMs = 0;
let soloTimerStartRemainingMs = 0;
let soloTimerExactRemainingMs = 0;
let _timerDomCache = null;
let _timerNumberFormatCache = {};
let _lastTimerRenderTs = 0;
let _lastTimerBarSec = -1;
let _lastBottomScale = '';

let _lastTimerDigitsText = '';
let _lastTimerPressureTier = 0;

function syncTimerPressureLighting(tier) {
	if (tier === _lastTimerPressureTier) return;
	_lastTimerPressureTier = tier;
	if (typeof window.updateStudioLighting === 'function') {
		window.updateStudioLighting({
			timerUrgent: tier === 2,
			timerPressure: tier === 2 ? 1 : (tier === 1 ? 0.55 : 0)
		});
	}
}

function getTimerDom() {
	if (_timerDomCache && _timerDomCache.barImgs && _timerDomCache.barImgs.length === 60 && _timerDomCache.secondsSpans && _timerDomCache.secondsSpans.length >= 2) {
		return _timerDomCache;
	}
	var barImgs = new Array(60);
	for (var i = 1; i <= 60; i++) {
		barImgs[i - 1] = document.getElementById('timerBar' + i + 'Img');
	}
	var spans = document.querySelectorAll('.timerSecondsDiv > span');
	_timerDomCache = {
		fillEl: document.querySelector('.timerBarFillDiv'),
		secondsDiv: document.querySelector('.timerSecondsDiv'),
		secondsSpan: spans[0] || null,
		secondsSpans: spans,
		strapEl: document.querySelector('.timerStrapDiv'),
		barImgs: barImgs
	};
	return _timerDomCache;
}

function formatTimerDigit(val) {
	var sys = (window.GameVariables && window.GameVariables.TimerNumberingSystem) || 'latn';
	if (!_timerNumberFormatCache[sys]) {
		try {
			_timerNumberFormatCache[sys] = new Intl.NumberFormat('en', { numberingSystem: sys });
		} catch (e) {
			_timerNumberFormatCache[sys] = new Intl.NumberFormat('en');
		}
	}
	return _timerNumberFormatCache[sys].format(val);
}

function renderTimerDigits(val) {
	var dom = getTimerDom();
	var text = formatTimerDigit(val);
	if (text === _lastTimerDigitsText && dom.secondsSpans && dom.secondsSpans.length && dom.secondsSpans[dom.secondsSpans.length - 1].textContent === text) {
		return;
	}
	_lastTimerDigitsText = text;
	if (dom.secondsSpans && dom.secondsSpans.length) {
		for (var i = 0; i < dom.secondsSpans.length; i++) {
			dom.secondsSpans[i].textContent = text;
		}
	} else if (dom.secondsSpan) {
		dom.secondsSpan.textContent = text;
	}
}

function stopSoloTimerLoops() {
	clearInterval(timerInterval);
	clearInterval(timerBarInterval);
	clearInterval(timerBottomBarInterval);
	if (timerRafId) {
		cancelAnimationFrame(timerRafId);
		timerRafId = 0;
	}
}

function countTimer(){
	if(milliseconds < 1){
		subtractSecond();
		milliseconds = 99.5;
	}
	else{
		subtractMilliSecond();
		timerBarUpdate();
	}
}

function countBarFrame(){
	if(timerBarMilliSeconds < 1){
		subtractTimerBarSecond();
		setTimerBarMilliSeconds();
	}
	else{
		subtractTimerBarMilliSecond();
	}
}

function countBottomBarLength(){
	let progressPercentage = timerBottomBarMilliseconds > 0
		? Math.min(100, Math.max(0, (0 - (timerBottomBarLength / timerBottomBarMilliseconds)) * 100))
		: 0;
	let scaleStr = progressPercentage.toFixed(2) + '% 1';
	if (scaleStr === _lastBottomScale) return;
	_lastBottomScale = scaleStr;
	let dom = getTimerDom();
	if (dom.fillEl) dom.fillEl.style.scale = scaleStr;
}

function subtractMilliSecond(){
	milliseconds -= 1;
	timerBottomBarLength -= 1;
}

function triggerSoloTimeout(){
	stopSoloTimerLoops();
	seconds = 0;
	soloTimerExactRemainingMs = 0;
	renderTimerDigits(0);
	var dom = getTimerDom();
	if (dom.barImgs[58]) dom.barImgs[58].style.opacity = '0';
	if (dom.barImgs[59]) dom.barImgs[59].style.opacity = '1';
	_lastTimerBarSec = 0;
	_lastBottomScale = '100% 1';
	if (dom.fillEl) dom.fillEl.style.scale = '100% 1';
	var domAll = getTimerDom();
	stopLifelineActiveSound();
	startGeneralSound("time_up.mp3", false);
	fadeOutLongPassiveSound(1);
	if (domAll.secondsDiv) domAll.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	window.GameVariables.TimerPaused = true;
	window.GameVariables.IsWalkingAway = true;
	window.GameVariables.QuestionSequenceCounter = 10;
	var runIdAtTimeout = window.GameVariables.SoloRunId;
	setTimeout(function(){
		if(window.GameVariables.SoloRunId === runIdAtTimeout && (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive) && window.GameVariables.QuestionSequenceCounter == 10 && window.GameVariables.QuestionInProgress){
			$(document).trigger($.Event('keydown', { keyCode: 39, fromControlDeck: true }));
		}
	}, 550);
}

function subtractSecond(){
	if(seconds < 2){
		triggerSoloTimeout();
	}
	else{
		seconds -= 1;
		renderTimerDigits(seconds);
	}
}

function subtractTimerBarMilliSecond(){
	timerBarMilliSeconds -= 1;
}

function subtractTimerBarSecond(){
	if(timerBarSeconds < 1){
		clearInterval(timerBarInterval);
	}
	else{
		timerBarSeconds -= 1;
	}
}

window.getConfiguredTierTimerSeconds = function(level){
	var gv = window.GameVariables || {};
	var lvl = Number(level || gv.QuestionLevel || 1);
	var codeMap = { 0: 0, 1: 15, 2: 30, 3: 45, 4: 60, 5: 90, 10: 10, 20: 20 };
	var setting;
	if(lvl <= 5){
		setting = (gv.FirstTierTimer !== undefined) ? gv.FirstTierTimer : 3;
	} else if(lvl <= 10){
		setting = (gv.SecondTierTimer !== undefined) ? gv.SecondTierTimer : 4;
	} else {
		setting = (gv.ThirdTierTimer !== undefined) ? gv.ThirdTierTimer : 0;
	}
	setting = Number(setting);
	return Object.prototype.hasOwnProperty.call(codeMap, setting) ? codeMap[setting] : (lvl <= 5 ? 45 : (lvl <= 10 ? 60 : 0));
};

function applyCustomSecondsTimer(sec){
	var s = Math.max(5, Math.min(180, Math.round(Number(sec) || 30)));
	renderTimerDigits(s);
	seconds = s;
	tierSetting = 0;
	resetTimer();
	timerBarMilliSeconds = (s * 100) / 60 - 0.1;
	timerBottomBarMilliseconds = s * 100;
}

function startTimer(){
	if((window.TournamentEngine && window.TournamentEngine.isActive) || (window.RapidFireEngine && window.RapidFireEngine.isActive) || (window.ShuffleEngine && window.ShuffleEngine.isActive)){
		return;
	}
	if(window.GameVariables && (window.GameVariables.IsSuperpowerActiveOnQuestion || window.GameVariables.IsNoTimerMode)){
		hideTimer();
		return;
	}
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var configuredSec = window.getConfiguredTierTimerSeconds(level);
	if(configuredSec <= 0){
		hideTimer();
		return;
	}
	stopSoloTimerLoops();

	if(seconds <= 0){
		if(configuredSec === 15) tier1Timer();
		else if(configuredSec === 30) tier2Timer();
		else if(configuredSec === 45) tier3Timer();
		else if(configuredSec === 60) tier4Timer();
		else if(configuredSec === 90) tier5Timer();
		else applyCustomSecondsTimer(configuredSec);
	}
	soloTimerTotalMs = timerBottomBarMilliseconds > 0 ? (timerBottomBarMilliseconds * 10) : (seconds * 1000);
	soloTimerStartRemainingMs = (soloTimerExactRemainingMs > 0) ? Math.min(soloTimerTotalMs, soloTimerExactRemainingMs) : (seconds * 1000);
	soloTimerExactRemainingMs = soloTimerStartRemainingMs;
	$('.timerStrapDiv').stop(true, true).show().css({ perspective: 0, opacity: 1 });
	soloTimerStartMs = Date.now();
	_lastTimerRenderTs = 0;

	var dom = getTimerDom();
	if (dom.secondsDiv) {
		dom.secondsDiv.classList.add('timer-countdown-active');
		dom.secondsDiv.classList.toggle('timer-warning', seconds > 5 && seconds <= 10);
		dom.secondsDiv.classList.toggle('timer-critical', seconds > 0 && seconds <= 5);
	}
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(true);
	var initBackdrop = document.getElementById('studioStageBackdrop');
	if (initBackdrop) {
		initBackdrop.classList.toggle('is-timer-warning', seconds > 5 && seconds <= 10);
		initBackdrop.classList.toggle('is-timer-critical', seconds > 0 && seconds <= 5);
	}
	syncTimerPressureLighting(seconds > 0 && seconds <= 5 ? 2 : (seconds > 5 && seconds <= 10 ? 1 : 0));

	function tickSoloTimer(ts){
		if (window.GameVariables && window.GameVariables.TimerPaused) {
			timerRafId = 0;
			return;
		}
		var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
		var minStep = isLite ? 34 : 16;
		if (!document.hidden && _lastTimerRenderTs && (ts - _lastTimerRenderTs) < minStep) {
			timerRafId = requestAnimationFrame(tickSoloTimer);
			return;
		}
		_lastTimerRenderTs = ts;

		var elapsedSinceStart = Date.now() - soloTimerStartMs;
		var remainingMs = Math.max(0, soloTimerStartRemainingMs - elapsedSinceStart);
		soloTimerExactRemainingMs = remainingMs;

		var displaySec = Math.ceil(remainingMs / 1000);
		if(displaySec !== seconds && remainingMs > 0){
			seconds = displaySec;
			renderTimerDigits(seconds);
			var isWarn = seconds > 5 && seconds <= 10;
			var isCrit = seconds <= 5;
			if (dom.secondsDiv) {
				dom.secondsDiv.classList.toggle('timer-warning', isWarn);
				dom.secondsDiv.classList.toggle('timer-critical', isCrit);
			}
			var tickBackdrop = document.getElementById('studioStageBackdrop');
			if (tickBackdrop) {
				tickBackdrop.classList.toggle('is-timer-warning', isWarn);
				tickBackdrop.classList.toggle('is-timer-critical', isCrit);
			}
			syncTimerPressureLighting(isCrit ? 2 : (isWarn ? 1 : 0));
			if(!document.hidden && window.StudioSFX){
				if(isCrit && typeof window.StudioSFX.timerCriticalTick === 'function'){
					window.StudioSFX.timerCriticalTick(seconds);
				} else if(isWarn && typeof window.StudioSFX.timerWarningTick === 'function'){
					window.StudioSFX.timerWarningTick(seconds);
				}
			}
		}

		if (!document.hidden) {
			var totalElapsedMs = Math.max(0, soloTimerTotalMs - remainingMs);
			timerBottomBarLength = -(totalElapsedMs / 10);
			countBottomBarLength();

			var targetBarSec = Math.max(0, Math.min(60, Math.ceil((remainingMs / soloTimerTotalMs) * 60)));
			while(timerBarSeconds > targetBarSec && timerBarSeconds > 0){
				timerBarSeconds -= 1;
				timerBarUpdate();
			}
		}

		if(remainingMs <= 0){
			triggerSoloTimeout();
			return;
		}
		timerRafId = requestAnimationFrame(tickSoloTimer);
	}

	window.GameVariables.TimerPaused = false;
	timerRafId = requestAnimationFrame(tickSoloTimer);

	startLifelineActiveSound("timer_bed.mp3");
}

window.getTimerRemainingSeconds = function(){
	return seconds > 0 ? seconds : 0;
};

window.restoreTimerSeconds = function(targetSeconds){
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 6;
	var configuredSec = window.getConfiguredTierTimerSeconds(level);
	if(configuredSec <= 0){
		hideTimer();
		return;
	}
	if(configuredSec === 15) tier1Timer();
	else if(configuredSec === 30) tier2Timer();
	else if(configuredSec === 45) tier3Timer();
	else if(configuredSec === 60) tier4Timer();
	else if(configuredSec === 90) tier5Timer();
	else applyCustomSecondsTimer(configuredSec);

	var totalSec = seconds || 60;
	var clamped = Math.max(1, Math.min(totalSec, Math.round(Number(targetSeconds) || totalSec)));
	seconds = clamped;
	soloTimerExactRemainingMs = clamped * 1000;
	var elapsedSec = Math.max(0, totalSec - clamped);
	timerBottomBarLength = -(elapsedSec * 100);
	timerBarSeconds = Math.max(0, Math.min(60, Math.round((clamped / totalSec) * 60)));
	countBottomBarLength();
	timerBarUpdate();
	renderTimerDigits(seconds);
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
	syncTimerPressureLighting(0);
	window.GameVariables.TimerPaused = true;
};

function pauseTimer(){
	stopSoloTimerLoops();
	stopLifelineActiveSound();
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
	syncTimerPressureLighting(0);
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	if(window.GameVariables) window.GameVariables.TimerPaused = true;
}

function hideTimer(){
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
	syncTimerPressureLighting(0);
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	$('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
}

function showTimer(){
	$('.timerStrapDiv').stop(true, true).show().css({ perspective: 0, opacity: 1 });
}

function slideTimerDown(){
	$('.timerStrapDiv').transition({perspective:0, 'bottom':'269px'}, 125, 'linear');
}

function slideTimerUp(){
	$('.timerStrapDiv').transition({perspective:0, 'bottom':'399px'}, 125, 'linear');
}

function resetTimer(){
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
	syncTimerPressureLighting(0);
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	milliseconds = 99.5;
	timerBarSeconds = 60;
	timerBottomBarLength = 0;
	soloTimerExactRemainingMs = 0;
	_lastTimerBarSec = -1;
	_lastBottomScale = '0% 1';
	if (dom.fillEl) dom.fillEl.style.scale = '0% 1';
	for (var i = 0; i < 60; i++) {
		var img = dom.barImgs[i];
		if (img && img.style.opacity !== '0') {
			img.style.opacity = '0';
		}
	}
}

function timerBarUpdate(){
	var s = timerBarSeconds;
	if (s < 0 || s > 59) return;
	if (_lastTimerBarSec === s) return;
	var dom = getTimerDom();
	var showIdx = 59 - s;
	if (_lastTimerBarSec >= 0 && _lastTimerBarSec <= 59) {
		var prevShowIdx = 59 - _lastTimerBarSec;
		if (dom.barImgs[prevShowIdx]) dom.barImgs[prevShowIdx].style.opacity = '0';
	} else if (showIdx > 0 && dom.barImgs[showIdx - 1]) {
		dom.barImgs[showIdx - 1].style.opacity = '0';
	}
	if (dom.barImgs[showIdx]) dom.barImgs[showIdx].style.opacity = '1';
	_lastTimerBarSec = s;
}

function tier1Timer(){
	renderTimerDigits(15);
	seconds = 15;
	tierSetting = 1;
	resetTimer();
	setTimerBarMilliSeconds();
}

function tier2Timer(){
	renderTimerDigits(30);
	seconds = 30;
	tierSetting = 2;
	resetTimer();
	setTimerBarMilliSeconds();
}

function tier3Timer(){
	renderTimerDigits(45);
	seconds = 45;
	tierSetting = 3;
	resetTimer();
	setTimerBarMilliSeconds();
}

function tier4Timer(){
	renderTimerDigits(60);
	seconds = 60;
	tierSetting = 4;
	resetTimer();
	setTimerBarMilliSeconds();
}

function tier5Timer(){
	renderTimerDigits(90);
	seconds = 90;
	tierSetting = 5;
	resetTimer();
	setTimerBarMilliSeconds();
}

function setTimerBarMilliSeconds(){
	if(tierSetting == 1){
		timerBarMilliSeconds = 24.9;/* 25 - 0.1 */
		timerBottomBarMilliseconds = 1500;
	}
	else if(tierSetting == 2){
		timerBarMilliSeconds = 49.9;/* 50 - 0.1 */
		timerBottomBarMilliseconds = 3000;
	}
	else if(tierSetting == 3){
		timerBarMilliSeconds = 74.9;/* 75 - 0.1 */
		timerBottomBarMilliseconds = 4500;
	}
	else if(tierSetting == 4){
		timerBarMilliSeconds = 99.9;/* 100 - 0.1 */
		timerBottomBarMilliseconds = 6000;
	}
	else if(tierSetting == 5){
		timerBarMilliSeconds = 149.9;/* 150 - 0.1 */
		timerBottomBarMilliseconds = 9000;
	}
	else{
		timerBarMilliSeconds = 0;
		timerBottomBarMilliseconds = 0;
	}
}

var FREEZE_AUDIO_ASSETS = {
	stop: '/public/assets/aistudio/ClockStop_bc907229.ogg',
	bed: '/public/assets/aistudio/Fastest_Finger_First_Question_df3b87c0.ogg',
	resume: '/public/assets/aistudio/Clock_Resumed_87916bbd.ogg'
};

var FREEZE_BED_GAIN_BOOST = 2.6;

var _freezeAudioPlayers = {
	stop: null,
	bed: null,
	resume: null,
	volInterval: 0,
	ctx: null,
	bedSource: null,
	bedGain: null,
	bedComp: null
};

function getFreezeAudioVolume(isMusicBed) {
	if (window.isGameMuted) return 0;
	if (isMusicBed && window.isMusicMuted) return 0;
	var master = (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
		? Math.max(0, Math.min(1, window.MillionaireFeatures.masterVolume))
		: 1;
	var channel = isMusicBed
		? ((typeof window.musicVolumeLevel === 'number') ? window.musicVolumeLevel : 1)
		: ((typeof window.sfxVolumeLevel === 'number') ? window.sfxVolumeLevel : 1);
	return Math.max(0, Math.min(1, master * channel));
}

function getOrCreateFreezeAudio(key, loop) {
	var existing = _freezeAudioPlayers[key];
	if (existing) return existing;
	try {
		var a = new Audio(FREEZE_AUDIO_ASSETS[key]);
		a.preload = 'auto';
		a.loop = !!loop;
		_freezeAudioPlayers[key] = a;
		return a;
	} catch (e) {
		return null;
	}
}

function ensureFreezeBedGainBoost(bedEl) {
	if (!bedEl) return false;
	try {
		if (!_freezeAudioPlayers.bedGain) {
			var Ctx = window.AudioContext || window.webkitAudioContext;
			if (!Ctx) return false;
			var ctx = _freezeAudioPlayers.ctx || new Ctx();
			var src = ctx.createMediaElementSource(bedEl);
			var gain = ctx.createGain();
			var comp = ctx.createDynamicsCompressor();
			comp.threshold.setValueAtTime(-6, ctx.currentTime);
			comp.knee.setValueAtTime(12, ctx.currentTime);
			comp.ratio.setValueAtTime(6, ctx.currentTime);
			comp.attack.setValueAtTime(0.004, ctx.currentTime);
			comp.release.setValueAtTime(0.12, ctx.currentTime);
			src.connect(gain);
			gain.connect(comp);
			comp.connect(ctx.destination);
			_freezeAudioPlayers.ctx = ctx;
			_freezeAudioPlayers.bedSource = src;
			_freezeAudioPlayers.bedGain = gain;
			_freezeAudioPlayers.bedComp = comp;
		}
		if (_freezeAudioPlayers.ctx && _freezeAudioPlayers.ctx.state === 'suspended' && typeof _freezeAudioPlayers.ctx.resume === 'function') {
			_freezeAudioPlayers.ctx.resume().catch(function() {});
		}
		var baseVol = getFreezeAudioVolume(true);
		bedEl.volume = 1.0;
		_freezeAudioPlayers.bedGain.gain.setValueAtTime(baseVol * FREEZE_BED_GAIN_BOOST, _freezeAudioPlayers.ctx.currentTime);
		return true;
	} catch (e) {
		return false;
	}
}

function setQuestionBedFreezeMute(muted) {
	window.__isFreezeQuestionBedMuted = !!muted;
	try {
		if (typeof window.applyMuteToAllAudio === 'function') {
			window.applyMuteToAllAudio(window.isGameMuted);
		} else if (window.GameVariables && window.GameVariables.LongPassiveSound) {
			window.GameVariables.LongPassiveSound.muted = !!(muted || window.isGameMuted || window.isMusicMuted);
		}
		if (window.RapidFireEngine && window.RapidFireEngine._bedAudio) {
			window.RapidFireEngine._bedAudio.muted = !!(muted || window.isGameMuted || window.isMusicMuted);
		}
	} catch (e) {}
}

window.startFreezeTimerAudio = function() {
	try {
		setQuestionBedFreezeMute(true);
		var stopEl = getOrCreateFreezeAudio('stop', false);
		var bedEl = getOrCreateFreezeAudio('bed', true);
		var resumeEl = getOrCreateFreezeAudio('resume', false);
		if (resumeEl) {
			resumeEl.pause();
			resumeEl.currentTime = 0;
		}
		if (stopEl) {
			stopEl.pause();
			stopEl.currentTime = 0;
			stopEl.muted = !!window.isGameMuted;
			stopEl.volume = getFreezeAudioVolume(false);
			var sp = stopEl.play();
			if (sp && typeof sp.catch === 'function') sp.catch(function() {});
		}
		if (bedEl) {
			bedEl.pause();
			bedEl.currentTime = 0;
			bedEl.loop = true;
			bedEl.muted = !!(window.isGameMuted || window.isMusicMuted);
			if (!ensureFreezeBedGainBoost(bedEl)) {
				bedEl.volume = getFreezeAudioVolume(true);
			}
			var bp = bedEl.play();
			if (bp && typeof bp.catch === 'function') bp.catch(function() {});
		}
		if (_freezeAudioPlayers.volInterval) {
			clearInterval(_freezeAudioPlayers.volInterval);
		}
		_freezeAudioPlayers.volInterval = setInterval(function() {
			var b = _freezeAudioPlayers.bed;
			if (!b || b.paused || b.ended) {
				clearInterval(_freezeAudioPlayers.volInterval);
				_freezeAudioPlayers.volInterval = 0;
				return;
			}
			var mutedNow = !!(window.isGameMuted || window.isMusicMuted);
			b.muted = mutedNow;
			var baseVol = getFreezeAudioVolume(true);
			if (_freezeAudioPlayers.bedGain && _freezeAudioPlayers.ctx) {
				b.volume = 1.0;
				_freezeAudioPlayers.bedGain.gain.setValueAtTime(baseVol * FREEZE_BED_GAIN_BOOST, _freezeAudioPlayers.ctx.currentTime);
			} else {
				b.volume = baseVol;
			}
		}, 200);
	} catch (e) {}
};

window.stopFreezeTimerAudio = function(playResumeCue) {
	try {
		if (_freezeAudioPlayers.volInterval) {
			clearInterval(_freezeAudioPlayers.volInterval);
			_freezeAudioPlayers.volInterval = 0;
		}
		var bedEl = _freezeAudioPlayers.bed;
		if (bedEl) {
			bedEl.pause();
			bedEl.currentTime = 0;
		}
		setQuestionBedFreezeMute(false);
		if (playResumeCue) {
			var stopEl = _freezeAudioPlayers.stop;
			if (stopEl) {
				stopEl.pause();
				stopEl.currentTime = 0;
			}
			var resumeEl = getOrCreateFreezeAudio('resume', false);
			if (resumeEl) {
				resumeEl.pause();
				resumeEl.currentTime = 0;
				resumeEl.muted = !!window.isGameMuted;
				resumeEl.volume = getFreezeAudioVolume(false);
				var rp = resumeEl.play();
				if (rp && typeof rp.catch === 'function') rp.catch(function() {});
			}
		}
	} catch (e) {}
};

// Preload freeze cues lazily once TimerControl loads so activation is instant
try {
	getOrCreateFreezeAudio('stop', false);
	getOrCreateFreezeAudio('bed', true);
	getOrCreateFreezeAudio('resume', false);
} catch (e) {}

window.playFreezeTimerChime = function() {
	// Kept for backward compatibility; freeze audio is now handled by startFreezeTimerAudio/stopFreezeTimerAudio.
};

var _classicFreezeState = {
	used: false,
	active: false,
	left: 0,
	interval: 0
};

window.isClassicFreezeUsed = function() {
	return !!_classicFreezeState.used;
};

window.isClassicFreezeActive = function() {
	return !!_classicFreezeState.active;
};

window.getClassicFreezeSecondsLeft = function() {
	return _classicFreezeState.active ? Math.max(0, Number(_classicFreezeState.left) || 0) : 0;
};

window.clearClassicFreezeTimer = function(playResumeCue) {
	if (_classicFreezeState.interval) {
		clearInterval(_classicFreezeState.interval);
		_classicFreezeState.interval = 0;
	}
	var wasActive = !!_classicFreezeState.active;
	_classicFreezeState.active = false;
	_classicFreezeState.left = 0;
	if (typeof window.stopFreezeTimerAudio === 'function') {
		window.stopFreezeTimerAudio(!!(wasActive && playResumeCue));
	}
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-frozen');
	var backdrop = document.getElementById('studioStageBackdrop');
	if (backdrop) backdrop.classList.remove('is-timer-frozen');
	if (typeof window.syncLifelineAvailabilityPulse === 'function') {
		window.syncLifelineAvailabilityPulse();
	}
};

window.resetClassicFreezeTimer = function() {
	_classicFreezeState.used = false;
	window.clearClassicFreezeTimer(false);
};

window.triggerClassicFreezeTimer = function() {
	if ((window.RapidFireEngine && window.RapidFireEngine.isActive) || (window.ShuffleEngine && window.ShuffleEngine.isActive) || (window.TournamentEngine && window.TournamentEngine.isActive)) {
		return false;
	}
	if (!window.GameVariables || !window.GameVariables.QuestionInProgress || window.GameVariables.IsNoTimerMode || window.GameVariables.IsSuperpowerActiveOnQuestion) {
		return false;
	}
	if ((Number(window.GameVariables.QuestionLevel) || 1) > 10) {
		return false;
	}
	if (_classicFreezeState.used || _classicFreezeState.active) {
		if (typeof showToastNotification === 'function') {
			showToastNotification(_classicFreezeState.active ? "❄️ Clock is already frozen!" : "❄️ Time Freeze already used this game.");
		}
		return false;
	}
	if (window.GameVariables.TimerPaused || soloTimerExactRemainingMs <= 0) {
		return false;
	}
	_classicFreezeState.used = true;
	_classicFreezeState.active = true;
	_classicFreezeState.left = 10;
	pauseTimer();
	if (typeof window.startFreezeTimerAudio === 'function') {
		window.startFreezeTimerAudio();
	}
	var dom = getTimerDom();
	if (dom.secondsDiv) dom.secondsDiv.classList.add('timer-frozen');
	var backdrop = document.getElementById('studioStageBackdrop');
	if (backdrop) backdrop.classList.add('is-timer-frozen');
	if (typeof window.syncLifelineAvailabilityPulse === 'function') {
		window.syncLifelineAvailabilityPulse();
	}
	if (typeof showToastNotification === 'function') {
		showToastNotification("❄️ Time Frozen for 10 seconds!");
	}
	_classicFreezeState.interval = setInterval(function() {
		if (!window.GameVariables || !window.GameVariables.QuestionInProgress || window.GameVariables.CurrentTargetAnswer) {
			window.clearClassicFreezeTimer(false);
			return;
		}
		_classicFreezeState.left -= 1;
		if (_classicFreezeState.left <= 0) {
			var canResume = !!(window.GameVariables && window.GameVariables.QuestionInProgress && !window.GameVariables.CurrentTargetAnswer && soloTimerExactRemainingMs > 0);
			window.clearClassicFreezeTimer(canResume);
			if (canResume) {
				window.GameVariables.TimerPaused = false;
				startTimer();
				if (typeof showToastNotification === 'function') {
					showToastNotification("⏱️ Time Freeze ended — clock resumed!");
				}
			}
		} else if (typeof window.syncLifelineAvailabilityPulse === 'function') {
			window.syncLifelineAvailabilityPulse();
		}
	}, 1000);
	return true;
};