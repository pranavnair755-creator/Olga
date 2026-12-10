function renderMoneyTreeTable(){
	var htmlTableString = "";
	var totalLevels = (window.GameVariables && window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length) ? window.GameVariables.PrizeAmounts.length : 15;
	
	for (var i = totalLevels - 1; i >= 0; i--){
		var isMilestone = ((i+1) % 5 === 0) || (i + 1 === totalLevels);
		htmlTableString += "<tr id='moneyTreeTr" + (i+1) + "' class='" + (isMilestone ? "mt-row-milestone" : "") + "'>";
		if(isMilestone){
			htmlTableString += "<td class='moneyTreeLevelWhiteTd'>";
		}
		else{
			htmlTableString += "<td class='moneyTreeLevelTd'>";
		}
		
		htmlTableString += (new Intl.NumberFormat('en', { numberingSystem: window.GameVariables.LevelNumberingSystem || 'latn' }).format(i + 1));
		htmlTableString += "</td>"
		htmlTableString += "<td class='moneyTreeDiagonalTd'></td>"
		
		if(isMilestone){
			htmlTableString += "<td class='moneyTreeAmountWhiteTd'>"
		}
		else{
			htmlTableString += "<td class='moneyTreeAmountTd'>"
		}
		
		var topQNum = window.GameVariables.TopPrizeQuestionNumber || totalLevels;
		if(i >= topQNum - 1)
		{
			if(window.GameVariables.UseTopPrizeText == true && window.GameVariables.TopPrizeText && window.GameVariables.TopPrizeText[i]){
				htmlTableString += window.GameVariables.TopPrizeText[i];
			}
			else{
				var prefix = window.GameVariables.NumberPrefix || "Rs. ";
				htmlTableString += prefix + new Intl.NumberFormat(window.GameVariables.LocaleCode || 'en-IN', window.GameVariables.FormatOptions).format(window.GameVariables.PrizeAmounts[i]);
			}
		}
		else
		{
			var prefix = window.GameVariables.NumberPrefix || "Rs. ";
			htmlTableString += prefix + new Intl.NumberFormat(window.GameVariables.LocaleCode || 'en-IN', window.GameVariables.FormatOptions).format(window.GameVariables.PrizeAmounts[i]);
		}

		
		htmlTableString += "</td>"
		htmlTableString += "</tr>"
	}
	
	$('.moneyTreeTable').toggleClass('tree-10q', totalLevels === 10).html(htmlTableString);
}

function playMoneyTreeBgVideo(){
	var vid = document.getElementById('moneyTreeBgVideo');
	if(!vid) return;
	vid.muted = true;
	vid.loop = true;
	if(vid.paused){
		var p = vid.play();
		if(p && typeof p.catch === 'function'){
			p.catch(function(){});
		}
	}
}

function pauseMoneyTreeBgVideo(){
	var vid = document.getElementById('moneyTreeBgVideo');
	if(!vid) return;
	if(!vid.paused){
		vid.pause();
	}
}

function slideInMoneyTree(){
	playMoneyTreeBgVideo();
	$('.moneyTreeDiv').stop(true, false).css('opacity', 1);
	$('.moneyTreeDiv').transition({perspective:0, 'right': '-52px'}, 750, 'ease-out');
	window.GameVariables.IsMoneyTreeShowing = true;
	if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
}

function slideOutMoneyTree(){
	window.GameVariables.IsMoneyTreeShowing = false;
	if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
	$('.moneyTreeDiv').stop(true, false).transition({perspective:0, 'right': '-760px', opacity: 0}, 600, 'ease-in', function(){
		if(!window.GameVariables || !window.GameVariables.IsMoneyTreeShowing){
			pauseMoneyTreeBgVideo();
		}
	});
}

function toggleMoneyTreeDisplay(){
	if(window.ShuffleEngine && window.ShuffleEngine.isActive && typeof window.ShuffleEngine.toggleMoneyTree === 'function'){
		window.ShuffleEngine.toggleMoneyTree();
		return;
	}
	if((window.TournamentEngine && window.TournamentEngine.isActive) ||
	   (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
	   (window.GauntletEngine && window.GauntletEngine.isActive) ||
	   (window.GameVariables && (window.GameVariables.IsSuperQuestionOpen || window.GameVariables.IsPlayingFasestFinger))){
		if(typeof showToastNotification === 'function'){
			showToastNotification("💰 Money Tree is only available in Classic Solo Hot Seat Mode.");
		}
		return;
	}
	$('#stageWelcomeOverlay').stop(true, true).hide();
	var gv = window.GameVariables || {};
	var displayLevel = Math.max(Number(gv.QuestionLevel) || 1, (Number(gv.LastWonQuestionLevel) || 0) + 1);
	if(gv.IsMoneyTreeShowing){
		slideOutMoneyTree();
	} else {
		setLevelOnMoneyTree(displayLevel);
		slideInMoneyTree();
	}
}

function setLevelOnMoneyTree(level){
	$('.moneyTreeLevelWhiteTd').css('color','#FFFFFF');
	$('.moneyTreeAmountWhiteTd').css('color','#FFFFFF');
	$('.moneyTreeLevelTd').css('color','#FEAD13');
	$('.moneyTreeLevelTd').css('text-shadow','2px 2px 0px black');
	$('.moneyTreeAmountTd').css('color','#FEAD13');
	$('.moneyTreeAmountTd').css('text-shadow','2px 2px 0px black');
	$('.moneyTreeAmountWhiteTd').css('background-image','none');
	$('.moneyTreeAmountTd').css('background-image','none');
	$('.moneyTreeLevelWhiteTd').css('background-image','none');
	$('.moneyTreeLevelTd').css('background-image','none');
	$('.moneyTreeDiagonalTd').css('background-image','none');
	$('.moneyTreeDiagonalTd, .moneyTreeDiagonalWhiteTd').css('background-image','none');

	$('.moneyTreeTable tr').removeClass('mt-row-cleared mt-row-current');

	for(var i = 1; i < level; i++){
		var targetId = '#moneyTreeTr' + i;
		$(targetId + ' .moneyTreeDiagonalTd').css('background-image','url(' + 'Images/white_diagonal_money_tree.png' +')');
		
		if((i + 1) == level){
			$(targetId).addClass('mt-row-current');
			$(targetId + ' td').css('background-image','url(' + 'Images/follower.png' +')');
			$(targetId + ' .moneyTreeLevelTd').css('color','#000000');
			$(targetId + ' .moneyTreeLevelTd').css('text-shadow','0px 0px transparent');
			$(targetId + ' .moneyTreeLevelWhiteTd').css('color','#FFFFFF');
			$(targetId + ' .moneyTreeAmountTd').css('color','#000000');
			$(targetId + ' .moneyTreeAmountTd').css('text-shadow','0px 0px transparent');
			$(targetId + ' .moneyTreeAmountWhiteTd').css('color','#FFFFFF');
			$(targetId + ' .moneyTreeDiagonalTd').css('background-image','url(' + 'Images/white_diagonal_money_tree_highlight.png' +')');
		} else {
			$(targetId).addClass('mt-row-cleared');
		}
	}
	if (typeof window.updateStudioLighting === 'function' && (!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger)) {
		window.updateStudioLighting({ questionLevel: Number(level) || 1 });
	}
}


function scaleTreeLevels(level){
	if((window.TournamentEngine && window.TournamentEngine.isActive) ||
	   (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
	   (window.GauntletEngine && window.GauntletEngine.isActive) ||
	   (window.ShuffleEngine && window.ShuffleEngine.isActive)){
		clearTimeout(window.GameVariables.ScaleTreeTimeout);
		return;
	}
	var targetId = '#moneyTreeTr' + level;
	
	var previousTargetId = '#moneyTreeTr' + (level - 1);
	
	$(targetId + ' td').css('background-image','url(' + 'Images/follower.png' +')');
	$(targetId + ' .moneyTreeLevelTd').css('color','#000000');
	$(targetId + ' .moneyTreeLevelTd').css('text-shadow','0px 0px transparent');
	$(targetId + ' .moneyTreeLevelWhiteTd').css('color','#FFFFFF');
	$(targetId + ' .moneyTreeAmountTd').css('color','#000000');
	$(targetId + ' .moneyTreeAmountTd').css('text-shadow','0px 0px transparent');
	$(targetId + ' .moneyTreeAmountWhiteTd').css('color','#FFFFFF');
	$(targetId + ' .moneyTreeDiagonalTd').css('background-image','url(' + 'Images/white_diagonal_money_tree_highlight.png' +')');
	
	if((level - 1) % 5 === 0){
		$(previousTargetId + ' td').css('background-image','none');
		$(previousTargetId + ' .moneyTreeLevelWhiteTd').css('color','#FFFFFF');
		$(previousTargetId + ' .moneyTreeAmountWhiteTd').css('color','#FFFFFF');
		$(previousTargetId + ' .moneyTreeDiagonalTd').css('background-image','url(' + 'Images/white_diagonal_money_tree.png' +')');
	}
	else{
		$(previousTargetId + ' td').css('background-image','none');
		$(previousTargetId + ' .moneyTreeLevelTd').css('color','#FEAD13');
		$(previousTargetId + ' .moneyTreeLevelTd').css('text-shadow','2px 2px 0px black');
		$(previousTargetId + ' .moneyTreeAmountTd').css('color','#FEAD13');
		$(previousTargetId + ' .moneyTreeAmountTd').css('text-shadow','2px 2px 0px black');
		$(previousTargetId + ' .moneyTreeDiagonalTd').css('background-image','url(' + 'Images/white_diagonal_money_tree.png' +')');
	}
	
	var totalLevels = (window.GameVariables && window.GameVariables.PrizeAmounts) ? window.GameVariables.PrizeAmounts.length : 15;
	if(level < totalLevels){
		window.GameVariables.ScaleTreeTimeout = setTimeout(function(){
			scaleTreeLevels(level + 1);
		}, 250);
	}
}

function unscaleTreeLevels(level){
	clearTimeout(window.GameVariables.ScaleTreeTimeout);
	$('.moneyTreeLevelWhiteTd').css('color','#FFFFFF');
	$('.moneyTreeAmountWhiteTd').css('color','#FFFFFF');
	$('.moneyTreeLevelTd').css('color','#FEAD13');
	$('.moneyTreeLevelTd').css('text-shadow','2px 2px 0px black');
	$('.moneyTreeAmountTd').css('color','#FEAD13');
	$('.moneyTreeAmountTd').css('text-shadow','2px 2px 0px black');
	$('.moneyTreeAmountWhiteTd').css('background-image','none');
	$('.moneyTreeAmountTd').css('background-image','none');
	$('.moneyTreeLevelWhiteTd').css('background-image','none');
	$('.moneyTreeLevelTd').css('background-image','none');
	$('.moneyTreeDiagonalTd').css('background-image','none');
	$('.moneyTreeDiagonalTd, .moneyTreeDiagonalWhiteTd').css('background-image','none');
	setLevelOnMoneyTree(window.GameVariables.QuestionLevel);
}

function showMoneyTree(){
	playMoneyTreeBgVideo();
	$('.moneyTreeDiv').css('opacity', 1);
}

function hideMoneyTree(){
	pauseMoneyTreeBgVideo();
	$('.moneyTreeDiv').css('opacity', 0);
}

function hideLevelStrap(){
	$('.currentLevelStrapDiv, .currentCategoryStrapDiv').transition({perspective:0, 'left':'-504px'}, 400, 'ease-in');
}

function showLevelStrap(){
	if(window.GameVariables.UseTopPrizeLevelStrapText == true){
		if(window.GameVariables.QuestionLevel >= window.GameVariables.TopPrizeLevelStrapQuestionNumber){
			$('.currentLevelStrapAmountDiv').html(window.GameVariables.TopPrizeLevelStrapText[window.GameVariables.QuestionLevel - 1]);
		}
		else{
			if(window.GameVariables.UseTopPrizeText == true){
				if(window.GameVariables.QuestionLevel >= window.GameVariables.TopPrizeQuestionNumber){
					$('.currentLevelStrapAmountDiv').html(window.GameVariables.TopPrizeText[window.GameVariables.QuestionLevel - 1]);
				}
				else{
					$('.currentLevelStrapAmountDiv').html(window.GameVariables.NumberPrefix + new Intl.NumberFormat(window.GameVariables.LocaleCode, window.GameVariables.FormatOptions).format(window.GameVariables.PrizeAmounts[window.GameVariables.QuestionLevel - 1]).replace(window.GameVariables.ReplaceCharacterBefore, window.GameVariables.ReplaceCharacterAfter).trim() + window.GameVariables.NumberSuffix);
				}
			}
			else{
				$('.currentLevelStrapAmountDiv').html(window.GameVariables.NumberPrefix + new Intl.NumberFormat(window.GameVariables.LocaleCode, window.GameVariables.FormatOptions).format(window.GameVariables.PrizeAmounts[window.GameVariables.QuestionLevel - 1]).replace(window.GameVariables.ReplaceCharacterBefore, window.GameVariables.ReplaceCharacterAfter).trim() + window.GameVariables.NumberSuffix);
			}
		}
	}
	else{
		$('.currentLevelStrapAmountDiv').html(window.GameVariables.NumberPrefix + new Intl.NumberFormat(window.GameVariables.LocaleCode, window.GameVariables.FormatOptions).format(window.GameVariables.PrizeAmounts[window.GameVariables.QuestionLevel - 1]).replace(window.GameVariables.ReplaceCharacterBefore, window.GameVariables.ReplaceCharacterAfter).trim() + window.GameVariables.NumberSuffix);
	}

	var activeCat = window.GameVariables && window.GameVariables.CurrentQuestionCategory;
	if (!activeCat && window.GameVariables && Array.isArray(window.GameVariables.QuestionsAndAnswers)) {
		var curQ = window.GameVariables.QuestionsAndAnswers[(window.GameVariables.QuestionLevel || 1) - 1];
		if (curQ) {
			activeCat = typeof window.resolveQuestionCategoryTag === 'function'
				? window.resolveQuestionCategoryTag(curQ.Category, curQ.Question)
				: (curQ.Category || 'General Knowledge');
		}
	}
	if (typeof window.updateQuestionStrapCategory === 'function') {
		window.updateQuestionStrapCategory(activeCat || 'General Knowledge');
	}

	var isTenQ = !!(window.GameVariables && ((window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) || window.GameVariables.IsTenQuestionFormat));
	if (typeof window.updateBorderGlintByMode === 'function') {
		window.updateBorderGlintByMode(undefined, { isTenQuestionFormat: isTenQ });
	} else {
		$('.currentLevelStrapDiv, .currentCategoryStrapDiv').toggleClass('ten-question-format', isTenQ);
		if(window.GameVariables.QuestionLevel >= 15 || isTenQ){
			$('.sideStrapGoldImg').css('opacity', 1);
		} else {
			$('.sideStrapGoldImg').css('opacity', 0);
		}
	}
	$('.currentLevelStrapDiv, .currentCategoryStrapDiv').transition({perspective:0, 'left':'0px'}, 400, 'ease-out');
	if (typeof window.triggerOneTimeStrapGlint === 'function') {
		window.triggerOneTimeStrapGlint('.currentLevelStrapDiv, .currentCategoryStrapDiv');
	}
}

function animateLevelStrapGlow(){
	
}







