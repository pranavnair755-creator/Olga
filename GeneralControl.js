function hideMillionaireLogo(){
	window.GameVariables.IsLogoShowing = false;
	$('#logoBeam1Img, #logoBeam2Img').stop(true, true);
	$('.logoContainerDiv').stop(true, true).transition({perspective:0,opacity:0}, 400, 'linear', function(){
		if(!window.GameVariables.IsLogoShowing){
			$(this).hide();
		}
	});
}

function showMillionaireLogo(){
	if(typeof $ !== 'undefined' && $('#stageWelcomeOverlay').length && $('#stageWelcomeOverlay').is(':visible')){
		hideMillionaireLogo();
		return;
	}
	window.GameVariables.IsLogoShowing = true;
	$('.logoContainerDiv').stop(true, true).show().transition({perspective:0,opacity:1}, 600, 'linear');
	$('.logoDiv video.wwtbam-logo-video').each(function(){
		try {
			this.loop = true;
			this.muted = true;
			var p = this.play();
			if(p && typeof p.catch === 'function') p.catch(function(){});
		} catch(e){}
	});
	animateLogoBeams();
}

function animateLogoBeams(){
	if(!window.GameVariables || !window.GameVariables.IsLogoShowing || document.hidden || (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode())){
		return;
	}
	$('#logoBeam1Img').transition({perspective:0, opacity:0.75}, 2000, 'linear', function(){
		if(!window.GameVariables || !window.GameVariables.IsLogoShowing) return;
		$('#logoBeam1Img').transition({perspective:0, opacity:1}, 2000, 'linear');
	});
	
	$('#logoBeam2Img').transition({perspective:0, opacity:1}, 2000, 'linear', function(){
		if(!window.GameVariables || !window.GameVariables.IsLogoShowing) return;
		$('#logoBeam2Img').transition({perspective:0, opacity:0.75}, 2000, 'linear', function(){
			if(window.GameVariables && window.GameVariables.IsLogoShowing == true){
				animateLogoBeams();
			}
		});
	});
}

function playLightsDownSound(){
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	var cue = (window.GameVariables && window.GameVariables.LightsDownSounds) ? window.GameVariables.LightsDownSounds[level - 1] : "";
	if(!cue) return;
	if(typeof window.setStudioLightsMilestonePulse === 'function'){
		window.setStudioLightsMilestonePulse(false);
	}
	clearTimeout(window._bgStopActiveTimeout);
	clearTimeout(window._lightsDownStopTimeout);
	if(!isTenQ && (level == 1 || window.GameVariables.IsFirstQuestionOfGame == true)){
		window.GameVariables.IsFirstQuestionOfGame = false;
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('lights-down');
		startGeneralSound(cue, false);
		window._lightsDownStopTimeout = setTimeout(stopLongPassiveSound, 1000);
	}
	else if(!isTenQ && level >= 2 && level <= 5){
		// No lights down for Classic Solo Q2-Q5: keep continuous Q1-Q5 flow
		return;
	}
	else if(isTenQ || level == 6 || level == 11){
		window.GameVariables.IsFirstQuestionOfGame = false;
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('lights-down');
		startLongActiveSound(cue);
		window._lightsDownStopTimeout = setTimeout(stopLongPassiveSound, (level == 1 || level == 6 || level == 11) ? 1000 : 200);
	}
	else{
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('lights-down');
		startLongActiveSound(cue);
		window._lightsDownStopTimeout = setTimeout(stopLongPassiveSound, 200);
	}
}

function cancelPendingQuestionReveal(stopAudio){
	clearTimeout(window._questionRevealDelayTimeout);
	window._questionRevealDelayTimeout = null;
	clearInterval(window._questionRevealPollTimer);
	window._questionRevealPollTimer = null;
	window._questionRevealPending = false;
	window._flushPendingQuestionReveal = null;
	if(stopAudio && typeof stopShortActiveSound === 'function'){
		stopShortActiveSound();
	}
}

function playBackgroundSound(){
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	var isSuperpowerActive = !!(window.GameVariables && window.GameVariables.IsSuperpowerActiveOnQuestion);
	clearTimeout(window._lightsDownStopTimeout);
	clearTimeout(window._bgStopActiveTimeout);
	clearTimeout(window._finalAnswerStopPassiveTimeout);
	window._finalAnswerStopPassiveTimeout = null;
	if(typeof window.setMusicDucking === 'function'){
		window.setMusicDucking(false);
	}

	var targetTrack = isSuperpowerActive
		? '/public/assets/aistudio/2x_Super_Power_a62b7bf8.mpeg'
		: ((window.GameVariables && window.GameVariables.RoundBackgroundSounds && window.GameVariables.RoundBackgroundSounds[level - 1])
			? window.GameVariables.RoundBackgroundSounds[level - 1]
			: ((level < 6 && !isTenQ) ? "/public/assets/aistudio/Q1-5_18fc82cd.mpeg" : "timer_bed.mp3"));

	if(!isSuperpowerActive && level < 6 && !isTenQ){
		if(window.GameVariables.FirstTierBackgroundSoundPlaying == false || !window.GameVariables.LongPassiveSound || window.GameVariables.LongPassiveSound.paused){
			window.GameVariables.FirstTierBackgroundSoundPlaying = true;
			startLongPassiveSound(window.GameVariables.RoundBackgroundSounds[level - 1] || "/public/assets/aistudio/Q1-5_18fc82cd.mpeg", true);
		}
	}
	else {
		window.GameVariables.FirstTierBackgroundSoundPlaying = false;
		var currentSrc = (window.GameVariables.LongPassiveSound && window.GameVariables.LongPassiveSound.src) || "";
		var resolvedTarget = (typeof resolveAudioSrc === 'function') ? resolveAudioSrc(targetTrack) : ("Sounds/" + targetTrack);
		if(!window.GameVariables.LongPassiveSound || window.GameVariables.LongPassiveSound.paused || currentSrc.indexOf(resolvedTarget) === -1){
			startLongPassiveSound(targetTrack, true);
		}
		window._bgStopActiveTimeout = setTimeout(stopLongActiveSound, 200);
	}
}

function playFinalAnswerSound(){
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	var customCue = (window.GameVariables && window.GameVariables.FinalAnswerSounds) ? window.GameVariables.FinalAnswerSounds[level - 1] : "";
	clearTimeout(window._finalAnswerStopPassiveTimeout);
	window._finalAnswerStopPassiveTimeout = null;
	if(level > 5 || customCue){
		if(level > 5 && typeof window.setMusicDucking === 'function'){
			window.setMusicDucking(true);
		}
		startLongActiveSound(customCue || "final_answer_1.mp3");
		var activeFa = window.GameVariables && window.GameVariables.LongActiveSound;
		if(activeFa && typeof activeFa.addEventListener === 'function'){
			activeFa.addEventListener('ended', function(){
				if(window.GameVariables && window.GameVariables.LongActiveSound === activeFa && typeof window.setMusicDucking === 'function'){
					window.setMusicDucking(false);
				}
			}, { once: true });
		}
		if(isTenQ || level > 5){
			window._finalAnswerStopPassiveTimeout = setTimeout(function(){
				window._finalAnswerStopPassiveTimeout = null;
				if(window.GameVariables){
					window.GameVariables.FirstTierBackgroundSoundPlaying = false;
				}
				stopLongPassiveSound();
			}, 200);
		}
	}
	if(typeof window.triggerStudioLedCue === 'function'){
		window.triggerStudioLedCue('lock-in');
	}
}

function playCorrectAnswerSound(){
	clearTimeout(window._finalAnswerStopPassiveTimeout);
	window._finalAnswerStopPassiveTimeout = null;
	if(typeof window.setMusicDucking === 'function'){
		window.setMusicDucking(false);
	}
	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	// In 10-question round (45sec_UK cue), stop music when right answer is revealed so it plays again on next question.
	// In classic 15-question Q1-Q4, keep LongPassiveSound flowing continuously.
	if(isTenQ || level >= 5){
		stopLongPassiveSound();
		window.GameVariables.FirstTierBackgroundSoundPlaying = false;
	}
	stopLongActiveSound();
	stopShortActiveSound();
	if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
		try { window.MillionaireFeatures.currentRemixAudio.pause(); } catch(e){}
	}

	var soundFile = "q1_to_q4_correct.mp3";
	if(window.GameVariables && window.GameVariables.CorrectAnswerSounds && window.GameVariables.CorrectAnswerSounds[level - 1]){
		soundFile = window.GameVariables.CorrectAnswerSounds[level - 1];
	}
	var usedSuperpowerCorrect = !!(!isTenQ && window.GameVariables && window.GameVariables.SuperpowerEarnedOnLevel === level && window.GameVariables.SuperpowerEarnedBonus > 0);
	if(usedSuperpowerCorrect){
		soundFile = "q5_correct.mp3";
	}

	// Play win stinger once (never loop)
	startGeneralSound(soundFile, false);
	if(window.GameVariables && window.GameVariables.GeneralSound){
		window.GameVariables.GeneralSound.loop = false;
	}

	var maxLevel = (window.GameVariables && window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length) ? window.GameVariables.PrizeAmounts.length : 15;
	var isMilestone = (level === 5 || level === 10 || level === 15 || usedSuperpowerCorrect);
	if(level >= maxLevel && typeof window.triggerMillionaireWinLighting === 'function'){
		window.triggerMillionaireWinLighting();
	} else if(typeof window.triggerCorrectAnswerLighting === 'function'){
		window.triggerCorrectAnswerLighting({
			isMilestone: isMilestone,
			durationMs: isMilestone ? 3100 : 2300
		});
	}

	if(isMilestone && typeof window.setStudioLightsMilestonePulse === 'function'){
		window.setStudioLightsMilestonePulse(true);
	}
	if(typeof window.triggerStudioLedCue === 'function'){
		window.triggerStudioLedCue('correct-sweep', { durationMs: isMilestone ? 2000 : 1450 });
	}
}

function playWrongAnswerSound(){
	clearTimeout(window._finalAnswerStopPassiveTimeout);
	window._finalAnswerStopPassiveTimeout = null;
	if(typeof window.setMusicDucking === 'function'){
		window.setMusicDucking(false);
	}
	// Immediately stop all background suspense music, beds, and hot-seat cues
	stopLongPassiveSound();
	stopLongActiveSound();
	stopShortActiveSound();
	if(window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio){
		try { window.MillionaireFeatures.currentRemixAudio.pause(); } catch(e){}
	}
	if(typeof window.setStudioLightsMilestonePulse === 'function'){
		window.setStudioLightsMilestonePulse(false);
	}
	if(typeof window.triggerStudioLedCue === 'function'){
		window.triggerStudioLedCue('wrong-sweep');
	}
	if(typeof window.setStudioLightsAudienceVotingPulse === 'function'){
		window.setStudioLightsAudienceVotingPulse(false);
	}
	if(typeof window.setStudioLightsDownBright === 'function'){
		window.setStudioLightsDownBright(false);
	}
	if(typeof window.triggerWrongAnswerLighting === 'function'){
		window.triggerWrongAnswerLighting();
	}

	var level = (window.GameVariables && window.GameVariables.QuestionLevel) ? window.GameVariables.QuestionLevel : 1;
	var soundFile = "q1_to_q5_lose.mp3";
	if(window.GameVariables && window.GameVariables.WrongAnswerSounds && window.GameVariables.WrongAnswerSounds[level - 1]){
		soundFile = window.GameVariables.WrongAnswerSounds[level - 1];
	}

	// Play wrong answer sound strictly once (never loop)
	if(window.StudioSFX && typeof window.StudioSFX.wrongRevealThud === 'function'){
		window.StudioSFX.wrongRevealThud();
	}
	startGeneralSound(soundFile, false);
	if(window.GameVariables && window.GameVariables.GeneralSound){
		window.GameVariables.GeneralSound.loop = false;
	}
}