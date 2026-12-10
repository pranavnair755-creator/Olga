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

  const RAPID_FIRE_LOCAL_FALLBACK = [
    { category: "Holiday Classics", question: "In 'The Polar Express', what single bell from Santa's sleigh can only be heard by believers?", a: "Copper chime", b: "Silver sleigh bell", c: "Golden star bell", d: "Crystal chime", correct: "b" },
    { category: "Winter Science", question: "What is the freezing point of pure water on the Kelvin scale at standard pressure?", a: "273.15 K", b: "373.15 K", c: "100 K", d: "0 K", correct: "a" },
    { category: "Geography", question: "Which ocean borders the eastern coast of India?", a: "Arabian Sea", b: "Bay of Bengal", c: "Tasman Sea", d: "Red Sea", correct: "b" },
    { category: "Literature", question: "Which Dr. Seuss character hates the noise and singing in Whoville at Christmas?", a: "The Lorax", b: "The Grinch", c: "Horton", d: "Sam-I-Am", correct: "b" },
    { category: "Chemistry", question: "What is the chemical symbol for Potassium on the periodic table?", a: "Po", b: "Pt", c: "K", d: "P", correct: "c" },
    { category: "Space", question: "Which planet has the most prominent ring system visible through backyard telescopes?", a: "Mars", b: "Saturn", c: "Venus", d: "Mercury", correct: "b" },
    { category: "World Capitals", question: "What is the capital city of Norway?", a: "Bergen", b: "Oslo", c: "Trondheim", d: "Stavanger", correct: "b" },
    { category: "Sports", question: "In curling, what heavy polished granite objects do players slide down the ice toward the target house?", a: "Pucks", b: "Stones", c: "Pins", d: "Discs", correct: "b" },
    { category: "Music", question: "Which carol begins with the lyrics 'Dashing through the snow, in a one-horse open sleigh'?", a: "Winter Wonderland", b: "Jingle Bells", c: "Sleigh Ride", d: "Let It Snow", correct: "b" },
    { category: "Human Body", question: "Which part of the eye controls the size of the pupil to regulate incoming light?", a: "Cornea", b: "Iris", c: "Retina", d: "Optic nerve", correct: "b" },
    { category: "History", question: "In which year did the Titanic sink in the North Atlantic?", a: "1908", b: "1912", c: "1916", d: "1920", correct: "b" },
    { category: "Technology", question: "What does 'URL' stand for on the World Wide Web?", a: "Universal Routing Link", b: "Uniform Resource Locator", c: "Unified Reference Label", d: "User Retrieval Line", correct: "b" },
    { category: "Cuisine", question: "Eggnog, a traditional winter holiday drink, is traditionally spiced with which grated aromatic seed?", a: "Cardamom", b: "Nutmeg", c: "Cumin", d: "Coriander", correct: "b" },
    { category: "Biology", question: "Which mammal is known as the only species capable of true powered flight?", a: "Flying fox bat", b: "Flying squirrel", c: "Sugar glider", d: "Colugo", correct: "a" },
    { category: "Astronomy", question: "What astronomical name is given to a glowing streak of dust burning up in Earth's atmosphere?", a: "Comet", b: "Meteor", c: "Asteroid", d: "Quasar", correct: "b" },
    { category: "Indian History", question: "Who was known as the 'Iron Man of India' for uniting the princely states after independence?", a: "Jawaharlal Nehru", b: "Sardar Vallabhbhai Patel", c: "Subhas Chandra Bose", d: "Rajendra Prasad", correct: "b" },
    { category: "Physics", question: "Which instrument measures electric potential difference (voltage) between two points?", a: "Ammeter", b: "Voltmeter", c: "Ohmmeter", d: "Galvanometer", correct: "b" },
    { category: "Art", question: "Which Flemish artist painted the wintry 1565 masterpiece 'The Hunters in the Snow'?", a: "Pieter Bruegel the Elder", b: "Peter Paul Rubens", c: "Rembrandt", d: "Jan van Eyck", correct: "a" },
    { category: "Botany", question: "Which evergreen coniferous tree family includes true pines, spruces, and firs?", a: "Pinaceae", b: "Fagaceae", c: "Rosaceae", d: "Solanaceae", correct: "a" },
    { category: "Mathematics", question: "What is the square root of 196?", a: "12", b: "13", c: "14", d: "16", correct: "c" },
    { category: "World Landmarks", question: "In which New York City plaza has a towering lighted Christmas tree been raised annually since the 1930s?", a: "Times Square", b: "Rockefeller Center", c: "Bryant Park", d: "Union Square", correct: "b" },
    { category: "Cinema", question: "Which 1946 film features Clarence Odbody trying to earn his angel wings on Christmas Eve?", a: "Miracle on 34th Street", b: "White Christmas", c: "It's a Wonderful Life", d: "The Bishop's Wife", correct: "c" },
    { category: "Indian Geography", question: "Which northern mountain range forms India's highest natural winter boundary?", a: "Vindhya Range", b: "Aravalli Range", c: "The Himalayas", d: "Satpura Range", correct: "c" },
    { category: "Wildlife", question: "Which Arctic marine mammal is famous for its long spiral tusk?", a: "Beluga whale", b: "Narwhal", c: "Walrus", d: "Orca", correct: "b" },
    { category: "Languages", question: "From which language does the holiday greeting 'Feliz Navidad' originate?", a: "Italian", b: "Portuguese", c: "Spanish", d: "French", correct: "c" },
    { category: "Currencies", question: "What is the official currency of Canada?", a: "Canadian Pound", b: "Canadian Dollar", c: "Canadian Crown", d: "Euro", correct: "b" },
    { category: "Inventions", question: "Who patented the phonograph in 1877, making early recorded music possible?", a: "Nikola Tesla", b: "Thomas Edison", c: "Heinrich Hertz", d: "Michael Faraday", correct: "b" },
    { category: "Mythology", question: "In Greek mythology, who is the goddess of wisdom and strategic warfare?", a: "Hera", b: "Artemis", c: "Athena", d: "Demeter", correct: "c" },
    { category: "Sports", question: "How many minutes long is a standard regulation period in NHL ice hockey?", a: "15 minutes", b: "20 minutes", c: "25 minutes", d: "30 minutes", correct: "b" },
    { category: "Astronomy", question: "Which planet is closest in size to Earth, often called Earth's twin?", a: "Mars", b: "Venus", c: "Mercury", d: "Neptune", correct: "b" },
    { category: "Literature", question: "Who wrote the festive children's book 'The Snowman', adapted into a wordless 1982 animated film?", a: "Raymond Briggs", b: "Roald Dahl", c: "Beatrix Potter", d: "A. A. Milne", correct: "a" },
    { category: "Chemistry", question: "What common gas is frozen under pressure to create smoky 'dry ice'?", a: "Nitrogen", b: "Carbon dioxide", c: "Oxygen", d: "Helium", correct: "b" },
    { category: "Geography", question: "Which country owns the vast Arctic island of Greenland as an autonomous territory?", a: "Iceland", b: "Norway", c: "Denmark", d: "Canada", correct: "c" },
    { category: "Music", question: "Which female pop icon released the holiday anthem 'All I Want for Christmas Is You' in 1994?", a: "Whitney Houston", b: "Celine Dion", c: "Mariah Carey", d: "Madonna", correct: "c" },
    { category: "Indian Culture", question: "Which festival of lights and lamps is celebrated by Christians in Goa and Kerala alongside midnight Mass in December?", a: "Christmas", b: "Baisakhi", c: "Pongal", d: "Onam", correct: "a" },
    { category: "Earth Science", question: "What shimmering atmospheric light display is known as the Aurora Borealis in the Northern Hemisphere?", a: "Northern Lights", b: "Trade Winds", c: "El Niño", d: "Jet Stream", correct: "a" }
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
    _waitingForBatchIndex: null,

    ensureBedMusicPlaying: function() {
      var lps = window.GameVariables && window.GameVariables.LongPassiveSound;
      var curSrc = (lps && lps.src) || '';
      var isAlreadyPlaying = curSrc.indexOf(RAPID_FIRE_BED_CUE) !== -1 && lps && !lps.paused;
      var isHolidayRunning = (typeof window.isFestiveHolidayMusicPlaying === 'function' && window.isFestiveHolidayMusicPlaying());
      if (typeof window.isChristmasSpecialModeActive === 'function' && window.isChristmasSpecialModeActive() && typeof window.startChristmasAlternatingMusic === 'function') {
        if (!isAlreadyPlaying && !isHolidayRunning) {
          window.startChristmasAlternatingMusic(RAPID_FIRE_BED_CUE);
        }
        return;
      }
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
      $('.pafClockDiv').stop(true, true).css('right', '-400px');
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
      if (typeof window.updateStudioLighting === 'function') {
        window.updateStudioLighting();
      }

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html(
        'Q' + (index + 1) + '/' + this.maxQuestions + ' • ' + (q.category || 'TRIVIA').toUpperCase()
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
        setTimeout(function() {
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

        var recordTag = isNewRecord ? ' <span style="color:#fde047;">★ BEST!</span>' : '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#4ade80;font-weight:800;">✅ CORRECT! Streak: ' + this.streak + '</span>' + recordTag
        );

        clearTimeout(this._nextTimeout);
        if (this.streak >= this.maxQuestions) {
          this._nextTimeout = setTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self.finishRound(true, null, null);
          }, 850);
        } else {
          this._nextTimeout = setTimeout(function() {
            if (!self.isActive || self._runId !== runId) return;
            self.loadQuestion(self.currentIndex + 1);
          }, 650);
        }
      } else {
        // Wrong answer: highlight chosen answer orange, reveal correct answer green, and flash studio lights bright red
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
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
          '<span style="color:#f87171;font-weight:800;">❌ WRONG! (' + correctUpper + ') ' + correctText + '</span>'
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
        var recapHtml =
          '<div style="font-size:11px;font-weight:800;color:#fca5a5;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">MISSED QUESTION #' + (this.currentIndex + 1) + '</div>' +
          '<div style="font-size:14px;font-weight:700;color:#f8fafc;margin-bottom:8px;">' + lastQuestion.q + '</div>' +
          '<div style="display:flex;justify-content:center;gap:18px;font-size:12.5px;flex-wrap:wrap;">' +
            '<span style="color:#fca5a5;">Your Answer: <strong>(' + wrongChoiceUpper + ') ' + (lastQuestion[wLetter] || '') + '</strong></span>' +
            '<span style="color:#4ade80;">Correct Answer: <strong>(' + cUpper + ') ' + (lastQuestion[cLetter] || '') + '</strong></span>' +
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
