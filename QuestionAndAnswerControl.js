window.resolveQuestionCategoryTag = function(rawCategory, questionText){
	var cat = String(rawCategory || '').replace(/<[^>]*>/g, '').trim();
	cat = cat.replace(/^Entertainment:\s*|^Science:\s*/i, '').trim();

	var genericMap = {
		'': true,
		'quotes': true,
		'general': true,
		'general knowledge': true,
		'trivia': true,
		'misc': true,
		'miscellaneous': true,
		'uncategorized': true
	};

	var text = String(questionText || '').replace(/<[^>]*>/g, ' ').toLowerCase();

	// Normalize common noisy categories into crisp broadcast tags
	if (/^science\s*&\s*nature$/i.test(cat) || /^general science$/i.test(cat)) {
		cat = 'Science';
	} else if (/^computers$/i.test(cat)) {
		cat = 'Technology';
	} else if (/^film$/i.test(cat) || /^television$/i.test(cat) || /^video games$/i.test(cat) || /^comics$/i.test(cat) || /^celebrities$/i.test(cat) || /^cartoon/i.test(cat)) {
		cat = 'Pop Culture';
	} else if (/^books$/i.test(cat)) {
		cat = 'Literature';
	}

	if (!genericMap[cat.toLowerCase()]) {
		return cat;
	}

	// Dynamic keyword-based category inference when category is missing or generic
	var rules = [
		{ tag: 'Science', re: /\b(atom|atomic|element|chemical|chemistry|periodic table|molecule|physics|biology|gravity|dna|cell|photosynthesis|oxygen|nitrogen|carbon dioxide|hydrogen|neutron|proton|electron|scientist|newton|einstein|enzyme|boiling point|magnet|radiation|all that glitters|gold|silver)\b/i },
		{ tag: 'Astronomy', re: /\b(planet|solar system|galaxy|telescope|orbit|asteroid|comet|lunar|mars|jupiter|saturn|venus|mercury|neptune|uranus|constellation|nebula|eclipse|astronaut|nasa|spacecraft)\b/i },
		{ tag: 'History', re: /\b(century|war|emperor|king|queen|president|revolution|treaty|ancient|empire|dynasty|battle|independence|colonial|medieval|pharaoh|monarch|historical|founded in|constitution|world war|civil war)\b/i },
		{ tag: 'Geography', re: /\b(capital|continent|ocean|river|mountain|country|countries|island|desert|city|border|sea|lake|peninsula|hemisphere|equator|glacier|volcano|highest peak|longest river)\b/i },
		{ tag: 'Pop Culture', re: /\b(movie|film|television|tv|show|animated|cartoon|sitcom|song|album|singer|band|actor|actress|superhero|comic|video game|oscar|academy award|grammy|celebrity|bazinga|spongebob|batman|wizard of oz|price is right|happy birthday|hollywood|broadway)\b/i },
		{ tag: 'Literature', re: /\b(novel|book|author|poet|poem|shakespeare|play|playwright|literary|chapter|fiction|trilogy|saying|proverb|idiom|phrase|tune)\b/i },
		{ tag: 'Sports', re: /\b(cricket|football|soccer|olympic|olympics|tennis|basketball|baseball|championship|world cup|stadium|athlete|goal|runs|medal|tournament|grand slam|marathon|fifa|nba|ipl)\b/i },
		{ tag: 'Technology', re: /\b(computer|internet|software|hardware|programming|algorithm|cpu|kilobyte|megabyte|gigabyte|terabyte|digital|robot|invented|invention|patent|microchip|browser|smartphone)\b/i },
		{ tag: 'Arts & Music', re: /\b(painting|painter|museum|symphony|opera|orchestra|composer|sculpture|classical dance|kathakali|artist|gallery|portrait|beethoven|mozart|picasso|da vinci)\b/i }
	];

	for (var i = 0; i < rules.length; i++) {
		if (rules[i].re.test(text)) {
			return rules[i].tag;
		}
	}

	return cat && !genericMap[cat.toLowerCase()] ? cat : 'General Knowledge';
};

window.tagQuestionsWithCategories = function(questionList){
	if (!Array.isArray(questionList)) return questionList;
	for (var i = 0; i < questionList.length; i++) {
		var item = questionList[i];
		if (!item) continue;
		var rawCat = item.Category !== undefined ? item.Category : item.category;
		var qText = item.Question !== undefined ? item.Question : item.question;
		var resolved = window.resolveQuestionCategoryTag(rawCat, qText);
		if (item.Category !== undefined || item.Question !== undefined) {
			item.Category = resolved;
			item.CategoryTag = resolved;
		} else {
			item.category = resolved;
			item.categoryTag = resolved;
		}
	}
	return questionList;
};

window.updateQuestionStrapCategory = function(categoryText){
	$('.questionStrapDiv').removeClass('has-category');
	var $sideText = $('.currentCategoryStrapTextDiv');
	if (!$sideText.length) return;

	var clean = String(categoryText || '').replace(/<[^>]*>/g, '').trim();
	var label = (clean || 'General Knowledge').toUpperCase();
	var fontSize = label.length > 22 ? '13.5px' : (label.length > 17 ? '15.5px' : '18px');
	$sideText.css('font-size', fontSize).text(label);
};

function setQuestion(isSettingSwitchQuestion){
	var targetQuestion = null;
	var idx = (window.GameVariables.QuestionLevel || 1) - 1;
	
	if(isSettingSwitchQuestion == false){
		targetQuestion = window.GameVariables.QuestionsAndAnswers[idx];
	}
	else{
		var swList = window.GameVariables.SwitchQuestionsAndAnswers || [];
		if(swList.length > 0){
			targetQuestion = swList[idx] || swList[idx % swList.length] || swList[0];
		}
	}
	
	if(!targetQuestion) return;

	var resolvedCategory = window.resolveQuestionCategoryTag(targetQuestion.Category, targetQuestion.Question);
	targetQuestion.Category = resolvedCategory;
	targetQuestion.CategoryTag = resolvedCategory;
	window.GameVariables.CurrentQuestionCategory = resolvedCategory;
	window.GameVariables.CurrentCorrectAnswer = targetQuestion.CorrectAnswer;
	
	window.updateQuestionStrapCategory(resolvedCategory);
	$('.questionTd').html(targetQuestion.Question);
	$('#answerA .answerP').html(targetQuestion.AnswerA);
	$('#answerB .answerP').html(targetQuestion.AnswerB);
	$('#answerC .answerP').html(targetQuestion.AnswerC);
	$('#answerD .answerP').html(targetQuestion.AnswerD);

	if(typeof window.registerActiveQuestionText === 'function'){
		window.registerActiveQuestionText({
			question: targetQuestion.Question,
			a: targetQuestion.AnswerA,
			b: targetQuestion.AnswerB,
			c: targetQuestion.AnswerC,
			d: targetQuestion.AnswerD,
			category: resolvedCategory,
			sourceLang: window.GameVariables._loadedQuestionLang || 'en',
			en: targetQuestion.EnglishPair || null
		});
	}
	if(typeof window.QuestionMedia === 'object' && typeof window.QuestionMedia.apply === 'function'){
		window.QuestionMedia.apply(targetQuestion);
	} else if(typeof window.displayQuestionImage === 'function'){
		window.displayQuestionImage(targetQuestion.ImageUrl);
	}
	if(window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !targetQuestion.isCustomImported){
		window.QuestionMemory.remember(targetQuestion.Question);
	}
	var loadedLang = window.GameVariables._loadedQuestionLang || 'en';
	var activeLang = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : loadedLang;
	if(activeLang !== loadedLang && typeof window.applyLiveLozengeLanguage === 'function'){
		window.applyLiveLozengeLanguage(activeLang, { silent: true });
	}
	if(typeof window.fitLozengeTextForLanguage === 'function'){
		window.fitLozengeTextForLanguage();
	}
}

window.triggerOneTimeStrapGlint = function(target){
	var $els;
	if(!target){
		$els = $('.questionStrapDiv, .answerStrapDiv');
	} else if(typeof target === 'string' && (target.indexOf('questionStrapDiv') !== -1 || target.indexOf('answerStrapDiv') !== -1)){
		$els = $(target).add('.questionStrapDiv, .answerStrapDiv');
	} else {
		$els = $(target);
	}
	if(!$els || !$els.length) return;
	$els.removeClass('glint-once').addClass('glint-reset');
	$els.each(function(){
		void this.offsetWidth;
	});
	$els.removeClass('glint-reset');
};

function revealQuestionAndAnswerStraps(){
	var $straps = $('.questionStrapDiv, .answerStrapDiv');
	$straps.removeClass('is-strap-entering');
	$straps.css('opacity', 1);
	window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
	if(typeof window.updateStudioLighting === 'function'){
		window.updateStudioLighting({ energyLift: true });
	}
	
	if(window.GameVariables.IsSTQLifeLineActiveAtStart == true){
		window.GameVariables.IsSTQLifeLineActiveAtStart = false;
		showLifeLineCentered('#stqLifeLineCenterImg');
	}
}

function hideQuestionAndAnswerStraps(){
	$('.answerStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset is-strap-entering');
	$('.questionStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset is-strap-entering');
	$('#answerA, #answerB, #answerC, #answerD').removeClass('is-opt-revealing is-answer-locked is-answer-dimmed is-answer-correct-pulse is-answer-wrong-flash');
	clearTimeout(window.GameVariables.ShowAnswerTimeout);

	if(typeof window.hideQuestionImage === 'function'){
		window.hideQuestionImage();
	}
	if(typeof window.hideStageExplanation === 'function'){
		window.hideStageExplanation();
	}
	if(window.LifelineUndo && typeof window.LifelineUndo.clear === 'function'){
		window.LifelineUndo.clear();
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

function revealAnswersOneByOne(){
	window.GameVariables.RevealAnswerCounter++;
	var letterMap = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' };
	var step = window.GameVariables.RevealAnswerCounter;
	var opt = letterMap[step];
	if(!opt) return;

	$('#answer' + opt + ' .letterP, #answer' + opt + ' .answerP, #answer' + opt + ' .diagonalImg').css('opacity', 1);
	if(typeof window.triggerStudioLedCue === 'function'){
		window.triggerStudioLedCue('reveal', { step: step });
	}
	if(step === 4){
		window.GameVariables.RevealAnswerCounter = 0;
		if(window.StudioAnalytics && typeof window.StudioAnalytics.markQuestionStart === 'function'){
			window.StudioAnalytics.markQuestionStart();
		}
	}
}

function revealAllAnswersAtOnce(){
	$('#answerA .letterP, #answerB .letterP, #answerC .letterP, #answerD .letterP').css('opacity', 1);
	$('#answerA .answerP, #answerB .answerP, #answerC .answerP, #answerD .answerP').css('opacity', 1);
	$('#answerA .diagonalImg, #answerB .diagonalImg, #answerC .diagonalImg, #answerD .diagonalImg').css('opacity', 1);
	if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 'all', durationMs: 780 });
	if(window.StudioAnalytics && typeof window.StudioAnalytics.markQuestionStart === 'function'){
		window.StudioAnalytics.markQuestionStart();
	}
}

var __answerLockAnimState = {
	textTimer: null,
	endTimer: null,
	activeOpt: ''
};

window.clearAnswerLockAnimation = function(finalizeToLocked){
	if(__answerLockAnimState.textTimer){
		clearTimeout(__answerLockAnimState.textTimer);
		__answerLockAnimState.textTimer = null;
	}
	if(__answerLockAnimState.endTimer){
		clearTimeout(__answerLockAnimState.endTimer);
		__answerLockAnimState.endTimer = null;
	}
	var prevOpt = __answerLockAnimState.activeOpt;
	__answerLockAnimState.activeOpt = '';
	$('#answerA, #answerB, #answerC, #answerD').removeClass('answer-lock-animating is-answer-locked is-answer-dimmed is-answer-correct-pulse is-answer-wrong-flash');
	if(finalizeToLocked && prevOpt){
		$('#answer' + prevOpt + ' .finalImg').css('opacity', 1);
		$('#answer' + prevOpt + ' .letterP, #answer' + prevOpt + ' .answerP').css({
			'color': '#000000',
			'text-shadow': '0px 0px 0px transparent'
		});
	}
};

window.triggerAnswerLockAnimation = function(answer){
	var opt = String(answer || '').toUpperCase();
	if(['A', 'B', 'C', 'D'].indexOf(opt) === -1) return;

	window.clearAnswerLockAnimation(false);

	var $opt = $('#answer' + opt);
	if(!$opt.length) return;

	// Instant solid orange fill and black text — no glow, no sweep, no dimming unpicked options.
	$opt.find('.finalImg').css('opacity', 1);
	$opt.find('.letterP, .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
};

function lockInFinalAnswer(answer){
	window.triggerAnswerLockAnimation(answer);
	window.GameVariables.QuestionSequenceCounter = 7;
	var opt = String(answer || '').toUpperCase();
	if(['A', 'B', 'C', 'D'].indexOf(opt) !== -1){
		var $el = $('#answer' + opt);
		$el.removeClass('answer-lock-pop answer-reveal-pop');
		void ($el[0] && $el[0].offsetWidth);
		$el.addClass('answer-lock-pop');
	}
	if(window.StudioSFX && typeof window.StudioSFX.finalLockConfirm === 'function'){
		window.StudioSFX.finalLockConfirm();
	}
	if(typeof window.refreshStudioLightingFromState === 'function'){
		window.refreshStudioLightingFromState({ source: 'final-answer-lock', locked: true });
	} else if(typeof window.setStudioPhase === 'function'){
		window.setStudioPhase('high_stakes', { source: 'final-answer-lock', locked: true });
	}
	if(typeof window.triggerStudioLedCue === 'function'){
		window.triggerStudioLedCue('lock-in');
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

function showFinalToCorrectAnswerStep1(answer){
	var opt = String(answer || '').toUpperCase();
	window.clearAnswerLockAnimation(true);
	clearTimeout(window.GameVariables.ShowAnswerTimeout);
	if(typeof window.clearStudioLedCue === 'function'){
		window.clearStudioLedCue('lock-in');
	}
	if(window.StudioSFX && typeof window.StudioSFX.correctRevealChime === 'function'){
		window.StudioSFX.correctRevealChime(window.GameVariables ? window.GameVariables.QuestionLevel : 1);
	}
	var $opt = $('#answer' + opt);
	$opt.removeClass('answer-lock-pop answer-reveal-pop');
	void ($opt[0] && $opt[0].offsetWidth);
	$opt.addClass('answer-reveal-pop');
	$('#answer' + opt + ' .correctImg').css('opacity', 1);
	$('#answer' + opt + ' .letterP, #answer' + opt + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep2(opt);
	}, Math.round(165 * _ps));
}

function showFinalToCorrectAnswerStep2(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep3(answer);
	}, Math.round(165 * _ps));
}

function showFinalToCorrectAnswerStep3(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP, #answer' + answer + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep4(answer);
	}, Math.round(165 * _ps));
}

function showFinalToCorrectAnswerStep4(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep5(answer);
	}, Math.round(165 * _ps));
}

function showFinalToCorrectAnswerStep5(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP, #answer' + answer + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
}

function revealNormalToCorrectAnswerStep1(answer){
	var opt = String(answer || '').toUpperCase();
	window.clearAnswerLockAnimation(true);
	clearTimeout(window.GameVariables.ShowAnswerTimeout);
	if(typeof window.clearStudioLedCue === 'function'){
		window.clearStudioLedCue('lock-in');
	}
	if(window.StudioSFX && typeof window.StudioSFX.correctRevealChime === 'function'){
		window.StudioSFX.correctRevealChime(window.GameVariables ? window.GameVariables.QuestionLevel : 1);
	}
	$('#answer' + opt + ' .correctImg').css('opacity', 1);
	$('#answer' + opt + ' .letterP, #answer' + opt + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep2(opt);
	}, Math.round(165 * _ps));
}

function revealNormalToCorrectAnswerStep2(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	$('#answer' + answer + ' .letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black' });
	$('#answer' + answer + ' .answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black' });
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep3(answer);
	}, Math.round(165 * _ps));
}

function revealNormalToCorrectAnswerStep3(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP, #answer' + answer + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep4(answer);
	}, Math.round(200 * _ps));
}

function revealNormalToCorrectAnswerStep4(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	$('#answer' + answer + ' .letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black' });
	$('#answer' + answer + ' .answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black' });
	var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep5(answer);
	}, Math.round(200 * _ps));
}

function revealNormalToCorrectAnswerStep5(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP, #answer' + answer + ' .answerP').css({
		'color': '#000000',
		'text-shadow': '0px 0px 0px transparent'
	});
}

function resetAnswerStraps(){
	window.clearAnswerLockAnimation(false);
	$('#answerA, #answerB, #answerC, #answerD')
		.removeClass('is-ff-eliminated is-ff-eliminating is-opt-revealing is-answer-locked is-answer-dimmed is-answer-correct-pulse is-answer-wrong-flash')
		.css({'pointer-events': 'auto', 'opacity': 1, 'filter': ''});
	$('.answerStrapDiv, .questionStrapDiv').removeClass('is-strap-entering');
	$('#answerA .letterP, #answerA .answerP').css('opacity', 0);
	$('#answerB .letterP, #answerB .answerP').css('opacity', 0);
	$('#answerC .letterP, #answerC .answerP').css('opacity', 0);
	$('#answerD .letterP, #answerD .answerP').css('opacity', 0);
	$('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
	$('.answerP').css('color','#FFFFFF');
	$('.letterP').css('color','#EA932C');
	$('.answerP').css('text-shadow','2px 2px 0px black');
	$('.letterP').css('text-shadow','2px 2px 0px black');
	$('#ataPercentStrapA').parent().transition({perspective:0, opacity:0}, 250, 'linear');
	$('#ataPercentStrapB').parent().transition({perspective:0, opacity:0}, 250, 'linear');
	$('#ataPercentStrapC').parent().transition({perspective:0, opacity:0}, 250, 'linear');
	$('#ataPercentStrapD').parent().transition({perspective:0, opacity:0}, 250, 'linear');
	window.GameVariables.AnswerAIsOut = false;
	window.GameVariables.AnswerBIsOut = false;
	window.GameVariables.AnswerCIsOut = false;
	window.GameVariables.AnswerDIsOut = false;
	window.GameVariables.CurrentTargetAnswer = "";
}

function undoFinaledAnswer(){
	window.clearAnswerLockAnimation(false);
	window.GameVariables.CurrentTargetAnswer = "";
	$('#answerA, #answerB, #answerC, #answerD').removeClass('is-answer-locked is-answer-dimmed is-answer-correct-pulse is-answer-wrong-flash');
	
	['A', 'B', 'C', 'D'].forEach(function(letter){
		if(window.GameVariables['Answer' + letter + 'IsOut'] == false){
			$('#answer' + letter + ' .finalImg').css('opacity', 0);
			$('#answer' + letter + ' .answerP').css({'color':'#FFFFFF', 'text-shadow':'2px 2px 0px black'});
			$('#answer' + letter + ' .letterP').css({'color':'#EA932C', 'text-shadow':'2px 2px 0px black'});
		}
	});

	if(typeof window.refreshStudioLightingFromState === 'function'){
		window.refreshStudioLightingFromState({ source: 'final-answer-undo', locked: false });
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

















