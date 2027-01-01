/****************************************************************************************************************/
/* Border Glint Brightness & Lifeline Active Sync */
/****************************************************************************************************************/

window.syncLifelineBorderGlint = function(){
	var gv = window.GameVariables || {};
	var se = window.ShuffleEngine;
	var shuffleLifelineActive = !!(
		se && se.isActive && (
			(se._pafStep && se._pafStep > 0) ||
			(se._ataStep && se._ataStep > 0) ||
			(se._jumpStep && se._jumpStep > 0)
		)
	);
	var isLifelineInUse = !!(
		shuffleLifelineActive ||
		(gv.pafLifeLineSequenceCounter && gv.pafLifeLineSequenceCounter > 0) ||
		(gv.ataLifeLineSequenceCounter && gv.ataLifeLineSequenceCounter > 0) ||
		(gv.stqLifeLineSequenceCounter && gv.stqLifeLineSequenceCounter > 0) ||
		window.__ffLifelineActive
	);
	var $stage = $('.stageContainerDiv');
	var wasActive = $stage.hasClass('lifeline-glint-active');
	$stage.toggleClass('lifeline-glint-active', isLifelineInUse);
	if(isLifelineInUse && !wasActive && typeof window.triggerOneTimeStrapGlint === 'function'){
		window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
	}
	if(typeof window.updateStudioLighting === 'function'){
		window.updateStudioLighting();
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
};

var __prevLifelineAvailability = {
	paf: false,
	ff: false,
	ata: false,
	stq: false,
	jump1: false,
	jump2: false
};
var __lifelineUnlockTimers = {};

function triggerLifelineUnlockPulse($els, key){
	if(!$els || !$els.length) return;
	if(typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) return;
	clearTimeout(__lifelineUnlockTimers[key]);
	$els.removeClass('lifeline-just-unlocked');
	$els.each(function(){ void this.offsetWidth; });
	$els.addClass('lifeline-just-unlocked');
	__lifelineUnlockTimers[key] = setTimeout(function(){
		$els.removeClass('lifeline-just-unlocked');
	}, 2400);
}

window.syncLifelineAvailabilityPulse = function(options){
	var opts = options || {};
	var gv = window.GameVariables || {};
	var se = window.ShuffleEngine;
	var te = window.TournamentEngine;
	var rf = window.RapidFireEngine;

	var isShuffle = !!(se && se.isActive);
	var isTournament = !!(te && te.isActive);
	var isRapidFire = !!(rf && rf.isActive);

	var next = { paf: false, ff: false, ata: false, stq: false, jump1: false, jump2: false };

	if(isShuffle){
		var canShuffle = (typeof se.canUseLifelineNow === 'function') ? !!se.canUseLifelineNow() : false;
		var canJump = (typeof se.canJumpNow === 'function') ? !!se.canJumpNow() : false;
		var used = se.usedLifelines || {};
		next.paf = canShuffle && !used.paf && !(se._pafStep > 0);
		next.ff  = canShuffle && !used.ff;
		next.ata = canShuffle && !used.ata && !(se._ataStep > 0);
		next.stq = false;
		next.jump1 = canJump && !((se.jumpsUsed >= 1) || (se.jumpsRemaining <= 1));
		next.jump2 = canJump && !((se.jumpsUsed >= 2) || (se.jumpsRemaining <= 0));
	} else if(isTournament || isRapidFire){
		// No classic/ATH lifeline pulse in these modes
	} else {
		var soloReady = !!(
			gv.QuestionInProgress &&
			!gv.CurrentTargetAnswer &&
			!gv.IsWalkingAway &&
			!gv.IsInCommercial &&
			!gv.CannotLockInFinalAnswer &&
			!gv.IsSuperpowerActiveOnQuestion &&
			!gv.IsLogoShowing &&
			!gv.IsExplainingRules &&
			gv.QuestionSequenceCounter === -1
		);
		var level = gv.QuestionLevel || 1;
		var stqUnlockLvl = gv.STQUnlockedLevel || 11;
		next.paf = soloReady && !gv.IsPAFLifeLineUsed && !(gv.pafLifeLineSequenceCounter > 0);
		next.ff  = soloReady && !gv.IsFFLifeLineUsed && !window.__ffLifelineActive;
		next.ata = soloReady && !gv.IsATALifeLineUsed && !(gv.ataLifeLineSequenceCounter > 0);
		next.stq = soloReady && !gv.IsSTQLifeLineUsed && !(gv.stqLifeLineSequenceCounter > 0) && (level >= stqUnlockLvl || !!opts.forceStqUnlock);
		var freezeUsed = (typeof window.isClassicFreezeUsed === 'function') ? window.isClassicFreezeUsed() : false;
		var freezeActive = (typeof window.isClassicFreezeActive === 'function') ? window.isClassicFreezeActive() : false;
		var showClassicFreeze = (!isShuffle && !isTournament && !isRapidFire && !gv.IsNoTimerMode && !gv.IsSuperpowerActiveOnQuestion && level <= 10);
		next.freeze = soloReady && showClassicFreeze && !freezeUsed && !freezeActive;
	}

	var targets = {
		paf: $('.pafLifeLine, .pafStrapLifeLine, #btnPAF, #shuffleBtnPAF'),
		ff:  $('.ffLifeLine, .ffStrapLifeLine, #btn5050, #shuffleBtnFF'),
		ata: $('.ataLifeLine, .ataStrapLifeLine, #btnATA, #shuffleBtnATA'),
		stq: $('.stqLifeLine, .stqStrapLifeLine, #btnSTQ'),
		freeze: $('.freezeTreeLifeLine, .freezeStrapLifeLine, #btnFreeze'),
		jump1: $('.jumpLifeLine1'),
		jump2: $('.jumpLifeLine2')
	};

	// Sync Time Freeze oval icon visibility: visible on Q1–Q10 in Classic timed mode, disappears after Question 10
	var $freezeEls = $('.freezeTreeLifeLine, .freezeStrapLifeLine');
	if($freezeEls && $freezeEls.length){
		var curLevelF = Number(gv.QuestionLevel) || 1;
		var showFreezeIcon = (!isShuffle && !isTournament && !isRapidFire && !gv.IsNoTimerMode && curLevelF <= 10);
		var isFreezeUsed = (typeof window.isClassicFreezeUsed === 'function') ? window.isClassicFreezeUsed() : false;
		var isFreezeActive = (typeof window.isClassicFreezeActive === 'function') ? window.isClassicFreezeActive() : false;
		$freezeEls.toggleClass('is-used', isFreezeUsed).toggleClass('is-frozen', isFreezeActive);
		if(showFreezeIcon){
			$freezeEls.show().css('opacity', 1);
			if(curLevelF < (Number(gv.STQUnlockedLevel) || 11)){
				$('.pafLifeLine').css('left', '101px');
				$('.ffLifeLine').css('left', '246px');
				$('.ataLifeLine').css('left', '391px');
				$('.ffStrapLifeLine').css('left', '625px');
				$('.ataStrapLifeLine').css('left', '850px');
			}
		} else {
			$freezeEls.hide().css('opacity', 0).removeClass('lifeline-available lifeline-just-unlocked is-frozen');
		}
	}

	// Sync Host Deck #btnFreeze (available on Q1–Q10 in Classic timed mode & Rapid Fire; hides after Q10)
	var $btnFreeze = $('#btnFreeze');
	if($btnFreeze.length){
		var showHostFreeze = false;
		var hfUsed = false;
		var hfActive = false;
		var hfLeft = 0;
		var hfKey = 'I';
		if(isRapidFire && rf){
			showHostFreeze = (Number(rf.currentIndex) || 0) < 10;
			hfUsed = !!rf.freezeUsed;
			hfActive = !!rf.isFrozen;
			hfLeft = Number(rf.freezeSecondsLeft) || 0;
			hfKey = 'F';
		} else if(!isShuffle && !isTournament && !gv.IsNoTimerMode){
			showHostFreeze = (Number(gv.QuestionLevel) || 1) <= 10;
			hfUsed = (typeof window.isClassicFreezeUsed === 'function') ? window.isClassicFreezeUsed() : false;
			hfActive = (typeof window.isClassicFreezeActive === 'function') ? window.isClassicFreezeActive() : false;
			hfLeft = (typeof window.getClassicFreezeSecondsLeft === 'function') ? window.getClassicFreezeSecondsLeft() : 0;
			hfKey = 'I';
		}
		if(showHostFreeze){
			$btnFreeze.show()
				.toggleClass('is-frozen', hfActive)
				.toggleClass('btn-used', hfUsed && !hfActive);
			$btnFreeze.find('.btn-key').text(hfKey);
			$btnFreeze.find('.btn-text').text(hfActive ? ('Frozen ' + hfLeft + 's') : (hfUsed ? 'Freeze Used' : 'Freeze 10s'));
			$btnFreeze.prop('disabled', hfUsed && !hfActive);
		} else {
			$btnFreeze.hide().removeClass('is-frozen btn-used lifeline-available lifeline-just-unlocked');
		}
	}

	['paf', 'ff', 'ata', 'stq', 'freeze', 'jump1', 'jump2'].forEach(function(key){
		var isAvail = !!next[key];
		var wasAvail = !!__prevLifelineAvailability[key];
		var $els = targets[key];
		if(!$els || !$els.length) return;
		$els.toggleClass('lifeline-available', isAvail);
		if(!isAvail){
			clearTimeout(__lifelineUnlockTimers[key]);
			$els.removeClass('lifeline-just-unlocked');
		} else if(!wasAvail || opts.pulseAll || (key === 'stq' && opts.forceStqUnlock)){
			triggerLifelineUnlockPulse($els, key);
		}
		__prevLifelineAvailability[key] = isAvail;
	});

	// Keep Switch The Question Host Deck button clearly locked until after Q10 (or format's STQUnlockedLevel)
	var $btnStq = $('#btnSTQ');
	if($btnStq.length){
		var stqUnlockNum = Number(gv.STQUnlockedLevel) || 11;
		var stqCurNum = Number(gv.QuestionLevel) || 1;
		var stqLocked = (!isShuffle && !isTournament && !isRapidFire && !gv.IsSTQLifeLineUsed && stqCurNum < stqUnlockNum);
		$btnStq.toggleClass('btn-stq-locked', stqLocked);
		$btnStq.find('.btn-text').text(stqLocked ? ('Switch (Q' + stqUnlockNum + ')') : 'Switch');
		$btnStq.attr('title', stqLocked
			? ('Unlocks after Question ' + (stqUnlockNum - 1) + ' (Key: S)')
			: 'Switch The Question (Key: S)');
	}
};

window.triggerTemporaryLifelineGlint = function(durationMs){
	clearTimeout(window.__ffGlintTimeout);
	window.__ffLifelineActive = true;
	window.syncLifelineBorderGlint();
	window.__ffGlintTimeout = setTimeout(function(){
		window.__ffLifelineActive = false;
		window.syncLifelineBorderGlint();
	}, durationMs || 2200);
};

/****************************************************************************************************************/
/* Phone a Friend Life Line Functions */
/****************************************************************************************************************/

function pafPulseLifeLine(){
	$('.pafLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.pafLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.pafLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.pafLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.pafStrapLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.pafStrapLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.pafStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.pafStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
}

function pafLifeLineDisable(){
	$('.pafLifeLine .lifelineUsedImg').css('opacity', 1);
	$('.pafLifeLine .lifelineTreeImg').css('opacity', 1);
	$('.pafStrapLifeLine .lifelineUsedStrapImg').css('opacity', 1);
	$('.pafStrapLifeLine .lifelineStrapImg').css('opacity', 1);
	$('.pafLifeLine, .pafStrapLifeLine, #btnPAF, #shuffleBtnPAF').removeClass('lifeline-available lifeline-just-unlocked');
}

function formatPafNumber(val){
	var sys = (window.GameVariables && window.GameVariables.PaFNumberingSystem) || 'latn';
	if(typeof window.formatStudioNumber === 'function'){
		return window.formatStudioNumber(val, 'en', { numberingSystem: sys });
	}
	return String(val);
}

function pafAnimateAtom(){
	if((typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) || !window.GameVariables || !window.GameVariables.pafLifeLineSequenceCounter){
		return;
	}
	$('.pafAtomDiv').transition({perspective:0, 'rotate':'360deg'}, 100000, 'linear', function(){
		if(!window.GameVariables || !window.GameVariables.pafLifeLineSequenceCounter) return;
		$('.pafAtomDiv').transition({perspective:0, 'rotate':'0deg'}, 0, 'linear');
		pafAnimateAtom();
	});
}

var __pafRevealStartTimer = null;

function pafRevealClock(autoStart){
	clearTimeout(window.GameVariables.PAFClockTimeout);
	clearTimeout(__pafRevealStartTimer);
	window.GameVariables.PAFTimeConsumed = 0;
	window.GameVariables.PAFClockPaused = false;
	$('.pafClockTimeDiv>span').text(formatPafNumber(30));
	for(var barIdx = 0; barIdx < 30; barIdx++){
		$('#pafBarTimer' + barIdx + 'Img').css('opacity', 0);
	}
	$('#pafBarTimer30Img').css('opacity', 1);
	pafAnimateAtom();
	if(typeof window.pafCallerConnect === 'function') window.pafCallerConnect();
	if(typeof window.pafSyncTension === 'function') window.pafSyncTension(30, false, false);
	var clockEl = document.querySelector('.pafClockDiv');
	if(clockEl){
		clockEl.style.right = '';
		clockEl.classList.remove('is-running', 'is-warning', 'is-critical', 'is-paused');
		if(!clockEl.classList.contains('is-open')){
			void clockEl.offsetWidth;
		}
		clockEl.classList.add('is-open');
	}
	if(autoStart === true){
		__pafRevealStartTimer = setTimeout(function(){
			__pafRevealStartTimer = null;
			if(window.GameVariables && window.GameVariables.pafLifeLineSequenceCounter > 0){
				pafStartCountdown();
			}
		}, 580);
	}
}

function pafStartCountdown(){
	clearTimeout(window.GameVariables.PAFClockTimeout);
	clearTimeout(__pafRevealStartTimer);
	window.GameVariables.PAFClockPaused = false;
	window.GameVariables.PAFTimeConsumed = 0;
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(true);
	if(typeof window.pafCallerStartTalk === 'function') window.pafCallerStartTalk();
	if(typeof window.pafSyncTension === 'function') window.pafSyncTension(30, false, true);
	pafCountDownClock(0);
	startLifelinePassiveSound("paf_countdown.mp3");
	setTimeout(stopLifelineActiveSound, 200);
}

function pafPauseCountdown(){
	clearTimeout(window.GameVariables.PAFClockTimeout);
	window.GameVariables.PAFClockPaused = true;
	var left = Math.max(0, 30 - (Number(window.GameVariables.PAFTimeConsumed) || 0));
	if(typeof window.pafSyncTension === 'function') window.pafSyncTension(left, true, true);
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	if(window.GameVariables && window.GameVariables.LifelinePassiveSound){
		try { window.GameVariables.LifelinePassiveSound.pause(); } catch(e){}
	}
}

function pafResumeCountdown(){
	if(!window.GameVariables || window.GameVariables.pafLifeLineSequenceCounter < 2) return;
	clearTimeout(window.GameVariables.PAFClockTimeout);
	window.GameVariables.PAFClockPaused = false;
	var curLeft = Math.max(0, 30 - (Number(window.GameVariables.PAFTimeConsumed) || 0));
	if(typeof window.pafSyncTension === 'function') window.pafSyncTension(curLeft, false, true);
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(true);
	if(window.GameVariables.LifelinePassiveSound){
		try {
			var p = window.GameVariables.LifelinePassiveSound.play();
			if(p && typeof p.catch === 'function') p.catch(function(){});
		} catch(e){}
	}
	var nextTick = (typeof window.GameVariables.PAFTimeConsumed === 'number') ? window.GameVariables.PAFTimeConsumed + 1 : 0;
	if(nextTick > 30){
		pafHideClock();
	} else {
		pafCountDownClock(nextTick);
	}
}

function pafCountDownClock(timeConsumed){
	if(!window.GameVariables || window.GameVariables.PAFClockPaused) return;
	window.GameVariables.PAFTimeConsumed = timeConsumed;

	if(timeConsumed == 30){
		$('.pafClockTimeDiv>span').text(formatPafNumber(0));
	}
	else{
		$('.pafClockTimeDiv>span').text(formatPafNumber(30 - timeConsumed));
	}

	if(timeConsumed == 0){
		for(var i = 0; i < 30; i++){
			$('#pafBarTimer' + i + 'Img').css('opacity', 0);
		}
		$('#pafBarTimer30Img').css('opacity', 1);
	}
	else if(1 <= timeConsumed && timeConsumed <= 30){
		$('#pafBarTimer' + (31 - timeConsumed) + 'Img').css('opacity',0);
		if(timeConsumed != 30){
			$('#pafBarTimer' + (30 - timeConsumed) + 'Img').css('opacity',1);
		}
	}
	
	var remaining = Math.max(0, 30 - timeConsumed);
	if(typeof window.pafSyncTension === 'function') window.pafSyncTension(remaining, false, true);

	if(timeConsumed == 30){
		$('#pafBarTimer0Img').css('opacity', 1);
		window.GameVariables.PAFClockTimeout = setTimeout(pafHideClock, 280);
	}
	else{
		window.GameVariables.PAFClockTimeout = setTimeout(function(){
			pafCountDownClock(timeConsumed + 1);
		}, 995);
	}
}

function pafEndClockEarly(silent){
	clearTimeout(window.GameVariables.PAFClockTimeout);
	window.GameVariables.PAFClockPaused = false;
	if(!silent){
		startLifelineActiveSound("paf_end_call_early.mp3");
	}
	pafHideClock(silent);
}

var __pafHideResetTimer = null;

function pafHideClock(silent){
	clearTimeout(window.GameVariables.PAFClockTimeout);
	clearTimeout(__pafRevealStartTimer);
	clearTimeout(__pafHideResetTimer);
	window.GameVariables.PAFClockPaused = false;
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	window.GameVariables.pafLifeLineSequenceCounter = 0;
	window.GameVariables.CannotLockInFinalAnswer = false;
	$('#btnPAF .btn-text').text('PAF');
	if(typeof window.syncLifelineBorderGlint === 'function') {
		window.syncLifelineBorderGlint();
	}
	if(typeof window.pafCallerClose === 'function') window.pafCallerClose();
	$('.pafAtomDiv').stop(true, false);
	var clockEl = document.querySelector('.pafClockDiv');
	if(clockEl){
		clockEl.style.right = '';
		clockEl.classList.remove('is-open', 'is-running', 'is-warning', 'is-critical', 'is-paused');
	}
	__pafHideResetTimer = setTimeout(function(){
		__pafHideResetTimer = null;
		if(!window.GameVariables || !window.GameVariables.pafLifeLineSequenceCounter){
			$('.pafClockTimeDiv>span').text(formatPafNumber(30));
			$('#pafBarTimer0Img').css('opacity', 0);
			pafLifeLineDisable();
		}
	}, 420);
	
	if(!silent){
		setTimeout(function(){
			if(window.GameVariables && window.GameVariables.QuestionInProgress && (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)){
				playBackgroundSound();
			}
		}, 500);
	}
}

/****************************************************************************************************************/
/* Fifty-Fifty Life Line Functions */
/****************************************************************************************************************/

function ffPulseLifeLine(){
	$('.ffLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.ffLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ffLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.ffLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ffStrapLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.ffStrapLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ffStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.ffStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
}

function ffLifeLineDisable(){
	$('.ffLifeLine .lifelineUsedImg').css('opacity', 1);
	$('.ffLifeLine .lifelineTreeImg').css('opacity', 1);
	$('.ffStrapLifeLine .lifelineUsedStrapImg').css('opacity', 1);
	$('.ffStrapLifeLine .lifelineStrapImg').css('opacity', 1);
	$('.ffLifeLine, .ffStrapLifeLine, #btn5050, #shuffleBtnFF').removeClass('lifeline-available lifeline-just-unlocked');
}

function ffRemoveTwoWrongAnswers(){
	if(window.GameVariables.IsFFLifeLineUsed){
		return false;
	}
	var canRemoveTwo = true;
	var counter = 0;
		
	if(window.GameVariables.AnswerAIsOut == true || window.GameVariables.AnswerBIsOut == true || window.GameVariables.AnswerCIsOut == true || window.GameVariables.AnswerDIsOut == true){
		canRemoveTwo = false;
	}
	
	if(canRemoveTwo == true){
		window.GameVariables.IsFFLifeLineUsed = true;
		$('#btn5050').addClass('btn-used');
		ffLifeLineDisable();
		if(window.StudioAnalytics && typeof window.StudioAnalytics.recordLifeline === 'function') window.StudioAnalytics.recordLifeline('50:50');
		if(window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();
	
		var eliminateOption = function(letter) {
			var $ans = $('#answer' + letter);
			$ans.css('pointer-events', 'none').removeClass('is-ff-eliminated').addClass('is-ff-eliminating');
			window.GameVariables['Answer' + letter + 'IsOut'] = true;
			setTimeout(function() {
				$ans.find('.letterP, .answerP, .diagonalImg').css('opacity', 0);
				$ans.removeClass('is-ff-eliminating').addClass('is-ff-eliminated');
			}, 300);
		};

		var backdropEl = document.getElementById('studioStageBackdrop');
		if(backdropEl){
			backdropEl.classList.remove('is-ff-flash');
			void backdropEl.offsetWidth;
			backdropEl.classList.add('is-ff-flash');
			clearTimeout(window.__ffFlashTimer);
			window.__ffFlashTimer = setTimeout(function(){
				backdropEl.classList.remove('is-ff-flash');
			}, 1150);
		}

		while(counter < 2){
			var randomAnswerValue = Math.ceil(Math.random() * 4);
			
			if(randomAnswerValue == 1 && window.GameVariables.AnswerAIsOut == false && window.GameVariables.CurrentCorrectAnswer != "a"){
				eliminateOption('A');
				counter++;
			}
			
			if(randomAnswerValue == 2 && window.GameVariables.AnswerBIsOut == false && window.GameVariables.CurrentCorrectAnswer != "b"){
				eliminateOption('B');
				counter++;
			}
			
			if(randomAnswerValue == 3 && window.GameVariables.AnswerCIsOut == false && window.GameVariables.CurrentCorrectAnswer != "c"){
				eliminateOption('C');
				counter++;
			}
			
			if(randomAnswerValue == 4 && window.GameVariables.AnswerDIsOut == false && window.GameVariables.CurrentCorrectAnswer != "d"){
				eliminateOption('D');
				counter++;
			}
		}
		return true;
	}
	return false;
}

/****************************************************************************************************************/
/* Ask the Audience Life Line Functions */
/****************************************************************************************************************/

function ataPulseLifeLine(){
	$('.ataLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.ataLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ataLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.ataLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ataStrapLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.ataStrapLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.ataStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.ataStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
}

function ataLifeLineDisable(){
	$('.ataLifeLine .lifelineUsedImg').css('opacity', 1);
	$('.ataLifeLine .lifelineTreeImg').css('opacity', 1);
	$('.ataStrapLifeLine .lifelineUsedStrapImg').css('opacity', 1);
	$('.ataStrapLifeLine .lifelineStrapImg').css('opacity', 1);
	$('.ataLifeLine, .ataStrapLifeLine, #btnATA, #shuffleBtnATA').removeClass('lifeline-available lifeline-just-unlocked');
}

var ataVotingIntervalId = null;

function setSvgBarValue(letter, percent) {
	var pct = Math.max(0, Math.min(100, Number(percent) || 0));
	var plotBottom = 282;
	var maxHeight = 230;
	var barHeight = Math.round((maxHeight * pct / 100) * 10) / 10;
	var barY = Math.round((plotBottom - barHeight) * 10) / 10;

	var barEl = document.getElementById('ataSvgBar' + letter);
	var capEl = document.getElementById('ataSvgCap' + letter);
	if (barEl) {
		barEl.setAttribute('y', String(barY));
		barEl.setAttribute('height', String(barHeight));
	}
	if (capEl) {
		var capH = barHeight > 3 ? 3 : 0;
		capEl.setAttribute('y', String(barY));
		capEl.setAttribute('height', String(capH));
	}
	return barY;
}

function stopATAVotingSimulation() {
	if (ataVotingIntervalId !== null) {
		clearInterval(ataVotingIntervalId);
		ataVotingIntervalId = null;
	}
	if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
		window.setStudioLightsAudienceVotingPulse(false);
	}
}

function startATAVotingSimulation() {
	stopATAVotingSimulation();
	if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
		window.setStudioLightsAudienceVotingPulse(true);
	}
	var gv = window.GameVariables || {};
	var $overlay = $('.ataGraphDiv');
	$overlay.removeClass('ata-revealed').addClass('ata-voting');
	$('#ataOverlayStatusBadge').text('VOTING LIVE');
	$('#ataOverlaySummary').text('Live audience poll...');
	$('#ataOverlayActionBtn').text('Reveal Results');

	var tick = function () {
		if (document.hidden) return;
		var letters = ['A', 'B', 'C', 'D'];
		var active = [];
		var weights = {};
		var total = 0;
		for (var i = 0; i < letters.length; i++) {
			var l = letters[i];
			if (!gv['Answer' + l + 'IsOut']) {
				active.push(l);
				var w = 10 + Math.random() * 65;
				weights[l] = w;
				total += w;
			}
		}
		var assigned = 0;
		for (var j = 0; j < letters.length; j++) {
			var ltr = letters[j];
			var isOut = !!gv['Answer' + ltr + 'IsOut'];
			var pctEl = document.getElementById('ataSvgPct' + ltr);
			if (isOut) {
				setSvgBarValue(ltr, 0);
				if (pctEl) {
					pctEl.setAttribute('y', '272');
					pctEl.textContent = '';
				}
			} else {
				var isLast = (ltr === active[active.length - 1]);
				var simPct = isLast ? Math.max(0, 100 - assigned) : Math.round((weights[ltr] / (total || 1)) * 100);
				if (!isLast) assigned += simPct;
				simPct = Math.max(0, Math.min(100, simPct));
				var barY = setSvgBarValue(ltr, simPct);
				if (pctEl) {
					pctEl.setAttribute('y', String(Math.max(26, barY - 10)));
					pctEl.textContent = simPct + '%';
				}
			}
		}
	};
	tick();
	var ataIntervalMs = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) ? 240 : 140;
	ataVotingIntervalId = setInterval(tick, ataIntervalMs);
}

window.startATAVotingSimulation = startATAVotingSimulation;
window.stopATAVotingSimulation = stopATAVotingSimulation;

window.handleATAOverlayAction = function () {
	if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
		window.ShuffleEngine.useATA();
		return;
	}
	if (window.GameVariables && window.GameVariables.QuestionInProgress) {
		$(document).trigger($.Event('keydown', { keyCode: 65 }));
	}
};

window.closeATAOverlay = function () {
	if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
		window.ShuffleEngine.closeATA();
		return;
	}
	stopATAVotingSimulation();
	if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
	if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
	var hadRevealed = !!(window.GameVariables && window.GameVariables.ataLifeLineSequenceCounter >= 3);
	slideOutATAGraph(hadRevealed);
	if (window.GameVariables) {
		window.GameVariables.ataLifeLineSequenceCounter = 0;
		window.GameVariables.CannotLockInFinalAnswer = false;
	}
	$('#btnATA .btn-text').text('ATA');
	if (typeof window.syncLifelineBorderGlint === 'function') {
		window.syncLifelineBorderGlint();
	}
	if (window.GameVariables && window.GameVariables.QuestionInProgress && (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)) {
		if (typeof playBackgroundSound === 'function') {
			playBackgroundSound();
		}
	}
};

function slideInATAGraph(){
	stopATAVotingSimulation();
	var gv = window.GameVariables || {};
	var $overlay = $('.ataGraphDiv');
	$overlay.removeClass('ata-voting ata-revealed');
	$('#ataOverlayStatusBadge').text('READY');
	$('#ataOverlaySummary').text('Ready to poll studio');
	$('#ataOverlayActionBtn').text('Start Vote');

	var letters = ['A', 'B', 'C', 'D'];
	for (var i = 0; i < letters.length; i++) {
		var l = letters[i];
		var isOut = !!gv['Answer' + l + 'IsOut'];
		$('#ataSvgCol' + l).removeClass('ata-is-leader').toggleClass('ata-is-out', isOut);
		$('#ataSvgPct' + l).text('');
		setSvgBarValue(l, 0);
	}

	$overlay.stop(true, true).css('opacity', 1).transition({perspective:0, right:"90px"}, 650, 'ease-out');
}

function generateGraphPercentanges(){
	var gv = window.GameVariables;
	var qLevel = Math.max(1, Math.min(15, Number(gv.QuestionLevel) || 1));
	var percentageOfDifficulty = (qLevel - 1) * 5;
	var beDevious = (Math.random() * 100) > 90;
	var correctLower = String(gv.CurrentCorrectAnswer || '').trim().toLowerCase();

	gv.AnswerAPercent = 0;
	gv.AnswerBPercent = 0;
	gv.AnswerCPercent = 0;
	gv.AnswerDPercent = 0;

	var active = [];
	if (!gv.AnswerAIsOut) active.push('A');
	if (!gv.AnswerBIsOut) active.push('B');
	if (!gv.AnswerCIsOut) active.push('C');
	if (!gv.AnswerDIsOut) active.push('D');

	if (active.length === 0) return;
	if (active.length === 1) {
		gv['Answer' + active[0] + 'Percent'] = 100;
		return;
	}

	var leadLetter = correctLower ? correctLower.toUpperCase() : active[0];
	if (gv['Answer' + leadLetter + 'IsOut'] || beDevious) {
		var altPool = active.filter(function (l) { return l !== leadLetter; });
		leadLetter = altPool.length ? altPool[Math.floor(Math.random() * altPool.length)] : active[0];
	}

	var minLead = Math.max(34, Math.round(92 - percentageOfDifficulty));
	var maxLead = Math.max(minLead + 6, Math.round(98 - percentageOfDifficulty / 1.5));
	var leadPct = Math.min(98, Math.max(30, Math.round(minLead + Math.random() * (maxLead - minLead))));
	gv['Answer' + leadLetter + 'Percent'] = leadPct;

	var remaining = 100 - leadPct;
	var others = active.filter(function (l) { return l !== leadLetter; });
	for (var i = 0; i < others.length; i++) {
		if (i === others.length - 1) {
			gv['Answer' + others[i] + 'Percent'] = Math.max(0, remaining);
		} else {
			var slice = Math.floor(Math.random() * (remaining + 1));
			gv['Answer' + others[i] + 'Percent'] = slice;
			remaining -= slice;
		}
	}
}

function revealGraphPercentages(){
	stopATAVotingSimulation();
	var gv = window.GameVariables || {};
	var $overlay = $('.ataGraphDiv');
	$overlay.removeClass('ata-voting').addClass('ata-revealed');

	var letters = ['A', 'B', 'C', 'D'];
	var pcts = {
		A: gv.AnswerAIsOut ? 0 : Math.max(0, Math.min(100, Number(gv.AnswerAPercent) || 0)),
		B: gv.AnswerBIsOut ? 0 : Math.max(0, Math.min(100, Number(gv.AnswerBPercent) || 0)),
		C: gv.AnswerCIsOut ? 0 : Math.max(0, Math.min(100, Number(gv.AnswerCPercent) || 0)),
		D: gv.AnswerDIsOut ? 0 : Math.max(0, Math.min(100, Number(gv.AnswerDPercent) || 0))
	};

	var maxPct = -1;
	var leaders = [];
	for (var i = 0; i < letters.length; i++) {
		var key = letters[i];
		if (!gv['Answer' + key + 'IsOut'] && pcts[key] > maxPct) {
			maxPct = pcts[key];
			leaders = [key];
		} else if (!gv['Answer' + key + 'IsOut'] && pcts[key] === maxPct) {
			leaders.push(key);
		}
	}

	var fmt = function (pct) {
		try {
			if (typeof window.formatStudioNumber === 'function') {
				return window.formatStudioNumber(pct / 100, 'en', { style: 'percent', numberingSystem: gv.AtANumberingSystem || 'latn' });
			}
			return pct + "%";
		} catch (e) {
			return pct + "%";
		}
	};

	letters.forEach(function (letter, idx) {
		var pct = pcts[letter];
		var isOut = !!gv['Answer' + letter + 'IsOut'];
		var isLeader = !isOut && leaders.indexOf(letter) !== -1 && maxPct > 0;
		var labelStr = fmt(pct);

		setTimeout(function () {
			var $col = $('#ataSvgCol' + letter);
			$col.toggleClass('ata-is-leader', isLeader).toggleClass('ata-is-out', isOut);
			var barY = setSvgBarValue(letter, pct);
			var pctEl = document.getElementById('ataSvgPct' + letter);
			if (pctEl) {
				pctEl.setAttribute('y', String(Math.max(26, barY - 10)));
				pctEl.textContent = isOut ? '0%' : labelStr;
			}
			$('#ataPercentStrap' + letter).html(labelStr);
		}, idx * 55);
	});

	$('#ataOverlayStatusBadge').text('FINAL RESULTS');
	if (leaders.length === 1) {
		$('#ataOverlaySummary').text('Option ' + leaders[0] + ' leads (' + fmt(maxPct) + ')');
	} else if (leaders.length > 1) {
		$('#ataOverlaySummary').text('Tied: ' + leaders.join(' & ') + ' (' + fmt(maxPct) + ')');
	} else {
		$('#ataOverlaySummary').text('Poll complete');
	}
	$('#ataOverlayActionBtn').text('Close Poll');
}

function slideOutATAGraph(showAnswerStraps){
	stopATAVotingSimulation();
	if(window.GameVariables){
		window.GameVariables.ataLifeLineSequenceCounter = 0;
	}
	$('#btnATA .btn-text').text('ATA');
	if (typeof window.syncLifelineBorderGlint === 'function') {
		window.syncLifelineBorderGlint();
	}
	$('.ataGraphDiv').stop(true, true).transition({perspective:0, right:"-460px", opacity:0}, 650, 'ease-in', function(){
		$(this).removeClass('ata-voting ata-revealed');
		var letters = ['A', 'B', 'C', 'D'];
		for (var i = 0; i < letters.length; i++) {
			var l = letters[i];
			setSvgBarValue(l, 0);
			$('#ataSvgCol' + l).removeClass('ata-is-leader ata-is-out');
			$('#ataSvgPct' + l).text('');
		}
		ataLifeLineDisable();
	});
	
	if(showAnswerStraps !== false){
		$('#ataPercentStrapA').parent().transition({perspective:0, opacity:1}, 250, 'linear');
		$('#ataPercentStrapB').parent().transition({perspective:0, opacity:1}, 250, 'linear');
		$('#ataPercentStrapC').parent().transition({perspective:0, opacity:1}, 250, 'linear');
		$('#ataPercentStrapD').parent().transition({perspective:0, opacity:1}, 250, 'linear');
	}
}

/****************************************************************************************************************/
/* Switch the Question Life Line Functions */
/****************************************************************************************************************/

function stqLifeLineSlideIn(){
	// Hide Time Freeze icon once Switch the Question slides in (after Q10)
	$('.freezeTreeLifeLine, .freezeStrapLifeLine').stop(true, true).fadeOut(240, function(){
		$(this).css('opacity', 0);
	}).removeClass('lifeline-available lifeline-just-unlocked is-frozen');
	// 4 Lifelines evenly spaced and centered across the 760px Money Tree (margins 101px, gaps 22px)
	$('.pafLifeLine').transition({perspective:0, 'left':'101px'}, 500, 'linear');
	$('.ffLifeLine').transition({perspective:0, 'left':'246px'}, 500, 'linear');
	$('.ataLifeLine').transition({perspective:0, 'left':'391px'}, 500, 'linear');
	$('.stqLifeLine').transition({perspective:0, opacity: 1, 'left':'536px'}, 500, 'linear');
	
	$('.ffStrapLifeLine').transition({perspective:0, 'left':'625px'}, 500);
	$('.ataStrapLifeLine').transition({perspective:0, 'left':'850px'}, 500);
	$('.stqStrapLifeLine').transition({perspective:0, 'left':'1075px'}, 500);
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse({ forceStqUnlock: true });
	}
}

function stqLifeLineSlideOut(){
	window.GameVariables.LifeLineAnimationCounter = 0;
	var gv = window.GameVariables || {};
	var se = window.ShuffleEngine;
	var te = window.TournamentEngine;
	var rf = window.RapidFireEngine;
	var showFreezeSlot = (!(se && se.isActive) && !(te && te.isActive) && !(rf && rf.isActive) && !gv.IsNoTimerMode && ((Number(gv.QuestionLevel) || 1) <= 10));
	if(showFreezeSlot){
		$('.pafLifeLine').transition({perspective:0, 'left':'101px'}, 500, 'linear');
		$('.ffLifeLine').transition({perspective:0, 'left':'246px'}, 500, 'linear');
		$('.ataLifeLine').transition({perspective:0, 'left':'391px'}, 500, 'linear');
		$('.ffStrapLifeLine').transition({perspective:0, 'left':'625px'}, 500);
		$('.ataStrapLifeLine').transition({perspective:0, 'left':'850px'}, 500);
	} else {
		// 3 Lifelines evenly spaced and centered inside the 750px usable Money Tree area (x=10..760, center=385)
		$('.pafLifeLine').transition({perspective:0, 'left':'143px'}, 500, 'linear');
		$('.ffLifeLine').transition({perspective:0, 'left':'323px'}, 500, 'linear');
		$('.ataLifeLine').transition({perspective:0, 'left':'503px'}, 500, 'linear');
		$('.ffStrapLifeLine').transition({perspective:0, 'left':'745px'}, 500);
		$('.ataStrapLifeLine').transition({perspective:0, 'left':'1090px'}, 500);
	}
	$('.stqLifeLine').transition({perspective:0, opacity: 0, 'left':'760px'}, 500, 'linear');
	$('.stqStrapLifeLine').transition({perspective:0, 'left':'1870px'}, 500);
	$('.stqLifeLine, .stqStrapLifeLine, #btnSTQ').removeClass('lifeline-available lifeline-just-unlocked');
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

function stqPulseLifeLine(){
	$('.stqLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.stqLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.stqLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.stqLifeLine .lifelineYellowTreeImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.stqStrapLifeLine').transition({perspective:0, scale:[1.25,1.25]}, 250, 'ease-out', function(){
		$('.stqStrapLifeLine').transition({perspective:0, scale:[1,1]}, 500, 'ease-in', function(){
			
		});
	});
	
	$('.stqStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 1}, 250, 'ease-out', function(){
		$('.stqStrapLifeLine .lifelineYellowStrapImg').transition({perspective:0, opacity: 0}, 500, 'ease-in', function(){
			
		});
	});
}

function stqLifeLineDisable(){
	$('.stqLifeLine .lifelineUsedImg').css('opacity', 1);
	$('.stqLifeLine .lifelineTreeImg').css('opacity', 1);
	$('.stqStrapLifeLine .lifelineUsedStrapImg').css('opacity', 1);
	$('.stqStrapLifeLine .lifelineStrapImg').css('opacity', 1);
	$('.stqLifeLine, .stqStrapLifeLine, #btnSTQ').removeClass('lifeline-available lifeline-just-unlocked');
}

function switchOutToNewQuestion(){
	clearTimeout(window.GameVariables.ShowAnswerTimeout);
	resetAnswerStraps();
	stqLifeLineDisable();
	window.GameVariables.IsSTQLifeLineUsed = true;
	setQuestion(true);
	$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-331px'}, 0);
	$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-256px'}, 0);
	$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-192px', 'rotateX':'0deg'}, 0);
	$('.timerStrapDiv').transition({perspective:0, opacity: 0, 'bottom':'241px'}, 0);
	var _stqCfgSecs = (typeof window.getConfiguredTierTimerSeconds === 'function')
		? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel)
		: (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
	if((_stqCfgSecs <= 0 || window.GameVariables.IsNoTimerMode) && typeof hideTimer === 'function'){
		hideTimer();
	}
	$('.questionStrapDiv').transition({perspective:4096, 'bottom':'62px'}, 700, 'cubic-bezier(0.5, 2, 0.5, 1)', function(){
		if(window.GameVariables && (window.GameVariables.IsSuperpowerActiveOnQuestion || window.GameVariables.IsNoTimerMode)) return;
		var secs = (typeof window.getConfiguredTierTimerSeconds === 'function')
			? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel)
			: (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
		if(secs <= 0){
			if(typeof hideTimer === 'function') hideTimer();
			return;
		}
		var lvl = window.GameVariables.QuestionLevel;
		var code = lvl < 6
			? (window.GameVariables.FirstTierTimer !== undefined ? window.GameVariables.FirstTierTimer : 3)
			: (lvl < 11
				? (window.GameVariables.SecondTierTimer !== undefined ? window.GameVariables.SecondTierTimer : 4)
				: (window.GameVariables.ThirdTierTimer !== undefined ? window.GameVariables.ThirdTierTimer : 0));
		if(code == 1) tier1Timer();
		else if(code == 2) tier2Timer();
		else if(code == 3) tier3Timer();
		else if(code == 4) tier4Timer();
		else if(code == 5) tier5Timer();
		else if(typeof applyCustomSecondsTimer === 'function') applyCustomSecondsTimer(secs);
		$('.timerStrapDiv').show().transition({perspective:0, opacity: 1, 'bottom':'241px'}, 500, 'linear');
	});
}

function switchAnimation(){
	$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-412px'}, 375, 'linear');
	$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-412px'}, 375, 'linear');
	$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-192px'}, 375, 'linear');
	$('.timerStrapDiv').transition({perspective:0, 'bottom':'-111px'}, 375, 'linear', function(){
		$('.timerStrapDiv').transition({perspective:0, opacity: 0, 'bottom':'241px'}, 0);
	});
}

/****************************************************************************************************************/
/* Other Life Line Functions */
/****************************************************************************************************************/

function showLifeLineCentered(target){
	window.GameVariables.ShowLifeLineCenteredAnimation = true;
	
	$(target).css('opacity', 1);
		
	$('.answerStrapLifeLineCenterContainerDiv').transition({perspective:0, scale:[1,1], opacity:1}, 200, 'linear');
}

function hideLifeLineCentered(){
	window.GameVariables.ContinuePulsingLifeLineCenter = false;
	window.GameVariables.ShowLifeLineCenteredAnimation = false;
	$('.answerStrapLifeLineCenterContainerDiv').transition({perspective:0, scale:[0.2,0.2], opacity:0}, 200, 'linear', function(){
		$('.lifelineCenterImg').css('opacity', 0);
	});
}

function hideJustLifeLineCenteredContainer(){
	$('.answerStrapLifeLineCenterDiv').css('opacity', 0);
}

function showJustLifeLineCenteredContainer(){
	$('.answerStrapLifeLineCenterDiv').css('opacity', 1);
}

function slideLifeLineStrapIn(){
	$('.lifeLinesLeftStrapDiv').addClass('is-strap-visible').transition({perspective:2048, 'bottom':'-16px', 'rotateX':'-90deg', opacity:1}, 1, 'linear', function(){
		$('.lifeLinesLeftStrapDiv').transition({perspective:2048, 'bottom':'64px', 'rotateX':'0deg'}, 500);
	});
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

function slideLifeLineStrapOut(){
	$('.lifeLinesLeftStrapDiv').removeClass('is-strap-visible').transition({perspective:2048, 'bottom':'-16px', 'rotateX':'-90deg'}, 500, function(){
		$('.lifeLinesLeftStrapDiv').transition({perspective:2048, 'bottom':'149px', 'rotateX':'-90deg', opacity:0}, 1, 'linear');
	});
}

function escapeHtml(string) {
	var entityMap = {
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;',
		'/': '&#x2F;'
	};
	return String(string).replace(/[&<>"'\/]/g, function (s) {
		return entityMap[s];
	});
}

function showToastNotification(text){
	var toast = $('#gameToast');
	if(toast.length === 0){
		$('body').append('<div id="gameToast" style="position:fixed !important;top:66px;left:50%;transform:translateX(-50%) translateY(-6px);margin:0 !important;background:rgba(10,18,38,0.95);border:1px solid rgba(56,189,248,0.65);box-shadow:0 8px 24px rgba(0,0,0,0.65),0 0 18px rgba(56,189,248,0.35);color:#f8fafc;padding:9px 16px;border-radius:10px;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:600;z-index:999999;opacity:0;transition:opacity 0.25s ease,transform 0.25s cubic-bezier(0.16,1,0.3,1);pointer-events:none;max-width:calc(100vw - 24px);white-space:normal;text-align:center;line-height:1.35;box-sizing:border-box;backdrop-filter:blur(8px);"></div>');
		toast = $('#gameToast');
	}
	toast.text(text).css({ opacity: 1, transform: 'translateX(-50%) translateY(0px)' });
	clearTimeout(window.__toastTimeout);
	window.__toastTimeout = setTimeout(function(){
		toast.css({ opacity: 0, transform: 'translateX(-50%) translateY(-6px)' });
	}, 3000);
}