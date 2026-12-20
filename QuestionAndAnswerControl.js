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

	if(typeof window.displayQuestionImage === 'function'){
		window.displayQuestionImage(targetQuestion.ImageUrl);
	}
}

window.triggerOneTimeStrapGlint = function(target){
	if(typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) return;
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
	$('.answerStrapDiv').css('opacity', 1);
	$('.questionStrapDiv').css('opacity', 1);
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
	$('.answerStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset');
	$('.questionStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset');
	clearTimeout(window.GameVariables.ShowAnswerTimeout);

	if(typeof window.hideQuestionImage === 'function'){
		window.hideQuestionImage();
	}
	if(typeof window.hideStageExplanation === 'function'){
		window.hideStageExplanation();
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

function revealAnswersOneByOne(){
	window.GameVariables.RevealAnswerCounter++;
	
	if(window.GameVariables.RevealAnswerCounter == 1){
		$('#answerA .letterP').css('opacity', 1);
		$('#answerA .answerP').css('opacity', 1);
		$('#answerA .diagonalImg').css('opacity', 1);
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 1 });
	}
	else if(window.GameVariables.RevealAnswerCounter == 2){
		$('#answerB .letterP').css('opacity', 1);
		$('#answerB .answerP').css('opacity', 1);
		$('#answerB .diagonalImg').css('opacity', 1);
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 2 });
	}
	else if(window.GameVariables.RevealAnswerCounter == 3){
		$('#answerC .letterP').css('opacity', 1);
		$('#answerC .answerP').css('opacity', 1);
		$('#answerC .diagonalImg').css('opacity', 1);
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 3 });
	}
	else if(window.GameVariables.RevealAnswerCounter == 4){
		$('#answerD .letterP').css('opacity', 1);
		$('#answerD .answerP').css('opacity', 1);
		$('#answerD .diagonalImg').css('opacity', 1);
		window.GameVariables.RevealAnswerCounter = 0;
		if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 4 });
		if(window.StudioAnalytics && typeof window.StudioAnalytics.markQuestionStart === 'function'){
			window.StudioAnalytics.markQuestionStart();
		}
	}
}

function revealAllAnswersAtOnce(){
	$('#answerA .letterP, #answerB .letterP, #answerC .letterP, #answerD .letterP').css('opacity', 1);
	$('#answerA .answerP, #answerB .answerP, #answerC .answerP, #answerD .answerP').css('opacity', 1);
	$('#answerA .diagonalImg, #answerB .diagonalImg, #answerC .diagonalImg, #answerD .diagonalImg').css('opacity', 1);
	if(typeof window.triggerStudioLedCue === 'function') window.triggerStudioLedCue('reveal', { step: 'all', durationMs: 650 });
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
	$('#answerA, #answerB, #answerC, #answerD').removeClass('answer-lock-animating');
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

	var prefersReduced = false;
	try {
		prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
	} catch (e) {}

	$opt.find('.finalImg').css('opacity', 1);

	if(prefersReduced){
		$opt.find('.letterP, .answerP').css({
			'color': '#000000',
			'text-shadow': '0px 0px 0px transparent'
		});
		return;
	}

	__answerLockAnimState.activeOpt = opt;
	// Only force layout reflow if re-triggering on an already-animated element
	if($opt.hasClass('answer-lock-animating') && $opt[0]){
		$opt.removeClass('answer-lock-animating');
		void $opt[0].offsetWidth;
	}
	$opt.addClass('answer-lock-animating');

	__answerLockAnimState.textTimer = setTimeout(function(){
		__answerLockAnimState.textTimer = null;
		if(__answerLockAnimState.activeOpt !== opt) return;
		$('#answer' + opt + ' .letterP, #answer' + opt + ' .answerP').css({
			'color': '#000000',
			'text-shadow': '0px 0px 0px transparent'
		});
	}, 440);

	__answerLockAnimState.endTimer = setTimeout(function(){
		__answerLockAnimState.endTimer = null;
		if(__answerLockAnimState.activeOpt === opt){
			__answerLockAnimState.activeOpt = '';
		}
		$('#answer' + opt).removeClass('answer-lock-animating');
	}, 1040);
};

function lockInFinalAnswer(answer){
	window.triggerAnswerLockAnimation(answer);
	window.GameVariables.QuestionSequenceCounter = 7;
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
	window.clearAnswerLockAnimation(true);
	if(typeof window.clearStudioLedCue === 'function'){
		window.clearStudioLedCue('lock-in');
	}
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep2(answer);
	}, 200);
}

function showFinalToCorrectAnswerStep2(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep3(answer);
	}, 200);
}

function showFinalToCorrectAnswerStep3(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep4(answer);
	}, 200);
}

function showFinalToCorrectAnswerStep4(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		showFinalToCorrectAnswerStep5(answer);
	}, 200);
}

function showFinalToCorrectAnswerStep5(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
}

function revealNormalToCorrectAnswerStep1(answer){
	window.clearAnswerLockAnimation(true);
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP').css('color', '#000000');
	$('#answer' + answer + ' .answerP').css('color', '#000000');
	$('#answer' + answer + ' .letterP').css('text-shadow','0px 0px 0px transparent');
	$('#answer' + answer + ' .answerP').css('text-shadow','0px 0px 0px transparent');
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep2(answer);
	}, 200);
}

function revealNormalToCorrectAnswerStep2(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	$('#answer' + answer + ' .letterP').css('color', '#EA932C');
	$('#answer' + answer + ' .answerP').css('color', '#FFFFFF');
	$('#answer' + answer + ' .letterP').css('text-shadow','2px 2px 0px black');
	$('#answer' + answer + ' .answerP').css('text-shadow','2px 2px 0px black');
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep3(answer);
	}, 200);
}

function revealNormalToCorrectAnswerStep3(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP').css('color', '#000000');
	$('#answer' + answer + ' .answerP').css('color', '#000000');
	$('#answer' + answer + ' .letterP').css('text-shadow','0px 0px 0px transparent');
	$('#answer' + answer + ' .answerP').css('text-shadow','0px 0px 0px transparent');
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep4(answer);
	}, 200);
}

function revealNormalToCorrectAnswerStep4(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 0);
	$('#answer' + answer + ' .letterP').css('color', '#EA932C');
	$('#answer' + answer + ' .answerP').css('color', '#FFFFFF');
	$('#answer' + answer + ' .letterP').css('text-shadow','2px 2px 0px black');
	$('#answer' + answer + ' .answerP').css('text-shadow','2px 2px 0px black');
	window.GameVariables.ShowAnswerTimeout = setTimeout(function(){
		revealNormalToCorrectAnswerStep5(answer);
	}, 200);
}

function revealNormalToCorrectAnswerStep5(answer){
	$('#answer' + answer + ' .correctImg').css('opacity', 1);
	$('#answer' + answer + ' .letterP').css('color', '#000000');
	$('#answer' + answer + ' .answerP').css('color', '#000000');
	$('#answer' + answer + ' .letterP').css('text-shadow','0px 0px 0px transparent');
	$('#answer' + answer + ' .answerP').css('text-shadow','0px 0px 0px transparent');
}

function resetAnswerStraps(){
	window.clearAnswerLockAnimation(false);
	$('#answerA, #answerB, #answerC, #answerD').css({'pointer-events': 'auto', 'opacity': 1});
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
	
	if(window.GameVariables.AnswerAIsOut == false){
		$('#answerA .finalImg').css('opacity', 0);
		$('#answerA .answerP').css('color','#FFFFFF');
		$('#answerA .letterP').css('color','#EA932C');
		$('#answerA .answerP').css('text-shadow','2px 2px 0px black');
		$('#answerA .letterP').css('text-shadow','2px 2px 0px black');
	}
	
	if(window.GameVariables.AnswerBIsOut == false){
		$('#answerB .finalImg').css('opacity', 0);
		$('#answerB .answerP').css('color','#FFFFFF');
		$('#answerB .letterP').css('color','#EA932C');
		$('#answerB .answerP').css('text-shadow','2px 2px 0px black');
		$('#answerB .letterP').css('text-shadow','2px 2px 0px black');
	}
	
	if(window.GameVariables.AnswerCIsOut == false){
		$('#answerC .finalImg').css('opacity', 0);
		$('#answerC .answerP').css('color','#FFFFFF');
		$('#answerC .letterP').css('color','#EA932C');
		$('#answerC .answerP').css('text-shadow','2px 2px 0px black');
		$('#answerC .letterP').css('text-shadow','2px 2px 0px black');
	}
	
	if(window.GameVariables.AnswerDIsOut == false){
		$('#answerD .finalImg').css('opacity', 0);
		$('#answerD .answerP').css('color','#FFFFFF');
		$('#answerD .letterP').css('color','#EA932C');
		$('#answerD .answerP').css('text-shadow','2px 2px 0px black');
		$('#answerD .letterP').css('text-shadow','2px 2px 0px black');
	}

	if(typeof window.refreshStudioLightingFromState === 'function'){
		window.refreshStudioLightingFromState({ source: 'final-answer-undo', locked: false });
	}
	if(typeof window.syncLifelineAvailabilityPulse === 'function'){
		window.syncLifelineAvailabilityPulse();
	}
}

















