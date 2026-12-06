function revealFastestFingerQuestion(){
	revealQuestionAndAnswerStraps();
}

function revealFastestFingerContestants(){
	$('.contestantNameAndLocationDiv').css('opacity', 1);
	$('.contestantNameP').html(window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].LastName);
	$('.contestantLocationP').html(window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].Location);
	window.GameVariables.RevealFastestFingerContestantCounter++;
}
function hideContestantNameAndLocation(){
	$('.contestantNameAndLocationDiv').css('opacity', 0);
}

function hideFastestFingerQuestionAndAnswers(){
	$('.answerStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset');
	$('.questionStrapDiv').css('opacity', 0).removeClass('glint-once glint-reset');
	$('#answerA .letterP, #answerB .letterP, #answerC .letterP, #answerD .letterP').css('opacity', 0);
	$('#answerA .answerP, #answerB .answerP, #answerC .answerP, #answerD .answerP').css('opacity', 0);
	$('#answerA .diagonalImg, #answerB .diagonalImg, #answerC .diagonalImg, #answerD .diagonalImg').css('opacity', 0);
}

function showFastestFingerAnswerTree(){
	$('.fastestFingerRevealOrderDiv').transition({perspective:0, 'right': '-52px'}, 750, 'ease-out');
}

function hideFastestFingerAnswerTree(){
	$('.fastestFingerRevealOrderDiv').css('right','-760px');
	$('.fastestFingerTreeAnswerDiv').css('left','760px');
}

function revealFastestFingerAnswersinCorrectOrder(){
	window.GameVariables.FastestFingerRevealAnswerCounter++;
	
	var targetId = '#fastestAnswerOrder' + window.GameVariables.FastestFingerRevealAnswerCounter;
	$(targetId).transition({perspective:0,'left':'-70px'}, 500);
	
	if(window.GameVariables.FastestFingerRevealAnswerCounter == 4){
		window.GameVariables.FastestFingerRevealAnswerCounter = 0;
	}
}

function showFastestFingerContestants(){
	for(var i = 0; i < 10; i++){
		var targetId = '#fastestContestant' + (i + 1);
		$(targetId + ' .fastestContestantNameP').css('color', 'white');
		$(targetId + ' .fastestContestantTimeP').css({'opacity':0, 'color':'white'});
		$(targetId + ' .fastestContestantTimeP').html(window.GameVariables.FastestFingerContestantTimes[i]);
	}
	
	$('.fastestFingerContestantsDiv').css('opacity', 1);
}

function hideFastestFingerContestants(){
	$('.fastestFingerContestantsDiv').css('opacity', 0);
}

function revealFastestFingerWinnersAndTimes(){
	window.GameVariables.RevealFastestFingerWinnersCounter++;
	
	if(window.GameVariables.RevealFastestFingerWinnersCounter <= 10){
		if(window.GameVariables.FastestFingerContestantWinners[window.GameVariables.RevealFastestFingerWinnersCounter - 1] == true){
			var targetId = '#fastestContestant' + window.GameVariables.RevealFastestFingerWinnersCounter;
			
			$(targetId + ' .fastestTimeCorrectFillImg').transition({perspective:0, 'opacity': 1}, 1000, 'linear');
			$(targetId + ' .fastestContestantTimeP').css('opacity', 1);
		}
		
		setTimeout(revealFastestFingerWinnersAndTimes, 100);
	}else{
		window.GameVariables.RevealFastestFingerWinnersCounter = 0;
	}
}

function flashFastestTimeStep1(){
	var targetId = '#fastestContestant' + window.GameVariables.FastestFingerConstestantWinner;
	$(targetId + ' .fastestTimeCorrectFillImg').transition({perspective:0, 'opacity': 0.5}, 500, 'linear');
	window.GameVariables.ShowWinnerTimeout = setTimeout(flashFastestTimeStep2, 500);
}

function flashFastestTimeStep2(){
	var targetId = '#fastestContestant' + window.GameVariables.FastestFingerConstestantWinner;
	$(targetId + ' .fastestTimeCorrectFillImg').transition({perspective:0, 'opacity': 1}, 500, 'linear');
	window.GameVariables.ShowWinnerTimeout = setTimeout(flashFastestTimeStep1, 500);
}

function showTheFastestFingerWinner(){
	$('.fastestFingerContestantsDiv').css('opacity', 0);
	$('#fastestContestant').css('opacity', 1);
	clearTimeout(window.GameVariables.ShowWinnerTimeout);
	$('#fastestContestant .fastestContestantNameP').html(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName);
	$('#fastestContestant .fastestContestantTimeP').html(window.GameVariables.FastestFingerContestantTimes[window.GameVariables.FastestFingerConstestantWinner - 1]);
	$('.millionaireWinnerNameDiv').html(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName);
	$('.contestantNameP').html(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName)
	$('.contestantLocationP').html(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].Location);
}

function hideTheFastestFingerWinner(){
	$('#fastestContestant').css('opacity', 0);
}

var lastFastestFingerIdx = -1;

var fastestFingerQuestionsList = [
	{
		question: "Starting with the earliest theatrical release, arrange these beloved holiday films chronologically:",
		a: "Home Alone",
		b: "It's a Wonderful Life",
		c: "Elf",
		d: "The Nightmare Before Christmas",
		order: [
			{ letter: "B:", text: "It's a Wonderful Life (1946)" },
			{ letter: "A:", text: "Home Alone (1990)" },
			{ letter: "D:", text: "The Nightmare Before Christmas (1993)" },
			{ letter: "C:", text: "Elf (2003)" }
		]
	},
	{
		question: "Starting with the smallest, arrange these planets in our solar system by equatorial diameter:",
		a: "Earth",
		b: "Neptune",
		c: "Mercury",
		d: "Mars",
		order: [
			{ letter: "C:", text: "Mercury (~4,879 km)" },
			{ letter: "D:", text: "Mars (~6,779 km)" },
			{ letter: "A:", text: "Earth (~12,742 km)" },
			{ letter: "B:", text: "Neptune (~49,244 km)" }
		]
	},
	{
		question: "Starting on December 24, arrange these festive year-end dates in strict calendar order:",
		a: "New Year's Day",
		b: "Christmas Eve",
		c: "New Year's Eve",
		d: "Christmas Day",
		order: [
			{ letter: "B:", text: "Christmas Eve (Dec 24)" },
			{ letter: "D:", text: "Christmas Day (Dec 25)" },
			{ letter: "C:", text: "New Year's Eve (Dec 31)" },
			{ letter: "A:", text: "New Year's Day (Jan 1)" }
		]
	},
	{
		question: "Starting with the earliest birth year, arrange these pioneering physicists chronologically:",
		a: "Michael Faraday",
		b: "Galileo Galilei",
		c: "Albert Einstein",
		d: "Isaac Newton",
		order: [
			{ letter: "B:", text: "Galileo Galilei (1564)" },
			{ letter: "D:", text: "Isaac Newton (1643)" },
			{ letter: "A:", text: "Michael Faraday (1791)" },
			{ letter: "C:", text: "Albert Einstein (1879)" }
		]
	},
	{
		question: "Starting with the shortest, arrange these world rivers by approximate total length:",
		a: "Amazon River",
		b: "River Thames",
		c: "Nile River",
		d: "Danube River",
		order: [
			{ letter: "B:", text: "River Thames (~346 km)" },
			{ letter: "D:", text: "Danube River (~2,850 km)" },
			{ letter: "A:", text: "Amazon River (~6,400 km)" },
			{ letter: "C:", text: "Nile River (~6,650 km)" }
		]
	},
	{
		question: "Starting from the softest volume, arrange these Italian musical dynamics from quietest to loudest:",
		a: "Forte (f)",
		b: "Pianissimo (pp)",
		c: "Fortissimo (ff)",
		d: "Piano (p)",
		order: [
			{ letter: "B:", text: "Pianissimo (pp)" },
			{ letter: "D:", text: "Piano (p)" },
			{ letter: "A:", text: "Forte (f)" },
			{ letter: "C:", text: "Fortissimo (ff)" }
		]
	},
	{
		question: "Starting closest to Earth's surface, arrange these layers of Earth's atmosphere upward:",
		a: "Mesosphere",
		b: "Troposphere",
		c: "Thermosphere",
		d: "Stratosphere",
		order: [
			{ letter: "B:", text: "Troposphere" },
			{ letter: "D:", text: "Stratosphere" },
			{ letter: "A:", text: "Mesosphere" },
			{ letter: "C:", text: "Thermosphere" }
		]
	},
	{
		question: "Starting with the smallest, arrange these continents by total land area:",
		a: "Europe",
		b: "Asia",
		c: "Australia",
		d: "North America",
		order: [
			{ letter: "C:", text: "Australia" },
			{ letter: "A:", text: "Europe" },
			{ letter: "D:", text: "North America" },
			{ letter: "B:", text: "Asia" }
		]
	},
	{
		question: "Starting with the earliest, arrange these Winter Olympic host cities chronologically:",
		a: "Nagano",
		b: "Innsbruck",
		c: "PyeongChang",
		d: "Sarajevo",
		order: [
			{ letter: "B:", text: "Innsbruck (1964)" },
			{ letter: "D:", text: "Sarajevo (1984)" },
			{ letter: "A:", text: "Nagano (1998)" },
			{ letter: "C:", text: "PyeongChang (2018)" }
		]
	},
	{
		question: "Arrange these Indian-origin Nobel Prize laureates chronologically by the year they won:",
		a: "Amartya Sen",
		b: "Rabindranath Tagore",
		c: "Kailash Satyarthi",
		d: "C. V. Raman",
		order: [
			{ letter: "B:", text: "Rabindranath Tagore (1913)" },
			{ letter: "D:", text: "C. V. Raman (1930)" },
			{ letter: "A:", text: "Amartya Sen (1998)" },
			{ letter: "C:", text: "Kailash Satyarthi (2014)" }
		]
	},
	{
		question: "Starting with the longest wavelength, arrange these regions of the electromagnetic spectrum:",
		a: "Visible light",
		b: "Radio waves",
		c: "Gamma rays",
		d: "Infrared",
		order: [
			{ letter: "B:", text: "Radio waves" },
			{ letter: "D:", text: "Infrared" },
			{ letter: "A:", text: "Visible light" },
			{ letter: "C:", text: "Gamma rays" }
		]
	},
	{
		question: "Starting with the earliest opening, arrange these famous bridges chronologically:",
		a: "Golden Gate Bridge",
		b: "Brooklyn Bridge",
		c: "Millau Viaduct",
		d: "Tower Bridge",
		order: [
			{ letter: "B:", text: "Brooklyn Bridge (1883)" },
			{ letter: "D:", text: "Tower Bridge (1894)" },
			{ letter: "A:", text: "Golden Gate Bridge (1937)" },
			{ letter: "C:", text: "Millau Viaduct (2004)" }
		]
	}
];

function prepareFastestFingerQuestion(){
	var idx = Math.floor(Math.random() * fastestFingerQuestionsList.length);
	if(fastestFingerQuestionsList.length > 1 && idx === lastFastestFingerIdx){
		idx = (idx + 1) % fastestFingerQuestionsList.length;
	}
	lastFastestFingerIdx = idx;
	var q = fastestFingerQuestionsList[idx];
	window.GameVariables.CurrentFastestFingerQ = q;

	// Populate question strap
	if(typeof window.updateQuestionStrapCategory === 'function'){
		window.updateQuestionStrapCategory('');
	}
	$('.questionTd').html(q.question);
	$('#answerA .answerP').html(q.a);
	$('#answerB .answerP').html(q.b);
	$('#answerC .answerP').html(q.c);
	$('#answerD .answerP').html(q.d);

	// Populate reveal answer tree
	$('.fastestFingerTreeQuestionP').html(q.question);
	for(var i = 0; i < 4; i++){
		var item = q.order[i];
		var orderDiv = '#fastestAnswerOrder' + (i + 1);
		$(orderDiv + ' .fastestTreeLetterP').html(item.letter);
		$(orderDiv + ' .fastestTreeAnswerP').html(item.text);
	}
}

function activateFastestFinger(){
	if(window.RapidFireEngine && window.RapidFireEngine.isActive){
		window.RapidFireEngine.exitToSoloMode(false);
	}
	if(window.TournamentEngine && window.TournamentEngine.isActive){
		window.TournamentEngine.exitToSoloMode(false);
	}
	if(window.GauntletEngine && window.GauntletEngine.isActive){
		window.GauntletEngine.exitToSoloMode(false);
	}
	if(typeof window.setActiveModeIndicator === 'function'){
		window.setActiveModeIndicator('solo');
	}
	$('#stageWelcomeOverlay').stop(true, true).hide();
	if(window.GameVariables){
		window.GameVariables.SoloRunId = (window.GameVariables.SoloRunId || 0) + 1;
	}
	try { if(typeof pauseTimer === 'function') pauseTimer(); } catch(e){}
	try { if(typeof hideTimer === 'function') hideTimer(); } catch(e){}
	try { stopGeneralSound(); } catch(e){}
	try { stopLongPassiveSound(); } catch(e){}
	try { stopShortPassiveSound(); } catch(e){}

	window.GameVariables.IsPlayingFasestFinger = true;
	window.GameVariables.FastestFingerSequenceCounter = 0;
	window.GameVariables.RevealFastestFingerContestantCounter = 0;
	window.GameVariables.FastestFingerRevealAnswerCounter = 0;
	window.GameVariables.RevealFastestFingerWinnersCounter = 0;
	window.GameVariables.IsLogoShowing = false;
	window.GameVariables.IsInCommercial = false;
	window.GameVariables.QuestionInProgress = false;
	window.GameVariables.IsMoneyTreeShowing = false;

	initFffSimulatedContestantResults();
	getContestantsForGame();
	prepareFastestFingerQuestion();

	hideMillionaireLogo();
	hideLevelStrap();
	hideQuestionAndAnswerStraps();
	resetAnswerStraps();
	hideTotalPrizeMoneyStrap();
	hideFastestFingerContestants();
	hideFastestFingerAnswerTree();
	hideTheFastestFingerWinner();
	hideContestantNameAndLocation();

	if(typeof window.resetFffContestantHud === 'function'){
		window.resetFffContestantHud();
	}
	if(typeof window.showFffContestantHud === 'function'){
		window.showFffContestantHud();
	}

	if(typeof showToastNotification === 'function'){
		showToastNotification("⚡ Fastest Finger First Activated! Click [Play 20s] to jump straight to countdown or [Step →] to host.");
	}
}

function stepFastestFinger(){
	if(!window.GameVariables.IsPlayingFasestFinger){
		activateFastestFinger();
	} else {
		$(document).trigger($.Event('keydown', { keyCode: 37, fromControlDeck: true }));
	}
}

/* =========================================================================
 * FASTEST FINGER FIRST CONTESTANT HUD & AUTOMATIC 20s VISUAL COUNTDOWN
 * ========================================================================= */
var _fffTimerInterval = null;
var _fffTimerStartMs = 0;
var _fffTimerDurationSec = 20;
var _fffTimerRunning = false;
var _fffUserOrder = [];
var _fffUserLocked = false;
var _fffUserElapsedSec = null;
var _fffRingCircumference = 201.06;

function initFffSimulatedContestantResults(){
	if(!window.GameVariables) return;
	var winners = [false];
	var times = [20.0];
	var winnerIndices = [2, 6];
	var extraWinner = 1 + Math.floor(Math.random() * 9);
	if(winnerIndices.indexOf(extraWinner) === -1){
		winnerIndices.push(extraWinner);
	}
	for(var i = 1; i < 10; i++){
		var isWin = winnerIndices.indexOf(i) !== -1;
		winners.push(isWin);
		var t = isWin
			? Number((2.9 + Math.random() * 9.5).toFixed(3))
			: Number((4.5 + Math.random() * 14.0).toFixed(3));
		times.push(t);
	}
	window.GameVariables.FastestFingerContestantWinners = winners;
	window.GameVariables.FastestFingerContestantTimes = times;
	recalculateFastestFingerWinnerIndex();
}

function recalculateFastestFingerWinnerIndex(){
	if(!window.GameVariables) return 1;
	var winners = window.GameVariables.FastestFingerContestantWinners || [];
	var times = window.GameVariables.FastestFingerContestantTimes || [];
	var bestIdx = -1;
	var bestTime = 999;
	for(var i = 0; i < 10; i++){
		if(winners[i] && Number(times[i]) < bestTime){
			bestTime = Number(times[i]);
			bestIdx = i;
		}
	}
	if(bestIdx === -1){
		bestIdx = 2;
		winners[2] = true;
	}
	window.GameVariables.FastestFingerConstestantWinner = bestIdx + 1;
	return bestIdx + 1;
}

window.showFffContestantHud = function(){
	var $hud = $('#fastestFingerContestantHUD');
	if(!$hud.length) return;
	window.renderFffHudRoster();
	window.syncFffHudStepStatus();
	$hud.stop(true, true).fadeIn(200);
};

window.hideFffContestantHud = function(){
	window.stopFffCountdownTimer(false);
	var $hud = $('#fastestFingerContestantHUD');
	if($hud.length){
		$hud.stop(true, true).hide();
	}
};

window.resetFffContestantHud = function(){
	clearInterval(_fffTimerInterval);
	_fffTimerInterval = null;
	_fffTimerRunning = false;
	_fffUserOrder = [];
	_fffUserLocked = false;
	_fffUserElapsedSec = null;
	_fffTimerDurationSec = 20;

	var $hud = $('#fastestFingerContestantHUD');
	$hud.removeClass('is-warning is-critical is-locked');
	$('#fffHudTimerSec').text('20.0s');
	$('#fffHudRingProgress').attr('stroke-dashoffset', '0');
	$('#fffHudProgressBar').css('transform', 'scaleX(1)');
	$('#fffHudStateLabel').text('READY');
	$('#fffHudSubHint').text('Press Play 20s or Step → to begin the Fastest Finger countdown.');
	$('#fffQuickStartBtn').show();
	$('#fffClearOrderBtn').prop('disabled', false).css('opacity', 1);
	updateFffOrderSlotsUI();
	window.syncFffHudStepStatus();
	window.renderFffHudRoster();
};

function updateFffOrderSlotsUI(){
	for(var i = 0; i < 4; i++){
		var $slot = $('#fffOrderSlot' + i);
		if(!$slot.length) continue;
		var pick = _fffUserOrder[i];
		if(pick){
			$slot.addClass('is-filled').text((i + 1) + ': ' + pick);
		} else {
			$slot.removeClass('is-filled').text((i + 1) + ': _');
		}
	}
}

window.syncFffHudStepStatus = function(){
	if(!window.GameVariables) return;
	var step = Math.min(28, Math.max(1, (window.GameVariables.FastestFingerSequenceCounter || 0) + 1));
	$('#fffHudStepCounter').text('Step ' + step + '/28');
	if((window.GameVariables.FastestFingerSequenceCounter || 0) >= 14){
		$('#fffQuickStartBtn').hide();
	} else {
		$('#fffQuickStartBtn').show();
	}
};

window.renderFffHudRoster = function(elapsedSec, revealFinalWinner){
	var $grid = $('#fffHudRosterGrid');
	if(!$grid.length || !window.GameVariables) return;
	var list = window.GameVariables.FastestFingerContestants || [];
	var times = window.GameVariables.FastestFingerContestantTimes || [];
	var winners = window.GameVariables.FastestFingerContestantWinners || [];
	var winIdx = (window.GameVariables.FastestFingerConstestantWinner || 1) - 1;
	var hasElapsed = typeof elapsedSec === 'number';
	var html = '';

	for(var i = 0; i < 10; i++){
		var c = list[i] || { FirstName: 'Player', LastName: String(i + 1) };
		var name = ((c.FirstName || '') + ' ' + (c.LastName || '')).trim();
		if(i === 0){
			name = name + ' (You)';
		}
		var tVal = Number(times[i] || 20);
		var statusText = 'Waiting';
		var rowClasses = 'fff-roster-row' + (i === 0 ? ' is-user' : '');

		if(i === 0){
			if(_fffUserLocked && _fffUserElapsedSec !== null){
				statusText = _fffUserElapsedSec.toFixed(2) + 's';
				rowClasses += ' is-locked';
			} else if(_fffUserOrder.length > 0 && _fffTimerRunning){
				statusText = _fffUserOrder.length + '/4';
			} else if(hasElapsed && elapsedSec >= _fffTimerDurationSec){
				statusText = 'No Lock';
			}
		} else {
			if(revealFinalWinner){
				if(winners[i]){
					statusText = tVal.toFixed(2) + 's';
					rowClasses += ' is-locked';
				} else {
					statusText = 'Wrong';
				}
			} else if(hasElapsed && elapsedSec >= tVal){
				statusText = tVal.toFixed(2) + 's';
				rowClasses += ' is-locked';
			}
		}

		if(revealFinalWinner && i === winIdx){
			rowClasses += ' is-winner';
			statusText = 'WIN ' + tVal.toFixed(2) + 's';
		}

		html += '<div class="' + rowClasses + '">' +
			'<span class="fff-roster-name">' + (i + 1) + '. ' + name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>' +
			'<span class="fff-roster-status">' + statusText + '</span>' +
		'</div>';
	}
	$grid.html(html);
};

window.startFffCountdownTimer = function(durationSec){
	clearInterval(_fffTimerInterval);
	_fffTimerDurationSec = Number(durationSec) > 0 ? Number(durationSec) : 20;
	_fffTimerStartMs = Date.now();
	_fffTimerRunning = true;
	_fffUserOrder = [];
	_fffUserLocked = false;
	_fffUserElapsedSec = null;

	// Clear any previous highlight on A-D lozenges
	$('.finalImg, .correctImg').css('opacity', 0);
	$('.answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black' });
	$('.letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black' });
	updateFffOrderSlotsUI();
	$('#fffClearOrderBtn').prop('disabled', false).css('opacity', 1);

	var $hud = $('#fastestFingerContestantHUD');
	$hud.show().removeClass('is-warning is-critical is-locked');
	$('#fffQuickStartBtn').hide();
	$('#fffHudStateLabel').text('COUNTDOWN RUNNING');
	$('#fffHudSubHint').text('Pick A–D in order (click lozenges or press 1–4) before 0.0s!');
	$('#fffHudTimerSec').text(_fffTimerDurationSec.toFixed(1) + 's');
	$('#fffHudRingProgress').attr('stroke-dashoffset', '0');
	$('#fffHudProgressBar').css('transform', 'scaleX(1)');
	window.renderFffHudRoster(0, false);

	_fffTimerInterval = setInterval(function(){
		if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger){
			clearInterval(_fffTimerInterval);
			_fffTimerInterval = null;
			_fffTimerRunning = false;
			return;
		}
		var elapsedSec = (Date.now() - _fffTimerStartMs) / 1000;
		var remaining = Math.max(0, _fffTimerDurationSec - elapsedSec);
		var ratio = Math.max(0, Math.min(1, remaining / _fffTimerDurationSec));

		$('#fffHudTimerSec').text(remaining.toFixed(1) + 's');
		$('#fffHudRingProgress').attr('stroke-dashoffset', (_fffRingCircumference * (1 - ratio)).toFixed(2));
		$('#fffHudProgressBar').css('transform', 'scaleX(' + ratio.toFixed(4) + ')');

		$hud.removeClass('is-warning is-critical');
		if(!_fffUserLocked){
			if(remaining <= 3.5){
				$hud.addClass('is-critical');
			} else if(remaining <= 8.0){
				$hud.addClass('is-warning');
			}
		}

		window.renderFffHudRoster(elapsedSec, false);

		if(remaining <= 0){
			window.handleFffCountdownExpired();
		}
	}, 50);
};

window.stopFffCountdownTimer = function(finalStateLabel){
	clearInterval(_fffTimerInterval);
	_fffTimerInterval = null;
	_fffTimerRunning = false;
	if(finalStateLabel){
		$('#fffHudStateLabel').text(finalStateLabel);
	}
};

window.handleFffCountdownExpired = function(){
	window.stopFffCountdownTimer('TIME UP');
	var $hud = $('#fastestFingerContestantHUD');
	$hud.removeClass('is-warning is-locked').addClass('is-critical');
	$('#fffHudTimerSec').text('0.0s');
	$('#fffHudRingProgress').attr('stroke-dashoffset', String(_fffRingCircumference));
	$('#fffHudProgressBar').css('transform', 'scaleX(0)');
	$('#fffClearOrderBtn').prop('disabled', true).css('opacity', 0.5);

	if(!_fffUserLocked && window.GameVariables){
		window.GameVariables.FastestFingerContestantWinners[0] = false;
		window.GameVariables.FastestFingerContestantTimes[0] = 20.0;
		recalculateFastestFingerWinnerIndex();
	}
	window.renderFffHudRoster(_fffTimerDurationSec, false);

	try { stopShortPassiveSound(); } catch(e){}
	if(typeof startGeneralSound === 'function'){
		startGeneralSound('time_up.mp3', false);
	}
	if(window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function'){
		window.AudienceAudio.playGasp({ intensity: 0.6 });
	}

	$('#fffHudSubHint').text('Time expired! Press Step → to reveal the correct sequence.');

	if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && window.GameVariables.FastestFingerSequenceCounter === 15){
		hideFastestFingerQuestionAndAnswers();
		window.GameVariables.FastestFingerSequenceCounter = 16;
		window.syncFffHudStepStatus();
	}
	if(typeof showToastNotification === 'function'){
		showToastNotification("⏱️ Fastest Finger Time's Up! Click [Step →] or press [←] to read the correct order.");
	}
};

window.handleFffOptionPick = function(letter){
	if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger) return false;
	if(!_fffTimerRunning || _fffUserLocked) return false;

	var optUpper = String(letter || '').toUpperCase();
	if(['A', 'B', 'C', 'D'].indexOf(optUpper) === -1) return false;
	if(_fffUserOrder.indexOf(optUpper) !== -1) return true;

	_fffUserOrder.push(optUpper);
	$('#answer' + optUpper + ' .finalImg').css('opacity', 1);
	$('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
	updateFffOrderSlotsUI();

	if(_fffUserOrder.length === 4){
		_fffUserLocked = true;
		var elapsedSec = Math.max(0.25, Math.min(19.95, (Date.now() - _fffTimerStartMs) / 1000));
		_fffUserElapsedSec = elapsedSec;
		$('#fffClearOrderBtn').prop('disabled', true).css('opacity', 0.5);

		var q = window.GameVariables.CurrentFastestFingerQ;
		var expected = (q && Array.isArray(q.order))
			? q.order.map(function(item){ return String(item.letter || '').replace(':', '').trim().toUpperCase(); }).join('')
			: '';
		var pickedStr = _fffUserOrder.join('');
		var isCorrect = (expected.length === 4 && pickedStr === expected);

		window.GameVariables.FastestFingerContestantWinners[0] = isCorrect;
		window.GameVariables.FastestFingerContestantTimes[0] = Number(elapsedSec.toFixed(3));
		recalculateFastestFingerWinnerIndex();

		$('#fastestFingerContestantHUD').removeClass('is-warning is-critical').addClass('is-locked');
		$('#fffHudStateLabel').text('LOCKED IN');
		$('#fffHudSubHint').text('Your order (' + _fffUserOrder.join('-') + ') locked in ' + elapsedSec.toFixed(2) + 's!');
		window.renderFffHudRoster(elapsedSec, false);

		if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
			window.AudienceAudio.playMurmur({ durationMs: 1600, intensity: 0.65, tension: 0.45 });
		}
		if(typeof showToastNotification === 'function'){
			showToastNotification("🔒 Fastest Finger Order Locked (" + _fffUserOrder.join('-') + ") in " + elapsedSec.toFixed(2) + "s!");
		}
	}
	return true;
};

window.clearFffOrderSelection = function(){
	if(!_fffTimerRunning || _fffUserLocked) return;
	_fffUserOrder = [];
	$('.finalImg').css('opacity', 0);
	$('.answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black' });
	$('.letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black' });
	updateFffOrderSlotsUI();
};

window.quickStartFffRound = function(){
	if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger) return;
	if((window.GameVariables.FastestFingerSequenceCounter || 0) >= 14) return;

	hideContestantNameAndLocation();
	try { stopGeneralSound(); } catch(e){}
	try { stopLongPassiveSound(); } catch(e){}
	try { stopShortPassiveSound(); } catch(e){}

	$('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
	$('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
	$('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '220px', rotateX: '0deg' }, 320, 'ease-out');
	revealFastestFingerQuestion();
	setTimeout(function(){
		$('.answerGroupADiv').transition({ perspective: 4096, bottom: '0px' }, 420, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
	}, 0);
	setTimeout(function(){
		$('.answerGroupBDiv').transition({perspective: 4096, bottom: '0px' }, 420, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
	}, 50);
	revealAllAnswersAtOnce();
	startShortPassiveSound("fastest_finger_think.mp3");
	window.GameVariables.FastestFingerSequenceCounter = 15;
	window.syncFffHudStepStatus();
	window.startFffCountdownTimer(20);

	if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
		window.AudienceAudio.playMurmur({ durationMs: 2000, intensity: 0.52, tension: 0.5 });
	}
	if(typeof showToastNotification === 'function'){
		showToastNotification("⏱️ Fastest Finger 20s Countdown Started! Click A–D or press 1–4 in order.");
	}
};

window.exitFastestFingerMode = function(){
	if(typeof window.hideFffContestantHud === 'function'){
		window.hideFffContestantHud();
	}
	try { stopGeneralSound(); } catch(e){}
	try { stopShortActiveSound(); } catch(e){}
	try { stopShortPassiveSound(); } catch(e){}
	if(window.AudienceAudio && typeof window.AudienceAudio.stopAll === 'function'){
		window.AudienceAudio.stopAll();
	}
	if(window.GameVariables){
		window.GameVariables.IsPlayingFasestFinger = false;
		window.GameVariables.FastestFingerSequenceCounter = 0;
		window.GameVariables.QuestionSequenceCounter = -1;
		window.GameVariables.QuestionInProgress = false;
	}
	hideContestantNameAndLocation();
	hideQuestionAndAnswerStraps();
	resetAnswerStraps();
	hideFastestFingerContestants();
	hideFastestFingerAnswerTree();
	hideTheFastestFingerWinner();
	if(typeof setLevelOnMoneyTree === 'function'){
		setLevelOnMoneyTree((window.GameVariables && window.GameVariables.QuestionLevel) || 1);
	}
	if(typeof showToastNotification === 'function'){
		showToastNotification("🎯 Returned to Classic Solo Hot Seat. Press [→ Next Action] to play.");
	}
};