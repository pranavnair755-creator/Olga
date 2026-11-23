/**
 * RapidFireEngine.js
 * High-speed Rapid Fire Mode:
 *  - Answer questions back-to-back until you get one wrong OR reach 100/100!
 *  - Live Streak Counter & Best Streak persistence
 *  - Plays Solo mode Q1-Q5 cue music ("q1_to_q5_bed.mp3") seamlessly during the streak
 */

(function() {
  const RAPID_FIRE_BED_CUE = "q1_to_q5_bed.mp3";
  const BEST_STREAK_STORAGE_KEY = "wwtbam_rapid_best_streak";
  const MAX_QUESTIONS_PER_ROUND = 100;

  const RAPID_FIRE_LOCAL_FALLBACK = [
    { category: "Geography", question: "What is the capital city of Japan?", a: "Kyoto", b: "Tokyo", c: "Osaka", d: "Yokohama", correct: "b" },
    { category: "Science", question: "Which chemical element has the symbol 'Au'?", a: "Silver", b: "Gold", c: "Argon", d: "Aluminum", correct: "b" },
    { category: "Space", question: "Which planet is known as the Red Planet?", a: "Venus", b: "Mars", c: "Jupiter", d: "Mercury", correct: "b" },
    { category: "History", question: "In which year did Apollo 11 land the first humans on the Moon?", a: "1965", b: "1969", c: "1971", d: "1973", correct: "b" },
    { category: "Literature", question: "Who wrote the play 'Romeo and Juliet'?", a: "Charles Dickens", b: "William Shakespeare", c: "Jane Austen", d: "Mark Twain", correct: "b" },
    { category: "Biology", question: "How many chambers does a normal human heart have?", a: "Two", b: "Three", c: "Four", d: "Six", correct: "c" },
    { category: "Sports", question: "How many players are on a standard soccer (football) team on the field?", a: "9", b: "10", c: "11", d: "12", correct: "c" },
    { category: "Oceans", question: "Which is the largest ocean on Earth?", a: "Atlantic Ocean", b: "Indian Ocean", c: "Pacific Ocean", d: "Arctic Ocean", correct: "c" },
    { category: "Physics", question: "What is the approximate speed of light in a vacuum (in km/s)?", a: "150,000 km/s", b: "300,000 km/s", c: "450,000 km/s", d: "600,000 km/s", correct: "b" },
    { category: "Music", question: "How many keys are on a standard full-size piano?", a: "76", b: "84", c: "88", d: "92", correct: "c" }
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
      if (typeof startLongPassiveSound !== 'function') return;
      var lps = window.GameVariables && window.GameVariables.LongPassiveSound;
      var curSrc = (lps && lps.src) || '';
      var isAlreadyPlaying = curSrc.indexOf(RAPID_FIRE_BED_CUE) !== -1 && lps && !lps.paused;
      if (!isAlreadyPlaying) {
        startLongPassiveSound(RAPID_FIRE_BED_CUE, true);
      }
    },

    startRapidFireGame: function() {
      // Exit Tournament mode cleanly if active
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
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
      $('.winStrapDiv').stop(true, true).css('opacity', 0);
      $('.ataGraphDiv').stop(true, true).css('right', '-330px');
      $('.pafClockDiv').stop(true, true).css('right', '-400px');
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
      $('#btnTopRapidFire').html('<span>🔥 Exit Rapid Fire</span>');
      $('#btnHostRapidFire').addClass('active').html('<span class="btn-icon">🔥</span><span class="btn-text">Rapid: ON</span>');

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html('RAPID FIRE • LOADING 100-QUESTION CHALLENGE...');
      $('#rapidFireStageFeedback').html('<span style="color:#fda4af;">Preparing fresh Rapid Fire questions...</span>');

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

      $.ajax({
        type: "POST",
        url: "/api/generate-questions?t=" + Date.now(),
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          mode: "rapid_fire",
          batchSize: batchSize,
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
        $('#rapidFireBannerQText').html('RAPID FIRE • QUESTION ' + (index + 1) + ' OF ' + this.maxQuestions + ' • LOADING...');
        $('#rapidFireStageFeedback').html('<span style="color:#fbbf24;">Loading next question batch...</span>');
        if (!this.isFetchingMore) {
          this.fetchQuestionBatch(Math.min(50, this.maxQuestions - this.questions.length), runId, false);
        }
        return;
      }

      this.currentIndex = index;
      this.isAnsweringLocked = false;
      var q = this.questions[index];

      // Reset lozenge highlights cleanly
      if (typeof resetAnswerStraps === 'function') {
        resetAnswerStraps();
      }
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);

      // Populate text
      $('.questionTd').html(q.q);
      $('#answerA .answerP').html(q.a);
      $('#answerB .answerP').html(q.b);
      $('#answerC .answerP').html(q.c);
      $('#answerD .answerP').html(q.d);

      // Show straps & all 4 options immediately for true Rapid Fire pacing
      $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '220px', rotateX: '0deg' }, 220, 'linear');
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 220, 'linear');
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 220, 'linear');
      if (typeof revealAllAnswersAtOnce === 'function') {
        revealAllAnswersAtOnce();
      } else {
        $('.answerP, .letterP, .diagonalImg').css('opacity', 1);
      }

      // Ensure Solo timer stays hidden
      $('.timerStrapDiv').stop(true, true).css({ transition: 'none', opacity: 0 }).hide();

      // Keep Solo Q1-Q5 bed cue playing
      this.ensureBedMusicPlaying();

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html(
        'RAPID FIRE • Q' + (index + 1) + ' OF ' + this.maxQuestions + ' • ' + (q.category || 'TRIVIA').toUpperCase()
      );
      $('#rapidFireStageFeedback').html('<span style="color:#cbd5e1;">Click A, B, C, or D (or press 1–4 / A–D) — one miss ends the run!</span>');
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
        this.ensureBedMusicPlaying();

        var recordTag = isNewRecord ? ' <span style="color:#fde047;">★ NEW BEST!</span>' : '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#4ade80;font-weight:800;">✅ CORRECT! Streak: ' + this.streak + ' / ' + this.maxQuestions + '</span>' + recordTag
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
        // Wrong answer: highlight chosen answer orange, reveal correct answer green
        $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });

        $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });

        // Stop Q1-Q5 bed cue and play lose stinger
        if (typeof stopLongPassiveSound === 'function') {
          stopLongPassiveSound();
        }
        if (typeof startGeneralSound === 'function') {
          startGeneralSound("q1_to_q5_lose.mp3", false);
        }

        var correctText = q[correctLower] || '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#f87171;font-weight:800;">❌ WRONG! Streak ended at ' + this.streak + '. Correct: (' + correctUpper + ') ' + correctText + '</span>'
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

      $('#rapidFireStageHUD').stop(true, true).hide();
      $('#rapidFireStageBanner').stop(true, true).hide();
      $('#rapidFireSummaryOverlay').stop(true, true).hide();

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
