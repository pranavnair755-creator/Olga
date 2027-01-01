$(document).ready(function(){
	$(document).on('keydown',function(e)
	{
		if($(e.target).is('input, textarea, select')) {
			return;
		}
		// Global H key: change studio lights across the 100 color pairs in any mode/screen
		if(e.keyCode == 72 || (!e.fromControlDeck && (e.key === 'h' || e.key === 'H'))) {
			e.preventDefault();
			if(e.altKey) {
				if(typeof window.setCustomStudioLightPair === 'function') {
					window.setCustomStudioLightPair(-1);
				}
			} else if(e.shiftKey) {
				if(typeof window.cycleCustomStudioLightPair === 'function') {
					window.cycleCustomStudioLightPair(-1);
				}
			} else {
				if(typeof window.cycleCustomStudioLightPair === 'function') {
					window.cycleCustomStudioLightPair(1);
				}
			}
			return;
		}
		// Global K key: toggle between selected language and English in-place
		if(e.keyCode == 75 || (!e.fromControlDeck && (e.key === 'k' || e.key === 'K'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(typeof window.toggleSelectedAndEnglish === 'function') {
				window.toggleSelectedAndEnglish();
			}
			return;
		}
		// Global O key: generate brand-new AI options for the current question
		if(e.keyCode == 79 || (!e.fromControlDeck && (e.key === 'o' || e.key === 'O'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(typeof window.refreshCurrentOptionsWithAI === 'function') {
				window.refreshCurrentOptionsWithAI();
			}
			return;
		}
		// Global Y key: toggle left / centered option alignment
		if(e.keyCode == 89 || (!e.fromControlDeck && (e.key === 'y' || e.key === 'Y'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(typeof window.toggleOptionAlignment === 'function') {
				window.toggleOptionAlignment();
			}
			return;
		}
		// Global Z key: undo locked-in option before revealing answer; Shift+Z: undo last lifeline
		if(e.keyCode == 90 || (!e.fromControlDeck && (e.key === 'z' || e.key === 'Z'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(e.shiftKey) {
				if(typeof window.undoLastLifeline === 'function') {
					window.undoLastLifeline();
				}
			} else if(typeof window.undoLockedAnswer === 'function') {
				window.undoLockedAnswer();
			}
			return;
		}
		// Global R key: replace current Classic/No-Timer question without burning Switch lifeline
		if(e.keyCode == 82 || (!e.fromControlDeck && (e.key === 'r' || e.key === 'R'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(typeof window.replaceCurrentQuestion === 'function') {
				window.replaceCurrentQuestion();
			}
			return;
		}
		// Hidden Easter Egg — Global G key: toggle multi-act studio light show
		if(e.keyCode == 71 || (!e.fromControlDeck && (e.key === 'g' || e.key === 'G'))) {
			if(e.ctrlKey || e.metaKey || e.altKey) {
				return;
			}
			e.preventDefault();
			if(typeof window.toggleEasterEggLightShow === 'function') {
				window.toggleEasterEggLightShow();
			}
			return;
		}
		// Global Shift + Right Arrow: instant skip for active stage transition / reveal
		if(e.shiftKey && e.keyCode == 39 && !e.ctrlKey && !e.metaKey && !e.altKey) {
			e.preventDefault();
			if(typeof window.skipActiveTransition === 'function') {
				window.skipActiveTransition();
			}
			return;
		}
		if(window.GameVariables && window.GameVariables.IsSuperQuestionOpen) {
			if(e.keyCode == 39) {
				e.preventDefault();
				if(typeof window.advanceSuperQuestionStep === 'function') {
					window.advanceSuperQuestionStep();
				}
			} else if(e.keyCode == 13) {
				e.preventDefault();
				if(typeof window.advanceSuperQuestionWithEnter === 'function') {
					window.advanceSuperQuestionWithEnter();
				}
			}
			return;
		}

		// Escape closes open Host Control Panel or open dialog modal before mode routing
		if(e.keyCode == 27) {
			if((e.originalEvent && e.originalEvent._hostPanelClosedByEsc) || ($('#hostControlPanel').length && !$('#hostControlPanel').hasClass('minimized'))) {
				if(typeof window.setHostDeckOpen === 'function') {
					window.setHostDeckOpen(false);
				}
				return;
			}
			var $openModal = $('#remixStudioModal, #gameHistoryModal, #keyboardHelpModal, #pictureZoomModal, #studioLightPickerModal, #soloEndSummaryModal, #shuffleAiExpandModal, #stageRulesOverlay').filter(':visible');
			if($openModal.length > 0) {
				$openModal.fadeOut(200);
				return;
			}
		}

		// TOURNAMENT MODE HOTKEY ROUTING (isolated from Solo handlers)
		if(window.TournamentEngine && window.TournamentEngine.isActive) {
			if(e.keyCode == 49 || e.keyCode == 97 || (!e.fromControlDeck && (e.key === 'a' || e.key === 'A'))) { // 1, Num1, keyboard A
				window.TournamentEngine.handleStageAnswer('a');
				return;
			}
			else if(e.keyCode == 50 || e.keyCode == 98 || (!e.fromControlDeck && (e.key === 'b' || e.key === 'B'))) { // 2, Num2, keyboard B
				window.TournamentEngine.handleStageAnswer('b');
				return;
			}
			else if(e.keyCode == 51 || e.keyCode == 99 || (!e.fromControlDeck && (e.key === 'c' || e.key === 'C'))) { // 3, Num3, keyboard C
				window.TournamentEngine.handleStageAnswer('c');
				return;
			}
			else if(e.keyCode == 52 || e.keyCode == 100 || (!e.fromControlDeck && (e.key === 'd' || e.key === 'D'))) { // 4, Num4, keyboard D
				window.TournamentEngine.handleStageAnswer('d');
				return;
			}
			else if(e.keyCode == 39 || ((e.keyCode == 13 || e.keyCode == 32) && !$(e.target).is('button, a, select'))) { // Right Arrow, Enter, Space
				if(e.keyCode == 13 || e.keyCode == 32) e.preventDefault();
				window.TournamentEngine.advanceStageStep();
				return;
			}
			else if(e.keyCode == 27) { // Escape
				window.TournamentEngine.exitToSoloMode();
				return;
			}
			else if([37, 38, 40, 48, 65, 67, 69, 70, 71, 76, 77, 78, 80, 81, 83, 85, 87, 88].indexOf(e.keyCode) !== -1 || e.fromControlDeck) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("⚡ Tournament Active: Press 1-4 / A-D to answer, → Next, or Exit Tournament.");
				}
				return;
			}
			return;
		}

		// RAPID FIRE MODE HOTKEY ROUTING (isolated from Solo handlers)
		if(window.RapidFireEngine && window.RapidFireEngine.isActive) {
			if(e.keyCode == 49 || e.keyCode == 97 || (!e.fromControlDeck && (e.key === 'a' || e.key === 'A'))) { // 1, Num1, keyboard A
				window.RapidFireEngine.handleAnswer('a');
				return;
			}
			else if(e.keyCode == 50 || e.keyCode == 98 || (!e.fromControlDeck && (e.key === 'b' || e.key === 'B'))) { // 2, Num2, keyboard B
				window.RapidFireEngine.handleAnswer('b');
				return;
			}
			else if(e.keyCode == 51 || e.keyCode == 99 || (!e.fromControlDeck && (e.key === 'c' || e.key === 'C'))) { // 3, Num3, keyboard C
				window.RapidFireEngine.handleAnswer('c');
				return;
			}
			else if(e.keyCode == 52 || e.keyCode == 100 || (!e.fromControlDeck && (e.key === 'd' || e.key === 'D'))) { // 4, Num4, keyboard D
				window.RapidFireEngine.handleAnswer('d');
				return;
			}
			else if(e.keyCode == 39) { // Right Arrow advances reveal / outcome / slide-down next question
				e.preventDefault();
				if(window.RapidFireEngine.roundOver) {
					window.RapidFireEngine.startRapidFireGame();
				} else if(typeof window.RapidFireEngine.advanceStep === 'function') {
					window.RapidFireEngine.advanceStep();
				}
				return;
			}
			else if((e.keyCode == 13 || e.keyCode == 32) && !$(e.target).is('button, a, select')) { // Enter or Space advances or replays
				e.preventDefault();
				if(window.RapidFireEngine.roundOver) {
					window.RapidFireEngine.startRapidFireGame();
				} else if(typeof window.RapidFireEngine.advanceStep === 'function') {
					window.RapidFireEngine.advanceStep();
				}
				return;
			}
			else if(e.keyCode == 48) { // 0 pauses/resumes the 30s synced timer
				e.preventDefault();
				if(typeof window.RapidFireEngine.toggleTimerPause === 'function') {
					window.RapidFireEngine.toggleTimerPause();
				}
				return;
			}
			else if(e.keyCode == 70) { // F triggers 10s Freeze Timer lifeline in Rapid Fire
				e.preventDefault();
				if(typeof window.RapidFireEngine.triggerFreezeTimer === 'function') {
					window.RapidFireEngine.triggerFreezeTimer();
				}
				return;
			}
			else if(e.keyCode == 27) { // Escape exits Rapid Fire
				window.RapidFireEngine.exitToSoloMode();
				return;
			}
			else if([37, 38, 40, 65, 67, 69, 71, 76, 77, 78, 80, 81, 83, 85, 87, 88].indexOf(e.keyCode) !== -1 || e.fromControlDeck) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("🔥 Rapid Fire: 1–4 / A–D Lock In · → Advance / Next · F Freeze 10s · 0 Pause Clock · Esc Exit.");
				}
				return;
			}
			return;
		}

		// SHUFFLE FORMAT (2010-2011) HOTKEY ROUTING (isolated from Solo handlers)
		if(window.ShuffleEngine && window.ShuffleEngine.isActive) {
			if($('#shuffleAiExpandModal').is(':visible')) {
				return;
			}
			if(e.keyCode == 49 || e.keyCode == 97) { // 1, Num1
				window.ShuffleEngine.handleAnswer('a');
				return;
			}
			else if(e.keyCode == 50 || e.keyCode == 98) { // 2, Num2
				window.ShuffleEngine.handleAnswer('b');
				return;
			}
			else if(e.keyCode == 51 || e.keyCode == 99) { // 3, Num3
				window.ShuffleEngine.handleAnswer('c');
				return;
			}
			else if(e.keyCode == 52 || e.keyCode == 100) { // 4, Num4
				window.ShuffleEngine.handleAnswer('d');
				return;
			}
			else if(e.keyCode == 39 || ((e.keyCode == 13 || e.keyCode == 32) && !$(e.target).is('button, a, select'))) { // Right Arrow, Enter, Space
				if(e.keyCode == 13 || e.keyCode == 32) e.preventDefault();
				window.ShuffleEngine.advanceStep();
				return;
			}
			else if(e.keyCode == 70) { // F = 50:50 (removed in Shuffle Format)
				if(typeof showToastNotification === 'function') {
					showToastNotification('50:50 is not available in Shuffle Format.');
				}
				return;
			}
			else if(e.keyCode == 80) { // P = Phone-A-Friend (removed in Shuffle Format)
				if(typeof showToastNotification === 'function') {
					showToastNotification('Phone-A-Friend is not available in Shuffle Format.');
				}
				return;
			}
			else if(e.keyCode == 65) { // A = Ask The Audience
				window.ShuffleEngine.useATA();
				return;
			}
			else if(e.keyCode == 83) { // S = Switch the Question (removed in Shuffle Format)
				if(typeof showToastNotification === 'function') {
					showToastNotification('Switch the Question is not available in Shuffle Format.');
				}
				return;
			}
			else if(e.keyCode == 74) { // J = Jump the Question
				window.ShuffleEngine.useJump();
				return;
			}
			else if(e.keyCode == 87) { // W = Walk Away
				window.ShuffleEngine.requestWalkAway();
				return;
			}
			else if(e.keyCode == 37 || e.keyCode == 77) { // Left Arrow or M = Toggle Money Tree
				if(e.keyCode == 37) e.preventDefault();
				window.ShuffleEngine.toggleMoneyTree();
				return;
			}
			else if(e.keyCode == 40) { // Down Arrow = Toggle Total Prize Money lozenge
				e.preventDefault();
				window.ShuffleEngine.toggleTotalPrizeMoney();
				return;
			}
			else if(e.keyCode == 27) { // Esc = Return to Main Menu
				window.ShuffleEngine.returnToMainMenu();
				return;
			}
			else if([38, 48, 67, 69, 71, 76, 78, 81, 85, 88].indexOf(e.keyCode) !== -1 || e.fromControlDeck) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("🔀 Shuffle Format: 1–4 Answer · → Next · ← / M Tree · ↓ Total Prize · A/J Lifelines · W Walk Away · Esc Menu.");
				}
				return;
			}
			return;
		}

		function lockSoloAnswer(letterUpper, letterLower, isOutFlag) {
			if(!window.GameVariables.QuestionInProgress) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("🎯 Start or reveal a question first!");
				}
				return;
			}
			if(window.GameVariables[isOutFlag]) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("⚠️ Option " + letterUpper + " was eliminated by 50:50!");
				}
				return;
			}
			if(window.GameVariables.CannotLockInFinalAnswer) {
				if(typeof showToastNotification === 'function') {
					showToastNotification("⏳ Resume from break / finish lifeline before locking an answer.");
				}
				return;
			}
			if(window.GameVariables.CurrentTargetAnswer == "" && window.GameVariables.QuestionSequenceCounter == -1) {
				if(window.GameVariables.pafLifeLineSequenceCounter > 0 && typeof pafEndClockEarly === 'function'){
					pafEndClockEarly(true);
					if(typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
					if(typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
				}
				if(window.GameVariables.ataLifeLineSequenceCounter > 0){
					var hadAtaRevealed = (window.GameVariables.ataLifeLineSequenceCounter >= 3);
					if(window.GameVariables.ataLifeLineSequenceCounter == 2 && typeof generateGraphPercentanges === 'function' && typeof revealGraphPercentages === 'function'){
						generateGraphPercentanges();
						revealGraphPercentages();
						hadAtaRevealed = true;
					}
					if(typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
					if(typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
					if(typeof slideOutATAGraph === 'function') slideOutATAGraph(hadAtaRevealed);
				}
				if(window.StudioAnalytics && typeof window.StudioAnalytics.markQuestionAnswered === 'function'){
					window.StudioAnalytics.markQuestionAnswered();
				}
				lockInFinalAnswer(letterUpper);
				window.GameVariables.CurrentTargetAnswer = letterLower;
				if(typeof window.updateSuperpowerHud === 'function') {
					window.updateSuperpowerHud();
				}
				if(typeof window.updateSoloHotSeatHud === 'function') {
					window.updateSoloHotSeatHud();
				}
				pauseTimer();

				if(window.GameVariables.IsWalkingAway == false){
					playFinalAnswerSound();
					if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
						var lvlLock = window.GameVariables.QuestionLevel || 1;
						if(lvlLock >= 12){
							window.AudienceAudio.playGasp({ intensity: 0.45 });
						} else {
							window.AudienceAudio.playMurmur({
								durationMs: lvlLock >= 10 ? 2700 : 1850,
								intensity: lvlLock >= 10 ? 0.82 : 0.58,
								tension: lvlLock >= 10 ? 0.75 : 0.45
							});
						}
					}
				}
				if(typeof showToastNotification === 'function') {
					showToastNotification("🔒 Option (" + letterUpper + ") locked! Press [→] Next to reveal answer.");
				}
			}
		}

		if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && !e.fromControlDeck && [65, 66, 67, 68].indexOf(e.keyCode) !== -1){
			if(typeof window.handleFffOptionPick === 'function' && window.handleFffOptionPick(String.fromCharCode(e.keyCode))){
				return;
			}
		}

		if(e.keyCode == 73 && !e.ctrlKey && !e.metaKey && !e.altKey) { // I = Freeze Timer (10s) in Classic timed mode
			if(typeof window.triggerClassicFreezeTimer === 'function' && window.triggerClassicFreezeTimer()) {
				e.preventDefault();
				return;
			}
		}

		if(e.keyCode == 37) // key 'left arrow' for fastest-finger / money tree hide and show
		{
			if(window.GameVariables.IsLogoShowing == false && window.GameVariables.IsInCommercial == false)
			{
				if(window.GameVariables.IsPlayingFasestFinger == true)
				{
					if(window.GameVariables.FastestFingerSequenceCounter <= 9)
					{
						if(window.GameVariables.FastestFingerSequenceCounter == 0)
						{
							startShortActiveSound("fastest_finger_contestants.mp3");
							if(typeof window.applyFffLightingForStep === 'function'){
								window.applyFffLightingForStep(0);
							}
						}
						revealFastestFingerContestants();
						$('#fffHudStateLabel').text('INTRO ' + (window.GameVariables.FastestFingerSequenceCounter + 1) + '/10');
						$('#fffHudSubHint').text('Contestant ' + (window.GameVariables.FastestFingerSequenceCounter + 1) + ' of 10 introduced. Press Step → or Play 20s.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Contestant " + (window.GameVariables.FastestFingerSequenceCounter + 1) + "/10 revealed! [←] Next");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 10)
					{
						hideContestantNameAndLocation();
						$('#fffHudStateLabel').text('READY');
						$('#fffHudSubHint').text('All 10 introduced. Step → to dim lights & read question.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ All 10 Contestants introduced. [←] Read Question");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 11)
					{
						startGeneralSound("game_resume_stop.mp3");
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(11);
						}
						$('#fffHudStateLabel').text('LIGHTS DOWN');
						$('#fffHudSubHint').text('Lights down — preparing the Fastest Finger question.');
						if(Array.isArray(window.__fffStepTimeouts)){
							window.__fffStepTimeouts.push(setTimeout(stopLongPassiveSound, 10));
							window.__fffStepTimeouts.push(setTimeout(function(){
								if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger){
									startShortPassiveSound("fastest_finger_read_question.mp3");
								}
							}, 250));
						} else {
							setTimeout(stopLongPassiveSound, 10);
							setTimeout(function(){
								startShortPassiveSound("fastest_finger_read_question.mp3");
							}, 250);
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Lights down & reading question... [←] Reveal Question");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 12)
					{
						if(typeof clearFffAsyncTimeouts === 'function') clearFffAsyncTimeouts();
						$('.answerGroupBDiv').stop(true, true).transition({perspective:4096, 'bottom':'-331px'}, 0);
						$('.answerGroupADiv').stop(true, true).transition({perspective:4096, 'bottom':'-256px'}, 0);
						$('.questionStrapDiv').stop(true, true).transition({perspective:4096, 'bottom':'-192px', 'rotateX':'0deg'}, 0);
						revealFastestFingerQuestion();
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'62px'}, 700, 'cubic-bezier(0.5, 2, 0.5, 1)');
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(12);
						}
						$('#fffHudStateLabel').text('READING');
						$('#fffHudSubHint').text('Question displayed. Step → for the 3 stabs.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Question displayed. [←] Reveal 3 Stabs");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 13)
					{
						startShortActiveSound("fastest_finger_3_stabs.mp3");
						if(Array.isArray(window.__fffStepTimeouts)){
							window.__fffStepTimeouts.push(setTimeout(stopShortPassiveSound, 200));
						} else {
							setTimeout(stopShortPassiveSound, 200);
						}
						$('#fffHudStateLabel').text('SET');
						$('#fffHudSubHint').text('Options ready! Step → to start the 20s countdown.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ 3 Stabs! Options ready. [←] Start Think Countdown");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 14)
					{
						if(typeof clearFffAsyncTimeouts === 'function') clearFffAsyncTimeouts();
						$('.questionStrapDiv').stop(true, true).transition({perspective:4096, 'bottom':'229px'}, 250, 'linear', function(){
							$('.questionStrapDiv').transition({perspective:4096, 'bottom':'220px'}, 375, 'linear');
						});
						var tA = setTimeout(function(){
							if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger || (window.GameVariables.FastestFingerSequenceCounter || 0) !== 15) return;
							$('.answerGroupADiv').transition({perspective:4096, 'bottom':'0px'}, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
						}, 0);
						var tB = setTimeout(function(){
							if(!window.GameVariables || !window.GameVariables.IsPlayingFasestFinger || (window.GameVariables.FastestFingerSequenceCounter || 0) !== 15) return;
							$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'0px'}, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
						}, 50);
						if(Array.isArray(window.__fffStepTimeouts)){
							window.__fffStepTimeouts.push(tA, tB);
						}
						revealAllAnswersAtOnce();
						startShortPassiveSound("fastest_finger_think.mp3");
						if(typeof window.startFffCountdownTimer === 'function'){
							window.startFffCountdownTimer(20);
						}
						if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
							window.AudienceAudio.playMurmur({ durationMs: 2200, intensity: 0.55, tension: 0.5 });
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Think countdown running! [←] Lock out question");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 15)
					{
						if(typeof clearFffAsyncTimeouts === 'function') clearFffAsyncTimeouts();
						$('.questionStrapDiv, .answerGroupADiv, .answerGroupBDiv').stop(true, true);
						if(typeof clearFffOrderBadges === 'function') clearFffOrderBadges();
						if(typeof window.stopFffCountdownTimer === 'function'){
							window.stopFffCountdownTimer('LOCKED', 'Picks locked! Step → to read the correct order.');
						}
						$('#fastestFingerContestantHUD').removeClass('is-warning is-critical').addClass('is-locked');
						hideFastestFingerQuestionAndAnswers();
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(15, { locked: true });
						}
						if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
							window.AudienceAudio.playMurmur({ durationMs: 1400, intensity: 0.5, tension: 0.4 });
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Time up! [←] Read correct order");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 16)
					{
						startShortPassiveSound("fastest_finger_read_answer_order.mp3");
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(16, { locked: true });
						}
						$('#fffHudStateLabel').text('ORDER READY');
						$('#fffHudSubHint').text('Step → to slide in the correct order tree.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Reading answer order... [←] Show answer tree");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 17)
					{
						if(typeof window.toggleFffHudRoster === 'function') window.toggleFffHudRoster(false);
						showFastestFingerAnswerTree();
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(17);
						}
						$('#fffHudStateLabel').text('REVEAL TREE');
						$('#fffHudSubHint').text('Correct order tree open on the right. Step → to reveal.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Correct order tree displayed. [←] Reveal 1st Answer");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter <= 21)
					{
						var soundToPlay = "";
						revealFastestFingerAnswersinCorrectOrder();

						if(window.GameVariables.FastestFingerSequenceCounter == 18){
							soundToPlay = "fastest_finger_answer_correct_1.mp3";
						}
						else if(window.GameVariables.FastestFingerSequenceCounter == 19){
							soundToPlay = "fastest_finger_answer_correct_2.mp3";
						}
						else if(window.GameVariables.FastestFingerSequenceCounter == 20){
							soundToPlay = "fastest_finger_answer_correct_3.mp3";
						}
						else if(window.GameVariables.FastestFingerSequenceCounter == 21){
							soundToPlay = "fastest_finger_answer_correct_4.mp3";
						}

						startGeneralSound(soundToPlay);
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(window.GameVariables.FastestFingerSequenceCounter);
						}
						$('#fffHudStateLabel').text('REVEAL ' + (window.GameVariables.FastestFingerSequenceCounter - 17) + '/4');
						$('#fffHudSubHint').text('Revealing correct order item ' + (window.GameVariables.FastestFingerSequenceCounter - 17) + ' of 4.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Correct order " + (window.GameVariables.FastestFingerSequenceCounter - 17) + "/4 revealed! [←] Next");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 22)
					{
						if(typeof window.toggleFffHudRoster === 'function') window.toggleFffHudRoster(false);
						hideFastestFingerAnswerTree();
						showFastestFingerContestants();
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(22);
						}
						$('#fffHudStateLabel').text('TIMES BOARD');
						$('#fffHudSubHint').text('Contestants board open. Step → to reveal times.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Contestants board shown. [←] Reveal Times");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 23)
					{
						revealFastestFingerWinnersAndTimes();
						startGeneralSound("fastest_finger_reveal_times.mp3");
						setTimeout(stopShortPassiveSound, 200);
						if(typeof window.renderFffHudRoster === 'function'){
							window.renderFffHudRoster(20, true);
						}
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(23);
						}
						$('#fffHudStateLabel').text('TIMES REVEALED');
						$('#fffHudSubHint').text('Correct responses lit! Step → to highlight winner.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Response times revealed! [←] Highlight Winner");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 24)
					{
						flashFastestTimeStep1();
						startGeneralSound("fastest_finger_winner.mp3");
						if(typeof window.renderFffHudRoster === 'function'){
							window.renderFffHudRoster(20, true);
						}
						$('#fastestFingerContestantHUD').removeClass('is-warning is-critical is-locked').addClass('is-winner');
						$('#fffHudStateLabel').text('WINNER');
						$('#fffHudSubHint').text('Fastest correct contestant flashing in gold!');
						if(typeof window.applyFffLightingForStep === 'function'){
							window.applyFffLightingForStep(24, { energyLift: true });
						}
						if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
							window.AudienceAudio.playApplause({ durationMs: 2800, intensity: 0.88 });
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("🏆 Winner is flashing in gold! [←] Show Winner Spotlight");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 25)
					{
						showTheFastestFingerWinner();
						$('#fffHudStateLabel').text('SPOTLIGHT');
						$('#fffHudSubHint').text('Winner spotlight strap shown. Step → to continue.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("🏆 Winner spotlight strap! [←] Clear strap");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 26)
					{
						hideTheFastestFingerWinner();
						$('#fffHudStateLabel').text('HOT SEAT');
						$('#fffHudSubHint').text('Step → to welcome the winner to the Hot Seat.');
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚡ Welcome to the Hot Seat! [←] Invite to Hot Seat");
						}
					}
					else if(window.GameVariables.FastestFingerSequenceCounter == 27)
					{
						startShortActiveSound("hello_long.mp3");
						if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
							window.AudienceAudio.playApplause({ durationMs: 2300, intensity: 0.78 });
						}
						if(typeof window.hideFffContestantHud === 'function'){
							window.hideFffContestantHud();
						}
						window.__fffLightingModeOverride = null;
						window.__fffLightingPhase = null;
						window.GameVariables.IsPlayingFasestFinger = false;
						window.GameVariables.QuestionLevel = 1;
						window.GameVariables.QuestionSequenceCounter = -1;
						window.GameVariables.IsInCommercial = false;
						window.GameVariables.IsLogoShowing = false;
						window.GameVariables.QuestionInProgress = false;
						if(typeof window.refreshStudioLightingFromState === 'function'){
							window.refreshStudioLightingFromState({ source: 'fff-complete' });
						}
						if(typeof setLevelOnMoneyTree === 'function'){
							setLevelOnMoneyTree(1);
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("🎉 Contestant in Hot Seat! Press [→ Next Action] to play Question 1 (Pts 500)");
						}
					}

					window.GameVariables.FastestFingerSequenceCounter++;
					if(typeof window.syncFffHudStepStatus === 'function'){
						window.syncFffHudStepStatus();
					}
				}
				else if(typeof toggleMoneyTreeDisplay === 'function'){
					toggleMoneyTreeDisplay();
				}
			}
		}
		else if(e.keyCode == 38) // key 'up arrow' to start the timer once all four answers have been revealed
		{
			var _upSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
			if(window.GameVariables.QuestionInProgress && _upSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion){
				startTimer();
				window.GameVariables.TimerReady = false;
			}
		}
		else if(e.keyCode == 39 || ((e.keyCode == 13 || e.keyCode == 32) && !$(e.target).is('button, a, select') && !$('#remixStudioModal, #gameHistoryModal, #keyboardHelpModal, #pictureZoomModal, #studioLightPickerModal, #soloEndSummaryModal, #shuffleAiExpandModal, #stageRulesOverlay').is(':visible'))) // key 'right arrow', Enter, or Space for question navigation
		{
			if(e.keyCode == 32) e.preventDefault();
			if(window._questionRevealPending && typeof window._flushPendingQuestionReveal === 'function'){
				window._flushPendingQuestionReveal();
				return;
			}
			if(window.__welcomeDismissing || ($('#stageWelcomeOverlay').is(':visible') && !$('#stageWelcomeOverlay').data('dismissed'))){
				if(e.repeat || window.__welcomeDismissing) return;
				if(typeof window.dismissWelcomeOverlay === 'function'){
					window.dismissWelcomeOverlay(function(){
						if(typeof window.switchToClassicSoloMode === 'function'){
							window.switchToClassicSoloMode();
						} else if(typeof window.launchSoloGame === 'function'){
							window.launchSoloGame();
						}
					});
				} else if(typeof window.launchSoloGame === 'function'){
					window.launchSoloGame();
				}
				return;
			}
			if(window.GameVariables.IsPlayingFasestFinger == true){
				if(typeof stepFastestFinger === 'function'){
					stepFastestFinger();
				}
				return;
			}
			if(window.GameVariables.IsMoneyTreeShowing == true){
				if(typeof slideOutMoneyTree === 'function'){
					slideOutMoneyTree();
				}
				return;
			}
			if(window.GameVariables.QuestionSequenceCounter == 99){
				if(typeof showToastNotification === 'function'){
					showToastNotification("Game Over! Click [🔄 New Game] to start a brand new game.");
				}
				return;
			}
			if(window.GameVariables.IsInCommercial == true){
				if(typeof hideMillionaireLogo === 'function') hideMillionaireLogo();
				window.GameVariables.IsInCommercial = false;
				if(!window.GameVariables.QuestionInProgress && window.GameVariables.QuestionSequenceCounter == -1){
					window.GameVariables.QuestionSequenceCounter = 0;
				}
			}
			if(window.GameVariables.IsExplainingRules == false && window.GameVariables.IsNameStrapShowing == false && window.GameVariables.IsTotalPrizeMoneyShowing == false){
				if(window.GameVariables.QuestionInProgress && window.GameVariables.stqLifeLineSequenceCounter > 0){
					$(document).trigger($.Event('keydown', { keyCode: 83, fromControlDeck: true }));
					return;
				}
				if(window.GameVariables.QuestionInProgress && window.GameVariables.ataLifeLineSequenceCounter > 0 && window.GameVariables.CurrentTargetAnswer == ""){
					$(document).trigger($.Event('keydown', { keyCode: 65, fromControlDeck: true }));
					return;
				}
				if(window.GameVariables.QuestionInProgress && window.GameVariables.pafLifeLineSequenceCounter > 0 && window.GameVariables.CurrentTargetAnswer == ""){
					$(document).trigger($.Event('keydown', { keyCode: 80, fromControlDeck: true }));
					return;
				}
				if(window.GameVariables.QuestionSequenceCounter == -1){
					if(window.GameVariables.QuestionInProgress){
						if(typeof showToastNotification === 'function'){
							showToastNotification("🎯 Select Answer A, B, C, or D (or press 1-4)!");
						}
						return;
					}
					window.GameVariables.QuestionSequenceCounter = 0;
				}
				if(typeof window.clearSoloAutoAdvance === 'function'){
					window.clearSoloAutoAdvance();
				}
				var isFastSolo = !!(window.GameVariables && window.GameVariables.ClassicFastMode);
				var isAutoSolo = !!(window.GameVariables && window.GameVariables.ClassicAutoPlay);
				var _ps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1;
				var soloRunIdNow = window.GameVariables.SoloRunId;
				if(window.GameVariables.QuestionSequenceCounter == 0){
					if(typeof window.shouldTriggerSuperQuestionBeforeQ6 === 'function' && window.shouldTriggerSuperQuestionBeforeQ6()){
						window.openSuperQuestionMiniGame();
						return;
					}
					var ldLevel = window.GameVariables.QuestionLevel || 1;
					var ldCue = (window.GameVariables.LightsDownSounds && window.GameVariables.LightsDownSounds[ldLevel - 1]) ? window.GameVariables.LightsDownSounds[ldLevel - 1] : "";
					if(ldLevel === 1 && typeof window.presentNextSoloQuestion === 'function'){
						window.presentNextSoloQuestion({ skipLightsDown: true });
						return;
					} else if(ldCue){
						playLightsDownSound();
						if(typeof showToastNotification === 'function'){
							showToastNotification("✨ Lights Down for Question " + ldLevel + "! Press [→] or [Next →] to reveal the question.");
						}
						if(isAutoSolo && typeof window.scheduleSoloAutoAdvance === 'function'){
							window.scheduleSoloAutoAdvance(1, Math.round(1500 * _ps), soloRunIdNow);
						}
					} else if(typeof window.presentNextSoloQuestion === 'function'){
						window.presentNextSoloQuestion({ skipLightsDown: true });
						return;
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 1){
					if(typeof window.presentNextSoloQuestion === 'function'){
						window.presentNextSoloQuestion({ skipLightsDown: true });
						return;
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 2){
					if(window.GameVariables.RevealAllAnswersBeforeStartingTimer == true || isFastSolo){
						$('.answerGroupADiv .letterP, .answerGroupADiv .answerP, .answerGroupADiv .diagonalImg, .answerGroupBDiv .letterP, .answerGroupBDiv .answerP, .answerGroupBDiv .diagonalImg').stop(true, true).css('opacity', 1);
					}
					$('.questionStrapDiv').transition({perspective:4096, 'bottom':'229px'}, Math.round(250 * _ps), 'linear', function(){
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'220px'}, Math.round(375 * _ps), 'linear');
					});
					setTimeout(function(){
						$('.answerGroupADiv').transition({perspective:4096, 'bottom':'0px'}, Math.round(500 * _ps), 'cubic-bezier(0.5, 1.35, 0.5, 1)');
					}, 0);
					setTimeout(function(){
						$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'0px'}, Math.round(500 * _ps), 'cubic-bezier(0.5, 1.25, 0.5, 1)');
					}, Math.round(50 * _ps));
					if(typeof window.triggerOneTimeStrapGlint === 'function'){
						window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
					}
					var _revSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
					if(_revSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode){
						$('.timerStrapDiv').stop(true, true).show().css('opacity', 1).transition({perspective:0, 'bottom':'408px'}, Math.round(250 * _ps), 'linear', function(){
							$('.timerStrapDiv').transition({perspective:4096, 'bottom':'399px'}, Math.round(375 * _ps), 'linear');
						});
					}
					if(typeof playBackgroundSound === 'function'){
						playBackgroundSound();
					}
					if(window.GameVariables.RevealAllAnswersBeforeStartingTimer == true || isFastSolo){
						revealAllAnswersAtOnce();
						if(_revSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode){
							startTimer();
						}
						window.GameVariables.TimerReady = _revSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode;
						window.GameVariables.QuestionSequenceCounter = -1;
						if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
						if(typeof window.syncLifelineAvailabilityPulse === 'function') window.syncLifelineAvailabilityPulse();
						return;
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter <= 6){
					revealAnswersOneByOne();

					if(window.GameVariables.QuestionSequenceCounter == 6){
						var _seqSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
						if(_seqSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode){
							startTimer();
						}
						window.GameVariables.TimerReady = _seqSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode;
						window.GameVariables.QuestionSequenceCounter = -1;
						if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
						if(typeof window.syncLifelineAvailabilityPulse === 'function') window.syncLifelineAvailabilityPulse();
						return;
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 7){
					var runIdStep7 = window.GameVariables.SoloRunId;
					if(window.GameVariables.CurrentCorrectAnswer == window.GameVariables.CurrentTargetAnswer){
						var spEarnedThisQ = (typeof window.completeSuperpowerOnQuestionWin === 'function')
							? window.completeSuperpowerOnQuestionWin()
							: 0;
						showFinalToCorrectAnswerStep1(window.GameVariables.CurrentTargetAnswer.toUpperCase());
						playCorrectAnswerSound();
						window.GameVariables.LastWonQuestionLevel = window.GameVariables.QuestionLevel || 1;
						if(window.GameVariables.IsMoneyTreeShowing && typeof setLevelOnMoneyTree === 'function'){
							setLevelOnMoneyTree((window.GameVariables.LastWonQuestionLevel || 1) + 1);
						}
						if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
							var lvlWin = window.GameVariables.QuestionLevel || 1;
							window.AudienceAudio.playApplause({
								durationMs: lvlWin >= 15 ? 4200 : (lvlWin >= 10 ? 3100 : 2100),
								intensity: lvlWin >= 10 ? 0.92 : 0.74
							});
						}
						if(typeof window.saveGameplaySession === 'function'){
							window.saveGameplaySession(false, false);
						}
						if(window.LifelineUndo && typeof window.LifelineUndo.clear === 'function'){
							window.LifelineUndo.clear();
						}
						if(typeof window.recordStudioAnswerResult === 'function'){
							var winAmtNow = (Array.isArray(window.GameVariables.PrizeAmounts) ? (window.GameVariables.PrizeAmounts[(window.GameVariables.QuestionLevel || 1) - 1] || 0) : 0) + (spEarnedThisQ || 0);
							window.recordStudioAnswerResult(true, winAmtNow);
						}
						var qWinObj = (Array.isArray(window.GameVariables.QuestionsAndAnswers) ? window.GameVariables.QuestionsAndAnswers[(window.GameVariables.QuestionLevel || 1) - 1] : null);
						var qWinExp = qWinObj ? String(qWinObj.Explanation || qWinObj.explanation || '').trim() : '';
						if(qWinExp && typeof window.showStageExplanation === 'function'){
							window.showStageExplanation(qWinExp, { isWrong: false, label: 'Fun Fact' });
						} else if(typeof window.hideStageExplanation === 'function'){
							window.hideStageExplanation();
						}
						$('.timerStrapDiv').transition({perspective:0, 'bottom':'269px'}, 110, 'linear', function(){
							$('.timerStrapDiv').transition({perspective:0, opacity: 0, 'bottom':'269px'}, 0, function(){ $(this).hide(); });
						});
						if(typeof showToastNotification === 'function'){
							if(spEarnedThisQ > 0){
								var spFmt = (typeof window.formatStudioNumber === 'function') ? window.formatStudioNumber(spEarnedThisQ, 'en-US') : new Intl.NumberFormat('en-US').format(spEarnedThisQ);
								showToastNotification("⚡ CORRECT WITH 2X SUPERPOWER! +$" + spFmt + " bonus earned! Press [→] Next.");
							} else {
								showToastNotification(isAutoSolo ? "CORRECT! Showing winnings..." : "✨ CORRECT! Press [→] Next to show winnings.");
							}
						}
						if(isAutoSolo && typeof window.scheduleSoloAutoAdvance === 'function'){
							window.scheduleSoloAutoAdvance(8, Math.round((isFastSolo ? 520 : 1500) * _ps), runIdStep7);
						}
					}
					else if(window.GameVariables.CurrentTargetAnswer != window.GameVariables.CurrentCorrectAnswer){
						if(typeof window.clearActiveSuperpowerOnLossOrExit === 'function'){
							window.clearActiveSuperpowerOnLossOrExit();
						}
						revealNormalToCorrectAnswerStep1(window.GameVariables.CurrentCorrectAnswer.toUpperCase());
						playWrongAnswerSound();
						if(window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function'){
							var lvlLoss = window.GameVariables.QuestionLevel || 1;
							window.AudienceAudio.playGasp({ intensity: lvlLoss >= 10 ? 0.95 : 0.74 });
						}
						$('.timerStrapDiv').transition({perspective:0, 'bottom':'269px'}, 110, 'linear', function(){
							$('.timerStrapDiv').transition({perspective:0, opacity: 0, 'bottom':'269px'}, 0, function(){ $(this).hide(); });
						});

						var finalWonText = reduceAmountWon();
						window.GameVariables.QuestionInProgress = false;
						window.GameVariables.IsWalkingAway = true;
						window.GameVariables.QuestionSequenceCounter = 99;

						if(typeof window.saveGameplaySession === 'function'){
							window.saveGameplaySession(true, false);
						}
						if(window.StudioAnalytics && typeof window.StudioAnalytics.finishSoloRun === 'function'){
							window.StudioAnalytics.finishSoloRun('wrong', finalWonText, 2400);
						}
						if(window.LifelineUndo && typeof window.LifelineUndo.clear === 'function'){
							window.LifelineUndo.clear();
						}
						if(typeof window.recordStudioAnswerResult === 'function'){
							var parsedWonNum = parseFloat(String(finalWonText || '0').replace(/[^0-9.]/g, '')) || 0;
							window.recordStudioAnswerResult(false, parsedWonNum);
						}
						var qLossObj = (Array.isArray(window.GameVariables.QuestionsAndAnswers) ? window.GameVariables.QuestionsAndAnswers[(window.GameVariables.QuestionLevel || 1) - 1] : null);
						var qLossExp = qLossObj ? String(qLossObj.Explanation || qLossObj.explanation || '').trim() : '';
						if(qLossExp && typeof window.showStageExplanation === 'function'){
							window.showStageExplanation(qLossExp, { isWrong: true, label: 'Did You Know?', durationMs: 9500 });
						} else if(typeof window.hideStageExplanation === 'function'){
							window.hideStageExplanation();
						}

						setTimeout(function(){
							if(window.GameVariables.SoloRunId !== runIdStep7 || (window.TournamentEngine && window.TournamentEngine.isActive) || (window.RapidFireEngine && window.RapidFireEngine.isActive) || (window.ShuffleEngine && window.ShuffleEngine.isActive)) return;
							$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-412px'}, 300, 'linear');
							$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-412px'}, 300, 'linear');
							$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-192px'}, 300, 'linear', function(){
								hideQuestionAndAnswerStraps();
								resetAnswerStraps();
							});
							showTotalPrizeMoneyStrap();
							showToastNotification("Game Over! Total Winnings: " + finalWonText + " • Press [🔄 New Game] to restart");
						}, Math.round(1450 * _ps));
					}

					hideLifeLineCentered();

					if(window.GameVariables.IsLevelStrapShowing == true){
						hideLevelStrap();
						window.GameVariables.IsLevelStrapShowing = false;
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 8){
					var maxLevelStep8 = (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length) ? window.GameVariables.PrizeAmounts.length : 15;
					if(window.GameVariables.QuestionLevel == maxLevelStep8){
						if(typeof window.saveGameplaySession === 'function'){
							window.saveGameplaySession(true, false);
						}
						if(window.StudioAnalytics && typeof window.StudioAnalytics.finishSoloRun === 'function'){
							window.StudioAnalytics.finishSoloRun('millionaire', 'Pts 1,000,000', 2200);
						}
						$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-412px'}, isFastSolo ? 240 : 420, 'cubic-bezier(0.32, 0, 0.67, 0)');
						$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-412px'}, isFastSolo ? 240 : 420, 'cubic-bezier(0.32, 0, 0.67, 0)');
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-192px'}, isFastSolo ? 240 : 420, 'cubic-bezier(0.32, 0, 0.67, 0)', function(){
							hideQuestionAndAnswerStraps();
							showMillionaireTitleStrap();
							if(typeof window.triggerMillionaireWinLighting === 'function'){
								window.triggerMillionaireWinLighting();
							}
							showToastNotification("🏆 MILLIONAIRE! YOU WON Pts 1 MILLION! • Press [🔄 New Game] to play again");
						});
					}
					else{
						$('.winStrapDiv').transition({perspective:4096, 'bottom':'145px', 'rotateX':'90deg'}, 0);
						$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-256px'}, Math.round((isFastSolo ? 200 : 340) * _ps), 'cubic-bezier(0.32, 0, 0.67, 0)');
						$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-256px'}, Math.round((isFastSolo ? 200 : 340) * _ps), 'cubic-bezier(0.32, 0, 0.67, 0)');
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'146px', 'rotateX':'-90deg'}, Math.round((isFastSolo ? 110 : 190) * _ps), 'cubic-bezier(0.4, 0, 1, 1)', function(){
							$('.winStrapDiv').transition({perspective:4096, 'bottom':'71px', 'rotateX':'0deg'}, Math.round((isFastSolo ? 180 : 300) * _ps), 'cubic-bezier(0.22, 1, 0.36, 1)', function(){
								hideQuestionAndAnswerStraps();
								resetAnswerStraps();
							});
						});
						showAmountWon();
						if(isAutoSolo && typeof window.scheduleSoloAutoAdvance === 'function'){
							window.scheduleSoloAutoAdvance(9, Math.round((isFastSolo ? 650 : 1600) * _ps), soloRunIdNow);
						}
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 9){
					var maxLevelStep9 = (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length) ? window.GameVariables.PrizeAmounts.length : 15;
					var runIdStep9 = window.GameVariables.SoloRunId;
					if(window.GameVariables.QuestionLevel == maxLevelStep9){
						hideMillionaireTitleStrap();
						if(typeof window.setStudioLightsMilestonePulse === 'function'){
							window.setStudioLightsMilestonePulse(false);
						}
						window.GameVariables.IsWalkingAway = true;
						window.GameVariables.QuestionSequenceCounter = 99;
						window.GameVariables.QuestionInProgress = false;
					}
					else {
						if(typeof window.setStudioLightsMilestonePulse === 'function'){
							window.setStudioLightsMilestonePulse(false);
						}
						window.GameVariables.LastWonQuestionLevel = 0;
						window.GameVariables.QuestionLevel++;
						window.GameVariables.QuestionInProgress = false;
						$('.winStrapDiv').transition({perspective:4096, 'bottom':'-200px'}, Math.round((isFastSolo ? 180 : 320) * _ps), 'cubic-bezier(0.32, 0, 0.67, 0)', function(){
							hideAmountWon();
							if(window.GameVariables && window.GameVariables.SoloRunId === runIdStep9 && !window.GameVariables.QuestionInProgress){
								if(window.GameVariables.IsMoneyTreeShowing && typeof setLevelOnMoneyTree === 'function'){
									setLevelOnMoneyTree(window.GameVariables.QuestionLevel);
								}
							}
						});
						window.__correctAnswerLightingActive = false;
						if(typeof window.updateStudioLighting === 'function'){
							window.updateStudioLighting({ questionLevel: window.GameVariables.QuestionLevel, energyLift: true });
						}
						if(typeof window.checkExpireSuperpowerAfterQ10 === 'function'){
							window.checkExpireSuperpowerAfterQ10();
						}
						var justUnlockedStq = false;
						if(window.GameVariables.QuestionLevel >= window.GameVariables.STQUnlockedLevel && typeof stqLifeLineSlideIn === 'function'){
							if(window.GameVariables.QuestionLevel === window.GameVariables.STQUnlockedLevel && !window.GameVariables.IsSTQLifeLineUsed){
								justUnlockedStq = true;
							}
							stqLifeLineSlideIn();
						}
						if(typeof window.syncLifelineAvailabilityPulse === 'function'){
							window.syncLifelineAvailabilityPulse({ forceStqUnlock: justUnlockedStq });
						}
						window.GameVariables.QuestionSequenceCounter = -1;
						var pendingSuperQ = (typeof window.shouldTriggerSuperQuestionBeforeQ6 === 'function' && window.shouldTriggerSuperQuestionBeforeQ6());
						if(typeof showToastNotification === 'function'){
							if(pendingSuperQ){
								showToastNotification("⚡ Q5 Milestone Reached! Press [→] or [Next →] to play the SUPER QUESTION mini-game.");
							} else if(justUnlockedStq){
								showToastNotification("🔄 Switch the Question is now unlocked for Q" + window.GameVariables.QuestionLevel + "+! Press [→] or [Next →] to continue.");
							} else if(isAutoSolo){
								showToastNotification("Advancing to Question " + window.GameVariables.QuestionLevel + "...");
							} else {
								showToastNotification("✨ Ready for Question " + window.GameVariables.QuestionLevel + "! Press [→] or [Next →] to continue.");
							}
						}
						if(isAutoSolo && !pendingSuperQ && typeof window.scheduleSoloAutoAdvance === 'function'){
							window.scheduleSoloAutoAdvance(0, Math.round((isFastSolo ? 120 : 400) * _ps), runIdStep9);
						}
					}
				}
				else if(window.GameVariables.QuestionSequenceCounter == 10){
					if(typeof window.clearActiveSuperpowerOnLossOrExit === 'function'){
						window.clearActiveSuperpowerOnLossOrExit();
					}
					var runIdTimeUp = window.GameVariables.SoloRunId;
					revealNormalToCorrectAnswerStep1(window.GameVariables.CurrentCorrectAnswer.toUpperCase());
					playWrongAnswerSound();
					if(window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function'){
						window.AudienceAudio.playGasp({ intensity: 0.8 });
					}
					var finalWonTimeUp = reduceAmountWon();
					window.GameVariables.QuestionInProgress = false;
					window.GameVariables.IsWalkingAway = true;
					window.GameVariables.QuestionSequenceCounter = 99;
					if(typeof window.saveGameplaySession === 'function'){
						window.saveGameplaySession(true, false);
					}
					if(window.StudioAnalytics && typeof window.StudioAnalytics.finishSoloRun === 'function'){
						window.StudioAnalytics.finishSoloRun('timeup', finalWonTimeUp, 2400);
					}
					setTimeout(function(){
						if(window.GameVariables.SoloRunId !== runIdTimeUp || (window.TournamentEngine && window.TournamentEngine.isActive) || (window.RapidFireEngine && window.RapidFireEngine.isActive) || (window.ShuffleEngine && window.ShuffleEngine.isActive)) return;
						$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-412px'}, 400, 'linear');
						$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-412px'}, 400, 'linear');
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-290px'}, 400, 'linear', function(){
							hideQuestionAndAnswerStraps();
							resetAnswerStraps();
						});
						showTotalPrizeMoneyStrap();
						showToastNotification("Time's Up! Game Over. Total Winnings: " + finalWonTimeUp);
					}, 1800);
				}

				if(window.GameVariables.QuestionSequenceCounter !== 99){
					window.GameVariables.QuestionSequenceCounter++;
				}
				if((window.GameVariables.QuestionSequenceCounter === 0 || window.GameVariables.QuestionSequenceCounter === 2 || window.GameVariables.QuestionSequenceCounter === 3) && !window.GameVariables.IsSuperQuestionOpen){
					if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
				}
			} else if(window.GameVariables.IsExplainingRules == true){
				window.GameVariables.IsExplainingRules = false;
				if(window.GameVariables.QuestionSequenceCounter == -1){
					window.GameVariables.QuestionSequenceCounter = 0;
				}
			}
		}
		else if(e.keyCode == 40) // key 'down arrow' for total prize money
		{
			if($('#stageWelcomeOverlay').is(':visible')){
				$('#stageWelcomeOverlay').stop(true, true).hide();
			}
			if(window.GameVariables.QuestionInProgress == true){
				if(typeof showToastNotification === 'function'){
					showToastNotification("💰 Finish current question before showing Total Winnings.");
				}
				return;
			}
			if(window.GameVariables.IsMoneyTreeShowing == false && window.GameVariables.IsNameStrapShowing == false){
				var totalPrizeLevels = (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length) ? window.GameVariables.PrizeAmounts.length : 15;
				if(window.GameVariables.QuestionLevel - 1 == totalPrizeLevels){
					window.GameVariables.IsTotalPrizeMoneyShowing == true ? hideMillionaireTitleStrap() : showMillionaireTitleStrap();
				}
				else{
					window.GameVariables.IsTotalPrizeMoneyShowing == true ? hideTotalPrizeMoneyStrap() : showTotalPrizeMoneyStrap();
				}

				window.GameVariables.IsTotalPrizeMoneyShowing = !window.GameVariables.IsTotalPrizeMoneyShowing;

				if(window.GameVariables.IsWalkingAway == true){
					window.GameVariables.QuestionLevel > 10 == true ? startGeneralSound("walk_away_large.mp3") : startGeneralSound("walk_away_small.mp3");
					window.GameVariables.IsWalkingAway = false;
				}
			}
		}
		else if(e.keyCode == 48 || e.keyCode == 96) // key '0' or Numpad 0 to pause and resume the timer (or active PAF 30s clock)
		{
			if(window.GameVariables.QuestionInProgress == true && window.GameVariables.pafLifeLineSequenceCounter >= 2){
				if(window.GameVariables.PAFClockPaused){
					if(typeof pafResumeCountdown === 'function') pafResumeCountdown();
					if(typeof startGeneralSound === 'function') startGeneralSound('/public/assets/aistudio/Clock_Resumed_87916bbd.ogg', false);
					if(typeof showToastNotification === 'function') showToastNotification("▶️ Phone-A-Friend Clock Resumed!");
				} else {
					if(typeof pafPauseCountdown === 'function') pafPauseCountdown();
					if(typeof startGeneralSound === 'function') startGeneralSound('/public/assets/aistudio/ClockStop_bc907229.ogg', false);
					if(typeof showToastNotification === 'function') showToastNotification("⏸️ Phone-A-Friend Clock Paused! Press [0] to Resume or [P] to Hang Up.");
				}
			}
			else if(window.GameVariables.QuestionInProgress == true && ((typeof window.getConfiguredTierTimerSeconds === 'function' ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0)) > 0)){
				if(window.GameVariables.IsSuperpowerActiveOnQuestion){
					if(typeof showToastNotification === 'function') showToastNotification("⚡ Timer is removed while 2x Superpower is active!");
				} else if(window.GameVariables.TimerPaused == false){
					pauseTimer();
					if(typeof startGeneralSound === 'function') startGeneralSound('/public/assets/aistudio/ClockStop_bc907229.ogg', false);
					if(typeof showToastNotification === 'function') showToastNotification("⏸️ Timer Paused");
				} else {
					startTimer();
					if(typeof startGeneralSound === 'function') startGeneralSound('/public/assets/aistudio/Clock_Resumed_87916bbd.ogg', false);
					if(typeof showToastNotification === 'function') showToastNotification("▶️ Timer Resumed");
				}
			} else if(window.GameVariables.QuestionInProgress == true && window.GameVariables.QuestionLevel >= 11){
				if(typeof showToastNotification === 'function'){
					showToastNotification("⏱️ Untimed Championship Round (Q11 – Q15).");
				}
			} else if(typeof showToastNotification === 'function'){
				showToastNotification("⏱️ Start a question first before controlling the timer.");
			}
		}
		else if(e.keyCode == 49 || e.keyCode == 97) // key '1' or Numpad 1 to lock in 'A' as final (or pick A in FFF)
		{
			if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && typeof window.handleFffOptionPick === 'function'){
				window.handleFffOptionPick('A');
			} else {
				lockSoloAnswer('A', 'a', 'AnswerAIsOut');
			}
		}
		else if(e.keyCode == 50 || e.keyCode == 98) // key '2' or Numpad 2 to lock in 'B' as final (or pick B in FFF)
		{
			if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && typeof window.handleFffOptionPick === 'function'){
				window.handleFffOptionPick('B');
			} else {
				lockSoloAnswer('B', 'b', 'AnswerBIsOut');
			}
		}
		else if(e.keyCode == 51 || e.keyCode == 99) // key '3' or Numpad 3 to lock in 'C' as final (or pick C in FFF)
		{
			if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && typeof window.handleFffOptionPick === 'function'){
				window.handleFffOptionPick('C');
			} else {
				lockSoloAnswer('C', 'c', 'AnswerCIsOut');
			}
		}
		else if(e.keyCode == 52 || e.keyCode == 100) // key '4' or Numpad 4 to lock in 'D' as final (or pick D in FFF)
		{
			if(window.GameVariables && window.GameVariables.IsPlayingFasestFinger && typeof window.handleFffOptionPick === 'function'){
				window.handleFffOptionPick('D');
			} else {
				lockSoloAnswer('D', 'd', 'AnswerDIsOut');
			}
		}
		else if(e.keyCode == 65) // key 'a' for ask the audience (host-controlled pacing)
		{
			if(window.GameVariables.IsMoneyTreeShowing == true){
				if(window.GameVariables.IsATALifeLineUsed == false){
					ataPulseLifeLine();
					startGeneralSound("lifeline_3_on.mp3");
				}
			}
			else if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.ataLifeLineSequenceCounter == 0){
					if(window.GameVariables.IsATALifeLineUsed){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚠️ Ask The Audience lifeline already used!");
						}
						return;
					}
					if(window.GameVariables.IsSuperpowerActiveOnQuestion){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⛔ Cannot use Ask The Audience while 2x Superpower is active!");
						}
						return;
					}
					var ataSavedTimer = (typeof window.getTimerRemainingSeconds === 'function') ? window.getTimerRemainingSeconds() : 0;
					window.GameVariables.IsATALifeLineUsed = true;
					if(window.LifelineUndo && typeof window.LifelineUndo.capture === 'function'){
						window.LifelineUndo.capture({ type: 'ata', level: window.GameVariables.QuestionLevel || 1, savedTimerSeconds: ataSavedTimer });
					}
					$('#btnATA').addClass('btn-used');
					$('#btnATA .btn-text').text('Start Vote');
					window.GameVariables.CannotLockInFinalAnswer = false;
					window.GameVariables.FirstTierBackgroundSoundPlaying = false;
					if(window.StudioAnalytics && typeof window.StudioAnalytics.recordLifeline === 'function') window.StudioAnalytics.recordLifeline('Ask Audience');
					if(window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();

					startLifelineActiveSound("ata_start.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
						window.AudienceAudio.playMurmur({ durationMs: 2200, intensity: 0.72, tension: 0.35 });
					}
					setTimeout(stopLongPassiveSound, 200);
					slideInATAGraph();
					window.GameVariables.ataLifeLineSequenceCounter = 1;
					if(typeof window.syncLifelineBorderGlint === 'function'){
						window.syncLifelineBorderGlint();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("📊 Audience Poll Ready! Press [A] or [→] to Start Voting.");
					}
				}
				else if(window.GameVariables.ataLifeLineSequenceCounter == 1){
					generateGraphPercentanges();
					if(typeof window.startATAVotingSimulation === 'function'){
						window.startATAVotingSimulation();
					}
					startLifelinePassiveSound("ata_vote.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
						window.AudienceAudio.playMurmur({ durationMs: 2800, intensity: 0.88, tension: 0.5 });
					}
					setTimeout(stopLifelineActiveSound, 200);
					window.GameVariables.ataLifeLineSequenceCounter = 2;
					$('#btnATA .btn-text').text('Reveal Poll');
					if(typeof showToastNotification === 'function'){
						showToastNotification("🗳️ Audience Voting... Press [A] or [→] when ready to Reveal Results.");
					}
				}
				else if(window.GameVariables.ataLifeLineSequenceCounter == 2){
					var runIdAtAtaReveal = window.GameVariables.SoloRunId;
					revealGraphPercentages();
					startLifelineActiveSound("ata_end.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
						window.AudienceAudio.playApplause({ durationMs: 1800, intensity: 0.62 });
					}
					setTimeout(stopLifelinePassiveSound, 200);
					$('#ataPercentStrapA, #ataPercentStrapB, #ataPercentStrapC, #ataPercentStrapD').parent().transition({perspective:0, opacity:1}, 250, 'linear');
					setTimeout(function(){
						if(window.GameVariables.SoloRunId === runIdAtAtaReveal && window.GameVariables.QuestionInProgress && (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)){
							playBackgroundSound();
						}
					}, 400);
					window.GameVariables.ataLifeLineSequenceCounter = 3;
					$('#btnATA .btn-text').text('Close Poll');
					if(typeof showToastNotification === 'function'){
						showToastNotification("📊 Audience Results Revealed! Press [A] or [→] to Close Graph.");
					}
				}
				else{
					stopLifelinePassiveSound();
					stopLifelineActiveSound();
					slideOutATAGraph();
					window.GameVariables.CannotLockInFinalAnswer = false;
					window.GameVariables.ataLifeLineSequenceCounter = 0;
					$('#btnATA .btn-text').text('ATA');
					if(typeof window.syncLifelineBorderGlint === 'function'){
						window.syncLifelineBorderGlint();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("📊 Audience Poll Closed.");
					}
				}
			}
			else if(typeof showToastNotification === 'function'){
				showToastNotification("📊 Start a question first to Ask The Audience.");
			}
		}
		else if(e.keyCode == 67) // key 'c' for commercial break / resume
		{
			if(window.__welcomeDismissing || ($('#stageWelcomeOverlay').is(':visible') && !$('#stageWelcomeOverlay').data('dismissed'))){
				if(e.repeat || window.__welcomeDismissing) return;
				if(typeof window.dismissWelcomeOverlay === 'function'){
					window.dismissWelcomeOverlay(function(){
						if(typeof window.switchToClassicSoloMode === 'function'){
							window.switchToClassicSoloMode();
						} else if(typeof window.launchSoloGame === 'function'){
							window.launchSoloGame();
						}
					});
				} else if(typeof window.launchSoloGame === 'function'){
					window.launchSoloGame();
				}
				return;
			}
			if(window.GameVariables.IsMoneyTreeShowing == true && typeof slideOutMoneyTree === 'function'){
				slideOutMoneyTree();
			}
			if(window.GameVariables.QuestionInProgress == false){
				if(window.GameVariables.IsInCommercial == true){
					hideMillionaireLogo();
					if(window.GameVariables.GeneralSound){
						try { window.GameVariables.GeneralSound.pause(); } catch(err){}
					}
					if(window.GameVariables.IsFirstQuestionOfGame == false){
						startShortActiveSound("commercial_out.mp3");
					}
					else{
						startShortActiveSound("hello_long.mp3");
					}
					window.GameVariables.IsInCommercial = false;
					if(typeof showToastNotification === 'function'){
						showToastNotification("🎬 Studio Live! Press [→ Next Action] to continue.");
					}
				}
				else{
					showMillionaireLogo();
					window.GameVariables.FirstTierBackgroundSoundPlaying = false;
					setTimeout(stopLongPassiveSound, 250);
					setTimeout(stopLongActiveSound, 250);
					startShortActiveSound("commercial_in.mp3");
					window.GameVariables.IsInCommercial = true;
					if(typeof showToastNotification === 'function'){
						showToastNotification("📺 Commercial Break — press [C Resume] to return.");
					}
				}
			}
			else if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.commericalSequenceCounter == 0){
					pauseTimer();
					hideQuestionAndAnswerStraps();
					$('.currentLevelStrapDiv, .currentCategoryStrapDiv').css('opacity', 0);
					showMillionaireLogo();
					window.GameVariables.FirstTierBackgroundSoundPlaying = false;
					setTimeout(stopLongPassiveSound, 200);
					setTimeout(stopLongActiveSound, 200);
					startShortActiveSound("commercial_in.mp3");
					window.GameVariables.CannotLockInFinalAnswer = true;
					window.GameVariables.commericalSequenceCounter = 1;
					if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
					if(typeof showToastNotification === 'function'){
						showToastNotification("📺 Commercial Break — click [C Resume] to return to question.");
					}
				}
				else{
					hideMillionaireLogo();
					startShortActiveSound("commercial_out.mp3");
					revealQuestionAndAnswerStraps();
					$('.currentLevelStrapDiv, .currentCategoryStrapDiv').css('opacity', 1);
					window.GameVariables.CannotLockInFinalAnswer = false;
					playBackgroundSound();
					var _commSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
					if(_commSecs > 0 && !window.GameVariables.IsSuperpowerActiveOnQuestion && !window.GameVariables.IsNoTimerMode && typeof startTimer === 'function'){
						startTimer();
					}
					window.GameVariables.commericalSequenceCounter = 0;
					if(typeof window.updateSuperpowerHud === 'function') window.updateSuperpowerHud();
					if(typeof showToastNotification === 'function'){
						showToastNotification("🎬 Back Live in the Hot Seat!");
					}
				}
			}
		}
		else if(e.keyCode == 66 || e.keyCode == 86) // key 'b' or 'v' for 2x Superpower Buzzer (Q6-Q10)
		{
			if(typeof window.activateSuperpowerBuzzer === 'function'){
				window.activateSuperpowerBuzzer();
			}
		}
		else if(e.keyCode == 69) // key 'e' for explain rules sound
		{
			if(window.GameVariables.QuestionInProgress == false && window.GameVariables.IsInCommercial == false)
			{
				if(window.GameVariables.QuestionLevel < 8){
					startLongPassiveSound("explain_rules.mp3");
				}
				else{
					startLongPassiveSound("explain_rules_v2.mp3");
				}
			}
		}
		else if(e.keyCode == 70) // key 'f' for fifty-fifty animations
		{
			if(window.GameVariables.IsMoneyTreeShowing == true){
				if(window.GameVariables.IsFFLifeLineUsed == false){
					ffPulseLifeLine();
					startGeneralSound("lifeline_2_on.mp3");
				}
			}
			else if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.IsFFLifeLineUsed){
					if(typeof showToastNotification === 'function'){
						showToastNotification("⚠️ 50:50 lifeline already used!");
					}
					return;
				}
				if(window.GameVariables.IsSuperpowerActiveOnQuestion){
					if(typeof showToastNotification === 'function'){
						showToastNotification("⛔ Cannot use 50:50 while 2x Superpower is active!");
					}
					return;
				}
				if(window.GameVariables.AnswerAIsOut == false && window.GameVariables.AnswerBIsOut == false && window.GameVariables.AnswerCIsOut == false && window.GameVariables.AnswerDIsOut == false){
					var prevFfOut = { A: window.GameVariables.AnswerAIsOut, B: window.GameVariables.AnswerBIsOut, C: window.GameVariables.AnswerCIsOut, D: window.GameVariables.AnswerDIsOut };
					if(ffRemoveTwoWrongAnswers()){
						if(window.LifelineUndo && typeof window.LifelineUndo.capture === 'function'){
							window.LifelineUndo.capture({ type: 'ff', level: window.GameVariables.QuestionLevel || 1, prevOut: prevFfOut });
						}
						startLifelineActiveSound("fifty_fifty.mp3");
						if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
							window.AudienceAudio.playMurmur({ durationMs: 1600, intensity: 0.68, tension: 0.5 });
						}
						if(typeof window.triggerTemporaryLifelineGlint === 'function'){
							window.triggerTemporaryLifelineGlint(2200);
						}
						if(typeof showToastNotification === 'function'){
							showToastNotification("🎯 50:50: Two wrong options eliminated!");
						}
					}
				} else if(typeof showToastNotification === 'function'){
					showToastNotification("⚠️ Two options are already eliminated on this question!");
				}
			}
			else if(typeof showToastNotification === 'function'){
				showToastNotification("🎯 Start a question first to use 50:50.");
			}
		}
		else if(e.keyCode == 76) // key 'l' for life line strap animations
		{
			if(window.GameVariables.QuestionInProgress == true){
				window.GameVariables.IsLifeLineStrapShowing == true ? slideLifeLineStrapOut() : slideLifeLineStrapIn();
				window.GameVariables.IsLifeLineStrapShowing = !window.GameVariables.IsLifeLineStrapShowing;
			}
		}
		else if(e.keyCode == 77) // key 'm' for money level amount strap animations
		{
			if(window.GameVariables.QuestionInProgress == true){
				window.GameVariables.IsLevelStrapShowing == true ? hideLevelStrap() : showLevelStrap();
				window.GameVariables.IsLevelStrapShowing = !window.GameVariables.IsLevelStrapShowing;
			}
		}
		else if(e.keyCode == 78) // key 'n' for name strap animations
		{
			if(window.GameVariables.QuestionInProgress == false && window.GameVariables.IsInCommercial == false && window.GameVariables.IsMoneyTreeShowing == false && window.GameVariables.IsTotalPrizeMoneyShowing == false){
				window.GameVariables.IsNameStrapShowing == true ? hideNameStrap() : showNameStrap();
				window.GameVariables.IsNameStrapShowing = !window.GameVariables.IsNameStrapShowing;
			}
		}
		else if(e.keyCode == 80) // key 'p' for phone a friend (host-controlled pacing)
		{
			if(window.GameVariables.IsMoneyTreeShowing == true){
				if(window.GameVariables.IsPAFLifeLineUsed == false){
					pafPulseLifeLine();
					startGeneralSound("lifeline_1_on.mp3");
				}
			}
			else if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.pafLifeLineSequenceCounter == 0){
					if(window.GameVariables.IsPAFLifeLineUsed){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚠️ Phone-A-Friend lifeline already used!");
						}
						return;
					}
					if(window.GameVariables.IsSuperpowerActiveOnQuestion){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⛔ Cannot use Phone-A-Friend while 2x Superpower is active!");
						}
						return;
					}
					var pafSavedTimer = (typeof window.getTimerRemainingSeconds === 'function') ? window.getTimerRemainingSeconds() : 0;
					window.GameVariables.IsPAFLifeLineUsed = true;
					if(window.LifelineUndo && typeof window.LifelineUndo.capture === 'function'){
						window.LifelineUndo.capture({ type: 'paf', level: window.GameVariables.QuestionLevel || 1, savedTimerSeconds: pafSavedTimer });
					}
					$('#btnPAF').addClass('btn-used');
					$('#btnPAF .btn-text').text('Start 30s');
					pauseTimer();
					startLifelineActiveSound("paf_start.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
						window.AudienceAudio.playMurmur({ durationMs: 1500, intensity: 0.48, tension: 0.3 });
					}
					fadeOutLongPassiveSound(1);
					window.GameVariables.CannotLockInFinalAnswer = false;
					window.GameVariables.FirstTierBackgroundSoundPlaying = false;
					pafRevealClock(false);
					if(window.GameVariables.ShowLifeLineCenteredAnimation == true){
						showJustLifeLineCenteredContainer();
					}
					window.GameVariables.pafLifeLineSequenceCounter = 1;
					if(typeof window.syncLifelineBorderGlint === 'function'){
						window.syncLifelineBorderGlint();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("📞 Friend Connected! Read the question, then press [P] or [→] to Start 30s Clock.");
					}
				}
				else if(window.GameVariables.pafLifeLineSequenceCounter == 1){
					window.GameVariables.pafLifeLineSequenceCounter = 2;
					$('#btnPAF .btn-text').text('End Call');
					if(typeof pafStartCountdown === 'function'){
						pafStartCountdown();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("⏱️ Phone-A-Friend 30s Clock Running! Press [0] to Pause/Resume or [P] to Hang Up.");
					}
				}
				else{
					pafEndClockEarly();
					setTimeout(stopLifelinePassiveSound, 150);
					window.GameVariables.pafLifeLineSequenceCounter = 0;
					window.GameVariables.PAFClockPaused = false;
					window.GameVariables.CannotLockInFinalAnswer = false;
					$('#btnPAF .btn-text').text('PAF');
					if(typeof window.syncLifelineBorderGlint === 'function'){
						window.syncLifelineBorderGlint();
					}
					var _pafResSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
					if(window.GameVariables.QuestionInProgress && _pafResSecs > 0 && !window.GameVariables.IsNoTimerMode && typeof startTimer === 'function'){
						startTimer();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("📞 Phone-A-Friend call ended.");
					}
				}
			}
			else if(typeof showToastNotification === 'function'){
				showToastNotification("📞 Start a question first to use Phone-A-Friend.");
			}
		}
		else if(e.keyCode == 81) // key 'q' for game resume
		{
			if(window.GameVariables.QuestionInProgress == false){
				startLongPassiveSound("game_resume.mp3");
			}
		}
		else if(e.keyCode == 83) // key 's' for switch the question animations
		{
			if(window.GameVariables.IsMoneyTreeShowing == true){
				var stqTreeUnlock = Number(window.GameVariables.STQUnlockedLevel) || 11;
				var stqTreeCur = Number(window.GameVariables.QuestionLevel) || 1;
				if(stqTreeCur < stqTreeUnlock){
					if(typeof showToastNotification === 'function'){
						showToastNotification("🔒 Switch the Question unlocks after Question " + (stqTreeUnlock - 1) + "!");
					}
					return;
				}
				if(stqTreeCur === stqTreeUnlock){
					if(window.GameVariables.LifeLineAnimationCounter == 0){
						setLevelOnMoneyTree(stqTreeUnlock);
					}
					else if(window.GameVariables.LifeLineAnimationCounter == 1){
						stqLifeLineSlideIn();
					}
					else if(window.GameVariables.LifeLineAnimationCounter == 2){
						stqPulseLifeLine();
						startGeneralSound("lifeline_4_on.mp3");
						window.GameVariables.LifeLineAnimationCounter = -1;
					}

					window.GameVariables.LifeLineAnimationCounter++;
				}
				else if(window.GameVariables.IsSTQLifeLineUsed == false) {
					stqPulseLifeLine();
					startGeneralSound("lifeline_4_on.mp3");
				}
			}
			else if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.stqLifeLineSequenceCounter == 0){
					var stqUnlockLvl = Number(window.GameVariables.STQUnlockedLevel) || 11;
					var stqCurLvl = Number(window.GameVariables.QuestionLevel) || 1;
					if(stqCurLvl < stqUnlockLvl){
						if(typeof showToastNotification === 'function'){
							showToastNotification("🔒 Switch the Question unlocks after Question " + (stqUnlockLvl - 1) + "!");
						}
						return;
					}
					if(window.GameVariables.IsSTQLifeLineUsed == true){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚠️ Switch the Question lifeline already used!");
						}
						return;
					}
					if(window.GameVariables.CurrentTargetAnswer != "" || window.GameVariables.QuestionSequenceCounter >= 7){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚠️ Answer already locked in for this question!");
						}
						return;
					}
					if(!window.GameVariables.SwitchQuestionsAndAnswers || window.GameVariables.SwitchQuestionsAndAnswers.length === 0){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⚠️ No replacement question available!");
						}
						return;
					}
					if(window.GameVariables.IsSuperpowerActiveOnQuestion){
						if(typeof showToastNotification === 'function'){
							showToastNotification("⛔ Cannot use Switch the Question while 2x Superpower is active!");
						}
						return;
					}
					var stqSavedTimer = (typeof window.getTimerRemainingSeconds === 'function') ? window.getTimerRemainingSeconds() : 0;
					var stqLvl = window.GameVariables.QuestionLevel || 1;
					var stqPrevQ = (Array.isArray(window.GameVariables.QuestionsAndAnswers) && window.GameVariables.QuestionsAndAnswers[stqLvl - 1]) ? window.GameVariables.QuestionsAndAnswers[stqLvl - 1] : null;
					var stqPrevQueue = Array.isArray(window.GameVariables.SwitchQuestionsAndAnswers) ? window.GameVariables.SwitchQuestionsAndAnswers.slice() : null;
					window.GameVariables.IsSTQLifeLineUsed = true;
					if(window.LifelineUndo && typeof window.LifelineUndo.capture === 'function'){
						window.LifelineUndo.capture({ type: 'stq', level: stqLvl, prevQuestion: stqPrevQ, prevSwitchQueue: stqPrevQueue, savedTimerSeconds: stqSavedTimer, wasSwapped: false });
					}
					$('#btnSTQ').addClass('btn-used');
					if(window.StudioAnalytics && typeof window.StudioAnalytics.recordLifeline === 'function') window.StudioAnalytics.recordLifeline('Switch Question');
					if(window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();
					if(typeof pauseTimer === 'function') pauseTimer();
					showLifeLineCentered('#stqLifeLineCenterImg');
					startGeneralSound("lifeline_4_on.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function'){
						window.AudienceAudio.playMurmur({ durationMs: 1500, intensity: 0.58, tension: 0.4 });
					}
					window.GameVariables.CannotLockInFinalAnswer = true;
					window.GameVariables.stqLifeLineSequenceCounter = 1;
					if(typeof window.syncLifelineBorderGlint === 'function'){
						window.syncLifelineBorderGlint();
					}
					if(typeof showToastNotification === 'function'){
						showToastNotification("🔄 Switch the Question! Press [S] or [→] to reveal the old answer.");
					}
				}
				else if(window.GameVariables.stqLifeLineSequenceCounter == 1){
					revealNormalToCorrectAnswerStep1(window.GameVariables.CurrentCorrectAnswer.toUpperCase());
					window.GameVariables.stqLifeLineSequenceCounter = 2;
					if(typeof showToastNotification === 'function'){
						showToastNotification("✅ Correct answer revealed. Press [S] or [→] to swap out question.");
					}
				}
				else if(window.GameVariables.stqLifeLineSequenceCounter == 2){
					hideLifeLineCentered();
					switchAnimation();
					startLifelinePassiveSound("stq_new_question_flip.mp3");
					if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
						window.AudienceAudio.playApplause({ durationMs: 1600, intensity: 0.58 });
					}
					window.GameVariables.stqLifeLineSequenceCounter = 3;
					if(typeof showToastNotification === 'function'){
						showToastNotification("🔄 Swapping question... Press [S] or [→] to bring in new question.");
					}
				}
				else if(window.GameVariables.stqLifeLineSequenceCounter == 3){
					switchOutToNewQuestion();
					if(window.LifelineUndo && typeof window.LifelineUndo.markStqSwapped === 'function'){
						window.LifelineUndo.markStqSwapped();
					}
					window.GameVariables.stqLifeLineSequenceCounter = 4;
					if(typeof showToastNotification === 'function'){
						showToastNotification("❓ New question ready! Press [S] or [→] to reveal the options.");
					}
				}
				else if(window.GameVariables.stqLifeLineSequenceCounter == 4){
					var stqRunId = window.GameVariables.SoloRunId;
					if(window.GameVariables.RevealAllAnswersBeforeStartingTimer == true){
						$('.answerGroupADiv .letterP, .answerGroupADiv .answerP, .answerGroupADiv .diagonalImg, .answerGroupBDiv .letterP, .answerGroupBDiv .answerP, .answerGroupBDiv .diagonalImg').stop(true, true).css('opacity', 1);
					}
					$('.questionStrapDiv').transition({perspective:4096, 'bottom':'229px'}, 250, 'linear', function(){
						$('.questionStrapDiv').transition({perspective:4096, 'bottom':'220px'}, 375, 'linear');
					});
					setTimeout(function(){
						if(!window.GameVariables || window.GameVariables.SoloRunId !== stqRunId || !window.GameVariables.QuestionInProgress) return;
						$('.answerGroupADiv').transition({perspective:4096, 'bottom':'0px'}, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
					}, 0);
					setTimeout(function(){
						if(!window.GameVariables || window.GameVariables.SoloRunId !== stqRunId || !window.GameVariables.QuestionInProgress) return;
						$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'0px'}, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
					}, 50);
					var _stqSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
					if(_stqSecs > 0 && !window.GameVariables.IsNoTimerMode){
						$('.timerStrapDiv').show().transition({perspective:0, opacity: 1, 'bottom':'408px'}, 250, 'linear', function(){
							$('.timerStrapDiv').transition({perspective:4096, 'bottom':'399px'}, 375, 'linear');
						});
					}
					if(typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
					if(typeof playBackgroundSound === 'function') playBackgroundSound();

					if(window.GameVariables.RevealAllAnswersBeforeStartingTimer == true){
						revealAllAnswersAtOnce();
						if(_stqSecs > 0 && !window.GameVariables.IsNoTimerMode && typeof startTimer === 'function'){
							startTimer();
						}
						window.GameVariables.CannotLockInFinalAnswer = false;
						window.GameVariables.CurrentTargetAnswer = "";
						window.GameVariables.QuestionSequenceCounter = -1;
						window.GameVariables.TimerReady = (_stqSecs > 0 && !window.GameVariables.IsNoTimerMode);
						window.GameVariables.stqLifeLineSequenceCounter = 0;
						if(typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
						if(typeof showToastNotification === 'function'){
							showToastNotification("✨ Question switched! Select Answer A, B, C, or D (or press 1-4).");
						}
					}
					else{
						window.GameVariables.stqLifeLineSequenceCounter = 5;
					}
				}
				else if(window.GameVariables.stqLifeLineSequenceCounter <= 8){
					revealAnswersOneByOne();

					if(window.GameVariables.stqLifeLineSequenceCounter == 8){
						var _stqSeqSecs = (typeof window.getConfiguredTierTimerSeconds === 'function') ? window.getConfiguredTierTimerSeconds(window.GameVariables.QuestionLevel) : (window.GameVariables.QuestionLevel < 11 ? 45 : 0);
						if(_stqSeqSecs > 0 && !window.GameVariables.IsNoTimerMode && typeof startTimer === 'function'){
							startTimer();
						}
						window.GameVariables.CannotLockInFinalAnswer = false;
						window.GameVariables.CurrentTargetAnswer = "";
						window.GameVariables.QuestionSequenceCounter = -1;
						window.GameVariables.TimerReady = (_stqSeqSecs > 0 && !window.GameVariables.IsNoTimerMode);
						window.GameVariables.stqLifeLineSequenceCounter = 0;
						if(typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
						if(typeof showToastNotification === 'function'){
							showToastNotification("✨ Question switched! Select Answer A, B, C, or D (or press 1-4).");
						}
					}
					else{
						window.GameVariables.stqLifeLineSequenceCounter++;
					}
				}
				else{
					// Recovery guard if sequence counter ever exceeded 8
					window.GameVariables.CannotLockInFinalAnswer = false;
					window.GameVariables.QuestionSequenceCounter = -1;
					window.GameVariables.stqLifeLineSequenceCounter = 0;
					if(typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
				}
			}
			else if(typeof showToastNotification === 'function'){
				showToastNotification("🔄 Start a question first to use Switch the Question.");
			}
		}
		else if(e.keyCode == 85) // key 'u' for undo final answer / restart question
		{
			if(window.GameVariables.QuestionSequenceCounter == 7 || window.GameVariables.IsWalkingAway == true){
				undoFinaledAnswer();
				window.GameVariables.LastWonQuestionLevel = 0;
				if(typeof setLevelOnMoneyTree === 'function'){
					setLevelOnMoneyTree(window.GameVariables.QuestionLevel || 1);
				}
				if(typeof window.clearWrongAnswerLighting === 'function'){
					window.clearWrongAnswerLighting();
				}
				if(typeof window.setStudioLightsMilestonePulse === 'function'){
					window.setStudioLightsMilestonePulse(false);
				}
				setTimeout(stopLongActiveSound, 200);
				clearTimeout(window._finalAnswerStopPassiveTimeout);
				window._finalAnswerStopPassiveTimeout = null;
				window.GameVariables.IsWalkingAway = false;
				window.GameVariables.walkAwaySequenceCounter = 0;
				window.GameVariables.QuestionSequenceCounter = -1;
			}

			if(typeof window.setMusicDucking === 'function'){
				window.setMusicDucking(false);
			}
			if(window.GameVariables.QuestionInProgress){
				playBackgroundSound();
			}
		}
		else if(e.keyCode == 87) // key 'w' for walk away
		{
			if(window.GameVariables.QuestionInProgress == true){
				if(window.GameVariables.walkAwaySequenceCounter == 0){
					if(typeof window.setStudioLightsMilestonePulse === 'function'){
						window.setStudioLightsMilestonePulse(false);
					}
					if(typeof window.triggerWalkAwayLighting === 'function'){
						window.triggerWalkAwayLighting();
					}
					pauseTimer();
					fadeOutLongPassiveSound(1);
					if(window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function'){
						window.AudienceAudio.playApplause({ durationMs: 2400, intensity: 0.75 });
					}
					if(window.GameVariables.pafLifeLineSequenceCounter > 0 && typeof pafEndClockEarly === 'function'){
						pafEndClockEarly(true);
					}
					if(window.GameVariables.ataLifeLineSequenceCounter > 0 && typeof slideOutATAGraph === 'function'){
						slideOutATAGraph(window.GameVariables.ataLifeLineSequenceCounter >= 3);
					}
					if(typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
					if(typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
					if(typeof window.syncLifelineBorderGlint === 'function') window.syncLifelineBorderGlint();
					if(typeof window.clearActiveSuperpowerOnLossOrExit === 'function') window.clearActiveSuperpowerOnLossOrExit();
					window.GameVariables.IsWalkingAway = true;
				}
				else if(window.GameVariables.walkAwaySequenceCounter == 1){
					if(window.GameVariables.CurrentTargetAnswer == "" || (window.GameVariables.CurrentTargetAnswer != window.GameVariables.CurrentCorrectAnswer)){
						revealNormalToCorrectAnswerStep1(window.GameVariables.CurrentCorrectAnswer.toUpperCase());
					}
					else if(window.GameVariables.CurrentTargetAnswer == window.GameVariables.CurrentCorrectAnswer){
						showFinalToCorrectAnswerStep1(window.GameVariables.CurrentCorrectAnswer.toUpperCase());
					}

					hideLifeLineCentered();

					if(window.GameVariables.IsLevelStrapShowing == true){
						hideLevelStrap();
						window.GameVariables.IsLevelStrapShowing = false;
					}
				}
				else if(window.GameVariables.walkAwaySequenceCounter == 2){
					var gvWalk = window.GameVariables || {};
					var walkLvl = gvWalk.QuestionLevel || 1;
					var walkAmounts = Array.isArray(gvWalk.PrizeAmounts) ? gvWalk.PrizeAmounts : [];
					var walkBonus = (!gvWalk.IsTenQuestionFormat && gvWalk.SuperpowerEarnedBonus) ? gvWalk.SuperpowerEarnedBonus : 0;
					var walkVal = walkLvl > 1 ? ((walkAmounts[walkLvl - 2] || 0) + walkBonus) : 0;
					var walkText = (typeof window.formatMoneyForLanguage === 'function') ? window.formatMoneyForLanguage(walkVal) : ("Pts " + (typeof window.formatStudioNumber === 'function' ? window.formatStudioNumber(walkVal, 'en-US') : new Intl.NumberFormat('en-US').format(walkVal)));
					$('.totalPrizeMoneyWonDiv').html(walkText);
					$('.winningsP').html(walkText);
					$('.answerGroupBDiv').transition({perspective:4096, 'bottom':'-390px'}, 375, 'linear');
					$('.answerGroupADiv').transition({perspective:4096, 'bottom':'-390px'}, 375, 'linear');
					$('.questionStrapDiv').transition({perspective:4096, 'bottom':'-170px'}, 375, 'linear');
					$('.timerStrapDiv').transition({perspective:0, opacity: 0, 'bottom':'-111px'}, 375, 'linear', function(){
						hideQuestionAndAnswerStraps();
						hideTimer();
						if(typeof showTotalPrizeMoneyStrap === 'function'){
							showTotalPrizeMoneyStrap();
						}
					});
					walkLvl > 10 ? startGeneralSound("walk_away_large.mp3") : startGeneralSound("walk_away_small.mp3");
					window.GameVariables.QuestionInProgress = false;
					window.GameVariables.QuestionSequenceCounter = 99;
					window.GameVariables.walkAwaySequenceCounter = -1;
					if(typeof window.updateSoloHotSeatHud === 'function') window.updateSoloHotSeatHud();
					if(typeof window.saveGameplaySession === 'function'){
						window.saveGameplaySession(true, true);
					}
					if(window.StudioAnalytics && typeof window.StudioAnalytics.finishSoloRun === 'function'){
						window.StudioAnalytics.finishSoloRun('walked', walkText, 1900);
					}
				}

				window.GameVariables.walkAwaySequenceCounter++;
			}
		}
		else if(e.keyCode == 88) // key 'x' to activate / step Fastest Finger First
		{
			if(typeof stepFastestFinger === 'function'){
				stepFastestFinger();
			} else if(typeof activateFastestFinger === 'function'){
				activateFastestFinger();
			}
		}
		});

	// Allow mouse right-click anywhere on stage/viewport to advance/reveal just like Right Arrow (→)
	$(document).on('contextmenu', function(e){
		if($(e.target).closest('input, textarea, button, a, #topAppBar, #hostControlPanel, #stageWelcomeOverlay, .custom-modal-overlay, #rapidFireSummaryOverlay, #tournamentStageCoronation, #superQuestionStageOverlay, #shuffleStageBanner, #shuffleCenterCard, #shuffleSummaryOverlay').length){
			return;
		}
		e.preventDefault();
		$(document).trigger($.Event('keydown', { keyCode: 39, fromControlDeck: true }));
	});
});
