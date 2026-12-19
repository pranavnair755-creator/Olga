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
    { category: "Geography", question: "What is the smallest independent country in the world by total land area?", a: "Monaco", b: "Vatican City", c: "San Marino", d: "Liechtenstein", correct: "b" },
    { category: "Science", question: "Which gas makes up roughly 78 percent of Earth's dry atmosphere?", a: "Oxygen", b: "Nitrogen", c: "Argon", d: "Carbon dioxide", correct: "b" },
    { category: "Cinema", question: "In the 1993 film 'Jurassic Park', which dinosaur species breaks through the tour paddock fence first?", a: "Velociraptor", b: "Tyrannosaurus rex", c: "Triceratops", d: "Brachiosaurus", correct: "b" },
    { category: "Sports", question: "In ten-pin bowling, what is the term for knocking down all ten pins with the first ball of a frame?", a: "Spare", b: "Strike", c: "Turkey", d: "Split", correct: "b" },
    { category: "Literature", question: "Who wrote the classic 1813 novel 'Pride and Prejudice'?", a: "Charlotte Bronte", b: "Jane Austen", c: "Emily Bronte", d: "Mary Shelley", correct: "b" },
    { category: "Chemistry", question: "What is the exact pH value of pure neutral water at 25 degrees Celsius?", a: "0", b: "7", c: "10", d: "14", correct: "b" },
    { category: "Music", question: "How many strings does a standard orchestral violin have?", a: "4", b: "5", c: "6", d: "8", correct: "a" },
    { category: "World Capitals", question: "What is the capital city of South Korea?", a: "Busan", b: "Incheon", c: "Seoul", d: "Daegu", correct: "c" },
    { category: "Human Body", question: "How many muscular chambers does a normal human heart have?", a: "Two", b: "Three", c: "Four", d: "Six", correct: "c" },
    { category: "Technology", question: "In digital computing, how many binary bits equal one standard byte?", a: "4", b: "8", c: "16", d: "32", correct: "b" },
    { category: "History", question: "Near which North Carolina coastal town did the Wright brothers achieve the first powered airplane flight in 1903?", a: "Kitty Hawk", b: "Cape May", c: "Charleston", d: "Savannah", correct: "a" },
    { category: "Cuisine", question: "From which dried flower stigmas is the aromatic crimson spice saffron harvested?", a: "Marigold", b: "Crocus", c: "Hibiscus", d: "Lavender", correct: "b" },
    { category: "Astronomy", question: "Which spiral galaxy is the closest major galaxy to the Milky Way?", a: "Triangulum", b: "Andromeda", c: "Sombrero", d: "Whirlpool", correct: "b" },
    { category: "Mathematics", question: "What is the value of 15 squared (15 x 15)?", a: "195", b: "215", c: "225", d: "245", correct: "c" },
    { category: "Wildlife", question: "Which Antarctic bird is the tallest and heaviest living penguin species?", a: "King penguin", b: "Emperor penguin", c: "Adelie penguin", d: "Gentoo penguin", correct: "b" },
    { category: "Art", question: "Which Dutch Post-Impressionist painter created 'The Starry Night' in 1889?", a: "Johannes Vermeer", b: "Vincent van Gogh", c: "Piet Mondrian", d: "Rembrandt", correct: "b" },
    { category: "Physics", question: "What is the SI derived unit used to measure electrical resistance?", a: "Watt", b: "Volt", c: "Ohm", d: "Joule", correct: "c" },
    { category: "World Landmarks", question: "In which South American country does the 15th-century Inca citadel of Machu Picchu stand?", a: "Chile", b: "Peru", c: "Bolivia", d: "Ecuador", correct: "b" },
    { category: "Mythology", question: "In Norse mythology, what is the name of the thunder god Thor's enchanted hammer?", a: "Gungnir", b: "Mjolnir", c: "Gram", d: "Draupnir", correct: "b" },
    { category: "Languages", question: "Which Romance language is the official national language of Brazil?", a: "Spanish", b: "Portuguese", c: "French", d: "Italian", correct: "b" },
    { category: "Currencies", question: "What is the official currency of Japan?", a: "Won", b: "Yuan", c: "Yen", d: "Baht", correct: "c" },
    { category: "Earth Science", question: "What type of rock forms when molten magma or lava cools and solidifies?", a: "Sedimentary", b: "Metamorphic", c: "Igneous", d: "Chalk", correct: "c" },
    { category: "Botany", question: "Which green pigment inside plant chloroplasts captures light energy for photosynthesis?", a: "Carotene", b: "Chlorophyll", c: "Anthocyanin", d: "Melanin", correct: "b" },
    { category: "Sports", question: "Which national team won the inaugural FIFA World Cup tournament in 1930?", a: "Brazil", b: "Uruguay", c: "Argentina", d: "Italy", correct: "b" },
    { category: "Inventions", question: "Which Scottish engineer's separate-condenser steam engine vastly improved industrial power in the 18th century?", a: "James Watt", b: "George Stephenson", c: "Michael Faraday", d: "Richard Trevithick", correct: "a" },
    { category: "Indian Geography", question: "Which historic city in Uttar Pradesh sits at the river confluence known as Triveni Sangam?", a: "Agra", b: "Prayagraj", c: "Kanpur", d: "Lucknow", correct: "b" },
    { category: "Music", question: "Which jazz trumpeter led the quintet on the landmark 1959 album 'Kind of Blue'?", a: "Louis Armstrong", b: "Miles Davis", c: "Dizzy Gillespie", d: "Chet Baker", correct: "b" },
    { category: "Biology", question: "What is the hardest mineralized substance naturally produced in the human body?", a: "Femur bone", b: "Tooth enamel", c: "Cartilage", d: "Keratin", correct: "b" },
    { category: "Cinema", question: "Which Japanese animation studio produced the Academy Award-winning film 'Spirited Away'?", a: "Toei Animation", b: "Studio Ghibli", c: "Madhouse", d: "Kyoto Animation", correct: "b" },
    { category: "Space", question: "Approximately how long does sunlight take to travel from the Sun to Earth?", a: "8 seconds", b: "8 minutes", c: "8 hours", d: "8 days", correct: "b" },
    { category: "Indian History", question: "Who founded the ancient Maurya Empire around 321 BCE with advisor Chanakya?", a: "Ashoka", b: "Chandragupta Maurya", c: "Bindusara", d: "Harsha", correct: "b" },
    { category: "Geography", question: "Which expanse across northern Africa is the largest hot desert on Earth?", a: "Kalahari", b: "Namib", c: "Sahara", d: "Danakil", correct: "c" },
    { category: "Chemistry", question: "Which chemical element sits at atomic number 1 on the periodic table?", a: "Helium", b: "Hydrogen", c: "Lithium", d: "Carbon", correct: "b" },
    { category: "Literature", question: "Who authored the 1965 science-fiction novel 'Dune'?", a: "Isaac Asimov", b: "Arthur C. Clarke", c: "Frank Herbert", d: "Robert Heinlein", correct: "c" },
    { category: "Architecture", question: "Which ivory-white marble mausoleum on the Yamuna River was commissioned by Mughal Emperor Shah Jahan?", a: "Humayun's Tomb", b: "Taj Mahal", c: "Bibi Ka Maqbara", d: "Gol Gumbaz", correct: "b" },
    { category: "Computing", question: "Which British mathematician broke Enigma ciphers at Bletchley Park and formulated the universal computing machine?", a: "Charles Babbage", b: "Alan Turing", c: "Tim Berners-Lee", d: "Claude Shannon", correct: "b" }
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
          if (data && Array.isArray(data.questions)) {
            for (var i = 0; i < data.questions.length; i++) {
              if (self.questions.length >= self.maxQuestions) break;
              var mapped = mapServerQuestion(data.questions[i]);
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
      $('#rapidFireStageFeedback').html('<span style="color:#cbd5e1;">Click A–D or press 1–4!</span>');
    },

    updateStreakUI: function(animatePop) {
      $('#rapidFireStreakDisplay').text(this.streak);
      $('#rapidFireBestDisplay').text(this.bestStreak);
      $('#rapidFireQuestionCounter').text((this.currentIndex + 1) + ' / ' + this.maxQuestions);
      $('#rapidFireBannerStreak').text('🔥 STREAK: ' + this.streak);

      var pct = Math.min(100, Math.round((this.streak / this.maxQuestions) * 100));
      $('#rapidFireProgressFill').css('width', pct + '%');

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
        ? "🏆 100 / 100 RAPID FIRE CHAMPION!"
        : "🔥 RAPID FIRE STREAK ENDED";
      var subtitle = isPerfect100
        ? "Unbelievable! You answered all 100 Rapid Fire questions in a row without a single mistake in " + elapsedSec + "s!"
        : "You answered <strong>" + this.streak + "</strong> question" + (this.streak === 1 ? "" : "s") + " in a row in " + elapsedSec + "s before missing Question #" + (this.currentIndex + 1) + ".";

      $('#rfSummaryIcon').text(isPerfect100 ? '👑' : (this.streak >= 25 ? '🔥' : '⚡'));
      $('#rfSummaryTitle').text(title);
      $('#rfSummarySubtitle').html(subtitle);
      $('#rfSummaryStreak').text(this.streak + ' / ' + this.maxQuestions);
      $('#rfSummaryBest').text(this.bestStreak + ' / ' + this.maxQuestions);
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
    }
  };
})();
