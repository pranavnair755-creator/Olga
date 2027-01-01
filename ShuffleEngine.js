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
    r1Bed: '/public/assets/aistudio/Q1-10_Shuffle_9617f7e9.ogg',
    r2Beds: [
      '/public/assets/aistudio/Q11_Shuffle_db5ae03a.ogg',
      '/public/assets/aistudio/Q12_Shuffle_40cd8a0f.ogg',
      '/public/assets/aistudio/Q13_Shuffle_4fc129bb.ogg',
      '/public/assets/aistudio/Q14_Shuffle_a0258aa9.ogg'
    ],
    walkAwayR1: '/public/assets/aistudio/Q1-10_Walk_Away_b55a9b7f.ogg',
    walkAwayR2: '/public/assets/aistudio/Q11-14_Shuffle_Walk_Away_a6a69fd0.ogg',
    finalAnswer: '/public/assets/aistudio/ShuffleFinal_066d91ce.ogg',
    r1RightAnswer: '/public/assets/aistudio/Q1-9_Correct_Shuffle_4d286969.ogg',
    rightAnswer: '/public/assets/aistudio/ShuffleRightAnswerAll_067fd884.ogg',
    r2Correct: [
      '/public/assets/aistudio/Q11_Correct_Shuffle_1503dba1.ogg',
      '/public/assets/aistudio/Q12_Correct_Shuffle_db493bef.ogg',
      '/public/assets/aistudio/Q13_Correct_Shuffle_675b587c.ogg',
      '/public/assets/aistudio/Q14_Correct_Shuffle_8b490339.ogg'
    ],
    wrongAnswer: '/public/assets/aistudio/ShuffleWrong_61459be3.ogg',
    ataStart: '/public/assets/aistudio/ATA_Start_8fe1c680.ogg',
    ataVoting: '/public/assets/aistudio/ATA_Voting_0212b268.ogg',
    ataResult: '/public/assets/aistudio/Audience_Result_2_seconds_before_reveal._0b051e4d.ogg',
    stqActivate: '/public/assets/aistudio/SwtichActivate_3a14cb9b.ogg',
    stqAnswerReveal: '/public/assets/aistudio/SwitchAnswerReveal_27f587c6.ogg',
    stqQuestionGone: '/public/assets/aistudio/SwitchQuestionGone_64faec97.ogg',
    stqNewQuestion: '/public/assets/aistudio/SwitchNewQuestion_52ec5873.ogg'
  };

  // Offline / emergency client fallback pool covering all 10 domains
  var CLIENT_SHUFFLE_FALLBACK = {
    round1: [
      { category: "History", difficulty: "easy", question: "Which renowned ancient harbor lighthouse stood on the island of Pharos in Egypt?", a: "Colossus of Rhodes", b: "Lighthouse of Alexandria", c: "Tower of Pisa", d: "Ziggurat of Ur", correct: "b", explanation: "The Lighthouse of Alexandria was counted among the Seven Wonders of the Ancient World." },
      { category: "Geography", difficulty: "easy", question: "Which mighty mountain range separates India and Nepal from the Tibetan Plateau?", a: "Rocky Mountains", b: "Himalayas", c: "Andes", d: "Alps", correct: "b", explanation: "The Himalayas contain Mount Everest and dozens of Earth's highest peaks." },
      { category: "Science", difficulty: "easy", question: "Which gas do green plants absorb from air during photosynthesis?", a: "Nitrogen", b: "Carbon dioxide", c: "Helium", d: "Argon", correct: "b", explanation: "Plants combine carbon dioxide and water using sunlight to build glucose and release oxygen." },
      { category: "Technology", difficulty: "medium", question: "In computing, what does the acronym 'USB' stand for?", a: "Unified System Bridge", b: "Universal Serial Bus", c: "User Storage Block", d: "Utility Signal Band", correct: "b", explanation: "USB standardized device cables, data transfer, and power charging in the mid-1990s." },
      { category: "Sports", difficulty: "easy", question: "In football (soccer), what is the term for scoring three goals by one player in a single match?", a: "Brace", b: "Hat-trick", c: "Clean sheet", d: "Volley", correct: "b", explanation: "A hat-trick originally honored a bowler taking three wickets on consecutive balls in cricket." },
      { category: "Literature", difficulty: "medium", question: "Who authored the 1897 gothic vampire novel 'Dracula'?", a: "Mary Shelley", b: "Bram Stoker", c: "Oscar Wilde", d: "Henry James", correct: "b", explanation: "Irish author Bram Stoker introduced Count Dracula in 1897." },
      { category: "Entertainment", difficulty: "easy", question: "Which 2003 Pixar film chronicles clownfish Marlin searching across the ocean for his lost son?", a: "Cars", b: "Finding Nemo", c: "WALL-E", d: "Up", correct: "b", explanation: "'Finding Nemo' won the Academy Award for Best Animated Feature in 2004." },
      { category: "Mathematics", difficulty: "easy", question: "What is the area of a rectangle measuring 8 centimeters wide by 5 centimeters long?", a: "26 sq cm", b: "40 sq cm", c: "35 sq cm", d: "45 sq cm", correct: "b", explanation: "Rectangle area equals width multiplied by length: 8 × 5 = 40 square centimeters." },
      { category: "Politics", difficulty: "medium", question: "In which New York City borough stands the permanent headquarters of the United Nations?", a: "Brooklyn", b: "Manhattan", c: "Queens", d: "Bronx", correct: "b", explanation: "The UN Secretariat tower overlooks the East River in Midtown Manhattan." },
      { category: "General Knowledge", difficulty: "hard", question: "Which historic Mediterranean port city hosted the world-famous ancient library founded by Ptolemy?", a: "Carthage", b: "Alexandria", c: "Syracuse", d: "Tunis", correct: "b", explanation: "The Great Library of Alexandria attracted scholars from across the Hellenistic world." },
      { category: "History", difficulty: "hard", question: "Which 1689 English document secured parliamentary supremacy following the Glorious Revolution?", a: "Treaty of Ghent", b: "Bill of Rights", c: "Edict of Worms", d: "Magna Carta", correct: "b", explanation: "William and Mary assented to the English Bill of Rights in December 1689." },
      { category: "Technology", difficulty: "medium", question: "Which visionary software engineer led the Apollo Guidance Computer flight software team at MIT?", a: "Grace Hopper", b: "Margaret Hamilton", c: "Ada Lovelace", d: "Radia Perlman", correct: "b", explanation: "Margaret Hamilton coined the term 'software engineering' during the Apollo moon program." }
    ],
    round2: [
      { category: "History", difficulty: "r2_100k", question: "Which ancient South American empire constructed the royal mountain estate of Machu Picchu?", a: "Aztec", b: "Inca", c: "Maya", d: "Zapotec", correct: "b", explanation: "Machu Picchu was built around 1450 CE under Inca emperor Pachacuti." },
      { category: "Politics", difficulty: "r2_250k", question: "Which 1945 Allied summit outside Berlin mapped out postwar administration of occupied Germany?", a: "Yalta Conference", b: "Potsdam Conference", c: "Tehran Conference", d: "Casablanca Conference", correct: "b", explanation: "Truman, Attlee, and Stalin met at Potsdam in July–August 1945." },
      { category: "Science", difficulty: "r2_500k", question: "Which physicist disproved parity conservation in weak nuclear interactions via cobalt-60 decay in 1957?", a: "Lise Meitner", b: "Chien-Shiung Wu", c: "Rosalind Franklin", d: "Dorothy Hodgkin", correct: "b", explanation: "Chien-Shiung Wu's landmark experiment transformed modern particle physics." },
      { category: "Mathematics", difficulty: "r2_1m", question: "Which Indian self-taught mathematical genius produced groundbreaking infinite series for pi and partition functions?", a: "Aryabhata", b: "Srinivasa Ramanujan", c: "Brahmagupta", d: "Bhaskara II", correct: "b", explanation: "Ramanujan collaborated with G. H. Hardy at Cambridge to reshape analytic number theory." }
    ],
    switchPool: [
      { category: "General Knowledge", difficulty: "switch", question: "How many degrees total are inside the three interior angles of any flat triangle?", a: "90°", b: "180°", c: "270°", d: "360°", correct: "b", explanation: "In Euclidean geometry, a triangle's interior angles always sum to 180 degrees." },
      { category: "Geography", difficulty: "switch", question: "Which Central European nation sits landlocked between Germany, Austria, Slovakia, and Poland?", a: "Hungary", b: "Czech Republic", c: "Slovenia", d: "Croatia", correct: "b", explanation: "The Czech Republic (Czechia) has Prague as its historic capital city." },
      { category: "Science", difficulty: "switch", question: "Which lightest chemical element with atomic number 1 powers nuclear fusion inside stars?", a: "Helium", b: "Hydrogen", c: "Lithium", d: "Boron", correct: "b", explanation: "Hydrogen accounts for roughly 75% of all normal elemental mass in the universe." },
      { category: "Sports", difficulty: "switch", question: "Which annual Australian Grand Slam tennis tournament is played on bright blue hard courts in January?", a: "Wimbledon", b: "Australian Open", c: "US Open", d: "French Open", correct: "b", explanation: "Staged at Melbourne Park, the Australian Open opens each year's Grand Slam calendar." }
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

  var _shuffleDollarFmt = new Intl.NumberFormat('en-US');
  function formatDollars(amount, opts) {
    if (typeof window.formatMoneyForLanguage === 'function') {
      return window.formatMoneyForLanguage(amount, undefined, opts);
    }
    var num = Math.max(0, Math.floor(Number(amount) || 0));
    var formatted = (typeof window.formatStudioNumber === 'function')
      ? window.formatStudioNumber(num, 'en-US')
      : _shuffleDollarFmt.format(num);
    return 'Pts ' + formatted;
  }
  function formatTopPrize() {
    return formatDollars(1000000, { allowTopLabel: true });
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

    // Randomize answer option positions so correct letter is uniformly distributed (preserving synchronized en pair if present)
    var hasEn = !!(raw.en && typeof raw.en === 'object' && raw.en.question && raw.en.a && raw.en.b && raw.en.c && raw.en.d);
    var paired = shuffleArray([
      { text: aText, enText: hasEn ? String(raw.en.a).trim() : null, isCorrect: corrRaw === 'a' },
      { text: bText, enText: hasEn ? String(raw.en.b).trim() : null, isCorrect: corrRaw === 'b' },
      { text: cText, enText: hasEn ? String(raw.en.c).trim() : null, isCorrect: corrRaw === 'c' },
      { text: dText, enText: hasEn ? String(raw.en.d).trim() : null, isCorrect: corrRaw === 'd' }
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
      explanation: String(raw.explanation || '').trim(),
      imageUrl: String(raw.imageUrl || raw.ImageUrl || '').trim(),
      ImageUrl: String(raw.ImageUrl || raw.imageUrl || '').trim(),
      isVisualClue: !!raw.isVisualClue
    };
    if (hasEn) {
      out.en = {
        category: String(raw.en.category || out.category).trim(),
        question: String(raw.en.question).trim(),
        a: paired[0].enText,
        b: paired[1].enText,
        c: paired[2].enText,
        d: paired[3].enText
      };
    }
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

  var AI_PACK_STORAGE_KEY = 'wwtbam_shuffle_ai_pack_v1';

  function loadStoredAiPack() {
    var empty = { round1: [], round2: [], switchPool: [], lastTheme: '' };
    try {
      if (typeof localStorage === 'undefined') return empty;
      var raw = localStorage.getItem(AI_PACK_STORAGE_KEY);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return empty;
      return {
        round1: Array.isArray(parsed.round1) ? parsed.round1 : [],
        round2: Array.isArray(parsed.round2) ? parsed.round2 : [],
        switchPool: Array.isArray(parsed.switchPool) ? parsed.switchPool : [],
        lastTheme: String(parsed.lastTheme || '')
      };
    } catch (e) {
      return empty;
    }
  }

  function saveStoredAiPack(pack) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(AI_PACK_STORAGE_KEY, JSON.stringify({
        round1: (pack.round1 || []).slice(-30),
        round2: (pack.round2 || []).slice(-12),
        switchPool: (pack.switchPool || []).slice(-24),
        lastTheme: String(pack.lastTheme || '')
      }));
    } catch (e) {}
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
    round1OutOfPlay: [], // boolean per Q1..Q10 slot indicating money removed via Jump the Question
    _lastWonShuffleValue: null,
    questionResults: [], // array of { num, round, category, valueLabel, status: 'pending'|'won'|'lost'|'walked'|'jumped' }
    usedLifelines: { ata: false },
    jumpsRemaining: 2,
    jumpsUsed: 0,
    _jumpStep: 0, // 0=idle, 1=activated, 2=answer_revealed, 3=lozenge_gone, 4=money_revealed
    _jumpFromPrompt: false,
    eliminated: { a: false, b: false, c: false, d: false },
    lockedOption: '',
    swappedOnCurrentQ: false,
    _runId: 0,
    _qToken: 0,
    _timeouts: [],
    _intervals: [],
    _ataStep: 0, // 0=idle, 1=ready, 2=voting, 2.5=revealing_sting, 3=revealed
    _ataVoteTimeout: null,
    _ataRevealTimeout: null,
    _ataData: null,
    _pafStep: 0, // 0=idle, 1=connected, 2=ticking
    _pafTimerId: null,
    _pafSecondsLeft: 30,
    _pafHintData: null,
    _lockTimerId: null,
    _lockSecondsLeft: 10,
    _bankAnimRaf: 0,
    _preWalkPhase: 'question',
    selectedPoolGuess: null,
    _justClaimedPoolVal: null,
    _justJumpedPoolVal: null,
    _poolClaimAnimTimeout: null,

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
      clearTimeout(this._ataRevealTimeout);
      this._ataRevealTimeout = null;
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
      clearTimeout(this._poolClaimAnimTimeout);
      this._poolClaimAnimTimeout = null;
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
      this.round1OutOfPlay = [false, false, false, false, false, false, false, false, false, false];
      this._lastWonShuffleValue = null;
      this.selectedPoolGuess = null;
      this._justClaimedPoolVal = null;
      this._justJumpedPoolVal = null;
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
      this.usedLifelines = { ata: false };
      this.jumpsRemaining = 2;
      this.jumpsUsed = 0;
      this._jumpStep = 0;
      this._jumpFromPrompt = false;
      this.eliminated = { a: false, b: false, c: false, d: false };
      this.lockedOption = '';
      this.swappedOnCurrentQ = false;
      this._ataStep = 0;
      this._ataData = null;
      this._pafStep = 0;
      this._pafSecondsLeft = 30;
      this._pafHintData = null;
      $('.totalPrizeMoneyWonDiv').text(formatDollars(0));
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
    },

    clearOtherModesAndStage: function() {
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
      }
      if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
        window.RapidFireEngine.exitToSoloMode(false);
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

      $('#shuffleStageBanner, #shuffleCenterCard, #shuffleExplanationStrip, #shuffleSummaryOverlay, #shuffleAiExpandModal').stop(true, true).hide();
      $('#tournamentStageHUD, #tournamentStageBanner, #tournamentStageCoronation').stop(true, true).hide();
      $('#rapidFireStageHUD, #rapidFireStageBanner, #rapidFireSummaryOverlay').stop(true, true).hide();
      $('#superQuestionStageOverlay, #stageRulesOverlay, #soloEndSummaryModal').stop(true, true).hide();
      $('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') window.stopShuffleLozengeParticleBurst();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });
      $('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
      $('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');
      $('.fastestFingerContestantsDiv, #fastestContestant, .contestantNameAndLocationDiv, .lifeLinesLeftStrapDiv').stop(true, true).css('opacity', 0);
      $('.fastestFingerRevealOrderDiv').stop(true, true).css('right', '-760px');
      $('.moneyTreeDiv').removeClass('is-shuffle-tree');
      $('.moneyTreeTable').removeClass('tree-shuffle tree-shuffle-r1 tree-shuffle-r2');
      $('#shuffleTreeHeaderBanner, #shuffleR2TreeFooter').hide();
      $('#shuffleBtnMoneyTree, #btnTopTree').show();
      $('.shuffle-banner-util-row').removeClass('is-no-tree');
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
      $('#btn5050, #btnPAF').hide();

      var self = this;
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

      $('#shuffleSummaryOverlay').stop(true, true).hide();
      $('#shuffleStageBanner').stop(true, true).show();
      $('.moneyTreeDiv').addClass('is-shuffle-tree');
      $('#shuffleTreeHeaderBanner').show();
      this.renderShuffleMoneyTree();
      this.syncTreeLifelines();
      this.showCenterCard('loading', {});
      this.updateHUD();
      this.syncLifelineButtons();

      var hasLocalLang = (langCode !== 'en' && typeof window.hasLocalizedQuestionBank === 'function' && window.hasLocalizedQuestionBank(langCode));
      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      var localRecent = Array.isArray(window.__shuffleRecentStems) ? window.__shuffleRecentStems.slice(-40) : [];
      var globalRecent = (window.QuestionMemory && typeof window.QuestionMemory.getExcludeList === 'function')
        ? window.QuestionMemory.getExcludeList(55)
        : [];
      var excludeList = localRecent.concat(globalRecent).slice(-90);

      function applyShuffleFallback() {
        if (hasLocalLang && !(window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) && typeof window.getLocalizedShufflePack === 'function') {
          var localPack = window.getLocalizedShufflePack(langCode);
          if (localPack && Array.isArray(localPack.questions) && localPack.questions.length >= 14) {
            self.populateQuestions(localPack.questions, localPack.switchQuestions, { useAiPack: false });
            self.showRound1Intro();
            return;
          }
        }
        self.populateQuestions([], []);
        self.showRound1Intro();
      }

      $.ajax({
        type: 'POST',
        url: '/api/generate-questions?t=' + Date.now(),
        contentType: 'application/json; charset=utf-8',
        data: JSON.stringify({
          mode: 'shuffle',
          difficultyFilter: diffFilter,
          topic: topicFilter,
          language: langCode,
          excludeQuestions: excludeList,
          roundId: Date.now() + '-' + Math.floor(Math.random() * 1e6)
        }),
        dataType: 'json',
        timeout: 35000,
        success: function(data) {
          if (!self.isActive || self._runId !== runId) return;
          if (!data || data.success === false || !Array.isArray(data.questions) || data.questions.length < 14) {
            applyShuffleFallback();
            return;
          }
          if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !(window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck())) {
            window.QuestionMemory.remember(data.questions);
          }
          self.populateQuestions(data.questions, data.switchQuestions, { useAiPack: !hasLocalLang });
          self.showRound1Intro();
        },
        error: function() {
          if (!self.isActive || self._runId !== runId) return;
          applyShuffleFallback();
        }
      });
    },

    populateQuestions: function(serverMain, serverSwitch, options) {
      var opts = options || {};
      var seen = {};
      var r1 = [];
      var r2 = [];
      var sw = [];
      var rawMain = Array.isArray(serverMain) ? serverMain : [];
      var rawSwitch = Array.isArray(serverSwitch) ? serverSwitch : [];

      if (window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) {
        var cQs = window.CustomQuestionDeck.getActiveQuestions();
        for (var ci = 0; ci < cQs.length; ci++) {
          if (r1.length < 10) {
            var nc1 = validateAndNormalizeQuestion(cQs[ci], 1);
            if (nc1 && !seen[nc1.rawText]) { seen[nc1.rawText] = true; r1.push(nc1); }
          } else if (r2.length < 4) {
            var nc2 = validateAndNormalizeQuestion(cQs[ci], 2);
            if (nc2 && !seen[nc2.rawText]) { seen[nc2.rawText] = true; r2.push(nc2); }
          } else if (sw.length < 6) {
            var ncs = validateAndNormalizeQuestion(cQs[ci], 0);
            if (ncs && !seen[ncs.rawText]) { seen[ncs.rawText] = true; sw.push(ncs); }
          }
        }
      }

      if (opts.useAiPack !== false) {
        var aiPack = loadStoredAiPack();
        var aiR1 = shuffleArray(aiPack.round1 || []);
        for (var a1 = 0; a1 < aiR1.length && r1.length < 10; a1++) {
          var na1 = validateAndNormalizeQuestion(aiR1[a1], 1);
          if (na1 && !seen[na1.rawText]) {
            seen[na1.rawText] = true;
            na1.isAiExpanded = true;
            r1.push(na1);
          }
        }
        var aiR2 = aiPack.round2 || [];
        for (var a2 = 0; a2 < aiR2.length && r2.length < 4; a2++) {
          var na2 = validateAndNormalizeQuestion(aiR2[a2], 2);
          if (na2 && !seen[na2.rawText]) {
            seen[na2.rawText] = true;
            na2.isAiExpanded = true;
            r2.push(na2);
          }
        }
        var aiSw = shuffleArray(aiPack.switchPool || []);
        for (var asw = 0; asw < aiSw.length && sw.length < 8; asw++) {
          var nas = validateAndNormalizeQuestion(aiSw[asw], 0, 'switch');
          if (nas && !seen[nas.rawText]) {
            seen[nas.rawText] = true;
            nas.isAiExpanded = true;
            sw.push(nas);
          }
        }
      }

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
      // Randomly mix ~30% crisp visual flag & illustrated clue cards into Shuffle
      if (window.VisualClueBank && typeof window.VisualClueBank.mixIntoList === 'function') {
        var shuffleClueSeen = {};
        r1 = window.VisualClueBank.mixIntoList(r1, 0.30, shuffleClueSeen, { round: 1, difficulty: 'visual_clue' });
        if (r2.length > 0 && Math.random() < 0.75) {
          r2 = window.VisualClueBank.mixIntoList(r2, 0.25, shuffleClueSeen, { round: 2, difficulty: 'r2_visual_clue' });
        }
      }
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
      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ shuffleRound: 1, shuffleQ: 1, energyLift: true });
      }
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
      if (typeof window.pauseMoneyTreeBgVideo === 'function') window.pauseMoneyTreeBgVideo();
      $('#shuffleExplanationStrip').stop(true, true).hide();
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') window.stopShuffleLozengeParticleBurst();
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ shuffleRound: 2, shuffleQ: 11, energyLift: true });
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
      this._jumpStep = 0;
      this._jumpFromPrompt = false;
      this.selectedPoolGuess = null;
      this.eliminated = { a: false, b: false, c: false, d: false };
      this.closeAllActiveLifelineOverlays(true);

      if (window.GameVariables) {
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
      }

      window.__lightsDownLightingTheme = null;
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
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') window.stopShuffleLozengeParticleBurst();
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });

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
      if (typeof window.registerActiveQuestionText === 'function') {
        window.registerActiveQuestionText({
          question: q.q, a: q.a, b: q.b, c: q.c, d: q.d,
          category: resolvedCat, sourceLang: this._activeLangCode || 'en',
          en: q.en || null
        });
      }
      if (typeof window.hideQuestionImage === 'function') {
        window.hideQuestionImage();
      }
      if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !q.isCustomImported) {
        window.QuestionMemory.remember(q.q);
      }
      var activeLangS = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : (this._activeLangCode || 'en');
      if (activeLangS !== (this._activeLangCode || 'en') && typeof window.applyLiveLozengeLanguage === 'function') {
        window.applyLiveLozengeLanguage(activeLangS, { silent: true });
      }
      if (typeof window.fitLozengeTextForLanguage === 'function') {
        window.fitLozengeTextForLanguage();
      }

      // Lights Down on Q1 and Round 2 Q11–Q14; Q2–Q10 move directly into the question music bed without Lights Down
      var needsLightsDown = (idx === 0 || idx >= 10);
      if (needsLightsDown) {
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

      if (needsLightsDown && typeof showToastNotification === 'function') {
        showToastNotification('Lights Down (Q' + (idx + 1) + ')! Click "Reveal Question →" (or press →) when ready.');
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

      var qCurS = this.questions[this.currentIndex];
      if (qCurS && window.QuestionMedia && typeof window.QuestionMedia.apply === 'function') {
        window.QuestionMedia.apply(qCurS);
      }

      this.resumeQuestionBed();
      this.updateHUD();
      this.syncLifelineButtons();
    },

    revealOptions: function() {
      if (!this.isActive || this.phase !== 'question_prompt') return;
      this.phase = 'question';

      // Authentic WWTBAM stage strap geometry: question lifts to 220px, A/B & C/D settle at 0px
      // Reveal option letters, text, and diamonds immediately inside their lozenges as they slide in
      $('.answerGroupADiv .letterP, .answerGroupADiv .answerP, .answerGroupADiv .diagonalImg').stop(true, true).css('opacity', 1);
      $('.answerGroupBDiv .letterP, .answerGroupBDiv .answerP, .answerGroupBDiv .diagonalImg').stop(true, true).css('opacity', 1);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function() {
        $('.questionStrapDiv').transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
      });
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
      this.scheduleTimeout(function() {
        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
      }, 50);
      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('reveal', { step: 'all', durationMs: 600 });
      }

      this.resumeQuestionBed();
      this.updateHUD();
      this.syncLifelineButtons();
    },

    getCurrentQuestionBed: function() {
      if (this.round === 2 || this.qIndex >= 10) {
        var r2Idx = Math.max(0, Math.min(SHUFFLE_AUDIO.r2Beds.length - 1, this.qIndex - 10));
        return SHUFFLE_AUDIO.r2Beds[r2Idx];
      }
      return SHUFFLE_AUDIO.r1Bed;
    },

    resumeQuestionBed: function() {
      if (!this.isActive) return;
      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      var targetBed = this.getCurrentQuestionBed();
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

      var _sps = (typeof window.getPacingScale === 'function') ? window.getPacingScale() : 1.0;
      this.phase = 'locked';
      this.lockedOption = letter;
      this._lockSecondsLeft = Math.max(5, Math.round(10 * Math.min(1.5, _sps)));
      var upper = letter.toUpperCase();
      if (typeof lockInFinalAnswer === 'function') {
        lockInFinalAnswer(upper);
      } else {
        $('#answer' + upper + ' .finalImg').css('opacity', 1);
        $('#answer' + upper + ' .letterP, #answer' + upper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
      }
      if (typeof window.refreshStudioLightingFromState === 'function') {
        window.refreshStudioLightingFromState({ source: 'shuffle-lock', locked: true, shuffleRound: this.round, shuffleQ: this.qIndex + 1 });
      } else if (typeof window.setStudioPhase === 'function') {
        window.setStudioPhase('high_stakes', { source: 'shuffle-lock', locked: true });
      }

      if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound();
      if (typeof startLongActiveSound === 'function') {
        startLongActiveSound(SHUFFLE_AUDIO.finalAnswer);
      }
      this.scheduleTimeout(function() {
        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
      }, 180);

      if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
        window.AudienceAudio.playMurmur({ durationMs: Math.round(1900 * Math.max(0.6, _sps)), intensity: 0.68, tension: 0.64 });
      }

      if (this._lockTimerId) {
        clearInterval(this._lockTimerId);
        this._lockTimerId = null;
      }
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      var $nextBtn = $('#shuffleStageNextBtn');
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
          $nextBtn.text('Reveal Answer (' + Math.max(1, Number(self._lockSecondsLeft) || 1) + 's) →');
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
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-320px' }, 320, 'cubic-bezier(0.32, 0, 0.67, 0)');
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-320px' }, 320, 'cubic-bezier(0.32, 0, 0.67, 0)', finish);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '146px', rotateX: '-90deg' }, 180, 'cubic-bezier(0.4, 0, 1, 1)');
      this.scheduleTimeout(finish, 360);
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
      if (typeof window.clearAnswerLockAnimation === 'function') window.clearAnswerLockAnimation(true);

      if (isCorrect) {
        this.correctCount++;
        if (window.LifelineUndo && typeof window.LifelineUndo.clear === 'function') {
          window.LifelineUndo.clear();
        }
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(true, this.round === 2 ? (ROUND2_MILESTONES[this.qIndex - 10] || 0) : (this.bank || 0));
        }
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }

        if (this.round === 1) {
          if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
          playCueSound(SHUFFLE_AUDIO.r1RightAnswer, false);
          if (typeof window.setStudioLightsMilestonePulse === 'function') {
            window.setStudioLightsMilestonePulse(true);
          }
          if (typeof window.triggerCorrectAnswerLighting === 'function') {
            window.triggerCorrectAnswerLighting({ isMilestone: false, durationMs: 2400 });
          }
          if (typeof window.triggerStudioLedCue === 'function') {
            window.triggerStudioLedCue('correct-sweep', { durationMs: 1450 });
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
          var r2WinCue = (SHUFFLE_AUDIO.r2Correct && SHUFFLE_AUDIO.r2Correct[r2Idx]) || SHUFFLE_AUDIO.rightAnswer;
          playCueSound(r2WinCue, false);
          if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
            window.AudienceAudio.playApplause({
              durationMs: r2Idx === 3 ? 4200 : 2500,
              intensity: r2Idx === 3 ? 1.0 : 0.85
            });
          }
          if (typeof window.setStudioLightsMilestonePulse === 'function') {
            window.setStudioLightsMilestonePulse(true);
          }
          if (r2Idx === 3 && typeof window.triggerMillionaireWinLighting === 'function') {
            window.triggerMillionaireWinLighting();
          } else if (typeof window.triggerCorrectAnswerLighting === 'function') {
            window.triggerCorrectAnswerLighting({ isMilestone: true, durationMs: 2700 });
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
                var topPrizeStr = formatTopPrize();
                $('.totalPrizeMoneyWonDiv').text(topPrizeStr);
                if (typeof showTotalPrizeMoneyStrap === 'function') {
                  showTotalPrizeMoneyStrap(topPrizeStr);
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
        if (typeof window.triggerStudioLedCue === 'function') {
          window.triggerStudioLedCue('wrong-sweep');
        }
        playCueSound(SHUFFLE_AUDIO.wrongAnswer, false);
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.78 });
        }

        var consolation = this.round === 1 ? ROUND1_WRONG_PRIZE : ROUND2_WRONG_PRIZE;
        this.finalPrize = consolation;
        this.outcome = this.round === 1 ? 'wrong_r1' : 'wrong_r2';
        if (window.LifelineUndo && typeof window.LifelineUndo.clear === 'function') {
          window.LifelineUndo.clear();
        }
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(false, consolation);
        }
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
      var text = val >= 1000000 ? formatTopPrize() : formatDollars(val);
      $('.winningsP').html(text);
      if (badgeText) {
        $('#winStrapBonusBadge').text(badgeText).show();
      } else {
        $('#winStrapBonusBadge').hide().text('');
      }
      var $win = $('.winStrapDiv');
      clearTimeout(window.__shuffleWinSparkleTimeout);
      $win.removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega');
      if ($win.length && $win[0]) { void $win[0].offsetWidth; }
      $win.stop(true, true).transition({ perspective: 4096, bottom: '145px', rotateX: '90deg' }, 0).css('opacity', 1);
      $win.transition({ perspective: 4096, bottom: '71px', rotateX: '0deg' }, 300, 'cubic-bezier(0.22, 1, 0.36, 1)');
      $win.addClass('win-sparkle-active');
      if (typeof window.startWinStrapSparkleBurst === 'function') {
        window.startWinStrapSparkleBurst(false);
      }
      window.__shuffleWinSparkleTimeout = this.scheduleTimeout(function() {
        $win.removeClass('win-sparkle-active');
      }, 3100);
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
        $win.removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega');
        if (typeof window.stopShuffleLozengeParticleBurst === 'function') {
          window.stopShuffleLozengeParticleBurst();
        }
        var curCfgS = (typeof window.getCurrencyConfig === 'function') ? window.getCurrencyConfig() : { prefix: 'Pts ', suffix: '' };
        $('.winningsP').html(curCfgS.prefix + '---' + curCfgS.suffix);
        $('#winStrapBonusBadge').text('RANDOMIZING QUESTION ' + (slotIdx + 1) + ' VALUE...').show();
        $win.stop(true, true).transition({ perspective: 4096, bottom: '145px', rotateX: '90deg' }, 0).css('opacity', 1);
        $win.transition({ perspective: 4096, bottom: '71px', rotateX: '0deg' }, 280, 'ease-out');

        // Play "Shuffle Right Answer" while the money randomisation is happening
        playCueSound(SHUFFLE_AUDIO.rightAnswer, false);

        var finalizeReveal = function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
          self.round1Revealed[slotIdx] = assignedVal;
          self._lastWonShuffleValue = assignedVal;
          self._justClaimedPoolVal = assignedVal;
          if (self.selectedPoolGuess === assignedVal) {
            self.selectedPoolGuess = null;
          }
          clearTimeout(self._poolClaimAnimTimeout);
          self._poolClaimAnimTimeout = self.scheduleTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self._justClaimedPoolVal = null;
            self.renderRound1PoolChips();
          }, 1400);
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
          $win.removeClass('win-sparkle-active win-shuffle-burst win-value-low win-value-high win-value-mega');
          if (assignedVal >= 250000) {
            $win.addClass('win-value-mega');
          } else if (assignedVal >= 25000) {
            $win.addClass('win-value-high');
          } else if (assignedVal < 1000) {
            $win.addClass('win-value-low');
          }
          if ($win.length && $win[0]) { void $win[0].offsetWidth; }
          $win.addClass('win-sparkle-active win-shuffle-burst');
          if (window.StudioSFX && typeof window.StudioSFX.moneyRevealStinger === 'function') {
            window.StudioSFX.moneyRevealStinger(assignedVal);
          }
          if (typeof window.triggerLedColorSweep === 'function') {
            window.triggerLedColorSweep(assignedVal >= 25000 ? 'correct_reveal' : (assignedVal >= 1000 ? 'option_reveal' : 'wrong_reveal'));
          }
          if (typeof window.startWinStrapSparkleBurst === 'function') {
            window.startWinStrapSparkleBurst(assignedVal >= 250000);
          }
          if (typeof window.startShuffleLozengeParticleBurst === 'function') {
            window.startShuffleLozengeParticleBurst(assignedVal);
          }
          clearTimeout(window.__shuffleWinSparkleTimeout);
          clearTimeout(window.__shuffleLozengeBurstClassTimeout);
          window.__shuffleLozengeBurstClassTimeout = self.scheduleTimeout(function() {
            $win.removeClass('win-shuffle-burst win-sparkle-active');
          }, 3100);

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

        var liteMode = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode());
        if (prefersReducedMotion()) {
          finalizeReveal();
          return;
        }

        var ticks = 0;
        var totalTicks = liteMode ? 12 : 16;
        var tickIntervalMs = liteMode ? 95 : 78;
        var $winP = $('.winningsP');
        var spinInterval = setInterval(function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken) {
            clearInterval(spinInterval);
            return;
          }
          ticks++;
          if (!document.hidden) {
            var sample = remainingPool[Math.floor(Math.random() * remainingPool.length)];
            $winP.html(formatDollars(sample));
            if (window.StudioSFX && typeof window.StudioSFX.moneySpinTick === 'function') {
              window.StudioSFX.moneySpinTick(ticks / totalTicks);
            }
          }
          if (ticks >= totalTicks) {
            clearInterval(spinInterval);
            finalizeReveal();
          }
        }, tickIntervalMs);
        self._intervals.push(spinInterval);
      });
    },

    showExplanationStrip: function(q, opts) {
      var $strip = $('#shuffleExplanationStrip');
      if (!$strip.length) return;
      var nextLbl = (opts && opts.nextLabel) || 'Continue →';
      var kicker = (opts && opts.kicker) || 'FUN FACT';
      var kickerColor = (opts && opts.kickerColor) || '#38bdf8';
      var fact = q && q.explanation ? String(q.explanation).replace(/<[^>]*>/g, '').trim() : '';
      var html = ''
        + '<div style="text-align:left;flex:1;min-width:0;">'
        + '  <div style="font-size:11px;font-weight:800;color:' + kickerColor + ';text-transform:uppercase;">' + escapeHtml(kicker) + '</div>'
        + (fact ? ('  <div style="font-size:12.5px;color:#e2e8f0;line-height:1.38;margin-top:2px;">' + escapeHtml(fact) + '</div>') : '')
        + '</div>'
        + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" style="flex-shrink:0;" onclick="ShuffleEngine.advanceStep();">' + escapeHtml(nextLbl) + '</button>';
      $strip.html(html).stop(true, true).fadeIn(220);
    },

    animateBankTo: function(fromVal, toVal) {
      if (this._bankAnimRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._bankAnimRaf);
        this._bankAnimRaf = 0;
      }
      var self = this;
      var $bannerBank = $('#shuffleBannerBankText');
      var $treeHdr = $('#shuffleTreeHeaderBanner');
      var $tpmWon = $('.totalPrizeMoneyWonDiv');
      var applyBankLabel = function(v) {
        var fmt = v >= 1000000 ? formatTopPrize() : formatDollars(v);
        $bannerBank.text('BANK: ' + fmt);
        if (!self.outcome) {
          $tpmWon.text(fmt);
        }
        var hdr = self.round === 1
          ? ('SHUFFLE TREE (Q1–Q10) · BANK: ' + fmt)
          : (formatTopPrize() + ' TREE (Q11–Q14) · BANK: ' + fmt);
        $treeHdr.text(hdr);
      };
      var isLite = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode());
      if (prefersReducedMotion() || document.hidden || isLite || fromVal === toVal) {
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
      } else if (this.phase === 'jump_flow') {
        this.useJump();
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
      playCueSound(this.round === 1 ? SHUFFLE_AUDIO.walkAwayR1 : SHUFFLE_AUDIO.walkAwayR2, false);
      if (typeof window.triggerWalkAwayLighting === 'function') {
        window.triggerWalkAwayLighting();
      }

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
      var delayMs = this._preWalkPhase === 'question_ready' ? 2000 : 2400;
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
      return this.isActive && this.phase === 'question' && !this.lockedOption && !this._jumpStep;
    },

    canJumpNow: function() {
      if (!this.isActive) return false;
      if (this._jumpStep > 0) return true; // Keep enabled through Steps 2, 3, 4, and 5
      if (this.jumpsRemaining <= 0) return false;
      if (this.qIndex >= 13) return false; // Cannot be used on the $1,000,000 question (Q14)
      return (this.phase === 'question_prompt' || this.phase === 'question') && !this.lockedOption;
    },

    triggerJumpHugeGlint: function() {
      var $straps = $('.questionStrapDiv, .answerStrapDiv');
      if (!$straps.length) return;
      clearTimeout(this._jumpGlintTimeout);
      $straps.removeClass('jump-huge-glint');
      $straps.each(function() { void this.offsetWidth; });
      $straps.addClass('jump-huge-glint');
      this._jumpGlintTimeout = this.scheduleTimeout(function() {
        $straps.removeClass('jump-huge-glint');
      }, 3150);
    },

    toggleTotalPrizeMoney: function() {
      if (!this.isActive) return false;
      var displayAmount = (this.outcome === 'millionaire')
        ? formatTopPrize()
        : ((this.outcome === 'walked' || this.outcome === 'wrong_r1' || this.outcome === 'wrong_r2')
          ? formatDollars(this.finalPrize || 0)
          : formatDollars(this.bank || 0));
      if (window.GameVariables && window.GameVariables.IsTotalPrizeMoneyShowing) {
        if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      } else {
        if (typeof showTotalPrizeMoneyStrap === 'function') showTotalPrizeMoneyStrap(displayAmount);
      }
      return true;
    },

    showJumpedLozenge: function(val, badgeText) {
      var text = val >= 1000000 ? formatTopPrize() : formatDollars(val);
      $('.winningsP').html(text);
      if (badgeText) {
        $('#winStrapBonusBadge').text(badgeText).show();
      } else {
        $('#winStrapBonusBadge').hide().text('');
      }
      var $win = $('.winStrapDiv');
      clearTimeout(window.__shuffleWinSparkleTimeout);
      clearTimeout(window.__shuffleLozengeBurstClassTimeout);
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') {
        window.stopShuffleLozengeParticleBurst();
      }
      $win.removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-value-low win-value-high win-value-mega').addClass('win-jumped-out');
      if ($win.length && $win[0]) { void $win[0].offsetWidth; }
      $win.stop(true, true).transition({ perspective: 4096, bottom: '145px', rotateX: '90deg' }, 0).css('opacity', 1);
      $win.transition({ perspective: 4096, bottom: '71px', rotateX: '0deg' }, 300, 'cubic-bezier(0.22, 1, 0.36, 1)');
    },

    useJump: function() {
      if (!this.isActive) return false;
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      var slotIdx = this.qIndex;
      var q = this.questions[slotIdx];
      var isRound1 = (this.round === 1);

      // Step 1: Activating Jump the Question (Switch Activate soundtrack)
      if (this._jumpStep === 0) {
        if (this.jumpsRemaining <= 0) {
          if (typeof showToastNotification === 'function') {
            showToastNotification('Both Jump the Question lifelines have already been used this game.');
          }
          return false;
        }
        if (this.qIndex >= 13) {
          if (typeof showToastNotification === 'function') {
            showToastNotification('Jump the Question cannot be used on the ' + formatDollars(1000000) + ' question.');
          }
          return false;
        }
        if ((this.phase !== 'question_prompt' && this.phase !== 'question') || this.lockedOption) {
          if (typeof showToastNotification === 'function') {
            showToastNotification('Reveal the question first before jumping it.');
          }
          return false;
        }

        // Remember if options were hidden so Step 2 can reveal the answer cleanly
        var jumpedFromPrompt = (this.phase === 'question_prompt');

        // Consume one Jump charge; DO NOT reinstate any lifelines already used on this question
        this.jumpsRemaining = Math.max(0, this.jumpsRemaining - 1);
        this.jumpsUsed++;
        this.hideMoneyTree();
        this.closeAllActiveLifelineOverlays(true);
        this.clearAsyncHandles();

        if (this.questionResults[slotIdx]) {
          this.questionResults[slotIdx].status = 'jumped';
        }

        this._jumpFromPrompt = jumpedFromPrompt;
        this._jumpStep = 1;
        this.phase = 'jump_flow';

        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof startLifelineActiveSound === 'function') {
          startLifelineActiveSound(SHUFFLE_AUDIO.stqActivate);
        }
        if (typeof showLifeLineCentered === 'function') {
          showLifeLineCentered('#jumpLifeLineCenterImg');
        }
        if (window.StudioSFX && typeof window.StudioSFX.jumpActivate === 'function') {
          window.StudioSFX.jumpActivate();
        } else if (window.StudioSFX && typeof window.StudioSFX.lifeline === 'function') {
          window.StudioSFX.lifeline();
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
          window.AudienceAudio.playMurmur({ durationMs: 1400, intensity: 0.56, tension: 0.42 });
        }
        if (typeof window.syncLifelineBorderGlint === 'function') {
          window.syncLifelineBorderGlint();
        }
        if (typeof window.updateStudioLighting === 'function') {
          window.updateStudioLighting();
        }
        if (typeof window.triggerLedColorSweep === 'function') {
          window.triggerLedColorSweep('music_drop');
        }
        // Start the left-to-right black wipe and huge 3s glint on the exact same frame
        $('.stageContainerDiv').addClass('shuffle-jump-active');
        this.triggerJumpHugeGlint();

        this.updateHUD();
        this.syncLifelineButtons();
        if (typeof showToastNotification === 'function') {
          showToastNotification('⬆ Jump Activated (1/5)! Click "Reveal Answer →" or press [J] / [→].');
        }
        return true;
      }

      // Step 2: Revealing the answer (Switch Answer Reveal soundtrack)
      if (this._jumpStep === 1) {
        this._jumpStep = 2;
        var corrUpper = String((q && q.correct) || 'a').toUpperCase();

        if (this._jumpFromPrompt) {
          $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '220px' }, 240, 'ease-out');
          $('.answerGroupADiv, .answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 240, 'ease-out');
          $('.answerStrapDiv .letterP, .answerStrapDiv .answerP, .answerStrapDiv .diagonalImg').css('opacity', 1);
          this._jumpFromPrompt = false;
        }

        if (typeof revealNormalToCorrectAnswerStep1 === 'function') {
          revealNormalToCorrectAnswerStep1(corrUpper);
        } else {
          $('#answer' + corrUpper + ' .correctImg').css('opacity', 1);
        }
        if (typeof startLifelineActiveSound === 'function') {
          startLifelineActiveSound(SHUFFLE_AUDIO.stqAnswerReveal);
        }
        if (typeof window.triggerLedColorSweep === 'function') {
          window.triggerLedColorSweep('correct_reveal');
        }

        this.updateHUD();
        this.syncLifelineButtons();
        if (typeof showToastNotification === 'function') {
          showToastNotification('✅ Correct Answer Was (' + corrUpper + ') (2/5)! Click "Hide Question →" or press [J] / [→].');
        }
        return true;
      }

      // Step 3: Lozenge disappears & money is put out of play (Switch Question Gone soundtrack)
      if (this._jumpStep === 2) {
        this._jumpStep = 3;

        if (typeof hideLifeLineCentered === 'function') {
          hideLifeLineCentered();
        }
        if (typeof startLifelineActiveSound === 'function') {
          startLifelineActiveSound(SHUFFLE_AUDIO.stqQuestionGone);
        }

        if (isRound1) {
          var lostVal = this.round1AssignedValues[slotIdx];
          this.round1Revealed[slotIdx] = lostVal;
          this.round1OutOfPlay[slotIdx] = true;
          this._justJumpedPoolVal = lostVal;
          if (this.selectedPoolGuess === lostVal) {
            this.selectedPoolGuess = null;
          }
          clearTimeout(this._poolClaimAnimTimeout);
          this._poolClaimAnimTimeout = this.scheduleTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self._justJumpedPoolVal = null;
            self.renderRound1PoolChips();
          }, 1600);
        }

        this.eliminated = { a: false, b: false, c: false, d: false };
        if (window.GameVariables) {
          window.GameVariables.AnswerAIsOut = false;
          window.GameVariables.AnswerBIsOut = false;
          window.GameVariables.AnswerCIsOut = false;
          window.GameVariables.AnswerDIsOut = false;
        }

        var doneClear = false;
        var finishClear = function() {
          if (doneClear) return;
          doneClear = true;
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self._jumpStep !== 3) return;
          if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
          if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
          $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
          $('.answerP').css({ color: '#FFFFFF', 'text-shadow': '2px 2px 0px black', opacity: 0 });
          $('.letterP').css({ color: '#EA932C', 'text-shadow': '2px 2px 0px black', opacity: 0 });
          $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');
        };

        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-412px' }, 375, 'linear');
        $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-412px' }, 375, 'linear');
        $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px' }, 375, 'linear', finishClear);
        this.scheduleTimeout(finishClear, 410);

        this.updateHUD();
        this.syncLifelineButtons();
        if (typeof showToastNotification === 'function') {
          showToastNotification('Question Hidden (3/5)! Click "Reveal Money Value →" or press [J] / [→].');
        }
        return true;
      }

      // Step 4: Reveal the money lozenge showing the skipped amount put out of play
      if (this._jumpStep === 3) {
        this._jumpStep = 4;

        $('.questionStrapDiv, .answerGroupADiv, .answerGroupBDiv').stop(true, true);
        if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
        if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
        $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
        $('.answerP').css({ color: '#FFFFFF', 'text-shadow': '2px 2px 0px black', opacity: 0 });
        $('.letterP').css({ color: '#EA932C', 'text-shadow': '2px 2px 0px black', opacity: 0 });
        $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');

        var jumpedVal = isRound1 ? this.round1AssignedValues[slotIdx] : ROUND2_MILESTONES[slotIdx - 10];
        if (typeof jumpedVal === 'number' && typeof this.showJumpedLozenge === 'function') {
          this.showJumpedLozenge(jumpedVal, 'JUMPED · OUT OF PLAY');
        }
        if (window.StudioSFX && typeof window.StudioSFX.jumpMoneyOut === 'function') {
          window.StudioSFX.jumpMoneyOut();
        }
        if (typeof window.triggerLedColorSweep === 'function') {
          window.triggerLedColorSweep('wrong_reveal');
        }

        this.updateHUD();
        this.syncLifelineButtons();
        if (typeof showToastNotification === 'function') {
          if (isRound1) {
            var outAmt = formatDollars(this.round1AssignedValues[slotIdx]);
            showToastNotification('Money Out of Play (4/5)! ' + outAmt + ' is out of play (Bank: ' + formatDollars(this.bank) + '). Click "' + (slotIdx >= 9 ? 'Continue to Round 2 →' : 'Next Question →') + '" or press [J] / [→].');
          } else {
            var r2Amt = formatDollars(ROUND2_MILESTONES[slotIdx - 10]);
            showToastNotification('Money Out of Play (4/5)! ' + r2Amt + ' is out of play (Bank stays ' + formatDollars(this.bank) + '). Click "Next Question →" or press [J] / [→].');
          }
        }
        return true;
      }

      // Step 5: Next question appears (Switch New Question soundtrack)
      if (this._jumpStep === 4) {
        this._jumpStep = 0;
        this._jumpFromPrompt = false;

        if (typeof hideAmountWon === 'function') hideAmountWon();
        $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });

        if (isRound1 && slotIdx >= 9) {
          this.showRound2Intro();
          if (typeof startLifelineActiveSound === 'function') {
            startLifelineActiveSound(SHUFFLE_AUDIO.stqNewQuestion);
          }
          this.syncLifelineButtons();
          return true;
        }

        var nextIdx = slotIdx + 1;
        if (nextIdx >= this.questions.length) {
          this.showSummary();
          return true;
        }

        this.clearAsyncHandles();
        this._qToken = (this._qToken || 0) + 1;
        this.qIndex = nextIdx;
        this.round = nextIdx < 10 ? 1 : 2;
        this.phase = 'question_prompt';
        this.lockedOption = '';
        this.swappedOnCurrentQ = false;
        this.selectedPoolGuess = null;
        this.eliminated = { a: false, b: false, c: false, d: false };

        if (window.GameVariables) {
          window.GameVariables.AnswerAIsOut = false;
          window.GameVariables.AnswerBIsOut = false;
          window.GameVariables.AnswerCIsOut = false;
          window.GameVariables.AnswerDIsOut = false;
        }

        window.__lightsDownLightingTheme = null;
        if (typeof window.clearWrongAnswerLighting === 'function') {
          window.clearWrongAnswerLighting();
        }
        if (typeof window.setStudioLightsMilestonePulse === 'function') {
          window.setStudioLightsMilestonePulse(false);
        }
        if (typeof window.updateStudioLighting === 'function') {
          window.updateStudioLighting({ shuffleRound: this.round, shuffleQ: nextIdx + 1 });
        }

        var nextQ = this.questions[nextIdx];
        var resolvedCat = (typeof window.resolveQuestionCategoryTag === 'function')
          ? window.resolveQuestionCategoryTag(nextQ.category, nextQ.q)
          : (nextQ.category || 'General Knowledge');
        nextQ.category = resolvedCat;
        if (this.questionResults[nextIdx]) {
          this.questionResults[nextIdx].category = resolvedCat;
        }
        if (typeof window.updateQuestionStrapCategory === 'function') {
          window.updateQuestionStrapCategory(resolvedCat);
        }

        if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
        $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
        $('.answerP').css({ color: '#FFFFFF', 'text-shadow': '2px 2px 0px black', opacity: 0 });
        $('.letterP').css({ color: '#EA932C', 'text-shadow': '2px 2px 0px black', opacity: 0 });
        $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');

        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
        $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
        $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);

        // Restore normal lozenge color (NOT black) when the new question arrives
        clearTimeout(this._jumpGlintTimeout);
        $('.stageContainerDiv').removeClass('shuffle-jump-active');
        $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');

        $('.questionTd').html(nextQ.q);
        $('#answerA .answerP').html(nextQ.a);
        $('#answerB .answerP').html(nextQ.b);
        $('#answerC .answerP').html(nextQ.c);
        $('#answerD .answerP').html(nextQ.d);
        if (typeof window.registerActiveQuestionText === 'function') {
          window.registerActiveQuestionText({
            question: nextQ.q, a: nextQ.a, b: nextQ.b, c: nextQ.c, d: nextQ.d,
            category: nextQ.category || 'General Knowledge', sourceLang: this._activeLangCode || 'en',
            en: nextQ.en || null
          });
        }
        var activeLangJ = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : (this._activeLangCode || 'en');
        if (activeLangJ !== (this._activeLangCode || 'en') && typeof window.applyLiveLozengeLanguage === 'function') {
          window.applyLiveLozengeLanguage(activeLangJ, { silent: true });
        }
        if (typeof window.fitLozengeTextForLanguage === 'function') {
          window.fitLozengeTextForLanguage();
        }

        if (typeof revealQuestionAndAnswerStraps === 'function') {
          revealQuestionAndAnswerStraps();
        } else {
          $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
        }
        $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '62px' }, 650, 'cubic-bezier(0.5, 2, 0.5, 1)');

        if (typeof startLifelineActiveSound === 'function') {
          startLifelineActiveSound(SHUFFLE_AUDIO.stqNewQuestion);
        }

        if (typeof window.syncLifelineBorderGlint === 'function') {
          window.syncLifelineBorderGlint();
        }
        this.updateHUD();
        this.syncLifelineButtons();
        if (typeof showToastNotification === 'function') {
          var nextNote = this.round === 2 ? (' (' + formatDollars(ROUND2_MILESTONES[nextIdx - 10]) + ')') : '';
          showToastNotification('✨ Question ' + (nextIdx + 1) + nextNote + ' Loaded (5/5)! Click "Reveal Options →" or press [→].');
        }
        return true;
      }

      return false;
    },

    closeAllActiveLifelineOverlays: function(silent) {
      if (this._pafTimerId) {
        clearInterval(this._pafTimerId);
        this._pafTimerId = null;
      }
      this._pafStep = 0;
      $('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
      $('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');

      clearTimeout(this._ataVoteTimeout);
      this._ataVoteTimeout = null;
      clearTimeout(this._ataRevealTimeout);
      this._ataRevealTimeout = null;
      if (typeof window.stopATAVotingSimulation === 'function') {
        window.stopATAVotingSimulation();
      }
      if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
        window.setStudioLightsAudienceVotingPulse(false);
      }
      this._ataStep = 0;
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });

      this._jumpStep = 0;
      this._jumpFromPrompt = false;
      clearTimeout(this._jumpGlintTimeout);
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
      if (typeof hideLifeLineCentered === 'function') {
        hideLifeLineCentered();
      }
      $('#shuffleBtnJump .shuffle-jump-label').text('Jump Question');

      if (typeof window.syncLifelineBorderGlint === 'function') {
        window.syncLifelineBorderGlint();
      }
      if (!silent) {
        this.resumeQuestionBed();
      }
    },

    use5050: function() {
      if (typeof showToastNotification === 'function') {
        showToastNotification('50:50 is not available in Shuffle Format.');
      }
      return false;
    },

    useSTQ: function() {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Switch the Question is not available in Shuffle Format.');
      }
      return false;
    },

    usePAF: function() {
      if (typeof showToastNotification === 'function') {
        showToastNotification('Phone-A-Friend is not available in Shuffle Format.');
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
      $('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
      $('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');
      this.scheduleTimeout(function() {
        if (this._pafStep === 0) {
          $('.pafClockTimeDiv>span').text('30');
          $('#pafBarTimer0Img').css('opacity', 0);
        }
      }, 420);
      this.syncLifelineButtons();
      if (typeof window.syncLifelineBorderGlint === 'function') {
        window.syncLifelineBorderGlint();
      }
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
        if (window.LifelineUndo && typeof window.LifelineUndo.capture === 'function') {
          window.LifelineUndo.capture({ type: 'shuffle_ata', level: (this.qIndex || 0) + 1 });
        }
        this.hideMoneyTree();
        this.syncLifelineButtons();
        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof startLifelinePassiveSound === 'function') {
          startLifelinePassiveSound(SHUFFLE_AUDIO.ataStart);
          if (window.GameVariables && window.GameVariables.LifelinePassiveSound) {
            window.GameVariables.LifelinePassiveSound.loop = true;
          }
        }
        if (typeof slideInATAGraph === 'function') slideInATAGraph();
        if (typeof window.syncLifelineBorderGlint === 'function') {
          window.syncLifelineBorderGlint();
        }
        return true;
      } else if (this._ataStep === 1) {
        this._ataStep = 2;
        if (typeof startLifelineActiveSound === 'function') startLifelineActiveSound(SHUFFLE_AUDIO.ataVoting);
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
        clearTimeout(this._ataRevealTimeout);
        this._ataRevealTimeout = null;
        this._ataStep = 2.5;
        if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound();
        if (typeof startLifelineActiveSound === 'function') {
          startLifelineActiveSound(SHUFFLE_AUDIO.ataResult);
        }
        $('#ataOverlayStatusBadge').text('RESULTS IN');
        $('#ataOverlaySummary').text('Locking in audience vote...');
        $('#ataOverlayActionBtn').text('Reveal Now');
        var selfReveal = this;
        var rIdReveal = this._runId;
        var qTokReveal = this._qToken;
        this._ataRevealTimeout = setTimeout(function() {
          selfReveal._ataRevealTimeout = null;
          if (!selfReveal.isActive || selfReveal._runId !== rIdReveal || selfReveal._qToken !== qTokReveal || selfReveal._ataStep !== 2.5) {
            return;
          }
          selfReveal._ataStep = 3;
          if (typeof window.setStudioLightsAudienceVotingPulse === 'function') {
            window.setStudioLightsAudienceVotingPulse(false);
          }
          selfReveal.renderATAResults();
        }, 2000);
        return true;
      } else if (this._ataStep === 2.5) {
        clearTimeout(this._ataRevealTimeout);
        this._ataRevealTimeout = null;
        this._ataStep = 3;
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
      clearTimeout(this._ataRevealTimeout);
      this._ataRevealTimeout = null;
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
      if (typeof window.syncLifelineBorderGlint === 'function') {
        window.syncLifelineBorderGlint();
      }
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this.scheduleTimeout(function() {
        if (self.isActive && self._runId === runId && self._qToken === qToken && self.phase === 'question') {
          self.resumeQuestionBed();
        }
      }, 350);
    },

    /* =========================================================================
     * SHUFFLE MONEY TREE (14 LEVELS + LOOPING BACKGROUND VIDEO) & STAGE CONTROLS
     * ========================================================================= */
    renderShuffleMoneyTree: function() {
      var $table = $('.moneyTreeTable');
      if (!$table.length) return;

      var isRound2Tree = (this.round === 2 || this.qIndex >= 10);
      if (isRound2Tree) {
        this.hideMoneyTree();
        if (typeof window.pauseMoneyTreeBgVideo === 'function') window.pauseMoneyTreeBgVideo();
        $('.moneyTreeDiv').removeClass('is-shuffle-tree');
        $table.removeClass('tree-10q tree-shuffle tree-shuffle-r1 tree-shuffle-r2').empty();
        $('#shuffleTreeHeaderBanner, #shuffleR2TreeFooter').hide();
        return;
      }

      var html = '';
      for (var lvl = 10; lvl >= 1; lvl--) {
        var idx = lvl - 1;
        var qObj = this.questions[idx];
        var qRes = this.questionResults[idx];
        var catName = (qObj && qObj.category ? String(qObj.category) : (qRes && qRes.category ? String(qRes.category) : 'General Knowledge')).toUpperCase();

        var isJumped = !!(this.round1OutOfPlay && this.round1OutOfPlay[idx]);
        var isWon = (this.round1Revealed[idx] !== null) && !isJumped;
        var wonVal = this.round1Revealed[idx];
        var isLost = !!(qRes && qRes.status === 'lost');
        var isCurrent = (this.qIndex === idx) && !isWon && !isJumped && !isLost && this.phase !== 'summary' && this.phase !== 'idle' && this.phase !== 'loading';

        var trClass = '';

        if (isCurrent) {
          trClass = 'mt-row-current';
        } else if (isWon) {
          trClass = 'mt-shuffle-won mt-row-cleared';
        } else if (isJumped) {
          trClass = 'mt-shuffle-jumped';
        } else if (isLost) {
          trClass = 'mt-shuffle-lost';
        }

        // Round 1 (Q1-Q10): Category only before resolved, CATEGORY -- $VALUE after won, CATEGORY -- $VALUE (OUT) after jumped
        var displayLabel = isWon
          ? (escapeHtml(catName) + ' -- ' + formatDollars(wonVal))
          : (isJumped ? (escapeHtml(catName) + ' -- ' + formatDollars(wonVal) + ' (OUT)') : escapeHtml(catName));

        html += "<tr id='moneyTreeTr" + lvl + "' class='" + trClass + "'>";
        html += "<td class='moneyTreeLevelTd'>" + lvl + "</td>";
        html += "<td class='moneyTreeDiagonalTd'></td>";
        html += "<td class='moneyTreeAmountTd'>" + displayLabel + "</td>";
        html += '</tr>';
      }

      $table
        .removeClass('tree-10q tree-shuffle tree-shuffle-r1 tree-shuffle-r2')
        .addClass('tree-shuffle-r1')
        .html(html);

      $('#shuffleTreeHeaderBanner').text('SHUFFLE TREE (Q1–Q10) · BANK: ' + formatDollars(this.bank));
      $('#shuffleR2TreeFooter').hide();
    },

    syncTreeLifelines: function() {
      if (!this.isActive) return;
      $('.pafLifeLine').stop(true, true).hide();
      $('.ffLifeLine').stop(true, true).hide();
      $('.stqLifeLine').stop(true, true).hide();
      $('.ataLifeLine').stop(true, true).show().css({ left: '143px', opacity: 1 });
      $('.ataLifeLine .lifelineUsedImg').css('opacity', this.usedLifelines.ata ? 1 : 0);

      var jump1Used = (this.jumpsUsed >= 1) || (this.jumpsRemaining <= 1);
      var jump2Used = (this.jumpsUsed >= 2) || (this.jumpsRemaining <= 0);
      var $j1 = $('.jumpLifeLine1');
      var $j2 = $('.jumpLifeLine2');
      $j1.stop(true, true).show().css({ left: '323px', opacity: 1 }).toggleClass('is-used', jump1Used);
      $j1.find('.lifelineUsedImg').css('opacity', jump1Used ? 1 : 0);
      $j2.stop(true, true).show().css({ left: '503px', opacity: 1 }).toggleClass('is-used', jump2Used);
      $j2.find('.lifelineUsedImg').css('opacity', jump2Used ? 1 : 0);
    },

    showMoneyTree: function() {
      if (!this.isActive) return false;
      if (this.round === 2 || this.qIndex >= 10) {
        this.hideMoneyTree();
        return false;
      }
      $('.moneyTreeDiv').addClass('is-shuffle-tree');
      $('#shuffleTreeHeaderBanner').show();
      this.renderShuffleMoneyTree();
      this.syncTreeLifelines();
      if (typeof slideInMoneyTree === 'function') {
        slideInMoneyTree();
      }
      $('#shuffleBtnMoneyTree').addClass('is-tree-open');
      return true;
    },

    hideMoneyTree: function() {
      if (typeof slideOutMoneyTree === 'function') {
        slideOutMoneyTree();
      }
      $('#shuffleBtnMoneyTree').removeClass('is-tree-open');
    },

    toggleMoneyTree: function() {
      if (!this.isActive) return false;
      if (this.round === 2 || this.qIndex >= 10) {
        this.hideMoneyTree();
        return false;
      }
      if (window.GameVariables && window.GameVariables.IsMoneyTreeShowing) {
        this.hideMoneyTree();
      } else {
        this.showMoneyTree();
      }
      return true;
    },

    syncLifelineButtons: function() {
      if (!this.isActive) return;
      var allowUse = this.canUseLifelineNow();

      var map = [
        { key: 'ata', hudId: '#shuffleBtnATA', deckId: '#btnATA' }
      ];
      for (var i = 0; i < map.length; i++) {
        var m = map[i];
        var used = !!this.usedLifelines[m.key];
        var inFlow = (m.key === 'ata' && this._ataStep > 0);
        var disabled = (used && !inFlow) || (!allowUse && !inFlow);
        $(m.hudId).prop('disabled', disabled).toggleClass('is-used', used && !inFlow).toggleClass('is-live', inFlow);
        $(m.deckId).toggleClass('btn-used', used && !inFlow);
      }

      var $jumpBtn = $('#shuffleBtnJump');
      var $jumpLabel = $jumpBtn.find('.shuffle-jump-label');
      var $jumpCount = $('#shuffleJumpCount');
      if ($jumpBtn.length) {
        var isMillionQ = (this.qIndex >= 13);
        var jumpInFlow = (this._jumpStep > 0);
        var noJumps = (this.jumpsRemaining <= 0);
        var canJump = this.canJumpNow();
        $jumpBtn
          .prop('disabled', !canJump)
          .toggleClass('is-used', noJumps && !jumpInFlow)
          .toggleClass('is-live', jumpInFlow)
          .toggleClass('is-q14-locked', isMillionQ && !noJumps && !jumpInFlow);
        if (jumpInFlow) {
          $jumpLabel.text('Step ' + Math.min(5, this._jumpStep + 1) + '/5');
          $jumpCount.text('STEP ' + this._jumpStep + '/5');
          $jumpBtn.attr('title', 'Advance Jump the Question (Key: J or →)');
        } else if (noJumps) {
          $jumpLabel.text('Jump Question');
          $jumpCount.text('0 LEFT');
          $jumpBtn.attr('title', 'Jump the Question — No charges remaining');
        } else if (isMillionQ) {
          $jumpLabel.text('Jump Question');
          $jumpCount.text(formatDollars(1000000, { compact: true }) + ' LOCKED');
          $jumpBtn.attr('title', 'Jump the Question cannot be used on the ' + formatDollars(1000000) + ' question');
        } else {
          $jumpLabel.text('Jump Question');
          $jumpCount.text(this.jumpsRemaining + ' LEFT');
          $jumpBtn.attr('title', 'Jump the Question (Key: J) — Skip this question; its money is put out of play');
        }
      }

      this.syncTreeLifelines();
      if (typeof window.syncLifelineAvailabilityPulse === 'function') {
        window.syncLifelineAvailabilityPulse();
      }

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
      $('#shuffleBannerBankText').text('BANK: ' + formatDollars(this.bank));
      if (!this.outcome) {
        $('.totalPrizeMoneyWonDiv').text(formatDollars(this.bank));
      } else if (this.outcome === 'millionaire') {
        $('.totalPrizeMoneyWonDiv').text(formatTopPrize());
      } else {
        $('.totalPrizeMoneyWonDiv').text(formatDollars(this.finalPrize || 0));
      }
      this.updateAiPackHud();

      // Action button visibility on left banner
      var $nextBtn = $('#shuffleStageNextBtn');
      if (this.phase === 'jump_flow') {
        if (this._jumpStep === 1) {
          $nextBtn.text('Reveal Answer →').show();
        } else if (this._jumpStep === 2) {
          $nextBtn.text('Hide Question →').show();
        } else if (this._jumpStep === 3) {
          $nextBtn.text('Reveal Money Value →').show();
        } else if (this._jumpStep === 4) {
          $nextBtn.text(this.round === 1 && this.qIndex >= 9 ? 'Continue to Round 2 →' : 'Next Question →').show();
        } else {
          $nextBtn.hide();
        }
      } else if (this.phase === 'locked') {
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

      if (this.phase === 'jump_flow') {
        var jumpQ = this.questions[this.qIndex];
        var jumpCorrUp = (jumpQ && jumpQ.correct) ? String(jumpQ.correct).toUpperCase() : '';
        if (this._jumpStep === 1) {
          $('#shuffleHudSafetyNote').text('JUMP 1/5 · Reveal Answer');
        } else if (this._jumpStep === 2) {
          $('#shuffleHudSafetyNote').text('JUMP 2/5 · (' + jumpCorrUp + ') · Hide Q');
        } else if (this._jumpStep === 3) {
          $('#shuffleHudSafetyNote').text('JUMP 3/5 · Reveal Value');
        } else if (this._jumpStep === 4) {
          var lostStr = this.round === 1
            ? formatDollars(this.round1AssignedValues[this.qIndex])
            : formatDollars(ROUND2_MILESTONES[this.qIndex - 10]);
          $('#shuffleHudSafetyNote').text('JUMP 4/5 · ' + lostStr + ' Lost · Bank: ' + formatDollars(this.bank));
        }
      } else if (this.round === 1) {
        var revealedCount = 0;
        for (var r = 0; r < 10; r++) {
          if (this.round1Revealed[r] !== null) revealedCount++;
        }
        var leftCount = Math.max(0, 10 - revealedCount);
        $('#shuffleHudSafetyNote').text('Q' + Math.min(qNum, 10) + '/10 · ' + leftCount + ' Left · Wrong: ' + formatDollars(1000, { compact: true }) + ' · Walk: 50%');
      } else {
        $('#shuffleHudSafetyNote').text('Q' + qNum + '/14 · Wrong: ' + formatDollars(25000, { compact: true }) + ' · Walk: 100%');
      }

      var isRound2 = (this.round === 2 || this.qIndex >= 10);
      if (isRound2) {
        $('#shuffleBtnMoneyTree, #btnTopTree').hide();
        $('.shuffle-banner-util-row').addClass('is-no-tree');
      } else {
        $('#shuffleBtnMoneyTree, #btnTopTree').show();
        $('.shuffle-banner-util-row').removeClass('is-no-tree');
      }

      this.renderRound1PoolChips();
      this.renderShuffleMoneyTree();
    },

    togglePoolChipSelection: function(val) {
      if (!this.isActive || this.round !== 1) return;
      var numVal = Number(val);
      if (!numVal) return;
      for (var i = 0; i < 10; i++) {
        if (this.round1Revealed[i] === numVal) return;
      }
      this.selectedPoolGuess = (this.selectedPoolGuess === numVal) ? null : numVal;
      this.renderRound1PoolChips();
    },

    renderRound1PoolChips: function() {
      var $wrap = $('#shuffleRound1PoolWrap');
      var $grid = $('#shuffleRound1PoolGrid');
      if (!$wrap.length || !$grid.length) return;
      if (!this.isActive || this.round !== 1 || this.phase === 'summary') {
        $wrap.hide();
        return;
      }
      $wrap.show();

      var claimedMap = {};
      var jumpedMap = {};
      var claimedCount = 0;
      for (var i = 0; i < 10; i++) {
        var rev = this.round1Revealed[i];
        if (rev !== null && typeof rev === 'number') {
          if (this.round1OutOfPlay && this.round1OutOfPlay[i]) {
            jumpedMap[rev] = true;
          } else {
            claimedMap[rev] = true;
          }
          claimedCount++;
        }
      }
      var remaining = Math.max(0, 10 - claimedCount);
      $('#shufflePoolRemainingBadge').text(remaining + ' LEFT');

      var existingChips = $grid.children('.shuffle-pool-chip');
      var curCodeNow = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : 'en';
      if (existingChips.length !== ROUND1_VALUE_POOL.length || $grid.attr('data-currency-lang') !== curCodeNow) {
        var html = '';
        for (var p = 0; p < ROUND1_VALUE_POOL.length; p++) {
          var v = ROUND1_VALUE_POOL[p];
          var label = formatDollars(v, { compact: true });
          html += '<button type="button" class="shuffle-pool-chip" data-pool-val="' + v + '" title="Mark ' + formatDollars(v) + ' as target value" onclick="ShuffleEngine.togglePoolChipSelection(' + v + ');">' + label + '</button>';
        }
        $grid.attr('data-currency-lang', curCodeNow).html(html);
        existingChips = $grid.children('.shuffle-pool-chip');
      }

      var self = this;
      existingChips.each(function() {
        var $chip = $(this);
        var chipVal = Number($chip.attr('data-pool-val'));
        var isClaimed = !!claimedMap[chipVal];
        var isJumped = !!jumpedMap[chipVal];
        var isResolved = isClaimed || isJumped;
        var isSelected = !isResolved && (self.selectedPoolGuess === chipVal);
        var isJustClaimed = isClaimed && (self._justClaimedPoolVal === chipVal);
        var isJustJumped = isJumped && (self._justJumpedPoolVal === chipVal);

        $chip.toggleClass('is-claimed', isClaimed);
        $chip.toggleClass('is-jumped', isJumped);
        $chip.toggleClass('is-selected', isSelected);
        $chip.toggleClass('is-just-claimed', isJustClaimed);
        $chip.toggleClass('is-just-jumped', isJustJumped);
        $chip.attr('aria-pressed', isSelected ? 'true' : 'false');
        $chip.attr('title', isJumped
          ? (formatDollars(chipVal) + ' — Jumped (Out of Play)')
          : (isClaimed ? (formatDollars(chipVal) + ' — Won') : ('Mark ' + formatDollars(chipVal) + ' as target value')));
        $chip.prop('disabled', isResolved);
      });
    },

    refreshCurrencyUI: function() {
      if (!this.isActive) return;
      try {
        this.updateHUD();
        if (typeof this.renderRound1PoolChips === 'function') this.renderRound1PoolChips();
        if (typeof this.renderShuffleMoneyTree === 'function') this.renderShuffleMoneyTree();
      } catch (e) {}
    },

    updateAiPackHud: function() {
      var pack = loadStoredAiPack();
      var r1Len = (pack.round1 || []).length;
      var r2Len = (pack.round2 || []).length;
      var swLen = (pack.switchPool || []).length;
      var total = r1Len + r2Len + swLen;
      var $badge = $('#shuffleAiDeckCountBadge');
      if ($badge.length) {
        $badge.text(total > 0 ? ('+' + total + ' AI Qs') : '+0 Pack');
      }
      var $summary = $('#shuffleAiPackSummaryText');
      if ($summary.length) {
        var themeNote = pack.lastTheme ? (' · Theme: ' + pack.lastTheme) : '';
        $summary.text('Saved AI Expansion Reserve: ' + r1Len + ' Round 1 · ' + r2Len + ' Round 2 · ' + swLen + ' Switch' + themeNote);
      }
      var $clearBtn = $('#shuffleAiClearBtn');
      if ($clearBtn.length) {
        $clearBtn.prop('disabled', total === 0).css('opacity', total === 0 ? 0.45 : 1);
      }
    },

    openAiExpandModal: function() {
      var $modal = $('#shuffleAiExpandModal');
      if (!$modal.length) return;
      this.updateAiPackHud();
      var $status = $('#shuffleAiStatusBox');
      if ($status.length) $status.hide();
      var canInject = !!(this.isActive && this.phase !== 'summary' && this.phase !== 'loading' && this.phase !== 'idle');
      $('#shuffleAiInjectBtn').toggle(canInject);
      $modal.css('display', 'flex').hide().fadeIn(180);
    },

    closeAiExpandModal: function() {
      $('#shuffleAiExpandModal').fadeOut(160);
    },

    selectAiTopicPreset: function(theme, btnEl) {
      $('#shuffleAiTopicInput').val(theme || '');
      $('.shuffle-ai-preset-btn').removeClass('is-selected');
      if (btnEl) $(btnEl).addClass('is-selected');
    },

    setAiModalStatus: function(kind, text) {
      var $box = $('#shuffleAiStatusBox');
      if (!$box.length) return;
      if (kind === 'loading') {
        $box.css({
          background: 'rgba(14, 116, 144, 0.24)',
          border: '1px solid rgba(56, 189, 248, 0.5)',
          color: '#e0f2fe'
        });
      } else if (kind === 'error') {
        $box.css({
          background: 'rgba(153, 27, 27, 0.28)',
          border: '1px solid rgba(248, 113, 113, 0.55)',
          color: '#fecaca'
        });
      } else {
        $box.css({
          background: 'rgba(6, 78, 59, 0.34)',
          border: '1px solid rgba(52, 211, 153, 0.55)',
          color: '#d1fae5'
        });
      }
      $box.html(escapeHtml(text)).stop(true, true).fadeIn(140);
    },

    renderAiPreview: function(items) {
      var $wrap = $('#shuffleAiPreviewWrap');
      var $list = $('#shuffleAiPreviewList');
      if (!$wrap.length || !$list.length) return;
      if (!Array.isArray(items) || !items.length) {
        $wrap.hide();
        $list.empty();
        return;
      }
      var html = '';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var tag = it.round === 2 ? 'ROUND 2' : (it.round === 0 ? 'SWITCH RESERVE' : 'ROUND 1');
        html += '<div class="shuffle-ai-preview-item">'
          + '<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;font-weight:800;color:#6ee7b7;margin-bottom:3px;">'
          + '<span>' + tag + ' · ' + escapeHtml(String(it.category || 'General Knowledge').toUpperCase()) + '</span>'
          + '<span style="color:#fde68a;">' + escapeHtml(String(it.difficulty || 'shuffled')) + '</span>'
          + '</div>'
          + '<div style="font-size:12.5px;color:#f8fafc;line-height:1.35;">' + escapeHtml(it.question || it.rawText || '') + '</div>'
          + '</div>';
      }
      $list.html(html);
      $wrap.fadeIn(160);
    },

    clearAiExpandedPack: function() {
      saveStoredAiPack({ round1: [], round2: [], switchPool: [], lastTheme: '' });
      this.updateAiPackHud();
      $('#shuffleAiPreviewWrap').hide();
      $('#shuffleAiPreviewList').empty();
      this.setAiModalStatus('success', 'Cleared saved AI Expansion Pack.');
      if (typeof showToastNotification === 'function') {
        showToastNotification('Cleared saved Shuffle AI question expansion pack.');
      }
    },

    injectAiQuestionsIntoCurrentRun: function(r1List, r2List, swList) {
      if (!this.isActive) return { r1Added: 0, r2Added: 0, swAdded: 0 };
      var r1Added = 0;
      var r2Added = 0;
      var swAdded = 0;
      var existingStems = {};
      for (var e = 0; e < this.questions.length; e++) {
        if (this.questions[e] && this.questions[e].rawText) existingStems[this.questions[e].rawText] = true;
      }
      for (var es = 0; es < this.switchQuestions.length; es++) {
        if (this.switchQuestions[es] && this.switchQuestions[es].rawText) existingStems[this.switchQuestions[es].rawText] = true;
      }

      var r1Start = (this.phase === 'round1_intro') ? 0 : (this.qIndex < 10 ? this.qIndex + 1 : 10);
      var aiR1Cursor = 0;
      for (var idx1 = r1Start; idx1 < 10 && aiR1Cursor < r1List.length; idx1++) {
        while (aiR1Cursor < r1List.length) {
          var cand1 = validateAndNormalizeQuestion(r1List[aiR1Cursor++], 1);
          if (cand1 && !existingStems[cand1.rawText]) {
            existingStems[cand1.rawText] = true;
            var tag1 = (typeof window.resolveQuestionCategoryTag === 'function')
              ? window.resolveQuestionCategoryTag(cand1.category, cand1.q)
              : (cand1.category || 'General Knowledge');
            cand1.category = tag1;
            cand1.isAiExpanded = true;
            this.questions[idx1] = cand1;
            if (this.questionResults[idx1]) {
              this.questionResults[idx1].category = tag1;
            }
            r1Added++;
            break;
          }
        }
      }

      var r2Start = (this.phase === 'round1_intro' || this.phase === 'round2_intro' || this.qIndex < 10) ? 10 : Math.min(14, this.qIndex + 1);
      var aiR2Cursor = 0;
      for (var idx2 = r2Start; idx2 < 14 && aiR2Cursor < r2List.length; idx2++) {
        while (aiR2Cursor < r2List.length) {
          var cand2 = validateAndNormalizeQuestion(r2List[aiR2Cursor++], 2);
          if (cand2 && !existingStems[cand2.rawText]) {
            existingStems[cand2.rawText] = true;
            var tag2 = (typeof window.resolveQuestionCategoryTag === 'function')
              ? window.resolveQuestionCategoryTag(cand2.category, cand2.q)
              : (cand2.category || 'General Knowledge');
            cand2.category = tag2;
            cand2.isAiExpanded = true;
            this.questions[idx2] = cand2;
            if (this.questionResults[idx2]) {
              this.questionResults[idx2].category = tag2;
            }
            r2Added++;
            break;
          }
        }
      }

      var newSwitches = [];
      for (var s = 0; s < swList.length; s++) {
        var cs = validateAndNormalizeQuestion(swList[s], 0, 'switch');
        if (cs && !existingStems[cs.rawText]) {
          existingStems[cs.rawText] = true;
          cs.isAiExpanded = true;
          newSwitches.push(cs);
          swAdded++;
        }
      }
      if (newSwitches.length) {
        this.switchQuestions = newSwitches.concat(this.switchQuestions || []);
      }

      this.renderShuffleMoneyTree();
      this.syncLifelineButtons();
      return { r1Added: r1Added, r2Added: r2Added, swAdded: swAdded };
    },

    runAiExpansion: function(applyMode) {
      if (this._aiExpanding) return;
      var theme = String($('#shuffleAiTopicInput').val() || '').trim() || 'Diverse General Knowledge';
      var targetRound = String($('#shuffleAiTargetSelect').val() || 'all');
      var difficultyStyle = String($('#shuffleAiDiffSelect').val() || 'authentic');

      var pack = loadStoredAiPack();
      var exclude = [].concat(
        window.__shuffleRecentStems || [],
        (this.questions || []).map(function(q) { return q && q.rawText; }),
        (pack.round1 || []).map(function(q) { return q && q.question; }),
        (pack.round2 || []).map(function(q) { return q && q.question; })
      ).filter(Boolean).slice(-90);

      this._aiExpanding = true;
      var $btns = $('#shuffleAiInjectBtn, #shuffleAiFreshRunBtn');
      $btns.prop('disabled', true).css('opacity', 0.6);
      this.setAiModalStatus('loading', 'Generating custom Shuffle Format questions with Gemini AI (' + theme + ')...');

      var self = this;
      fetch('/api/shuffle/expand-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: theme,
          targetRound: targetRound,
          difficultyStyle: difficultyStyle,
          excludeQuestions: exclude
        })
      }).then(function(resp) {
        return resp.json().then(function(data) {
          return { ok: resp.ok, status: resp.status, data: data };
        });
      }).then(function(result) {
        self._aiExpanding = false;
        $btns.prop('disabled', false).css('opacity', 1);

        var data = result && result.data;
        if (!result.ok || !data || !data.success) {
          var errMsg = (data && data.error) ? data.error : ('Gemini expansion failed (HTTP ' + (result ? result.status : 500) + ').');
          self.setAiModalStatus('error', errMsg);
          return;
        }

        var r1New = Array.isArray(data.round1Questions) ? data.round1Questions : [];
        var r2New = Array.isArray(data.round2Questions) ? data.round2Questions : [];
        var swNew = Array.isArray(data.switchQuestions) ? data.switchQuestions : [];

        // Store newest AI questions at the front so upcoming/new runs prioritize them
        var curPack = loadStoredAiPack();
        var mergedR1 = r1New.concat(curPack.round1 || []);
        var mergedR2 = r2New.concat(curPack.round2 || []);
        var mergedSw = swNew.concat(curPack.switchPool || []);
        saveStoredAiPack({
          round1: mergedR1,
          round2: mergedR2,
          switchPool: mergedSw,
          lastTheme: theme
        });
        self.updateAiPackHud();
        self.renderAiPreview([].concat(r1New, r2New, swNew));

        if (applyMode === 'new_game') {
          self.closeAiExpandModal();
          $('#stageWelcomeOverlay').data('dismissed', true).stop(true, true).hide();
          self.startShuffleGame();
          if (typeof showToastNotification === 'function') {
            showToastNotification('✨ Gemini AI Shuffle Deck ready (' + (r1New.length + r2New.length + swNew.length) + ' questions generated)!');
          }
          return;
        }

        if (self.isActive && self.phase !== 'summary' && self.phase !== 'idle') {
          var stats = self.injectAiQuestionsIntoCurrentRun(r1New, r2New, swNew);
          self.setAiModalStatus(
            'success',
            'Expanded live Shuffle deck! Added ' + stats.r1Added + ' upcoming Round 1, ' + stats.r2Added + ' Round 2, and ' + stats.swAdded + ' Switch reserve questions. Money Tree categories updated.'
          );
          if (typeof showToastNotification === 'function') {
            showToastNotification('✨ Gemini expanded Shuffle deck (+' + (stats.r1Added + stats.r2Added + stats.swAdded) + ' live slots & reserves)!');
          }
        } else {
          self.setAiModalStatus(
            'success',
            'Generated ' + (r1New.length + r2New.length + swNew.length) + ' Gemini Shuffle questions! Click "Generate & Start New Run →" or "Replay Shuffle Format" to play them.'
          );
        }
      }).catch(function(err) {
        self._aiExpanding = false;
        $btns.prop('disabled', false).css('opacity', 1);
        self.setAiModalStatus('error', 'Network error while expanding Shuffle questions: ' + (err && err.message ? err.message : 'Request failed'));
      });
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
        var pack = loadStoredAiPack();
        var aiCount = (pack.round1 || []).length + (pack.round2 || []).length + (pack.switchPool || []).length;
        var aiNote = aiCount > 0
          ? ('<p class="shuffle-card-copy" style="color:#6ee7b7;font-size:12.5px;margin-bottom:12px !important;">✨ Gemini AI Expansion Pack active: <strong>' + aiCount + '</strong> custom questions loaded' + (pack.lastTheme ? (' (' + escapeHtml(pack.lastTheme) + ')') : '') + '.</p>')
          : '';
        html = ''
          + '<div class="shuffle-card-kicker">ROUND 1 OF 2 · THE SHUFFLE ROUND</div>'
          + '<h2 class="shuffle-card-title">THE SHUFFLE ROUND</h2>'
          + '<p class="shuffle-card-copy">Face <strong>10 unpredictable questions</strong> with shuffled difficulties. Every question hides a mystery value from <strong>' + formatDollars(100) + ' to ' + formatDollars(25000) + '</strong>—revealed only after you answer correctly.</p>'
          + aiNote
          + '<div class="shuffle-rule-grid">'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Correct Answer</div><div class="shuffle-rule-val">Reveal Hidden Value &amp; Add to Bank</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Jump the Question (×2)</div><div class="shuffle-rule-val">Skip Q · Its Money Is Out of Play</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Walk Away Anytime</div><div class="shuffle-rule-val">Keep 50% of Current Bank (Rounded Down)</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Incorrect Answer</div><div class="shuffle-rule-val">Game Ends · Receive ' + formatDollars(ROUND1_WRONG_PRIZE) + '</div></div>'
          + '</div>'
          + '<div class="shuffle-confirm-actions">'
          + '  <button type="button" class="shuffle-cta-btn shuffle-cta-btn--primary" onclick="ShuffleEngine.beginRound1();">Start Question 1 →</button>'
          + '  <button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.openAiExpandModal();">✨ AI Question Expansion</button>'
          + '</div>';
      } else if (type === 'round2_intro') {
        html = ''
          + '<div class="shuffle-card-kicker">ROUND 1 COMPLETE · ROUND 2 OF 2</div>'
          + '<h2 class="shuffle-card-title">THE ' + escapeHtml(formatTopPrize()) + ' ROUND</h2>'
          + '<p class="shuffle-card-copy">You cleared all 10 Shuffle questions! Your carried-in bank is <strong style="color:#fde047;">' + formatDollars(ctx.bankCarriedIn) + '</strong>. Answer 4 progressively tougher milestone questions to win <strong>' + formatDollars(1000000) + '</strong>.</p>'
          + '<div class="shuffle-milestone-strip">'
          + '  <div><span>Q11</span><strong>' + formatDollars(ROUND2_MILESTONES[0]) + '</strong></div>'
          + '  <div><span>Q12</span><strong>' + formatDollars(ROUND2_MILESTONES[1]) + '</strong></div>'
          + '  <div><span>Q13</span><strong>' + formatDollars(ROUND2_MILESTONES[2]) + '</strong></div>'
          + '  <div class="is-top"><span>Q14</span><strong>' + formatDollars(ROUND2_MILESTONES[3]) + '</strong></div>'
          + '</div>'
          + '<div class="shuffle-rule-grid">'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Jump Left: ' + this.jumpsRemaining + '</div><div class="shuffle-rule-val">Skip Q11–Q13 (Bank Unchanged) · Locked on ' + formatDollars(1000000, { compact: true }) + '</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Walk Away (Round 2)</div><div class="shuffle-rule-val">Keep 100% of Your Current Bank</div></div>'
          + '  <div class="shuffle-rule-box"><div class="shuffle-rule-head">Incorrect Answer</div><div class="shuffle-rule-val">Game Ends · Receive ' + formatDollars(ROUND2_WRONG_PRIZE) + '</div></div>'
          + '</div>'
          + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.beginRound2();">Begin Question 11 (' + formatDollars(ROUND2_MILESTONES[0]) + ') →</button>';
      } else if (type === 'explanation') {
        var qE = ctx.question;
        var corrAnsText = qE ? qE[qE.correct] : '';
        var expFact = qE && qE.explanation ? String(qE.explanation).replace(/<[^>]*>/g, '').trim() : '';
        var factHtml = expFact
          ? ('<p class="shuffle-card-copy" style="font-size:12.5px;color:#cbd5e1;background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.2);border-radius:8px;padding:8px 12px;margin-top:6px;">' + escapeHtml(expFact) + '</p>')
          : '';
        if (ctx.isCorrect) {
          var headline = ctx.isMillionaire
            ? ('CHAMPION! YOU WON ' + formatDollars(1000000) + '!')
            : ('MILESTONE REACHED: ' + formatDollars(ctx.milestoneVal) + '!');
          var btnLbl = ctx.isMillionaire ? 'View Final Summary →' : ('Advance to Q' + (this.qIndex + 2) + ' →');
          html = ''
            + '<div class="shuffle-card-kicker" style="color:#4ade80;">ROUND 2 · MILESTONE SECURED</div>'
            + '<h2 class="shuffle-card-title" style="color:#fde68a;">' + headline + '</h2>'
            + '<p class="shuffle-card-copy">Correct answer: <strong>' + ctx.correctUpper + ': ' + escapeHtml(corrAnsText) + '</strong>. Current Bank: <strong style="color:#4ade80;">' + formatDollars(this.bank) + '</strong></p>'
            + factHtml
            + '<button type="button" class="shuffle-cta-btn shuffle-cta-btn--gold" onclick="ShuffleEngine.advanceStep();">' + btnLbl + '</button>';
        } else {
          html = ''
            + '<div class="shuffle-card-kicker" style="color:#fca5a5;">INCORRECT ANSWER · GAME OVER</div>'
            + '<h2 class="shuffle-card-title" style="color:#fecaca;">CONSOLATION PRIZE: ' + formatDollars(ctx.consolation) + '</h2>'
            + '<p class="shuffle-card-copy">You locked in <strong>' + ctx.pickedUpper + '</strong>. The correct answer was <strong style="color:#4ade80;">' + ctx.correctUpper + ': ' + escapeHtml(corrAnsText) + '</strong>.</p>'
            + factHtml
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
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') window.stopShuffleLozengeParticleBurst();
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });

      var outcomeBadge = 'GAME COMPLETE';
      var subtitle = '';
      if (this.outcome === 'millionaire') {
        outcomeBadge = formatDollars(1000000) + ' WINNER';
        subtitle = 'All 14 questions cleared.';
      } else if (this.outcome === 'walked') {
        outcomeBadge = 'WALKED AWAY';
        subtitle = this.round === 1
          ? 'Round 1 walk-away (50% bank).'
          : 'Round 2 walk-away (100% bank).';
      } else if (this.outcome === 'wrong_r1') {
        outcomeBadge = 'ELIMINATED · R1';
        subtitle = 'Consolation prize: ' + formatDollars(ROUND1_WRONG_PRIZE) + '.';
      } else if (this.outcome === 'wrong_r2') {
        outcomeBadge = 'ELIMINATED · R2';
        subtitle = 'Consolation prize: ' + formatDollars(ROUND2_WRONG_PRIZE) + '.';
      }

      $('#shuffleSumBadge').text(outcomeBadge);
      $('#shuffleSumPrize').text(formatDollars(this.finalPrize));
      $('#shuffleSumCorrect').text(this.correctCount + ' / 14');
      $('#shuffleSumMilestone').text(this.highestMilestone);
      $('#shuffleSumSubtitle').text(subtitle);
      if (typeof window.submitModeLeaderboardScore === 'function') {
        window.submitModeLeaderboardScore('shuffle', {
          score: this.finalPrize || 0,
          prize: this.finalPrize || 0,
          level: this.correctCount || 0,
          secondaryStat: this.correctCount + '/14 Qs · R' + (this.round || 1),
          outcome: this.outcome || 'completed'
        });
      }
      if (window.StudioStats && typeof window.StudioStats.recordGameEnd === 'function') {
        window.StudioStats.recordGameEnd({
          mode: 'shuffle',
          prize: this.finalPrize || 0,
          won: this.outcome === 'millionaire'
        });
      }

      var rowsHtml = '';
      for (var i = 0; i < this.questionResults.length; i++) {
        var r = this.questionResults[i];
        var roundLbl = r.round === 1 ? 'Shuffle' : 'Million-Dollar';
        var valLbl = r.round === 1
          ? (r.status === 'won'
            ? formatDollars(r.assignedValue)
            : (r.status === 'jumped' ? (formatDollars(r.assignedValue) + ' (Out of Play)') : ('Hidden (' + formatDollars(r.assignedValue) + ')')))
          : (r.status === 'jumped' ? (formatDollars(r.assignedValue) + ' (Out of Play)') : formatDollars(r.assignedValue));
        var statusHtml = '<span style="color:#64748b;">Not Reached</span>';
        if (r.status === 'won') statusHtml = '<span style="color:#4ade80;font-weight:700;">Correct</span>';
        else if (r.status === 'jumped') statusHtml = '<span style="color:#60a5fa;font-weight:700;">Jumped</span>';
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
      this._jumpStep = 0;
      this._jumpFromPrompt = false;
      clearTimeout(this._jumpGlintTimeout);
      $('.stageContainerDiv').removeClass('shuffle-jump-active');
      $('.questionStrapDiv, .answerStrapDiv').removeClass('jump-huge-glint');
      $('#shuffleBtnJump .shuffle-jump-label').text('Jump Question');

      stopAudioLayer();
      if (window.GameVariables) {
        window.GameVariables.AnswerAIsOut = false;
        window.GameVariables.AnswerBIsOut = false;
        window.GameVariables.AnswerCIsOut = false;
        window.GameVariables.AnswerDIsOut = false;
      }
      $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');
      $('#btn5050, #btnPAF').show();
      $('#btn5050, #btnPAF, #btnATA, #btnSTQ').removeClass('btn-used');
      if (typeof window.syncLifelineBorderGlint === 'function') {
        window.syncLifelineBorderGlint();
      }

      $('.moneyTreeDiv').removeClass('is-shuffle-tree');
      $('.moneyTreeTable').removeClass('tree-shuffle tree-shuffle-r1 tree-shuffle-r2');
      $('#shuffleTreeHeaderBanner, #shuffleR2TreeFooter').hide();
      $('.jumpTreeLifeLine').stop(true, true).hide().removeClass('is-used lifeline-available lifeline-just-unlocked');
      $('.jumpTreeLifeLine .lifelineUsedImg').css('opacity', 0);
      $('.pafLifeLine').css('left', '143px').show();
      $('.ffLifeLine').css('left', '323px').show();
      $('.ataLifeLine').css('left', '503px').show();
      $('.stqLifeLine').show();
      $('.lifelineTreeHolderDiv .lifelineUsedImg').css('opacity', 0);
      $('#shuffleBtnMoneyTree').removeClass('is-tree-open').show();
      $('#btnTopTree').show();
      $('.shuffle-banner-util-row').removeClass('is-no-tree');
      if (typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
      if (typeof stqLifeLineSlideOut === 'function') stqLifeLineSlideOut();
      if (typeof renderMoneyTreeTable === 'function') renderMoneyTreeTable();

      $('#shuffleStageBanner, #shuffleCenterCard, #shuffleExplanationStrip, #shuffleSummaryOverlay, #shuffleAiExpandModal').stop(true, true).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      if (typeof window.stopShuffleLozengeParticleBurst === 'function') window.stopShuffleLozengeParticleBurst();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css({ opacity: 0, bottom: '30px', rotateX: '0deg' });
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
