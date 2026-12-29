/**
 * TournamentEngine.js
 * 
 * Interactive On-Stage Tournament Mode for "Who Wants to Be a Millionaire: The Tournament"
 * Plays directly on the iconic TV studio stage with live broadcast HUD, stage question lozenges,
 * answer boxes, reaction timer, knockout cuts, and Hot Seat Finale qualification.
 */

(function() {
  'use strict';

  var AI_CONTESTANTS = [
    { id: 'c1', name: 'Aarav Sharma', location: 'Mumbai', baseSkill: 0.88, speedMin: 2.1, speedMax: 4.5 },
    { id: 'c2', name: 'Priya Patel', location: 'Ahmedabad', baseSkill: 0.84, speedMin: 2.3, speedMax: 4.8 },
    { id: 'c3', name: 'Rohan Mehta', location: 'New Delhi', baseSkill: 0.82, speedMin: 2.5, speedMax: 5.2 },
    { id: 'c4', name: 'Ananya Iyer', location: 'Bengaluru', baseSkill: 0.85, speedMin: 2.0, speedMax: 4.6 },
    { id: 'c5', name: 'Vikram Singh', location: 'Jaipur', baseSkill: 0.78, speedMin: 2.8, speedMax: 5.8 },
    { id: 'c6', name: 'Sneha Rao', location: 'Hyderabad', baseSkill: 0.76, speedMin: 2.9, speedMax: 6.0 },
    { id: 'c7', name: 'Kabir Sen', location: 'Kolkata', baseSkill: 0.79, speedMin: 2.7, speedMax: 5.5 },
    { id: 'c8', name: 'Devika Nair', location: 'Kochi', baseSkill: 0.81, speedMin: 2.4, speedMax: 5.0 },
    { id: 'c9', name: 'Arjun Kapoor', location: 'Chandigarh', baseSkill: 0.72, speedMin: 3.2, speedMax: 6.5 }
  ];

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var TOURNAMENT_TOTAL_QUESTIONS = 10;

  var TOURNAMENT_QUESTIONS = [
    {
      q: "Which desert covering much of northern Chile is recognized as the driest non-polar desert on Earth?",
      a: "Sonoran Desert", b: "Atacama Desert", c: "Mojave Desert", d: "Gobi Desert",
      correct: "b", category: "World Geography"
    },
    {
      q: "Which protein inside human fingernails, hair, and rhinoceros horns provides tough structural protection?",
      a: "Collagen", b: "Keratin", c: "Elastin", d: "Myosin",
      correct: "b", category: "Human Biology"
    },
    {
      q: "Who wrote the gothic adventure novel 'The Count of Monte Cristo' in 1844?",
      a: "Victor Hugo", b: "Alexandre Dumas", c: "Honore de Balzac", d: "Jules Verne",
      correct: "b", category: "Classic Literature"
    },
    {
      q: "What is the exact sum of the interior angles of a regular pentagon?",
      a: "360 degrees", b: "540 degrees", c: "720 degrees", d: "600 degrees",
      correct: "b", category: "Geometry"
    },
    {
      q: "In South Korean tradition, what colorful formal attire featuring a short jacket and full skirt is worn on holidays?",
      a: "Kimono", b: "Hanbok", c: "Ao dai", d: "Dirndl",
      correct: "b", category: "World Culture"
    },
    {
      q: "Which chemical element carries the symbol 'Sn', derived from its Latin name stannum?",
      a: "Antimony", b: "Strontium", c: "Tin", d: "Selenium",
      correct: "c", category: "Chemistry"
    },
    {
      q: "Which massive volcano on Mars is the tallest known planetary mountain in the solar system?",
      a: "Tharsis Tholus", b: "Olympus Mons", c: "Arsia Mons", d: "Elysium Mons",
      correct: "b", category: "Astronomy"
    },
    {
      q: "Which ancient trade metropolis in southern Turkey was famed in antiquity for its Temple of Artemis?",
      a: "Byzantium", b: "Ephesus", c: "Miletus", d: "Tarsus",
      correct: "b", category: "Ancient History"
    },
    {
      q: "Which orchestral percussion instrument uses tuned wooden rosewood bars struck by yarn or rubber mallets?",
      a: "Glockenspiel", b: "Vibraphone", c: "Marimba", d: "Celesta",
      correct: "c", category: "Classical Music"
    },
    {
      q: "Which conservation principle states that the total momentum of an isolated system remains constant over time?",
      a: "Bernoulli's principle", b: "Conservation of momentum", c: "Archimedes' principle", d: "Pascal's principle",
      correct: "b", category: "Physics"
    }
  ];

  var TOURNAMENT_ELIMINATION_CUE = "/public/assets/aistudio/30sec_UK_41885c7f.mp3";
  var FINALE_10Q_Q1_TO_Q5_BEDS = [
    "/public/assets/aistudio/Q1_Music_75d010d1.mp3",
    "/public/assets/aistudio/Q2_Music_447f289a.mp3",
    "/public/assets/aistudio/Q3_Music_03cbdac5.mp3",
    "/public/assets/aistudio/Q4_Music_06a04c09.mp3",
    "/public/assets/aistudio/Q5_Music_784ec1d0.mp3"
  ];
  var FINALE_10Q_Q6_TO_Q10_BEDS = [
    "/public/assets/aistudio/Q6_Music_7b82beac.mp3",
    "/public/assets/aistudio/Q7_Music_55ceb6e4.mp3",
    "/public/assets/aistudio/Q8_Music_a6b6e892.mp3",
    "/public/assets/aistudio/Q9_Music_8f62c081.mp3",
    "/public/assets/aistudio/Q10_Music_197eae2e.mp3"
  ];

  // Elimination Round (Q1-Q10): 30sec UK cue for every question, plays until answer is revealed, Q1-Q5 right answer tune on reveal
  var TOURNAMENT_AUDIO_MAP = [
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q1
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q2
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q3
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q4
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q5
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q6
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q7
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q8
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }, // Q9
    { correct: "q1_to_q4_correct.mp3", lose: "q1_to_q5_lose.mp3" }  // Q10
  ];

  window.TournamentEngine = {
    isActive: false,
    currentQuestionIndex: 0,
    questionStartTime: 0,
    timerInterval: null,
    userAnswered: false,
    waitingForNext: false,
    stageStep: 'idle', // 'question' | 'options' | 'answered' | 'revealed'
    pendingReveal: null,
    activeQuestions: [],
    players: [],
    questionHistory: [],
    rankHistory: [],
    _optTimeouts: [],

    clearOptTimeouts: function() {
      if (this._optTimeouts && this._optTimeouts.length) {
        for (var i = 0; i < this._optTimeouts.length; i++) {
          clearTimeout(this._optTimeouts[i]);
        }
      }
      this._optTimeouts = [];
    },
    
    // Entry point: starts the tournament as a real game on stage
    init: function() {
      this.startTournamentGame();
    },

    startTournamentGame: function(customRoster) {
      if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
        window.RapidFireEngine.exitToSoloMode(false);
      }
      if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
        window.ShuffleEngine.exitToSoloMode(false);
      }
      // Cancel any pending Solo mode async timeouts or fetches
      if (window.GameVariables) {
        window.GameVariables.SoloRunId = (window.GameVariables.SoloRunId || 0) + 1;
        window.GameVariables.QuestionInProgress = false;
        window.GameVariables.IsPlayingFasestFinger = false;
        window.GameVariables.IsInCommercial = false;
        window.GameVariables.IsMoneyTreeShowing = false;
        window.GameVariables.IsTotalPrizeMoneyShowing = false;
        window.GameVariables.IsLogoShowing = false;
        window.GameVariables.QuestionSequenceCounter = -1;
        window.GameVariables.CannotLockInFinalAnswer = false;
        window.GameVariables.CurrentTargetAnswer = "";
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
        clearTimeout(window.GameVariables.ShowWinnerTimeout);
        clearTimeout(window.GameVariables.ScaleTreeTimeout);
        clearTimeout(window.GameVariables.PAFClockTimeout);
      }
      this._tourneyRunId = (this._tourneyRunId || 0) + 1;
      this.userQualifiedForFinale = false;
      clearTimeout(window.__ataVoteTimeout);
      clearTimeout(window.__ataDoneTimeout);

      // Stop all Solo audio channels
      try { if (typeof pauseTimer === 'function') pauseTimer(); } catch (e) {}
      try { if (typeof hideTimer === 'function') hideTimer(); } catch (e) {}
      try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      try { if (typeof stopShortActiveSound === 'function') stopShortActiveSound(); } catch (e) {}
      try { if (typeof stopShortPassiveSound === 'function') stopShortPassiveSound(); } catch (e) {}
      try { if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound(); } catch (e) {}
      try { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); } catch (e) {}
      try {
        if (window.GameVariables && window.GameVariables.GeneralSound) {
          window.GameVariables.GeneralSound.pause();
        }
      } catch (e) {}

      // Close any modal or welcome overlay & clear all Solo stage overlays immediately
      $('#tournamentModal').removeClass('open').hide();
      $('#stageWelcomeOverlay').stop(true, true).hide();
      $('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css('opacity', 0);
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });
      $('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
      $('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');
      $('.fastestFingerContestantsDiv').stop(true, true).css('opacity', 0);
      if (typeof window.hideFffContestantHud === 'function') {
        window.hideFffContestantHud();
      }
      $('.fastestFingerRevealOrderDiv').stop(true, true).css('right', '-760px');
      $('#fastestContestant').stop(true, true).css('opacity', 0);
      $('.contestantNameAndLocationDiv').stop(true, true).css('opacity', 0);
      $('.lifeLinesLeftStrapDiv').stop(true, true).css('opacity', 0);

      if (typeof hideTotalPrizeMoneyStrap === 'function') {
        hideTotalPrizeMoneyStrap();
      }
      if (typeof hideMillionaireTitleStrap === 'function') {
        hideMillionaireTitleStrap();
      }
      if (typeof hideLevelStrap === 'function') {
        hideLevelStrap();
      }
      if (typeof hideLifeLineCentered === 'function') {
        hideLifeLineCentered();
      }

      var gv = window.GameVariables || {};
      var customFull = ((gv.ContestantFirstName || '') + ' ' + (gv.ContestantLastName || '')).trim();
      var hasCustomName = customFull && customFull !== 'Contestant Name';
      var userName = hasCustomName ? (customFull + ' (You)') : 'You (Contestant)';
      if (!hasCustomName && window.MillionaireFeatures && window.MillionaireFeatures.firebase && window.MillionaireFeatures.firebase.user && window.MillionaireFeatures.firebase.user.displayName) {
        userName = window.MillionaireFeatures.firebase.user.displayName + ' (You)';
      }
      var userLoc = (gv.ContestantLocation && gv.ContestantLocation !== 'Location') ? gv.ContestantLocation : 'Studio Hot Seat';

      this.players = [
        { id: 'user', name: userName, location: userLoc, isUser: true, score: 0, totalTime: 0, lastTime: 0, isEliminated: false, lastAnswerCorrect: null }
      ];

      var rosterSource = (Array.isArray(customRoster) && customRoster.length > 0) ? customRoster : AI_CONTESTANTS;
      this.lastRoster = rosterSource.map(function(c) {
        return { id: c.id, name: c.name, location: c.location, baseSkill: c.baseSkill, speedMin: c.speedMin, speedMax: c.speedMax };
      });
      for (var i = 0; i < this.lastRoster.length; i++) {
        var c = this.lastRoster[i];
        this.players.push({
          id: c.id,
          name: c.name,
          location: c.location,
          isUser: false,
          baseSkill: c.baseSkill,
          speedMin: c.speedMin,
          speedMax: c.speedMax,
          score: 0,
          totalTime: 0,
          lastTime: 0,
          isEliminated: false,
          lastAnswerCorrect: null
        });
      }

      this._lastTourneyTpTier = 0;
      $('#tourneyCutRevealBanner').stop(true, true).hide();
      this.currentQuestionIndex = 0;
      this.isActive = true;
      this.waitingForNext = false;
      this.userAnswered = false;
      this.questionHistory = [];
      this.rankHistory = [];

      // Close money tree if visible
      if (typeof slideOutMoneyTree === 'function') {
        slideOutMoneyTree();
      }

      // Hide picture question frame if open
      if (typeof window.hideQuestionImage === 'function') {
        window.hideQuestionImage();
      }

      // Show stage HUD and Banner
      $('#tournamentStageHUD').stop(true, true).fadeIn(250);
      $('#tournamentStageBanner').stop(true, true).fadeIn(250);
      $('#tournamentStageCoronation').hide();

      // Update Host Control Panel & Top Bar UI indicator
      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('tournament');
      $('#btnHostTournament').addClass('active').html('<span class="btn-icon">⚡</span><span class="btn-text">Tournament: ON</span>');
      $('#btnTopTournament').html('<span>⚡ Exit Tournament</span>');

      if (typeof showToastNotification === 'function') {
        showToastNotification("🏆 TOURNAMENT STARTED: Generating brand new progressive questions...");
      }

      this.activeQuestions = [];
      this.stageStep = 'loading';
      $('#tourneyStageBannerQText').html('ELIMINATION ROUND • GENERATING QUESTIONS...');
      $('#tourneyStageFeedback').html('<span style="color:#7dd3fc;">Preparing 10 escalating tournament questions...</span>');
      $('#tourneyStageNextBtn').hide();
      this.updateLeaderboardUI();

      var self = this;
      var runId = this._tourneyRunId;
      var langCode = (typeof window.getPreGameLanguage === 'function')
        ? window.getPreGameLanguage()
        : ((typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : ((window.GameVariables && window.GameVariables.SelectedLanguage) || 'en'));
      if (typeof window.snapshotPreGameLanguage === 'function') {
        window.snapshotPreGameLanguage(langCode);
      }
      this._activeLangCode = langCode;
      if (window.GameVariables) {
        window.GameVariables._loadedQuestionLang = langCode;
      }
      var hasLocalLang = (langCode !== 'en' && typeof window.hasLocalizedQuestionBank === 'function' && window.hasLocalizedQuestionBank(langCode));

      function applyTournamentFallback() {
        if (hasLocalLang && !(window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) && typeof window.getLocalizedQuestionsForMode === 'function') {
          var localTQs = window.getLocalizedQuestionsForMode(langCode, TOURNAMENT_TOTAL_QUESTIONS);
          if (Array.isArray(localTQs) && localTQs.length >= TOURNAMENT_TOTAL_QUESTIONS) {
            self.activeQuestions = localTQs.slice(0, TOURNAMENT_TOTAL_QUESTIONS).map(function(item) {
              return {
                q: (item.question || "").replace(/\\n/g, "<br />"),
                a: item.a || "",
                b: item.b || "",
                c: item.c || "",
                d: item.d || "",
                correct: (item.correct || "a").toLowerCase(),
                category: item.category || "General Knowledge",
                _langCode: langCode,
                en: (item.en && typeof item.en === 'object') ? item.en : null
              };
            });
            self.loadStageQuestion(0);
            return;
          }
        }
        self.activeQuestions = TOURNAMENT_QUESTIONS.slice(0, TOURNAMENT_TOTAL_QUESTIONS);
        self.loadStageQuestion(0);
      }

      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      var excludeRecent = (window.QuestionMemory && typeof window.QuestionMemory.getExcludeList === 'function')
        ? window.QuestionMemory.getExcludeList(80)
        : [];
      $.ajax({
        type: "POST",
        url: "/api/generate-questions?t=" + new Date().getTime(),
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({ mode: "tournament_elimination", format: "10q", difficultyFilter: diffFilter, topic: topicFilter, language: langCode, excludeQuestions: excludeRecent, roundId: Date.now() + "-" + Math.floor(Math.random() * 1e6) }),
        dataType: "json",
        timeout: 35000,
        success: function(data) {
          if (!self.isActive || self._tourneyRunId !== runId) return;
          if (data && data.success !== false && Array.isArray(data.questions) && data.questions.length >= TOURNAMENT_TOTAL_QUESTIONS) {
            var tSource = (window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck())
              ? window.CustomQuestionDeck.mergeWithBaseQuestions(data.questions, TOURNAMENT_TOTAL_QUESTIONS)
              : data.questions;
            if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !(window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck())) {
              window.QuestionMemory.remember(tSource.slice(0, TOURNAMENT_TOTAL_QUESTIONS));
            }
            self.activeQuestions = tSource.slice(0, TOURNAMENT_TOTAL_QUESTIONS).map(function(item) {
              return {
                q: (item.question || "").replace(/\\n/g, "<br />"),
                a: item.a || "",
                b: item.b || "",
                c: item.c || "",
                d: item.d || "",
                correct: (item.correct || "a").toLowerCase(),
                category: item.category || "General Knowledge",
                _langCode: langCode,
                en: (item.en && typeof item.en === 'object') ? item.en : null
              };
            });
            self.loadStageQuestion(0);
          } else {
            applyTournamentFallback();
          }
        },
        error: function() {
          if (!self.isActive || self._tourneyRunId !== runId) return;
          applyTournamentFallback();
        }
      });
    },

    loadStageQuestion: function(index) {
      var qList = (this.activeQuestions && this.activeQuestions.length > 0) ? this.activeQuestions : TOURNAMENT_QUESTIONS;
      var maxQuestions = Math.min(qList.length, TOURNAMENT_TOTAL_QUESTIONS);
      if (index >= maxQuestions) {
        this.finishTournament();
        return;
      }

      this.currentQuestionIndex = index;
      this.userAnswered = false;
      this.waitingForNext = false;
      this.pendingReveal = null;
      this.stageStep = 'question';
      this.clearOptTimeouts();
      clearInterval(this.timerInterval);
      clearTimeout(this._cutBannerTimer);
      this._lastTourneyTpTier = 0;
      $('#tourneyCutRevealBanner').stop(true, true).hide();
      if (typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
      if (typeof window.setStudioLightsMilestonePulse === 'function') window.setStudioLightsMilestonePulse(false);
      var q = qList[index];

      // Hide coronation overlay
      $('#tournamentStageCoronation').hide();

      // Reset stage answer lozenge styling & hide options off-screen first
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
      }
      if (typeof resetAnswerStraps === 'function') {
        resetAnswerStraps();
      }
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
      $('.answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black', 'opacity': 0 });
      $('.letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black', 'opacity': 0 });

      // Position straps off-screen for classic reveal animation (Question first, then Options)
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);

      // Populate stage question & answers
      var resolvedCat = (typeof window.resolveQuestionCategoryTag === 'function')
        ? window.resolveQuestionCategoryTag(q.category, q.q)
        : (q.category || 'General Knowledge');
      q.category = resolvedCat;
      if (typeof window.updateQuestionStrapCategory === 'function') {
        window.updateQuestionStrapCategory(resolvedCat);
      }
      $('.questionTd').html(q.q);
      $('#answerA .answerP').html(q.a);
      $('#answerB .answerP').html(q.b);
      $('#answerC .answerP').html(q.c);
      $('#answerD .answerP').html(q.d);
      if (typeof window.registerActiveQuestionText === 'function') {
        window.registerActiveQuestionText({
          question: q.q, a: q.a, b: q.b, c: q.c, d: q.d,
          category: resolvedCat, sourceLang: q._langCode || 'en',
          en: q.en || null
        });
      }
      if (window.QuestionMedia && typeof window.QuestionMedia.apply === 'function') {
        window.QuestionMedia.apply(q);
      }
      if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !q.isCustomImported) {
        window.QuestionMemory.remember(q.q);
      }
      var activeLangT = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : (q._langCode || 'en');
      if (activeLangT !== (q._langCode || 'en') && typeof window.applyLiveLozengeLanguage === 'function') {
        window.applyLiveLozengeLanguage(activeLangT, { silent: true });
      }
      if (typeof window.fitLozengeTextForLanguage === 'function') {
        window.fitLozengeTextForLanguage();
      }

      // Animate ONLY the Question Strap onto stage first
      if (typeof revealQuestionAndAnswerStraps === 'function') {
        revealQuestionAndAnswerStraps();
      } else {
        $('.questionStrapDiv, .answerStrapDiv').css('opacity', 1);
      }
      $('.questionStrapDiv').transition({ perspective: 4096, bottom: '62px' }, 700, 'cubic-bezier(0.5, 2, 0.5, 1)');

      // Update stage tournament banner & let user control when to reveal options
      $('#tourneyStageBannerQText').html('Q' + (index + 1) + '/' + TOURNAMENT_TOTAL_QUESTIONS + ' • ' + escHtml(q.category.toUpperCase()));
      $('#tourneyStageFeedback').html('<span style="color:#7dd3fc;">Press → for Options</span>');
      $('#tourneyStageNextBtn').show().text('Reveal Options →');
      $('#tourneyStageTimerDisplay').text('0.00s');
      $('#tourneyStageBannerTimer').text('0.00s');

      // Ensure solo timer remains hidden during Tournament questions
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();

      if (typeof startLongPassiveSound === 'function') {
        var curSrc = (window.GameVariables && window.GameVariables.LongPassiveSound && window.GameVariables.LongPassiveSound.src) || '';
        var isPlayingCue = curSrc.indexOf('30sec_UK_41885c7f.mp3') !== -1 && window.GameVariables.LongPassiveSound && !window.GameVariables.LongPassiveSound.paused;
        if (!isPlayingCue) {
          startLongPassiveSound(TOURNAMENT_ELIMINATION_CUE, true);
        }
      }

      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting();
      }
      this.updateLeaderboardUI();
    },

    revealStageOptions: function() {
      if (!this.isActive || this.stageStep !== 'question') return;
      this.stageStep = 'options';
      this.clearOptTimeouts();
      var runId = this._tourneyRunId;
      var self = this;

      // Classic broadcast animation: slide Question up, then slide Answer Groups A & B in
      $('.questionStrapDiv').transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function() {
        $('.questionStrapDiv').transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
      });
      this._optTimeouts.push(setTimeout(function() {
        if (!self.isActive || self._tourneyRunId !== runId) return;
        $('.answerGroupADiv').transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
      }, 0));
      this._optTimeouts.push(setTimeout(function() {
        if (!self.isActive || self._tourneyRunId !== runId) return;
        $('.answerGroupBDiv').transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
      }, 80));

      if (typeof revealAllAnswersAtOnce === 'function') {
        revealAllAnswersAtOnce();
      } else {
        $('.answerP, .letterP, .diagonalImg').css('opacity', 1);
      }
      if (typeof window.triggerOneTimeStrapGlint === 'function') {
        window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
      }

      $('#tourneyStageFeedback').html('<span style="color:#cbd5e1;">Select A–D (1–4)</span>');
      $('#tourneyStageNextBtn').hide();

      // Start reaction timer once options are revealed
      this.questionStartTime = Date.now();
      this._lastTourneyTpTier = 0;
      var $t1 = $('#tourneyStageTimerDisplay');
      var $t2 = $('#tourneyStageBannerTimer');
      var tickMs = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) ? 100 : 50;
      clearInterval(this.timerInterval);
      if (typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(true);
      this.timerInterval = setInterval(function() {
        if (document.hidden) return;
        var elapsedSec = (Date.now() - self.questionStartTime) / 1000;
        var elapsed = elapsedSec.toFixed(2) + 's';
        $t1.text(elapsed);
        $t2.text(elapsed);
        var tpTier = elapsedSec >= 10 ? 2 : (elapsedSec >= 6 ? 1 : 0);
        if (tpTier !== self._lastTourneyTpTier) {
          self._lastTourneyTpTier = tpTier;
          if (typeof window.updateStudioLighting === 'function') {
            window.updateStudioLighting({
              timerUrgent: tpTier === 2,
              timerPressure: tpTier === 2 ? 1 : (tpTier === 1 ? 0.55 : 0)
            });
          }
        }
      }, tickMs);
    },

    handleStageAnswer: function(optLetter) {
      if (!this.isActive || this.userAnswered) return;
      if (this.stageStep === 'question') {
        if (typeof showToastNotification === 'function') {
          showToastNotification("👉 Reveal the options first (press → or click Reveal Options)!");
        }
        return;
      }
      this.userAnswered = true;
      this.stageStep = 'answered';
      clearInterval(this.timerInterval);
      this._lastTourneyTpTier = 0;
      if (typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ timerUrgent: false, timerPressure: 0 });
      }

      var opt = (optLetter || '').toLowerCase();
      var optUpper = opt.toUpperCase();
      var elapsed = parseFloat(((Date.now() - this.questionStartTime) / 1000).toFixed(2));
      $('#tourneyStageTimerDisplay').text(elapsed.toFixed(2) + 's');
      $('#tourneyStageBannerTimer').text(elapsed.toFixed(2) + 's');

      var qList = (this.activeQuestions && this.activeQuestions.length > 0) ? this.activeQuestions : TOURNAMENT_QUESTIONS;
      var q = qList[this.currentQuestionIndex];
      var isCorrect = (opt === q.correct.toLowerCase());

      // Lock in answer on stage lozenge (1s Diamond Flash + Swooping Orange Highlight) — keep Elimination cue playing until answer is revealed
      if (typeof window.triggerAnswerLockAnimation === 'function') {
        window.triggerAnswerLockAnimation(optUpper);
      } else {
        $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
      }

      // Stash snapshot so Undo Lock [Z] cleanly restores scores before reveal
      var user = this.players.find(function(p) { return p.isUser; });
      var aiSnapshot = [];
      for (var sIdx = 0; sIdx < this.players.length; sIdx++) {
        var sp = this.players[sIdx];
        if (!sp.isUser && !sp.isEliminated) {
          aiSnapshot.push({ idx: sIdx, score: sp.score, lastTime: sp.lastTime, totalTime: sp.totalTime, lastAnswerCorrect: sp.lastAnswerCorrect });
        }
      }
      this._undoSnapshot = {
        userScore: user.score,
        userLastTime: user.lastTime,
        userTotalTime: user.totalTime,
        userLastCorrect: user.lastAnswerCorrect,
        aiStates: aiSnapshot
      };

      // Update User stats
      user.lastTime = elapsed;
      user.totalTime = parseFloat((user.totalTime + elapsed).toFixed(2));
      user.lastAnswerCorrect = isCorrect;
      var earnedPts = 0;
      if (isCorrect) {
        var speedBonus = Math.max(10, Math.round(100 - (elapsed * 10)));
        earnedPts = 100 + speedBonus;
        user.score += earnedPts;
      }

      // Simulate AI Contestant answers
      for (var i = 0; i < this.players.length; i++) {
        var p = this.players[i];
        if (p.isUser || p.isEliminated) continue;

        var aiCorrect = Math.random() < p.baseSkill;
        var randSpeed = parseFloat((p.speedMin + Math.random() * (p.speedMax - p.speedMin)).toFixed(2));
        p.lastTime = randSpeed;
        p.totalTime = parseFloat((p.totalTime + randSpeed).toFixed(2));
        p.lastAnswerCorrect = aiCorrect;
        if (aiCorrect) {
          var aiBonus = Math.max(10, Math.round(100 - (randSpeed * 10)));
          p.score += (100 + aiBonus);
        }
      }

      // Wait for user to manually trigger the answer reveal via controls (scaled TV suspense beat)
      var _tps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1.0;
      this.pendingReveal = { optUpper: optUpper, isCorrect: isCorrect, q: q, elapsed: elapsed, earnedPts: earnedPts };
      if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
        window.AudienceAudio.playMurmur({ durationMs: Math.round(1900 * Math.max(0.6, _tps)), intensity: 0.68, tension: 0.56 });
      }
      $('#tourneyStageFeedback').html('<span style="color:#fbbf24;font-weight:700;">🔒 Final Answer (' + optUpper + ') — build suspense, then → Reveal</span>');
      $('#tourneyStageNextBtn').show().text('Reveal Answer →');
    },

    revealStageAnswerResult: function(optUpper, isCorrect, q, elapsed) {
      if (typeof window.clearAnswerLockAnimation === 'function') {
        window.clearAnswerLockAnimation(true);
      }
      this.stageStep = 'revealed';
      this.pendingReveal = null;
      this._undoSnapshot = null;
      var correctUpper = q.correct.toUpperCase();
      var audioSpecRes = TOURNAMENT_AUDIO_MAP[this.currentQuestionIndex] || TOURNAMENT_AUDIO_MAP[0];

      if (typeof stopLongActiveSound === 'function') {
        stopLongActiveSound();
      }
      if (typeof stopLongPassiveSound === 'function') {
        stopLongPassiveSound();
      }
      if (typeof stopShortActiveSound === 'function') {
        stopShortActiveSound();
      }

      if (isCorrect) {
        // Flash answer green (correct); play right answer cue in Round 2 (Q6-Q10)
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(optUpper);
        } else {
          $('#answer' + optUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }
        if (audioSpecRes.correct && typeof startGeneralSound === 'function') {
          startGeneralSound(audioSpecRes.correct, false);
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 2200, intensity: 0.78 });
        }
        if ((this.currentQuestionIndex === 4 || this.currentQuestionIndex === 9) && typeof window.setStudioLightsMilestonePulse === 'function') {
          window.setStudioLightsMilestonePulse(true);
        }
        if (typeof window.triggerCorrectAnswerLighting === 'function') {
          window.triggerCorrectAnswerLighting({
            isMilestone: (this.currentQuestionIndex === 4 || this.currentQuestionIndex === 9),
            durationMs: 2100
          });
        }
        $('#tourneyStageFeedback').html('<span style="color:#10b981;font-weight:700;">✓ CORRECT (' + elapsed.toFixed(2) + 's)</span>');
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(true, 0);
        }
      } else {
        // Flash correct answer green, keep user wrong answer highlighted
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        if (typeof revealNormalToCorrectAnswerStep1 === 'function') {
          revealNormalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        }
        if (typeof startGeneralSound === 'function') {
          startGeneralSound(audioSpecRes.lose || "q1_to_q5_lose.mp3", false);
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.76 });
        }
        $('#tourneyStageFeedback').html('<span style="color:#ef4444;font-weight:700;">✕ WRONG · Answer: (' + correctUpper + ')</span>');
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(false, 0);
        }
      }
      var tFact = q && (q.explanation || q.Explanation) ? String(q.explanation || q.Explanation).trim() : '';
      if (tFact && typeof window.showStageExplanation === 'function') {
        window.showStageExplanation(tFact, { isWrong: !isCorrect, label: isCorrect ? 'Fun Fact' : 'Did You Know?', durationMs: 7000 });
      }

      // Check Knockout Cuts
      var cutNotice = '';
      var cutLabel = null;
      if (this.currentQuestionIndex === 4) { // End of Q5 (First cut)
        var cut1Names = this.performEliminationCut(3, "KNOCKOUT CUT #1 (After Question 5): Bottom 3 contestants are eliminated!");
        this.showCutRevealBanner(1, cut1Names);
        cutNotice = ' <span style="color:#f87171;font-weight:700;">• 🚨 CUT 1: Bottom 3 out!</span>';
        cutLabel = 'CUT #1';
      } else if (this.currentQuestionIndex === (TOURNAMENT_TOTAL_QUESTIONS - 1)) { // End of Q10 (Second cut)
        var cut2Names = this.performEliminationCut(3, "KNOCKOUT CUT #2 (After Question 10): Another 3 contestants eliminated!");
        this.showCutRevealBanner(2, cut2Names);
        cutNotice = ' <span style="color:#facc15;font-weight:700;">• ⚡ FINAL CUT: Top 4 qualify!</span>';
        cutLabel = 'FINAL CUT';
      }

      // Record question recap & rank trajectory
      var sortedNow = this.getSortedPlayers();
      var userRankNow = 1;
      for (var ri = 0; ri < sortedNow.length; ri++) {
        if (sortedNow[ri].isUser) { userRankNow = ri + 1; break; }
      }
      var lastEarned = (this.pendingReveal && typeof this.pendingReveal.earnedPts === 'number')
        ? this.pendingReveal.earnedPts
        : (isCorrect ? Math.max(110, 100 + Math.round(100 - (elapsed * 10))) : 0);
      this.rankHistory.push(userRankNow);
      this.questionHistory.push({
        qNum: this.currentQuestionIndex + 1,
        category: (q && q.category) ? q.category : 'General',
        userAnswer: optUpper,
        correctAnswer: correctUpper,
        isCorrect: !!isCorrect,
        timeSec: Number(elapsed) || 0,
        pointsEarned: isCorrect ? lastEarned : 0,
        userRank: userRankNow,
        cutEvent: cutLabel
      });

      if (cutNotice) {
        $('#tourneyStageFeedback').append(cutNotice);
      }

      this.updateLeaderboardUI();
      this.waitingForNext = true;

      // Show on-stage next button
      if (this.currentQuestionIndex < (TOURNAMENT_TOTAL_QUESTIONS - 1)) {
        $('#tourneyStageNextBtn').show().text('Next Question (Q' + (this.currentQuestionIndex + 2) + ') →');
      } else {
        $('#tourneyStageNextBtn').show().text('Crown Champion 🏆 →');
      }
    },

    advanceStageStep: function() {
      if (!this.isActive) return;
      if (this.stageStep === 'question') {
        this.revealStageOptions();
      } else if (this.stageStep === 'answered' && this.pendingReveal) {
        var r = this.pendingReveal;
        this.revealStageAnswerResult(r.optUpper, r.isCorrect, r.q, r.elapsed);
      } else if (this.stageStep === 'revealed' || this.waitingForNext) {
        this.loadStageQuestion(this.currentQuestionIndex + 1);
      } else if (this.stageStep === 'options' && typeof showToastNotification === 'function') {
        showToastNotification("⏳ Choose Answer A, B, C, or D (or press 1-4) first!");
      }
    },

    getSortedPlayers: function() {
      return this.players.slice().sort(function(a, b) {
        if (a.isEliminated !== b.isEliminated) {
          return a.isEliminated ? 1 : -1;
        }
        if (b.score !== a.score) return b.score - a.score;
        return a.totalTime - b.totalTime;
      });
    },

    renderEliminationChart: function() {
      var $chart = $('#tourneyElimChart');
      if (!$chart.length) return;
      var activeCount = this.players.filter(function(p) { return !p.isEliminated; }).length;
      var nextCut = (this.currentQuestionIndex < 5) ? 'Cut #1 after Q5 (-3)' : 'Final Cut after Q10 (Top 4)';
      var sortedNow = this.getSortedPlayers();
      var cutTargetRank = (this.currentQuestionIndex < 5 && activeCount > 7) ? 7 : 4;
      var userIdx = -1;
      var userPlayer = null;
      for (var ui = 0; ui < sortedNow.length; ui++) {
        if (sortedNow[ui].isUser) { userIdx = ui; userPlayer = sortedNow[ui]; break; }
      }
      var gapBadgeHtml = '';
      if (userPlayer && sortedNow.length >= cutTargetRank) {
        if (userPlayer.isEliminated) {
          gapBadgeHtml = '<div class="tourney-cut-gap is-out">ELIMINATED — PLAYING FOR FINAL RANK</div>';
        } else {
          var isSafe = (userIdx + 1) <= cutTargetRank;
          var refPlayer = isSafe ? sortedNow[cutTargetRank] : sortedNow[cutTargetRank - 1];
          if (refPlayer) {
            var diff = Math.abs((userPlayer.score || 0) - (refPlayer.score || 0));
            gapBadgeHtml = isSafe
              ? '<div class="tourney-cut-gap is-safe">SAFE #' + (userIdx + 1) + ' · +' + diff + ' pts above Top ' + cutTargetRank + ' cut</div>'
              : '<div class="tourney-cut-gap is-risk">AT RISK #' + (userIdx + 1) + ' · Need +' + (diff === 0 ? 'faster time' : (diff + ' pts')) + ' for Top ' + cutTargetRank + '</div>';
          }
        }
      }
      var nodesHtml = '';
      for (var qi = 1; qi <= TOURNAMENT_TOTAL_QUESTIONS; qi++) {
        var hist = this.questionHistory[qi - 1];
        var cls = 'tourney-qnode';
        if (hist) {
          cls += hist.isCorrect ? ' is-correct' : ' is-wrong';
        } else if (qi === this.currentQuestionIndex + 1 && this.stageStep !== 'idle') {
          cls += ' is-current';
        }
        if (qi === 5 || qi === TOURNAMENT_TOTAL_QUESTIONS) {
          cls += ' is-cut-marker';
        }
        var titleText = 'Q' + qi + (hist ? (' • ' + (hist.isCorrect ? 'Correct' : 'Wrong') + ' • ' + hist.timeSec.toFixed(2) + 's') : (qi === 5 ? ' • Knockout Cut #1' : (qi === 10 ? ' • Final Cut' : '')));
        nodesHtml += '<div class="' + cls + '" title="' + escHtml(titleText) + '">' +
          '<span>' + qi + '</span>' +
          ((qi === 5 || qi === 10) ? '<i class="tourney-cut-pip"></i>' : '') +
        '</div>';
      }
      $chart.html(
        '<div class="tourney-elim-meta">' +
          '<span><strong>' + activeCount + '</strong>/10 IN</span>' +
          '<span style="color:#fda4af;">' + escHtml(nextCut) + '</span>' +
        '</div>' +
        gapBadgeHtml +
        '<div class="tourney-qtrack">' + nodesHtml + '</div>'
      );
    },

    renderRoundRecap: function(winner) {
      var $recap = $('#tourneyRoundRecap');
      if (!$recap.length) return;
      var user = this.players.find(function(p) { return p.isUser; }) || { score: 0, totalTime: 0 };
      var sortedAll = this.getSortedPlayers();
      var finalRank = 1;
      for (var r = 0; r < sortedAll.length; r++) {
        if (sortedAll[r].isUser) { finalRank = r + 1; break; }
      }
      var correctCount = this.questionHistory.filter(function(h) { return h.isCorrect; }).length;
      var avgSpeed = this.questionHistory.length
        ? (this.questionHistory.reduce(function(sum, h) { return sum + h.timeSec; }, 0) / this.questionHistory.length)
        : 0;

      // Build clean SVG Rank Trajectory Sparkline (Q1-Q10, rank 1 at top -> rank 10 at bottom)
      var pts = this.rankHistory.length ? this.rankHistory : [finalRank];
      var w = 320, h = 58, padX = 16, padY = 8;
      var coords = pts.map(function(rank, idx) {
        var x = pts.length === 1 ? w / 2 : padX + (idx / (TOURNAMENT_TOTAL_QUESTIONS - 1)) * (w - padX * 2);
        var y = padY + ((Math.max(1, Math.min(10, rank)) - 1) / 9) * (h - padY * 2);
        return { x: x.toFixed(1), y: y.toFixed(1), rank: rank, q: idx + 1 };
      });
      var pathD = coords.map(function(c, i) { return (i === 0 ? 'M' : 'L') + c.x + ' ' + c.y; }).join(' ');
      var cut5X = (padX + (4 / 9) * (w - padX * 2)).toFixed(1);
      var cut10X = (padX + (w - padX * 2)).toFixed(1);
      var dots = coords.map(function(c) {
        var color = (c.rank <= 4) ? '#fbbf24' : (c.rank <= 7 ? '#38bdf8' : '#f87171');
        return '<circle cx="' + c.x + '" cy="' + c.y + '" r="3.2" fill="' + color + '" stroke="#0f172a" stroke-width="1"><title>Q' + c.q + ': #' + c.rank + '</title></circle>';
      }).join('');

      var cardsHtml = '';
      for (var i = 0; i < this.questionHistory.length; i++) {
        var item = this.questionHistory[i];
        var shortCat = item.category.length > 10 ? item.category.slice(0, 10) + '…' : item.category;
        cardsHtml += '<div class="tourney-recap-chip ' + (item.isCorrect ? 'is-ok' : 'is-bad') + '" title="Q' + item.qNum + ' ' + escHtml(item.category) + ' • Your: ' + escHtml(item.userAnswer) + ' / Key: ' + escHtml(item.correctAnswer) + '">' +
          '<div class="rc-top"><strong>Q' + item.qNum + '</strong><span>' + (item.isCorrect ? '✓' : '✗') + '</span></div>' +
          '<div class="rc-cat">' + escHtml(shortCat) + '</div>' +
          '<div class="rc-bot">' + item.timeSec.toFixed(1) + 's · +' + item.pointsEarned + '</div>' +
        '</div>';
      }

      $recap.html(
        '<div class="tourney-recap-kpis">' +
          '<div class="rc-kpi"><span>Final Rank</span><strong>#' + finalRank + '</strong></div>' +
          '<div class="rc-kpi"><span>Accuracy</span><strong>' + correctCount + '/' + TOURNAMENT_TOTAL_QUESTIONS + '</strong></div>' +
          '<div class="rc-kpi"><span>Avg Speed</span><strong>' + avgSpeed.toFixed(2) + 's</strong></div>' +
          '<div class="rc-kpi"><span>Total Score</span><strong>' + user.score + ' pts</strong></div>' +
        '</div>' +
        '<div class="tourney-recap-spark">' +
          '<div class="rc-spark-label"><span>Rank Trajectory (Q1–Q10)</span><span>Cut #1 at Q5 · Top 4 Qualify</span></div>' +
          '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="58" aria-label="Rank trajectory chart">' +
            '<line x1="' + padX + '" y1="' + (padY + (3 / 9) * (h - padY * 2)).toFixed(1) + '" x2="' + (w - padX) + '" y2="' + (padY + (3 / 9) * (h - padY * 2)).toFixed(1) + '" stroke="rgba(251,191,36,0.28)" stroke-dasharray="3 3" />' +
            '<line x1="' + cut5X + '" y1="4" x2="' + cut5X + '" y2="' + (h - 4) + '" stroke="rgba(248,113,113,0.45)" stroke-dasharray="2 3" />' +
            '<line x1="' + cut10X + '" y1="4" x2="' + cut10X + '" y2="' + (h - 4) + '" stroke="rgba(251,191,36,0.45)" stroke-dasharray="2 3" />' +
            '<path d="' + pathD + '" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />' +
            dots +
          '</svg>' +
        '</div>' +
        (cardsHtml ? '<div class="tourney-recap-grid">' + cardsHtml + '</div>' : '')
      );
    },

    performEliminationCut: function(countToEliminate, message) {
      var active = this.players.filter(function(p) { return !p.isEliminated; });
      active.sort(function(a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.totalTime - b.totalTime;
      });

      var eliminatedList = active.slice(active.length - countToEliminate);
      for (var i = 0; i < eliminatedList.length; i++) {
        eliminatedList[i].isEliminated = true;
      }

      if (typeof showToastNotification === 'function') {
        showToastNotification(message);
      }
      return eliminatedList;
    },

    showCutRevealBanner: function(cutNum, eliminatedList) {
      var $banner = $('#tourneyCutRevealBanner');
      if (!$banner.length) return;
      var userEliminated = eliminatedList.some(function(p) { return p.isUser; });
      var userPlayer = this.players.find(function(p) { return p.isUser; });
      var isUserOutOverall = !!(userPlayer && userPlayer.isEliminated);
      var title = cutNum === 1 ? 'KNOCKOUT CUT #1 — AFTER Q5' : 'FINAL CUT — TOP 4 LOCKED IN';
      var statusText = cutNum === 1
        ? (userEliminated ? 'YOU WERE ELIMINATED AT CUT #1' : 'YOU SURVIVED CUT #1! (7 REMAIN)')
        : (isUserOutOverall ? 'MISSED THE TOP 4 FINALE' : 'QUALIFIED FOR THE 10-QUESTION FINALE!');
      var namesHtml = (eliminatedList || []).map(function(p) {
        return '<span class="cut-out-name' + (p.isUser ? ' is-user' : '') + '">' + escHtml(p.name) + ' (' + (p.score || 0) + ' pts)</span>';
      }).join('');
      $banner.removeClass('is-safe is-out').addClass(isUserOutOverall ? 'is-out' : 'is-safe').html(
        '<div class="cut-banner-kicker">' + escHtml(title) + '</div>' +
        '<div class="cut-banner-status">' + escHtml(statusText) + '</div>' +
        '<div class="cut-banner-out-label">ELIMINATED THIS CUT:</div>' +
        '<div class="cut-banner-names">' + namesHtml + '</div>' +
        '<button type="button" class="cut-banner-dismiss" onclick="$(\'#tourneyCutRevealBanner\').fadeOut(180);">Continue →</button>'
      ).stop(true, true).fadeIn(240);

      if (userEliminated && cutNum === 1) {
        if (typeof window.triggerWrongAnswerLighting === 'function') window.triggerWrongAnswerLighting();
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.8 });
        }
      } else if (!isUserOutOverall && typeof window.triggerCorrectAnswerLighting === 'function') {
        window.triggerCorrectAnswerLighting({ isMilestone: true, durationMs: 2600 });
      }
      clearTimeout(this._cutBannerTimer);
      var self = this;
      this._cutBannerTimer = setTimeout(function() {
        if (self.isActive) $('#tourneyCutRevealBanner').fadeOut(280);
      }, 6500);
    },

    rematchSameRoster: function() {
      var roster = (this.lastRoster && this.lastRoster.length > 0) ? this.lastRoster.slice() : null;
      this.startTournamentGame(roster);
      if (typeof showToastNotification === 'function') {
        showToastNotification('⚔ REMATCH! Same 9 rivals, brand new questions!');
      }
    },

    updateLeaderboardUI: function() {
      this.renderEliminationChart();
      var sorted = this.getSortedPlayers();
      var maxScore = sorted.length ? Math.max(100, sorted[0].score || 0) : 100;
      var activePlayersCount = sorted.filter(function(p) { return !p.isEliminated; }).length;
      var dangerThresholdIdx = (this.currentQuestionIndex < 5 && activePlayersCount > 7) ? 7 : ((activePlayersCount > 4) ? 4 : -1);

      var $tbody = $('#tourneyStageLeaderboardBody');
      $tbody.empty();

      for (var i = 0; i < sorted.length; i++) {
        var p = sorted[i];
        var rankStr = (i + 1);
        var inDanger = (!p.isEliminated && dangerThresholdIdx !== -1 && i >= dangerThresholdIdx);
        var statusHtml = p.isEliminated
          ? '<span style="color:#ef4444;font-weight:700;font-size:10px;">OUT</span>'
          : (inDanger
            ? '<span style="color:#fb923c;font-weight:700;font-size:10px;">RISK</span>'
            : '<span style="color:#10b981;font-weight:700;font-size:10px;">IN</span>');

        var rowClass = p.isUser ? 'user-row' : (p.isEliminated ? 'eliminated-row' : (inDanger ? 'danger-zone-row' : ''));
        if (dangerThresholdIdx !== -1 && i === dangerThresholdIdx) {
          rowClass += ' cut-line-top';
        }
        var barPct = Math.max(4, Math.min(100, Math.round(((p.score || 0) / maxScore) * 100)));
        var barColor = p.isEliminated ? '#ef4444' : (p.isUser ? '#38bdf8' : (i === 0 ? '#fbbf24' : (inDanger ? '#fb923c' : '#10b981')));
        var safeName = escHtml(p.name);
        var safeLoc = escHtml(p.location);
        var nameDisplay = p.isUser ? '<strong>' + safeName + '</strong>' : safeName;

        $tbody.append(
          '<tr class="' + rowClass + '">' +
            '<td style="text-align:center;font-weight:800;color:' + (i === 0 ? '#fbbf24' : '#94a3b8') + ';">#' + rankStr + '</td>' +
            '<td style="font-weight:600;">' + nameDisplay +
              '<div class="tourney-score-bar-track"><div class="tourney-score-bar-fill" style="width:' + barPct + '%;background:' + barColor + ';"></div></div>' +
              '<span style="font-size:9px;color:#94a3b8;">' + safeLoc + '</span></td>' +
            '<td style="text-align:right;font-weight:700;color:#fbbf24;font-variant-numeric:tabular-nums;">' + p.score + '</td>' +
            '<td style="text-align:right;font-family:monospace;font-size:10.5px;color:#cbd5e1;font-variant-numeric:tabular-nums;">' + p.totalTime.toFixed(2) + 's</td>' +
            '<td style="text-align:center;">' + statusHtml + '</td>' +
          '</tr>'
        );
      }

      // Also update the modal table only if someone has the old modal open
      var $modalBody = $('#tourneyLeaderboardBody');
      if ($modalBody.length && $modalBody.is(':visible')) {
        $modalBody.html($tbody.html());
      }
    },

    nextQuestion: function() {
      this.advanceStageStep();
    },

    finishTournament: function() {
      clearInterval(this.timerInterval);
      clearTimeout(this._cutBannerTimer);
      this._lastTourneyTpTier = 0;
      $('#tourneyCutRevealBanner').stop(true, true).hide();
      if (typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);

      var allSorted = this.getSortedPlayers();
      var userPlayer = null;
      var userRank = allSorted.length;
      for (var ui = 0; ui < allSorted.length; ui++) {
        if (allSorted[ui].isUser) {
          userPlayer = allSorted[ui];
          userRank = ui + 1;
          break;
        }
      }
      var activeSorted = allSorted.filter(function(p) { return !p.isEliminated; });
      var winner = activeSorted[0] || allSorted[0];
      var isUserWinner = !!(winner && winner.isUser);
      var userMadeTop4 = !!(userPlayer && !userPlayer.isEliminated && userRank <= 4);
      this.userQualifiedForFinale = userMadeTop4;
      if (userPlayer && typeof window.submitModeLeaderboardScore === 'function') {
        window.submitModeLeaderboardScore('tournament', {
          score: Math.max(0, Number(userPlayer.score) || 0),
          prize: 0,
          level: 10,
          secondaryStat: '#' + userRank + '/' + allSorted.length + ' · ' + (Number(userPlayer.totalTime) || 0).toFixed(1) + 's',
          outcome: isUserWinner ? 'winner' : (userMadeTop4 ? 'top4' : 'eliminated')
        });
      }
      if (userPlayer && window.StudioStats && typeof window.StudioStats.recordGameEnd === 'function') {
        window.StudioStats.recordGameEnd({
          mode: 'tournament',
          prize: 0,
          won: isUserWinner
        });
      }

      $('#tournamentStageBanner').hide();
      var $coronation = $('#tournamentStageCoronation');
      $coronation.stop(true, true).fadeIn(300);

      var $icon = $('#stageCoronationIcon');
      var $title = $('#stageCoronationTitle');
      var $desc = $('#stageCoronationDesc');
      var $hotSeatBtn = $('#btnStageEnterHotSeat');
      var $replayBtn = $('#btnStageReplayTournament');
      var $menuBtn = $('#btnStageMainMenu');

      if (userMadeTop4) {
        if (typeof window.triggerCorrectAnswerLighting === 'function') {
          window.triggerCorrectAnswerLighting({ isMilestone: true, durationMs: 3400 });
        } else if (typeof window.clearWrongAnswerLighting === 'function') {
          window.clearWrongAnswerLighting();
        }
        if (typeof startLongActiveSound === 'function') {
          startLongActiveSound("q10_correct.mp3");
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 3600, intensity: 0.94 });
        }
        $title.css('color', '#fbbf24');
        $replayBtn.css({ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)', boxShadow: 'none' }).text('↻ New Opponents');
        $menuBtn.css({ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)' }).text('Main Menu');
        if (isUserWinner) {
          $icon.text('👑').css('filter', 'drop-shadow(0 0 20px rgba(251,191,36,0.6))');
          $title.html('CONGRATULATIONS! YOU WON THE TOURNAMENT HOT SEAT!');
          $desc.html('You scored <strong>' + winner.score + ' pts</strong> with a total speed of <strong>' + winner.totalTime.toFixed(2) + 's</strong>, finishing <strong>#1 on the Leaderboard</strong>!<br/>You have qualified for the 10-Question Grand Finale Hot Seat for <strong>Pts 1 MILLION</strong>!');
          $hotSeatBtn.show().text('Enter Pts 1 Million Hot Seat Grand Finale (10 Questions) →');
        } else {
          var wName = escHtml(winner ? winner.name : 'Contestant');
          var wScore = winner ? winner.score : '0';
          $icon.text('🏅').css('filter', 'drop-shadow(0 0 20px rgba(56,189,248,0.6))');
          $title.html('TOP 4 QUALIFIED! (#' + userRank + ' FINISH)');
          $desc.html('You finished <strong>#' + userRank + ' of ' + allSorted.length + '</strong> with <strong>' + userPlayer.score + ' pts</strong> (' + userPlayer.totalTime.toFixed(2) + 's).<br/>Winner: <strong>' + wName + '</strong> (' + wScore + ' pts). Because you made the <strong>Top 4</strong>, you can enter the 10-Question Pts 1 Million Finale!');
          $hotSeatBtn.show().text('Enter 10-Question Pts 1 Million Finale →');
        }
      } else {
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        if (typeof startLongActiveSound === 'function') {
          startLongActiveSound("q1_to_q5_lose.mp3");
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.85 });
        }
        var uScore = userPlayer ? userPlayer.score : 0;
        var uTime = userPlayer ? userPlayer.totalTime.toFixed(2) : '0.00';
        var topName = escHtml(winner ? winner.name : 'Contestant');
        var topScore = winner ? winner.score : '0';
        $icon.text('🚫').css('filter', 'drop-shadow(0 0 20px rgba(239,68,68,0.65))');
        $title.css('color', '#f87171').html('ELIMINATED — MISSED THE TOP 4');
        $desc.html(
          'You finished <strong>#' + userRank + ' of ' + allSorted.length + '</strong> with <strong>' + uScore + ' pts</strong> (' + uTime + 's). Leader: <strong>' + topName + '</strong> (' + topScore + ' pts).<br/>' +
          'Only the <strong>Top 4 contestants</strong> advance to the 10-Question Pts 1 Million format.<br/>' +
          '<span style="color:#fde68a;font-weight:700;">Rematch the same roster, face new opponents, or return to the Main Menu.</span>'
        );
        $hotSeatBtn.hide();
        $replayBtn.css({
          background: 'linear-gradient(135deg,#f59e0b,#d97706)',
          color: '#0f172a',
          border: 'none',
          boxShadow: '0 0 22px rgba(245,158,11,0.5)'
        }).text('↻ New Opponents');
        $menuBtn.css({
          background: 'rgba(255,255,255,0.1)',
          color: '#f8fafc',
          border: '1px solid rgba(255,255,255,0.32)'
        }).text('🏠 Main Menu');
      }

      this.renderRoundRecap(winner);

      if (typeof window.saveGameplaySession === 'function') {
        window.saveGameplaySession(true, false);
      }
    },

    returnToMainMenu: function() {
      this.exitToSoloMode(false);
      if (typeof window.showMainMenu === 'function') {
        window.showMainMenu();
      }
    },

    launchFinaleHotSeat: function() {
      if (!this.userQualifiedForFinale) {
        if (typeof showToastNotification === 'function') {
          showToastNotification('🚫 Top 4 finish required to enter the 10-Question Finale.');
        }
        return;
      }
      this.exitToSoloMode(false);

      // Configure game variables for 10-Question Finale Money Tree in USD ($)
      if (window.GameVariables) {
        window.GameVariables.IsNoTimerMode = false;
        window.GameVariables._launchingTenQFinale = true;
        window.GameVariables._isTournamentFinaleMode = true;
        window.GameVariables.IsTenQuestionFormat = true;
        if (typeof window.setActiveModeIndicator === 'function') {
          window.setActiveModeIndicator('tournament');
        }
        if (typeof window.updateBorderGlintByMode === 'function') {
          window.updateBorderGlintByMode('tournament', { isTenQuestionFormat: true });
        } else {
          $('.currentLevelStrapDiv, .currentCategoryStrapDiv').addClass('ten-question-format');
        }
        window.GameVariables.PrizeAmounts = [
          1000, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000
        ];
        window.GameVariables.NumberPrefix = "Pts ";
        window.GameVariables.UseTopPrizeText = true;
        window.GameVariables.TopPrizeQuestionNumber = 10;
        window.GameVariables.TopPrizeLevelStrapQuestionNumber = 10;
        window.GameVariables.STQUnlockedLevel = 6;
        window.GameVariables.FirstTierTimer = Number(window.GameVariables._userFirstTierTimer !== undefined ? window.GameVariables._userFirstTierTimer : 4);
        window.GameVariables.SecondTierTimer = Number(window.GameVariables._userSecondTierTimer !== undefined ? window.GameVariables._userSecondTierTimer : 5);
        window.GameVariables.ThirdTierTimer = Number(window.GameVariables._userThirdTierTimer !== undefined ? window.GameVariables._userThirdTierTimer : 0);
        window.GameVariables.TopPrizeText = [
          "Pts 1,000", "Pts 2,000", "Pts 5,000", "Pts 10,000", "Pts 25,000",
          "Pts 50,000", "Pts 100,000", "Pts 250,000", "Pts 500,000", "Pts 1 MILLION"
        ];
        window.GameVariables.TopPrizeLevelStrapText = window.GameVariables.TopPrizeText.slice();
        window.GameVariables.LightsDownSounds = [
          "lights_down_1.mp3",
          "lights_down_2.mp3",
          "lights_down_3.mp3",
          "lights_down_4.mp3",
          "lights_down_5.mp3",
          "lights_down_1.mp3",
          "lights_down_2.mp3",
          "lights_down_3.mp3",
          "lights_down_4.mp3",
          "lights_down_5.mp3"
        ];
        window.GameVariables.RoundBackgroundSounds = [
          FINALE_10Q_Q1_TO_Q5_BEDS[0], FINALE_10Q_Q1_TO_Q5_BEDS[1], FINALE_10Q_Q1_TO_Q5_BEDS[2], FINALE_10Q_Q1_TO_Q5_BEDS[3], FINALE_10Q_Q1_TO_Q5_BEDS[4],
          FINALE_10Q_Q6_TO_Q10_BEDS[0], FINALE_10Q_Q6_TO_Q10_BEDS[1], FINALE_10Q_Q6_TO_Q10_BEDS[2], FINALE_10Q_Q6_TO_Q10_BEDS[3], FINALE_10Q_Q6_TO_Q10_BEDS[4]
        ];
        window.GameVariables.FinalAnswerSounds = [
          "final_answer_1.mp3", "final_answer_2.mp3", "final_answer_3.mp3", "final_answer_4.mp3", "final_answer_5.mp3",
          "final_answer_1.mp3", "final_answer_2.mp3", "final_answer_3.mp3", "final_answer_4.mp3", "final_answer_5.mp3"
        ];
        window.GameVariables.CorrectAnswerSounds = [
          "q6_correct.mp3", "q7_correct.mp3", "q8_correct.mp3", "q9_correct.mp3", "q10_correct.mp3",
          "q11_correct.mp3", "q12_correct.mp3", "q13_correct.mp3", "q14_correct.mp3", "q15_correct.mp3"
        ];
        window.GameVariables.WrongAnswerSounds = [
          "q1_to_q5_lose.mp3", "q1_to_q5_lose.mp3", "q1_to_q5_lose.mp3", "q1_to_q5_lose.mp3", "q1_to_q5_lose.mp3",
          "q6_lose.mp3", "q7_lose.mp3", "q8_lose.mp3", "q9_lose.mp3", "q15_lose.mp3"
        ];
      }

      if (typeof resetAndStartNewGame === 'function') {
        resetAndStartNewGame(undefined, { tenQFinale: true, noTimerMode: false });
      }

      if (typeof showToastNotification === 'function') {
        showToastNotification("🌟 FINALE HOT SEAT ACTIVE: 10 Tough Questions • 60s (Q1–Q5) / 90s (Q6–Q10)!");
      }
    },

    exitToSoloMode: function(resetGame) {
      this.clearOptTimeouts();
      clearInterval(this.timerInterval);
      clearTimeout(this._cutBannerTimer);
      this._lastTourneyTpTier = 0;
      $('#tourneyCutRevealBanner').stop(true, true).hide();
      if (typeof window.setStudioLightsTimerPulse === 'function') window.setStudioLightsTimerPulse(false);
      if (typeof window.setStudioLightsMilestonePulse === 'function') window.setStudioLightsMilestonePulse(false);
      if (typeof window.setStudioLightsDownBright === 'function') window.setStudioLightsDownBright(false);
      if (window.AudienceAudio && typeof window.AudienceAudio.stopAll === 'function') {
        window.AudienceAudio.stopAll();
      }
      this._tourneyRunId = (this._tourneyRunId || 0) + 1;
      this.isActive = false;
      this.userQualifiedForFinale = false;
      this.waitingForNext = false;
      this.userAnswered = false;

      $('#tournamentStageHUD').stop(true, true).hide();
      $('#tournamentStageBanner').stop(true, true).hide();
      $('#tournamentStageCoronation').stop(true, true).hide();
      $('#tournamentModal').removeClass('open').hide();

      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('solo');
      $('#btnHostTournament').removeClass('active').html('<span class="btn-icon">⚡</span><span class="btn-text">Tournament</span>');
      $('#btnTopTournament').html('<span>⚡ Tournament</span>');

      if (resetGame !== false) {
        if (typeof window.restoreClassicSoloVariables === 'function') {
          window.restoreClassicSoloVariables();
        }
        if (typeof resetAndStartNewGame === 'function') {
          resetAndStartNewGame();
          if (typeof showToastNotification === 'function') {
            showToastNotification("🎮 Returned to Classic 15-Question Solo Mode (with Super Sandook).");
          }
        }
      }
    },

    // Backward-compatible stubs in case called from legacy buttons
    closeTournamentModal: function() {
      this.exitToSoloMode();
    },

    renderTournamentModal: function() {
      this.startTournamentGame();
    }
  };

  /* =========================================================================
   * KEYBOARD HELP & SHORTCUTS GUIDE
   * ========================================================================= */
  window.toggleKeyboardHelpModal = function() {
    var $m = $('#keyboardHelpModal');
    if ($m.is(':visible')) {
      $m.fadeOut(200);
    } else {
      $m.css('display', 'flex').hide().fadeIn(200);
    }
  };

})();
