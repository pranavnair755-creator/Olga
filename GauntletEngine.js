/**
 * GauntletEngine.js
 * Standalone 5-Round Progressive Quiz Engine for "THE GAUNTLET" mode.
 * Strictly reuses existing WWTBAM stage lozenges, countdown timer strap,
 * side straps, studio visuals, fonts, colors, animations, and sound effects.
 */
(function() {
  var ROUNDS = [
    {
      id: 1,
      key: 'warm_up',
      name: 'WARM UP',
      questionCount: 5,
      timeSec: 15,
      points: 100,
      eliminationLimit: null,
      isContinuousTier: true,
      lightsDown: ['/public/assets/aistudio/14_Before_Q1_c92931d4.mp3', '', '', '', ''],
      beds: [
        'q1_to_q5_bed.mp3',
        'q1_to_q5_bed.mp3',
        'q1_to_q5_bed.mp3',
        'q1_to_q5_bed.mp3',
        'q1_to_q5_bed.mp3'
      ],
      finalSfx: ['', '', '', '', ''],
      correctSfx: ['q1_to_q4_correct.mp3', 'q1_to_q4_correct.mp3', 'q1_to_q4_correct.mp3', 'q1_to_q4_correct.mp3', 'q5_correct.mp3'],
      loseSfx: ['q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3'],
      subtitle: '5 Questions · 15 Seconds Each · 100 Points Per Correct Answer',
      rulesNote: 'Build momentum with approachable everyday trivia across diverse categories.'
    },
    {
      id: 2,
      key: 'speed',
      name: 'SPEED ROUND',
      questionCount: 5,
      timeSec: 10,
      points: 200,
      eliminationLimit: null,
      isContinuousTier: false,
      lightsDown: [
        '/public/assets/aistudio/17_Before_Q6_c92931d4.mp3',
        '/public/assets/aistudio/22_Before_Q7_35b5579d.mp3',
        '/public/assets/aistudio/26_Before_Q8_c640911f.mp3',
        '/public/assets/aistudio/31_Before_Q9_96f2aa45.mp3',
        '/public/assets/aistudio/36_Before_Q10_a171e9a2.mp3'
      ],
      beds: [
        '/public/assets/aistudio/Q6_Music_007bfb29.mp3',
        '/public/assets/aistudio/Q7_Music_923af5c6.mp3',
        '/public/assets/aistudio/Q8_Music_f1ad6f80.mp3',
        '/public/assets/aistudio/Q9_Music_7038375c.mp3',
        '/public/assets/aistudio/Q10_Music_07b54de2.mp3'
      ],
      finalSfx: ['final_answer_1.mp3', 'final_answer_2.mp3', 'final_answer_3.mp3', 'final_answer_4.mp3', 'final_answer_5.mp3'],
      correctSfx: ['q6_correct.mp3', 'q7_correct.mp3', 'q8_correct.mp3', 'q9_correct.mp3', 'q10_correct.mp3'],
      loseSfx: ['q6_lose.mp3', 'q7_lose.mp3', 'q8_lose.mp3', 'q9_lose.mp3', 'q10_lose.mp3'],
      subtitle: '5 Questions · 10 Seconds Each · 200 Points Per Correct Answer',
      rulesNote: 'Think fast! You have 10 seconds per question as the score doubles.'
    },
    {
      id: 3,
      key: 'brain_breaker',
      name: 'BRAIN BREAKER',
      questionCount: 5,
      timeSec: 20,
      points: 300,
      eliminationLimit: null,
      isContinuousTier: false,
      lightsDown: [
        '/public/assets/aistudio/17_Before_Q6_c92931d4.mp3',
        '/public/assets/aistudio/22_Before_Q7_35b5579d.mp3',
        '/public/assets/aistudio/26_Before_Q8_c640911f.mp3',
        '/public/assets/aistudio/31_Before_Q9_96f2aa45.mp3',
        '/public/assets/aistudio/36_Before_Q10_a171e9a2.mp3'
      ],
      beds: [
        '/public/assets/aistudio/Q1_Music_75d010d1.mp3',
        '/public/assets/aistudio/Q2_Music_447f289a.mp3',
        '/public/assets/aistudio/Q3_Music_03cbdac5.mp3',
        '/public/assets/aistudio/Q4_Music_06a04c09.mp3',
        '/public/assets/aistudio/Q5_Music_784ec1d0.mp3'
      ],
      finalSfx: ['final_answer_1.mp3', 'final_answer_2.mp3', 'final_answer_3.mp3', 'final_answer_4.mp3', 'final_answer_5.mp3'],
      correctSfx: ['q6_correct.mp3', 'q7_correct.mp3', 'q8_correct.mp3', 'q9_correct.mp3', 'q10_correct.mp3'],
      loseSfx: ['q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3', 'q1_to_q5_lose.mp3'],
      subtitle: '5 Fair-Challenge Questions · 20 Seconds Each · 300 Points Per Correct Answer',
      rulesNote: 'Step up to thoughtful general-knowledge challenges with 20 seconds on the clock.'
    },
    {
      id: 4,
      key: 'eliminator',
      name: 'THE ELIMINATOR',
      questionCount: 5,
      timeSec: 15,
      points: 500,
      eliminationLimit: 3,
      isContinuousTier: false,
      lightsDown: [
        '/public/assets/aistudio/17_Before_Q6_c92931d4.mp3',
        '/public/assets/aistudio/22_Before_Q7_35b5579d.mp3',
        '/public/assets/aistudio/26_Before_Q8_c640911f.mp3',
        '/public/assets/aistudio/31_Before_Q9_96f2aa45.mp3',
        '/public/assets/aistudio/36_Before_Q10_a171e9a2.mp3'
      ],
      beds: [
        '/public/assets/aistudio/Q6_Music_007bfb29.mp3',
        '/public/assets/aistudio/Q7_Music_923af5c6.mp3',
        '/public/assets/aistudio/Q8_Music_f1ad6f80.mp3',
        '/public/assets/aistudio/Q9_Music_7038375c.mp3',
        '/public/assets/aistudio/Q10_Music_07b54de2.mp3'
      ],
      finalSfx: ['final_answer_1.mp3', 'final_answer_2.mp3', 'final_answer_3.mp3', 'final_answer_4.mp3', 'final_answer_5.mp3'],
      correctSfx: ['q11_correct.mp3', 'q12_correct.mp3', 'q13_correct.mp3', 'q14_correct.mp3', 'q10_correct.mp3'],
      loseSfx: ['q6_lose.mp3', 'q7_lose.mp3', 'q8_lose.mp3', 'q9_lose.mp3', 'q15_lose.mp3'],
      subtitle: '5 Challenging Questions · 15 Seconds Each · 500 Points Per Correct Answer',
      rulesNote: 'DANGER ZONE: Three incorrect answers (including timeouts) result in immediate elimination!'
    },
    {
      id: 5,
      key: 'final_showdown',
      name: 'FINAL SHOWDOWN',
      questionCount: 1,
      timeSec: 30,
      points: 1000,
      eliminationLimit: null,
      isContinuousTier: false,
      lightsDown: ['/public/assets/aistudio/36_Before_Q10_a171e9a2.mp3'],
      beds: ['/public/assets/aistudio/ShuffleFinal_066d91ce.ogg'],
      finalSfx: ['final_answer_5.mp3'],
      correctSfx: ['q15_correct.mp3'],
      loseSfx: ['q15_lose.mp3'],
      subtitle: '1 Championship Question · 30 Seconds · 1,000 Bonus Points',
      rulesNote: 'One final championship question stands between you and total victory!'
    }
  ];

  var _gauntletScoreFmt = new Intl.NumberFormat('en-US');
  function formatGauntletPoints(val) {
    if (typeof window.formatStudioNumber === 'function') {
      return window.formatStudioNumber(val, 'en-US');
    }
    return _gauntletScoreFmt.format(Number(val) || 0);
  }
  var _gauntletTimerFmtCache = { sys: null, fmt: null };
  function formatGauntletTimerSec(val) {
    var sys = (window.GameVariables && window.GameVariables.TimerNumberingSystem) || 'latn';
    if (!_gauntletTimerFmtCache.fmt || _gauntletTimerFmtCache.sys !== sys) {
      _gauntletTimerFmtCache.sys = sys;
      _gauntletTimerFmtCache.fmt = new Intl.NumberFormat('en', { numberingSystem: sys });
    }
    return _gauntletTimerFmtCache.fmt.format(val);
  }

  // Offline/emergency client fallback pools (21 balanced, accessible progressive questions across 5 rounds)
  var LOCAL_FALLBACK_BY_ROUND = {
    1: [
      { category: "Geography", question: "Which continent contains the vast Amazon rainforest basin?", a: "Africa", b: "South America", c: "Asia", d: "Oceania", correct: "b", explanation: "Most of the Amazon rainforest spans Brazil, Peru, Colombia, and neighboring South American countries." },
      { category: "Space", question: "Which bright evening object is actually the second planet from the Sun?", a: "Mars", b: "Venus", c: "Mercury", d: "Jupiter", correct: "b", explanation: "Venus shines brightest of any planet from Earth thanks to its thick, reflective sulfuric-acid cloud deck." },
      { category: "Mathematics", question: "How many sides does an octagon have?", a: "Six", b: "Eight", c: "Ten", d: "Twelve", correct: "b", explanation: "The prefix 'octa-' denotes eight, just as on a standard red stop sign." },
      { category: "Nature", question: "Which nocturnal flying mammal navigates in the dark using biological echolocation?", a: "Sugar glider", b: "Bat", c: "Colugo", d: "Flying squirrel", correct: "b", explanation: "Bats emit high-frequency pulses and interpret the returning echoes to locate insects and obstacles." },
      { category: "Cuisine", question: "Which common root vegetable gives Ukrainian borscht soup its deep crimson hue?", a: "Carrot", b: "Beetroot", c: "Turnip", d: "Parsnip", correct: "b", explanation: "Betalain pigments in beetroot produce borscht's signature vibrant ruby-red color." }
    ],
    2: [
      { category: "World Capitals", question: "What is the capital city of Ireland, standing along the River Liffey?", a: "Cork", b: "Galway", c: "Dublin", d: "Limerick", correct: "c", explanation: "Dublin sits on Ireland's eastern coast at the mouth of the River Liffey." },
      { category: "Human Body", question: "Which tough band of fibrous connective tissue attaches bone directly to another bone across a joint?", a: "Tendon", b: "Ligament", c: "Cartilage", d: "Fascia", correct: "b", explanation: "Ligaments stabilize joints by linking bone to bone, whereas tendons link muscle to bone." },
      { category: "Art", question: "Which French Impressionist painted the luminous 'Water Lilies' series at his garden in Giverny?", a: "Edgar Degas", b: "Claude Monet", c: "Pierre-Auguste Renoir", d: "Edouard Manet", correct: "b", explanation: "Claude Monet painted roughly 250 oil studies of the water-lily pond at his Giverny estate." },
      { category: "Physics", question: "What term describes the bending of a light ray as it enters glass or water from air?", a: "Reflection", b: "Refraction", c: "Diffraction", d: "Polarization", correct: "b", explanation: "Light changes speed across media of differing optical density, bending the ray path by Snell's law." },
      { category: "Sports", question: "How many players from one team are on the court simultaneously in standard indoor volleyball?", a: "Four", b: "Five", c: "Six", d: "Seven", correct: "c", explanation: "Each volleyball squad fields six active players arranged across three front-row and three back-row positions." }
    ],
    3: [
      { category: "Chemistry", question: "Which alkali metal carries the chemical symbol 'Li' on the periodic table?", a: "Lanthanum", b: "Lithium", c: "Lead", d: "Lawrencium", correct: "b", explanation: "Lithium (atomic number 3) is the lightest solid metal and powers modern rechargeable batteries." },
      { category: "World Capitals", question: "What is the official capital city of Argentina, overlooking the Rio de la Plata?", a: "Cordoba", b: "Rosario", c: "Buenos Aires", d: "Mendoza", correct: "c", explanation: "Buenos Aires is Argentina's political, cultural, and economic capital along the western shore of the Rio de la Plata." },
      { category: "Biology", question: "Which cell organelle breaks down sugar to generate most of a eukaryotic cell's usable ATP?", a: "Ribosome", b: "Mitochondrion", c: "Lysosome", d: "Golgi apparatus", correct: "b", explanation: "Often called the cell's powerhouse, mitochondria drive aerobic cellular respiration." },
      { category: "History", question: "In which year did the historic RMS Titanic sink on her maiden voyage?", a: "1908", b: "1912", c: "1916", d: "1919", correct: "b", explanation: "RMS Titanic struck an iceberg on the night of April 14 and sank early on April 15, 1912." },
      { category: "Science", question: "Which gas is primarily responsible for giving carbonated soda drinks their fizzy bubbles?", a: "Nitrogen", b: "Carbon dioxide", c: "Oxygen", d: "Argon", correct: "b", explanation: "Dissolved carbon dioxide gas forms carbonic acid and escapes as sparkling effervescent bubbles." }
    ],
    4: [
      { category: "History", question: "Which Carthaginian general famously crossed the Alps with war elephants to challenge Rome in 218 BCE?", a: "Scipio Africanus", b: "Hannibal Barca", c: "Hamilcar", d: "Pyrrhus", correct: "b", explanation: "Hannibal's daring Alpine crossing caught the Roman Republic off guard during the Second Punic War." },
      { category: "Geography", question: "Which deep volcanic rift valley lake in southern Siberia holds roughly one-fifth of Earth's unfrozen fresh water?", a: "Lake Tanganyika", b: "Lake Baikal", c: "Lake Superior", d: "Lake Vostok", correct: "b", explanation: "At over 1,640 meters deep, Russia's Lake Baikal is both the deepest and oldest lake on Earth." },
      { category: "Literature", question: "Which Russian novelist authored 'Crime and Punishment' and 'The Brothers Karamazov'?", a: "Leo Tolstoy", b: "Fyodor Dostoevsky", c: "Anton Chekhov", d: "Ivan Turgenev", correct: "b", explanation: "Fyodor Dostoevsky explored psychology, guilt, and moral philosophy in both monumental 19th-century novels." },
      { category: "Geography", question: "Which European microstate sits perched high along the slopes of Mount Titano inside Italy?", a: "Andorra", b: "San Marino", c: "Monaco", d: "Liechtenstein", correct: "b", explanation: "San Marino is an enclaved republic surrounded entirely by northern Italy and dates back to 301 CE." },
      { category: "Music History", question: "Which German Baroque composer wrote the 'Brandenburg Concertos' and 'The Well-Tempered Clavier'?", a: "George Frideric Handel", b: "Johann Sebastian Bach", c: "Georg Telemann", d: "Dietrich Buxtehude", correct: "b", explanation: "Johann Sebastian Bach completed the six Brandenburg Concertos in 1721 as a pinnacle of Baroque counterpoint." }
    ],
    5: [
      { category: "Grand Finale", question: "Which French mathematician formulated the theorem stating no three positive integers satisfy a^n + b^n = c^n for n greater than 2?", a: "Blaise Pascal", b: "Pierre de Fermat", c: "Joseph Fourier", d: "Henri Poincare", correct: "b", explanation: "Pierre de Fermat jotted his famous marginal note around 1637; Andrew Wiles finally proved it in 1994." }
    ]
  };

  function shuffleOptionsCopy(raw) {
    var opts = [
      { text: raw.a || "", isCorrect: String(raw.correct || "a").toLowerCase() === "a" },
      { text: raw.b || "", isCorrect: String(raw.correct || "a").toLowerCase() === "b" },
      { text: raw.c || "", isCorrect: String(raw.correct || "a").toLowerCase() === "c" },
      { text: raw.d || "", isCorrect: String(raw.correct || "a").toLowerCase() === "d" }
    ];
    for (var i = opts.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = opts[i];
      opts[i] = opts[j];
      opts[j] = tmp;
    }
    var keys = ["a", "b", "c", "d"];
    var out = {
      category: raw.category || "General Knowledge",
      q: (raw.question || "").replace(/\\n/g, "<br />"),
      rawText: (raw.question || "").trim(),
      explanation: raw.explanation || "",
      round: raw.round || 1,
      difficulty: raw.difficulty || "warm_up"
    };
    var correctKey = "a";
    for (var k = 0; k < keys.length; k++) {
      out[keys[k]] = opts[k].text;
      if (opts[k].isCorrect) correctKey = keys[k];
    }
    out.correct = correctKey;
    if (!out.explanation) {
      out.explanation = 'The correct answer is "' + out[correctKey] + '".';
    }
    return out;
  }

  function mapServerQuestion(item, index) {
    var fallbackRound = index < 5 ? 1 : (index < 10 ? 2 : (index < 15 ? 3 : (index < 20 ? 4 : 5)));
    var roundNum = Math.min(5, Math.max(1, Number(item.round) || fallbackRound));
    var correctLetter = String(item.correct || "a").toLowerCase();
    var answerText = item[correctLetter] || item.a || "";
    return {
      category: item.category || "General Knowledge",
      q: (item.question || "").replace(/\\n/g, "<br />"),
      rawText: (item.question || "").trim(),
      a: item.a || "",
      b: item.b || "",
      c: item.c || "",
      d: item.d || "",
      correct: correctLetter,
      round: roundNum,
      difficulty: item.difficulty || ROUNDS[roundNum - 1].key,
      explanation: item.explanation || ('The correct answer is "' + answerText + '".')
    };
  }

  function getRankTitle(accuracyPct, roundsCleared, eliminated, finalShowdownWon) {
    if (finalShowdownWon && accuracyPct >= 90) return { title: "GAUNTLET GRANDMASTER", tierColor: "#fde047" };
    if (finalShowdownWon) return { title: "GAUNTLET CHAMPION", tierColor: "#fbbf24" };
    if (!eliminated && roundsCleared >= 4) return { title: "ELITE CONTENDER", tierColor: "#38bdf8" };
    if (roundsCleared >= 3) return { title: "BRAIN BREAKER SURVIVOR", tierColor: "#34d399" };
    if (roundsCleared >= 1) return { title: "ARENA CHALLENGER", tierColor: "#cbd5e1" };
    return { title: "ROOKIE RUNNER", tierColor: "#94a3b8" };
  }

  window.GauntletEngine = {
    isActive: false,
    phase: 'idle', // 'idle' | 'loading' | 'round_intro' | 'question' | 'locking' | 'explanation' | 'summary'
    rounds: ROUNDS,
    roundIndex: 0,
    questionInRoundIndex: 0,
    questionsByRound: [[], [], [], [], []],
    totalScore: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    eliminatorWrongCount: 0,
    eliminated: false,
    finalShowdownWon: false,
    pendingOutcome: null,
    roundStats: [],
    _runId: 0,
    _questionToken: 0,
    _timerInterval: null,
    _timerStartMs: 0,
    _timerDurationSec: 15,
    _lastTimerSecDisplay: null,
    _lastTimerBarFrame: -1,
    _revealTimeout: null,
    _lightsDownCutTimeout: null,
    _bgCutTimeout: null,
    _promptTimerShowTimeout: null,
    _optTimeouts: [],
    _startGameTime: 0,

    clearOptTimeouts: function() {
      if (this._optTimeouts && this._optTimeouts.length) {
        for (var i = 0; i < this._optTimeouts.length; i++) {
          clearTimeout(this._optTimeouts[i]);
        }
      }
      this._optTimeouts = [];
    },

    resetStats: function() {
      this.roundIndex = 0;
      this.questionInRoundIndex = 0;
      this.questionsByRound = [[], [], [], [], []];
      this.totalScore = 0;
      this.totalCorrect = 0;
      this.totalAnswered = 0;
      this.eliminatorWrongCount = 0;
      this.eliminated = false;
      this.finalShowdownWon = false;
      this.pendingOutcome = null;
      this._lastTimerSecDisplay = null;
      this.roundStats = ROUNDS.map(function(r) {
        return {
          id: r.id,
          name: r.name,
          maxQuestions: r.questionCount,
          attempted: 0,
          correct: 0,
          points: 0,
          pointsPerQ: r.points,
          cleared: false
        };
      });
    },

    triggerHudRoundTransition: function() {
      var ids = ['gauntletStageHUD', 'gauntletStageBanner'];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (!el) continue;
        el.classList.remove('is-sliding-in');
        void el.offsetWidth;
        el.classList.add('is-sliding-in');
      }
    },

    clearAudioCutTimeouts: function() {
      clearTimeout(this._lightsDownCutTimeout);
      clearTimeout(this._bgCutTimeout);
      this._lightsDownCutTimeout = null;
      this._bgCutTimeout = null;
    },

    getRoundQuestionCues: function(rIdx, qIdxInRound) {
      var r = ROUNDS[typeof rIdx === 'number' ? rIdx : this.roundIndex] || ROUNDS[0];
      var qIdx = typeof qIdxInRound === 'number' ? qIdxInRound : (this.questionInRoundIndex || 0);
      var pick = function(arr, fallback) {
        if (!Array.isArray(arr) || !arr.length) return fallback || '';
        return arr[Math.min(arr.length - 1, Math.max(0, qIdx))] || '';
      };
      return {
        isContinuousTier: !!r.isContinuousTier,
        lightsDown: pick(r.lightsDown, ''),
        bed: pick(r.beds, 'q1_to_q5_bed.mp3'),
        finalSfx: pick(r.finalSfx, ''),
        correctSfx: pick(r.correctSfx, 'q1_to_q4_correct.mp3'),
        loseSfx: pick(r.loseSfx, 'q1_to_q5_lose.mp3')
      };
    },

    getCurrentRoundBed: function() {
      return this.getRoundQuestionCues(this.roundIndex, this.questionInRoundIndex).bed;
    },

    stopStageTimer: function(keepDisplay) {
      clearTimeout(this._promptTimerShowTimeout);
      this._promptTimerShowTimeout = null;
      clearInterval(this._timerInterval);
      this._timerInterval = null;
      $('.timerSecondsDiv').removeClass('timer-countdown-active');
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(false);
      }
      if (typeof stopLifelineActiveSound === 'function') {
        try { stopLifelineActiveSound(); } catch (e) {}
      }
      if (!keepDisplay) {
        $('.timerStrapDiv').stop(true, true).css({ transition: '', opacity: 0 }).hide();
      }
    },

    resetStageTimerVisuals: function(durationSec) {
      for (var i = 1; i <= 60; i++) {
        $('#timerBar' + i + 'Img').css('opacity', 0);
      }
      var fillEl = document.querySelector('.timerBarFillDiv');
      if (fillEl) fillEl.style.scale = '0% 1';
      $('.timerSecondsDiv>span').text(formatGauntletTimerSec(durationSec));
      this._lastTimerSecDisplay = durationSec;
      this._lastTimerBarFrame = 0;
    },

    prepareStageTimerForPrompt: function(durationSec, runId, qToken) {
      var self = this;
      this.stopStageTimer(true);
      this._timerDurationSec = durationSec;
      this.resetStageTimerVisuals(durationSec);

      var $timerStrap = $('.timerStrapDiv');
      $timerStrap.stop(true, true).css({ transition: '', perspective: 0, bottom: '241px', opacity: 0 }).show();
      clearTimeout(this._promptTimerShowTimeout);
      this._promptTimerShowTimeout = setTimeout(function() {
        if (!self.isActive || self._runId !== runId || self._questionToken !== qToken) return;
        if (self.phase !== 'question_prompt' && self.phase !== 'question') return;
        $('.timerStrapDiv').stop(true, true).show().css({ transition: '', perspective: 0 })
          .transition({ perspective: 0, opacity: 1, bottom: '241px' }, 350, 'linear');
      }, 320);
    },

    startStageTimer: function(durationSec, runId, qToken, opts) {
      var self = this;
      this.stopStageTimer(true);
      this._timerDurationSec = durationSec;
      this._timerStartMs = Date.now();
      this.resetStageTimerVisuals(durationSec);

      var $timerStrap = $('.timerStrapDiv');
      if (!(opts && opts.preserveUpwardTransition)) {
        $timerStrap.stop(true, true).show().css({ transition: '', perspective: 0, bottom: '399px', opacity: 1 });
      } else {
        $timerStrap.show().css({ transition: '', opacity: 1 });
      }
      $('.timerSecondsDiv').addClass('timer-countdown-active');
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(true);
      }

      if (typeof startLifelineActiveSound === 'function') {
        startLifelineActiveSound("timer_bed.mp3");
      }

      var totalMs = durationSec * 1000;
      var fillEl = document.querySelector('.timerBarFillDiv');
      var $secSpan = $('.timerSecondsDiv>span');
      var $hudTimer = $('#gauntletHudTimer');
      var lastFillPct = -1;
      var tickMs = (typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode()) ? 90 : 45;
      this._timerInterval = setInterval(function() {
        if (!self.isActive || self._runId !== runId || self._questionToken !== qToken || self.phase !== 'question') {
          clearInterval(self._timerInterval);
          self._timerInterval = null;
          return;
        }
        var elapsedMs = Date.now() - self._timerStartMs;
        var remainingMs = Math.max(0, totalMs - elapsedMs);
        if (remainingMs <= 0) {
          self.stopStageTimer(true);
          $('#timerBar60Img').css('opacity', 1);
          if (fillEl) fillEl.style.scale = '100% 1';
          $secSpan.text('0');
          $hudTimer.text('0s');
          self.handleTimeout(runId, qToken);
          return;
        }
        if (document.hidden) {
          return;
        }

        var secRemaining = Math.ceil(remainingMs / 1000);
        if (secRemaining !== self._lastTimerSecDisplay) {
          self._lastTimerSecDisplay = secRemaining;
          $secSpan.text(formatGauntletTimerSec(secRemaining));
          $hudTimer.text(secRemaining + 's');
        }

        var fillPct = Math.round(Math.min(100, (elapsedMs / totalMs) * 100) * 10) / 10;
        if (fillEl && fillPct !== lastFillPct) {
          lastFillPct = fillPct;
          fillEl.style.scale = fillPct + '% 1';
        }

        var frame = Math.min(60, Math.max(0, Math.floor((elapsedMs / totalMs) * 60)));
        if (frame !== self._lastTimerBarFrame) {
          if (self._lastTimerBarFrame >= 1) {
            $('#timerBar' + self._lastTimerBarFrame + 'Img').css('opacity', 0);
          }
          if (frame >= 1) {
            $('#timerBar' + frame + 'Img').css('opacity', 1);
          }
          self._lastTimerBarFrame = frame;
        }
      }, tickMs);
    },

    stopAllAudio: function() {
      this.clearAudioCutTimeouts();
      try { if (typeof pauseTimer === 'function') pauseTimer(); } catch (e) {}
      try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      try { if (typeof stopShortActiveSound === 'function') stopShortActiveSound(); } catch (e) {}
      try { if (typeof stopShortPassiveSound === 'function') stopShortPassiveSound(); } catch (e) {}
      try { if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound(); } catch (e) {}
      try { if (typeof stopLifelinePassiveSound === 'function') stopLifelinePassiveSound(); } catch (e) {}
      try { if (typeof stopGeneralSound === 'function') stopGeneralSound(); } catch (e) {}
    },

    clearStageForGauntlet: function() {
      // Exit other modes cleanly
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
      }
      if (window.RapidFireEngine && window.RapidFireEngine.isActive) {
        window.RapidFireEngine.exitToSoloMode(false);
      }
      if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
        window.ShuffleEngine.exitToSoloMode(false);
      }
      if (typeof window.resetSuperQuestionAndSuperpowerState === 'function') {
        window.resetSuperQuestionAndSuperpowerState();
      }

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

      clearTimeout(window.__ataVoteTimeout);
      clearTimeout(window.__ataDoneTimeout);

      this.stopAllAudio();

      // Hide Solo, Welcome & other mode overlays
      if (typeof window.hideFffContestantHud === 'function') {
        window.hideFffContestantHud();
      }
      $('#stageWelcomeOverlay').data('dismissed', true).stop(true, true).hide();
      $('#tournamentStageHUD, #tournamentStageBanner, #tournamentStageCoronation').stop(true, true).hide();
      $('#rapidFireStageHUD, #rapidFireStageBanner, #rapidFireSummaryOverlay').stop(true, true).hide();
      $('#tournamentModal').removeClass('open').hide();
      $('.logoContainerDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      if (typeof hideAmountWon === 'function') hideAmountWon();
      $('.winStrapDiv').stop(true, true).removeClass('win-sparkle-active win-superpower-gold').css('opacity', 0);
      $('.ataGraphDiv').stop(true, true).css({ right: '-460px', opacity: 0 });
      $('.pafClockDiv').removeClass('is-open is-running is-warning is-critical is-paused').css('right', '');
      $('#pafCallerCard').removeClass('is-open is-talking is-thinking is-warning is-critical is-paused');
      $('.fastestFingerContestantsDiv').stop(true, true).css('opacity', 0);
      $('.fastestFingerRevealOrderDiv').stop(true, true).css('right', '-760px');
      $('#fastestContestant').stop(true, true).css('opacity', 0);
      $('.contestantNameAndLocationDiv').stop(true, true).css('opacity', 0);
      $('.lifeLinesLeftStrapDiv').stop(true, true).css('opacity', 0);

      if (typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
      if (typeof window.hideQuestionImage === 'function') window.hideQuestionImage();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideLevelStrap === 'function') hideLevelStrap();
      if (typeof hideLifeLineCentered === 'function') hideLifeLineCentered();
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
    },

    startGauntletGame: function() {
      clearTimeout(this._revealTimeout);
      this.stopStageTimer(false);
      this._runId = (this._runId || 0) + 1;
      this._questionToken = (this._questionToken || 0) + 1;
      var runId = this._runId;

      this.clearStageForGauntlet();
      this.resetStats();

      this.isActive = true;
      this.phase = 'loading';
      this._startGameTime = Date.now();

      if (typeof unlockAudioEngine === 'function') unlockAudioEngine();
      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('gauntlet');
      $('#btnTopGauntlet').html('<span>Exit Gauntlet</span>');
      $('#btnHostGauntlet').addClass('active').html('<span class="btn-icon">⚔️</span><span class="btn-text">Gauntlet: ON</span>');

      $('#gauntletSummaryOverlay').stop(true, true).hide();
      $('#gauntletExplanationCard').stop(true, true).hide();
      $('#gauntletStageHUD').stop(true, true).show();
      $('#gauntletStageBanner').stop(true, true).show();
      this.triggerHudRoundTransition();
      $('#gauntletStageNextBtn').hide();

      this.updateHUD();
      $('#gauntletBannerRoundText').text('THE GAUNTLET · PREPARING');
      $('#gauntletBannerCategoryText').text('GENERATING 21 QUESTIONS...');
      $('#gauntletBannerScoreText').text('SCORE: 0 PTS');

      $('#gauntletRoundIntroCard').stop(true, true).show();
      $('#gauntletIntroBadge').text('THE GAUNTLET');
      $('#gauntletIntroTitle').text('PREPARING FIVE-ROUND TRIAL');
      $('#gauntletIntroMeta').text('Generating progressive trivia across multiple knowledge categories...');
      $('#gauntletIntroDesc').text('Warm Up · Speed Round · Brain Breaker · The Eliminator · Final Showdown');
      $('#gauntletIntroStartBtn').prop('disabled', true).css('opacity', 0.6).text('Loading Questions...');

      var self = this;
      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      $.ajax({
        type: "POST",
        url: "/api/generate-questions?t=" + Date.now(),
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({ mode: "gauntlet", difficultyFilter: diffFilter, topic: topicFilter, roundId: Date.now() }),
        dataType: "json",
        timeout: 12000,
        success: function(data) {
          if (!self.isActive || self._runId !== runId) return;
          var list = (data && Array.isArray(data.questions)) ? data.questions : [];
          self.populateRoundsFromList(list);
          self.showRoundIntro(0);
        },
        error: function() {
          if (!self.isActive || self._runId !== runId) return;
          self.populateRoundsFromList([]);
          self.showRoundIntro(0);
        }
      });
    },

    populateRoundsFromList: function(serverList) {
      var buckets = [[], [], [], [], []];
      for (var i = 0; i < serverList.length; i++) {
        var mapped = mapServerQuestion(serverList[i], i);
        var rIdx = Math.min(4, Math.max(0, (mapped.round || 1) - 1));
        buckets[rIdx].push(mapped);
      }

      for (var r = 0; r < ROUNDS.length; r++) {
        var needed = ROUNDS[r].questionCount;
        if (buckets[r].length < needed) {
          var pool = LOCAL_FALLBACK_BY_ROUND[r + 1] || LOCAL_FALLBACK_BY_ROUND[1];
          for (var p = 0; p < pool.length && buckets[r].length < needed; p++) {
            var qCopy = shuffleOptionsCopy(pool[p]);
            qCopy.round = r + 1;
            buckets[r].push(qCopy);
          }
        }
        this.questionsByRound[r] = buckets[r].slice(0, needed);
      }
    },

    updateHUD: function() {
      var r = ROUNDS[this.roundIndex] || ROUNDS[0];
      var accPct = this.totalAnswered > 0 ? Math.round((this.totalCorrect / this.totalAnswered) * 100) : 0;

      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var diffSuffix = diffFilter !== 'progressive' ? (' · ' + diffFilter.toUpperCase()) : '';
      $('#gauntletHudScore').text(formatGauntletPoints(this.totalScore) + ' PTS');
      $('#gauntletHudAccuracy').text(this.totalCorrect + ' / ' + this.totalAnswered + ' (' + accPct + '%)');
      $('#gauntletHudRoundName').text('R' + r.id + '/5 · ' + r.name + diffSuffix);
      $('#gauntletHudQProgress').text((this.questionInRoundIndex + 1) + ' / ' + r.questionCount);
      var timerShown = (this.phase === 'question' || this.phase === 'locked') && this._lastTimerSecDisplay !== null
        ? this._lastTimerSecDisplay
        : r.timeSec;
      $('#gauntletHudTimer').text(timerShown + 's');
      $('#gauntletHudPointsValue').text('+' + formatGauntletPoints(r.points) + ' PTS');

      // Update 5 round indicator segments
      for (var i = 0; i < ROUNDS.length; i++) {
        var $step = $('#gauntletStep' + (i + 1));
        if (!$step.length) continue;
        $step.removeClass('is-current is-complete is-eliminated');
        if (i < this.roundIndex) {
          $step.addClass('is-complete');
        } else if (i === this.roundIndex) {
          $step.addClass(this.eliminated ? 'is-eliminated' : 'is-current');
        }
      }

      // Eliminator strike counter
      var $strikesBox = $('#gauntletEliminatorStrikes');
      if (r.id === 4) {
        $strikesBox.show();
        $('#gauntletStrikesText').text(this.eliminatorWrongCount + ' / 3 WRONG');
        for (var s = 1; s <= 3; s++) {
          var $dot = $('#gauntletStrikeDot' + s);
          if (s <= this.eliminatorWrongCount) {
            $dot.addClass('is-strike');
          } else {
            $dot.removeClass('is-strike');
          }
        }
      } else {
        $strikesBox.hide();
      }

      // Left banner straps
      $('#gauntletBannerRoundText').text('ROUND ' + r.id + '/5 · ' + r.name + ' · Q' + (this.questionInRoundIndex + 1) + '/' + r.questionCount);
      $('#gauntletBannerScoreText').text('SCORE: ' + formatGauntletPoints(this.totalScore) + ' PTS');
    },

    showRoundIntro: function(rIdx) {
      if (!this.isActive) return;
      this.roundIndex = rIdx;
      this.questionInRoundIndex = 0;
      this.phase = 'round_intro';
      this.pendingOutcome = null;

      this.stopStageTimer(false);
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
      $('#gauntletExplanationCard').stop(true, true).hide();
      $('#gauntletStageNextBtn').hide();
      $('#gauntletStageHUD').stop(true, true).show();
      $('#gauntletStageBanner').stop(true, true).show();
      if (rIdx > 0) {
        this.triggerHudRoundTransition();
      }

      var r = ROUNDS[rIdx];
      this.updateHUD();
      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ gauntletRound: r.id, energyLift: true });
      }
      $('#gauntletBannerCategoryText').text(r.name + ' · +' + r.points + ' PTS / Q');

      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      $('#gauntletIntroBadge').text('ROUND ' + r.id + ' OF 5' + (diffFilter !== 'progressive' ? ' · ' + diffFilter.toUpperCase() + ' POOL' : ''));
      $('#gauntletIntroTitle').text(r.name);
      $('#gauntletIntroMeta').text(r.subtitle);
      $('#gauntletIntroDesc').text(r.rulesNote);
      $('#gauntletIntroDesc').css('color', r.id === 4 ? '#fca5a5' : (r.id === 5 ? '#fde047' : '#cbd5e1'));
      $('#gauntletIntroStartBtn')
        .prop('disabled', false)
        .css('opacity', 1)
        .text(r.id === 5 ? 'Enter Final Showdown →' : 'Start Round ' + r.id + ' →');

      $('#gauntletRoundIntroCard').stop(true, true).fadeIn(220);

      if (rIdx === 0) {
        this.stopAllAudio();
      } else {
        this.clearAudioCutTimeouts();
      }
      if (typeof showToastNotification === 'function') {
        showToastNotification('⚔️ Round ' + r.id + ': ' + r.name + ' (' + r.questionCount + 'Q · ' + r.timeSec + 's · +' + r.points + ' pts)');
      }
    },

    beginActiveRound: function() {
      if (!this.isActive || this.phase !== 'round_intro') return;
      $('#gauntletRoundIntroCard').stop(true, true).fadeOut(180);
      this.loadQuestion(0);
    },

    loadQuestion: function(qIdxInRound) {
      if (!this.isActive) return;
      var r = ROUNDS[this.roundIndex];
      var roundQuestions = this.questionsByRound[this.roundIndex] || [];
      if (qIdxInRound >= roundQuestions.length) {
        this.completeCurrentRound();
        return;
      }

      clearTimeout(this._revealTimeout);
      this.clearOptTimeouts();
      this.clearAudioCutTimeouts();
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
      }

      this.questionInRoundIndex = qIdxInRound;
      this.phase = 'question_prompt';
      this.pendingOutcome = null;
      window.__lightsDownLightingTheme = null;
      if (typeof window.clearWrongAnswerLighting === 'function') {
        window.clearWrongAnswerLighting();
      }
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ gauntletRound: r.id });
      }
      this._lastTimerSecDisplay = r.timeSec;
      this._questionToken = (this._questionToken || 0) + 1;
      var runId = this._runId;
      var qToken = this._questionToken;
      var q = roundQuestions[qIdxInRound];
      var cues = this.getRoundQuestionCues(this.roundIndex, qIdxInRound);

      $('#gauntletExplanationCard').stop(true, true).hide();

      // Reset lozenge colors cleanly & keep options hidden off-screen for manual studio reveal
      if (typeof resetAnswerStraps === 'function') {
        resetAnswerStraps();
      }
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
      $('.answerP').css({ 'color': '#FFFFFF', 'text-shadow': '2px 2px 0px black', 'opacity': 0 });
      $('.letterP').css({ 'color': '#EA932C', 'text-shadow': '2px 2px 0px black', 'opacity': 0 });

      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);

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

      // Slide ONLY the Question Strap onto stage first and display the WWTBAM countdown timer above it
      if (typeof revealQuestionAndAnswerStraps === 'function') {
        revealQuestionAndAnswerStraps();
      } else {
        $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
      }
      $('.questionStrapDiv').transition({ perspective: 4096, bottom: '62px' }, 700, 'cubic-bezier(0.5, 2, 0.5, 1)');
      this.prepareStageTimerForPrompt(r.timeSec, runId, qToken);

      // Authentic WWTBAM Lights Down & bed continuity before options reveal
      if (cues.isContinuousTier) {
        // Round 1 (Classic Solo Q1-Q5 style): Lights Down on Q1 only; Q2-Q5 keep Q1-Q5 bed flowing continuously
        if (qIdxInRound === 0 && cues.lightsDown) {
          if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
          if (typeof startGeneralSound === 'function') {
            startGeneralSound(cues.lightsDown, false);
          }
          this._lightsDownCutTimeout = setTimeout(function() {
            if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
          }, 1000);
        }
      } else {
        // Rounds 2, 3, 4, 5: per-question Lights Down cue + crisp broadcast cut of prior passive bed
        if (typeof stopGeneralSound === 'function') stopGeneralSound();
        if (cues.lightsDown && typeof startLongActiveSound === 'function') {
          startLongActiveSound(cues.lightsDown);
          var cutDelay = (qIdxInRound === 0) ? 1000 : 420;
          this._lightsDownCutTimeout = setTimeout(function() {
            if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
          }, cutDelay);
        }
      }

      this.updateHUD();
      $('#gauntletBannerCategoryText').text(resolvedCat.toUpperCase() + ' · PRESS → TO REVEAL OPTIONS');
      $('#gauntletStageNextBtn').text('Reveal Options →').show();
    },

    revealOptions: function() {
      if (!this.isActive || this.phase !== 'question_prompt') return;
      var r = ROUNDS[this.roundIndex];
      var q = (this.questionsByRound[this.roundIndex] || [])[this.questionInRoundIndex];
      if (!q) return;

      this.phase = 'question';
      var runId = this._runId;
      var qToken = this._questionToken;
      var self = this;
      var cues = this.getRoundQuestionCues(this.roundIndex, this.questionInRoundIndex);

      clearTimeout(this._promptTimerShowTimeout);
      this._promptTimerShowTimeout = null;
      this.clearAudioCutTimeouts();

      $('#gauntletStageNextBtn').hide();

      // Classic WWTBAM animation: slide question strap & timer strap up together, then bounce A/B & C/D lozenges
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function() {
        $('.questionStrapDiv').transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
      });
      $('.timerStrapDiv').stop(true, true).show().css({ transition: '', opacity: 1 }).transition({ perspective: 0, bottom: '408px' }, 250, 'linear', function() {
        $('.timerStrapDiv').transition({ perspective: 4096, bottom: '399px' }, 375, 'linear');
      });
      this.clearOptTimeouts();
      this._optTimeouts.push(setTimeout(function() {
        if (!self.isActive || self._runId !== runId || self._questionToken !== qToken) return;
        $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
      }, 0));
      this._optTimeouts.push(setTimeout(function() {
        if (!self.isActive || self._runId !== runId || self._questionToken !== qToken) return;
        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
      }, 80));

      if (typeof revealAllAnswersAtOnce === 'function') {
        revealAllAnswersAtOnce();
      } else {
        $('.answerP, .letterP, .diagonalImg').css('opacity', 1);
      }
      if (typeof window.triggerOneTimeStrapGlint === 'function') {
        window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
      }

      // Authentic WWTBAM suspense bed & 200ms Lights Down cut
      if (cues.bed) {
        if (cues.isContinuousTier) {
          if (typeof startLongPassiveSound === 'function') {
            var curSrc = (window.GameVariables && window.GameVariables.LongPassiveSound && window.GameVariables.LongPassiveSound.src) || '';
            var bedPaused = !(window.GameVariables && window.GameVariables.LongPassiveSound && !window.GameVariables.LongPassiveSound.paused);
            if (bedPaused || curSrc.indexOf(cues.bed) === -1) {
              startLongPassiveSound(cues.bed, true);
            }
          }
        } else {
          if (typeof startLongPassiveSound === 'function') {
            startLongPassiveSound(cues.bed, true);
          }
          this._bgCutTimeout = setTimeout(function() {
            if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
          }, 420);
        }
      }

      var resolvedCat = q.category || 'General Knowledge';
      $('#gauntletBannerCategoryText').text(resolvedCat.toUpperCase() + ' · +' + r.points + ' PTS');
      this.startStageTimer(r.timeSec, runId, qToken, { preserveUpwardTransition: true });
    },

    handleAnswer: function(optLetter) {
      if (!this.isActive) return;
      if (this.phase === 'question_prompt') {
        if (typeof showToastNotification === 'function') {
          showToastNotification('👉 Reveal the options first (press → or click Reveal Options)!');
        }
        return;
      }
      if (this.phase !== 'question') return;

      var opt = String(optLetter || '').toLowerCase();
      if (['a', 'b', 'c', 'd'].indexOf(opt) === -1) return;

      var r = ROUNDS[this.roundIndex] || ROUNDS[0];
      var q = (this.questionsByRound[this.roundIndex] || [])[this.questionInRoundIndex];
      if (!q) return;

      this.phase = 'locked';
      var runId = this._runId;
      var qToken = this._questionToken;
      this.stopStageTimer(true);
      this.clearAudioCutTimeouts();

      var optUpper = opt.toUpperCase();
      // Lock in chosen WWTBAM lozenge (1s Diamond Flash + Swooping Orange) and wait for user to reveal the answer
      if (typeof window.triggerAnswerLockAnimation === 'function') {
        window.triggerAnswerLockAnimation(optUpper);
      } else {
        $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
      }
      if (typeof window.refreshStudioLightingFromState === 'function') {
        window.refreshStudioLightingFromState({ source: 'gauntlet-lock', locked: true, gauntletRound: r.id });
      } else if (typeof window.setStudioPhase === 'function') {
        window.setStudioPhase('high_stakes', { source: 'gauntlet-lock', locked: true });
      }
      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('lock-in');
      }

      // Round 1 has NO final answer theme (continuous bed); Rounds 2-5 play Final Answer & cut bed after 200ms
      var cues = this.getRoundQuestionCues(this.roundIndex, this.questionInRoundIndex);
      if (cues.finalSfx) {
        if (typeof startLongActiveSound === 'function') {
          startLongActiveSound(cues.finalSfx);
        }
        this._bgCutTimeout = setTimeout(function() {
          if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        }, 200);
      }

      if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
        window.AudienceAudio.playMurmur({
          durationMs: 1800,
          intensity: r.id >= 4 ? 0.85 : 0.62,
          tension: r.id >= 4 ? 0.8 : 0.45
        });
      }

      this.pendingOutcome = {
        chosenOptLower: opt,
        timedOut: false,
        runId: runId,
        qToken: qToken
      };

      this.updateHUD();
      $('#gauntletBannerCategoryText').text('🔒 LOCKED (' + optUpper + ') · PRESS → TO REVEAL ANSWER');
      $('#gauntletStageNextBtn').text('Reveal Answer →').show();
    },

    handleTimeout: function(runId, qToken) {
      if (!this.isActive || this._runId !== runId || this._questionToken !== qToken || this.phase !== 'question') return;
      this.phase = 'locked';
      this.clearAudioCutTimeouts();
      if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
      if (typeof window.triggerWrongAnswerLighting === 'function') {
        window.triggerWrongAnswerLighting();
      }
      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('wrong-sweep');
      }
      if (typeof startGeneralSound === 'function') {
        startGeneralSound("time_up.mp3", false);
      }
      if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
        window.AudienceAudio.playGasp({ intensity: 0.75 });
      }
      this.pendingOutcome = {
        chosenOptLower: null,
        timedOut: true,
        runId: runId,
        qToken: qToken
      };

      this.updateHUD();
      $('#gauntletBannerCategoryText').text("⏰ TIME'S UP! · PRESS → TO REVEAL ANSWER");
      $('#gauntletStageNextBtn').text('Reveal Answer →').show();
    },

    revealPendingOutcome: function() {
      if (!this.isActive || this.phase !== 'locked' || !this.pendingOutcome) return;
      var pending = this.pendingOutcome;
      if (pending.runId !== this._runId || pending.qToken !== this._questionToken) {
        this.pendingOutcome = null;
        return;
      }
      this.pendingOutcome = null;
      this.evaluateOutcome(pending.chosenOptLower, pending.timedOut);
    },

    evaluateOutcome: function(chosenOptLower, timedOut) {
      var r = ROUNDS[this.roundIndex];
      var q = (this.questionsByRound[this.roundIndex] || [])[this.questionInRoundIndex];
      if (!q) return;

      clearTimeout(this._revealTimeout);
      this.clearAudioCutTimeouts();
      if (typeof window.clearAnswerLockAnimation === 'function') {
        window.clearAnswerLockAnimation(true);
      }
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
      }

      this.phase = 'explanation';
      var correctLower = (q.correct || 'a').toLowerCase();
      var correctUpper = correctLower.toUpperCase();
      var isCorrect = !timedOut && chosenOptLower === correctLower;
      var cues = this.getRoundQuestionCues(this.roundIndex, this.questionInRoundIndex);

      this.totalAnswered += 1;
      var rStat = this.roundStats[this.roundIndex];
      rStat.attempted += 1;

      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      if (typeof stopShortActiveSound === 'function') stopShortActiveSound();
      if (window.MillionaireFeatures && window.MillionaireFeatures.currentRemixAudio) {
        try { window.MillionaireFeatures.currentRemixAudio.pause(); } catch (e) {}
      }

      if (isCorrect) {
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }

        // Round 1 Q1-Q4 keeps continuous bed flowing; Round 1 Q5 & all of Rounds 2-5 cut passive bed cleanly
        if (!cues.isContinuousTier || this.questionInRoundIndex === r.questionCount - 1) {
          if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        }
        if (typeof startGeneralSound === 'function' && cues.correctSfx) {
          startGeneralSound(cues.correctSfx, false);
          if (window.GameVariables && window.GameVariables.GeneralSound) {
            window.GameVariables.GeneralSound.loop = false;
          }
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({
            durationMs: r.id >= 4 ? 2900 : 2000,
            intensity: r.id >= 4 ? 0.92 : 0.74
          });
        }

        this.totalCorrect += 1;
        this.totalScore += r.points;
        rStat.correct += 1;
        rStat.points += r.points;
        if (r.id === 5) {
          this.finalShowdownWon = true;
        }
        if (typeof window.triggerCorrectAnswerLighting === 'function') {
          window.triggerCorrectAnswerLighting({
            isMilestone: (r.id >= 4 || this.questionInRoundIndex >= r.questionCount - 1),
            durationMs: 2200
          });
        }
      } else {
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        if (typeof revealNormalToCorrectAnswerStep1 === 'function') {
          revealNormalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }

        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof startGeneralSound === 'function' && cues.loseSfx) {
          startGeneralSound(cues.loseSfx, false);
          if (window.GameVariables && window.GameVariables.GeneralSound) {
            window.GameVariables.GeneralSound.loop = false;
          }
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: r.id >= 4 ? 0.9 : 0.72 });
        }

        if (r.id === 4) {
          this.eliminatorWrongCount += 1;
          if (this.eliminatorWrongCount >= (r.eliminationLimit || 3)) {
            this.eliminated = true;
          }
        }
      }

      if (this.questionInRoundIndex >= r.questionCount - 1 && !this.eliminated) {
        rStat.cleared = true;
      }

      var resolvedCat = q.category || 'General Knowledge';
      $('#gauntletBannerCategoryText').text(resolvedCat.toUpperCase() + ' · +' + r.points + ' PTS');
      this.updateHUD();
      this.showExplanationCard(q, chosenOptLower, isCorrect, timedOut);
    },

    showExplanationCard: function(q, chosenOptLower, isCorrect, timedOut) {
      var r = ROUNDS[this.roundIndex];
      var correctLower = (q.correct || 'a').toLowerCase();
      var correctUpper = correctLower.toUpperCase();
      var correctText = q[correctLower] || '';
      var escHtml = function(val) {
        return String(val == null ? '' : val)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      };

      // Hide countdown strap cleanly while explanation sits above question strap
      this.stopStageTimer(false);

      var $card = $('#gauntletExplanationCard');
      var $badge = $('#gauntletExpOutcomeBadge');
      var $sub = $('#gauntletExpAnswerSummary');
      var $body = $('#gauntletExpText');
      var $strike = $('#gauntletExpStrikeNotice');
      var $btn = $('#gauntletExpNextBtn');

      if (isCorrect) {
        $card.css('border-color', '#10b981');
        $badge.css({ background: 'rgba(16, 185, 129, 0.2)', borderColor: 'rgba(52, 211, 153, 0.65)', color: '#4ade80' })
          .text('CORRECT!  +' + formatGauntletPoints(r.points) + ' PTS');
        $sub.html('Confirmed: <strong style="color:#4ade80;">(' + correctUpper + ') ' + escHtml(correctText) + '</strong>');
      } else if (timedOut) {
        $card.css('border-color', '#ef4444');
        $badge.css({ background: 'rgba(239, 68, 68, 0.2)', borderColor: 'rgba(248, 113, 113, 0.65)', color: '#fca5a5' })
          .text("TIME'S UP!  +0 PTS");
        $sub.html('Correct Answer: <strong style="color:#4ade80;">(' + correctUpper + ') ' + escHtml(correctText) + '</strong>');
      } else {
        var chosenUpper = chosenOptLower.toUpperCase();
        var chosenText = q[chosenOptLower] || '';
        $card.css('border-color', '#ef4444');
        $badge.css({ background: 'rgba(239, 68, 68, 0.2)', borderColor: 'rgba(248, 113, 113, 0.65)', color: '#fca5a5' })
          .text('INCORRECT  +0 PTS');
        $sub.html(
          '<span style="color:#fca5a5;">Your Answer: (' + chosenUpper + ') ' + escHtml(chosenText) + '</span>' +
          ' &nbsp;·&nbsp; <span style="color:#4ade80;">Correct: <strong>(' + correctUpper + ') ' + escHtml(correctText) + '</strong></span>'
        );
      }

      if (r.id === 4 && !isCorrect) {
        if (this.eliminated) {
          $strike.css({ color: '#fecaca', background: 'rgba(185, 28, 28, 0.35)', borderColor: 'rgba(248, 113, 113, 0.7)' })
            .text('ELIMINATED! 3 INCORRECT ANSWERS IN THE ELIMINATOR (3 / 3)')
            .show();
        } else {
          $strike.css({ color: '#fde68a', background: 'rgba(217, 119, 6, 0.24)', borderColor: 'rgba(251, 191, 36, 0.55)' })
            .text('THE ELIMINATOR WARNING: STRIKE ' + this.eliminatorWrongCount + ' OF 3')
            .show();
        }
      } else {
        $strike.hide();
      }

      $body.text(q.explanation || ('The correct answer is "' + correctText + '".'));

      var isLastInRound = (this.questionInRoundIndex >= r.questionCount - 1);
      var isFinalRound = (this.roundIndex >= ROUNDS.length - 1);
      var btnLabel = 'Next Question →';
      if (this.eliminated || (isLastInRound && isFinalRound)) {
        btnLabel = 'View Final Summary →';
      } else if (isLastInRound) {
        var nextRound = ROUNDS[this.roundIndex + 1];
        btnLabel = 'Continue to Round ' + nextRound.id + ': ' + nextRound.name + ' →';
      }

      $btn.text(btnLabel);
      $('#gauntletStageNextBtn').text(btnLabel).show();
      $card.stop(true, true).fadeIn(220);
    },

    advanceStep: function() {
      if (!this.isActive) return;
      if (this.phase === 'round_intro') {
        if (!$('#gauntletIntroStartBtn').prop('disabled')) {
          this.beginActiveRound();
        }
        return;
      }
      if (this.phase === 'question_prompt') {
        this.revealOptions();
        return;
      }
      if (this.phase === 'locked') {
        this.revealPendingOutcome();
        return;
      }
      if (this.phase === 'explanation') {
        $('#gauntletExplanationCard').stop(true, true).hide();
        $('#gauntletStageNextBtn').hide();

        if (this.eliminated) {
          this.showSummary();
          return;
        }

        var r = ROUNDS[this.roundIndex];
        if (this.questionInRoundIndex + 1 < r.questionCount) {
          this.loadQuestion(this.questionInRoundIndex + 1);
        } else {
          this.completeCurrentRound();
        }
      }
    },

    completeCurrentRound: function() {
      if (!this.isActive) return;
      if (this.roundStats[this.roundIndex]) {
        this.roundStats[this.roundIndex].cleared = true;
      }
      if (this.roundIndex + 1 < ROUNDS.length) {
        this.showRoundIntro(this.roundIndex + 1);
      } else {
        this.showSummary();
      }
    },

    showSummary: function() {
      this.phase = 'summary';
      this.stopStageTimer(false);
      this.stopAllAudio();

      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
      $('#gauntletExplanationCard').stop(true, true).hide();
      $('#gauntletRoundIntroCard').stop(true, true).hide();
      $('#gauntletStageBanner').stop(true, true).hide();

      var roundsCleared = 0;
      for (var i = 0; i < this.roundStats.length; i++) {
        if (this.roundStats[i].cleared) roundsCleared++;
      }

      var accuracyPct = this.totalAnswered > 0 ? Math.round((this.totalCorrect / this.totalAnswered) * 100) : 0;
      var rank = getRankTitle(accuracyPct, roundsCleared, this.eliminated, this.finalShowdownWon);
      var elapsedSec = Math.max(1, Math.round((Date.now() - (this._startGameTime || Date.now())) / 1000));

      if (this.eliminated) {
        if (typeof window.triggerWrongAnswerLighting === 'function') window.triggerWrongAnswerLighting();
        if (typeof startGeneralSound === 'function') startGeneralSound('game_over.mp3', false);
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.86 });
        }
        $('#gauntletSummaryTitle').text('ELIMINATED IN ROUND 4');
        $('#gauntletSummarySubtitle').text('Three incorrect answers in THE ELIMINATOR ended your Gauntlet run. Review your performance below and try again!');
      } else if (this.finalShowdownWon) {
        if (typeof window.triggerMillionaireWinLighting === 'function') {
          window.triggerMillionaireWinLighting();
        } else if (typeof window.clearWrongAnswerLighting === 'function') {
          window.clearWrongAnswerLighting();
        }
        if (typeof startGeneralSound === 'function') startGeneralSound('q15_correct.mp3', false);
        if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 3600, intensity: 0.96 });
        }
        $('#gauntletSummaryTitle').text('THE GAUNTLET CONQUERED!');
        $('#gauntletSummarySubtitle').text('You survived all five progressive rounds and nailed the 1,000-point Final Showdown!');
      } else {
        if (typeof window.triggerCorrectAnswerLighting === 'function') {
          window.triggerCorrectAnswerLighting({ isMilestone: true, durationMs: 3200 });
        } else if (typeof window.clearWrongAnswerLighting === 'function') {
          window.clearWrongAnswerLighting();
        }
        if (typeof startGeneralSound === 'function') startGeneralSound('q10_correct.mp3', false);
        if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 2800, intensity: 0.85 });
        }
        $('#gauntletSummaryTitle').text('THE GAUNTLET COMPLETE');
        $('#gauntletSummarySubtitle').text('You reached the Final Showdown and completed all five rounds in ' + elapsedSec + 's.');
      }

      $('#gauntletSumScore').text(formatGauntletPoints(this.totalScore) + ' PTS');
      $('#gauntletSumAccuracy').text(accuracyPct + '% (' + this.totalCorrect + '/' + this.totalAnswered + ')');
      $('#gauntletSumRounds').text(roundsCleared + ' / 5');
      $('#gauntletSumRank').text(rank.title).css('color', rank.tierColor);

      var rowsHtml = '';
      for (var r = 0; r < this.roundStats.length; r++) {
        var st = this.roundStats[r];
        var statusLabel = st.attempted === 0
          ? '<span style="color:#64748b;">Not Reached</span>'
          : (this.eliminated && r === 3
            ? '<span style="color:#f87171;font-weight:700;">Eliminated</span>'
            : '<span style="color:#4ade80;font-weight:700;">Completed</span>');
        rowsHtml +=
          '<tr style="border-bottom:1px solid rgba(148,163,184,0.14);">' +
            '<td style="padding:7px 10px;font-weight:700;color:#fde68a;">R' + st.id + ' · ' + st.name + '</td>' +
            '<td style="padding:7px 10px;text-align:center;color:#e2e8f0;">' + st.correct + ' / ' + st.attempted + '</td>' +
            '<td style="padding:7px 10px;text-align:right;font-weight:700;color:#fbbf24;">' + formatGauntletPoints(st.points) + ' pts</td>' +
            '<td style="padding:7px 10px;text-align:right;">' + statusLabel + '</td>' +
          '</tr>';
      }
      $('#gauntletSummaryBreakdownBody').html(rowsHtml);

      $('#gauntletSummaryOverlay').stop(true, true).fadeIn(240);
    },

    returnToMainMenu: function() {
      this.exitToSoloMode(false);
      if (typeof window.showMainMenu === 'function') {
        window.showMainMenu();
      } else {
        $('#stageWelcomeOverlay').data('dismissed', false).stop(true, true).css({ display: 'flex', opacity: 0 }).animate({ opacity: 1 }, 200);
      }
    },

    exitToSoloMode: function(resetGame) {
      clearTimeout(this._revealTimeout);
      this.clearOptTimeouts();
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
      }
      this.stopStageTimer(false);
      this._runId = (this._runId || 0) + 1;
      this._questionToken = (this._questionToken || 0) + 1;
      this.isActive = false;
      this.phase = 'idle';
      this.pendingOutcome = null;

      this.stopAllAudio();

      $('#gauntletStageHUD').stop(true, true).removeClass('is-sliding-in').hide();
      $('#gauntletStageBanner').stop(true, true).removeClass('is-sliding-in').hide();
      $('#gauntletRoundIntroCard').stop(true, true).hide();
      $('#gauntletExplanationCard').stop(true, true).hide();
      $('#gauntletSummaryOverlay').stop(true, true).hide();
      $('#gauntletStageNextBtn').hide();

      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();

      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('solo');
      $('#btnTopGauntlet').html('<span>The Gauntlet</span>');
      $('#btnHostGauntlet').removeClass('active').html('<span class="btn-icon">⚔️</span><span class="btn-text">The Gauntlet</span>');

      if (resetGame !== false && typeof resetAndStartNewGame === 'function') {
        resetAndStartNewGame();
        if (typeof showToastNotification === 'function') {
          showToastNotification("🎮 Returned to Who Wants To Be A Millionaire.");
        }
      }
    }
  };
})();
