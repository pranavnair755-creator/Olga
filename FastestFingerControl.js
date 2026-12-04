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
	$('.answerStrapDiv').css('opacity', 0);
	$('.questionStrapDiv').css('opacity', 0);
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

	getContestantsForGame();
	prepareFastestFingerQuestion();

	hideMillionaireLogo();
	hideLevelStrap();
	hideQuestionAndAnswerStraps();
	hideTotalPrizeMoneyStrap();
	hideFastestFingerContestants();
	hideFastestFingerAnswerTree();
	hideTheFastestFingerWinner();
	hideContestantNameAndLocation();

	if(typeof showToastNotification === 'function'){
		showToastNotification("⚡ Fastest Finger First Activated! Click [FFF Step] or press [←] to step (1/28)");
	}
}

function stepFastestFinger(){
	if(!window.GameVariables.IsPlayingFasestFinger){
		activateFastestFinger();
	} else {
		$(document).trigger($.Event('keydown', { keyCode: 37, fromControlDeck: true }));
	}
}