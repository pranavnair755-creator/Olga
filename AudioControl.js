var blockedAudios = [];
var audioUnlocked = false;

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

window.isGameMuted = false;
window.isMusicMuted = false;
window.activeQuickAudioTrack = 'auto';
window.musicVolumeLevel = 1.0;
window.sfxVolumeLevel = 1.0;
window.audioDuckingEnabled = true;
window.activeSoundtrackPack = 'classic';
window._musicDuckFactor = 1.0;
window._musicDuckActive = false;
window._musicDuckTimer = null;

try {
	if (window.localStorage) {
		if (window.localStorage.getItem('wwtbam_music_muted') === '1') {
			window.isMusicMuted = true;
		}
		var savedMusicVol = parseFloat(window.localStorage.getItem('wwtbam_music_vol'));
		if (!isNaN(savedMusicVol) && savedMusicVol >= 0 && savedMusicVol <= 1) {
			window.musicVolumeLevel = savedMusicVol;
		}
		var savedSfxVol = parseFloat(window.localStorage.getItem('wwtbam_sfx_vol'));
		if (!isNaN(savedSfxVol) && savedSfxVol >= 0 && savedSfxVol <= 1) {
			window.sfxVolumeLevel = savedSfxVol;
		}
		var savedDuck = window.localStorage.getItem('wwtbam_audio_duck');
		if (savedDuck === '0') {
			window.audioDuckingEnabled = false;
		}
		var savedPack = window.localStorage.getItem('wwtbam_soundtrack_pack');
		if (savedPack === 'shuffle' || savedPack === 'classic') {
			window.activeSoundtrackPack = savedPack;
		}
	}
} catch (e) {}

function getEffectiveMasterVolume(){
	if(window.isGameMuted) return 0;
	if(window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number'){
		return Math.max(0, Math.min(1, window.MillionaireFeatures.masterVolume));
	}
	return 1.0;
}

function getEffectiveSfxVolume(){
	if(window.isGameMuted) return 0;
	return Math.max(0, Math.min(1, getEffectiveMasterVolume() * (typeof window.sfxVolumeLevel === 'number' ? window.sfxVolumeLevel : 1.0)));
}

function getEffectiveMusicVolume(){
	if(window.isGameMuted || window.isMusicMuted) return 0;
	var duck = (window.audioDuckingEnabled && typeof window._musicDuckFactor === 'number') ? window._musicDuckFactor : 1.0;
	return Math.max(0, Math.min(1, getEffectiveMasterVolume() * (typeof window.musicVolumeLevel === 'number' ? window.musicVolumeLevel : 1.0) * duck));
}

window.setMusicVolume = function(val){
	var num = Math.max(0, Math.min(1, parseFloat(val)));
	if (isNaN(num)) num = 1.0;
	window.musicVolumeLevel = num;
	try { if (window.localStorage) window.localStorage.setItem('wwtbam_music_vol', String(num)); } catch (e) {}
	window.applyMuteToAllAudio(window.isGameMuted);
	window.syncQuickAudioUI();
};

window.setSfxVolume = function(val){
	var num = Math.max(0, Math.min(1, parseFloat(val)));
	if (isNaN(num)) num = 1.0;
	window.sfxVolumeLevel = num;
	try { if (window.localStorage) window.localStorage.setItem('wwtbam_sfx_vol', String(num)); } catch (e) {}
	window.applyMuteToAllAudio(window.isGameMuted);
	window.syncQuickAudioUI();
};

window.toggleAudioDucking = function(force){
	window.audioDuckingEnabled = (typeof force === 'boolean') ? force : !window.audioDuckingEnabled;
	try { if (window.localStorage) window.localStorage.setItem('wwtbam_audio_duck', window.audioDuckingEnabled ? '1' : '0'); } catch (e) {}
	if (!window.audioDuckingEnabled) {
		window._musicDuckActive = false;
		window._musicDuckFactor = 1.0;
		clearInterval(window._musicDuckTimer);
		window._musicDuckTimer = null;
	}
	window.applyMuteToAllAudio(window.isGameMuted);
	window.syncQuickAudioUI();
	return window.audioDuckingEnabled;
};

window.setMusicDucking = function(active){
	var shouldDuck = !!(active && window.audioDuckingEnabled);
	window._musicDuckActive = shouldDuck;
	var target = shouldDuck ? 0.36 : 1.0;
	clearInterval(window._musicDuckTimer);
	window._musicDuckTimer = null;
	var start = (typeof window._musicDuckFactor === 'number') ? window._musicDuckFactor : 1.0;
	if (Math.abs(target - start) < 0.02 || window.isGameMuted || window.isMusicMuted) {
		window._musicDuckFactor = target;
		window.applyMuteToAllAudio(window.isGameMuted);
		return;
	}
	var steps = shouldDuck ? 8 : 14;
	var count = 0;
	window._musicDuckTimer = setInterval(function(){
		count++;
		var t = Math.min(1, count / steps);
		window._musicDuckFactor = start + (target - start) * t;
		window.applyMuteToAllAudio(window.isGameMuted);
		if (count >= steps) {
			clearInterval(window._musicDuckTimer);
			window._musicDuckTimer = null;
		}
	}, 28);
};

window.SOUNDTRACK_PACKS = {
	classic: {
		label: 'Classic',
		beds: [
			'/public/assets/aistudio/Q1-5_18fc82cd.mpeg',
			'/public/assets/aistudio/Q1-5_18fc82cd.mpeg',
			'/public/assets/aistudio/Q1-5_18fc82cd.mpeg',
			'/public/assets/aistudio/Q1-5_18fc82cd.mpeg',
			'/public/assets/aistudio/Q1-5_18fc82cd.mpeg',
			'/public/assets/aistudio/Q6_Music_7b82beac.mp3',
			'/public/assets/aistudio/Q7_Music_55ceb6e4.mp3',
			'/public/assets/aistudio/Q8_Music_a6b6e892.mp3',
			'/public/assets/aistudio/Q9_Music_8f62c081.mp3',
			'/public/assets/aistudio/Q10_Music_197eae2e.mp3',
			'/public/assets/aistudio/Q11_Music_398c6ac4.mp3',
			'/public/assets/aistudio/Q12_Music_db052bc3.mp3',
			'/public/assets/aistudio/Q13_Music_d3bc119c.mp3',
			'/public/assets/aistudio/Q14_Music_21900ae7.mp3',
			'/public/assets/aistudio/Q15_Music_2fa1f24b.mp3'
		],
		finalAnswers: [
			'/public/assets/aistudio/15_Q1_-_Final_Answer_053f410f.ogg',
			'/public/assets/aistudio/16_Q2_-_Final_Answer_97fbbaee.ogg',
			'/public/assets/aistudio/17_Q3_-_Final_Answer_8f32ebb3.ogg',
			'/public/assets/aistudio/18_Q4_-_Final_Answer_76c1f883.ogg',
			'/public/assets/aistudio/19_Q5_-_Final_Answer_eec1301b.ogg',
			'final_answer_1.mp3','final_answer_2.mp3','final_answer_3.mp3','final_answer_4.mp3','final_answer_5.mp3',
			'final_answer_1.mp3','final_answer_2.mp3','final_answer_3.mp3','final_answer_4.mp3','final_answer_5.mp3'
		]
	},
	shuffle: {
		label: 'Shuffle',
		beds: [
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
			'/public/assets/aistudio/Q11_Shuffle_db5ae03a.ogg',
			'/public/assets/aistudio/Q12_Shuffle_40cd8a0f.ogg',
			'/public/assets/aistudio/Q13_Shuffle_4fc129bb.ogg',
			'/public/assets/aistudio/Q14_Shuffle_a0258aa9.ogg',
			'/public/assets/aistudio/Q14_Shuffle_a0258aa9.ogg'
		],
		finalAnswers: [
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
			'/public/assets/aistudio/ShuffleFinal_066d91ce.ogg'
		]
	}
};

window.applySoundtrackPack = function(packId, silent){
	var clean = (packId === 'shuffle') ? 'shuffle' : 'classic';
	window.activeSoundtrackPack = clean;
	try { if (window.localStorage) window.localStorage.setItem('wwtbam_soundtrack_pack', clean); } catch (e) {}
	var pack = window.SOUNDTRACK_PACKS[clean];
	if (window.GameVariables && !window.GameVariables.IsTenQuestionFormat) {
		window.GameVariables.RoundBackgroundSounds = pack.beds.slice();
		window.GameVariables.FinalAnswerSounds = pack.finalAnswers.slice();
		window.GameVariables.FirstTierBackgroundSoundPlaying = false;
	}
	if (!silent && window.GameVariables && window.GameVariables.QuestionInProgress && !window.GameVariables.IsTenQuestionFormat && typeof playBackgroundSound === 'function') {
		playBackgroundSound();
	}
	window.syncQuickAudioUI();
	if (!silent && typeof showToastNotification === 'function') {
		showToastNotification('Soundtrack pack: ' + pack.label);
	}
	return clean;
};

window.TRACK_VOLUME_SCALE = {
	'Q1-5_18fc82cd.mpeg': 0.22,
	'Q15_Music_2fa1f24b.mp3': 0.52,
	'Super_Question_b7099e2a.mpeg': 0.95,
	'2x_Super_Power_a62b7bf8.mpeg': 0.55,
	'Transition_When_2x_Super_Power_Activate_f072a2d3.mp3': 0.85,
	'15_Q1_-_Final_Answer_053f410f.ogg': 0.55,
	'16_Q2_-_Final_Answer_97fbbaee.ogg': 0.55,
	'17_Q3_-_Final_Answer_8f32ebb3.ogg': 0.55,
	'18_Q4_-_Final_Answer_76c1f883.ogg': 0.55,
	'19_Q5_-_Final_Answer_eec1301b.ogg': 0.55,
	'Kaun_Banega_Crorepati_-_Timer__2013_-_2014__-_Kaweh_Bassiri_1f64a7af.mp3': 0.85,
	'Q1-5_bed.mp3_4a64197d.mpeg': 0.72
};

window.getTrackVolumeScale = function(audioOrSrc){
	var src = '';
	if(typeof audioOrSrc === 'string'){
		src = audioOrSrc;
	} else if(audioOrSrc && audioOrSrc.src){
		src = audioOrSrc.src;
	}
	if(!src) return 1.0;
	var map = window.TRACK_VOLUME_SCALE || {};
	for(var key in map){
		if(Object.prototype.hasOwnProperty.call(map, key) && src.indexOf(key) !== -1){
			return map[key];
		}
	}
	return 1.0;
};

window.applyMuteToAllAudio = function(muted){
	window.isGameMuted = !!muted;
	var sfxVol = getEffectiveSfxVolume();
	var musicVol = getEffectiveMusicVolume();
	var musicMuted = !!(window.isGameMuted || window.isMusicMuted);
	try {
		if(window.GameVariables){
			var sfxKeys = ['LongActiveSound','ShortActiveSound','ShortPassiveSound','LifelineActiveSound','LifelinePassiveSound','GeneralSound'];
			for(var i = 0; i < sfxKeys.length; i++){
				var a = window.GameVariables[sfxKeys[i]];
				if(a){
					a.muted = window.isGameMuted;
					a.volume = Math.max(0, Math.min(1, sfxVol * window.getTrackVolumeScale(a)));
				}
			}
			var lps = window.GameVariables.LongPassiveSound;
			if(lps){
				lps.muted = !!(musicMuted || window.__isFreezeQuestionBedMuted);
				lps.volume = Math.max(0, Math.min(1, musicVol * window.getTrackVolumeScale(lps)));
			}
		}
		if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
			window.MillionaireFeatures.currentRemixAudio.muted = musicMuted;
			window.MillionaireFeatures.currentRemixAudio.volume = Math.max(0, Math.min(1, musicVol * window.getTrackVolumeScale(window.MillionaireFeatures.currentRemixAudio)));
		}
		if(window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function'){
			window.AudienceAudio.syncMuteAndVolume();
		}
		if(Array.isArray(blockedAudios)){
			for(var j = 0; j < blockedAudios.length; j++){
				var ba = blockedAudios[j];
				if(!ba) continue;
				var isMusicEl = !!(window.GameVariables && ba === window.GameVariables.LongPassiveSound) || !!(window.MillionaireFeatures && ba === window.MillionaireFeatures.currentRemixAudio);
				var isLpsEl = !!(window.GameVariables && ba === window.GameVariables.LongPassiveSound);
				ba.muted = isMusicEl ? !!(musicMuted || (isLpsEl && window.__isFreezeQuestionBedMuted)) : window.isGameMuted;
				ba.volume = Math.max(0, Math.min(1, (isMusicEl ? musicVol : sfxVol) * window.getTrackVolumeScale(ba)));
			}
		}
	} catch(e){}
};

window.syncQuickAudioUI = function(){
	var btn = document.getElementById('btnQuickMute');
	if(btn){
		btn.setAttribute('aria-pressed', window.isGameMuted ? 'true' : 'false');
		btn.classList.toggle('is-muted', !!window.isGameMuted);
		btn.classList.toggle('is-music-muted', !window.isGameMuted && !!window.isMusicMuted);
		if(window.isGameMuted){
			btn.title = 'Unmute all game audio';
			btn.innerHTML = '<span>Muted</span>';
		} else if(window.isMusicMuted){
			btn.title = 'Music muted (SFX active) — click to mute all or open Audio menu';
			btn.innerHTML = '<span>SFX Only</span>';
		} else {
			btn.title = 'Mute / Unmute game sound';
			btn.innerHTML = '<span>Sound</span>';
		}
	}
	var allToggle = document.getElementById('qaMuteAllBtn');
	if(allToggle){
		allToggle.classList.toggle('is-active', !window.isGameMuted);
		allToggle.setAttribute('aria-pressed', window.isGameMuted ? 'true' : 'false');
		allToggle.textContent = window.isGameMuted ? 'All Audio: Muted' : 'All Audio: On';
	}
	var musicToggle = document.getElementById('qaMuteMusicBtn');
	if(musicToggle){
		musicToggle.classList.toggle('is-active', !window.isMusicMuted && !window.isGameMuted);
		musicToggle.setAttribute('aria-pressed', window.isMusicMuted ? 'true' : 'false');
		musicToggle.textContent = window.isMusicMuted ? 'Music: Muted' : 'Music: On';
	}
	var duckToggle = document.getElementById('qaDuckToggleBtn');
	if(duckToggle){
		duckToggle.classList.toggle('is-active', !!window.audioDuckingEnabled);
		duckToggle.setAttribute('aria-pressed', window.audioDuckingEnabled ? 'true' : 'false');
		duckToggle.textContent = window.audioDuckingEnabled ? 'Auto-Duck: On' : 'Auto-Duck: Off';
	}
	var musicSl = document.getElementById('qaMusicVolSlider');
	var musicVal = document.getElementById('qaMusicVolVal');
	var mPct = Math.round((typeof window.musicVolumeLevel === 'number' ? window.musicVolumeLevel : 1) * 100);
	if(musicSl && Math.round(parseFloat(musicSl.value) * 100) !== mPct) musicSl.value = String(window.musicVolumeLevel);
	if(musicVal) musicVal.textContent = mPct + '%';
	var sfxSl = document.getElementById('qaSfxVolSlider');
	var sfxVal = document.getElementById('qaSfxVolVal');
	var sPct = Math.round((typeof window.sfxVolumeLevel === 'number' ? window.sfxVolumeLevel : 1) * 100);
	if(sfxSl && Math.round(parseFloat(sfxSl.value) * 100) !== sPct) sfxSl.value = String(window.sfxVolumeLevel);
	if(sfxVal) sfxVal.textContent = sPct + '%';
	var activePack = window.activeSoundtrackPack || 'classic';
	var packBtns = document.querySelectorAll('[data-soundtrack-pack]');
	for(var p = 0; p < packBtns.length; p++){
		var isPack = packBtns[p].getAttribute('data-soundtrack-pack') === activePack;
		packBtns[p].classList.toggle('is-active', isPack);
		packBtns[p].setAttribute('aria-pressed', isPack ? 'true' : 'false');
	}
	var activeTrack = window.activeQuickAudioTrack || 'auto';
	var trackBtns = document.querySelectorAll('[data-quick-track]');
	for(var k = 0; k < trackBtns.length; k++){
		var tb = trackBtns[k];
		var isMatch = tb.getAttribute('data-quick-track') === activeTrack;
		tb.classList.toggle('is-active', isMatch);
		tb.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
	}
};

window.toggleGameMute = function(){
	window.applyMuteToAllAudio(!window.isGameMuted);
	window.syncQuickAudioUI();
	if(typeof window.saveStudioSettings === 'function'){
		window.saveStudioSettings();
	}
	if(typeof window.syncStudioSettingsUI === 'function'){
		window.syncStudioSettingsUI();
	}
	return window.isGameMuted;
};

window.toggleMusicMute = function(forceMuted){
	window.isMusicMuted = (typeof forceMuted === 'boolean') ? forceMuted : !window.isMusicMuted;
	try {
		if(window.localStorage){
			window.localStorage.setItem('wwtbam_music_muted', window.isMusicMuted ? '1' : '0');
		}
	} catch(e){}
	window.applyMuteToAllAudio(window.isGameMuted);
	window.syncQuickAudioUI();
	if(typeof showToastNotification === 'function'){
		showToastNotification(window.isMusicMuted ? 'Music muted — sound effects stay active.' : 'Background music unmuted.');
	}
	return window.isMusicMuted;
};

window.QUICK_AUDIO_TRACKS = [
	{ id: 'auto', label: 'Auto', file: null },
	{ id: 'q1_q5', label: 'Q1–5 Bed', file: '/public/assets/aistudio/Q1-5_18fc82cd.mpeg' },
	{ id: 'q6', label: 'Q6 Bed', file: '/public/assets/aistudio/Q6_Music_7b82beac.mp3' },
	{ id: 'q10', label: 'Q10 Bed', file: '/public/assets/aistudio/Q10_Music_197eae2e.mp3' },
	{ id: 'q15', label: 'Finale', file: '/public/assets/aistudio/Q15_Music_2fa1f24b.mp3' },
	{ id: 'off', label: 'Silence', file: 'off' }
];

window.switchQuickAudioTrack = function(trackId){
	var chosen = null;
	for(var i = 0; i < window.QUICK_AUDIO_TRACKS.length; i++){
		if(window.QUICK_AUDIO_TRACKS[i].id === trackId){
			chosen = window.QUICK_AUDIO_TRACKS[i];
			break;
		}
	}
	if(!chosen) chosen = window.QUICK_AUDIO_TRACKS[0];
	window.activeQuickAudioTrack = chosen.id;

	if(chosen.id === 'off'){
		stopLongPassiveSound();
		if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
			try { window.MillionaireFeatures.currentRemixAudio.pause(); } catch(e){}
		}
		window.isMusicMuted = true;
		window.applyMuteToAllAudio(window.isGameMuted);
	} else if(chosen.id === 'auto'){
		window.isMusicMuted = false;
		if(typeof playBackgroundSound === 'function'){
			if(window.GameVariables) window.GameVariables.FirstTierBackgroundSoundPlaying = false;
			playBackgroundSound();
		}
		window.applyMuteToAllAudio(window.isGameMuted);
	} else if(chosen.file){
		window.isMusicMuted = false;
		if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
			try { window.MillionaireFeatures.currentRemixAudio.pause(); } catch(e){}
		}
		startLongPassiveSound(chosen.file, true);
		window.applyMuteToAllAudio(window.isGameMuted);
	}
	window.syncQuickAudioUI();
	if(typeof showToastNotification === 'function'){
		var msgMap = {
			auto: 'Audio track: Auto (follows current round).',
			off: 'Background music silenced (SFX active).'
		};
		showToastNotification(msgMap[chosen.id] || ('Now playing: ' + chosen.label));
	}
	return chosen.id;
};

function safePlay(audio, isMusicChannel){
	if(!audio) return;
	try{
		var isLpsAudio = !!(window.GameVariables && audio === window.GameVariables.LongPassiveSound);
		var shouldMute = isMusicChannel ? !!(window.isGameMuted || window.isMusicMuted || (isLpsAudio && window.__isFreezeQuestionBedMuted)) : !!window.isGameMuted;
		audio.muted = shouldMute;
		var baseVol = isMusicChannel ? getEffectiveMusicVolume() : getEffectiveSfxVolume();
		audio.volume = Math.max(0, Math.min(1, baseVol * window.getTrackVolumeScale(audio)));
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

function clearAudioFadeTimer(audio){
	if(audio && audio._fadeTimer){
		clearInterval(audio._fadeTimer);
		audio._fadeTimer = null;
	}
}

function fadeOutAndStopAudio(audio, durationMs){
	if(!audio) return;
	clearAudioFadeTimer(audio);
	if(audio._cancelled || audio.paused || !durationMs || durationMs <= 0 || window.isGameMuted){
		cancelAudioPlayback(audio);
		return;
	}
	audio._fadingOut = true;
	audio._cancelled = true;
	if(Array.isArray(blockedAudios) && blockedAudios.length > 0){
		blockedAudios = blockedAudios.filter(function(a){
			return a && a !== audio && !a._cancelled;
		});
	}
	var startVol = Math.max(0, Math.min(1, Number(audio.volume) || 0));
	if(startVol <= 0.01){
		try { audio.pause(); } catch(e){}
		audio._fadingOut = false;
		return;
	}
	var stepMs = 28;
	var steps = Math.max(1, Math.round(durationMs / stepMs));
	var count = 0;
	audio._fadeTimer = setInterval(function(){
		count++;
		if(window.isGameMuted || count >= steps){
			clearAudioFadeTimer(audio);
			try { audio.volume = 0; audio.pause(); } catch(e){}
			audio._fadingOut = false;
			return;
		}
		var nextVol = startVol * (1 - (count / steps));
		try { audio.volume = Math.max(0, Math.min(1, nextVol)); } catch(e){}
	}, stepMs);
}

function fadeInAudio(audio, isMusicChannel, durationMs){
	if(!audio) return;
	clearAudioFadeTimer(audio);
	var targetFn = isMusicChannel ? getEffectiveMusicVolume : getEffectiveSfxVolume;
	var trackScale = window.getTrackVolumeScale(audio);
	var targetVol = Math.max(0, Math.min(1, targetFn() * trackScale));
	if(!durationMs || durationMs <= 0 || targetVol <= 0){
		try { audio.volume = targetVol; } catch(e){}
		return;
	}
	try { audio.volume = Math.min(0.01, targetVol); } catch(e){}
	var stepMs = 28;
	var steps = Math.max(1, Math.round(durationMs / stepMs));
	var count = 0;
	audio._fadeTimer = setInterval(function(){
		if(audio._cancelled || audio._fadingOut){
			clearAudioFadeTimer(audio);
			return;
		}
		count++;
		var curTarget = Math.max(0, Math.min(1, targetFn() * trackScale));
		if(curTarget <= 0 || (isMusicChannel && window.isMusicMuted) || window.isGameMuted){
			clearAudioFadeTimer(audio);
			try { audio.volume = 0; audio.muted = true; } catch(e){}
			return;
		}
		if(count >= steps){
			clearAudioFadeTimer(audio);
			try { audio.volume = curTarget; } catch(e){}
			return;
		}
		var nextVol = curTarget * (count / steps);
		try { audio.volume = Math.max(0, Math.min(1, nextVol)); } catch(e){}
	}, stepMs);
}

function cancelAudioPlayback(audio){
	if(!audio) return;
	clearAudioFadeTimer(audio);
	audio._cancelled = true;
	audio._fadingOut = false;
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

/* Start the long active sound with the specified filename (smooth outgoing fade) */
function startLongActiveSound(filename){
	try{
		if(window.GameVariables && window.GameVariables.LongActiveSound && window.GameVariables.RelieveActiveSound == false){
			var prevActive = window.GameVariables.LongActiveSound;
			if(window.__activeLightsDownAudio === prevActive && typeof window.setStudioLightsDownBright === 'function'){
				window.setStudioLightsDownBright(false);
			}
			fadeOutAndStopAudio(prevActive, 180);
		}
		var nextActive = new Audio(resolveAudioSrc(filename));
		nextActive._cancelled = false;
		window.GameVariables.LongActiveSound = nextActive;
		var fnLower = String(filename || '').toLowerCase();
		if((fnLower.indexOf('lights_down') !== -1 || fnLower.indexOf('before_q') !== -1) && typeof window.trackLightsDownAudioBrightness === 'function'){
			window.trackLightsDownAudioBrightness(nextActive);
		}
		if(typeof window.syncStudioAudioDropCue === 'function'){
			window.syncStudioAudioDropCue(filename);
		}
		safePlay(nextActive);
		window.GameVariables.RelieveActiveSound = false;
	}
	catch(e){
		console.log(e);
	}
}

/**********************************************************************************************************/
/* Stop the long passive sound */
function stopLongPassiveSound(){
	try{
		clearTimeout(window._fadeOutLongPassiveTimeout);
		window._fadeOutLongPassiveTimeout = null;
		if(window.GameVariables && window.GameVariables.LongPassiveSound){
			cancelAudioPlayback(window.GameVariables.LongPassiveSound);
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

/* Start the long passive sound with the specified filename (smooth crossfade) */
function startLongPassiveSound(filename, loop){
	try{
		clearTimeout(window._fadeOutLongPassiveTimeout);
		window._fadeOutLongPassiveTimeout = null;
		var prevPassive = (window.GameVariables && window.GameVariables.LongPassiveSound) ? window.GameVariables.LongPassiveSound : null;
		var shouldCrossfade = !!(prevPassive && !prevPassive.paused && !prevPassive._cancelled && !window.isGameMuted && !window.isMusicMuted);
		if(prevPassive){
			if(shouldCrossfade){
				fadeOutAndStopAudio(prevPassive, 420);
			} else {
				cancelAudioPlayback(prevPassive);
			}
		}
		var nextPassive = new Audio(resolveAudioSrc(filename));
		nextPassive._cancelled = false;
		window.GameVariables.LongPassiveSound = nextPassive;
		if(loop === false){
			nextPassive.loop = false;
		} else if(loop === true){
			nextPassive.loop = true;
		} else {
			// If loop argument is omitted:
			// Only loop if filename indicates an ambient bed or think track.
			// Lose sounds, wrong answers, win stingers, and narration must never loop.
			var fn = (filename || '').toLowerCase();
			if(fn.indexOf('lose') !== -1 || fn.indexOf('wrong') !== -1 || fn.indexOf('correct') !== -1 || fn.indexOf('explain') !== -1 || fn.indexOf('resume') !== -1){
				nextPassive.loop = false;
			} else {
				nextPassive.loop = true;
			}
		}
		safePlay(nextPassive, true);
		if(shouldCrossfade && nextPassive.loop){
			fadeInAudio(nextPassive, true, 520);
		}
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
		return window.GameVariables.ShortActiveSound;
	}
	catch(e){
		console.log(e);
		return null;
	}
}

window._preloadedAudioCache = window._preloadedAudioCache || {};
window.preloadSoundtrackCue = function(path){
	if(!path || window._preloadedAudioCache[path]) return window._preloadedAudioCache[path] || null;
	try {
		var a = new Audio();
		a.preload = 'auto';
		a.src = resolveAudioSrc(path);
		a.load();
		window._preloadedAudioCache[path] = a;
		return a;
	} catch(e) {
		return null;
	}
};

if(typeof window !== 'undefined' && typeof window.addEventListener === 'function'){
	window.addEventListener('load', function(){
		window.applySoundtrackPack(window.activeSoundtrackPack, true);
		window.syncQuickAudioUI();
		setTimeout(function(){
			[
				'/public/assets/aistudio/15_Q1_-_Final_Answer_053f410f.ogg',
				'/public/assets/aistudio/16_Q2_-_Final_Answer_97fbbaee.ogg',
				'/public/assets/aistudio/17_Q3_-_Final_Answer_8f32ebb3.ogg',
				'/public/assets/aistudio/18_Q4_-_Final_Answer_76c1f883.ogg',
				'/public/assets/aistudio/19_Q5_-_Final_Answer_eec1301b.ogg'
			].forEach(window.preloadSoundtrackCue);
		}, 350);
	}, { once: true });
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
		var fnLowerGen = String(filename || '').toLowerCase();
		if(fnLowerGen.indexOf('main_theme') !== -1){
			return;
		}
		window.GameVariables.GeneralSound = new Audio(resolveAudioSrc(filename));
		window.GameVariables.GeneralSound._cancelled = false;
		if(loop === true){
			window.GameVariables.GeneralSound.loop = true;
		}
		if((fnLowerGen.indexOf('lights_down') !== -1 || fnLowerGen.indexOf('before_q') !== -1) && typeof window.trackLightsDownAudioBrightness === 'function'){
			window.trackLightsDownAudioBrightness(window.GameVariables.GeneralSound);
		}
		if(typeof window.syncStudioAudioDropCue === 'function'){
			window.syncStudioAudioDropCue(filename);
		}
		safePlay(window.GameVariables.GeneralSound);
	}
	catch(e){
		console.log(e);
	}
}
