$(document).ready(function(){
	init();
});

function init(){
	/* ***DO NOT TAMPER WITH ANYTHING IS THIS FILE UNLESS YOU KNOW WHAT IT DOES OR IS DOING!*** */
	if (typeof window.applyStudioSettings === 'function') {
		window.applyStudioSettings({ silent: true });
	}
	getContestantsForGame();
	renderMoneyTreeTable();
	setStartingQuestionLevel(window.GameVariables.StartingQuestionLevel);
	setLevelOnMoneyTree(window.GameVariables.QuestionLevel);
	
	if(window.GameVariables.displaySecondsAndTimerBar == true){
		document.querySelector('.timerBaseDiv').style.opacity = 1;
	}
	else{
		document.querySelector('.timerBaseDiv').style.opacity = 0;
	}
	
	var initPrizeAmt = window.GameVariables.PrizeAmounts[window.GameVariables.QuestionLevel - 2] || 0;
	$('.totalPrizeMoneyWonDiv').html(typeof window.formatMoneyForLanguage === 'function' ? window.formatMoneyForLanguage(initPrizeAmt) : accounting.formatMoney(initPrizeAmt, "Pts ", 0));
	
	/* Set initial transitions on certain elements */
	$('.answerStrapLifeLineCenterContainerDiv').transition({perspective:0, scale:[0.2, 0.2], opacity:0}, 1);
	$('#logoBeam1Img').transition({perspective:0, rotate:"-=11.25"}, 1, 'linear');
	
	getAllQuestionsForGame();
	if(typeof hideMillionaireLogo === 'function'){
		hideMillionaireLogo();
	}
	$('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
	
	if(window.GameVariables.IsPAFLifeLineUsed == true){
		pafLifeLineDisable();
	}
	
	if(window.GameVariables.IsFFLifeLineUsed == true){
		ffLifeLineDisable();
	}
	
	if(window.GameVariables.IsATALifeLineUsed == true){
		ataLifeLineDisable();
	}
	
	if(window.GameVariables.IsSTQLifeLineUsed == true || window.GameVariables.IsSTQLifeLineActiveAtStart == true){
		stqLifeLineSlideIn();
		stqLifeLineDisable();
		setQuestion(true);
	}
	else if(window.GameVariables.QuestionLevel >= window.GameVariables.STQUnlockedLevel){
		stqLifeLineSlideIn();
	}
	
	if(window.GameVariables.ContestantFirstName != ""){
		var fullContestant = (window.GameVariables.ContestantFirstName + " " + window.GameVariables.ContestantLastName).trim();
		$('.contestantNameAndLocationDiv .contestantNameP').text(fullContestant);
		$('.contestantNameAndLocationDiv .contestantLocationP').text(window.GameVariables.ContestantLocation);
		$('.millionaireWinnerNameDiv').text(fullContestant);
	}
	
	$('.totalPrizeDiv').text(window.GameVariables.TotalPrizeText);
	$('.millionaireWinnerDiv').text(window.GameVariables.MillionaireText);
	$('.pafClockTimeDiv>span').text(
		typeof window.formatStudioNumber === 'function'
			? window.formatStudioNumber(30, 'en', { numberingSystem: window.GameVariables.PaFNumberingSystem })
			: String(30)
	);
	
	document.querySelector('.moneyTreeTable').style.scale = window.GameVariables.TreeScale + '% 100%';
	document.querySelector('.winningsP').style.scale = window.GameVariables.WinTextScale + '% 100%';
	document.querySelector('.totalPrizeMoneyWonDiv').style.scale = window.GameVariables.TPMTextScale + '% 100%';
	
	pafPulseLifeLine();
}

function QuestionAndAnswer(){
	this.Category = null;
	this.CategoryTag = null;
	this.Question = null;
	this.AnswerA = null;
	this.AnswerB = null;
	this.AnswerC = null;
	this.AnswerD = null;
	this.CorrectAnswer = null;
	this.ImageUrl = null;
	this.EnglishPair = null;
}

function setStartingQuestionLevel(level){
	window.GameVariables.QuestionLevel = level;
}

var __activeQuestionsXhr = null;
var __activeQuestionsKey = "";
var __questionsCallbacks = [];
var __soloResetInFlight = false;
var __activeResetRunId = null;

window.clearSoloResetInFlight = function(){
	__soloResetInFlight = false;
	__activeResetRunId = null;
};

window.isSoloResetInFlight = function(){
	return !!__soloResetInFlight;
};

function getAllQuestionsForGame(){
	var initRunId = window.GameVariables.SoloRunId;
	fetchAndLoadQuestions(function(){
		if(window.GameVariables.SoloRunId === initRunId && !window.GameVariables.QuestionInProgress && !window.__soloGameLaunched && (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)){
			setQuestion(false);
		}
	});
}

function getLangScriptRegex(langCode){
	if(langCode === 'te') return /[\u0C00-\u0C7F]/;
	if(langCode === 'hi' || langCode === 'bho' || langCode === 'mr') return /[\u0900-\u097F]/;
	if(langCode === 'bn') return /[\u0980-\u09FF]/;
	if(langCode === 'gu') return /[\u0A80-\u0AFF]/;
	if(langCode === 'pa') return /[\u0A00-\u0A7F]/;
	if(langCode === 'or') return /[\u0B00-\u0B7F]/;
	if(langCode === 'ml') return /[\u0D00-\u0D7F]/;
	if(langCode === 'kn') return /[\u0C80-\u0CFF]/;
	if(langCode === 'ta') return /[\u0B80-\u0BFF]/;
	if(langCode === 'th') return /[\u0E00-\u0E7F]/;
	if(langCode === 'ar' || langCode === 'fa' || langCode === 'ur') return /[\u0600-\u06FF]/;
	if(langCode === 'zh') return /[\u4E00-\u9FFF]/;
	if(langCode === 'ja') return /[\u3040-\u30FF\u4E00-\u9FFF]/;
	if(langCode === 'ko') return /[\uAC00-\uD7AF]/;
	if(langCode === 'ru') return /[\u0400-\u04FF]/;
	return null;
}

function mapRawQuestionsToGameObjects(list){
	return list.map(function(q){
		var qAndA = new QuestionAndAnswer();
		var qText = (q.question || "").replace(/\\n/g, "<br />");
		var catTag = (typeof window.resolveQuestionCategoryTag === 'function')
			? window.resolveQuestionCategoryTag(q.category, qText)
			: (q.category || "General Knowledge");
		qAndA.Category = catTag;
		qAndA.CategoryTag = catTag;
		qAndA.Question = qText;
		qAndA.AnswerA = q.a || "";
		qAndA.AnswerB = q.b || "";
		qAndA.AnswerC = q.c || "";
		qAndA.AnswerD = q.d || "";
		qAndA.CorrectAnswer = (q.correct || "a").toLowerCase();
		qAndA.ImageUrl = q.imageUrl || null;
		qAndA.EnglishPair = (q.en && typeof q.en === 'object') ? q.en : null;
		return qAndA;
	});
}

function fetchAndLoadQuestions(callback, opts){
	opts = opts || {};
	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
	var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
	var langCode = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : ((window.GameVariables && window.GameVariables.SelectedLanguage) || 'en');
	var hasLocalBank = (langCode !== 'en' && typeof window.hasLocalizedQuestionBank === 'function' && window.hasLocalizedQuestionBank(langCode));
	var fetchKey = [isTenQ ? '10q' : '15q', diffFilter, topicFilter, langCode].join('|');

	if (!opts.forceNew && __activeQuestionsXhr && __activeQuestionsXhr.readyState !== 4 && __activeQuestionsKey === fetchKey) {
		if (typeof callback === 'function') __questionsCallbacks.push(callback);
		return;
	}
	if (__activeQuestionsXhr && __activeQuestionsXhr.readyState !== 4) {
		try { __activeQuestionsXhr.abort(); } catch (e) {}
		__activeQuestionsXhr = null;
	}
	__activeQuestionsKey = fetchKey;
	__questionsCallbacks = typeof callback === 'function' ? [callback] : [];

	function flushCallbacks(){
		var list = __questionsCallbacks.slice();
		__questionsCallbacks = [];
		__activeQuestionsXhr = null;
		for (var i = 0; i < list.length; i++) {
			try { list[i](); } catch (e) {}
		}
	}

	function applyNativeFallbackBank(){
		var localBank = (typeof window.getLocalizedQuestionBank === 'function') ? window.getLocalizedQuestionBank(langCode) : null;
		if(Array.isArray(localBank) && localBank.length >= 15){
			window.GameVariables.QuestionsAndAnswers = mapRawQuestionsToGameObjects(isTenQ ? localBank.slice(0, 10) : localBank.slice(0, 15));
			window.GameVariables.SwitchQuestionsAndAnswers = mapRawQuestionsToGameObjects(localBank.slice(0, 15));
			window.GameVariables._loadedQuestionLang = langCode;
			flushCallbacks();
			return true;
		}
		return false;
	}

	var excludeRecent = (window.QuestionMemory && typeof window.QuestionMemory.getExcludeList === 'function')
		? window.QuestionMemory.getExcludeList(80)
		: [];
	var myXhr = $.ajax({
		type: "POST",
		url: "/api/generate-questions?t=" + new Date().getTime(),
		contentType: "application/json; charset=utf-8",
		timeout: 16000,
		data: JSON.stringify({
			mode: isTenQ ? "tournament_finale" : "solo",
			format: isTenQ ? "10q" : "15q",
			difficulty: isTenQ ? "hard" : "standard",
			difficultyFilter: diffFilter,
			topic: topicFilter,
			language: langCode,
			excludeQuestions: excludeRecent,
			roundId: Date.now() + "-" + Math.floor(Math.random() * 1e6)
		}),
		dataType: "json",
		success: function(data){
			if (myXhr !== __activeQuestionsXhr) return;
			if(data && data.success !== false && Array.isArray(data.questions) && data.questions.length >= 10){
				var scriptRe = getLangScriptRegex(langCode);
				if (scriptRe) {
					var sampleQ = data.questions[0] || {};
					if (!scriptRe.test(String(sampleQ.question || ''))) {
						if (applyNativeFallbackBank()) return;
					}
				}
				var mainQuestionsRaw = isTenQ ? data.questions.slice(0, 10) : data.questions;
				if (window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) {
					var targetCount = isTenQ ? 10 : 15;
					var allCustom = window.CustomQuestionDeck.getActiveQuestions();
					mainQuestionsRaw = window.CustomQuestionDeck.mergeWithBaseQuestions(mainQuestionsRaw, targetCount).slice(0, targetCount);
					if (allCustom.length > targetCount) {
						data.switchQuestions = allCustom.slice(targetCount).concat(Array.isArray(data.switchQuestions) ? data.switchQuestions : []);
					}
				} else if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function') {
					window.QuestionMemory.remember(mainQuestionsRaw);
				}
				window.GameVariables.QuestionsAndAnswers = mapRawQuestionsToGameObjects(mainQuestionsRaw);
				window.GameVariables._loadedQuestionLang = langCode;

				if(Array.isArray(data.switchQuestions) && data.switchQuestions.length >= 1){
					var swQuestionsRaw = isTenQ ? data.switchQuestions.slice(0, 10) : data.switchQuestions;
					window.GameVariables.SwitchQuestionsAndAnswers = mapRawQuestionsToGameObjects(swQuestionsRaw);
				}
				flushCallbacks();
			} else {
				if (hasLocalBank && applyNativeFallbackBank()) return;
				getAllQuestionsFromXmlFallback(flushCallbacks);
			}
		},
		error: function(xhr, status){
			if (status === 'abort' || myXhr !== __activeQuestionsXhr) return;
			if (hasLocalBank && applyNativeFallbackBank()) return;
			getAllQuestionsFromXmlFallback(flushCallbacks);
		}
	});
	__activeQuestionsXhr = myXhr;
}

function parseXmlQuestionsIntoList(xml, targetList){
	$(xml).find('question').each(function(){
		var $node = $(this);
		var aEl = $node.find('a')[0];
		var bEl = $node.find('b')[0];
		var cEl = $node.find('c')[0];
		var dEl = $node.find('d')[0];
		if(!aEl || !bEl || !cEl || !dEl) return;
		var qAndA = new QuestionAndAnswer();
		var rawCat = ($node.find('category')[0] && $node.find('category')[0].textContent) || "";
		var qText = ($node.find('text')[0] && $node.find('text')[0].textContent || "").replace("++++","<br />");
		var catTag = (typeof window.resolveQuestionCategoryTag === 'function')
			? window.resolveQuestionCategoryTag(rawCat, qText)
			: (rawCat || "General Knowledge");
		qAndA.Category = catTag;
		qAndA.CategoryTag = catTag;
		qAndA.Question = qText;
		qAndA.AnswerA = aEl.textContent || "";
		qAndA.AnswerB = bEl.textContent || "";
		qAndA.AnswerC = cEl.textContent || "";
		qAndA.AnswerD = dEl.textContent || "";

		if(aEl.getAttribute('correct') === "yes") qAndA.CorrectAnswer = "a";
		else if(bEl.getAttribute('correct') === "yes") qAndA.CorrectAnswer = "b";
		else if(cEl.getAttribute('correct') === "yes") qAndA.CorrectAnswer = "c";
		else if(dEl.getAttribute('correct') === "yes") qAndA.CorrectAnswer = "d";
		else qAndA.CorrectAnswer = "a";

		targetList.push(qAndA);
	});
}

function getAllQuestionsFromXmlFallback(doneCb){
	var mainReq = $.ajax({
		type: "GET",
		url: "questions.xml",
		dataType: "xml",
		timeout: 8000,
		success: function(xml) {
			window.GameVariables.QuestionsAndAnswers = [];
			parseXmlQuestionsIntoList(xml, window.GameVariables.QuestionsAndAnswers);
		}
	});

	var switchReq = $.ajax({
		type: "GET",
		url: "switchQuestions.xml",
		dataType: "xml",
		timeout: 8000,
		success: function(xml) {
			window.GameVariables.SwitchQuestionsAndAnswers = [];
			parseXmlQuestionsIntoList(xml, window.GameVariables.SwitchQuestionsAndAnswers);
		}
	});

	$.when(mainReq, switchReq).always(function(){
		if(typeof doneCb === 'function') doneCb();
	});
}

function resetAndStartNewGame(onComplete, opts){
	var explicitNoTimer = !!(opts && opts.noTimerMode === true);
	var preserveTenQ = (opts && typeof opts.tenQFinale === 'boolean')
		? opts.tenQFinale
		: (!explicitNoTimer && !!(window.GameVariables && (window.GameVariables._launchingTenQFinale || window.GameVariables.IsTenQuestionFormat || window.GameVariables._isTournamentFinaleMode || (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10))));
	var preserveNoTimer = !preserveTenQ && ((opts && typeof opts.noTimerMode === 'boolean')
		? opts.noTimerMode
		: !!(window.GameVariables && window.GameVariables.IsNoTimerMode));
	var _fmtInit = function(v, opts){ return typeof window.formatMoneyForLanguage === 'function' ? window.formatMoneyForLanguage(v, undefined, opts) : ('Pts ' + v); };
	showToastNotification(preserveTenQ ? ("🔄 Generating 10-Question Grand Finale (" + _fmtInit(1000) + "–" + _fmtInit(1000000, { compact: true }) + ")...") : (preserveNoTimer ? ("🔄 Generating new questions for No Timer Mode (" + _fmtInit(100) + "–" + _fmtInit(1000000, { compact: true }) + ")...") : "🔄 Generating brand new questions & resetting game..."));
	window.__soloGameLaunched = false;
	window.__soloLaunchInFlight = false;
	
	window.GameVariables.SoloRunId = (window.GameVariables.SoloRunId || 0) + 1;
	window.GameVariables._needsClassicSoloReset = false;
	var resetRunId = window.GameVariables.SoloRunId;
	__soloResetInFlight = true;
	__activeResetRunId = resetRunId;

	clearTimeout(window.GameVariables.ShowAnswerTimeout);
	clearTimeout(window.GameVariables.ShowWinnerTimeout);
	clearTimeout(window.GameVariables.ScaleTreeTimeout);
	clearTimeout(window.GameVariables.PAFClockTimeout);
	clearTimeout(window.__ataVoteTimeout);
	clearTimeout(window.__ataDoneTimeout);

	try {
		if(typeof pauseTimer === 'function') pauseTimer();
		if(typeof window.resetClassicFreezeTimer === 'function') window.resetClassicFreezeTimer();
	} catch(e) {}
	try {
		if(typeof hideTimer === 'function') hideTimer();
	} catch(e) {}
	try {
		if(typeof stopGeneralSound === 'function') stopGeneralSound();
	} catch(e) {}
	try {
		if(typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
	} catch(e) {}
	try {
		if(typeof stopLongActiveSound === 'function') stopLongActiveSound();
	} catch(e) {}
	try {
		if(typeof stopShortActiveSound === 'function') stopShortActiveSound();
	} catch(e) {}
	try {
		if(typeof stopShortPassiveSound === 'function') stopShortPassiveSound();
	} catch(e) {}
	try {
		if(typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
	} catch(e) {}
	try {
		if(typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
	} catch(e) {}
	try {
		if(window.GameVariables && window.GameVariables.GeneralSound) window.GameVariables.GeneralSound.pause();
	} catch(e) {}

	if(window.TournamentEngine && window.TournamentEngine.isActive){
		window.TournamentEngine.exitToSoloMode(false);
	}
	if(window.RapidFireEngine && window.RapidFireEngine.isActive){
		window.RapidFireEngine.exitToSoloMode(false);
	}
	if(window.ShuffleEngine && window.ShuffleEngine.isActive){
		window.ShuffleEngine.exitToSoloMode(false);
	}
	if(typeof window.hideFffContestantHud === 'function'){
		window.hideFffContestantHud();
	}
	if(window.AudienceAudio && typeof window.AudienceAudio.stopAll === 'function'){
		window.AudienceAudio.stopAll();
	}

	$('#stageWelcomeOverlay').stop(true, true).hide();
	$('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
	
	// Reset question levels & game state counters
	window.GameVariables.IsNoTimerMode = preserveNoTimer;
	window.GameVariables.QuestionLevel = 1;
	window.GameVariables.StartingQuestionLevel = 1;
	window.GameVariables.QuestionSequenceCounter = -1;
	window.GameVariables.MoneyTreeSequenceCounter = 0;
	window.GameVariables.RevealAnswerCounter = 0;
	window.GameVariables.commericalSequenceCounter = 0;
	window.GameVariables.pafLifeLineSequenceCounter = 0;
	window.GameVariables.ataLifeLineSequenceCounter = 0;
	window.GameVariables.stqLifeLineSequenceCounter = 0;
	window.GameVariables.PAFClockPaused = false;
	window.__ffLifelineActive = false;
	window.__wrongAnswerLightingActive = false;
	window.__correctAnswerLightingActive = false;
	window.__walkAwayLightingActive = false;
	window.__millionaireWinLightingActive = false;
	window.__lightsDownLightingTheme = null;
	if(typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
	if(typeof window.setStudioLightsMilestonePulse === 'function') window.setStudioLightsMilestonePulse(false);
	if(typeof window.setStudioLightsAudienceVotingPulse === 'function') window.setStudioLightsAudienceVotingPulse(false);
	if(typeof window.setStudioLightsDownBright === 'function') window.setStudioLightsDownBright(false);
	window.GameVariables.walkAwaySequenceCounter = 0;
	window.GameVariables.IsPlayingFasestFinger = false;
	window.GameVariables.IsLogoShowing = false;
	window.GameVariables.IsWalkingAway = false;
	window.GameVariables.QuestionInProgress = false;
	window.GameVariables.IsInCommercial = false;
	window.GameVariables.IsFirstQuestionOfGame = true;
	window.GameVariables.FirstTierBackgroundSoundPlaying = false;
	window.GameVariables.CannotLockInFinalAnswer = false;
	window.GameVariables.CurrentTargetAnswer = "";
	window.GameVariables.CurrentCorrectAnswer = "";
	window.GameVariables.IsTotalPrizeMoneyShowing = false;
	window.GameVariables.IsLevelStrapShowing = false;

	window.GameVariables.AnswerAIsOut = false;
	window.GameVariables.AnswerBIsOut = false;
	window.GameVariables.AnswerCIsOut = false;
	window.GameVariables.AnswerDIsOut = false;

	// Reset Super Question & 2x Superpower state
	if(typeof window.resetSuperQuestionAndSuperpowerState === 'function'){
		window.resetSuperQuestionAndSuperpowerState();
	}
	if(window.StudioAnalytics && typeof window.StudioAnalytics.resetRun === 'function'){
		window.StudioAnalytics.resetRun();
	}

	// Reset all lifelines
	window.GameVariables.IsPAFLifeLineUsed = false;
	window.GameVariables.IsFFLifeLineUsed = false;
	window.GameVariables.IsATALifeLineUsed = false;
	window.GameVariables.IsSTQLifeLineUsed = false;
	window.GameVariables.IsSTQLifeLineActiveAtStart = false;

	// Reset lifeline visuals & control deck states
	$('.jumpTreeLifeLine').stop(true, true).hide().removeClass('is-used lifeline-available lifeline-just-unlocked');
	$('.pafLifeLine').css('left', '138px').show();
	$('.ffLifeLine').css('left', '318px').show();
	$('.ataLifeLine').css('left', '498px').show();
	$('.lifelineUsedImg').css('opacity', 0);
	$('.lifelineUsedStrapImg').css('opacity', 0);
	$('#btn5050, #btnPAF, #btnATA, #btnSTQ').removeClass('btn-used');
	$('#btnPAF .btn-text').text('PAF');
	$('#btnATA .btn-text').text('ATA');
	if(typeof window.resetClassicFreezeTimer === 'function') window.resetClassicFreezeTimer();
	if(typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
	if(typeof window.syncLifelineAvailabilityPulse === 'function') window.syncLifelineAvailabilityPulse();
	$('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });
	$('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
	$('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');

	// Apply mode-specific prize ladder & reset money tree + winnings
	window.GameVariables.LastWonQuestionLevel = 0;
	if(typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
	if(typeof stqLifeLineSlideOut === 'function') stqLifeLineSlideOut();
	if(preserveTenQ){
		if(window.GameVariables){
			window.GameVariables.IsTenQuestionFormat = true;
			window.GameVariables._isTournamentFinaleMode = true;
			window.GameVariables.IsNoTimerMode = false;
		}
		renderMoneyTreeTable();
	} else if(preserveNoTimer && typeof window.applyNoTimerModeVariables === 'function'){
		window.applyNoTimerModeVariables();
	} else if(!preserveNoTimer && typeof window.restoreClassicSoloVariables === 'function'){
		window.restoreClassicSoloVariables();
	} else {
		renderMoneyTreeTable();
	}
	setLevelOnMoneyTree(1);
	var _zeroLbl = typeof window.formatMoneyForLanguage === 'function' ? window.formatMoneyForLanguage(0) : "Pts 0";
	$('.totalPrizeMoneyWonDiv').html(_zeroLbl);
	$('.winningsP').html(_zeroLbl);
	if(typeof hideAmountWon === 'function') hideAmountWon();
	hideTotalPrizeMoneyStrap();
	hideMillionaireTitleStrap();
	hideLevelStrap();
	hideQuestionAndAnswerStraps();
	resetAnswerStraps();
	hideLifeLineCentered();

	var shouldForceNew = Array.isArray(window.GameVariables.QuestionsAndAnswers) && window.GameVariables.QuestionsAndAnswers.length > 0;
	// Fetch fresh questions from backend API (reusing matching empty-stage in-flight prefetch for instant Q1)
	fetchAndLoadQuestions(function(){
		if(__activeResetRunId === resetRunId){
			__soloResetInFlight = false;
			__activeResetRunId = null;
		}
		if(window.GameVariables.SoloRunId !== resetRunId){
			return;
		}
		if((window.TournamentEngine && window.TournamentEngine.isActive) || (window.RapidFireEngine && window.RapidFireEngine.isActive) || (window.ShuffleEngine && window.ShuffleEngine.isActive)){
			return;
		}
		if(typeof window.launchSoloGame === 'function'){
			window.launchSoloGame({ fromReset: true, noTimerMode: preserveNoTimer, tenQFinale: preserveTenQ, autoPresent: true });
		} else {
			setQuestion(false);
			showToastNotification(preserveTenQ ? ("🌟 10-Question Finale loaded! Press [→] for Question 1 (" + _fmtInit(1000) + ")") : (preserveNoTimer ? ("✨ No Timer Mode loaded! Press [→] for Question 1 (" + _fmtInit(100) + ")") : ("✨ New game loaded! Press [→] for Question 1 (" + _fmtInit(500) + ")")));
		}
		if(typeof onComplete === 'function') onComplete();
	}, { forceNew: shouldForceNew });
}