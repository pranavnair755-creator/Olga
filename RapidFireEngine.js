/**
 * RapidFireEngine.js
 * High-speed Rapid Fire Mode:
 *  - Answer questions back-to-back until you get one wrong OR reach 100/100!
 *  - Live Streak Counter & Best Streak persistence
 *  - Plays the uploaded Rapid Fire Rave Style cue in an infinite loop during the streak
 */

(function() {
  const RAPID_FIRE_BED_CUE = "/public/assets/aistudio/Fastest_Finger_First_Correct_Order__Rave_Style_ver._1__-_Who_Wants_to_Be_a_Millionaire__fanmade___cOtlBPwMR20__556cf530.mp3";
  const BEST_STREAK_STORAGE_KEY = "wwtbam_rapid_best_streak";
  const MAX_QUESTIONS_PER_ROUND = 100;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const RAPID_FIRE_LOCAL_FALLBACK = [
    { category: "Geography", question: "Which mountain pass connects Pakistan and Afghanistan through the Spin Ghar range?", a: "Bolan Pass", b: "Khyber Pass", c: "Zoji La", d: "Nathu La", correct: "b" },
    { category: "Science", question: "Which vitamin is commonly known as ascorbic acid and helps prevent scurvy?", a: "Vitamin A", b: "Vitamin C", c: "Vitamin E", d: "Vitamin K", correct: "b" },
    { category: "Cinema", question: "Who composed the iconic score for the original 1977 'Star Wars' film?", a: "Hans Zimmer", b: "John Williams", c: "Jerry Goldsmith", d: "Ennio Morricone", correct: "b" },
    { category: "Sports", question: "In cricket, how many balls constitute a single legal over in standard international play?", a: "Five", b: "Six", c: "Seven", d: "Eight", correct: "b" },
    { category: "Literature", question: "Which Herman Melville novella tells the story of a scrappy clerk who replies 'I would prefer not to'?", a: "Billy Budd", b: "Bartleby, the Scrivener", c: "Benito Cereno", d: "Omoo", correct: "b" },
    { category: "Chemistry", question: "Which noble gas gives classic bright red-orange advertising tubes their familiar glow?", a: "Helium", b: "Neon", c: "Xenon", d: "Radon", correct: "b" },
    { category: "Music", question: "How many pedals are fitted beneath a standard modern concert grand piano?", a: "3", b: "2", c: "4", d: "5", correct: "a" },
    { category: "World Capitals", question: "What is the capital city of Finland?", a: "Tampere", b: "Turku", c: "Helsinki", d: "Oulu", correct: "c" },
    { category: "Human Body", question: "How many pairs of true, false, and floating ribs total up to in a typical human rib cage?", a: "10 pairs", b: "11 pairs", c: "12 pairs", d: "14 pairs", correct: "c" },
    { category: "Technology", question: "Which wireless short-range standard took its name from 10th-century Danish King Harald?", a: "Zigbee", b: "Bluetooth", c: "NFC", d: "Thread", correct: "b" },
    { category: "History", question: "In which Norwegian city is the annual Nobel Peace Prize formally presented?", a: "Oslo", b: "Bergen", c: "Trondheim", d: "Stavanger", correct: "a" },
    { category: "Cuisine", question: "Which aged Italian sheep's-milk cheese gives classic Roman cacio e pepe its sharp bite?", a: "Ricotta", b: "Pecorino Romano", c: "Mascarpone", d: "Fontina", correct: "b" },
    { category: "Astronomy", question: "What term describes the luminous band of faint stars crossing Earth's night sky from inside our galaxy?", a: "Zodiac", b: "Milky Way", c: "Oort Cloud", d: "Ecliptic", correct: "b" },
    { category: "Mathematics", question: "What is the sum of the first five positive odd integers (1 + 3 + 5 + 7 + 9)?", a: "21", b: "23", c: "25", d: "27", correct: "c" },
    { category: "Wildlife", question: "Which nocturnal primate native to Madagascar is famed for tapping tree bark with a slender middle finger?", a: "Tarsier", b: "Aye-aye", c: "Slow loris", d: "Galago", correct: "b" },
    { category: "Art", question: "Which Norwegian Expressionist painted 'The Scream' in 1893?", a: "Ernst Kirchner", b: "Edvard Munch", c: "Egon Schiele", d: "Emil Nolde", correct: "b" },
    { category: "Physics", question: "Which SI unit quantifies electrical capacitance?", a: "Henry", b: "Weber", c: "Farad", d: "Siemens", correct: "c" },
    { category: "World Landmarks", question: "In which country stands the dramatic monolithic limestone citadel known as Sigiriya (Lion Rock)?", a: "Thailand", b: "Sri Lanka", c: "Myanmar", d: "Laos", correct: "b" },
    { category: "Mythology", question: "In Egyptian mythology, which jackal-headed deity oversees embalming and guides souls to the underworld?", a: "Horus", b: "Anubis", c: "Thoth", d: "Sobek", correct: "b" },
    { category: "Languages", question: "Which Semitic language is written right-to-left using the Alef-Bet script?", a: "Greek", b: "Hebrew", c: "Amharic", d: "Armenian", correct: "b" },
    { category: "Currencies", question: "What is the official national currency of South Africa?", a: "Shilling", b: "Naira", c: "Rand", d: "Kwacha", correct: "c" },
    { category: "Earth Science", question: "Which scale ranks the relative resistance of minerals to scratching from 1 (talc) to 10 (diamond)?", a: "Kelvin scale", b: "Richter scale", c: "Mohs scale", d: "Mercalli scale", correct: "c" },
    { category: "Botany", question: "Which carnivorous bog plant snaps hinged leaves shut when prey brushes tiny trigger hairs?", a: "Sundew", b: "Venus flytrap", c: "Butterwort", d: "Bladderwort", correct: "b" },
    { category: "Sports", question: "Which country hosts the prestigious annual Tour de France bicycle race each July?", a: "Belgium", b: "France", c: "Spain", d: "Italy", correct: "b" },
    { category: "Inventions", question: "Which German physicist discovered X-rays in 1895 while experimenting with cathode-ray tubes?", a: "Wilhelm Roentgen", b: "Max Planck", c: "Robert Koch", d: "Heinrich Hertz", correct: "a" },
    { category: "Indian Geography", question: "Which coastal state of southwestern India is celebrated for its tranquil palm-lined backwaters?", a: "Goa", b: "Kerala", c: "Karnataka", d: "Andhra Pradesh", correct: "b" },
    { category: "Music", question: "Which virtuoso cellist founded the multicultural Silkroad Ensemble?", a: "Mstislav Rostropovich", b: "Yo-Yo Ma", c: "Mischa Maisky", d: "Steven Isserlis", correct: "b" },
    { category: "Biology", question: "Which molecule serves as the primary short-term energy currency inside living cells?", a: "RNA", b: "ATP", c: "NAD", d: "ADP", correct: "b" },
    { category: "Cinema", question: "Which Italian director crafted the 1966 spaghetti Western classic 'The Good, the Bad and the Ugly'?", a: "Federico Fellini", b: "Sergio Leone", c: "Roberto Rossellini", d: "Luchino Visconti", correct: "b" },
    { category: "Space", question: "Which bright red supergiant star anchors the upper-left shoulder of the constellation Orion?", a: "Rigel", b: "Betelgeuse", c: "Aldebaran", d: "Antares", correct: "b" },
    { category: "Indian History", question: "Which ancient university in present-day Bihar attracted scholars from across Asia for centuries?", a: "Takshashila", b: "Nalanda", c: "Vikramashila", d: "Vallabhi", correct: "b" },
    { category: "Geography", question: "Which major Mediterranean island sits directly south of mainland Greece and hosts the Palace of Knossos?", a: "Cyprus", b: "Rhodes", c: "Crete", d: "Malta", correct: "c" },
    { category: "Chemistry", question: "Which chemical element is identified by the symbol 'Ne' on the periodic table?", a: "Nickel", b: "Neon", c: "Nitrogen", d: "Neodymium", correct: "b" },
    { category: "Literature", question: "Which English poet authored the sweeping 1667 blank-verse epic 'Paradise Lost'?", a: "Geoffrey Chaucer", b: "John Donne", c: "John Milton", d: "Alexander Pope", correct: "c" },
    { category: "Architecture", question: "Which cantilevered Pennsylvania home over a waterfall was designed by Frank Lloyd Wright?", a: "Robie House", b: "Fallingwater", c: "Taliesin West", d: "Guggenheim Annex", correct: "b" },
    { category: "Computing", question: "Which data structure operates strictly on a Last-In, First-Out (LIFO) ordering principle?", a: "Queue", b: "Stack", c: "Heap", d: "Linked list", correct: "b" }
  ];

  function loadBestStreak() {
    try {
      var val = parseInt(localStorage.getItem(BEST_STREAK_STORAGE_KEY) || "0", 10);
      return isNaN(val) ? 0 : Math.max(0, val);
    } catch (e) {
      return 0;
    }
  }

  function saveBestStreak(val) {
    try {
      localStorage.setItem(BEST_STREAK_STORAGE_KEY, String(val));
    } catch (e) {}
  }

  function mapServerQuestion(item) {
    return {
      q: (item.question || "").replace(/\\n/g, "<br />"),
      rawText: (item.question || "").trim(),
      a: item.a || "",
      b: item.b || "",
      c: item.c || "",
      d: item.d || "",
      correct: (item.correct || "a").toLowerCase(),
      category: item.category || "General Knowledge"
    };
  }

  window.RapidFireEngine = {
    isActive: false,
    streak: 0,
    bestStreak: loadBestStreak(),
    currentIndex: 0,
    maxQuestions: MAX_QUESTIONS_PER_ROUND,
    questions: [],
    seenQuestionTexts: {},
    isAnsweringLocked: false,
    isFetchingMore: false,
    roundOver: false,
    startTime: 0,
    _runId: 0,
    _nextTimeout: null,
    _streakPopTimeout: null,
    _waitingForBatchIndex: null,

    ensureBedMusicPlaying: function() {
      var lps = window.GameVariables && window.GameVariables.LongPassiveSound;
      var curSrc = (lps && lps.src) || '';
      var isAlreadyPlaying = curSrc.indexOf(RAPID_FIRE_BED_CUE) !== -1 && lps && !lps.paused;
      if (typeof startLongPassiveSound !== 'function') return;
      if (!isAlreadyPlaying) {
        startLongPassiveSound(RAPID_FIRE_BED_CUE, true);
      }
    },

    startRapidFireGame: function() {
      // Exit Tournament & Gauntlet modes cleanly if active
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
      }
      if (window.GauntletEngine && window.GauntletEngine.isActive) {
        window.GauntletEngine.exitToSoloMode(false);
      }
      if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
        window.ShuffleEngine.exitToSoloMode(false);
      }

      clearTimeout(this._nextTimeout);
      clearTimeout(this._streakPopTimeout);
      this._runId = (this._runId || 0) + 1;
      var runId = this._runId;

      // Cancel Solo mode pending timers/async steps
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

      // Stop all Solo audio channels cleanly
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

      // Clear stage overlays & Solo UI straps
      $('#stageWelcomeOverlay').stop(true, true).hide();
      $('#tournamentStageHUD').stop(true, true).hide();
      $('#tournamentStageBanner').stop(true, true).hide();
      $('#tournamentStageCoronation').stop(true, true).hide();
      $('#tournamentModal').removeClass('open').hide();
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

      if (typeof slideOutMoneyTree === 'function') slideOutMoneyTree();
      if (typeof window.hideQuestionImage === 'function') window.hideQuestionImage();
      if (typeof hideTotalPrizeMoneyStrap === 'function') hideTotalPrizeMoneyStrap();
      if (typeof hideMillionaireTitleStrap === 'function') hideMillionaireTitleStrap();
      if (typeof hideLevelStrap === 'function') hideLevelStrap();
      if (typeof hideLifeLineCentered === 'function') hideLifeLineCentered();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();

      // Reset Rapid Fire state
      this.isActive = true;
      this.streak = 0;
      this.bestStreak = loadBestStreak();
      this.currentIndex = 0;
      this.questions = [];
      this.seenQuestionTexts = {};
      this.isAnsweringLocked = true;
      this.isFetchingMore = false;
      this.roundOver = false;
      this.startTime = Date.now();
      this._waitingForBatchIndex = null;

      // Show Rapid Fire HUD & Banner
      $('#rapidFireSummaryOverlay').stop(true, true).hide();
      $('#rapidFireStageHUD').stop(true, true).fadeIn(220);
      $('#rapidFireStageBanner').stop(true, true).fadeIn(220);

      // Update Top Bar & Host Deck indicators
      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('rapidfire');
      $('#btnTopRapidFire').html('<span>🔥 Exit Rapid Fire</span>');
      $('#btnHostRapidFire').addClass('active').html('<span class="btn-icon">🔥</span><span class="btn-text">Rapid: ON</span>');

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html('Q1/100 • LOADING...');
      $('#rapidFireStageFeedback').html('<span style="color:#fda4af;">Preparing Rapid Fire...</span>');

      // Play Solo Mode's Q1-Q5 bed cue continuously
      if (typeof unlockAudioEngine === 'function') {
        unlockAudioEngine();
      }
      this.ensureBedMusicPlaying();

      if (typeof showToastNotification === 'function') {
        showToastNotification("🔥 RAPID FIRE STARTED: Answer till you miss — max 100 questions!");
      }

      this.fetchQuestionBatch(50, runId, true);
    },

    fetchQuestionBatch: function(batchSize, runId, isInitial) {
      if (!this.isActive || this._runId !== runId || this.isFetchingMore) return;
      this.isFetchingMore = true;

      var self = this;
      var excludeList = Object.keys(this.seenQuestionTexts);

      var diffFilter = (window.GameVariables && window.GameVariables.QuestionDifficultyFilter) || 'progressive';
      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      $.ajax({
        type: "POST",
        url: "/api/generate-questions?t=" + Date.now(),
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          mode: "rapid_fire",
          batchSize: batchSize,
          difficultyFilter: diffFilter,
          topic: topicFilter,
          excludeQuestions: excludeList,
          roundId: Date.now()
        }),
        dataType: "json",
        timeout: 12000,
        success: function(data) {
          self.isFetchingMore = false;
          if (!self.isActive || self._runId !== runId) return;

          var added = 0;
          var rfList = (data && Array.isArray(data.questions)) ? data.questions.slice() : [];
          if (isInitial && window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) {
            rfList = window.CustomQuestionDeck.mergeWithBaseQuestions(rfList, self.maxQuestions);
          }
          if (rfList.length > 0) {
            for (var i = 0; i < rfList.length; i++) {
              if (self.questions.length >= self.maxQuestions) break;
              var mapped = mapServerQuestion(rfList[i]);
              if (mapped.rawText && !self.seenQuestionTexts[mapped.rawText]) {
                self.seenQuestionTexts[mapped.rawText] = true;
                self.questions.push(mapped);
                added++;
              }
            }
          }

          if (added === 0 && self.questions.length === 0) {
            self.appendFallbackQuestions();
          }

          if (isInitial) {
            self.loadQuestion(0);
          } else if (self._waitingForBatchIndex !== null) {
            var pendingIdx = self._waitingForBatchIndex;
            self._waitingForBatchIndex = null;
            if (pendingIdx < self.questions.length) {
              self.loadQuestion(pendingIdx);
            } else {
              self.appendFallbackQuestions();
              self.loadQuestion(pendingIdx);
            }
          }
        },
        error: function() {
          self.isFetchingMore = false;
          if (!self.isActive || self._runId !== runId) return;

          self.appendFallbackQuestions();
          if (isInitial) {
            self.loadQuestion(0);
          } else if (self._waitingForBatchIndex !== null) {
            var pendingIdx = self._waitingForBatchIndex;
            self._waitingForBatchIndex = null;
            self.loadQuestion(pendingIdx);
          }
        }
      });
    },

    appendFallbackQuestions: function() {
      for (var i = 0; i < RAPID_FIRE_LOCAL_FALLBACK.length; i++) {
        if (this.questions.length >= this.maxQuestions) break;
        var mapped = mapServerQuestion(RAPID_FIRE_LOCAL_FALLBACK[i]);
        if (!this.seenQuestionTexts[mapped.rawText]) {
          this.seenQuestionTexts[mapped.rawText] = true;
          this.questions.push(mapped);
        }
      }
    },

    loadQuestion: function(index) {
      if (!this.isActive || this.roundOver) return;
      var runId = this._runId;

      if (index >= this.maxQuestions) {
        this.finishRound(true, null, null);
        return;
      }

      // Trigger background prefetch once buffer drops below 30 remaining
      if (this.questions.length < this.maxQuestions && index >= this.questions.length - 30 && !this.isFetchingMore) {
        this.fetchQuestionBatch(Math.min(50, this.maxQuestions - this.questions.length), runId, false);
      }

      if (index >= this.questions.length) {
        this.isAnsweringLocked = true;
        this._waitingForBatchIndex = index;
        $('#rapidFireBannerQText').html('Q' + (index + 1) + '/' + this.maxQuestions + ' • LOADING...');
        $('#rapidFireStageFeedback').html('<span style="color:#fbbf24;">Loading next batch...</span>');
        if (!this.isFetchingMore) {
          this.fetchQuestionBatch(Math.min(50, this.maxQuestions - this.questions.length), runId, false);
        }
        return;
      }

      this.currentIndex = index;
      this.isAnsweringLocked = false;
      var q = this.questions[index];

      // Reset lozenge highlights cleanly
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
      }
      if (typeof resetAnswerStraps === 'function') {
        resetAnswerStraps();
      }
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);

      // Populate text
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

      // Show straps & all 4 options immediately for true Rapid Fire pacing
      $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '220px', rotateX: '0deg' }, 240, 'cubic-bezier(0.16, 1, 0.3, 1)');
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 240, 'cubic-bezier(0.16, 1, 0.3, 1)');
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 240, 'cubic-bezier(0.16, 1, 0.3, 1)');
      if (typeof revealAllAnswersAtOnce === 'function') {
        revealAllAnswersAtOnce();
      } else {
        $('.answerP, .letterP, .diagonalImg').css('opacity', 1);
      }
      if (typeof window.triggerOneTimeStrapGlint === 'function') {
        window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv, #rapidFireStageBanner .tourney-template-strap');
      }

      // Ensure Solo timer stays hidden
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();

      // Keep Rapid Fire bed cue playing
      this.ensureBedMusicPlaying();
      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting();
      }

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html(
        'Q' + (index + 1) + '/' + this.maxQuestions + ' • ' + escHtml((q.category || 'TRIVIA').toUpperCase())
      );
      $('#rapidFireStageFeedback').html('<span style="color:#cbd5e1;">A–D (1–4)</span>');
    },

    getDifficultyTier: function(streakVal) {
      var s = Number(streakVal) || 0;
      if (s >= 75) return { key: 'legend', label: 'LEGEND', color: '#fde047' };
      if (s >= 50) return { key: 'master', label: 'MASTER', color: '#fb923c' };
      if (s >= 25) return { key: 'expert', label: 'EXPERT', color: '#c084fc' };
      if (s >= 10) return { key: 'pro', label: 'PRO', color: '#34d399' };
      return { key: 'warmup', label: 'WARM-UP', color: '#38bdf8' };
    },

    updateStreakUI: function(animatePop) {
      var tier = this.getDifficultyTier(this.streak);
      $('#rapidFireStreakDisplay').text(this.streak);
      $('#rapidFireBestDisplay').text(this.bestStreak);
      $('#rapidFireQuestionCounter').text((this.currentIndex + 1) + ' / ' + this.maxQuestions);
      $('#rapidFireBannerStreak').text('🔥 STREAK: ' + this.streak);
      $('#rapidFireHudTier').text('· ' + tier.label).css('color', tier.color);

      var pct = Math.min(100, Math.round((this.streak / this.maxQuestions) * 100));
      $('#rapidFireProgressFill').css('width', pct + '%');

      if (this._lastTierKey && this._lastTierKey !== tier.key && typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting({ energyLift: true });
      }
      this._lastTierKey = tier.key;

      if (animatePop) {
        var $badge = $('#rapidFireStreakDisplay');
        $badge.css('transform', 'scale(1.28)');
        clearTimeout(this._streakPopTimeout);
        this._streakPopTimeout = setTimeout(function() {
          $badge.css('transform', 'scale(1)');
        }, 180);
      }
    },

    handleAnswer: function(optLetter) {
      if (!this.isActive || this.roundOver || this.isAnsweringLocked) return;
      var opt = (optLetter || '').toLowerCase();
      if (['a', 'b', 'c', 'd'].indexOf(opt) === -1) return;

      var q = this.questions[this.currentIndex];
      if (!q) return;

      this.isAnsweringLocked = true;
      var optUpper = opt.toUpperCase();
      var correctLower = (q.correct || 'a').toLowerCase();
      var correctUpper = correctLower.toUpperCase();
      var isCorrect = (opt === correctLower);
      var runId = this._runId;
      var self = this;

      if (isCorrect) {
        // Highlight chosen lozenge green immediately
        $('#answer' + optUpper + ' .correctImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });

        this.streak += 1;
        var isNewRecord = false;
        if (this.streak > this.bestStreak) {
          this.bestStreak = this.streak;
          saveBestStreak(this.bestStreak);
          isNewRecord = true;
        }
        this.updateStreakUI(true);

        // Play crisp right-answer chime over Q1-Q5 bed cue without stopping the bed
        if (typeof startGeneralSound === 'function') {
          startGeneralSound("q1_to_q4_correct.mp3", false);
        }
        if (this.streak % 5 === 0 && window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 1800, intensity: 0.72 });
        }
        this.ensureBedMusicPlaying();
        if (typeof window.updateStudioLighting === 'function') {
          window.updateStudioLighting({ energyLift: true });
        }
        if (typeof window.triggerStudioLedCue === 'function') {
          window.triggerStudioLedCue('correct-sweep', { durationMs: 650 });
        }

        var tierBadge = '';
        if (this.streak >= 35) tierBadge = '<span class="rf-tier-badge rf-tier-badge--unstoppable">Unstoppable</span>';
        else if (this.streak >= 20) tierBadge = '<span class="rf-tier-badge rf-tier-badge--blazing">Blazing</span>';
        else if (this.streak >= 10) tierBadge = '<span class="rf-tier-badge rf-tier-badge--hot">Hot</span>';
        else if (this.streak >= 5) tierBadge = '<span class="rf-tier-badge rf-tier-badge--warm">Warm</span>';

        var recordTag = isNewRecord ? ' <span style="color:#fde047;">★ BEST!</span>' : '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#4ade80;font-weight:800;">CORRECT! Streak: ' + this.streak + '</span>' + tierBadge + recordTag
        );

        clearTimeout(this._nextTimeout);
        if (this.streak >= this.maxQuestions) {
          this._nextTimeout = setTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self.finishRound(true, null, null);
          }, 760);
        } else {
          this._nextTimeout = setTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self.loadQuestion(self.currentIndex + 1);
          }, 540);
        }
      } else {
        // Wrong answer: highlight chosen answer orange, reveal correct answer green, and flash studio lights bright red
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        if (typeof window.triggerStudioLedCue === 'function') {
          window.triggerStudioLedCue('wrong-sweep');
        }
        $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });

        $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });

        // Stop Rapid Fire bed cue & short reveal cue, then play lose stinger
        if (typeof stopLongPassiveSound === 'function') {
          stopLongPassiveSound();
        }
        if (typeof stopShortActiveSound === 'function') {
          stopShortActiveSound();
        }
        if (typeof startGeneralSound === 'function') {
          startGeneralSound("q1_to_q5_lose.mp3", false);
        }
        if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
          window.AudienceAudio.playGasp({ intensity: 0.76 });
        }

        var correctText = q[correctLower] || '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#f87171;font-weight:800;">❌ WRONG! (' + correctUpper + ') ' + escHtml(correctText) + '</span>'
        );

        clearTimeout(this._nextTimeout);
        this._nextTimeout = setTimeout(function() {
          if (!self.isActive || self._runId !== runId) return;
          self.finishRound(false, q, optUpper);
        }, 1250);
      }
    },

    finishRound: function(isPerfect100, lastQuestion, wrongChoiceUpper) {
      this.roundOver = true;
      this.isAnsweringLocked = true;
      clearTimeout(this._nextTimeout);

      if (typeof stopLongPassiveSound === 'function') {
        stopLongPassiveSound();
      }
      if (isPerfect100 && typeof startGeneralSound === 'function') {
        startGeneralSound("q15_correct.mp3", false);
      }
      if (isPerfect100 && typeof window.triggerMillionaireWinLighting === 'function') {
        window.triggerMillionaireWinLighting();
      }

      var elapsedSec = Math.max(1, Math.round((Date.now() - this.startTime) / 1000));
      var title = isPerfect100
        ? "🏆 100 / 100 PERFECT"
        : "RUN ENDED";
      var subtitle = isPerfect100
        ? "100 / 100 in " + elapsedSec + "s."
        : "<strong>" + this.streak + "</strong> streak in " + elapsedSec + "s · Missed Q" + (this.currentIndex + 1);

      var tier = this.getDifficultyTier(this.streak);
      $('#rfSummaryIcon').text(isPerfect100 ? '👑' : (this.streak >= 25 ? '🔥' : '⚡'));
      $('#rfSummaryTitle').text(title);
      $('#rfSummarySubtitle').html(subtitle);
      $('#rfSummaryStreak').text(this.streak + ' / ' + this.maxQuestions);
      $('#rfSummaryBest').text(this.bestStreak + ' / ' + this.maxQuestions);
      $('#rfSummaryTier').text(tier.label).css('color', tier.color);
      $('#rfSummaryTime').text(elapsedSec + 's');

      if (!isPerfect100 && lastQuestion) {
        var cLetter = (lastQuestion.correct || 'a').toLowerCase();
        var cUpper = cLetter.toUpperCase();
        var wLetter = (wrongChoiceUpper || 'A').toLowerCase();
        var safeQ = escHtml(lastQuestion.rawText || String(lastQuestion.q || '').replace(/<br\s*\/?>/gi, '\n')).replace(/\n/g, '<br />');
        var recapHtml =
          '<div style="font-size:11px;font-weight:800;color:#fca5a5;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">MISSED QUESTION #' + (this.currentIndex + 1) + '</div>' +
          '<div style="font-size:14px;font-weight:700;color:#f8fafc;margin-bottom:8px;">' + safeQ + '</div>' +
          '<div style="display:flex;justify-content:center;gap:18px;font-size:12.5px;flex-wrap:wrap;">' +
            '<span style="color:#fca5a5;">Your Answer: <strong>(' + escHtml(wrongChoiceUpper) + ') ' + escHtml(lastQuestion[wLetter] || '') + '</strong></span>' +
            '<span style="color:#4ade80;">Correct Answer: <strong>(' + cUpper + ') ' + escHtml(lastQuestion[cLetter] || '') + '</strong></span>' +
          '</div>';
        $('#rfSummaryRecap').html(recapHtml).show();
      } else {
        $('#rfSummaryRecap').hide();
      }

      $('#rapidFireStageBanner').stop(true, true).fadeOut(200);
      $('#rapidFireSummaryOverlay').stop(true, true).fadeIn(260);
    },

    exitToSoloMode: function(resetGame) {
      clearTimeout(this._nextTimeout);
      clearTimeout(this._streakPopTimeout);
      this._runId = (this._runId || 0) + 1;
      this.isActive = false;
      this.roundOver = false;
      this.isAnsweringLocked = false;
      this._waitingForBatchIndex = null;
      this._lastTierKey = 'warmup';

      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      if (window.AudienceAudio && typeof window.AudienceAudio.stopAll === 'function') {
        window.AudienceAudio.stopAll();
      }

      $('#rapidFireStageHUD').stop(true, true).hide();
      $('#rapidFireStageBanner').stop(true, true).hide();
      $('#rapidFireSummaryOverlay').stop(true, true).hide();

      window.__wrongAnswerLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('solo');
      $('#btnTopRapidFire').html('<span>🔥 Rapid Fire</span>');
      $('#btnHostRapidFire').removeClass('active').html('<span class="btn-icon">🔥</span><span class="btn-text">Rapid Fire</span>');

      if (resetGame !== false && typeof resetAndStartNewGame === 'function') {
        resetAndStartNewGame();
        if (typeof showToastNotification === 'function') {
          showToastNotification("🎮 Returned to Classic Solo Hot Seat Mode.");
        }
      }
    },

    returnToMainMenu: function() {
      this.exitToSoloMode(false);
      if (typeof window.showMainMenu === 'function') {
        window.showMainMenu();
      }
    }
  };
})();
