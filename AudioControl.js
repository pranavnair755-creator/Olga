var blockedAudios = [];
var audioUnlocked = false;
window.isGameMuted = false;

function unlockAudioEngine(){
	audioUnlocked = true;
	// Resume Web Audio Context if present
	try {
		var AudioContext = window.AudioContext || window.webkitAudioContext;
		if (AudioContext) {
			if (!window._globalAudioCtx) {
				window._globalAudioCtx = new AudioContext();
			}
			if (window._globalAudioCtx.state === 'suspended') {
				window._globalAudioCtx.resume();
			}
		}
	} catch(e) {}

	// Play any blocked audios that were waiting for a user gesture
	while(blockedAudios.length > 0){
		var a = blockedAudios.shift();
		if(a && !a._cancelled){
			try {
				a.play().catch(function(err){
					console.warn('Playback error after unlock:', err);
				});
			} catch(e){}
		}
	}

	if (typeof window.syncChristmasHolidayMusicVolume === 'function') {
		window.syncChristmasHolidayMusicVolume();
	}
	if (window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function') {
		window.AudienceAudio.syncMuteAndVolume();
	}

	// Hide sound enable hint if visible
	var hint = document.getElementById('soundEnableHint');
	if (hint) {
		hint.style.display = 'none';
	}
}

// Attach user gesture listeners
if (typeof window !== 'undefined') {
	['click', 'keydown', 'pointerdown', 'touchstart'].forEach(function(evt){
		window.addEventListener(evt, function(){
			unlockAudioEngine();
		}, { passive: true });
	});
}

function getEffectiveMasterVolume(){
	if(window.isGameMuted) return 0;
	if(window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number'){
		return Math.max(0, Math.min(1, window.MillionaireFeatures.masterVolume));
	}
	return 1.0;
}

window.applyMuteToAllAudio = function(muted){
	window.isGameMuted = !!muted;
	var effectiveVol = getEffectiveMasterVolume();
	try {
		if(window.GameVariables){
			var keys = ['LongActiveSound','LongPassiveSound','ShortActiveSound','ShortPassiveSound','LifelineActiveSound','LifelinePassiveSound','GeneralSound'];
			for(var i = 0; i < keys.length; i++){
				var a = window.GameVariables[keys[i]];
				if(a){
					a.muted = window.isGameMuted;
					a.volume = effectiveVol;
				}
			}
		}
		if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
			window.MillionaireFeatures.currentRemixAudio.muted = window.isGameMuted;
			window.MillionaireFeatures.currentRemixAudio.volume = effectiveVol;
		}
		if(typeof window.syncChristmasHolidayMusicVolume === 'function'){
			window.syncChristmasHolidayMusicVolume();
		}
		if(window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function'){
			window.AudienceAudio.syncMuteAndVolume();
		}
		if(Array.isArray(blockedAudios)){
			for(var j = 0; j < blockedAudios.length; j++){
				if(blockedAudios[j]){
					blockedAudios[j].muted = window.isGameMuted;
					blockedAudios[j].volume = effectiveVol;
				}
			}
		}
	} catch(e){}
};

window.toggleGameMute = function(){
	window.applyMuteToAllAudio(!window.isGameMuted);
	var btn = document.getElementById('btnQuickMute');
	if(btn){
		btn.setAttribute('aria-pressed', window.isGameMuted ? 'true' : 'false');
		btn.classList.toggle('is-muted', window.isGameMuted);
		btn.title = window.isGameMuted ? 'Unmute game audio' : 'Mute game audio';
		btn.innerHTML = window.isGameMuted ? '<span>Muted</span>' : '<span>Sound</span>';
	}
	if(typeof window.saveStudioSettings === 'function'){
		window.saveStudioSettings();
	}
	if(typeof window.syncStudioSettingsUI === 'function'){
		window.syncStudioSettingsUI();
	}
	return window.isGameMuted;
};

function safePlay(audio){
	if(!audio) return;
	try{
		audio.muted = !!window.isGameMuted;
		audio.volume = getEffectiveMasterVolume();
		var p = audio.play();
		if(p && typeof p.catch === 'function'){
			p.catch(function(e){
				// Browser autoplay restriction: queue until user clicks or presses a key
				if(blockedAudios.indexOf(audio) === -1){
					blockedAudios.push(audio);
				}
				if(window.__activeLightsDownAudio === audio && typeof window.setStudioLightsDownBright === 'function'){
					var rigBlocked = document.querySelector('#studioStageBackdrop .studio-lighting-rig');
					if(rigBlocked) rigBlocked.classList.remove('is-lights-down-bright');
				}
				var hint = document.getElementById('soundEnableHint');
				if (hint) {
					hint.style.display = 'flex';
				}
			});
		}
	}catch(e){
		console.warn('safePlay error:', e);
	}
}

function cancelAudioPlayback(audio){
	if(!audio) return;
	audio._cancelled = true;
	try { audio.pause(); } catch(e){}
	if(Array.isArray(blockedAudios) && blockedAudios.length > 0){
		blockedAudios = blockedAudios.filter(function(a){
			return a && !a._cancelled;
		});
	}
}

/* Stop the long active sound */
function stopLongActiveSound(){
	try{
		if(window.GameVariables && window.GameVariables.LongActiveSound && window.GameVariables.RelieveActiveSound == false){
			var prevAudio = window.GameVariables.LongActiveSound;
			cancelAudioPlayback(prevAudio);
			if(window.__activeLightsDownAudio === prevAudio && typeof window.setStudioLightsDownBright === 'function'){
				window.setStudioLightsDownBright(false);
			}
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the long active sound with the specified filename */
function startLongActiveSound(filename){
	try{
		stopLongActiveSound();
		window.GameVariables.LongActiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.LongActiveSound._cancelled = false;
		if(String(filename || '').toLowerCase().indexOf('lights_down') !== -1 && typeof window.trackLightsDownAudioBrightness === 'function'){
			window.trackLightsDownAudioBrightness(window.GameVariables.LongActiveSound);
		}
		safePlay(window.GameVariables.LongActiveSound);
		window.GameVariables.RelieveActiveSound = false;
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the long passive sound */
function stopLongPassiveSound(opts){
	try{
		clearTimeout(window._fadeOutLongPassiveTimeout);
		window._fadeOutLongPassiveTimeout = null;
		if(window.GameVariables && window.GameVariables.LongPassiveSound){
			cancelAudioPlayback(window.GameVariables.LongPassiveSound);
		}
		if(!(opts && opts._keepChristmasAlternation) && typeof window.stopChristmasAlternatingMusic === 'function'){
			window.stopChristmasAlternatingMusic(220);
		}
	}
	catch(e){
		console.log(e);
	}
}

function fadeOutLongPassiveSound(vol){
	clearTimeout(window._fadeOutLongPassiveTimeout);
	window._fadeOutLongPassiveTimeout = null;
	if(!window.GameVariables || !window.GameVariables.LongPassiveSound) return;
	var curVol = (typeof vol === 'number') ? vol : (window.GameVariables.LongPassiveSound.volume || 0);
	if(curVol < 0.05){
		curVol = 0;
	}
	else {
		curVol = curVol - 0.05;
	}
	
	window.GameVariables.LongPassiveSound.volume = Math.max(0, Math.min(1, curVol));
	
	if(curVol > 0){
		window._fadeOutLongPassiveTimeout = setTimeout(function(){
			fadeOutLongPassiveSound(curVol);
		}, 50);
	}
	else {
		stopLongPassiveSound();
		if(window.GameVariables && window.GameVariables.LongPassiveSound){
			window.GameVariables.LongPassiveSound.volume = 0;
		}
	}
}

function resolveAudioSrc(filename){
	if(!filename) return "";
	if(filename.indexOf('/') === 0 || filename.indexOf('http://') === 0 || filename.indexOf('https://') === 0){
		return filename;
	}
	return "Sounds/" + filename;
}

/* Start the long passive sound with the specified filename */
function startLongPassiveSound(filename, loop, opts){
	try{
		clearTimeout(window._fadeOutLongPassiveTimeout);
		window._fadeOutLongPassiveTimeout = null;
		if(!(opts && opts._fromChristmasAlternator) && typeof window.stopChristmasAlternatingMusic === 'function'){
			window.stopChristmasAlternatingMusic(180);
		}
		stopLongPassiveSound({ _keepChristmasAlternation: true });
		window.GameVariables.LongPassiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.LongPassiveSound._cancelled = false;
		if(loop === false){
			window.GameVariables.LongPassiveSound.loop = false;
		} else if(loop === true){
			window.GameVariables.LongPassiveSound.loop = true;
		} else {
			// If loop argument is omitted:
			// Only loop if filename indicates an ambient bed or think track.
			// Lose sounds, wrong answers, win stingers, and narration must never loop.
			var fn = (filename || '').toLowerCase();
			if(fn.indexOf('lose') !== -1 || fn.indexOf('wrong') !== -1 || fn.indexOf('correct') !== -1 || fn.indexOf('explain') !== -1 || fn.indexOf('resume') !== -1){
				window.GameVariables.LongPassiveSound.loop = false;
			} else {
				window.GameVariables.LongPassiveSound.loop = true;
			}
		}
		safePlay(window.GameVariables.LongPassiveSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the short active sound */
function stopShortActiveSound(){
	try{
		if(window.GameVariables && window.GameVariables.ShortActiveSound){
			cancelAudioPlayback(window.GameVariables.ShortActiveSound);
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the short active sound with the specified filename */
function startShortActiveSound(filename){
	try{
		stopShortActiveSound();
		window.GameVariables.ShortActiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.ShortActiveSound._cancelled = false;
		safePlay(window.GameVariables.ShortActiveSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the short passive sound */
function stopShortPassiveSound(){
	try{
		if(window.GameVariables && window.GameVariables.ShortPassiveSound){
			cancelAudioPlayback(window.GameVariables.ShortPassiveSound);
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the short passive sound with the specified filename */
function startShortPassiveSound(filename){
	try{
		stopShortPassiveSound();
		window.GameVariables.ShortPassiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.ShortPassiveSound._cancelled = false;
		safePlay(window.GameVariables.ShortPassiveSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the lifeline active sound */
function stopLifelineActiveSound(){
	try{
		if(window.GameVariables && window.GameVariables.LifelineActiveSound){
			cancelAudioPlayback(window.GameVariables.LifelineActiveSound);
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the lifeline active sound with the specified filename */
function startLifelineActiveSound(filename){
	try{
		stopLifelineActiveSound();
		window.GameVariables.LifelineActiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.LifelineActiveSound._cancelled = false;
		safePlay(window.GameVariables.LifelineActiveSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the lifeline passive sound */
function stopLifelinePassiveSound(){
	try{
		if(window.GameVariables && window.GameVariables.LifelinePassiveSound){
			cancelAudioPlayback(window.GameVariables.LifelinePassiveSound);
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the lifeline passive sound with the specified filename */
function startLifelinePassiveSound(filename){
	try{
		stopLifelinePassiveSound();
		window.GameVariables.LifelinePassiveSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.LifelinePassiveSound._cancelled = false;
		safePlay(window.GameVariables.LifelinePassiveSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the general sound (e.g., main theme / intro cue) */
function stopGeneralSound(){
	try{
		if(window.GameVariables && window.GameVariables.GeneralSound){
			var prevGeneral = window.GameVariables.GeneralSound;
			prevGeneral._cancelled = true;
			prevGeneral.pause();
			try { prevGeneral.currentTime = 0; } catch(e){}
			if(window.__activeLightsDownAudio === prevGeneral && typeof window.setStudioLightsDownBright === 'function'){
				window.setStudioLightsDownBright(false);
			}
		}
		if(Array.isArray(blockedAudios) && blockedAudios.length > 0){
			blockedAudios = blockedAudios.filter(function(a){
				return a && !a._cancelled;
			});
		}
	}
	catch(e){
		console.log(e);
	}
}

/* Start the general sound with the specified filename */
function startGeneralSound(filename, loop){
	try{
		stopGeneralSound();
		window.GameVariables.GeneralSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.GeneralSound._cancelled = false;
		if(loop === true){
			window.GameVariables.GeneralSound.loop = true;
		}
		if(String(filename || '').toLowerCase().indexOf('lights_down') !== -1 && typeof window.trackLightsDownAudioBrightness === 'function'){
			window.trackLightsDownAudioBrightness(window.GameVariables.GeneralSound);
		}
		safePlay(window.GameVariables.GeneralSound);
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* CHRISTMAS SPECIAL: FESTIVE HOLIDAY BACKGROUND MUSIC LOOP + STANDARD SUSPENSE BED ALTERNATOR          */
/**********************************************************************************************************/
(function(){
	var holidayLoopState = {
		isPlaying: false,
		schedulerId: null,
		masterGain: null,
		dryBus: null,
		delayNode: null,
		noiseBuffer: null,
		stepIndex: 0,
		nextNoteTime: 0,
		fadeTimeoutId: null
	};

	var alternatorState = {
		active: false,
		timerId: null,
		standardTrack: 'q1_to_q5_bed.mp3',
		currentPhase: 'suspense',
		cycleMs: 18000
	};

	function getHolidayTargetGain(){
		if(window.isGameMuted) return 0;
		var mv = (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
			? window.MillionaireFeatures.masterVolume
			: 0.85;
		return Math.max(0, Math.min(0.65, 0.42 * mv));
	}

	function ensureHolidayAudioGraph(){
		var AudioCtx = window.AudioContext || window.webkitAudioContext;
		if(!AudioCtx) return null;
		if(!window._globalAudioCtx){
			window._globalAudioCtx = new AudioCtx();
		}
		var ctx = window._globalAudioCtx;
		if(ctx.state === 'suspended'){
			try { ctx.resume(); } catch(e){}
		}

		if(!holidayLoopState.masterGain || holidayLoopState.masterGain.context !== ctx){
			var master = ctx.createGain();
			master.gain.setValueAtTime(0, ctx.currentTime);
			master.connect(ctx.destination);

			var dry = ctx.createGain();
			dry.gain.setValueAtTime(0.88, ctx.currentTime);
			dry.connect(master);

			// Gentle concert-hall shimmer delay for celesta bells & winter harp
			var delay = ctx.createDelay(1.0);
			delay.delayTime.setValueAtTime(0.3125, ctx.currentTime);
			var lp = ctx.createBiquadFilter();
			lp.type = 'lowpass';
			lp.frequency.setValueAtTime(2600, ctx.currentTime);
			var fb = ctx.createGain();
			fb.gain.setValueAtTime(0.28, ctx.currentTime);
			var wet = ctx.createGain();
			wet.gain.setValueAtTime(0.26, ctx.currentTime);

			delay.connect(lp);
			lp.connect(fb);
			fb.connect(delay);
			lp.connect(wet);
			wet.connect(master);

			// Soft filtered white-noise buffer for brushed sleigh bells
			var bufLen = Math.floor(ctx.sampleRate * 0.12);
			var noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
			var data = noiseBuf.getChannelData(0);
			for(var i = 0; i < bufLen; i++){
				data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
			}

			holidayLoopState.masterGain = master;
			holidayLoopState.dryBus = dry;
			holidayLoopState.delayNode = delay;
			holidayLoopState.noiseBuffer = noiseBuf;
		}
		return ctx;
	}

	function scheduleBellNote(ctx, freq, time, duration, gainVal){
		if(!freq || !holidayLoopState.dryBus) return;
		var osc1 = ctx.createOscillator();
		var osc2 = ctx.createOscillator();
		var env = ctx.createGain();

		osc1.type = 'sine';
		osc1.frequency.setValueAtTime(freq, time);
		osc2.type = 'triangle';
		osc2.frequency.setValueAtTime(freq * 2.0, time);

		var harmGain = ctx.createGain();
		harmGain.gain.setValueAtTime(0.18, time);

		env.gain.setValueAtTime(0.0001, time);
		env.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), time + 0.015);
		env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

		osc1.connect(env);
		osc2.connect(harmGain);
		harmGain.connect(env);
		env.connect(holidayLoopState.dryBus);
		env.connect(holidayLoopState.delayNode);

		osc1.start(time);
		osc2.start(time);
		osc1.stop(time + duration + 0.03);
		osc2.stop(time + duration + 0.03);
	}

	function scheduleHarpNote(ctx, freq, time, duration, gainVal){
		if(!freq || !holidayLoopState.dryBus) return;
		var osc = ctx.createOscillator();
		var filt = ctx.createBiquadFilter();
		var env = ctx.createGain();

		osc.type = 'triangle';
		osc.frequency.setValueAtTime(freq, time);
		filt.type = 'lowpass';
		filt.frequency.setValueAtTime(1900, time);
		filt.frequency.exponentialRampToValueAtTime(620, time + duration);

		env.gain.setValueAtTime(0.0001, time);
		env.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), time + 0.012);
		env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

		osc.connect(filt);
		filt.connect(env);
		env.connect(holidayLoopState.dryBus);
		env.connect(holidayLoopState.delayNode);

		osc.start(time);
		osc.stop(time + duration + 0.03);
	}

	function schedulePadChord(ctx, freqs, time, duration, gainVal){
		if(!freqs || !freqs.length || !holidayLoopState.dryBus) return;
		var filt = ctx.createBiquadFilter();
		filt.type = 'lowpass';
		filt.frequency.setValueAtTime(920, time);

		var env = ctx.createGain();
		env.gain.setValueAtTime(0.0001, time);
		env.gain.linearRampToValueAtTime(gainVal, time + 0.25);
		env.gain.setValueAtTime(gainVal, time + Math.max(0.3, duration - 0.35));
		env.gain.linearRampToValueAtTime(0.0001, time + duration);

		filt.connect(env);
		env.connect(holidayLoopState.dryBus);

		for(var i = 0; i < freqs.length; i++){
			var osc = ctx.createOscillator();
			osc.type = (i === 0) ? 'sine' : 'triangle';
			osc.frequency.setValueAtTime(freqs[i], time);
			osc.connect(filt);
			osc.start(time);
			osc.stop(time + duration + 0.05);
		}
	}

	function scheduleSleighShimmer(ctx, time, accent){
		if(!holidayLoopState.noiseBuffer || !holidayLoopState.dryBus) return;
		var src = ctx.createBufferSource();
		src.buffer = holidayLoopState.noiseBuffer;

		var bp = ctx.createBiquadFilter();
		bp.type = 'bandpass';
		bp.frequency.setValueAtTime(accent ? 7400 : 6200, time);
		bp.Q.setValueAtTime(2.6, time);

		var env = ctx.createGain();
		env.gain.setValueAtTime(accent ? 0.055 : 0.032, time);
		env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

		src.connect(bp);
		bp.connect(env);
		env.connect(holidayLoopState.dryBus);
		src.start(time);
		src.stop(time + 0.11);
	}

	// Original warm broadcast winter celesta & sleigh-bell loop (F major, 8-bar / 32-step cycle at ~96 BPM eighth notes)
	var MELODY = [
		698.46, 0, 880.00, 1046.50, 987.77, 880.00, 783.99, 659.25,
		698.46, 0, 783.99, 880.00, 698.46, 0, 523.25, 0,
		698.46, 0, 880.00, 1046.50, 1174.66, 1046.50, 987.77, 880.00,
		783.99, 0, 880.00, 659.25, 698.46, 0, 0, 0
	];
	var HARP_ARP = [
		174.61, 261.63, 349.23, 440.00, 196.00, 293.66, 392.00, 493.88,
		174.61, 261.63, 349.23, 440.00, 130.81, 196.00, 261.63, 329.63,
		233.08, 349.23, 466.16, 587.33, 220.00, 329.63, 440.00, 523.25,
		196.00, 293.66, 392.00, 523.25, 174.61, 261.63, 349.23, 440.00
	];
	var BAR_CHORDS = {
		0:  [174.61, 261.63, 349.23], // F major
		4:  [196.00, 293.66, 392.00], // G minor/major color
		8:  [174.61, 261.63, 349.23], // F major
		12: [130.81, 261.63, 329.63], // C major
		16: [233.08, 349.23, 466.16], // Bb major
		20: [220.00, 329.63, 440.00], // A minor
		24: [196.00, 293.66, 392.00], // G minor / C7 sus
		28: [174.61, 261.63, 349.23]  // F major resolve
	};

	function scheduleHolidayStep(ctx, stepIdx, time){
		var stepDur = 0.3125;
		var barStep = stepIdx % 32;
		var melFreq = MELODY[barStep];
		if(melFreq){
			scheduleBellNote(ctx, melFreq, time, 0.56, 0.16);
		}
		var harpFreq = HARP_ARP[barStep];
		if(harpFreq){
			scheduleHarpNote(ctx, harpFreq, time, 0.42, 0.11);
		}
		if(BAR_CHORDS[barStep]){
			var padDur = (barStep === 0 || barStep === 24) ? stepDur * 8 : stepDur * 4;
			schedulePadChord(ctx, BAR_CHORDS[barStep], time, padDur, 0.11);
		}
		if(barStep % 2 === 1){
			scheduleSleighShimmer(ctx, time, barStep % 4 === 3);
		}
	}

	window.syncChristmasHolidayMusicVolume = function(){
		if(!holidayLoopState.masterGain) return;
		var ctx = holidayLoopState.masterGain.context;
		var target = holidayLoopState.isPlaying ? getHolidayTargetGain() : 0;
		try {
			holidayLoopState.masterGain.gain.cancelScheduledValues(ctx.currentTime);
			holidayLoopState.masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
		} catch(e){}
	};

	window.isFestiveHolidayMusicPlaying = function(){
		return !!holidayLoopState.isPlaying;
	};

	window.isChristmasSpecialModeActive = function(){
		if(window.GameVariables && typeof window.GameVariables.IsChristmasSpecialMode === 'boolean'){
			return window.GameVariables.IsChristmasSpecialMode;
		}
		return true;
	};

	window.playFestiveHolidayMusicLoop = function(options){
		var opts = options || {};
		var ctx = ensureHolidayAudioGraph();
		if(!ctx) return false;

		clearTimeout(holidayLoopState.fadeTimeoutId);
		holidayLoopState.fadeTimeoutId = null;

		if(!opts._preserveStep){
			holidayLoopState.stepIndex = 0;
		}
		if(!holidayLoopState.isPlaying){
			holidayLoopState.isPlaying = true;
			holidayLoopState.nextNoteTime = ctx.currentTime + 0.05;
			clearInterval(holidayLoopState.schedulerId);
			var isLiteLoop = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
			holidayLoopState.schedulerId = setInterval(function(){
				if(!holidayLoopState.isPlaying || !window._globalAudioCtx || document.hidden) return;
				var nowTime = window._globalAudioCtx.currentTime;
				if(holidayLoopState.nextNoteTime < nowTime - 0.35){
					holidayLoopState.nextNoteTime = nowTime + 0.05;
				}
				var lookAhead = isLiteLoop ? 0.3 : 0.25;
				while(holidayLoopState.nextNoteTime < nowTime + lookAhead){
					scheduleHolidayStep(window._globalAudioCtx, holidayLoopState.stepIndex, holidayLoopState.nextNoteTime);
					holidayLoopState.nextNoteTime += 0.3125;
					holidayLoopState.stepIndex = (holidayLoopState.stepIndex + 1) % 32;
				}
			}, isLiteLoop ? 120 : 75);
		}

		var fadeSec = Math.max(0.08, (opts.fadeInMs || 650) / 1000);
		try {
			holidayLoopState.masterGain.gain.cancelScheduledValues(ctx.currentTime);
			holidayLoopState.masterGain.gain.setValueAtTime(holidayLoopState.masterGain.gain.value, ctx.currentTime);
			holidayLoopState.masterGain.gain.linearRampToValueAtTime(getHolidayTargetGain(), ctx.currentTime + fadeSec);
		} catch(e){}
		return true;
	};

	window.stopFestiveHolidayMusicLoop = function(fadeMs){
		clearInterval(holidayLoopState.schedulerId);
		holidayLoopState.schedulerId = null;
		holidayLoopState.isPlaying = false;
		clearTimeout(holidayLoopState.fadeTimeoutId);

		if(holidayLoopState.masterGain){
			var ctx = holidayLoopState.masterGain.context;
			var sec = Math.max(0.05, (typeof fadeMs === 'number' ? fadeMs : 300) / 1000);
			try {
				holidayLoopState.masterGain.gain.cancelScheduledValues(ctx.currentTime);
				holidayLoopState.masterGain.gain.setValueAtTime(holidayLoopState.masterGain.gain.value, ctx.currentTime);
				holidayLoopState.masterGain.gain.linearRampToValueAtTime(0, ctx.currentTime + sec);
			} catch(e){}
		}
	};

	function runAlternatingPhase(phase){
		if(!alternatorState.active) return;
		alternatorState.currentPhase = phase;
		if(window.GameVariables){
			window.GameVariables.ChristmasMusicPhase = phase;
		}
		if(phase === 'holiday'){
			if(window.GameVariables && window.GameVariables.LongPassiveSound && !window.GameVariables.LongPassiveSound.paused){
				try { window.GameVariables.LongPassiveSound.pause(); } catch(e){}
			}
			window.playFestiveHolidayMusicLoop({ fadeInMs: 650 });
		} else {
			window.stopFestiveHolidayMusicLoop(450);
			startLongPassiveSound(alternatorState.standardTrack, true, { _fromChristmasAlternator: true });
		}
		if(typeof window.syncChristmasSpecialUI === 'function'){
			window.syncChristmasSpecialUI();
		}
	}

	window.startChristmasAlternatingMusic = function(standardTrackFilename, options){
		var opts = options || {};
		alternatorState.standardTrack = standardTrackFilename || alternatorState.standardTrack || 'q1_to_q5_bed.mp3';
		alternatorState.cycleMs = opts.cycleMs || 18000;
		clearInterval(alternatorState.timerId);
		alternatorState.active = true;

		var initialPhase = opts.initialPhase;
		if(!initialPhase){
			var prev = (window.GameVariables && window.GameVariables.ChristmasMusicPhase) || alternatorState.currentPhase || 'suspense';
			initialPhase = (prev === 'holiday') ? 'suspense' : 'holiday';
		}

		runAlternatingPhase(initialPhase);

		alternatorState.timerId = setInterval(function(){
			if(!alternatorState.active || !window.isChristmasSpecialModeActive()){
				window.stopChristmasAlternatingMusic(250);
				return;
			}
			var nextPhase = (alternatorState.currentPhase === 'holiday') ? 'suspense' : 'holiday';
			runAlternatingPhase(nextPhase);
		}, alternatorState.cycleMs);
	};

	window.stopChristmasAlternatingMusic = function(fadeMs){
		alternatorState.active = false;
		clearInterval(alternatorState.timerId);
		alternatorState.timerId = null;
		window.stopFestiveHolidayMusicLoop(fadeMs);
		if(typeof window.syncChristmasSpecialUI === 'function'){
			window.syncChristmasSpecialUI();
		}
	};

	window.syncChristmasSpecialUI = function(){
		var isActive = window.isChristmasSpecialModeActive();
		var btnTop = document.getElementById('btnChristmasSpecial');
		if(btnTop){
			btnTop.classList.toggle('is-active', isActive);
			btnTop.setAttribute('aria-pressed', isActive ? 'true' : 'false');
			btnTop.title = isActive
				? 'Christmas Special Soundtrack ON (alternates Holiday Loop & Suspense Beds)'
				: 'Christmas Special Soundtrack OFF (standard beds only)';
		}
		var btnModal = document.getElementById('btnModalChristmasSpecial');
		if(btnModal){
			btnModal.classList.toggle('active', isActive);
		}
		var hcpXmasBtn = document.getElementById('hcpXmasAudioToggleBtn');
		if(hcpXmasBtn){
			hcpXmasBtn.classList.toggle('is-audio-on', isActive);
			hcpXmasBtn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
			var xmasSpan = hcpXmasBtn.querySelector('.btn-text');
			if(xmasSpan) xmasSpan.textContent = isActive ? 'Holiday: On' : 'Holiday: Off';
		}
		var hostXmasCb = document.getElementById('hostXmasAudioToggle');
		if(hostXmasCb){
			hostXmasCb.checked = isActive;
		}
		var statusBadge = document.getElementById('christmasSpecialStatusBadge');
		if(statusBadge){
			statusBadge.textContent = isActive
				? (holidayLoopState.isPlaying ? 'Holiday Loop Playing' : 'Active • Alternating')
				: 'Off';
		}
		var lightingRig = document.querySelector('#studioStageBackdrop .studio-lighting-rig');
		if(lightingRig){
			var isShuffleActive = !!(window.ShuffleEngine && window.ShuffleEngine.isActive);
			lightingRig.classList.toggle('is-christmas-mode', isActive && !isShuffleActive);
		}
	};

	window.setChristmasSpecialMode = function(enabled){
		var next = (typeof enabled === 'boolean') ? enabled : !window.isChristmasSpecialModeActive();
		if(window.GameVariables){
			window.GameVariables.IsChristmasSpecialMode = next;
		}
		window.syncChristmasSpecialUI();

		var isGauntletPlaying = !!(window.GauntletEngine && window.GauntletEngine.isActive && (window.GauntletEngine.phase === 'question_prompt' || window.GauntletEngine.phase === 'question' || window.GauntletEngine.phase === 'locked'));
		var isRoundPlaying = !!(
			(window.GameVariables && window.GameVariables.QuestionInProgress) ||
			(window.TournamentEngine && window.TournamentEngine.isActive && window.TournamentEngine.stageStep && window.TournamentEngine.stageStep !== 'idle') ||
			(window.RapidFireEngine && window.RapidFireEngine.isActive) ||
			isGauntletPlaying
		);

		if(next){
			if(isRoundPlaying){
				var track = alternatorState.standardTrack || 'q1_to_q5_bed.mp3';
				if(window.TournamentEngine && window.TournamentEngine.isActive){
					track = '/public/assets/aistudio/30sec_UK_41885c7f.wav';
				} else if(window.RapidFireEngine && window.RapidFireEngine.isActive){
					track = '/public/assets/aistudio/Fastest_Finger_First_Correct_Order__Rave_Style_ver._1__-_Who_Wants_to_Be_a_Millionaire__fanmade___cOtlBPwMR20__556cf530.mp3';
				} else if(isGauntletPlaying){
					track = (typeof window.GauntletEngine.getCurrentRoundBed === 'function')
						? window.GauntletEngine.getCurrentRoundBed()
						: 'q1_to_q5_bed.mp3';
				} else if(window.GameVariables && window.GameVariables.RoundBackgroundSounds){
					var lvl = window.GameVariables.QuestionLevel || 1;
					track = window.GameVariables.RoundBackgroundSounds[lvl - 1] || track;
				}
				window.startChristmasAlternatingMusic(track, { initialPhase: 'holiday' });
			}
			if(typeof showToastNotification === 'function'){
				showToastNotification('🎄 Christmas Special Mode ON — Holiday music loop alternates with suspense beds!');
			}
		} else {
			window.stopChristmasAlternatingMusic(320);
			if(isRoundPlaying){
				if(window.TournamentEngine && window.TournamentEngine.isActive){
					startLongPassiveSound('/public/assets/aistudio/30sec_UK_41885c7f.wav', true);
				} else if(window.RapidFireEngine && window.RapidFireEngine.isActive){
					startLongPassiveSound('/public/assets/aistudio/Fastest_Finger_First_Correct_Order__Rave_Style_ver._1__-_Who_Wants_to_Be_a_Millionaire__fanmade___cOtlBPwMR20__556cf530.mp3', true);
				} else if(isGauntletPlaying){
					var gBed = (typeof window.GauntletEngine.getCurrentRoundBed === 'function')
						? window.GauntletEngine.getCurrentRoundBed()
						: 'q1_to_q5_bed.mp3';
					startLongPassiveSound(gBed, true);
				} else if(typeof playBackgroundSound === 'function'){
					if(window.GameVariables) window.GameVariables.FirstTierBackgroundSoundPlaying = false;
					playBackgroundSound();
				}
			}
			if(typeof showToastNotification === 'function'){
				showToastNotification('🎧 Christmas Special Mode OFF — Standard suspense beds only.');
			}
		}
		if(typeof window.saveStudioSettings === 'function'){
			window.saveStudioSettings();
		}
		if(typeof window.syncStudioSettingsUI === 'function'){
			window.syncStudioSettingsUI();
		}
		return next;
	};
})();
