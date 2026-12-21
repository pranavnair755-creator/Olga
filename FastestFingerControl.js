function revealFastestFingerQuestion(){
	revealQuestionAndAnswerStraps();
}

function revealFastestFingerContestants(){
	$('.contestantNameAndLocationDiv').css('opacity', 1);
	$('.contestantNameP').text(window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].LastName);
	$('.contestantLocationP').text(window.GameVariables.FastestFingerContestants[window.GameVariables.RevealFastestFingerContestantCounter].Location);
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

var _fffRevealWinnersTimeout = null;
var _fffQuickTimeouts = [];

function clearFffAsyncTimeouts(){
	clearTimeout(_fffRevealWinnersTimeout);
	_fffRevealWinnersTimeout = null;
	for(var q = 0; q < _fffQuickTimeouts.length; q++){
		clearTimeout(_fffQuickTimeouts[q]);
	}
	_fffQuickTimeouts = [];
}

function revealFastestFingerWinnersAndTimes(){
	clearTimeout(_fffRevealWinnersTimeout);
	_fffRevealWinnersTimeout = null;
	if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger){
		return;
	}
	window.GameVariables.RevealFastestFingerWinnersCounter++;
	
	if(window.GameVariables.RevealFastestFingerWinnersCounter <= 10){
		if(window.GameVariables.FastestFingerContestantWinners[window.GameVariables.RevealFastestFingerWinnersCounter - 1] == true){
			var targetId = '#fastestContestant' + window.GameVariables.RevealFastestFingerWinnersCounter;
			
			$(targetId + ' .fastestTimeCorrectFillImg').transition({perspective:0, 'opacity': 1}, 1000, 'linear');
			$(targetId + ' .fastestContestantTimeP').css('opacity', 1);
		}
		
		_fffRevealWinnersTimeout = setTimeout(revealFastestFingerWinnersAndTimes, 100);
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
	$('#fastestContestant .fastestContestantNameP').text(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName);
	$('#fastestContestant .fastestContestantTimeP').text(window.GameVariables.FastestFingerContestantTimes[window.GameVariables.FastestFingerConstestantWinner - 1]);
	$('.millionaireWinnerNameDiv').text(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName);
	$('.contestantNameP').text(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].FirstName + ' ' + window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].LastName);
	$('.contestantLocationP').text(window.GameVariables.FastestFingerContestants[window.GameVariables.FastestFingerConstestantWinner - 1].Location);
}

function hideTheFastestFingerWinner(){
	$('#fastestContestant').css('opacity', 0);
}

var lastFastestFingerIdx = -1;

var fastestFingerQuestionsList = [
	{
		question: "Starting with the earliest founding year, arrange these world-famous museums chronologically:",
		a: "MoMA (New York)",
		b: "British Museum (London)",
		c: "Guggenheim Bilbao",
		d: "Louvre Museum (Paris)",
		order: [
			{ letter: "B:", text: "British Museum (1753)" },
			{ letter: "D:", text: "Louvre Museum (1793)" },
			{ letter: "A:", text: "MoMA (1929)" },
			{ letter: "C:", text: "Guggenheim Bilbao (1997)" }
		]
	},
	{
		question: "Starting from the Sun outward, arrange these four rocky inner planets in order:",
		a: "Earth",
		b: "Mercury",
		c: "Mars",
		d: "Venus",
		order: [
			{ letter: "B:", text: "Mercury (1st)" },
			{ letter: "D:", text: "Venus (2nd)" },
			{ letter: "A:", text: "Earth (3rd)" },
			{ letter: "C:", text: "Mars (4th)" }
		]
	},
	{
		question: "Starting with the fewest sides, arrange these flat polygons in ascending order:",
		a: "Heptagon",
		b: "Pentagon",
		c: "Nonagon",
		d: "Hexagon",
		order: [
			{ letter: "B:", text: "Pentagon (5 sides)" },
			{ letter: "D:", text: "Hexagon (6 sides)" },
			{ letter: "A:", text: "Heptagon (7 sides)" },
			{ letter: "C:", text: "Nonagon (9 sides)" }
		]
	},
	{
		question: "Starting with the earliest first publication, arrange these classic novels chronologically:",
		a: "The Great Gatsby",
		b: "Frankenstein",
		c: "The Catcher in the Rye",
		d: "Dracula",
		order: [
			{ letter: "B:", text: "Frankenstein (1818)" },
			{ letter: "D:", text: "Dracula (1897)" },
			{ letter: "A:", text: "The Great Gatsby (1925)" },
			{ letter: "C:", text: "The Catcher in the Rye (1951)" }
		]
	},
	{
		question: "Starting from the shortest wavelength, arrange these electromagnetic waves in order:",
		a: "Visible light",
		b: "Gamma rays",
		c: "Radio waves",
		d: "Ultraviolet",
		order: [
			{ letter: "B:", text: "Gamma rays" },
			{ letter: "D:", text: "Ultraviolet" },
			{ letter: "A:", text: "Visible light" },
			{ letter: "C:", text: "Radio waves" }
		]
	},
	{
		question: "Starting with the earliest Olympics hosted, arrange these host cities chronologically:",
		a: "Tokyo (first time)",
		b: "Athens (modern first)",
		c: "London (third time)",
		d: "Sydney",
		order: [
			{ letter: "B:", text: "Athens (1896)" },
			{ letter: "A:", text: "Tokyo (1964)" },
			{ letter: "D:", text: "Sydney (2000)" },
			{ letter: "C:", text: "London (2012)" }
		]
	},
	{
		question: "Starting with the smallest land area, arrange these four countries from smallest to largest:",
		a: "Iceland",
		b: "Singapore",
		c: "Australia",
		d: "Portugal",
		order: [
			{ letter: "B:", text: "Singapore" },
			{ letter: "D:", text: "Portugal" },
			{ letter: "A:", text: "Iceland" },
			{ letter: "C:", text: "Australia" }
		]
	},
	{
		question: "Starting with the earliest release year, arrange these video game consoles chronologically:",
		a: "PlayStation 2",
		b: "Nintendo Entertainment System",
		c: "Nintendo Switch",
		d: "Super Nintendo (SNES)",
		order: [
			{ letter: "B:", text: "NES (1983 JP)" },
			{ letter: "D:", text: "SNES (1990 JP)" },
			{ letter: "A:", text: "PlayStation 2 (2000)" },
			{ letter: "C:", text: "Nintendo Switch (2017)" }
		]
	},
	{
		question: "Starting with the highest pitched and moving lower, arrange these standard choral voice parts:",
		a: "Tenor",
		b: "Soprano",
		c: "Bass",
		d: "Alto",
		order: [
			{ letter: "B:", text: "Soprano" },
			{ letter: "D:", text: "Alto" },
			{ letter: "A:", text: "Tenor" },
			{ letter: "C:", text: "Bass" }
		]
	},
	{
		question: "Starting with the lowest altitude, arrange these layers of Earth's atmosphere upward:",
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
		question: "Starting with the earliest historical period, arrange these geological eras chronologically:",
		a: "Mesozoic",
		b: "Precambrian",
		c: "Cenozoic",
		d: "Paleozoic",
		order: [
			{ letter: "B:", text: "Precambrian" },
			{ letter: "D:", text: "Paleozoic" },
			{ letter: "A:", text: "Mesozoic" },
			{ letter: "C:", text: "Cenozoic" }
		]
	},
	{
		question: "Starting with the smallest denomination, arrange these U.S. paper currency portraits in order:",
		a: "Andrew Jackson",
		b: "George Washington",
		c: "Benjamin Franklin",
		d: "Abraham Lincoln",
		order: [
			{ letter: "B:", text: "Washington ($1)" },
			{ letter: "D:", text: "Lincoln ($5)" },
			{ letter: "A:", text: "Jackson ($20)" },
			{ letter: "C:", text: "Franklin ($100)" }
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

var _lastFffRosterKey = '';

window.resetFffContestantHud = function(){
	clearFffAsyncTimeouts();
	clearInterval(_fffTimerInterval);
	_fffTimerInterval = null;
	_fffTimerRunning = false;
	_fffUserOrder = [];
	_fffUserLocked = false;
	_fffUserElapsedSec = null;
	_fffTimerDurationSec = 20;
	_lastFffRosterKey = '';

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
	var expired = hasElapsed && elapsedSec >= _fffTimerDurationSec;

	var stateKey = (_fffUserLocked ? 'L' : 'U') + '|' + (_fffUserOrder.length) + '|' + (_fffTimerRunning ? 1 : 0) + '|' + (revealFinalWinner ? 1 : 0) + '|' + winIdx + '|' + (expired ? 1 : 0);
	var aiLocks = '';
	var nameKey = '';
	for(var k = 0; k < 10; k++){
		var kc = list[k] || {};
		nameKey += (kc.FirstName || '') + (kc.LastName || '') + ',';
		if(k > 0){
			aiLocks += (hasElapsed && elapsedSec >= Number(times[k] || 20)) ? '1' : '0';
		}
	}
	var fullKey = stateKey + '|' + aiLocks + '|' + nameKey;
	if(fullKey === _lastFffRosterKey && $grid[0].childElementCount > 0){
		return;
	}
	_lastFffRosterKey = fullKey;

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
			} else if(expired){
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

		var safeName = name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
		html += '<div class="' + rowClasses + '">' +
			'<span class="fff-roster-name">' + (i + 1) + '. ' + safeName + '</span>' +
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
	_lastFffRosterKey = '';

	// Clear any previous highlight on A-D lozenges
	$('.finalImg, .correctImg').css('opacity', 0);
	$('.answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black' });
	$('.letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black' });
	updateFffOrderSlotsUI();
	$('#fffClearOrderBtn').prop('disabled', false).css('opacity', 1);

	var $hud = $('#fastestFingerContestantHUD');
	var $timerSec = $('#fffHudTimerSec');
	var $ring = $('#fffHudRingProgress');
	var $bar = $('#fffHudProgressBar');
	$hud.show().removeClass('is-warning is-critical is-locked');
	$('#fffQuickStartBtn').hide();
	$('#fffHudStateLabel').text('COUNTDOWN RUNNING');
	$('#fffHudSubHint').text('Pick A–D in order (click lozenges or press 1–4) before 0.0s!');
	$timerSec.text(_fffTimerDurationSec.toFixed(1) + 's');
	$ring.attr('stroke-dashoffset', '0');
	$bar.css('transform', 'scaleX(1)');
	window.renderFffHudRoster(0, false);

	var lastSecStr = '';
	var lastTier = '';
	var tickMs = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) ? 100 : 50;

	_fffTimerInterval = setInterval(function(){
		if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger){
			clearInterval(_fffTimerInterval);
			_fffTimerInterval = null;
			_fffTimerRunning = false;
			return;
		}
		var elapsedSec = (Date.now() - _fffTimerStartMs) / 1000;
		var remaining = Math.max(0, _fffTimerDurationSec - elapsedSec);
		if(remaining <= 0){
			window.handleFffCountdownExpired();
			return;
		}
		if(document.hidden){
			return;
		}
		var ratio = Math.max(0, Math.min(1, remaining / _fffTimerDurationSec));
		var secStr = remaining.toFixed(1) + 's';
		if(secStr !== lastSecStr){
			lastSecStr = secStr;
			$timerSec.text(secStr);
		}
		$ring.attr('stroke-dashoffset', (_fffRingCircumference * (1 - ratio)).toFixed(2));
		$bar.css('transform', 'scaleX(' + ratio.toFixed(4) + ')');

		var tier = '';
		if(!_fffUserLocked){
			if(remaining <= 3.5) tier = 'crit';
			else if(remaining <= 8.0) tier = 'warn';
		}
		if(tier !== lastTier){
			lastTier = tier;
			$hud.removeClass('is-warning is-critical');
			if(tier === 'crit') $hud.addClass('is-critical');
			else if(tier === 'warn') $hud.addClass('is-warning');
		}

		window.renderFffHudRoster(elapsedSec, false);
	}, tickMs);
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
	_fffQuickTimeouts.push(setTimeout(function(){
		if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger) return;
		$('.answerGroupADiv').transition({ perspective: 4096, bottom: '0px' }, 420, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
	}, 0));
	_fffQuickTimeouts.push(setTimeout(function(){
		if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger) return;
		$('.answerGroupBDiv').transition({perspective: 4096, bottom: '0px' }, 420, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
	}, 50));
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
	clearFffAsyncTimeouts();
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