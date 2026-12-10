/**
 * ShuffleEngine.js
 * Standalone Game Engine for "WWTBAM – Shuffle Format (2010–2011)"
 * Inspired by Season 9 of the syndicated U.S. Who Wants To Be A Millionaire.
 *
 * Structure:
 *  - Round 1 (The Shuffle Round, Q1–Q10):
 *      Randomized question difficulties + randomized hidden dollar values
 *      from [$100, $500, $1,000, $2,000, $5,000, $7,500, $10,000, $15,000, $20,000, $25,000].
 *      Correct: reveal hidden value + add to Bank.
 *      Wrong: immediate elimination with $1,000 consolation.
 *      Walk Away: leave with floor(bank / 2).
 *  - Round 2 (The Million-Dollar Round, Q11–Q14):
 *      Progressively harder questions at milestones $100k -> $250k -> $500k -> $1M.
 *      Correct: update Bank to milestone value & advance.
 *      Wrong: immediate elimination with $25,000 consolation.
 *      Walk Away: keep ENTIRE current bank (no halving).
 */
(function() {
  var ROUND1_VALUE_POOL = [100, 500, 1000, 2000, 5000, 7500, 10000, 15000, 20000, 25000];
  var ROUND2_MILESTONES = [100000, 250000, 500000, 1000000];
  var ROUND1_WRONG_PRIZE = 1000;
  var ROUND2_WRONG_PRIZE = 25000;

  var SHUFFLE_AUDIO = {
    lightsDown: '/public/assets/aistudio/ShuffleLightsDownAll_8f643107.ogg',
    r1Bed: '/public/assets/aistudio/Shuffle1-10_86349ca0.ogg',
    r2EarlyBed: '/public/assets/aistudio/Shuffle11-12Music_3f496f1f.ogg',
    r2LateBed: '/public/assets/aistudio/Shuffle13-14Music_db5ae03a.ogg',
    finalAnswer: '/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
    r1RightAnswer: '/public/assets/aistudio/Q1-9_Correct_Shuffle_4d286969.ogg',
    rightAnswer: '/public/assets/aistudio/ShuffleRightAnswerAll_067fd884.ogg',
    wrongAnswer: '/public/assets/aistudio/ShuffleWrong_61459be3.ogg'
  };

  // Offline / emergency client fallback pool covering all 10 domains
  var CLIENT_SHUFFLE_FALLBACK = {
    round1: [
      { category: "History", difficulty: "easy", question: "In which year did Apollo 11 land the first humans on the Moon?", a: "1965", b: "1969", c: "1972", d: "1975", correct: "b", explanation: "Neil Armstrong and Buzz Aldrin walked on the Moon on July 20, 1969 during the Apollo 11 mission." },
      { category: "Geography", difficulty: "easy", question: "Which South American country contains most of the Amazon rainforest?", a: "Peru", b: "Colombia", c: "Brazil", d: "Venezuela", correct: "c", explanation: "Roughly 60% of the Amazon rainforest lies inside the borders of Brazil." },
      { category: "Science", difficulty: "easy", question: "Which blood cells carry oxygen from the lungs to the rest of the body?", a: "White blood cells", b: "Red blood cells", c: "Platelets", d: "Neutrophils", correct: "b", explanation: "Red blood cells are packed with hemoglobin, which binds and delivers oxygen to tissues." },
      { category: "Technology", difficulty: "medium", question: "What does the web protocol acronym 'HTTP' stand for?", a: "Hyperlink Transfer Tracking Protocol", b: "Hypertext Transfer Protocol", c: "High Transmission Text Port", d: "Host Terminal Transport Process", correct: "b", explanation: "HTTP stands for Hypertext Transfer Protocol, the foundation of data communication on the Web." },
      { category: "Sports", difficulty: "easy", question: "How many minutes are in a regulation NBA basketball game without overtime?", a: "40 minutes", b: "48 minutes", c: "60 minutes", d: "90 minutes", correct: "b", explanation: "NBA games consist of four 12-minute quarters, totaling 48 regulation minutes." },
      { category: "Literature", difficulty: "medium", question: "Who wrote the Pulitzer Prize-winning novel 'To Kill a Mockingbird'?", a: "Harper Lee", b: "John Steinbeck", c: "F. Scott Fitzgerald", d: "Truman Capote", correct: "a", explanation: "Harper Lee published 'To Kill a Mockingbird' in 1960, winning the Pulitzer Prize in 1961." },
      { category: "Entertainment", difficulty: "easy", question: "Which 1994 animated Disney film opens with the song 'Circle of Life'?", a: "Aladdin", b: "The Lion King", c: "Beauty and the Beast", d: "Pocahontas", correct: "b", explanation: "'Circle of Life', written by Elton John and Tim Rice, is the signature opening song of 'The Lion King'." },
      { category: "Mathematics", difficulty: "easy", question: "What is the sum of the three interior angles in any flat triangle?", a: "90 degrees", b: "180 degrees", c: "270 degrees", d: "360 degrees", correct: "b", explanation: "In Euclidean geometry, the interior angles of every triangle always total 180 degrees." },
      { category: "Politics", difficulty: "medium", question: "How many voting senators serve in a full United States Senate?", a: "50", b: "100", c: "200", d: "435", correct: "b", explanation: "Each of the 50 U.S. states elects two senators regardless of population, totaling 100 members." },
      { category: "General Knowledge", difficulty: "hard", question: "Which sea is defined solely by Atlantic currents and has no coastline?", a: "Weddell Sea", b: "Sargasso Sea", c: "Coral Sea", d: "Laptev Sea", correct: "b", explanation: "The Sargasso Sea in the North Atlantic is bounded by four ocean currents rather than land." },
      { category: "History", difficulty: "hard", question: "Which Byzantine emperor commissioned the rebuilding of the Hagia Sophia in 532 CE?", a: "Constantine I", b: "Justinian I", c: "Heraclius", d: "Basil II", correct: "b", explanation: "Justinian I ordered the construction of the monumental domed Hagia Sophia in Constantinople." },
      { category: "Technology", difficulty: "medium", question: "Who led the MIT team that wrote the onboard flight software for NASA's Apollo program?", a: "Grace Hopper", b: "Margaret Hamilton", c: "Ada Lovelace", d: "Jean Bartik", correct: "b", explanation: "Margaret Hamilton directed Apollo flight software engineering and helped pioneer software reliability." }
    ],
    round2: [
      { category: "History", difficulty: "r2_100k", question: "Which 1799 Egyptian artifact carved in three scripts unlocked the deciphering of hieroglyphs?", a: "Dead Sea Scrolls", b: "Rosetta Stone", c: "Behistun Inscription", d: "Cyrus Cylinder", correct: "b", explanation: "Carved in hieroglyphs, Demotic, and Ancient Greek, the Rosetta Stone enabled Jean-François Champollion to decode hieroglyphs in 1822." },
      { category: "Politics", difficulty: "r2_250k", question: "Which 1648 peace settlement ended the Thirty Years' War and shaped modern state sovereignty?", a: "Treaty of Utrecht", b: "Peace of Westphalia", c: "Congress of Vienna", d: "Treaty of Ghent", correct: "b", explanation: "The Peace of Westphalia (1648) ended the Thirty Years' War and codified territorial sovereignty in European law." },
      { category: "Science", difficulty: "r2_500k", question: "For explaining which phenomenon was Albert Einstein awarded the 1921 Nobel Prize in Physics?", a: "General relativity", b: "The photoelectric effect", c: "Brownian motion", d: "Special relativity", correct: "b", explanation: "The Nobel committee specifically honored Einstein's 1905 quantum theory of the photoelectric effect." },
      { category: "Mathematics", difficulty: "r2_1m", question: "Which mathematician completed the proof of Fermat's Last Theorem in 1994–1995?", a: "Grigori Perelman", b: "Andrew Wiles", c: "Terence Tao", d: "Pierre-Simon Laplace", correct: "b", explanation: "Sir Andrew Wiles (with Richard Taylor) proved Fermat's 358-year-old conjecture via modularity of semistable elliptic curves." }
    ],
    switchPool: [
      { category: "General Knowledge", difficulty: "switch", question: "How many keys does a standard full-size acoustic piano have?", a: "76", b: "88", c: "92", d: "104", correct: "b", explanation: "A standard modern piano features 88 keys: 52 white keys and 36 black keys." },
      { category: "Geography", difficulty: "switch", question: "Which country contains more natural lakes than all other countries in the world combined?", a: "Finland", b: "Canada", c: "Russia", d: "Sweden", correct: "b", explanation: "Canada holds over half of Earth's natural lakes formed by retreating Ice Age glaciers." },
      { category: "Science", difficulty: "switch", question: "Which chemical element has the atomic number 79 and symbol Au?", a: "Silver", b: "Gold", c: "Platinum", d: "Mercury", correct: "b", explanation: "Gold's atomic number is 79, and its symbol 'Au' derives from the Latin word aurum." },
      { category: "Sports", difficulty: "switch", question: "Which Grand Slam tennis tournament is played on red clay courts?", a: "Wimbledon", b: "French Open", c: "US Open", d: "Australian Open", correct: "b", explanation: "Roland-Garros (the French Open) is the sole Grand Slam championship played on red clay." }
    ]
  };

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function formatDollars(amount) {
    var num = Math.max(0, Math.floor(Number(amount) || 0));
    return '$' + new Intl.NumberFormat('en-US').format(num);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function validateAndNormalizeQuestion(raw, roundNum, fallbackDiff) {
    if (!raw || typeof raw !== 'object') return null;
    var qText = String(raw.question || raw.q || '').trim();
    var aText = String(raw.a || '').trim();
    var bText = String(raw.b || '').trim();
    var cText = String(raw.c || '').trim();
    var dText = String(raw.d || '').trim();
    var corrRaw = String(raw.correct || 'a').trim().toLowerCase();
    if (!qText || !aText || !bText || !cText || !dText) return null;
    if (['a', 'b', 'c', 'd'].indexOf(corrRaw) === -1) return null;

    var optSet = {};
    var optsRaw = [aText, bText, cText, dText];
    for (var i = 0; i < optsRaw.length; i++) {
      var k = optsRaw[i].toLowerCase();
      if (optSet[k]) return null;
      optSet[k] = true;
    }

    // Randomize answer option positions so correct letter is uniformly distributed
    var paired = shuffleArray([
      { text: aText, isCorrect: corrRaw === 'a' },
      { text: bText, isCorrect: corrRaw === 'b' },
      { text: cText, isCorrect: corrRaw === 'c' },
      { text: dText, isCorrect: corrRaw === 'd' }
    ]);
    var letters = ['a', 'b', 'c', 'd'];
    var out = {
      category: String(raw.category || 'General Knowledge').trim() || 'General Knowledge',
      q: qText.replace(/\\n/g, '<br />'),
      rawText: qText,
      a: paired[0].text,
      b: paired[1].text,
      c: paired[2].text,
      d: paired[3].text,
      correct: 'a',
      round: roundNum || Number(raw.round) || 1,
      difficulty: String(raw.difficulty || fallbackDiff || 'mixed'),
      explanation: String(raw.explanation || '').trim()
    };
    for (var idx = 0; idx < paired.length; idx++) {
      if (paired[idx].isCorrect) {
        out.correct = letters[idx];
        break;
      }
    }
    if (!out.explanation) {
      out.explanation = 'The correct answer is "' + out[out.correct] + '".';
    }
    return out;
  }

  function stopAudioLayer() {
    try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
    try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
    try { if (typeof stopShortActiveSound === 'function') stopShortActiveSound(); } catch (e) {}
    try { if (typeof stopShortPassiveSound === 'function') stopShortPassiveSound(); } catch (e) {}
    try { if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound(); } catch (e) {}
    try { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); } catch (e) {}
    try { if (typeof stopGeneralSound === 'function') stopGeneralSound(); } catch (e) {}
    if (typeof window.stopChristmasAlternatingMusic === 'function') {
      try { window.stopChristmasAlternatingMusic(120); } catch (e) {}
    }
    if (window.AudienceAudio && typeof window.AudienceAudio.stopAll === 'function') {
      try { window.AudienceAudio.stopAll(); } catch (e) {}
    }
  }

  function playCueSound(src, loop) {
    if (!src) return;
    if (typeof resolveAudioSrc === 'function' && typeof Audio !== 'undefined') {
      try {
        if (typeof startGeneralSound === 'function') {
          startGeneralSound(src, !!loop);
          if (window.GameVariables && window.GameVariables.GeneralSound) {
            window.GameVariables.GeneralSound.loop = !!loop;
          }
          return;
        }
      } catch (e) {}
    }
  }

  function playBedLoop(src) {
    if (!src) return;
    if (typeof window.isChristmasSpecialModeActive === 'function' && window.isChristmasSpecialModeActive() && typeof window.startChristmasAlternatingMusic === 'function') {
      window.startChristmasAlternatingMusic(src);
      return;
    }
    if (typeof startLongPassiveSound === 'function') {
      startLongPassiveSound(src, true);
    }
  }

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  window.ShuffleEngine = {
    isActive: false,
    phase: 'idle', // idle | loading | round1_intro | question_ready | question_prompt | question | locked | await_value_reveal | value_reveal | explanation | round1_complete | round2_intro | walk_confirm | summary
    round: 1,
    qIndex: 0, // 0..13 (0..9 = Round 1 Q1..Q10; 10..13 = Round 2 Q11..Q14)
    bank: 0,
    correctCount: 0,
    highestMilestone: 'None Yet',
    outcome: '',
    finalPrize: 0,
    questions: [],
    switchQuestions: [],
    round1AssignedValues: [],
    round1Revealed: [], // null or revealed dollar value per Q1..Q10 slot
    _lastWonShuffleValue: null,
    questionResults: [], // array of { num, round, category, valueLabel, status: 'pending'|'won'|'lost'|'walked' }
    usedLifelines: { ff: false, paf: false, ata: false, ath: false, stq: false },
    eliminated: { a: false, b: false, c: false, d: false },
    lockedOption: '',
    swappedOnCurrentQ: false,
    _runId: 0,
    _qToken: 0,
    _timeouts: [],
    _intervals: [],
    _ataStep: 0, // 0=idle, 1=ready, 2=voting, 3=revealed
    _ataVoteTimeout: null,
    _ataData: null,
    _pafStep: 0, // 0=idle, 1=connected, 2=ticking
    _pafTimerId: null,
    _pafSecondsLeft: 30,
    _pafHintData: null,
    _lockTimerId: null,
    _lockSecondsLeft: 10,
    _bankAnimRaf: 0,
    _preWalkPhase: 'question',

    clearAsyncHandles: function() {
      for (var i = 0; i < this._timeouts.length; i++) {
        clearTimeout(this._timeouts[i]);
      }
      this._timeouts = [];
      for (var j = 0; j < this._intervals.length; j++) {
        clearInterval(this._intervals[j]);
      }
      this._intervals = [];
      clearTimeout(this._ataVoteTimeout);
      this._ataVoteTimeout = null;
      if (this._pafTimerId) {
        clearInterval(this._pafTimerId);
        this._pafTimerId = null;
      }
      if (this._lockTimerId) {
        clearInterval(this._lockTimerId);
        this._lockTimerId = null;
      }
      if (this._bankAnimRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._bankAnimRaf);
        this._bankAnimRaf = 0;
      }
    },

    scheduleTimeout: function(fn, ms) {
      var id = setTimeout(fn, ms);
      this._timeouts.push(id);
      return id;
    },

    resetStateForRun: function() {
      this.clearAsyncHandles();
      this.round = 1;
      this.qIndex = 0;
      this.bank = 0;
      this.correctCount = 0;
      this.highestMilestone = 'Round 1 Start';
      this.outcome = '';
      this.finalPrize = 0;
      this.questions = [];
      this.switchQuestions = [];
      this.round1AssignedValues = shuffleArray(ROUND1_VALUE_POOL);
      this.round1Revealed = [null, null, null, null, null, null, null, null, null, null];
      this._lastWonShuffleValue = null;
      this.questionResults = [];
      for (var i = 0; i < 14; i++) {
        this.questionResults.push({
          num: i + 1,
          round: i < 10 ? 1 : 2,
          category: '',
          assignedValue: i < 10 ? this.round1AssignedValues[i] : ROUND2_MILESTONES[i - 10],
          status: 'pending'
        });
      }
      this.usedLifelines = { ff: false, paf: false, ata: false, ath: false, stq: false };
      this.eliminated = { a: false, b: false, c: false, d: false };
      this.lockedOption = '';
      this.swappedOnCurrentQ = false;
      this._ataStep = 0;
      this._ataData = null;
      this._pafStep = 0;
      this._pafSecondsLeft = 30;
      this._pafHintData = null;
    },

    clearOtherModesAndStage: function() {
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
      }
      if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
        window.RapidFireEngine.exitToSoloMode(false);
      }
      if (window.GauntletEngine && window.GauntletEngine.isActive) {
        window.GauntletEngine.exitToSoloMode(false);
      }
      if (typeof window.resetSuperQuestionAndSuperpowerState === 'function') {
        window.resetSuperQuestionAndSuperpowerState();
      }
      if (typeof window.hideFffContestantHud === 'function') {
        window.hideFffContestantHud();
      }
      if (window.GameVariables) {
        window.GameVariables.SoloRunId = (window.GameVariables.SoloRunId || 0) + 1;
        window.GameVariables.QuestionInProgress = false;
        window.GameVariables.IsPlayingFasestFinger = false;
        window.GameVariables.IsSuperQuestionOpen = false;
        window.GameVariables.IsInCommercial = false;
        window.GameVariables.IsMoneyTreeShowing = false;
        window.GameVariables.IsTotalPrizeMoneyShowing = false;
        window.GameVariables.IsLogoShowing = false;
        window.GameVariables.QuestionSequenceCounter = -1;
        window.GameVariables.CannotLockInFinalAnswer = false;
        window.GameVariables.CurrentTargetAnswer = '';
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
        clearTimeout(window.GameVariables.ShowWinnerTimeout);
        clearTimeout(window.GameVariables.ScaleTreeTimeout);
        clearTimeout(window.GameVariables.PAFClockTimeout);
      }
      clearTimeout(window.__ataVoteTimeout);
      clearTimeout(window.__ataDoneTimeout);
      stopAudioLayer();
      if (typeof pauseTimer === 'function') { try { pauseTimer(); } catch (e) {} }
      if (typeof hideTimer === 'function') { try { hideTimer(); } catch (e) {} }

      $('#shuffleStageBanner, #shuffleCenterCard, #shuffleExplanationStrip, #shuffleSummaryOverlay').stop(true, true).hide();
      $('#tournamentStageHUD, #tournamentStageBanner, #tournamentStageCoronation').stop(true, true).hide();
      $('#rapidFireStageHUD, #rapidFireStageBanner, #rapidFireSummaryOverlay').stop(true, true).hide();
      $('#gauntletStageHUD, #gauntletStageBanner, #gauntletRoundIntroCard, #gauntletExplanationCard, #gauntletSummaryOverlay').stop(true, true).hide();
      $('#superQuestionStageOverlay, #stageRulesOverlay, #soloEndSummaryModal').stop(true, true).hide();
      $('#askTheHostModal').hide();
      $('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });
      $('.pafClockDiv').stop(true, true).css('right', '-400px');
      $('#pafCallerCard').stop(true, true).hide();
      $('.fastestFingerContestantsDiv, #fastestContestant, .contestantNameAndLocationDiv, .lifeLinesLeftStrapDiv').stop(true, true).css('opacity', 0);
      $('.fastestFingerRevealOrderDiv').stop(true, true).css('right', '-760px');
      $('.moneyTreeDiv').removeClass('is-shuffle-tree');
      $('.moneyTreeTable').removeClass('tree-shuffle tree-shuffle-r1 tree-shuffle-r2');
      $('#shuffleTreeHeaderBanner').hide();
      $('.lifelineTreeHolderDiv .lifelineUsedImg').css('opacity', 0);
      if (typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
      if (typeof window.hideQuestionImage === 'function') window.hideQuestionImage();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideLevelStrap === 'function') hideLevelStrap();
      if (typeof hideLifeLineCentered === 'function') hideLifeLineCentered();
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
      $('#stageWelcomeOverlay').data('dismissed', true).stop(true, true).hide();
    },

    startShuffleGame: function() {
      this._runId = (this._runId || 0) + 1;
      this._qToken = (this._qToken || 0) + 1;
      var runId = this._runId;

      this.clearOtherModesAndStage();
      this.resetStateForRun();
      this.isActive = true;
      this.phase = 'loading';

      if (typeof unlockAudioEngine === 'function') unlockAudioEngine();
      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') {
        window.setActiveModeIndicator('shuffle');
      }
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ shuffleRound: 1, shuffleQ: 1 });
      }
      if (typeof window.updateSoloHotSeatHud === 'function') {
        window.updateSoloHotSeatHud();
      }
      $('#btnTopShuffle').html('<span>Exit Shuffle</span>');
      $('#btnHostShuffle').addClass('active').html('<span class="btn-icon">🔀</span><span class="btn-text">Shuffle: ON</span>');

      $('#shuffleSummaryOverlay').stop(true, true).hide();
      $('#shuffleStageBanner').stop(true, true).show();
      $('.moneyTreeDiv').addClass('is-shuffle-tree');
      $('#shuffleTreeHeaderBanner').show();
      this.renderShuffleMoneyTree();
      this.syncTreeLifelines();
      this.showCenterCard('loading', {});
      this.updateHUD();
      this.syncLifelineButtons();

      var self = this;
      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      var excludeList = Array.isArray(window.__shuffleRecentStems) ? window.__shuffleRecentStems.slice(-56) : [];

      $.ajax({
        type: 'POST',
        url: '/api/generate-questions?t=' + Date.now(),
        contentType: 'application/json; charset=utf-8',
        data: JSON.stringify({
          mode: 'shuffle',
          difficultyFilter: diffFilter,
          topic: topicFilter,
          excludeQuestions: excludeList,
          roundId: Date.now()
        }),
        dataType: 'json',
        timeout: 12000,
        success: function(data) {
          if (!self.isActive || self._runId !== runId) return;
          self.populateQuestions(data && data.questions, data && data.switchQuestions);
          self.showRound1Intro();
        },
        error: function() {
          if (!self.isActive || self._runId !== runId) return;
          self.populateQuestions([], []);
          self.showRound1Intro();
        }
      });
    },

    populateQuestions: function(serverMain, serverSwitch) {
      var seen = {};
      var r1 = [];
      var r2 = [];
      var sw = [];
      var rawMain = Array.isArray(serverMain) ? serverMain : [];
      var rawSwitch = Array.isArray(serverSwitch) ? serverSwitch : [];

      for (var i = 0; i < rawMain.length; i++) {
        var item = rawMain[i];
        var targetRound = (item && item.round === 2) || i >= 10 ? 2 : 1;
        var norm = validateAndNormalizeQuestion(item, targetRound);
        if (norm && !seen[norm.rawText]) {
          seen[norm.rawText] = true;
          if (targetRound === 1 && r1.length < 10) {
            r1.push(norm);
          } else if (r2.length < 4) {
            norm.round = 2;
            r2.push(norm);
          }
        }
      }

      // Fill any shortfalls from local validated bank
      var fallbackR1 = shuffleArray(CLIENT_SHUFFLE_FALLBACK.round1);
      for (var j = 0; j < fallbackR1.length && r1.length < 10; j++) {
        var n1 = validateAndNormalizeQuestion(fallbackR1[j], 1);
        if (n1 && !seen[n1.rawText]) {
          seen[n1.rawText] = true;
          r1.push(n1);
        }
      }
      var fallbackR2 = CLIENT_SHUFFLE_FALLBACK.round2;
      for (var k = 0; k < fallbackR2.length && r2.length < 4; k++) {
        var n2 = validateAndNormalizeQuestion(fallbackR2[k], 2);
        if (n2 && !seen[n2.rawText]) {
          seen[n2.rawText] = true;
          r2.push(n2);
        }
      }

      for (var s = 0; s < rawSwitch.length; s++) {
        var ns = validateAndNormalizeQuestion(rawSwitch[s], 0, 'switch');
        if (ns && !seen[ns.rawText]) {
          seen[ns.rawText] = true;
          sw.push(ns);
        }
      }
      var fallbackSw = shuffleArray(CLIENT_SHUFFLE_FALLBACK.switchPool.concat(CLIENT_SHUFFLE_FALLBACK.round1));
      for (var fs = 0; fs < fallbackSw.length && sw.length < 6; fs++) {
        var nfs = validateAndNormalizeQuestion(fallbackSw[fs], 0, 'switch');
        if (nfs && !seen[nfs.rawText]) {
          seen[nfs.rawText] = true;
          sw.push(nfs);
        }
      }

      // Guarantee randomized Round 1 order even if fallback supplemented
      r1 = shuffleArray(r1).slice(0, 10);
      r2 = r2.slice(0, 4);
      this.questions = r1.concat(r2);
      this.switchQuestions = sw;

      // Resolve all 14 category tags upfront so Money Tree shows accurate upcoming categories
      for (var qIdx = 0; qIdx < this.questions.length; qIdx++) {
        var qItem = this.questions[qIdx];
        if (!qItem) continue;
        var resolvedTag = (typeof window.resolveQuestionCategoryTag === 'function')
          ? window.resolveQuestionCategoryTag(qItem.category, qItem.q)
          : (qItem.category || 'General Knowledge');
        qItem.category = resolvedTag;
        if (this.questionResults[qIdx]) {
          this.questionResults[qIdx].category = resolvedTag;
        }
      }

      // Remember served stems to minimize repeats across consecutive Shuffle runs
      window.__shuffleRecentStems = (window.__shuffleRecentStems || []).concat(
        this.questions.map(function(q) { return q.rawText; })
      ).slice(-70);
    },

    showRound1Intro: function() {
      if (!this.isActive) return;
      this.phase = 'round1_intro';
      this.round = 1;
      this.hideMoneyTree();
      this.updateHUD();
      stopAudioLayer();
      this.showCenterCard('round1_intro', {});
    },

    beginRound1: function() {
      if (!this.isActive) return;
      this.loadQuestion(0);
    },

    showRound2Intro: function() {
      if (!this.isActive) return;
      this.phase = 'round2_intro';
      this.round = 2;
      this.hideMoneyTree();
      $('#shuffleExplanationStrip').stop(true, true).hide();
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ shuffleRound: 2, shuffleQ: 11 });
      }
      this.updateHUD();
      stopAudioLayer();
      this.showCenterCard('round2_intro', { bankCarriedIn: this.bank });
    },

    beginRound2: function() {
      if (!this.isActive) return;
      this.loadQuestion(10);
    },

    loadQuestion: function(idx) {
      if (!this.isActive) return;
      if (idx < 0 || idx >= this.questions.length) {
        this.showSummary();
        return;
      }
      this.clearAsyncHandles();
      this._qToken = (this._qToken || 0) + 1;

      this.qIndex = idx;
      this.round = idx < 10 ? 1 : 2;
      this.phase = 'question_ready';
      this.lockedOption = '';
      this.swappedOnCurrentQ = false;
      this.eliminated = { a: false, b: false, c: false, d: false };
      this.closeAllActiveLifelineOverlays(true);

      if (window.GameVariables) {
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
      }

      if (typeof window.clearWrongAnswerLighting === 'function') {
        window.clearWrongAnswerLighting();
      }
      if (typeof window.setStudioLightsMilestonePulse === 'function') {
        window.setStudioLightsMilestonePulse(false);
      }
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ shuffleRound: this.round, shuffleQ: idx + 1 });
      }

      $('#shuffleCenterCard').stop(true, true).hide();
      $('#shuffleExplanationStrip').stop(true, true).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });

      if (typeof hideQuestionAndAnswerStraps === 'function') {
        hideQuestionAndAnswerStraps();
      }
      if (typeof resetAnswerStraps === 'function') {
        resetAnswerStraps();
      }
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
      $('.answerP').css({ color: '#FFFFFF', 'text-shadow': '2px 2px 0px black', opacity: 0 });
      $('.letterP').css({ color: '#EA932C', 'text-shadow': '2px 2px 0px black', opacity: 0 });
      $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');

      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);

      var q = this.questions[idx];
      var resolvedCat = (typeof window.resolveQuestionCategoryTag === 'function')
        ? window.resolveQuestionCategoryTag(q.category, q.q)
        : (q.category || 'General Knowledge');
      q.category = resolvedCat;
      if (this.questionResults[idx]) {
        this.questionResults[idx].category = resolvedCat;
      }

      if (typeof window.updateQuestionStrapCategory === 'function') {
        window.updateQuestionStrapCategory(resolvedCat);
      }

      $('.questionTd').html(q.q);
      $('#answerA .answerP').html(q.a);
      $('#answerB .answerP').html(q.b);
      $('#answerC .answerP').html(q.c);
      $('#answerD .answerP').html(q.d);

      // Lights Down only on Q1; Q2–Q10 onwards move directly into the question music bed without Lights Down
      if (idx === 0) {
        stopAudioLayer();
        if (typeof startLongActiveSound === 'function') {
          startLongActiveSound(SHUFFLE_AUDIO.lightsDown);
          if (window.GameVariables && window.GameVariables.LongActiveSound && typeof window.trackLightsDownAudioBrightness === 'function') {
            window.trackLightsDownAudioBrightness(window.GameVariables.LongActiveSound);
          }
        }
      } else {
        try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
        try { if (typeof stopShortActiveSound === 'function') stopShortActiveSound(); } catch (e) {}
        try { if (typeof stopShortPassiveSound === 'function') stopShortPassiveSound(); } catch (e) {}
        try { if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound(); } catch (e) {}
        try { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); } catch (e) {}
        try { if (typeof stopGeneralSound === 'function') stopGeneralSound(); } catch (e) {}
        this.resumeQuestionBed();
      }

      this.updateHUD();
      this.syncLifelineButtons();

      if (idx === 0 && typeof showToastNotification === 'function') {
        showToastNotification('Lights Down! Click "Reveal Question →" (or press →) when ready.');
      }
    },

    revealQuestion: function() {
      if (!this.isActive || this.phase !== 'question_ready') return;
      this.phase = 'question_prompt';
      this.hideMoneyTree();

      if (typeof revealQuestionAndAnswerStraps === 'function') {
        revealQuestionAndAnswerStraps();
      } else {
        $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
      }
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '62px' }, 650, 'cubic-bezier(0.5, 2, 0.5, 1)');

      this.resumeQuestionBed();
      this.updateHUD();
      this.syncLifelineButtons();
    },

    revealOptions: function() {
      if (!this.isActive || this.phase !== 'question_prompt') return;
      this.phase = 'question';

      // Authentic WWTBAM stage strap geometry: question lifts to 220px, A/B & C/D settle at 0px
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function() {
        $('.questionStrapDiv').transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
      });
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
      this.scheduleTimeout(function() {
        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)', function() {
          $('.answerStrapDiv .letterP').transition({ perspective: 0, opacity: 1 }, 180, 'linear');
          $('.answerStrapDiv .answerP').transition({ perspective: 0, opacity: 1 }, 180, 'linear');
          $('.answerStrapDiv .diagonalImg').transition({ perspective: 0, opacity: 1 }, 180, 'linear');
        });
      }, 50);

      this.resumeQuestionBed();
      this.updateHUD();
      this.syncLifelineButtons();
    },

    resumeQuestionBed: function() {
      if (!this.isActive) return;
      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      var targetBed = SHUFFLE_AUDIO.r1Bed;
      if (this.round === 2) {
        targetBed = this.qIndex >= 12 ? SHUFFLE_AUDIO.r2LateBed : SHUFFLE_AUDIO.r2EarlyBed;
      }
      var lps = window.GameVariables && window.GameVariables.LongPassiveSound;
      var curSrc = (lps && lps.src) || '';
      var filenamePart = targetBed.split('/').pop();
      var isAlreadyPlaying = lps && !lps.paused && filenamePart && curSrc.indexOf(filenamePart) !== -1;
      if (!isAlreadyPlaying) {
        playBedLoop(targetBed);
      }
    },

    handleAnswer: function(opt) {
      if (!this.isActive || this.phase !== 'question') return;
      var letter = String(opt || '').toLowerCase();
      if (['a', 'b', 'c', 'd'].indexOf(letter) === -1) return;
      if (this.eliminated[letter]) {
        if (typeof showToastNotification === 'function') {
          showToastNotification('Option ' + letter.toUpperCase() + ' was eliminated by 50:50.');
        }
        return;
      }

      // Close any open lifeline graphics cleanly when locking in an answer
      this.closeAllActiveLifelineOverlays(true);

      this.phase = 'locked';
      this.lockedOption = letter;
      this._lockSecondsLeft = 10;
      var upper = letter.toUpperCase();
      if (typeof lockInFinalAnswer === 'function') {
        lockInFinalAnswer(upper);
      } else {
        $('#answer' + upper + ' .finalImg').css('opacity', 1);
      }

      if (typeof startLongActiveSound === 'function') {
        startLongActiveSound(SHUFFLE_AUDIO.finalAnswer);
      }
      this.scheduleTimeout(function() {
        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
      }, 180);

      if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
        window.AudienceAudio.playMurmur({ durationMs: 1600, intensity: 0.62, tension: 0.58 });
      }

      if (this._lockTimerId) {
        clearInterval(this._lockTimerId);
        this._lockTimerId = null;
      }
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this._lockTimerId = setInterval(function() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self.phase !== 'locked') {
          clearInterval(self._lockTimerId);
          self._lockTimerId = null;
          return;
        }
        self._lockSecondsLeft--;
        if (self._lockSecondsLeft <= 0) {
          clearInterval(self._lockTimerId);
          self._lockTimerId = null;
          self.revealOutcome();
        } else {
          self.updateHUD();
        }
      }, 1000);
      this._intervals.push(this._lockTimerId);

      this.updateHUD();
      this.syncLifelineButtons();
    },

    slideOutQAForLozenge: function(onReady) {
      var done = false;
      var finish = function() {
        if (done) return;
        done = true;
        if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
        if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
        if (typeof onReady === 'function') onReady();
      };
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-320px' }, 400, 'linear');
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-320px' }, 400, 'linear', finish);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '146px', rotateX: '-90deg' }, 200, 'ease-in');
      this.scheduleTimeout(finish, 430);
    },

    revealOutcome: function() {
      if (!this.isActive || this.phase !== 'locked') return;
      if (this._lockTimerId) {
        clearInterval(this._lockTimerId);
        this._lockTimerId = null;
      }
      var q = this.questions[this.qIndex];
      if (!q) return;

      var picked = this.lockedOption;
      var correct = String(q.correct || 'a').toLowerCase();
      var isCorrect = (picked === correct);
      var pickedUpper = picked.toUpperCase();
      var correctUpper = correct.toUpperCase();
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;

      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();

      if (isCorrect) {
        this.correctCount++;
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        }

        if (this.round === 1) {
          if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
          playCueSound(SHUFFLE_AUDIO.r1RightAnswer, false);
          if (typeof window.setStudioLightsMilestonePulse === 'function') {
            window.setStudioLightsMilestonePulse(true);
          }

          this.phase = 'await_value_reveal';
          this.updateHUD();
          this.syncLifelineButtons();
          if (this.qIndex === 0 && typeof showToastNotification === 'function') {
            showToastNotification('Right answer! Click "Reveal Money Value →" (or press →) to reveal the money value.');
          }
        } else {
          // Round 2 Correct!
          var r2Idx = this.qIndex - 10;
          var milestoneVal = ROUND2_MILESTONES[r2Idx];
          var oldBank = this.bank;
          this.bank = milestoneVal;
          this.highestMilestone = formatDollars(milestoneVal);
          if (this.questionResults[this.qIndex]) {
            this.questionResults[this.qIndex].status = 'won';
            this.questionResults[this.qIndex].assignedValue = milestoneVal;
          }
          if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
          playCueSound(SHUFFLE_AUDIO.rightAnswer, false);
          if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
            window.AudienceAudio.playApplause({
              durationMs: r2Idx === 3 ? 4200 : 2500,
              intensity: r2Idx === 3 ? 1.0 : 0.85
            });
          }
          if (typeof window.setStudioLightsMilestonePulse === 'function') {
            window.setStudioLightsMilestonePulse(true);
          }

          this.phase = 'value_reveal';
          this.updateHUD();
          this.syncLifelineButtons();

          this.scheduleTimeout(function() {
            if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
            self.slideOutQAForLozenge(function() {
              if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
              if (r2Idx === 3) {
                self.finalPrize = 1000000;
                self.outcome = 'millionaire';
                if (typeof showMillionaireTitleStrap === 'function') showMillionaireTitleStrap();
                if (typeof showTotalPrizeMoneyStrap === 'function') {
                  showTotalPrizeMoneyStrap('$1 MILLION');
                }
              } else {
                self.flipInLozengeWithAmount(milestoneVal, 'ROUND 2 MILESTONE SECURED');
              }
              self.animateBankTo(oldBank, milestoneVal);
              self.phase = 'explanation';
              self.updateHUD();
              self.syncLifelineButtons();
              self.showExplanationStrip(q, {
                isCorrect: true,
                round: 2,
                milestoneVal: milestoneVal,
                isMillionaire: r2Idx === 3,
                nextLabel: r2Idx === 3 ? 'View Final Results →' : ('Question ' + (self.qIndex + 2) + ' →')
              });
            });
          }, 1350);
        }
      } else {
        // WRONG ANSWER -> Show green answer briefly on stage, then slide out straps cleanly and show consolation
        stopAudioLayer();
        if (typeof revealNormalToCorrectAnswerStep1 === 'function') {
          revealNormalToCorrectAnswerStep1(correctUpper, pickedUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        }
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        playCueSound(SHUFFLE_AUDIO.wrongAnswer, false);
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.78 });
        }

        var consolation = this.round === 1 ? ROUND1_WRONG_PRIZE : ROUND2_WRONG_PRIZE;
        this.finalPrize = consolation;
        this.outcome = this.round === 1 ? 'wrong_r1' : 'wrong_r2';
        if (this.questionResults[this.qIndex]) {
          this.questionResults[this.qIndex].status = 'lost';
        }
        this.phase = 'value_reveal';
        this.updateHUD();
        this.syncLifelineButtons();

        this.scheduleTimeout(function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
          self.slideOutQAForLozenge(function() {
            if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
            self.phase = 'explanation';
            self.updateHUD();
            self.syncLifelineButtons();
            self.showCenterCard('explanation', {
              isCorrect: false,
              round: self.round,
              question: q,
              correctUpper: correctUpper,
              pickedUpper: pickedUpper,
              consolation: consolation
            });
          });
        }, 1800);
      }
    },

    flipInLozengeWithAmount: function(val, badgeText) {
      var text = val >= 1000000 ? '$1 MILLION' : formatDollars(val);
      $('.winningsP').html(text);
      if (badgeText) {
        $('#winStrapBonusBadge').text(badgeText).show();
      } else {
        $('#winStrapBonusBadge').hide().text('');
      }
      var $win = $('.winStrapDiv');
      $win.removeClass('win-sparkle-active win-superpower-gold');
      $win.stop(true, true).transition({ perspective: 4096, bottom: '145px', rotateX: '90deg' }, 0).css('opacity', 1);
      $win.transition({ perspective: 4096, bottom: '71px', rotateX: '0deg' }, 300, 'ease-out');
      if (typeof window.startWinStrapSparkleBurst === 'function') {
        $win.addClass('win-sparkle-active');
        window.startWinStrapSparkleBurst(false);
      }
    },

    revealRound1Value: function() {
      if (!this.isActive || this.phase !== 'await_value_reveal') return;
      var q = this.questions[this.qIndex];
      var assignedVal = this.round1AssignedValues[this.qIndex];
      if (!q || typeof assignedVal !== 'number') return;

      this.phase = 'value_reveal';
      this.updateHUD();
      this.syncLifelineButtons();
      this.triggerRound1ValueReveal(q, assignedVal);
    },

    triggerRound1ValueReveal: function(q, assignedVal) {
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      var slotIdx = this.qIndex;
      var oldBank = this.bank;
      var newBank = oldBank + assignedVal;

      var remainingPool = [];
      for (var i = 0; i < 10; i++) {
        if (this.round1Revealed[i] === null) {
          remainingPool.push(this.round1AssignedValues[i]);
        }
      }
      if (!remainingPool.length) remainingPool = ROUND1_VALUE_POOL.slice();

      // Slide/flip out Question & A/B/C/D straps cleanly FIRST, then spin the Random Money Generator inside the .winStrapDiv lozenge!
      this.slideOutQAForLozenge(function() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;

        var $win = $('.winStrapDiv');
        $win.removeClass('win-sparkle-active win-superpower-gold');
        $('.winningsP').html('$---');
        $('#winStrapBonusBadge').text('RANDOMIZING QUESTION ' + (slotIdx + 1) + ' VALUE...').show();
        $win.stop(true, true).transition({ perspective: 4096, bottom: '145px', rotateX: '90deg' }, 0).css('opacity', 1);
        $win.transition({ perspective: 4096, bottom: '71px', rotateX: '0deg' }, 280, 'ease-out');

        // Play "Shuffle Right Answer" while the money randomisation is happening
        playCueSound(SHUFFLE_AUDIO.rightAnswer, false);

        var finalizeReveal = function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
          self.round1Revealed[slotIdx] = assignedVal;
          self._lastWonShuffleValue = assignedVal;
          self.bank = newBank;
          if (self.questionResults[slotIdx]) {
            self.questionResults[slotIdx].status = 'won';
            self.questionResults[slotIdx].assignedValue = assignedVal;
          }
          if (assignedVal > 0) {
            self.highestMilestone = 'Round 1 Bank: ' + formatDollars(newBank);
          }

          if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
            window.AudienceAudio.playApplause({ durationMs: 2200, intensity: 0.72 });
          }

          $('.winningsP').html(formatDollars(assignedVal));
          $('#winStrapBonusBadge').text('+' + formatDollars(assignedVal) + ' ADDED TO BANK · TOTAL: ' + formatDollars(newBank)).show();
          if (typeof window.startWinStrapSparkleBurst === 'function') {
            $win.addClass('win-sparkle-active');
            window.startWinStrapSparkleBurst(false);
          }

          self.animateBankTo(oldBank, newBank);
          self.phase = 'explanation';
          self.updateHUD();
          self.syncLifelineButtons();
          self.showExplanationStrip(q, {
            isCorrect: true,
            round: 1,
            nextLabel: slotIdx >= 9 ? 'Continue to Round 2 →' : ('Next Question (' + (slotIdx + 2) + '/10) →')
          });
        };

        if (prefersReducedMotion()) {
          finalizeReveal();
          return;
        }

        var ticks = 0;
        var totalTicks = 16;
        var spinInterval = setInterval(function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken) {
            clearInterval(spinInterval);
            return;
          }
          ticks++;
          var sample = remainingPool[Math.floor(Math.random() * remainingPool.length)];
          $('.winningsP').html(formatDollars(sample));
          if (ticks >= totalTicks) {
            clearInterval(spinInterval);
            finalizeReveal();
          }
        }, 78);
        self._intervals.push(spinInterval);
      });
    },

    showExplanationStrip: function(q, opts) {
      var $strip = $('#shuffleExplanationStrip');
      if (!$strip.length) return;
      var nextLbl = (opts && opts.nextLabel) || 'Continue →';
      var expText = (q && q.explanation) ? q.explanation : '';
      var html = ''
        + '<div style="text-align:left;flex:1;min-width:0;">'
        + '  <div style="font-size:10px;font-weight:800;color:#38bdf8;text-transform:uppercase;margin-bottom:3px;">EXPLANATION</div>'
        + '  <div style="font-size:13.5px;color:#f8fafc;line-height:1.45;">' + escapeHtml(expText) + '</div>'
        + '</div>'
        + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" style="flex-shrink:0;" onclick="ShuffleEngine.advanceStep();">' + nextLbl + '</button>';
      $strip.html(html).stop(true, true).fadeIn(220);
    },

    animateBankTo: function(fromVal, toVal) {
      if (this._bankAnimRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._bankAnimRaf);
        this._bankAnimRaf = 0;
      }
      var self = this;
      var applyBankLabel = function(v) {
        var fmt = formatDollars(v);
        $('#shuffleBannerBankText').text('BANK: ' + fmt);
        var hdr = self.round === 1
          ? ('SHUFFLE TREE (Q1–Q10) · BANK: ' + fmt)
          : ('MILLION-DOLLAR TREE (Q11–Q14) · BANK: ' + fmt);
        $('#shuffleTreeHeaderBanner').text(hdr);
      };
      if (prefersReducedMotion() || fromVal === toVal) {
        applyBankLabel(toVal);
        return;
      }
      var start = (window.performance && performance.now) ? performance.now() : Date.now();
      var duration = 680;
      var step = function(now) {
        var elapsed = (now || Date.now()) - start;
        var t = Math.min(1, elapsed / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var val = Math.round(fromVal + (toVal - fromVal) * eased);
        applyBankLabel(val);
        if (t < 1 && self.isActive) {
          self._bankAnimRaf = requestAnimationFrame(step);
        } else {
          applyBankLabel(toVal);
          self._bankAnimRaf = 0;
        }
      };
      if (typeof requestAnimationFrame === 'function') {
        this._bankAnimRaf = requestAnimationFrame(step);
      } else {
        applyBankLabel(toVal);
      }
    },

    showStageWinStrapAmount: function(val) {
      this.flipInLozengeWithAmount(val, '');
    },

    advanceStep: function() {
      if (!this.isActive) return;
      if (this.phase === 'round1_intro') {
        this.beginRound1();
      } else if (this.phase === 'question_ready') {
        this.revealQuestion();
      } else if (this.phase === 'question_prompt') {
        this.revealOptions();
      } else if (this.phase === 'locked') {
        this.revealOutcome();
      } else if (this.phase === 'await_value_reveal') {
        this.revealRound1Value();
      } else if (this.phase === 'explanation') {
        $('#shuffleExplanationStrip').stop(true, true).hide();
        if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
        if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
        var self = this;
        var runId = this._runId;
        var goNext = function() {
          if (!self.isActive || self._runId !== runId) return;
          if (typeof hideAmountWon === 'function') hideAmountWon();
          if (self.outcome === 'wrong_r1' || self.outcome === 'wrong_r2' || self.outcome === 'millionaire' || self.outcome === 'walked') {
            self.showSummary();
          } else if (self.round === 1 && self.qIndex === 9) {
            self.showRound2Intro();
          } else {
            self.loadQuestion(self.qIndex + 1);
          }
        };
        if (parseFloat($('.winStrapDiv').css('opacity')) > 0.1) {
          $('.winStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-200px' }, 360, 'linear', goNext);
        } else {
          goNext();
        }
      } else if (this.phase === 'round2_intro') {
        this.beginRound2();
      } else if (this.phase === 'summary') {
        this.startShuffleGame();
      }
    },

    requestWalkAway: function() {
      if (!this.isActive) return;
      if (this.phase === 'walk_confirm') {
        this.cancelWalkAway();
        return;
      }
      if (this.phase !== 'question_ready' && this.phase !== 'question_prompt' && this.phase !== 'question') {
        if (typeof showToastNotification === 'function') {
          showToastNotification('Walk Away is available before locking in an answer.');
        }
        return;
      }
      this._preWalkPhase = this.phase;
      this.closeAllActiveLifelineOverlays(true);
      this.phase = 'walk_confirm';
      var payout = this.round === 1 ? Math.floor(this.bank / 2) : this.bank;
      this.showCenterCard('walk_confirm', {
        round: this.round,
        bank: this.bank,
        payout: payout
      });
      this.updateHUD();
      this.syncLifelineButtons();
    },

    cancelWalkAway: function() {
      if (!this.isActive || this.phase !== 'walk_confirm') return;
      this.phase = this._preWalkPhase || 'question';
      $('#shuffleCenterCard').stop(true, true).fadeOut(160);
      this.updateHUD();
      this.syncLifelineButtons();
    },

    confirmWalkAway: function() {
      if (!this.isActive || this.phase !== 'walk_confirm') return;
      var payout = this.round === 1 ? Math.floor(this.bank / 2) : this.bank;
      this.finalPrize = payout;
      this.outcome = 'walked';
      if (this.questionResults[this.qIndex]) {
        this.questionResults[this.qIndex].status = 'walked';
      }
      if (this.round === 1) {
        this.highestMilestone = 'Walked in Round 1 (50% of ' + formatDollars(this.bank) + ')';
      } else {
        this.highestMilestone = this.qIndex === 10
          ? ('Entered Round 2 with ' + formatDollars(this.bank))
          : ('Round 2 Milestone: ' + formatDollars(this.bank));
      }

      stopAudioLayer();
      playCueSound(this.round === 1 ? 'walk_away_small.mp3' : 'walk_away_large.mp3', false);

      var q = this.questions[this.qIndex];
      var correctUpper = q ? String(q.correct || 'a').toUpperCase() : 'A';
      if (this._preWalkPhase === 'question') {
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        }
      }
      if (typeof showTotalPrizeMoneyStrap === 'function') {
        showTotalPrizeMoneyStrap(formatDollars(payout));
      }

      this.phase = 'value_reveal';
      this.updateHUD();
      this.syncLifelineButtons();

      var self = this;
      var runId = this._runId;
      var delayMs = this._preWalkPhase === 'question_ready' ? 750 : 1500;
      this.scheduleTimeout(function() {
        if (!self.isActive || self._runId !== runId) return;
        if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
        self.slideOutQAForLozenge(function() {
          if (!self.isActive || self._runId !== runId) return;
          self.phase = 'explanation';
          self.updateHUD();
          self.syncLifelineButtons();
          self.showCenterCard('walked', {
            round: self.round,
            bank: self.bank,
            payout: payout,
            question: q,
            correctUpper: correctUpper
          });
        });
      }, delayMs);
    },

    /* =========================================================================
     * INDEPENDENT SHUFFLE LIFELINES
     * ========================================================================= */
    canUseLifelineNow: function() {
      return this.isActive && this.phase === 'question' && !this.lockedOption;
    },

    closeAllActiveLifelineOverlays: function(silent) {
      if (this._pafTimerId) {
        clearInterval(this._pafTimerId);
        this._pafTimerId = null;
      }
      this._pafStep = 0;
      $('.pafClockDiv').stop(true, true).css('right', '-400px');
      $('#pafCallerCard').stop(true, true).hide();

      clearTimeout(this._ataVoteTimeout);
      this._ataVoteTimeout = null;
      if (typeof window.stopATAVotingSimulation === 'function') {
        window.stopATAVotingSimulation();
      }
      if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
        window.setStudioLightsAudienceVotingPulse(false);
      }
      this._ataStep = 0;
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });

      window.__athLifelineActive = false;
      $('#askTheHostModal').hide();

      if (typeof window.syncLifelineBorderGlint === 'function') {
        window.syncLifelineBorderGlint();
      }
      if (!silent) {
        this.resumeQuestionBed();
      }
    },

    use5050: function() {
      if (!this.canUseLifelineNow()) {
        if (typeof showToastNotification === 'function') {
          showToastNotification('Reveal the four options first before using a lifeline.');
        }
        return false;
      }
      if (this.usedLifelines.ff) {
        if (typeof showToastNotification === 'function') showToastNotification('50:50 has already been used this game.');
        return false;
      }
      var q = this.questions[this.qIndex];
      if (!q) return false;
      var correct = String(q.correct || 'a').toLowerCase();
      var wrongLetters = shuffleArray(['a', 'b', 'c', 'd'].filter(function(l) { return l !== correct; }));
      var toRemove = wrongLetters.slice(0, 2);

      this.usedLifelines.ff = true;
      for (var i = 0; i < toRemove.length; i++) {
        var l = toRemove[i];
        var up = l.toUpperCase();
        this.eliminated[l] = true;
        if (window.GameVariables) {
          window.GameVariables['Answer' + up + 'IsOut'] = true;
        }
        $('#answer' + up).css('pointer-events', 'none');
        $('#answer' + up + ' .letterP').css('opacity', 0);
        $('#answer' + up + ' .answerP').css('opacity', 0);
        $('#answer' + up + ' .diagonalImg').css('opacity', 0);
      }
      if (typeof startShortActiveSound === 'function') startShortActiveSound('fifty_fifty.mp3');
      if (window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();
      this.syncLifelineButtons();
      return true;
    },

    useSTQ: function() {
      if (!this.canUseLifelineNow()) {
        if (typeof showToastNotification === 'function') {
          showToastNotification('Reveal the four options first before switching the question.');
        }
        return false;
      }
      if (this.usedLifelines.stq) {
        if (typeof showToastNotification === 'function') showToastNotification('Switch the Question has already been used this game.');
        return false;
      }
      if (!this.switchQuestions || !this.switchQuestions.length) {
        if (typeof showToastNotification === 'function') showToastNotification('No reserve switch question available.');
        return false;
      }

      var qOld = this.questions[this.qIndex];
      var nextQ = this.switchQuestions.shift();
      nextQ.round = this.round;
      this.usedLifelines.stq = true;
      this.closeAllActiveLifelineOverlays(true);

      this.eliminated = { a: false, b: false, c: false, d: false };
      if (window.GameVariables) {
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
      }

      this.questions[this.qIndex] = nextQ;
      if (typeof startShortActiveSound === 'function') startShortActiveSound('stq_new_question_flip.mp3');
      if (window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();

      if (qOld && typeof showToastNotification === 'function') {
        showToastNotification('Switched! Previous correct answer was (' + String(qOld.correct || 'a').toUpperCase() + ').');
      }

      var resolvedCat = (typeof window.resolveQuestionCategoryTag === 'function')
        ? window.resolveQuestionCategoryTag(nextQ.category, nextQ.q)
        : (nextQ.category || 'General Knowledge');
      nextQ.category = resolvedCat;
      if (this.questionResults[this.qIndex]) {
        this.questionResults[this.qIndex].category = resolvedCat;
      }
      if (typeof window.updateQuestionStrapCategory === 'function') {
        window.updateQuestionStrapCategory(resolvedCat);
      }

      $('.questionTd').html(nextQ.q);
      $('#answerA .answerP').html(nextQ.a);
      $('#answerB .answerP').html(nextQ.b);
      $('#answerC .answerP').html(nextQ.c);
      $('#answerD .answerP').html(nextQ.d);
      $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');
      $('.answerStrapDiv .letterP, .answerStrapDiv .answerP, .answerStrapDiv .diagonalImg').css('opacity', 1);

      this.updateHUD();
      this.syncLifelineButtons();
      return true;
    },

    usePAF: function() {
      if (!this.canUseLifelineNow()) {
        if (typeof showToastNotification === 'function') showToastNotification('Reveal the four options first before calling a friend.');
        return false;
      }
      if (this._pafStep === 0) {
        if (this.usedLifelines.paf) {
          if (typeof showToastNotification === 'function') showToastNotification('Phone-A-Friend has already been used this game.');
          return false;
        }
        this.usedLifelines.paf = true;
        this._pafStep = 1;
        this._pafSecondsLeft = 30;
        this._pafHintData = null;
        this.hideMoneyTree();
        this.syncLifelineButtons();

        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof startLifelinePassiveSound === 'function') startLifelinePassiveSound('paf_start.mp3', true);

        $('.pafClockTimeDiv>span').text('30');
        for (var b = 0; b < 30; b++) {
          $('#pafBarTimer' + b + 'Img').css('opacity', 0);
        }
        $('#pafBarTimer30Img').css('opacity', 1);
        $('.pafClockDiv').stop(true, true).transition({ perspective: 0, right: '52px' }, 550, 'ease-out');

        var q = this.questions[this.qIndex];
        var self = this;
        var runId = this._runId;
        var qToken = this._qToken;
        $('#pafCallerName').text('Friend On The Line');
        $('#pafCallerRole').text('Shuffle Hotline');
        $('#pafCallerStatus').text('CONNECTED · READY');
        $('#pafCallerMessage').text('"I\'m ready! Click Start 30s or press P to begin the call."');
        $('#pafCallerConfidence').text('Standby');
        $('#pafCallerCard').removeClass('is-talking').css('display', 'flex');

        if (q && typeof fetch === 'function') {
          var elim = [];
          ['a', 'b', 'c', 'd'].forEach(function(l) { if (self.eliminated[l]) elim.push(l); });
          fetch('/api/lifeline-hint', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lifeline: 'paf',
              question: q.rawText || q.q,
              options: { a: q.a, b: q.b, c: q.c, d: q.d },
              eliminated: elim,
              correct: q.correct,
              level: this.qIndex + 1,
              category: q.category || 'General Knowledge'
            })
          }).then(function(r) { return r.json(); }).then(function(res) {
            if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
            if (res && res.advice) {
              self._pafHintData = res;
              if (res.persona && res.persona.name) {
                $('#pafCallerName').text(res.persona.name);
                $('#pafCallerRole').text(res.persona.title || 'Studio Friend');
              }
              if (self._pafStep === 2) {
                $('#pafCallerMessage').text('"' + res.advice + '"');
                $('#pafCallerConfidence').text((res.confidence || 78) + '% Confident');
              }
            }
          }).catch(function() {});
        }
        return true;
      } else if (this._pafStep === 1) {
        this._pafStep = 2;
        if (typeof startLifelineActiveSound === 'function') startLifelineActiveSound('paf_countdown.mp3');
        this.scheduleTimeout(function() { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); }, 180);

        $('#pafCallerCard').addClass('is-talking');
        $('#pafCallerStatus').text('LIVE CALL · 30s CLOCK');
        var qCur = this.questions[this.qIndex];
        var hint = this._pafHintData;
        if (hint && hint.advice) {
          $('#pafCallerMessage').text('"' + hint.advice + '"');
          $('#pafCallerConfidence').text((hint.confidence || 78) + '% Confident');
        } else if (qCur) {
          var activeOpts = ['a', 'b', 'c', 'd'].filter(function(l) { return !this.eliminated[l]; }, this);
          var pickL = activeOpts.indexOf(qCur.correct) !== -1 ? qCur.correct : activeOpts[0];
          $('#pafCallerMessage').text('"Thinking quickly... I\'m leaning toward Option ' + pickL.toUpperCase() + ' (' + qCur[pickL] + '). Good luck!"');
          $('#pafCallerConfidence').text((this.round === 1 ? 82 : 68) + '% Confident');
        }

        var self2 = this;
        var rId = this._runId;
        var qTok = this._qToken;
        this._pafTimerId = setInterval(function() {
          if (!self2.isActive || self2._runId !== rId || self2._qToken !== qTok || self2._pafStep !== 2) {
            clearInterval(self2._pafTimerId);
            self2._pafTimerId = null;
            return;
          }
          self2._pafSecondsLeft--;
          var left = Math.max(0, self2._pafSecondsLeft);
          var elapsed = 30 - left;
          $('.pafClockTimeDiv>span').text(String(left));
          if (elapsed >= 1 && elapsed <= 30) {
            $('#pafBarTimer' + (31 - elapsed) + 'Img').css('opacity', 0);
            $('#pafBarTimer' + (30 - elapsed) + 'Img').css('opacity', 1);
          }
          if (left <= 0) {
            clearInterval(self2._pafTimerId);
            self2._pafTimerId = null;
            self2.endPAF(false);
          }
        }, 1000);
        this._intervals.push(this._pafTimerId);
        return true;
      } else if (this._pafStep === 2) {
        this.endPAF(true);
        return true;
      }
      return false;
    },

    endPAF: function(early) {
      if (this._pafTimerId) {
        clearInterval(this._pafTimerId);
        this._pafTimerId = null;
      }
      this._pafStep = 0;
      if (early && typeof startLifelineActiveSound === 'function') {
        startLifelineActiveSound('paf_end_call_early.mp3');
      }
      if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
      $('.pafClockDiv').stop(true, true).transition({ perspective: 0, right: '-400px' }, 550, 'ease-in', function() {
        $('.pafClockTimeDiv>span').text('30');
        $('#pafBarTimer0Img').css('opacity', 0);
      });
      $('#pafCallerCard').removeClass('is-talking').fadeOut(200);
      this.syncLifelineButtons();
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this.scheduleTimeout(function() {
        if (self.isActive && self._runId === runId && self._qToken === qToken && self.phase === 'question') {
          self.resumeQuestionBed();
        }
      }, 400);
    },

    useATA: function() {
      if (!this.canUseLifelineNow()) {
        if (typeof showToastNotification === 'function') showToastNotification('Reveal the four options first before polling the audience.');
        return false;
      }
      if (this._ataStep === 0) {
        if (this.usedLifelines.ata) {
          if (typeof showToastNotification === 'function') showToastNotification('Ask The Audience has already been used this game.');
          return false;
        }
        this.usedLifelines.ata = true;
        this._ataStep = 1;
        this.hideMoneyTree();
        this.syncLifelineButtons();
        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof startLifelinePassiveSound === 'function') startLifelinePassiveSound('ata_start.mp3', true);
        if (typeof slideInATAGraph === 'function') slideInATAGraph();
        return true;
      } else if (this._ataStep === 1) {
        this._ataStep = 2;
        if (typeof startLifelineActiveSound === 'function') startLifelineActiveSound('ata_vote.mp3');
        setTimeout(function() { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); }, 180);
        if (typeof window.startATAVotingSimulation === 'function') {
          window.startATAVotingSimulation();
        }
        var self = this;
        var rId = this._runId;
        var qTok = this._qToken;
        this._ataVoteTimeout = setTimeout(function() {
          if (self.isActive && self._runId === rId && self._qToken === qTok && self._ataStep === 2) {
            self.useATA();
          }
        }, 4200);
        return true;
      } else if (this._ataStep === 2) {
        clearTimeout(this._ataVoteTimeout);
        this._ataVoteTimeout = null;
        this._ataStep = 3;
        if (typeof startLifelineActiveSound === 'function') startLifelineActiveSound('ata_end.mp3');
        if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
          window.setStudioLightsAudienceVotingPulse(false);
        }
        this.renderATAResults();
        return true;
      } else if (this._ataStep === 3) {
        this.closeATA();
        return true;
      }
      return false;
    },

    renderATAResults: function() {
      var q = this.questions[this.qIndex];
      if (!q) return;
      var letters = ['a', 'b', 'c', 'd'];
      var active = letters.filter(function(l) { return !this.eliminated[l]; }, this);
      var correct = String(q.correct || 'a').toLowerCase();
      if (active.indexOf(correct) === -1 && active.length) correct = active[0];

      var accuracyBias = this.round === 1 ? 0.62 : 0.44;
      var pcts = { a: 0, b: 0, c: 0, d: 0 };
      if (active.length === 1) {
        pcts[active[0]] = 100;
      } else {
        var corrShare = Math.round((accuracyBias + Math.random() * 0.24) * 100);
        corrShare = Math.min(84, Math.max(36, corrShare));
        pcts[correct] = corrShare;
        var rem = 100 - corrShare;
        var others = active.filter(function(l) { return l !== correct; });
        for (var i = 0; i < others.length; i++) {
          if (i === others.length - 1) {
            pcts[others[i]] = rem;
          } else {
            var slice = Math.floor(Math.random() * (rem + 1));
            pcts[others[i]] = slice;
            rem -= slice;
          }
        }
      }

      if (window.GameVariables) {
        window.GameVariables.CurrentATAPercentages = [pcts.a, pcts.b, pcts.c, pcts.d];
      }
      if (typeof window.stopATAVotingSimulation === 'function') {
        window.stopATAVotingSimulation();
      }
      $('.ataGraphDiv').removeClass('ata-voting').addClass('ata-revealed');
      var plotBottom = 282;
      var maxHeight = 230;
      var leaderL = 'A';
      var leaderVal = -1;
      ['A', 'B', 'C', 'D'].forEach(function(U) {
        var v = pcts[U.toLowerCase()];
        if (v > leaderVal) { leaderVal = v; leaderL = U; }
        var h = Math.round((maxHeight * v / 100) * 10) / 10;
        var y = Math.round((plotBottom - h) * 10) / 10;
        var barEl = document.getElementById('ataSvgBar' + U);
        var capEl = document.getElementById('ataSvgCap' + U);
        if (barEl) { barEl.setAttribute('y', String(y)); barEl.setAttribute('height', String(h)); }
        if (capEl) { capEl.setAttribute('y', String(y)); capEl.setAttribute('height', h > 3 ? '3' : '0'); }
        var pctEl = document.getElementById('ataSvgPct' + U);
        if (pctEl) {
          pctEl.setAttribute('y', String(Math.max(26, y - 10)));
          pctEl.textContent = v + '%';
        }
        $('#ataSvgCol' + U).removeClass('ata-is-leader').toggleClass('ata-is-out', !!this.eliminated[U.toLowerCase()]);
        $('#ataPercentStrap' + U).html(v + '%');
      }, this);
      $('#ataSvgCol' + leaderL).addClass('ata-is-leader');
      $('#ataOverlayStatusBadge').text('RESULTS IN');
      $('#ataOverlaySummary').text('Audience favors ' + leaderL + ' (' + leaderVal + '%)');
      $('#ataOverlayActionBtn').text('Close Graph');
    },

    closeATA: function() {
      clearTimeout(this._ataVoteTimeout);
      this._ataVoteTimeout = null;
      if (typeof window.stopATAVotingSimulation === 'function') {
        window.stopATAVotingSimulation();
      }
      if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
        window.setStudioLightsAudienceVotingPulse(false);
      }
      if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
      if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
      var hadRev = this._ataStep >= 3;
      this._ataStep = 0;
      if (typeof slideOutATAGraph === 'function') slideOutATAGraph(hadRev);
      this.syncLifelineButtons();
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this.scheduleTimeout(function() {
        if (self.isActive && self._runId === runId && self._qToken === qToken && self.phase === 'question') {
          self.resumeQuestionBed();
        }
      }, 350);
    },

    useATH: function() {
      if (!this.canUseLifelineNow()) {
        if (typeof showToastNotification === 'function') showToastNotification('Reveal the four options first before consulting the Host.');
        return false;
      }
      if (this.usedLifelines.ath) {
        if (typeof showToastNotification === 'function') showToastNotification('Ask The Host has already been used this game.');
        return false;
      }
      var $modal = $('#askTheHostModal');
      if (!$modal.length) return false;

      var q = this.questions[this.qIndex];
      if (!q) return false;
      this.usedLifelines.ath = true;
      this.syncLifelineButtons();

      var elim = [];
      var self = this;
      ['a', 'b', 'c', 'd'].forEach(function(l) { if (self.eliminated[l]) elim.push(l); });
      var active = ['a', 'b', 'c', 'd'].filter(function(l) { return !self.eliminated[l]; });
      var corr = String(q.correct || 'a').toLowerCase();
      if (active.indexOf(corr) === -1 && active.length) corr = active[0];
      var conf = this.round === 1 ? (82 + Math.floor(Math.random() * 12)) : (66 + Math.floor(Math.random() * 16));
      var fallbackHtml = 'In this Shuffle Format round, looking closely at <em>' + escapeHtml(q.category) + '</em>, I am leaning toward <strong>Option (' + corr.toUpperCase() + ')</strong> with about ' + conf + '% confidence.';
      $('#hostAdviceText').html(fallbackHtml);
      $('#hostConfidenceBar').css('width', conf + '%').text(conf + '% Confident');

      window.__athLifelineActive = true;
      $modal.css('display', 'flex').hide().fadeIn(200);
      if (typeof startLifelineActiveSound === 'function') startLifelineActiveSound('lifeline_1_on.mp3');
      if (window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') window.StudioSFX.lifeline();

      if (typeof fetch === 'function') {
        fetch('/api/lifeline-hint', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lifeline: 'ath',
            question: q.rawText || q.q,
            options: { a: q.a, b: q.b, c: q.c, d: q.d },
            eliminated: elim,
            correct: corr,
            level: this.qIndex + 1,
            category: q.category || 'General Knowledge'
          })
        }).then(function(r) { return r.json(); }).then(function(res) {
          if (res && res.advice && $modal.is(':visible')) {
            $('#hostAdviceText').html(escapeHtml(res.advice));
            var cv = Math.min(98, Math.max(50, parseInt(res.confidence, 10) || conf));
            $('#hostConfidenceBar').css('width', cv + '%').text(cv + '% Confident');
          }
        }).catch(function() {});
      }
      return true;
    },

    /* =========================================================================
     * SHUFFLE MONEY TREE (14 LEVELS + LOOPING BACKGROUND VIDEO) & STAGE CONTROLS
     * ========================================================================= */
    renderShuffleMoneyTree: function() {
      var $table = $('.moneyTreeTable');
      if (!$table.length) return;

      var html = '';
      var isRound2Tree = (this.round === 2 || this.qIndex >= 10);
      var startLvl = isRound2Tree ? 14 : 10;
      var endLvl = isRound2Tree ? 11 : 1;

      for (var lvl = startLvl; lvl >= endLvl; lvl--) {
        var idx = lvl - 1;
        var isMilestone = (lvl === 11 || lvl === 14);
        var qObj = this.questions[idx];
        var qRes = this.questionResults[idx];
        var catName = (qObj && qObj.category ? String(qObj.category) : (qRes && qRes.category ? String(qRes.category) : 'General Knowledge')).toUpperCase();

        var isWon = !isRound2Tree
          ? (this.round1Revealed[idx] !== null)
          : !!(qRes && qRes.status === 'won');
        var r2Val = ROUND2_MILESTONES[Math.max(0, Math.min(3, lvl - 11))];
        var wonVal = !isRound2Tree
          ? this.round1Revealed[idx]
          : (qRes && qRes.assignedValue ? qRes.assignedValue : r2Val);
        var isLost = !!(qRes && qRes.status === 'lost');
        var isCurrent = (this.qIndex === idx) && !isWon && !isLost && this.phase !== 'summary' && this.phase !== 'idle' && this.phase !== 'loading';

        var trClass = isMilestone ? 'mt-row-milestone' : '';
        var diagImg = '';
        var isHighlightedRow = false;

        if (isCurrent) {
          trClass += (trClass ? ' ' : '') + 'mt-row-current';
          diagImg = 'Images/white_diagonal_money_tree_highlight.png';
          isHighlightedRow = true;
        } else if (isWon) {
          trClass += (trClass ? ' ' : '') + 'mt-shuffle-won mt-row-cleared';
          diagImg = 'Images/white_diagonal_money_tree.png';
        } else if (isLost) {
          trClass += (trClass ? ' ' : '') + 'mt-shuffle-lost';
        }

        var displayLabel = '';
        if (!isRound2Tree) {
          // Round 1 (Q1-Q10): Category only before won, CATEGORY -- $VALUE after won
          displayLabel = isWon
            ? (escapeHtml(catName) + ' -- ' + formatDollars(wonVal))
            : escapeHtml(catName);
        } else {
          // Round 2 (Q11-Q14): Separate tree where prize value is revealed upfront alongside category
          displayLabel = '<div class="mt-r2-prize">' + formatDollars(r2Val) + '</div><div class="mt-r2-cat">' + escapeHtml(catName) + '</div>';
        }

        var lvlCls = isMilestone ? 'moneyTreeLevelWhiteTd' : 'moneyTreeLevelTd';
        var amtCls = isMilestone ? 'moneyTreeAmountWhiteTd' : 'moneyTreeAmountTd';
        var tdBg = isHighlightedRow ? " style=\"background-image:url('Images/follower.png');color:" + (isMilestone ? '#FFFFFF' : '#000000') + ';text-shadow:' + (isMilestone ? '0 0 12px rgba(255,255,255,0.35), 2px 2px 0px black' : '0px 0px transparent') + ";\"" : '';
        var diagStyle = diagImg ? (" style=\"background-image:url('" + diagImg + "');\"") : '';

        html += "<tr id='moneyTreeTr" + lvl + "' class='" + trClass + "'>";
        html += "<td class='" + lvlCls + "'" + tdBg + ">" + lvl + "</td>";
        html += "<td class='moneyTreeDiagonalTd'" + diagStyle + "></td>";
        html += "<td class='" + amtCls + "'" + tdBg + ">" + displayLabel + "</td>";
        html += '</tr>';
      }

      $table
        .removeClass('tree-10q tree-shuffle tree-shuffle-r1 tree-shuffle-r2')
        .addClass(isRound2Tree ? 'tree-shuffle-r2' : 'tree-shuffle-r1')
        .html(html);

      var hdrText = !isRound2Tree
        ? ('SHUFFLE TREE (Q1–Q10) · BANK: ' + formatDollars(this.bank))
        : ('MILLION-DOLLAR TREE (Q11–Q14) · BANK: ' + formatDollars(this.bank));
      $('#shuffleTreeHeaderBanner').text(hdrText);
    },

    syncTreeLifelines: function() {
      if (!this.isActive) return;
      $('.pafLifeLine').stop(true, true).css({ left: '101px', opacity: 1 });
      $('.ffLifeLine').stop(true, true).css({ left: '246px', opacity: 1 });
      $('.ataLifeLine').stop(true, true).css({ left: '391px', opacity: 1 });
      $('.stqLifeLine').stop(true, true).css({ left: '536px', opacity: 1 });

      $('.pafLifeLine .lifelineUsedImg').css('opacity', this.usedLifelines.paf ? 1 : 0);
      $('.ffLifeLine .lifelineUsedImg').css('opacity', this.usedLifelines.ff ? 1 : 0);
      $('.ataLifeLine .lifelineUsedImg').css('opacity', this.usedLifelines.ata ? 1 : 0);
      $('.stqLifeLine .lifelineUsedImg').css('opacity', this.usedLifelines.stq ? 1 : 0);
    },

    showMoneyTree: function() {
      if (!this.isActive) return;
      $('.moneyTreeDiv').addClass('is-shuffle-tree');
      $('#shuffleTreeHeaderBanner').show();
      this.renderShuffleMoneyTree();
      this.syncTreeLifelines();
      if (typeof slideInMoneyTree === 'function') {
        slideInMoneyTree();
      }
      $('#shuffleBtnMoneyTree').addClass('is-tree-open');
    },

    hideMoneyTree: function() {
      if (typeof slideOutMoneyTree === 'function') {
        slideOutMoneyTree();
      }
      $('#shuffleBtnMoneyTree').removeClass('is-tree-open');
    },

    toggleMoneyTree: function() {
      if (!this.isActive) return;
      if (window.GameVariables && window.GameVariables.IsMoneyTreeShowing) {
        this.hideMoneyTree();
      } else {
        this.showMoneyTree();
      }
    },

    syncLifelineButtons: function() {
      if (!this.isActive) return;
      var allowUse = this.canUseLifelineNow();

      var map = [
        { key: 'ff', hudId: '#shuffleBtnFF', deckId: '#btn5050' },
        { key: 'paf', hudId: '#shuffleBtnPAF', deckId: '#btnPAF' },
        { key: 'ata', hudId: '#shuffleBtnATA', deckId: '#btnATA' },
        { key: 'ath', hudId: '#shuffleBtnATH', deckId: '#btnATH' },
        { key: 'stq', hudId: '#shuffleBtnSTQ', deckId: '#btnSTQ' }
      ];
      for (var i = 0; i < map.length; i++) {
        var m = map[i];
        var used = !!this.usedLifelines[m.key];
        var inFlow = (m.key === 'paf' && this._pafStep > 0) || (m.key === 'ata' && this._ataStep > 0);
        var disabled = (used && !inFlow) || (!allowUse && !inFlow);
        $(m.hudId).prop('disabled', disabled).toggleClass('is-used', used && !inFlow).toggleClass('is-live', inFlow);
        $(m.deckId).toggleClass('btn-used', used && !inFlow);
      }

      this.syncTreeLifelines();

      var canWalk = (this.phase === 'question_ready' || this.phase === 'question_prompt' || this.phase === 'question') && !this.lockedOption;
      var walkPayout = this.round === 1 ? Math.floor(this.bank / 2) : this.bank;
      var $walkBtn = $('#shuffleBtnWalkAway');
      $walkBtn.prop('disabled', !canWalk);
      if (this.round === 1) {
        $walkBtn.text('Walk Away (50%: ' + formatDollars(walkPayout) + ')');
      } else {
        $walkBtn.text('Walk Away (Keep ' + formatDollars(walkPayout) + ')');
      }
    },

    updateHUD: function() {
      if (!this.isActive) return;
      var qNum = this.qIndex + 1;
      $('#shuffleBannerRoundText').text(this.round === 1 ? ('SHUFFLE ROUND · QUESTION ' + Math.min(qNum, 10) + ' OF 10') : ('MILLION-DOLLAR ROUND · QUESTION ' + qNum + ' OF 14'));
      var curQ = this.questions[this.qIndex];
      var catText = curQ ? String(curQ.category || 'GENERAL KNOWLEDGE').toUpperCase() : 'THE MILLION-DOLLAR SHUFFLE';
      var valText = this.round === 1
        ? (this.phase === 'await_value_reveal' ? 'RIGHT ANSWER · REVEAL VALUE' : 'HIDDEN VALUE')
        : ('FOR ' + formatDollars(ROUND2_MILESTONES[Math.max(0, this.qIndex - 10)]));
      $('#shuffleBannerCategoryText').text(catText + ' · ' + valText);
      $('#shuffleBannerBankText').text('BANK: ' + formatDollars(this.bank));

      // Action button visibility on left banner
      var $nextBtn = $('#shuffleStageNextBtn');
      if (this.phase === 'locked') {
        var secs = Math.max(1, Number(this._lockSecondsLeft) || 1);
        $nextBtn.text('Reveal Answer (' + secs + 's) →').show();
      } else if (this.phase === 'await_value_reveal') {
        $nextBtn.text('Reveal Money Value →').show();
      } else if (this.phase === 'question_ready') {
        $nextBtn.text('Reveal Question →').show();
      } else if (this.phase === 'question_prompt') {
        $nextBtn.text('Reveal Options →').show();
      } else {
        $nextBtn.hide();
      }

      if (this.round === 1) {
        var revealedCount = 0;
        for (var r = 0; r < 10; r++) {
          if (this.round1Revealed[r] !== null) revealedCount++;
        }
        var leftCount = Math.max(0, 10 - revealedCount);
        $('#shuffleHudSafetyNote').text('Q' + Math.min(qNum, 10) + '/10 · ' + leftCount + ' Values Left · Wrong: $1,000 · Walk: 50%');
      } else {
        $('#shuffleHudSafetyNote').text('Q' + qNum + '/14 · Milestone Round · Wrong: $25,000 · Walk: 100%');
      }

      this.renderShuffleMoneyTree();
    },

    showCenterCard: function(type, ctx) {
      this.hideMoneyTree();
      var $card = $('#shuffleCenterCard');
      var html = '';

      if (type === 'loading') {
        html = ''
          + '<div class="shuffle-card-kicker">SHUFFLE FORMAT · 2010–2011</div>'
          + '<h2 class="shuffle-card-title">PREPARING THE MILLION-DOLLAR SHUFFLE</h2>'
          + '<p class="shuffle-card-copy">Randomizing 10 Round 1 questions with hidden dollar values and calibrating 4 Round 2 challenges...</p>';
      } else if (type === 'round1_intro') {
        html = ''
          + '<div class="shuffle-card-kicker">ROUND 1 OF 2 · THE SHUFFLE ROUND</div>'
          + '<h2 class="shuffle-card-title">THE SHUFFLE ROUND</h2>'
          + '<p class="shuffle-card-copy">Face <strong>10 unpredictable questions</strong> with shuffled difficulties. Every question hides a mystery value from <strong>$100 to $25,000</strong>—revealed only after you answer correctly.</p>'
          + '<div class="shuffle-rule-grid">'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Correct Answer</div><div class="shuffle-rule-val">Reveal Hidden Value &amp; Add to Bank</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Walk Away Anytime</div><div class="shuffle-rule-val">Keep 50% of Current Bank (Rounded Down)</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Incorrect Answer</div><div class="shuffle-rule-val">Game Ends · Receive $1,000</div></div>'
          + '</div>'
          + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--primary" onclick="ShuffleEngine.beginRound1();">Start Question 1 →</button>';
      } else if (type === 'round2_intro') {
        html = ''
          + '<div class="shuffle-card-kicker">ROUND 1 COMPLETE · ROUND 2 OF 2</div>'
          + '<h2 class="shuffle-card-title">THE MILLION-DOLLAR ROUND</h2>'
          + '<p class="shuffle-card-copy">You cleared all 10 Shuffle questions! Your carried-in bank is <strong style="color:#fde047;">' + formatDollars(ctx.bankCarriedIn) + '</strong>. Answer 4 progressively tougher milestone questions to win <strong>$1,000,000</strong>.</p>'
          + '<div class="shuffle-milestone-strip">'
          + '  <div><span>Q11</span><strong>$100,000</strong></div>'
          + '  <div><span>Q12</span><strong>$250,000</strong></div>'
          + '  <div><span>Q13</span><strong>$500,000</strong></div>'
          + '  <div class="is-top"><span>Q14</span><strong>$1,000,000</strong></div>'
          + '</div>'
          + '<div class="shuffle-rule-grid">'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Walk Away (Round 2)</div><div class="shuffle-rule-val">Keep 100% of Your Current Bank</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Incorrect Answer</div><div class="shuffle-rule-val">Game Ends · Receive $25,000</div></div>'
          + '</div>'
          + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.beginRound2();">Begin Question 11 ($100,000) →</button>';
      } else if (type === 'explanation') {
        var qE = ctx.question;
        var corrAnsText = qE ? qE[qE.correct] : '';
        if (ctx.isCorrect) {
          var headline = ctx.isMillionaire
            ? 'CHAMPION! YOU WON $1,000,000!'
            : ('MILESTONE REACHED: ' + formatDollars(ctx.milestoneVal) + '!');
          var btnLbl = ctx.isMillionaire ? 'View Final Summary →' : ('Advance to Q' + (this.qIndex + 2) + ' →');
          html = ''
            + '<div class="shuffle-card-kicker" style="color:#4ade80;">ROUND 2 · MILESTONE SECURED</div>'
            + '<h2 class="shuffle-card-title" style="color:#fde68a;">' + headline + '</h2>'
            + '<p class="shuffle-card-copy">Correct answer: <strong>' + ctx.correctUpper + ': ' + escapeHtml(corrAnsText) + '</strong>. Current Bank: <strong style="color:#4ade80;">' + formatDollars(this.bank) + '</strong></p>'
            + '<div class="shuffle-exp-box"><div class="shuffle-exp-label">EXPLANATION</div><p class="shuffle-exp-text">' + escapeHtml(qE && qE.explanation) + '</p></div>'
            + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.advanceStep();">' + btnLbl + '</button>';
        } else {
          html = ''
            + '<div class="shuffle-card-kicker" style="color:#fca5a5;">INCORRECT ANSWER · GAME OVER</div>'
            + '<h2 class="shuffle-card-title" style="color:#fecaca;">CONSOLATION PRIZE: ' + formatDollars(ctx.consolation) + '</h2>'
            + '<p class="shuffle-card-copy">You locked in <strong>' + ctx.pickedUpper + '</strong>. The correct answer was <strong style="color:#4ade80;">' + ctx.correctUpper + ': ' + escapeHtml(corrAnsText) + '</strong>.</p>'
            + '<div class="shuffle-exp-box"><div class="shuffle-exp-label">EXPLANATION</div><p class="shuffle-exp-text">' + escapeHtml(qE && qE.explanation) + '</p></div>'
            + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--primary" onclick="ShuffleEngine.advanceStep();">View Final Results →</button>';
        }
      } else if (type === 'walk_confirm') {
        var ruleTxt = ctx.round === 1
          ? 'Walking away during Round 1 awards <strong>50% of your current bank</strong>, rounded down to the nearest whole dollar.'
          : 'Walking away during Round 2 lets you retain <strong>100% of your entire current bank</strong>.';
        html = ''
          + '<div class="shuffle-card-kicker" style="color:#fde047;">WALK AWAY CONFIRMATION</div>'
          + '<h2 class="shuffle-card-title">TAKE ' + formatDollars(ctx.payout) + ' &amp; WALK AWAY?</h2>'
          + '<p class="shuffle-card-copy">Current Bank: <strong>' + formatDollars(ctx.bank) + '</strong> · ' + ruleTxt + '</p>'
          + '<div class="shuffle-confirm-actions">'
          + '  <button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.confirmWalkAway();">Confirm Walk Away (' + formatDollars(ctx.payout) + ')</button>'
          + '  <button type="button" class="shuffle-cta-btn shuffle-cta-btn--ghost" onclick="ShuffleEngine.cancelWalkAway();">Keep Playing</button>'
          + '</div>';
      } else if (type === 'walked') {
        var qW = ctx.question;
        var corrW = qW ? qW[qW.correct] : '';
        html = ''
          + '<div class="shuffle-card-kicker" style="color:#fde047;">WALKED AWAY SAFELY</div>'
          + '<h2 class="shuffle-card-title">YOU LEAVE WITH ' + formatDollars(ctx.payout) + '!</h2>'
          + '<p class="shuffle-card-copy">The unanswered question\'s correct answer was <strong style="color:#4ade80;">' + ctx.correctUpper + ': ' + escapeHtml(corrW) + '</strong>.</p>'
          + (qW && qW.explanation ? ('<div class="shuffle-exp-box"><div class="shuffle-exp-label">EXPLANATION</div><p class="shuffle-exp-text">' + escapeHtml(qW.explanation) + '</p></div>') : '')
          + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--primary" onclick="ShuffleEngine.advanceStep();">View Final Results →</button>';
      }

      $card.html(html).stop(true, true).fadeIn(200);
    },

    showSummary: function() {
      if (!this.isActive) return;
      this.clearAsyncHandles();
      this.closeAllActiveLifelineOverlays(true);
      this.hideMoneyTree();
      this.phase = 'summary';

      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      $('#shuffleCenterCard, #shuffleExplanationStrip').stop(true, true).hide();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });

      var outcomeBadge = 'GAME COMPLETE';
      var subtitle = 'Thank you for playing Who Wants To Be A Millionaire – Shuffle Format!';
      if (this.outcome === 'millionaire') {
        outcomeBadge = 'MILLION-DOLLAR CHAMPION';
        subtitle = 'You conquered all 10 Shuffle questions and climbed all 4 Round 2 milestones to win $1,000,000!';
      } else if (this.outcome === 'walked') {
        outcomeBadge = 'WALKED AWAY';
        subtitle = this.round === 1
          ? 'You walked away in Round 1 and secured half of your accumulated Shuffle bank.'
          : 'You walked away in Round 2 with 100% of your entire bank intact.';
      } else if (this.outcome === 'wrong_r1') {
        outcomeBadge = 'ELIMINATED IN ROUND 1';
        subtitle = 'An incorrect answer in The Shuffle Round ends the run with the $1,000 consolation prize.';
      } else if (this.outcome === 'wrong_r2') {
        outcomeBadge = 'ELIMINATED IN ROUND 2';
        subtitle = 'An incorrect answer in The Million-Dollar Round ends the run with the $25,000 consolation prize.';
      }

      $('#shuffleSumBadge').text(outcomeBadge);
      $('#shuffleSumPrize').text(formatDollars(this.finalPrize));
      $('#shuffleSumCorrect').text(this.correctCount + ' / 14');
      $('#shuffleSumMilestone').text(this.highestMilestone);
      $('#shuffleSumSubtitle').text(subtitle);

      var rowsHtml = '';
      for (var i = 0; i < this.questionResults.length; i++) {
        var r = this.questionResults[i];
        var roundLbl = r.round === 1 ? 'Shuffle' : 'Million-Dollar';
        var valLbl = r.round === 1
          ? (r.status === 'won' ? formatDollars(r.assignedValue) : 'Hidden (' + formatDollars(r.assignedValue) + ')')
          : formatDollars(r.assignedValue);
        var statusHtml = '<span style="color:#64748b;">Not Reached</span>';
        if (r.status === 'won') statusHtml = '<span style="color:#4ade80;font-weight:700;">Correct</span>';
        else if (r.status === 'lost') statusHtml = '<span style="color:#f87171;font-weight:700;">Incorrect</span>';
        else if (r.status === 'walked') statusHtml = '<span style="color:#fde047;font-weight:700;">Walked Away</span>';

        rowsHtml += '<tr style="border-bottom:1px solid rgba(148,163,184,0.12);">'
          + '<td style="padding:6px 10px;">Q' + r.num + ' · ' + roundLbl + '</td>'
          + '<td style="padding:6px 10px;">' + escapeHtml(r.category || 'General Knowledge') + '</td>'
          + '<td style="padding:6px 10px;text-align:right;">' + valLbl + '</td>'
          + '<td style="padding:6px 10px;text-align:right;">' + statusHtml + '</td>'
          + '</tr>';
      }
      $('#shuffleSummaryBreakdownBody').html(rowsHtml);
      $('#shuffleSummaryOverlay').stop(true, true).fadeIn(240);
      this.updateHUD();
      this.syncLifelineButtons();
    },

    returnToMainMenu: function() {
      this.exitToSoloMode(false);
      if (typeof window.showMainMenu === 'function') {
        window.showMainMenu();
      }
    },

    exitToSoloMode: function(resetGame) {
      if (!this.isActive && !$('#shuffleStageBanner').is(':visible') && !$('#shuffleSummaryOverlay').is(':visible')) {
        return;
      }
      this.clearAsyncHandles();
      this.closeAllActiveLifelineOverlays(true);
      this._runId = (this._runId || 0) + 1;
      this.isActive = false;
      this.phase = 'idle';

      stopAudioLayer();
      if (window.GameVariables) {
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
      }
      $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');
      $('#btn5050, #btnPAF, #btnATA, #btnATH, #btnSTQ').removeClass('btn-used');

      $('.moneyTreeDiv').removeClass('is-shuffle-tree');
      $('.moneyTreeTable').removeClass('tree-shuffle tree-shuffle-r1 tree-shuffle-r2');
      $('#shuffleTreeHeaderBanner').hide();
      $('.lifelineTreeHolderDiv .lifelineUsedImg').css('opacity', 0);
      $('#shuffleBtnMoneyTree').removeClass('is-tree-open');
      if (typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
      if (typeof stqLifeLineSlideOut === 'function') stqLifeLineSlideOut();
      if (typeof renderMoneyTreeTable === 'function') renderMoneyTreeTable();

      $('#shuffleStageBanner, #shuffleCenterCard, #shuffleExplanationStrip, #shuffleSummaryOverlay').stop(true, true).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setStudioLightsMilestonePulse === 'function') {
        window.setStudioLightsMilestonePulse(false);
      }
      if (typeof window.setActiveModeIndicator === 'function') {
        window.setActiveModeIndicator('solo');
      }
      $('#btnTopShuffle').html('<span>Shuffle Format</span>');
      $('#btnHostShuffle').removeClass('active').html('<span class="btn-icon">🔀</span><span class="btn-text">Shuffle Format</span>');

      if (resetGame !== false && typeof resetAndStartNewGame === 'function') {
        resetAndStartNewGame();
        if (typeof showToastNotification === 'function') {
          showToastNotification('Returned to Classic Solo Hot Seat Mode.');
        }
      }
    }
  };
})();
