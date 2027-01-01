/**
 * RapidFireEngine.js
 * Rapid Fire Mode:
 *  - Answer questions back-to-back until you miss, time out, OR reach 100/100!
 *  - Authentic Shuffle-style reveal for every question: Question strap -> Options A-D + 30s Timer
 *  - 30-second countdown synced directly to the uploaded KBC 2013-2014 Timer MP3
 *  - Uses Q2 Final Answer cue for every lock-in
 *  - After a correct answer, Right Arrow slides the question and options straight DOWN off-screen
 */

(function() {
  const RAPID_FIRE_TIMER_AUDIO = "Sounds/timer_bed.mp3";
  const RAPID_FIRE_BED_AUDIO = "/public/assets/aistudio/Q1-5_bed.mp3_4a64197d.mpeg";
  const RAPID_FIRE_FINAL_ANSWER_CUE = "/public/assets/aistudio/16_Q2_-_Final_Answer_97fbbaee.ogg";
  const RAPID_FIRE_TIMER_SECONDS = 30;
  const RAPID_FIRE_TIMER_MS = RAPID_FIRE_TIMER_SECONDS * 1000;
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
    { category: "Geography", question: "What is the capital city of France?", a: "Madrid", b: "Paris", c: "Rome", d: "Berlin", correct: "b" },
    { category: "Space", question: "Which planet in our solar system is known as the Red Planet?", a: "Venus", b: "Mars", c: "Jupiter", d: "Saturn", correct: "b" },
    { category: "Animals", question: "How many legs does a spider normally have?", a: "Six", b: "Eight", c: "Ten", d: "Four", correct: "b" },
    { category: "Oceans", question: "Which is the largest ocean on Earth?", a: "Atlantic Ocean", b: "Pacific Ocean", c: "Indian Ocean", d: "Arctic Ocean", correct: "b" },
    { category: "Calendar", question: "How many days are there in one week?", a: "Six", b: "Seven", c: "Eight", d: "Five", correct: "b" },
    { category: "Science", question: "At what temperature in Celsius does water freeze into ice?", a: "10°C", b: "0°C", c: "50°C", d: "100°C", correct: "b" },
    { category: "Colors", question: "Which color do you get when you mix red and yellow paint?", a: "Orange", b: "Purple", c: "Green", d: "Blue", correct: "a" },
    { category: "Animals", question: "Which large animal is known as the 'King of the Jungle'?", a: "Tiger", b: "Elephant", c: "Lion", d: "Bear", correct: "c" },
    { category: "Human Body", question: "Which part of the body do humans use to see?", a: "Ears", b: "Nose", c: "Eyes", d: "Hands", correct: "c" },
    { category: "Food", question: "Which yellow curved fruit do monkeys famously love to eat?", a: "Apple", b: "Banana", c: "Orange", d: "Grape", correct: "b" },
    { category: "Math", question: "What is 5 + 7?", a: "12", b: "10", c: "11", d: "13", correct: "a" },
    { category: "Landmarks", question: "In which country is the Eiffel Tower located?", a: "Italy", b: "France", c: "Spain", d: "Germany", correct: "b" },
    { category: "Animals", question: "Which animal is famous for having a very long neck to reach high leaves?", a: "Zebra", b: "Giraffe", c: "Hippo", d: "Panda", correct: "b" },
    { category: "Calendar", question: "How many months are there in a single year?", a: "10", b: "11", c: "12", d: "14", correct: "c" },
    { category: "Sports", question: "In soccer (football), how many players per team are on the field at once?", a: "9", b: "11", c: "7", d: "15", correct: "b" },
    { category: "Space", question: "Which star shines at the center of our solar system?", a: "Polaris", b: "The Sun", c: "The Moon", d: "Mars", correct: "b" },
    { category: "Time", question: "How many hours are there in one full day?", a: "12", b: "18", c: "24", d: "30", correct: "c" },
    { category: "Landmarks", question: "In which country would you find the Taj Mahal?", a: "China", b: "India", c: "Japan", d: "Egypt", correct: "b" },
    { category: "Animals", question: "What is a baby dog called?", a: "Kitten", b: "Puppy", c: "Calf", d: "Cub", correct: "b" },
    { category: "Science", question: "What gas do humans breathe in to stay alive?", a: "Helium", b: "Oxygen", c: "Argon", d: "Neon", correct: "b" },
    { category: "Math", question: "How many sides does a triangle have?", a: "Four", b: "Five", c: "Three", d: "Six", correct: "c" },
    { category: "Movies", question: "In the movie 'The Lion King', what is the name of the young lion prince?", a: "Mufasa", b: "Scar", c: "Simba", d: "Timon", correct: "c" },
    { category: "Geography", question: "Which continent is the coldest and located at the South Pole?", a: "Europe", b: "Antarctica", c: "Africa", d: "Asia", correct: "b" },
    { category: "Food", question: "Which sweet golden food is made by honeybees?", a: "Butter", b: "Honey", c: "Jam", d: "Sugar", correct: "b" },
    { category: "Time", question: "How many minutes are in one hour?", a: "60", b: "30", c: "45", d: "100", correct: "a" },
    { category: "Animals", question: "Which bird cannot fly and loves swimming in icy Antarctic waters?", a: "Eagle", b: "Penguin", c: "Parrot", d: "Owl", correct: "b" },
    { category: "Colors", question: "What color is a clear daytime sky?", a: "Green", b: "Blue", c: "Red", d: "Brown", correct: "b" },
    { category: "Sports", question: "Which sport uses a hoop and a bouncing orange ball?", a: "Tennis", b: "Basketball", c: "Golf", d: "Cricket", correct: "b" },
    { category: "Geography", question: "In which country are the Great Pyramids of Giza?", a: "Mexico", b: "Egypt", c: "Greece", d: "Brazil", correct: "b" },
    { category: "Nature", question: "What falls from clouds as frozen white flakes in winter?", a: "Rain", b: "Snow", c: "Sand", d: "Leaves", correct: "b" },
    { category: "Colors", question: "Mixing blue and yellow paint creates which color?", a: "Orange", b: "Green", c: "Purple", d: "Pink", correct: "b" },
    { category: "Geography", question: "Which country is home to kangaroos and koalas?", a: "Canada", b: "France", c: "Australia", d: "Egypt", correct: "c" },
    { category: "Shapes", question: "How many corners does a rectangle have?", a: "Three", b: "Four", c: "Five", d: "Six", correct: "b" },
    { category: "Nature", question: "What colorful arc appears in the sky when sunshine hits falling rain?", a: "Tornado", b: "Earthquake", c: "Rainbow", d: "Comet", correct: "c" },
    { category: "Music", question: "How many strings does a standard acoustic guitar usually have?", a: "Four", b: "Six", c: "Ten", d: "Twelve", correct: "b" },
    { category: "Human Body", question: "How many fingers and thumbs do most people have in total on both hands?", a: "Eight", b: "Ten", c: "Twelve", d: "Six", correct: "b" }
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
      category: item.category || "General Knowledge",
      explanation: item.explanation || item.Explanation || "",
      imageUrl: item.imageUrl || item.ImageUrl || "",
      ImageUrl: item.ImageUrl || item.imageUrl || "",
      isVisualClue: !!item.isVisualClue,
      en: (item.en && typeof item.en === 'object') ? item.en : null
    };
  }

  function computeEffectiveTrackVolume(src, fallbackScale) {
    if (window.isGameMuted || window.isMusicMuted) return 0;
    var base = (typeof window.musicVolumeLevel === 'number') ? window.musicVolumeLevel : 1;
    var scale = (typeof window.getTrackVolumeScale === 'function')
      ? window.getTrackVolumeScale(src)
      : fallbackScale;
    return Math.max(0, Math.min(1, base * scale));
  }

  function computeEffectiveTimerMusicVolume() {
    if (window.isGameMuted || window.isMusicMuted) return 0;
    var base = (typeof window.musicVolumeLevel === 'number') ? window.musicVolumeLevel : 1;
    // Keep original timer_bed.mp3 balanced underneath the continuous Q1-5 bed music
    return Math.max(0, Math.min(1, base * 0.50));
  }

  function computeEffectiveBedMusicVolume() {
    return computeEffectiveTrackVolume(RAPID_FIRE_BED_AUDIO, 0.72);
  }

  function getRfTimerDom() {
    var barImgs = new Array(60);
    for (var i = 1; i <= 60; i++) {
      barImgs[i - 1] = document.getElementById('timerBar' + i + 'Img');
    }
    return {
      strapEl: document.querySelector('.timerStrapDiv'),
      fillEl: document.querySelector('.timerBarFillDiv'),
      secondsDiv: document.querySelector('.timerSecondsDiv'),
      secondsSpans: document.querySelectorAll('.timerSecondsDiv > span'),
      barImgs: barImgs
    };
  }

  function renderRfTimerDigits(secVal) {
    var v = Math.max(0, Math.min(RAPID_FIRE_TIMER_SECONDS, Math.round(Number(secVal) || 0)));
    var text = (typeof formatTimerDigit === 'function') ? formatTimerDigit(v) : String(v);
    var dom = getRfTimerDom();
    if (dom.secondsSpans && dom.secondsSpans.length) {
      for (var i = 0; i < dom.secondsSpans.length; i++) {
        dom.secondsSpans[i].textContent = text;
      }
    }
  }

  function resetRfTimerVisuals() {
    var dom = getRfTimerDom();
    renderRfTimerDigits(RAPID_FIRE_TIMER_SECONDS);
    if (dom.fillEl) dom.fillEl.style.scale = '0% 1';
    if (dom.secondsDiv) {
      dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
    }
    for (var i = 0; i < 60; i++) {
      if (dom.barImgs[i]) dom.barImgs[i].style.opacity = '0';
    }
    var backdrop = document.getElementById('studioStageBackdrop');
    if (backdrop) backdrop.classList.remove('is-timer-warning', 'is-timer-critical');
    if (typeof window.setStudioLightsTimerPulse === 'function') {
      window.setStudioLightsTimerPulse(false);
    }
  }

  function applyRfTimerProgress(elapsedMs, activeBarIdxRef) {
    var clampedElapsed = Math.max(0, Math.min(RAPID_FIRE_TIMER_MS, elapsedMs));
    var pct = (clampedElapsed / RAPID_FIRE_TIMER_MS) * 100;
    var dom = getRfTimerDom();
    if (dom.fillEl) dom.fillEl.style.scale = pct.toFixed(2) + '% 1';

    var showIdx = Math.min(59, Math.max(0, Math.floor((clampedElapsed / RAPID_FIRE_TIMER_MS) * 60)));
    if (clampedElapsed >= RAPID_FIRE_TIMER_MS) showIdx = 59;
    if (activeBarIdxRef.value !== showIdx) {
      if (activeBarIdxRef.value >= 0 && dom.barImgs[activeBarIdxRef.value]) {
        dom.barImgs[activeBarIdxRef.value].style.opacity = '0';
      }
      if (dom.barImgs[showIdx]) dom.barImgs[showIdx].style.opacity = '1';
      activeBarIdxRef.value = showIdx;
    }
  }

  window.RapidFireEngine = {
    isActive: false,
    streak: 0,
    bestStreak: loadBestStreak(),
    currentIndex: 0,
    maxQuestions: MAX_QUESTIONS_PER_ROUND,
    questions: [],
    seenQuestionTexts: {},
    phase: 'idle', // idle | loading | question_ready | question_prompt | question | locked | correct_revealed | wrong_revealed | timed_out | sliding_out | summary
    lockedOption: '',
    isAnsweringLocked: false,
    isFetchingMore: false,
    roundOver: false,
    startTime: 0,
    timerSecondsLeft: RAPID_FIRE_TIMER_SECONDS,
    timerRunning: false,
    timerPaused: false,
    _runId: 0,
    _qToken: 0,
    _nextTimeout: null,
    _revealTimeout: null,
    _streakPopTimeout: null,
    _waitingForBatchIndex: null,
    _timerAudio: null,
    _bedAudio: null,
    _bedVolInterval: 0,
    _timerRafId: 0,
    _timerStartMs: 0,
    _timerPausedElapsedMs: 0,
    _timerLastSec: RAPID_FIRE_TIMER_SECONDS,
    _timerBarRef: { value: -1 },
    _timerAudioReadyForSync: false,
    _timerUsingAudioClock: false,
    _pendingAutoSummary: null,
    _lastTierKey: 'warmup',
    _activeLangCode: 'en',
    freezeUsed: false,
    isFrozen: false,
    freezeSecondsLeft: 0,
    _freezeInterval: 0,

    ensureTimerAudioPreloaded: function() {
      if (!this._timerAudio) {
        try {
          var a = new Audio(RAPID_FIRE_TIMER_AUDIO);
          a.preload = 'auto';
          a.loop = true;
          this._timerAudio = a;
        } catch (e) {
          this._timerAudio = null;
        }
      }
      return this._timerAudio;
    },

    ensureBedAudioPreloaded: function() {
      if (!this._bedAudio) {
        try {
          var b = new Audio(RAPID_FIRE_BED_AUDIO);
          b.preload = 'auto';
          b.loop = true;
          this._bedAudio = b;
        } catch (e) {
          this._bedAudio = null;
        }
      }
      return this._bedAudio;
    },

    _startBedVolSync: function() {
      var self = this;
      if (this._bedVolInterval) return;
      this._bedVolInterval = setInterval(function() {
        var b = self._bedAudio;
        if (!b || b.paused) {
          self._stopBedVolSync();
          return;
        }
        var targetVol = computeEffectiveBedMusicVolume();
        if (Math.abs(b.volume - targetVol) > 0.01) {
          try { b.volume = targetVol; } catch (e) {}
        }
      }, 200);
    },

    _stopBedVolSync: function() {
      if (this._bedVolInterval) {
        clearInterval(this._bedVolInterval);
        this._bedVolInterval = 0;
      }
    },

    startBedAudio: function() {
      if (this.isFrozen) return;
      var b = this.ensureBedAudioPreloaded();
      if (!b) return;
      try {
        b.loop = true;
        b.muted = !!(window.isGameMuted || window.isMusicMuted || window.__isFreezeQuestionBedMuted);
        b.volume = computeEffectiveBedMusicVolume();
        if (!b.paused && !b.ended) {
          this._startBedVolSync();
          return;
        }
        var playPromise = b.play();
        if (playPromise && typeof playPromise.then === 'function') {
          var self = this;
          playPromise.then(function() {
            if (!self.isActive || self.isFrozen) {
              try { b.pause(); } catch (e) {}
              return;
            }
            self._startBedVolSync();
          }).catch(function() {});
        } else {
          this._startBedVolSync();
        }
      } catch (e) {}
    },

    pauseBedAudio: function() {
      this._stopBedVolSync();
      if (this._bedAudio) {
        try { this._bedAudio.pause(); } catch (e) {}
      }
    },

    stopBedAudio: function() {
      this._stopBedVolSync();
      if (this._bedAudio) {
        try {
          this._bedAudio.pause();
          this._bedAudio.currentTime = 0;
        } catch (e) {}
      }
    },

    stopTimerAudio: function() {
      if (this._timerAudio) {
        try {
          this._timerAudio.pause();
          this._timerAudio.currentTime = 0;
        } catch (e) {}
      }
      this._timerUsingAudioClock = false;
      this._timerAudioReadyForSync = false;
    },

    pauseTimerAudio: function() {
      if (this._timerAudio) {
        try {
          this._timerAudio.pause();
        } catch (e) {}
      }
    },

    stopTimerLoop: function() {
      if (this._timerRafId) {
        cancelAnimationFrame(this._timerRafId);
        this._timerRafId = 0;
      }
      this.timerRunning = false;
    },

    hideTimerStrap: function(animateDown, targetBottom) {
      var $t = $('.timerStrapDiv');
      var dom = getRfTimerDom();
      if (dom.secondsDiv) {
        dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
      }
      var backdrop = document.getElementById('studioStageBackdrop');
      if (backdrop) backdrop.classList.remove('is-timer-warning', 'is-timer-critical');
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(false);
      }
      var dest = targetBottom || '-41px';
      if (animateDown && $t.is(':visible')) {
        $t.stop(true, true).transition({ perspective: 0, bottom: dest }, 380, 'cubic-bezier(0.32, 0, 0.67, 0)', function() {
          $(this).css({ transition: 'none', opacity: 0 }).hide();
        });
      } else {
        $t.stop(true, true).css({ transition: 'none', opacity: 0 }).hide();
      }
    },

    startQuestionTimer: function(resumeFromElapsedMs) {
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      var resumeMs = Math.max(0, Math.min(RAPID_FIRE_TIMER_MS - 10, Number(resumeFromElapsedMs) || 0));

      this.stopTimerLoop();
      if (resumeMs <= 0) {
        this._timerBarRef = { value: -1 };
        resetRfTimerVisuals();
      }

      // Stop any lingering Classic bed channels so the Rapid Fire Q1-5 music + original timer_bed.mp3 lead cleanly
      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      try { if (typeof stopLifelineActiveSound === 'function') stopLifelineActiveSound(); } catch (e) {}

      var audio = this.ensureTimerAudioPreloaded();
      this._timerAudioReadyForSync = false;
      this._timerUsingAudioClock = false;

      if (audio) {
        try {
          audio.loop = true;
          audio.volume = computeEffectiveTimerMusicVolume();
          if (resumeMs === 0) {
            audio.currentTime = 0;
          }
          var playPromise = audio.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(function() {
              if (!self.isActive || self._runId !== runId || self._qToken !== qToken || !self.timerRunning || self.timerPaused) {
                try { audio.pause(); } catch (e) {}
                return;
              }
              self._timerAudioReadyForSync = true;
            }).catch(function() {
              self._timerAudioReadyForSync = false;
            });
          } else {
            this._timerAudioReadyForSync = true;
          }
        } catch (e) {
          this._timerAudioReadyForSync = false;
        }
      }

      this._timerStartMs = Date.now() - resumeMs;
      this._timerPausedElapsedMs = resumeMs;
      this.timerRunning = true;
      this.timerPaused = false;
      this._timerLastSec = Math.max(1, Math.min(RAPID_FIRE_TIMER_SECONDS, Math.ceil((RAPID_FIRE_TIMER_MS - resumeMs) / 1000)));
      this.timerSecondsLeft = this._timerLastSec;
      renderRfTimerDigits(this.timerSecondsLeft);
      applyRfTimerProgress(resumeMs, this._timerBarRef);

      var dom = getRfTimerDom();
      if (dom.secondsDiv) {
        dom.secondsDiv.classList.add('timer-countdown-active');
        dom.secondsDiv.classList.toggle('timer-warning', this.timerSecondsLeft > 5 && this.timerSecondsLeft <= 10);
        dom.secondsDiv.classList.toggle('timer-critical', this.timerSecondsLeft > 0 && this.timerSecondsLeft <= 5);
      }
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(true);
      }
      if (window.GameVariables) {
        window.GameVariables.TimerPaused = false;
      }

      function tick() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self.phase !== 'question' || self.timerPaused) {
          self._timerRafId = 0;
          return;
        }

        // Keep original timer_bed.mp3 volume synced with live Mute/Volume sliders
        if (audio) {
          var targetVol = computeEffectiveTimerMusicVolume();
          if (Math.abs(audio.volume - targetVol) > 0.01) {
            try { audio.volume = targetVol; } catch (e) {}
          }
        }

        // Wall-clock 30s countdown (original timer_bed.mp3 is a continuous 420s looping clock bed)
        var elapsedMs = Math.max(0, Date.now() - self._timerStartMs);
        self._timerPausedElapsedMs = elapsedMs;
        var remainingMs = Math.max(0, RAPID_FIRE_TIMER_MS - elapsedMs);
        var displaySec = remainingMs > 0 ? Math.min(RAPID_FIRE_TIMER_SECONDS, Math.ceil(remainingMs / 1000)) : 0;

        applyRfTimerProgress(elapsedMs, self._timerBarRef);

        if (displaySec !== self._timerLastSec) {
          self._timerLastSec = displaySec;
          self.timerSecondsLeft = displaySec;
          renderRfTimerDigits(displaySec);

          var isWarn = displaySec > 5 && displaySec <= 10;
          var isCrit = displaySec > 0 && displaySec <= 5;
          var curDom = getRfTimerDom();
          if (curDom.secondsDiv) {
            curDom.secondsDiv.classList.toggle('timer-warning', isWarn);
            curDom.secondsDiv.classList.toggle('timer-critical', isCrit);
          }
          var backdrop = document.getElementById('studioStageBackdrop');
          if (backdrop) {
            backdrop.classList.toggle('is-timer-warning', isWarn);
            backdrop.classList.toggle('is-timer-critical', isCrit);
          }
          if (typeof window.updateStudioLighting === 'function') {
            window.updateStudioLighting({
              timerUrgent: isCrit,
              timerPressure: isCrit ? 1 : (isWarn ? 0.55 : 0)
            });
          }
          if (displaySec > 0 && window.StudioSFX) {
            if (isCrit && typeof window.StudioSFX.timerCriticalTick === 'function') {
              window.StudioSFX.timerCriticalTick(displaySec);
            } else if (isWarn && typeof window.StudioSFX.timerWarningTick === 'function') {
              window.StudioSFX.timerWarningTick(displaySec);
            }
          }
        }

        if (remainingMs <= 0) {
          self.handleTimeout();
          return;
        }

        self._timerRafId = requestAnimationFrame(tick);
      }

      this._timerRafId = requestAnimationFrame(tick);
    },

    pauseQuestionTimer: function() {
      this.stopTimerLoop();
      this.timerPaused = true;
      this.pauseTimerAudio();
      var dom = getRfTimerDom();
      if (dom.secondsDiv) {
        dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
      }
      var backdrop = document.getElementById('studioStageBackdrop');
      if (backdrop) backdrop.classList.remove('is-timer-warning', 'is-timer-critical');
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(false);
      }
      if (window.GameVariables) {
        window.GameVariables.TimerPaused = true;
      }
    },

    toggleTimerPause: function() {
      if (!this.isActive || this.phase !== 'question') return;
      if (this.timerPaused) {
        this.startQuestionTimer(this._timerPausedElapsedMs || 0);
        if (typeof showToastNotification === 'function') {
          showToastNotification("▶️ Rapid Fire Clock Resumed (" + this.timerSecondsLeft + "s left)");
        }
      } else {
        this.pauseQuestionTimer();
        if (typeof showToastNotification === 'function') {
          showToastNotification("⏸️ Rapid Fire Clock Paused (" + this.timerSecondsLeft + "s left) — Press [0] to resume.");
        }
      }
      this.updateBannerControls();
    },

    clearAsyncHandles: function() {
      clearTimeout(this._nextTimeout);
      this._nextTimeout = null;
      clearTimeout(this._revealTimeout);
      this._revealTimeout = null;
      clearTimeout(this._streakPopTimeout);
      this._streakPopTimeout = null;
      clearTimeout(this._pendingAutoSummary);
      this._pendingAutoSummary = null;
      this.cancelFreezeTimer(false);
      this.stopTimerLoop();
    },

    updateFreezeButtonUI: function() {
      var $btns = $('#rapidFireFreezeBtn, #rapidFireBannerFreezeBtn');
      if (!$btns.length) return;
      // Hide Time Freeze icon completely after Question 10 (Q11+)
      if (this.currentIndex >= 10) {
        $btns.hide();
        return;
      }
      $('#rapidFireFreezeBtn').css('display', 'flex');
      $('#rapidFireBannerFreezeBtn').css('display', 'inline-flex');
      var setLabel = function(txt) {
        $btns.each(function() {
          var $b = $(this);
          var $label = $b.find('.rf-freeze-label');
          if ($label.length) $label.text(txt);
          else $b.text(txt);
        });
      };
      if (this.isFrozen) {
        $btns.prop('disabled', true).addClass('is-frozen').removeClass('is-used');
        setLabel('FROZEN: ' + this.freezeSecondsLeft + 's');
      } else if (this.freezeUsed) {
        $btns.prop('disabled', true).removeClass('is-frozen').addClass('is-used');
        setLabel('FREEZE USED');
      } else {
        var canUse = this.isActive && this.phase === 'question' && this.timerRunning && !this.timerPaused;
        $btns.prop('disabled', !canUse).removeClass('is-frozen is-used');
        setLabel('FREEZE 10s [F]');
      }
      if (typeof window.syncLifelineAvailabilityPulse === 'function') {
        window.syncLifelineAvailabilityPulse();
      }
    },

    cancelFreezeTimer: function(restoreClock) {
      if (this._freezeInterval) {
        clearInterval(this._freezeInterval);
        this._freezeInterval = 0;
      }
      var wasFrozen = !!this.isFrozen;
      var shouldResume = !!(wasFrozen && restoreClock && this.isActive && this.phase === 'question' && !this.roundOver);
      this.isFrozen = false;
      this.freezeSecondsLeft = 0;
      if (typeof window.stopFreezeTimerAudio === 'function') {
        window.stopFreezeTimerAudio(shouldResume);
      }
      var dom = getRfTimerDom();
      if (dom.secondsDiv) dom.secondsDiv.classList.remove('timer-frozen');
      var backdrop = document.getElementById('studioStageBackdrop');
      if (backdrop) backdrop.classList.remove('is-timer-frozen');
      if (shouldResume) {
        if (this._bedAudio) {
          try { this._bedAudio.muted = !!(window.isGameMuted || window.isMusicMuted); } catch (e) {}
        }
        this.startBedAudio();
        this.startQuestionTimer(this._timerPausedElapsedMs || 0);
        $('#rapidFireStageFeedback').html('<span style="color:#cbd5e1;">' + this.timerSecondsLeft + 's • Lock in A–D (1–4)</span>');
        if (typeof showToastNotification === 'function') {
          showToastNotification("⏱️ Freeze ended — 30s clock resumed!");
        }
      }
      this.updateFreezeButtonUI();
    },

    triggerFreezeTimer: function() {
      if (!this.isActive || this.roundOver || this.phase !== 'question') return false;
      if (this.currentIndex >= 10) return false;
      if (this.freezeUsed || this.isFrozen) {
        if (typeof showToastNotification === 'function') {
          showToastNotification(this.isFrozen ? "❄️ Timer is already frozen!" : "❄️ Time Freeze already used this run.");
        }
        return false;
      }
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this.freezeUsed = true;
      this.isFrozen = true;
      this.freezeSecondsLeft = 10;

      // Mute & pause 30s countdown, timer_bed.mp3 ticking, and Q1-5 bed; play ClockStop + boosted freeze bed
      this.pauseQuestionTimer();
      if (this._bedAudio) {
        try { this._bedAudio.muted = true; } catch (e) {}
      }
      this.pauseBedAudio();
      if (typeof window.startFreezeTimerAudio === 'function') {
        window.startFreezeTimerAudio();
      }
      var dom = getRfTimerDom();
      if (dom.secondsDiv) dom.secondsDiv.classList.add('timer-frozen');
      var backdrop = document.getElementById('studioStageBackdrop');
      if (backdrop) backdrop.classList.add('is-timer-frozen');

      $('#rapidFireStageFeedback').html('<span style="color:#7dd3fc;font-weight:800;">❄️ FROZEN • ' + this.freezeSecondsLeft + 's</span>');
      this.updateFreezeButtonUI();
      if (typeof showToastNotification === 'function') {
        showToastNotification("❄️ Clock Frozen for 10 seconds!");
      }

      this._freezeInterval = setInterval(function() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self.phase !== 'question' || self.roundOver) {
          self.cancelFreezeTimer(false);
          return;
        }
        self.freezeSecondsLeft -= 1;
        if (self.freezeSecondsLeft <= 0) {
          self.cancelFreezeTimer(true);
        } else {
          $('#rapidFireStageFeedback').html('<span style="color:#7dd3fc;font-weight:800;">❄️ FROZEN • ' + self.freezeSecondsLeft + 's</span>');
          self.updateFreezeButtonUI();
        }
      }, 1000);
      return true;
    },

    updateBannerControls: function() {
      // Orange banner button removed per design; keyboard Right Arrow / Enter / Space drives transitions.
      this.updateFreezeButtonUI();
    },

    startRapidFireGame: function() {
      // Exit other special modes cleanly if active
      if (window.TournamentEngine && window.TournamentEngine.isActive) {
        window.TournamentEngine.exitToSoloMode(false);
      }
      if (window.ShuffleEngine && window.ShuffleEngine.isActive) {
        window.ShuffleEngine.exitToSoloMode(false);
      }

      this.clearAsyncHandles();
      this.stopTimerAudio();
      this.stopBedAudio();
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
      this.hideTimerStrap(false);
      resetRfTimerVisuals();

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
      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();

      // Preload uploaded KBC 30s timer audio and Q1-5 bed cleanly
      if (typeof unlockAudioEngine === 'function') {
        unlockAudioEngine();
      }
      this.ensureTimerAudioPreloaded();
      this.ensureBedAudioPreloaded();

      // Reset Rapid Fire state
      this.isActive = true;
      this.streak = 0;
      this.bestStreak = loadBestStreak();
      this.currentIndex = 0;
      this.questions = [];
      this.seenQuestionTexts = {};
      this.phase = 'loading';
      this.lockedOption = '';
      this.isAnsweringLocked = true;
      this.isFetchingMore = false;
      this.roundOver = false;
      this.startTime = Date.now();
      this.timerSecondsLeft = RAPID_FIRE_TIMER_SECONDS;
      this.timerRunning = false;
      this.timerPaused = false;
      this._timerPausedElapsedMs = 0;
      this._waitingForBatchIndex = null;
      this._lastWrongMeta = null;
      this.freezeUsed = false;
      this.isFrozen = false;
      this.freezeSecondsLeft = 0;
      this.updateFreezeButtonUI();

      // Show Rapid Fire HUD & Banner
      $('#rapidFireSummaryOverlay').stop(true, true).hide();
      $('#rapidFireStageHUD').stop(true, true).fadeIn(220);
      $('#rapidFireStageBanner').stop(true, true).fadeIn(220);

      // Update Top Bar & Host Deck indicators
      window.__wrongAnswerLightingActive = false;
      window.__correctAnswerLightingActive = false;
      window.__millionaireWinLightingActive = false;
      window.__walkAwayLightingActive = false;
      window.__lightsDownLightingTheme = null;
      if (typeof window.setActiveModeIndicator === 'function') window.setActiveModeIndicator('rapidfire');
      $('#btnTopRapidFire').html('<span>🔥 Exit Rapid Fire</span>');
      $('#btnHostRapidFire').addClass('active').html('<span class="btn-icon">🔥</span><span class="btn-text">Rapid: ON</span>');

      this.updateStreakUI(false);
      $('#rapidFireBannerQText').html('Q1/100 • LOADING...');
      $('#rapidFireStageFeedback').html('<span style="color:#fda4af;">Preparing Rapid Fire...</span>');
      this.updateBannerControls();

      if (typeof showToastNotification === 'function') {
        showToastNotification("🔥 Rapid Fire Ready: 30s synced timer · Q2 final lock-in · → Reveal & Next!");
      }

      var startLangCode = (typeof window.getPreGameLanguage === 'function')
        ? window.getPreGameLanguage()
        : ((typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : ((window.GameVariables && window.GameVariables.SelectedLanguage) || 'en'));
      if (typeof window.snapshotPreGameLanguage === 'function') {
        window.snapshotPreGameLanguage(startLangCode);
      }
      this._activeLangCode = startLangCode;
      if (window.GameVariables) {
        window.GameVariables._loadedQuestionLang = startLangCode;
      }

      this.fetchQuestionBatch(50, runId, true);
    },

    fetchQuestionBatch: function(batchSize, runId, isInitial) {
      if (!this.isActive || this._runId !== runId || this.isFetchingMore) return;
      this.isFetchingMore = true;

      var self = this;
      var langCode = this._activeLangCode || ((typeof window.getPreGameLanguage === 'function')
        ? window.getPreGameLanguage()
        : ((typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : ((window.GameVariables && window.GameVariables.SelectedLanguage) || 'en')));
      var hasLocalLang = (langCode !== 'en' && typeof window.hasLocalizedQuestionBank === 'function' && window.hasLocalizedQuestionBank(langCode));

      function applyRapidFireFallback() {
        if (hasLocalLang && !(window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) && typeof window.getLocalizedQuestionsForMode === 'function') {
          var remainingNeeded = Math.max(15, self.maxQuestions - self.questions.length);
          var localRf = window.getLocalizedQuestionsForMode(langCode, remainingNeeded);
          if (Array.isArray(localRf) && localRf.length > 0) {
            for (var li = 0; li < localRf.length && self.questions.length < self.maxQuestions; li++) {
              var lMapped = mapServerQuestion(localRf[li]);
              lMapped._langCode = langCode;
              self.questions.push(lMapped);
            }
            if (isInitial) {
              self.loadQuestion(0);
            } else if (self._waitingForBatchIndex !== null) {
              var lPending = self._waitingForBatchIndex;
              self._waitingForBatchIndex = null;
              self.loadQuestion(Math.min(lPending, self.questions.length - 1));
            }
            return;
          }
        }
        self.appendFallbackQuestions();
        if (isInitial) {
          self.loadQuestion(0);
        } else if (self._waitingForBatchIndex !== null) {
          var pendingIdx = self._waitingForBatchIndex;
          self._waitingForBatchIndex = null;
          self.loadQuestion(pendingIdx);
        }
      }

      var globalExclude = (window.QuestionMemory && typeof window.QuestionMemory.getExcludeList === 'function')
        ? window.QuestionMemory.getExcludeList(60)
        : [];
      var excludeList = Object.keys(this.seenQuestionTexts).concat(globalExclude).slice(-95);

      var topicFilter = (window.GameVariables && window.GameVariables.QuestionTopicFilter) || 'all';
      $.ajax({
        type: "POST",
        url: "/api/generate-questions?t=" + Date.now(),
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          mode: "rapid_fire",
          batchSize: Math.min(batchSize, 25),
          difficultyFilter: 'easy',
          topic: topicFilter,
          language: langCode,
          excludeQuestions: excludeList,
          roundId: Date.now() + "-" + Math.floor(Math.random() * 1e6)
        }),
        dataType: "json",
        timeout: 35000,
        success: function(data) {
          self.isFetchingMore = false;
          if (!self.isActive || self._runId !== runId) return;

          if (!data || data.success === false || !Array.isArray(data.questions) || data.questions.length === 0) {
            applyRapidFireFallback();
            return;
          }

          var added = 0;
          var rfList = data.questions.slice();
          if (isInitial && window.CustomQuestionDeck && window.CustomQuestionDeck.hasActiveDeck()) {
            rfList = window.CustomQuestionDeck.mergeWithBaseQuestions(rfList, self.maxQuestions);
          } else if (window.QuestionMemory && typeof window.QuestionMemory.filterFresh === 'function') {
            rfList = window.QuestionMemory.filterFresh(rfList, Math.min(15, rfList.length));
          }
          if (rfList.length > 0) {
            // Randomly mix ~30% crisp visual flags & illustrated clue cards into Rapid Fire
            if (window.VisualClueBank && typeof window.VisualClueBank.mixIntoList === 'function') {
              rfList = window.VisualClueBank.mixIntoList(rfList, 0.30, self.seenQuestionTexts);
            }
            for (var i = 0; i < rfList.length; i++) {
              if (self.questions.length >= self.maxQuestions) break;
              var mapped = mapServerQuestion(rfList[i]);
              mapped._langCode = langCode;
              if (mapped.rawText && !self.seenQuestionTexts[mapped.rawText]) {
                self.seenQuestionTexts[mapped.rawText] = true;
                self.questions.push(mapped);
                if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function') {
                  window.QuestionMemory.remember(mapped.rawText);
                }
                added++;
              } else if (mapped.isVisualClue) {
                self.questions.push(mapped);
                added++;
              }
            }
          }

          if (added === 0 && self.questions.length === 0) {
            applyRapidFireFallback();
            return;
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
          applyRapidFireFallback();
        }
      });
    },

    appendFallbackQuestions: function() {
      var fallbackList = RAPID_FIRE_LOCAL_FALLBACK.slice();
      if (window.VisualClueBank && typeof window.VisualClueBank.mixIntoList === 'function') {
        fallbackList = window.VisualClueBank.mixIntoList(fallbackList, 0.30, this.seenQuestionTexts);
      }
      for (var i = 0; i < fallbackList.length; i++) {
        if (this.questions.length >= this.maxQuestions) break;
        var mapped = mapServerQuestion(fallbackList[i]);
        if (mapped.isVisualClue || !this.seenQuestionTexts[mapped.rawText]) {
          this.seenQuestionTexts[mapped.rawText] = true;
          this.questions.push(mapped);
        }
      }
    },

    loadQuestion: function(index) {
      if (!this.isActive || this.roundOver) return;
      this.clearAsyncHandles();
      this.stopTimerAudio();
      this._qToken = (this._qToken || 0) + 1;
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
        this.phase = 'loading';
        this.isAnsweringLocked = true;
        this._waitingForBatchIndex = index;
        $('#rapidFireBannerQText').html('Q' + (index + 1) + '/' + this.maxQuestions + ' • LOADING...');
        $('#rapidFireStageFeedback').html('<span style="color:#fbbf24;">Loading next batch...</span>');
        this.updateBannerControls();
        if (!this.isFetchingMore) {
          this.fetchQuestionBatch(Math.min(50, this.maxQuestions - this.questions.length), runId, false);
        }
        return;
      }

      this.currentIndex = index;
      this.phase = 'question_ready';
      this.lockedOption = '';
      this.isAnsweringLocked = true;
      this.timerSecondsLeft = RAPID_FIRE_TIMER_SECONDS;
      this.timerRunning = false;
      this.timerPaused = false;
      this._timerPausedElapsedMs = 0;
      this._timerLastSec = RAPID_FIRE_TIMER_SECONDS;
      this._timerBarRef = { value: -1 };
      this._lastWrongMeta = null;

      var q = this.questions[index];

      // Reset audio & highlights cleanly
      if (window.GameVariables) {
        clearTimeout(window.GameVariables.ShowAnswerTimeout);
        window.GameVariables.CurrentTargetAnswer = '';
        window.GameVariables.TimerPaused = true;
      }
      try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      try { if (typeof stopGeneralSound === 'function') stopGeneralSound(); } catch (e) {}
      if (typeof window.clearAnswerLockAnimation === 'function') window.clearAnswerLockAnimation(true);
      if (typeof window.clearWrongAnswerLighting === 'function') window.clearWrongAnswerLighting();
      if (typeof window.setStudioLightsMilestonePulse === 'function') window.setStudioLightsMilestonePulse(false);

      this.hideTimerStrap(false);
      resetRfTimerVisuals();

      if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
      if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
      $('.finalImg, .correctImg, .diagonalImg').css('opacity', 0);
      $('.answerP').css({ color: '#FFFFFF', 'text-shadow': '2px 2px 0px black', opacity: 0 });
      $('.letterP').css({ color: '#EA932C', 'text-shadow': '2px 2px 0px black', opacity: 0 });
      $('.answerStrapDiv, #answerA, #answerB, #answerC, #answerD').css('pointer-events', 'auto');

      // Shuffle Format off-screen staging positions before reveal (timer strap parked 179px above question strap)
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-331px' }, 0);
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-256px' }, 0);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);
      $('.timerStrapDiv').stop(true, true).transition({ perspective: 0, bottom: '-13px', opacity: 0 }, 0).hide();

      // Populate question & options text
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
      if (typeof window.hideQuestionImage === 'function') {
        window.hideQuestionImage();
      }
      if (window.QuestionMemory && typeof window.QuestionMemory.remember === 'function' && !q.isCustomImported) {
        window.QuestionMemory.remember(q.q);
      }
      var activeLangR = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : (q._langCode || 'en');
      if (activeLangR !== (q._langCode || 'en') && typeof window.applyLiveLozengeLanguage === 'function') {
        window.applyLiveLozengeLanguage(activeLangR, { silent: true });
      }
      if (typeof window.fitLozengeTextForLanguage === 'function') {
        window.fitLozengeTextForLanguage();
      }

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
      $('#rapidFireStageFeedback').html('<span style="color:#fde68a;">Press [→] to reveal question</span>');
      this.updateBannerControls();
    },

    revealQuestion: function() {
      if (!this.isActive || this.phase !== 'question_ready') return;
      this.phase = 'question_prompt';
      this.isAnsweringLocked = true;

      if (typeof revealQuestionAndAnswerStraps === 'function') {
        revealQuestionAndAnswerStraps();
      } else {
        $('.answerStrapDiv, .questionStrapDiv').css('opacity', 1);
      }
      resetRfTimerVisuals();
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '62px', rotateX: '0deg' }, 650, 'cubic-bezier(0.5, 2, 0.5, 1)');
      // Show the 30s timer strap right above the question at the beginning of the question too (offset +179px: 62 -> 241)
      $('.timerStrapDiv').stop(true, true).show().css({ perspective: 0, opacity: 1, bottom: '-13px' }).transition({ perspective: 4096, bottom: '241px' }, 650, 'cubic-bezier(0.5, 2, 0.5, 1)');

      var qCur = this.questions[this.currentIndex];
      if (qCur && window.QuestionMedia && typeof window.QuestionMedia.apply === 'function') {
        window.QuestionMedia.apply(qCur);
      }

      // Start (or keep continuously playing) the uploaded Q1-5 bed when question reveals
      this.startBedAudio();

      $('#rapidFireStageFeedback').html('<span style="color:#38bdf8;">Press [→] for options & 30s timer</span>');
      this.updateBannerControls();
    },

    revealOptions: function() {
      if (!this.isActive || this.phase !== 'question_prompt') return;
      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      this.phase = 'question';
      this.isAnsweringLocked = false;

      // Keep the Q1-5 bed music playing OVER the original timer_bed.mp3 ticking sound
      this.startBedAudio();

      // Authentic Shuffle / WWTBAM stage strap geometry: question lifts to 220px, A/B & C/D settle at 0px
      // Reveal option letters, text, and diamonds immediately alongside their lozenges
      $('.answerGroupADiv .letterP, .answerGroupADiv .answerP, .answerGroupADiv .diagonalImg').stop(true, true).css('opacity', 1);
      $('.answerGroupBDiv .letterP, .answerGroupBDiv .answerP, .answerGroupBDiv .diagonalImg').stop(true, true).css('opacity', 1);
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function() {
        $('.questionStrapDiv').transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
      });
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)');
      this._revealTimeout = setTimeout(function() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken) return;
        $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '0px' }, 500, 'cubic-bezier(0.5, 1.25, 0.5, 1)');
      }, 50);

      // Lift authentic 30s timer strap seamlessly alongside the question (241px -> 408px -> 399px)
      $('.timerStrapDiv').stop(true, true).show().css({ perspective: 0, opacity: 1 }).transition({ perspective: 0, bottom: '408px' }, 250, 'linear', function() {
        $('.timerStrapDiv').transition({ perspective: 4096, bottom: '399px' }, 375, 'linear');
      });

      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('reveal', { step: 'all', durationMs: 600 });
      }
      if (window.StudioAnalytics && typeof window.StudioAnalytics.markQuestionStart === 'function') {
        window.StudioAnalytics.markQuestionStart();
      }

      this.startQuestionTimer(0);

      $('#rapidFireStageFeedback').html('<span style="color:#cbd5e1;">30s • Lock in A–D (1–4)</span>');
      this.updateBannerControls();
    },

    slideDownAndHideQA: function(onDone) {
      var finished = false;
      var finish = function() {
        if (finished) return;
        finished = true;
        if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();
        if (typeof resetAnswerStraps === 'function') resetAnswerStraps();
        if (typeof onDone === 'function') onDone();
      };
      // Slide timer strap straight down together with question & options (offset +179px: -220 -> -41); keep bed playing continuously
      this.hideTimerStrap(true, '-41px');
      $('.questionStrapDiv').stop(true, true).transition({ perspective: 4096, bottom: '-220px', rotateX: '0deg' }, 380, 'cubic-bezier(0.32, 0, 0.67, 0)');
      $('.answerGroupADiv').stop(true, true).transition({ perspective: 4096, bottom: '-290px' }, 360, 'cubic-bezier(0.32, 0, 0.67, 0)');
      $('.answerGroupBDiv').stop(true, true).transition({ perspective: 4096, bottom: '-340px' }, 340, 'cubic-bezier(0.32, 0, 0.67, 0)', finish);
      this._nextTimeout = setTimeout(finish, 420);
    },

    advanceStep: function() {
      if (!this.isActive) return;
      if (this.phase === 'question_ready') {
        this.revealQuestion();
      } else if (this.phase === 'question_prompt') {
        this.revealOptions();
      } else if (this.phase === 'locked') {
        this.revealOutcome();
      } else if (this.phase === 'correct_revealed') {
        var self = this;
        var runId = this._runId;
        this.phase = 'sliding_out';
        this.updateBannerControls();
        this.slideDownAndHideQA(function() {
          if (!self.isActive || self._runId !== runId) return;
          if (self.streak >= self.maxQuestions) {
            self.finishRound(true, null, null);
          } else {
            self.loadQuestion(self.currentIndex + 1);
          }
        });
      } else if (this.phase === 'wrong_revealed' || this.phase === 'timed_out') {
        clearTimeout(this._pendingAutoSummary);
        this._pendingAutoSummary = null;
        var meta = this._lastWrongMeta || {};
        var selfW = this;
        var runIdW = this._runId;
        this.phase = 'sliding_out';
        this.updateBannerControls();
        this.slideDownAndHideQA(function() {
          if (!selfW.isActive || selfW._runId !== runIdW) return;
          selfW.finishRound(false, meta.question || null, meta.wrongChoiceUpper || null, !!meta.timedOut);
        });
      } else if (this.phase === 'summary') {
        this.startRapidFireGame();
      } else if (this.phase === 'question') {
        if (typeof showToastNotification === 'function') {
          showToastNotification("⏱️ Timer running (" + this.timerSecondsLeft + "s) — press 1–4 / A–D to lock in!");
        }
      }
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
      if (!this.isActive || this.roundOver || this.isAnsweringLocked || this.phase !== 'question') return;
      var opt = (optLetter || '').toLowerCase();
      if (['a', 'b', 'c', 'd'].indexOf(opt) === -1) return;

      var q = this.questions[this.currentIndex];
      if (!q) return;

      // Stop 30s countdown, freeze state, & ticking immediately upon lock-in
      this.isAnsweringLocked = true;
      this.cancelFreezeTimer(false);
      this.pauseQuestionTimer();
      this.stopTimerAudio();

      this.phase = 'locked';
      this.lockedOption = opt;
      var optUpper = opt.toUpperCase();

      if (window.GameVariables) {
        window.GameVariables.CurrentTargetAnswer = opt;
      }

      if (typeof lockInFinalAnswer === 'function') {
        lockInFinalAnswer(optUpper);
      } else {
        $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
        $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
      }

      // Play uploaded Q1-5 bed simultaneously with Q2 Final Answer for EVERY lock-in in Rapid Fire
      this.startBedAudio();
      if (typeof startLongActiveSound === 'function') {
        startLongActiveSound(RAPID_FIRE_FINAL_ANSWER_CUE);
      }
      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('lock-in');
      }

      $('#rapidFireStageFeedback').html(
        '<span style="color:#fbbf24;font-weight:800;">FINAL ANSWER: ' + optUpper + ' • Press [→]</span>'
      );
      this.updateBannerControls();
    },

    revealOutcome: function() {
      if (!this.isActive || this.roundOver || this.phase !== 'locked') return;
      var q = this.questions[this.currentIndex];
      if (!q) return;

      var opt = (this.lockedOption || '').toLowerCase();
      var optUpper = opt.toUpperCase();
      var correctLower = (q.correct || 'a').toLowerCase();
      var correctUpper = correctLower.toUpperCase();
      var isCorrect = (opt === correctLower);
      var runId = this._runId;
      var qToken = this._qToken;
      var self = this;

      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      if (typeof window.clearAnswerLockAnimation === 'function') window.clearAnswerLockAnimation(true);

      if (isCorrect) {
        // Keep the uploaded Q1-5 bed playing continuously through the correct reveal, slide-down, and next question reveal
        if (typeof showFinalToCorrectAnswerStep1 === 'function') {
          showFinalToCorrectAnswerStep1(correctUpper);
        } else {
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }

        this.streak += 1;
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(true, 0);
        }
        var isNewRecord = false;
        if (this.streak > this.bestStreak) {
          this.bestStreak = this.streak;
          saveBestStreak(this.bestStreak);
          isNewRecord = true;
        }
        this.updateStreakUI(true);

        if (typeof startGeneralSound === 'function') {
          startGeneralSound("q1_to_q4_correct.mp3", false);
        }
        if (this.streak % 5 === 0 && window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
          window.AudienceAudio.playApplause({ durationMs: 1800, intensity: 0.72 });
        }
        if (typeof window.updateStudioLighting === 'function') {
          window.updateStudioLighting({ energyLift: true });
        }
        if (typeof window.triggerCorrectAnswerLighting === 'function') {
          window.triggerCorrectAnswerLighting({ isMilestone: this.streak % 5 === 0, durationMs: 2200 });
        }
        if (typeof window.triggerStudioLedCue === 'function') {
          window.triggerStudioLedCue('correct-sweep', { durationMs: 900 });
        }

        var tierBadge = '';
        if (this.streak >= 35) tierBadge = '<span class="rf-tier-badge rf-tier-badge--unstoppable">Unstoppable</span>';
        else if (this.streak >= 20) tierBadge = '<span class="rf-tier-badge rf-tier-badge--blazing">Blazing</span>';
        else if (this.streak >= 10) tierBadge = '<span class="rf-tier-badge rf-tier-badge--hot">Hot</span>';
        else if (this.streak >= 5) tierBadge = '<span class="rf-tier-badge rf-tier-badge--warm">Warm</span>';

        var recordTag = isNewRecord ? ' <span style="color:#fde047;">★ BEST!</span>' : '';
        $('#rapidFireStageFeedback').html(
          '<span style="color:#4ade80;font-weight:800;">CORRECT! Press [→]</span>' + tierBadge + recordTag
        );

        this.phase = 'correct_revealed';
        this.updateBannerControls();
      } else {
        // Wrong answer — stop continuous bed so the losing cue plays clearly
        this.stopBedAudio();
        this.hideTimerStrap(true, '-41px');
        if (typeof window.triggerWrongAnswerLighting === 'function') {
          window.triggerWrongAnswerLighting();
        }
        if (typeof window.triggerStudioLedCue === 'function') {
          window.triggerStudioLedCue('wrong-sweep');
        }
        if (typeof revealNormalToCorrectAnswerStep1 === 'function') {
          revealNormalToCorrectAnswerStep1(correctUpper, optUpper);
        } else {
          $('#answer' + optUpper + ' .finalImg').css('opacity', 1);
          $('#answer' + optUpper + ' .letterP, #answer' + optUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
          $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
          $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        }

        if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
        if (typeof stopShortActiveSound === 'function') stopShortActiveSound();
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
        if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
          window.StudioStats.recordAnswer(false, 0);
        }
        var rfFact = q && (q.explanation || q.Explanation) ? String(q.explanation || q.Explanation).trim() : '';
        if (rfFact && typeof window.showStageExplanation === 'function') {
          window.showStageExplanation(rfFact, { isWrong: true, label: 'Did You Know?', durationMs: 7000 });
        }

        this.phase = 'wrong_revealed';
        this._lastWrongMeta = { question: q, wrongChoiceUpper: optUpper, timedOut: false };
        this.updateBannerControls();

        clearTimeout(this._pendingAutoSummary);
        this._pendingAutoSummary = setTimeout(function() {
          if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self.phase !== 'wrong_revealed') return;
          self.advanceStep();
        }, 2400);
      }
    },

    handleTimeout: function() {
      if (!this.isActive || this.roundOver || this.phase !== 'question') return;
      this.stopTimerLoop();
      this.stopTimerAudio();
      this.stopBedAudio();
      this.isAnsweringLocked = true;
      this.timerSecondsLeft = 0;
      this.timerPaused = true;
      renderRfTimerDigits(0);
      applyRfTimerProgress(RAPID_FIRE_TIMER_MS, this._timerBarRef);

      var dom = getRfTimerDom();
      if (dom.secondsDiv) {
        dom.secondsDiv.classList.remove('timer-countdown-active', 'timer-warning', 'timer-critical');
      }
      if (typeof window.setStudioLightsTimerPulse === 'function') {
        window.setStudioLightsTimerPulse(false);
      }

      // Play original time-up sting
      if (typeof startGeneralSound === 'function') {
        startGeneralSound("time_up.mp3", false);
      }

      var q = this.questions[this.currentIndex];
      if (q) {
        var correctLower = (q.correct || 'a').toLowerCase();
        var correctUpper = correctLower.toUpperCase();
        $('#answer' + correctUpper + ' .correctImg').css('opacity', 1);
        $('#answer' + correctUpper + ' .letterP, #answer' + correctUpper + ' .answerP').css({ 'color': '#000000', 'text-shadow': 'none' });
        $('#rapidFireStageFeedback').html(
          '<span style="color:#f87171;font-weight:800;">⏱️ TIME UP! (' + correctUpper + ') ' + escHtml(q[correctLower] || '') + '</span>'
        );
        var rfFact = q && (q.explanation || q.Explanation) ? String(q.explanation || q.Explanation).trim() : '';
        if (rfFact && typeof window.showStageExplanation === 'function') {
          window.showStageExplanation(rfFact, { isWrong: true, label: 'Did You Know?', durationMs: 7000 });
        }
        this._lastWrongMeta = { question: q, wrongChoiceUpper: 'TIME', timedOut: true };
      }

      if (typeof window.triggerWrongAnswerLighting === 'function') {
        window.triggerWrongAnswerLighting();
      }
      if (typeof window.triggerStudioLedCue === 'function') {
        window.triggerStudioLedCue('wrong-sweep');
      }
      if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
        window.AudienceAudio.playGasp({ intensity: 0.72 });
      }
      if (window.StudioStats && typeof window.StudioStats.recordAnswer === 'function') {
        window.StudioStats.recordAnswer(false, 0);
      }

      this.phase = 'timed_out';
      this.updateBannerControls();

      var self = this;
      var runId = this._runId;
      var qToken = this._qToken;
      clearTimeout(this._pendingAutoSummary);
      this._pendingAutoSummary = setTimeout(function() {
        if (!self.isActive || self._runId !== runId || self._qToken !== qToken || self.phase !== 'timed_out') return;
        self.advanceStep();
      }, 2200);
    },

    finishRound: function(isPerfect100, lastQuestion, wrongChoiceUpper, wasTimeout) {
      this.clearAsyncHandles();
      this.stopTimerAudio();
      this.stopBedAudio();
      this.hideTimerStrap(false);
      this.roundOver = true;
      this.phase = 'summary';
      this.isAnsweringLocked = true;

      if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
      if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
      if (isPerfect100 && typeof startGeneralSound === 'function') {
        startGeneralSound("q15_correct.mp3", false);
      }
      if (isPerfect100 && typeof window.triggerMillionaireWinLighting === 'function') {
        window.triggerMillionaireWinLighting();
      }

      var elapsedSec = Math.max(1, Math.round((Date.now() - this.startTime) / 1000));
      var title = isPerfect100
        ? "🏆 100 / 100 PERFECT"
        : (wasTimeout ? "⏱️ TIME UP" : "RUN ENDED");
      var subtitle = isPerfect100
        ? "100 / 100 in " + elapsedSec + "s."
        : "<strong>" + this.streak + "</strong> streak in " + elapsedSec + "s · " + (wasTimeout ? "Timed out on Q" : "Missed Q") + (this.currentIndex + 1);

      var tier = this.getDifficultyTier(this.streak);
      $('#rfSummaryIcon').text(isPerfect100 ? '👑' : (wasTimeout ? '⏱️' : (this.streak >= 25 ? '🔥' : '⚡')));
      $('#rfSummaryTitle').text(title);
      $('#rfSummarySubtitle').html(subtitle);
      $('#rfSummaryStreak').text(this.streak + ' / ' + this.maxQuestions);
      $('#rfSummaryBest').text(this.bestStreak + ' / ' + this.maxQuestions);
      $('#rfSummaryTier').text(tier.label).css('color', tier.color);
      $('#rfSummaryTime').text(elapsedSec + 's');
      if (typeof window.submitModeLeaderboardScore === 'function') {
        window.submitModeLeaderboardScore('rapidfire', {
          score: this.streak || 0,
          prize: isPerfect100 ? 1000000 : 0,
          level: Math.min(this.maxQuestions || 100, (this.currentIndex || 0) + 1),
          secondaryStat: tier.label + ' · ' + elapsedSec + 's',
          outcome: isPerfect100 ? 'perfect' : (wasTimeout ? 'timeout' : 'ended')
        });
      }
      if (window.StudioStats && typeof window.StudioStats.recordGameEnd === 'function') {
        window.StudioStats.recordGameEnd({
          mode: 'rapidfire',
          prize: isPerfect100 ? 1000000 : 0,
          won: !!isPerfect100
        });
      }

      if (!isPerfect100 && lastQuestion) {
        var cLetter = (lastQuestion.correct || 'a').toLowerCase();
        var cUpper = cLetter.toUpperCase();
        var wLetter = (wrongChoiceUpper || 'A').toLowerCase();
        var safeQ = escHtml(lastQuestion.rawText || String(lastQuestion.q || '').replace(/<br\s*\/?>/gi, '\n')).replace(/\n/g, '<br />');
        var yourAnsText = wasTimeout
          ? 'No answer (30s expired)'
          : '(' + escHtml(wrongChoiceUpper) + ') ' + escHtml(lastQuestion[wLetter] || '');
        var recapHtml =
          '<div style="font-size:11px;font-weight:800;color:#fca5a5;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">' + (wasTimeout ? 'TIMED OUT ON' : 'MISSED') + ' QUESTION #' + (this.currentIndex + 1) + '</div>' +
          '<div style="font-size:14px;font-weight:700;color:#f8fafc;margin-bottom:8px;">' + safeQ + '</div>' +
          '<div style="display:flex;justify-content:center;gap:18px;font-size:12.5px;flex-wrap:wrap;">' +
            '<span style="color:#fca5a5;">Your Answer: <strong>' + yourAnsText + '</strong></span>' +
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
      this.clearAsyncHandles();
      this.stopTimerAudio();
      this.stopBedAudio();
      this.hideTimerStrap(false);
      this._runId = (this._runId || 0) + 1;
      this.isActive = false;
      this.roundOver = false;
      this.phase = 'idle';
      this.lockedOption = '';
      this.isAnsweringLocked = false;
      this.timerRunning = false;
      this.timerPaused = false;
      this._waitingForBatchIndex = null;
      this._lastTierKey = 'warmup';
      this._lastWrongMeta = null;

      try { if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound(); } catch (e) {}
      try { if (typeof stopLongActiveSound === 'function') stopLongActiveSound(); } catch (e) {}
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
