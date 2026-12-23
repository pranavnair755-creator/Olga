(function(gameVariables) {
	/* Initialization Variables */
	gameVariables.IsPAFLifeLineUsed = false;
	gameVariables.IsFFLifeLineUsed = false;
	gameVariables.IsATALifeLineUsed = false;
	gameVariables.IsSTQLifeLineUsed = false;
	gameVariables.IsSTQLifeLineActiveAtStart = false;
	gameVariables.StartingQuestionLevel = 1;
	
	gameVariables.TotalPrizeText = "Total Winnings";
	gameVariables.MillionaireText = "MILLIONAIRE";
	
	gameVariables.ContestantFirstName = "Contestant";
	gameVariables.ContestantLastName = "Name";
	gameVariables.ContestantLocation = "Location";
	
	/* Number Format Settings */
	gameVariables.LocaleCode = "en-US";				/* Uses the country's locale code to determine the numbering system that the country uses. See the "List of Locales.txt" file for a list of locale codes. */
	gameVariables.FormatOptions = {
		style: "decimal",							/* The formatting style to use. Use code "decimal" for plain number formatting and "currency" for currency formatting. */
		numberingSystem: "latn",					/* The numbering system to be used for the amounts. */
		minimumFractionDigits: 0,					/* Displays the number of Fraction Digits at the end of the amount. */
		maximumFractionDigits: 0,
	};
	gameVariables.ReplaceCharacterBefore = "$";		/* Targets the exact character that you want to replace. */
	gameVariables.ReplaceCharacterAfter = "$";		/* Replaces the targeted character with a different one. */
	gameVariables.NumberPrefix = "$";				/* The text that displays before the amount. */
	gameVariables.NumberSuffix = "";				/* The text that displays after the amount. */
	gameVariables.LevelNumberingSystem = "latn";	/* The numbering system to be used for the question levels. Uses the same numbering system for the amounts. */
	gameVariables.PaFNumberingSystem = "latn";		/* The numbering system to be used for the Phone a Friend timer. Uses the same numbering system for the amounts. */
	gameVariables.AtANumberingSystem = "latn";		/* The numbering system to be used for the Ask the Audience percentages. Uses the same numbering system for the amounts. */
	gameVariables.TimerNumberingSystem = "latn";	/* The numbering system to be used for the question timer. Uses the same numbering system for the amounts. */
	
	gameVariables.UseTopPrizeText = true;			/* If set to true, the top prize amount(s) will be displayed in text instead of a number. */
	gameVariables.TopPrizeQuestionNumber = 15;		/* The value where the top prize text(s) are displayed above the level set by this value. */
	gameVariables.TopPrizeText = ["One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","$1 MILLION"];
	gameVariables.UseTopPrizeLevelStrapText = false;	/* If set to true, the top prize amount shown in the Level Strap will be displayed in text instead of a number. */
	gameVariables.TopPrizeLevelStrapQuestionNumber = 15;	/* The value where the top prize text in the Level Strap is displayed above the level set by this value. */
	gameVariables.TopPrizeLevelStrapText = ["One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","$1 MILLION"];
	gameVariables.UseZeronaireText = false;			/* If set to true, when a contestant walks away with nothing, the Zeronaire text is displayed instead of just 0 and a currency. */
	gameVariables.ZeronaireText = "Nothing";		/* The text that displays when a contestant walks away with nothing. */
	
	gameVariables.TreeScale = 100;					/* DEFAULT: 100%; The percentage of scale on the X axis (left and right) for the money tree. */
	gameVariables.TreeBackgroundPosition = -743;	/* DEFAULT: -743; The position of the background on the X axis (left and right) in pixels that is displayed when the amount from the money tree is highlighted. The maximum position is -485px. */
	gameVariables.WinTextScale = 100;				/* DEFAULT: 100%; The percentage of scale on the X axis (left and right) for the text that shows the amount that the contestant has won. */
	gameVariables.TPMTextScale = 100;				/* DEFAULT: 100%; The percentage of scale on the X axis (left and right) for the text that shows the total prize money. */
	
	/* Timer Settings */
	gameVariables.FirstTierTimer = 3;				/* The amount of seconds for Tier 1 (Questions 1 to 5): 45 seconds. */
	gameVariables.SecondTierTimer = 4;				/* The amount of seconds for Tier 2 (Questions 6 to 10): 60 seconds. (Questions 11 to 15: no timer) */
	/* 1 = 15 seconds */
	/* 2 = 30 seconds */
	/* 3 = 45 seconds */
	/* 4 = 60 seconds */
	/* 5 = 90 seconds */
	
	gameVariables.displaySecondsAndTimerBar = true;
	/* true = Shows the number of seconds & its timer bar, KBC style */
	/* false = Hides the number of seconds & its timer bar, showing only the bottom bar */
	
	gameVariables.RevealAllAnswersBeforeStartingTimer = true;
	gameVariables.ClassicFastMode = false;
	gameVariables.ClassicAutoPlay = false;
	/* true = Pressing the Right Arrow key to start the timer, revealing all four answers. */
	/* false = Pressing the Right Arrow key reveals one answer at a time. The Up Arrow key is used to start the timer after the fourth answer is revealed. */
	
	gameVariables.ReduceAmountAfterTimeUp = false;
	/* true = If the timer runs out, the contestant leaves with the amount won from the safety net. */
	/* false = If the timer runs out, the contestant leaves with the amount won from the previous question. */
	
	/* Do not modify the value of this variable, fastest finger is not fully implemented yet... */
	gameVariables.IsPlayingFasestFinger = false;
	/**************/
	
	/* Boolean Variables */
	gameVariables.IsNameStrapShowing = false;
	gameVariables.IsMoneyTreeShowing = false;
	gameVariables.IsLogoShowing = false;
	gameVariables.IsExplainingRules = true;
	gameVariables.IsFirstQuestionOfGame = true;
	gameVariables.IsInCommercial = true;
	gameVariables.IsLevelStrapShowing = false;
	gameVariables.IsLifeLineStrapShowing = false;
	gameVariables.IsTotalPrizeMoneyShowing = false;
	gameVariables.IsWalkingAway = false;
	gameVariables.CannotLockInFinalAnswer = false;
	gameVariables.QuestionInProgress = false;
	gameVariables.ContinuePulsingLifeLineCenter = false;
	gameVariables.AnswerAIsOut = false;
	gameVariables.AnswerBIsOut = false;
	gameVariables.AnswerCIsOut = false;
	gameVariables.AnswerDIsOut = false;
	gameVariables.ShowLifeLineCenteredAnimation = false;
	gameVariables.FirstTierBackgroundSoundPlaying = false;
	gameVariables.TimerPaused = true;
	gameVariables.TimerReady = false;
	gameVariables.SuperQuestionCompleted = false;
	gameVariables.IsSuperQuestionOpen = false;
	gameVariables.IsSuperpowerUnlocked = false;
	gameVariables.IsSuperpowerActiveOnQuestion = false;
	gameVariables.IsSuperpowerConsumed = false;
	gameVariables.IsSuperpowerExpired = false;
	gameVariables.IsNoTimerMode = false;
	gameVariables.NoTimerPrizeAmounts = [100,200,300,500,1000,2000,4000,8000,16000,32000,64000,125000,250000,500000,1000000];

	/* Number Variables */
	gameVariables.AnswerAPercent = 0;
	gameVariables.AnswerBPercent = 0;
	gameVariables.AnswerCPercent = 0;
	gameVariables.AnswerDPercent = 0;
	gameVariables.QuestionLevel = null;
	gameVariables.RevealAnswerCounter = 0;
	gameVariables.RevealFastestFingerWinnersCounter = 0;
	gameVariables.RevealFastestFingerContestantCounter = 0;
	gameVariables.FastestFingerConstestantWinner = 3;
	gameVariables.FastestFingerRevealAnswerCounter = 0;
	gameVariables.FastestFingerSequenceCounter = 0;
	gameVariables.MoneyTreeSequenceCounter = 0;
	gameVariables.QuestionSequenceCounter = 0;
	gameVariables.pafLifeLineSequenceCounter = 0;
	gameVariables.ataLifeLineSequenceCounter = 0;
	gameVariables.stqLifeLineSequenceCounter = 0;
	gameVariables.walkAwaySequenceCounter = 0;
	gameVariables.commericalSequenceCounter = 0;
	gameVariables.ScaleTreeCounter = 0;
	gameVariables.LifeLineAnimationCounter = 0;
	gameVariables.STQUnlockedLevel = 11;
	gameVariables.SuperpowerPendingBonus = 0;
	gameVariables.SuperpowerEarnedBonus = 0;
	gameVariables.SuperpowerEarnedOnLevel = 0;
	gameVariables.SuperpowerSavedTimerSeconds = 0;
	gameVariables.SuperpowerSavedTimerWasActive = false;
		
	/* String and Char Variables */
	gameVariables.CurrentCorrectAnswer = "";
	gameVariables.CurrentTargetAnswer = "";
	
	/* Audio Variables */
	gameVariables.GeneralSound = null;
	gameVariables.LifelineActiveSound = null;
	gameVariables.LifelinePassiveSound = null;
	gameVariables.LongActiveSound = null;
	gameVariables.LongPassiveSound = null;
	gameVariables.ShortActiveSound = null;
	gameVariables.ShortPassiveSound = null;

	/* Array Variables */
	gameVariables.QuestionsAndAnswers = [];
	gameVariables.SwitchQuestionsAndAnswers = [];
	gameVariables.AskTheAudienceVotingPercents = [];
	gameVariables.PrizeAmounts = [500,1000,1500,2000,2500,5000,10000,20000,30000,50000,75000,125000,250000,500000,1000000];
	gameVariables.FastestFingerContestantWinners = [false,false,true,false,false,false,true,false,false,false];
	gameVariables.FastestFingerContestantTimes = [2.541,4.541,5.541,6.541,9.541,13.541,15.541,16.541,7.541,19.541];
	gameVariables.FastestFingerContestants = []
	gameVariables.LightsDownSounds = [
		"q1_to_q5_lights_down.mp3",
		"",
		"",
		"",
		"",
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
	gameVariables.RoundBackgroundSounds = [
		"/public/assets/aistudio/Q1-5_18fc82cd.mpeg",
		"/public/assets/aistudio/Q1-5_18fc82cd.mpeg",
		"/public/assets/aistudio/Q1-5_18fc82cd.mpeg",
		"/public/assets/aistudio/Q1-5_18fc82cd.mpeg",
		"/public/assets/aistudio/Q1-5_18fc82cd.mpeg",
		"/public/assets/aistudio/Q1_Music_75d010d1.mp3",
		"/public/assets/aistudio/Q2_Music_447f289a.mp3",
		"/public/assets/aistudio/Q3_Music_03cbdac5.mp3",
		"/public/assets/aistudio/Q4_Music_06a04c09.mp3",
		"/public/assets/aistudio/Q5_Music_784ec1d0.mp3",
		"/public/assets/aistudio/Q6_Music_a62b7bf8.mpeg",
		"/public/assets/aistudio/Q7_Music_923af5c6.mp3",
		"/public/assets/aistudio/Q8_Music_f1ad6f80.mp3",
		"/public/assets/aistudio/Q9_Music_7038375c.mp3",
		"/public/assets/aistudio/Q10_Music_07b54de2.mp3"
	];
	gameVariables.FinalAnswerSounds = ["","","","","","final_answer_1.mp3","final_answer_2.mp3","final_answer_3.mp3","final_answer_4.mp3","final_answer_5.mp3","final_answer_1.mp3","final_answer_2.mp3","final_answer_3.mp3","final_answer_4.mp3","final_answer_5.mp3"];
	gameVariables.CorrectAnswerSounds = ["q1_to_q4_correct.mp3","q1_to_q4_correct.mp3","q1_to_q4_correct.mp3","q1_to_q4_correct.mp3","q5_correct.mp3","q6_correct.mp3","q7_correct.mp3","q8_correct.mp3","q9_correct.mp3","q10_correct.mp3","q11_correct.mp3","q12_correct.mp3","q13_correct.mp3","q14_correct.mp3","q15_correct.mp3"];
	gameVariables.WrongAnswerSounds = ["q1_to_q5_lose.mp3","q1_to_q5_lose.mp3","q1_to_q5_lose.mp3","q1_to_q5_lose.mp3","q1_to_q5_lose.mp3","q6_lose.mp3","q7_lose.mp3","q8_lose.mp3","q9_lose.mp3","q10_lose.mp3","q11_lose.mp3","q12_lose.mp3","q13_lose.mp3","q14_lose.mp3","q15_lose.mp3"];

	/* Interval/Timeout Variables */
	gameVariables.ShowAnswerTimeout = null;
	gameVariables.ShowWinnerTimeout = null;
	gameVariables.ScaleTreeTimeout = null;
	gameVariables.PAFClockTimeout = null;
	gameVariables.SoloRunId = 0;

	/* Studio Adjustability & Difficulty Settings */
	gameVariables.QuestionDifficultyFilter = "progressive"; /* 'progressive' | 'easy' | 'medium' | 'hard' */
	gameVariables.QuestionTopicFilter = "all"; /* 'all' or topic preset / custom string */
	gameVariables.StageFitScale = 1.0; /* 1.0 (Auto Fit), 0.94 (Framed), 0.88 (Spacious) */
	gameVariables.AudienceReactionsEnabled = true;
	gameVariables.NeonLightingTheme = "auto";
	gameVariables.NeonLeftColor = "#ff00e5";
	gameVariables.NeonRightColor = "#00f5ff";
	gameVariables.NeonAccentColor = "#c084fc";
	gameVariables._userFirstTierTimer = gameVariables.FirstTierTimer;
	gameVariables._userSecondTierTimer = gameVariables.SecondTierTimer;

	var SETTINGS_STORAGE_KEY = 'wwtbam_studio_settings_v1';
	var PERF_STORAGE_KEY = 'wwtbam_perf_mode';
	var DEFAULT_STUDIO_SETTINGS = {
		difficultyFilter: 'progressive',
		topicFilter: 'all',
		firstTierTimer: 3,
		secondTierTimer: 4,
		revealAllBeforeTimer: true,
		classicFastMode: false,
		classicAutoPlay: false,
		showTimerDigits: true,
		reduceAmountAfterTimeUp: false,
		stageFitScale: 1.0,
		audienceReactionsEnabled: true,
		perfMode: 'auto',
		neonTheme: 'auto',
		neonLeftColor: '#ff00e5',
		neonRightColor: '#00f5ff',
		neonAccentColor: '#c084fc',
		masterVolume: 0.85,
		isMuted: false,
		firstName: 'Contestant',
		lastName: 'Name',
		location: 'Location'
	};

	function detectAutoPerfMode() {
		try {
			if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				return 'lite';
			}
			var nav = window.navigator || {};
			var conn = nav.connection || nav.mozConnection || nav.webkitConnection;
			if (conn && conn.saveData) return 'lite';
			var cores = Number(nav.hardwareConcurrency || 0);
			var mem = Number(nav.deviceMemory || 0);
			if ((cores > 0 && cores <= 4) || (mem > 0 && mem <= 4)) return 'lite';
			var isTouchNarrow = (window.innerWidth > 0 && window.innerWidth <= 1024) && ('ontouchstart' in window || (nav.maxTouchPoints || 0) > 0);
			if (isTouchNarrow) return 'lite';
		} catch (e) {}
		return 'high';
	}

	function normalizePerfSetting(val) {
		var s = String(val || 'auto').toLowerCase();
		return (s === 'lite' || s === 'high') ? s : 'auto';
	}

	function readInitialPerfSetting() {
		try {
			if (window.localStorage) {
				var direct = window.localStorage.getItem(PERF_STORAGE_KEY);
				if (direct === 'auto' || direct === 'high' || direct === 'lite') return direct;
				var raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
				if (raw) {
					var parsed = JSON.parse(raw);
					if (parsed && parsed.perfMode) return normalizePerfSetting(parsed.perfMode);
				}
			}
		} catch (e) {}
		return 'auto';
	}

	var _perfSetting = readInitialPerfSetting();
	var _resolvedPerfMode = _perfSetting === 'auto' ? detectAutoPerfMode() : _perfSetting;

	function applyPerfModeToDOM() {
		_resolvedPerfMode = _perfSetting === 'auto' ? detectAutoPerfMode() : _perfSetting;
		gameVariables.PerformanceSetting = _perfSetting;
		gameVariables.PerformanceMode = _resolvedPerfMode;
		if (typeof document !== 'undefined' && document.documentElement) {
			document.documentElement.setAttribute('data-perf-mode', _resolvedPerfMode);
			document.documentElement.setAttribute('data-perf-setting', _perfSetting);
		}
		if (_resolvedPerfMode === 'lite' && typeof window.pauseMoneyTreeBgVideo === 'function') {
			try { window.pauseMoneyTreeBgVideo(); } catch (e) {}
		}
	}

	window.StudioPerformance = {
		getSetting: function() { return _perfSetting; },
		resolveMode: function() { return _resolvedPerfMode; },
		isLite: function() { return _resolvedPerfMode === 'lite'; },
		detectAuto: detectAutoPerfMode,
		applyToDOM: applyPerfModeToDOM,
		setMode: function(mode, silent) {
			_perfSetting = normalizePerfSetting(mode);
			try {
				if (window.localStorage) window.localStorage.setItem(PERF_STORAGE_KEY, _perfSetting);
			} catch (e) {}
			applyPerfModeToDOM();
			if (typeof window.saveStudioSettings === 'function') window.saveStudioSettings();
			if (typeof window.syncStudioSettingsUI === 'function') window.syncStudioSettingsUI();
			if (!silent && typeof window.showToastNotification === 'function') {
				var label = _perfSetting === 'auto'
					? ('Auto (' + (_resolvedPerfMode === 'lite' ? 'Lite' : 'High') + ')')
					: (_perfSetting === 'lite' ? 'Lite (Low-End Smooth)' : 'High Visuals');
				window.showToastNotification('⚡ Graphics Mode set to ' + label + '.');
			}
		}
	};
	window.isLitePerformanceMode = function() {
		return _resolvedPerfMode === 'lite';
	};
	applyPerfModeToDOM();

	var _currencyFormatters = {};
	window.formatStudioNumber = function(val, locale, options) {
		var loc = locale || gameVariables.LocaleCode || 'en-US';
		var opts = options || gameVariables.FormatOptions || { style: 'decimal', minimumFractionDigits: 0, maximumFractionDigits: 0 };
		var key = loc + '|' + (opts.style || 'decimal') + '|' + (opts.numberingSystem || 'latn') + '|' + (opts.minimumFractionDigits || 0) + '|' + (opts.maximumFractionDigits || 0);
		var fmt = _currencyFormatters[key];
		if (!fmt) {
			try {
				fmt = new Intl.NumberFormat(loc, opts);
			} catch (e) {
				fmt = new Intl.NumberFormat('en-US');
			}
			_currencyFormatters[key] = fmt;
		}
		return fmt.format(Number(val) || 0);
	};

	function readStoredSettings() {
		try {
			var raw = window.localStorage ? window.localStorage.getItem(SETTINGS_STORAGE_KEY) : null;
			if (!raw) return Object.assign({}, DEFAULT_STUDIO_SETTINGS, { perfMode: _perfSetting });
			var parsed = JSON.parse(raw);
			return Object.assign({}, DEFAULT_STUDIO_SETTINGS, parsed && typeof parsed === 'object' ? parsed : {});
		} catch (e) {
			return Object.assign({}, DEFAULT_STUDIO_SETTINGS, { perfMode: _perfSetting });
		}
	}

	window.saveStudioSettings = function() {
		try {
			if (!window.localStorage) return;
			var payload = {
				difficultyFilter: gameVariables.QuestionDifficultyFilter || 'progressive',
				topicFilter: gameVariables.QuestionTopicFilter || 'all',
				firstTierTimer: Number(gameVariables._userFirstTierTimer || gameVariables.FirstTierTimer || 3),
				secondTierTimer: Number(gameVariables._userSecondTierTimer || gameVariables.SecondTierTimer || 4),
				revealAllBeforeTimer: !!gameVariables.RevealAllAnswersBeforeStartingTimer,
				classicFastMode: !!gameVariables.ClassicFastMode,
				classicAutoPlay: !!gameVariables.ClassicAutoPlay,
				showTimerDigits: !!gameVariables.displaySecondsAndTimerBar,
				reduceAmountAfterTimeUp: !!gameVariables.ReduceAmountAfterTimeUp,
				stageFitScale: Number(gameVariables.StageFitScale || 1.0),
				audienceReactionsEnabled: gameVariables.AudienceReactionsEnabled !== false,
				perfMode: _perfSetting || 'auto',
				neonTheme: String(gameVariables.NeonLightingTheme || 'auto').toLowerCase(),
				neonLeftColor: String(gameVariables.NeonLeftColor || '#ff00e5'),
				neonRightColor: String(gameVariables.NeonRightColor || '#00f5ff'),
				neonAccentColor: String(gameVariables.NeonAccentColor || '#c084fc'),
				masterVolume: (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
					? window.MillionaireFeatures.masterVolume
					: 0.85,
				isMuted: !!window.isGameMuted,
				firstName: String(gameVariables.ContestantFirstName || 'Contestant'),
				lastName: String(gameVariables.ContestantLastName || 'Name'),
				location: String(gameVariables.ContestantLocation || 'Location')
			};
			window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
			window.localStorage.setItem(PERF_STORAGE_KEY, _perfSetting || 'auto');
		} catch (e) {}
	};

	window.syncStudioSettingsUI = function() {
		var diff = String(gameVariables.QuestionDifficultyFilter || 'progressive');
		var diffIds = ['hostDifficultySelect', 'introDifficultySelect'];
		for (var i = 0; i < diffIds.length; i++) {
			var el = document.getElementById(diffIds[i]);
			if (el && el.value !== diff) el.value = diff;
		}
		var topicVal = String(gameVariables.QuestionTopicFilter || 'all');
		var presetTopics = ['all', 'Science & Space', 'History & Myth', 'World Geography', 'Film, TV & Music', 'Literature & Arts', 'Sports & Games', 'Technology & AI', 'Nature & Animals', 'Food, Travel & Culture'];
		var selectVal = presetTopics.indexOf(topicVal) !== -1 ? topicVal : 'custom';
		var topicSelectIds = ['introTopicSelect', 'hostTopicSelect'];
		for (var ti = 0; ti < topicSelectIds.length; ti++) {
			var tel = document.getElementById(topicSelectIds[ti]);
			if (tel && tel.value !== selectVal) tel.value = selectVal;
		}
		var customIds = ['introCustomTopicInput', 'hostCustomTopicInput'];
		for (var ci = 0; ci < customIds.length; ci++) {
			var cel = document.getElementById(customIds[ci]);
			if (cel) {
				cel.style.display = (selectVal === 'custom') ? 'block' : 'none';
				if (document.activeElement !== cel && selectVal === 'custom') {
					cel.value = topicVal;
				}
			}
		}
		var packBtns = document.querySelectorAll('.welcome-pack-btn');
		for (var pi = 0; pi < packBtns.length; pi++) {
			var pTopic = packBtns[pi].getAttribute('data-topic') || 'all';
			packBtns[pi].classList.toggle('is-active', pTopic === topicVal);
			packBtns[pi].setAttribute('aria-pressed', pTopic === topicVal ? 'true' : 'false');
		}
		var t1 = String(gameVariables._userFirstTierTimer || gameVariables.FirstTierTimer || 3);
		var t2 = String(gameVariables._userSecondTierTimer || gameVariables.SecondTierTimer || 4);
		var elT1 = document.getElementById('hostTier1TimerSelect');
		if (elT1 && elT1.value !== t1) elT1.value = t1;
		var elT2 = document.getElementById('hostTier2TimerSelect');
		if (elT2 && elT2.value !== t2) elT2.value = t2;

		var elRev = document.getElementById('hostRevealModeSelect');
		if (elRev) elRev.value = gameVariables.RevealAllAnswersBeforeStartingTimer ? 'all' : 'sequential';

		var elFastCb = document.getElementById('hostClassicFastModeToggle');
		if (elFastCb) elFastCb.checked = !!gameVariables.ClassicFastMode;
		var elAutoCb = document.getElementById('hostClassicAutoPlayToggle');
		if (elAutoCb) elAutoCb.checked = !!gameVariables.ClassicAutoPlay;
		var hudFastBtn = document.getElementById('btnHudFastMode');
		if (hudFastBtn) {
			hudFastBtn.classList.toggle('is-active', !!gameVariables.ClassicFastMode);
			hudFastBtn.setAttribute('aria-pressed', gameVariables.ClassicFastMode ? 'true' : 'false');
			hudFastBtn.textContent = gameVariables.ClassicFastMode ? 'Fast: On' : 'Fast';
		}
		var hudAutoBtn = document.getElementById('btnHudAutoPlay');
		if (hudAutoBtn) {
			hudAutoBtn.classList.toggle('is-active', !!gameVariables.ClassicAutoPlay);
			hudAutoBtn.setAttribute('aria-pressed', gameVariables.ClassicAutoPlay ? 'true' : 'false');
			hudAutoBtn.textContent = gameVariables.ClassicAutoPlay ? 'Auto: On' : 'Auto';
		}

		var elTimerVis = document.getElementById('hostTimerDisplayToggle');
		if (elTimerVis) elTimerVis.checked = !!gameVariables.displaySecondsAndTimerBar;

		var elTimeUp = document.getElementById('hostTimeUpPenaltySelect');
		if (elTimeUp) elTimeUp.value = gameVariables.ReduceAmountAfterTimeUp ? 'safety' : 'previous';

		var elScale = document.getElementById('hostStageScaleSelect');
		if (elScale) elScale.value = String(gameVariables.StageFitScale || 1.0);

		var elAud = document.getElementById('hostAudienceAudioToggle');
		var audEnabled = (gameVariables.AudienceReactionsEnabled !== false);
		if (elAud) elAud.checked = audEnabled;
		var hcpAudBtn = document.getElementById('hcpAudienceToggleBtn');
		if (hcpAudBtn) {
			hcpAudBtn.classList.toggle('is-audio-on', audEnabled);
			hcpAudBtn.setAttribute('aria-pressed', audEnabled ? 'true' : 'false');
			var audSpan = hcpAudBtn.querySelector('.btn-text');
			if (audSpan) audSpan.textContent = audEnabled ? 'Audience: On' : 'Audience: Off';
		}
		var elPerf = document.getElementById('hostPerfModeSelect');
		if (elPerf && elPerf.value !== (_perfSetting || 'auto')) elPerf.value = (_perfSetting || 'auto');

		var vol = (window.MillionaireFeatures && typeof window.MillionaireFeatures.masterVolume === 'number')
			? window.MillionaireFeatures.masterVolume
			: 0.85;
		var pct = Math.round(vol * 100) + '%';
		var sliderIds = ['remixMasterVolume', 'hostVolumeSlider', 'hcpLiveVolumeSlider', 'introVolumeSlider'];
		for (var s = 0; s < sliderIds.length; s++) {
			var sl = document.getElementById(sliderIds[s]);
			if (sl && parseFloat(sl.value) !== vol) sl.value = String(vol);
		}
		var labelIds = ['volumeDisplayVal', 'hostVolumeVal', 'hcpLiveVolumeVal', 'introVolumeVal'];
		for (var l = 0; l < labelIds.length; l++) {
			var lb = document.getElementById(labelIds[l]);
			if (lb) lb.textContent = pct;
		}

		var fn = document.getElementById('hostContestantFirst');
		if (fn && document.activeElement !== fn) fn.value = gameVariables.ContestantFirstName || '';
		var ln = document.getElementById('hostContestantLast');
		if (ln && document.activeElement !== ln) ln.value = gameVariables.ContestantLastName || '';
		var loc = document.getElementById('hostContestantLoc');
		if (loc && document.activeElement !== loc) loc.value = gameVariables.ContestantLocation || '';
		var introName = document.getElementById('introContestantNameInput');
		if (introName && document.activeElement !== introName) {
			var fullName = ((gameVariables.ContestantFirstName || '') + ' ' + (gameVariables.ContestantLastName || '')).trim();
			introName.value = (fullName && fullName !== 'Contestant Name') ? fullName : '';
		}
		var introLoc = document.getElementById('introContestantLocInput');
		if (introLoc && document.activeElement !== introLoc) {
			var curLoc = (gameVariables.ContestantLocation || '').trim();
			introLoc.value = (curLoc && curLoc !== 'Location') ? curLoc : '';
		}

		var diffBadge = document.getElementById('hostDifficultyBadge');
		if (diffBadge) {
			var mapLabel = { progressive: 'Progressive', easy: 'Easy', medium: 'Medium', hard: 'Hard' };
			diffBadge.textContent = mapLabel[diff] || 'Progressive';
			diffBadge.setAttribute('data-diff', diff);
		}

		var muted = !!window.isGameMuted;
		var hcpMuteBtn = document.getElementById('hcpMuteToggleBtn');
		if (hcpMuteBtn) {
			hcpMuteBtn.classList.toggle('is-muted', muted);
			hcpMuteBtn.classList.toggle('is-audio-on', !muted);
			hcpMuteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
			var muteSpan = hcpMuteBtn.querySelector('.btn-text');
			if (muteSpan) muteSpan.textContent = muted ? 'Muted' : 'Sound: On';
		}
		var hostMuteCb = document.getElementById('hostMuteAudioToggle');
		if (hostMuteCb) hostMuteCb.checked = muted;

		var introMuteBtn = document.getElementById('introMuteBtn');
		if (introMuteBtn) {
			introMuteBtn.textContent = muted ? 'Muted' : 'Sound On';
			introMuteBtn.classList.toggle('is-muted', muted);
		}

		// Sync Neon Color Theme Selector in Studio Settings
		var activeNeonId = String(gameVariables.NeonLightingTheme || 'auto').toLowerCase();
		var nLeft = String(gameVariables.NeonLeftColor || '#ff00e5');
		var nRight = String(gameVariables.NeonRightColor || '#00f5ff');
		var nAccent = String(gameVariables.NeonAccentColor || '#c084fc');
		var neonBtns = document.querySelectorAll('#hostNeonPaletteGrid .hcp-neon-swatch');
		for (var ni = 0; ni < neonBtns.length; ni++) {
			var bId = neonBtns[ni].getAttribute('data-neon-id');
			var isSel = (bId === activeNeonId);
			neonBtns[ni].classList.toggle('is-active', isSel);
			neonBtns[ni].setAttribute('aria-pressed', isSel ? 'true' : 'false');
		}
		var elNLeft = document.getElementById('hostNeonLeftPicker');
		if (elNLeft && elNLeft.value.toLowerCase() !== nLeft.toLowerCase()) elNLeft.value = nLeft;
		var elNRight = document.getElementById('hostNeonRightPicker');
		if (elNRight && elNRight.value.toLowerCase() !== nRight.toLowerCase()) elNRight.value = nRight;
		var elNAccent = document.getElementById('hostNeonAccentPicker');
		if (elNAccent && elNAccent.value.toLowerCase() !== nAccent.toLowerCase()) elNAccent.value = nAccent;
		var elNLeftHex = document.getElementById('hostNeonLeftHex');
		if (elNLeftHex) elNLeftHex.textContent = nLeft.toUpperCase();
		var elNRightHex = document.getElementById('hostNeonRightHex');
		if (elNRightHex) elNRightHex.textContent = nRight.toUpperCase();
		var elNAccentHex = document.getElementById('hostNeonAccentHex');
		if (elNAccentHex) elNAccentHex.textContent = nAccent.toUpperCase();
		var elNLabel = document.getElementById('hostNeonActiveLabel');
		if (elNLabel) {
			var nResolved = (activeNeonId !== 'auto' && typeof window.resolveNeonThemePair === 'function')
				? window.resolveNeonThemePair(activeNeonId, { leftColor: nLeft, rightColor: nRight, accentColor: nAccent })
				: null;
			elNLabel.textContent = nResolved ? nResolved.label : 'Auto (Mode Colors)';
		}
		var elNPreview = document.getElementById('hostNeonActivePreview');
		if (elNPreview) {
			var pResolved = (activeNeonId !== 'auto' && typeof window.resolveNeonThemePair === 'function')
				? window.resolveNeonThemePair(activeNeonId, { leftColor: nLeft, rightColor: nRight, accentColor: nAccent })
				: null;
			elNPreview.style.background = pResolved
				? ('linear-gradient(90deg, ' + pResolved.leftColor + ' 0%, ' + pResolved.accentColor + ' 50%, ' + pResolved.rightColor + ' 100%)')
				: 'linear-gradient(90deg, #2563eb 0%, #22d3ee 50%, #fbbf24 100%)';
		}
		var elNCustomRow = document.getElementById('hostNeonCustomPickers');
		if (elNCustomRow) {
			elNCustomRow.classList.toggle('is-custom-active', activeNeonId === 'custom');
		}
	};

	window.applyStudioContestantDetails = function() {
		var first = String(gameVariables.ContestantFirstName || 'Contestant').trim() || 'Contestant';
		var last = String(gameVariables.ContestantLastName || '').trim();
		var loc = String(gameVariables.ContestantLocation || 'Location').trim() || 'Location';
		var full = (first + (last ? (' ' + last) : '')).trim();
		if (typeof $ !== 'undefined') {
			$('.contestantNameAndLocationDiv .contestantNameP').text(full);
			$('.contestantNameAndLocationDiv .contestantLocationP').text(loc);
			$('.millionaireWinnerNameDiv').text(full);
		}
	};

	window.applyStudioSettings = function(opts) {
		var saved = readStoredSettings();
		var diffVal = String(saved.difficultyFilter || 'progressive').toLowerCase();
		if (diffVal !== 'easy' && diffVal !== 'medium' && diffVal !== 'hard' && diffVal !== 'expert') diffVal = 'progressive';

		gameVariables.QuestionDifficultyFilter = diffVal;
		gameVariables.QuestionTopicFilter = String(saved.topicFilter || 'all').trim().slice(0, 60) || 'all';
		var t1 = Math.min(5, Math.max(1, parseInt(saved.firstTierTimer, 10) || 3));
		var t2 = Math.min(5, Math.max(1, parseInt(saved.secondTierTimer, 10) || 4));
		gameVariables._userFirstTierTimer = t1;
		gameVariables._userSecondTierTimer = t2;
		if (!gameVariables.IsTenQuestionFormat) {
			gameVariables.FirstTierTimer = t1;
			gameVariables.SecondTierTimer = t2;
		}
		gameVariables.RevealAllAnswersBeforeStartingTimer = (saved.revealAllBeforeTimer !== false);
		gameVariables.ClassicFastMode = !!saved.classicFastMode;
		gameVariables.ClassicAutoPlay = !!saved.classicAutoPlay;
		gameVariables.displaySecondsAndTimerBar = (saved.showTimerDigits !== false);
		gameVariables.ReduceAmountAfterTimeUp = !!saved.reduceAmountAfterTimeUp;
		gameVariables.StageFitScale = [1, 0.94, 0.88].indexOf(Number(saved.stageFitScale)) !== -1 ? Number(saved.stageFitScale) : 1.0;
		gameVariables.AudienceReactionsEnabled = (saved.audienceReactionsEnabled !== false);
		gameVariables.NeonLightingTheme = String(saved.neonTheme || 'auto').toLowerCase();
		gameVariables.NeonLeftColor = /^#[0-9a-fA-F]{6}$/.test(String(saved.neonLeftColor || '')) ? saved.neonLeftColor : '#ff00e5';
		gameVariables.NeonRightColor = /^#[0-9a-fA-F]{6}$/.test(String(saved.neonRightColor || '')) ? saved.neonRightColor : '#00f5ff';
		gameVariables.NeonAccentColor = /^#[0-9a-fA-F]{6}$/.test(String(saved.neonAccentColor || '')) ? saved.neonAccentColor : '#c084fc';
		window.__neonLightingTheme = {
			id: gameVariables.NeonLightingTheme,
			leftColor: gameVariables.NeonLeftColor,
			rightColor: gameVariables.NeonRightColor,
			accentColor: gameVariables.NeonAccentColor
		};
		_perfSetting = normalizePerfSetting(saved.perfMode || readInitialPerfSetting());
		try {
			if (window.localStorage) window.localStorage.setItem(PERF_STORAGE_KEY, _perfSetting);
		} catch (e) {}
		applyPerfModeToDOM();
		gameVariables.ContestantFirstName = saved.firstName || 'Contestant';
		gameVariables.ContestantLastName = saved.lastName !== undefined ? saved.lastName : 'Name';
		gameVariables.ContestantLocation = saved.location || 'Location';

		var timerBaseEl = typeof document !== 'undefined' ? document.querySelector('.timerBaseDiv') : null;
		if (timerBaseEl) {
			timerBaseEl.style.opacity = gameVariables.displaySecondsAndTimerBar ? '1' : '0';
		}

		if (window.MillionaireFeatures && typeof saved.masterVolume === 'number') {
			window.MillionaireFeatures.masterVolume = Math.max(0, Math.min(1, saved.masterVolume));
		}
		if (typeof window.applyMuteToAllAudio === 'function') {
			window.applyMuteToAllAudio(!!saved.isMuted);
			var btnMute = document.getElementById('btnQuickMute');
			if (btnMute) {
				btnMute.setAttribute('aria-pressed', window.isGameMuted ? 'true' : 'false');
				btnMute.classList.toggle('is-muted', !!window.isGameMuted);
				btnMute.innerHTML = window.isGameMuted ? '<span>Muted</span>' : '<span>Sound</span>';
			}
		}
		window.applyStudioContestantDetails();
		if (typeof window.fitStageToViewport === 'function') {
			window.fitStageToViewport();
		}
		if (typeof window.setNeonColorTheme === 'function') {
			window.setNeonColorTheme(
				gameVariables.NeonLightingTheme,
				{
					leftColor: gameVariables.NeonLeftColor,
					rightColor: gameVariables.NeonRightColor,
					accentColor: gameVariables.NeonAccentColor
				},
				{ skipSettingsSync: true, skipUISync: true, silent: true }
			);
		}
		window.syncStudioSettingsUI();
		if (typeof window.updateSoloHotSeatHud === 'function') {
			window.updateSoloHotSeatHud();
		}
		if (!(opts && opts.silent) && typeof window.showToastNotification === 'function') {
			window.showToastNotification('🎛️ Studio preferences applied.');
		}
	};

	window.updateStudioSetting = function(key, value, opts) {
		var silent = !!(opts && opts.silent);
		if (key === 'difficultyFilter') {
			var normalized = String(value || 'progressive').toLowerCase();
			if (normalized !== 'easy' && normalized !== 'medium' && normalized !== 'hard' && normalized !== 'expert') normalized = 'progressive';
			gameVariables.QuestionDifficultyFilter = normalized;
			if (!silent && typeof showToastNotification === 'function') {
				var labelMap = { progressive: 'Progressive', easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };
				showToastNotification('Difficulty set to ' + (labelMap[normalized] || normalized) + ' — applies next game.');
			}
		} else if (key === 'topicFilter') {
			var cleanTopic = String(value || 'all').trim().slice(0, 60);
			if (cleanTopic === 'custom') {
				cleanTopic = 'Space Exploration';
			}
			gameVariables.QuestionTopicFilter = cleanTopic || 'all';
			if (!silent && typeof showToastNotification === 'function') {
				var tLabel = gameVariables.QuestionTopicFilter === 'all' ? 'All Topics (Mix)' : gameVariables.QuestionTopicFilter;
				showToastNotification('📚 Quiz Topic set to ' + tLabel + ' — applies on next New Game / Mode Launch.');
			}
		} else if (key === 'firstTierTimer') {
			var t1 = Math.min(5, Math.max(1, parseInt(value, 10) || 3));
			gameVariables._userFirstTierTimer = t1;
			if (!gameVariables.IsTenQuestionFormat) gameVariables.FirstTierTimer = t1;
		} else if (key === 'secondTierTimer') {
			var t2 = Math.min(5, Math.max(1, parseInt(value, 10) || 4));
			gameVariables._userSecondTierTimer = t2;
			if (!gameVariables.IsTenQuestionFormat) gameVariables.SecondTierTimer = t2;
		} else if (key === 'revealAllBeforeTimer') {
			gameVariables.RevealAllAnswersBeforeStartingTimer = (value === true || value === 'true' || value === 'all');
		} else if (key === 'classicFastMode') {
			gameVariables.ClassicFastMode = (value === true || value === 'true');
			if (gameVariables.ClassicFastMode) {
				gameVariables.RevealAllAnswersBeforeStartingTimer = true;
			}
			if (!silent && typeof showToastNotification === 'function') {
				showToastNotification(gameVariables.ClassicFastMode ? 'Fast Mode ON — brisk animations and instant option reveal.' : 'Fast Mode OFF — classic broadcast pacing restored.');
			}
		} else if (key === 'classicAutoPlay') {
			gameVariables.ClassicAutoPlay = (value === true || value === 'true');
			if (!gameVariables.ClassicAutoPlay && typeof window.clearSoloAutoAdvance === 'function') {
				window.clearSoloAutoAdvance();
			}
			if (!silent && typeof showToastNotification === 'function') {
				showToastNotification(gameVariables.ClassicAutoPlay ? 'Auto-Play ON — questions and win straps advance smoothly.' : 'Auto-Play OFF — manual host stepping restored.');
			}
		} else if (key === 'showTimerDigits') {
			gameVariables.displaySecondsAndTimerBar = !!value;
			var tb = document.querySelector('.timerBaseDiv');
			if (tb) tb.style.opacity = gameVariables.displaySecondsAndTimerBar ? '1' : '0';
		} else if (key === 'reduceAmountAfterTimeUp') {
			gameVariables.ReduceAmountAfterTimeUp = (value === true || value === 'true' || value === 'safety');
		} else if (key === 'stageFitScale') {
			var sc = parseFloat(value);
			gameVariables.StageFitScale = [1, 0.94, 0.88].indexOf(sc) !== -1 ? sc : 1.0;
			if (typeof window.fitStageToViewport === 'function') window.fitStageToViewport();
		} else if (key === 'audienceReactionsEnabled') {
			gameVariables.AudienceReactionsEnabled = (value === true || value === 'true');
			if (window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function') {
				window.AudienceAudio.syncMuteAndVolume();
			}
		} else if (key === 'perfMode') {
			if (window.StudioPerformance && typeof window.StudioPerformance.setMode === 'function') {
				window.StudioPerformance.setMode(value, silent);
			}
			return;
		} else if (key === 'neonTheme') {
			var nId = String(value || 'auto').toLowerCase();
			gameVariables.NeonLightingTheme = nId;
			if (typeof window.setNeonColorTheme === 'function') {
				window.setNeonColorTheme(nId, {
					leftColor: gameVariables.NeonLeftColor,
					rightColor: gameVariables.NeonRightColor,
					accentColor: gameVariables.NeonAccentColor
				}, { silent: silent, skipSettingsSync: true, skipUISync: true });
			}
		} else if (key === 'neonLeftColor' || key === 'neonRightColor' || key === 'neonAccentColor') {
			var hex = String(value || '').trim();
			if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
				if (key === 'neonLeftColor') gameVariables.NeonLeftColor = hex;
				if (key === 'neonRightColor') gameVariables.NeonRightColor = hex;
				if (key === 'neonAccentColor') gameVariables.NeonAccentColor = hex;
				gameVariables.NeonLightingTheme = 'custom';
				if (typeof window.setNeonColorTheme === 'function') {
					window.setNeonColorTheme('custom', {
						leftColor: gameVariables.NeonLeftColor,
						rightColor: gameVariables.NeonRightColor,
						accentColor: gameVariables.NeonAccentColor
					}, { instant: true, silent: true, skipSettingsSync: true, skipUISync: true });
				}
			}
		} else if (key === 'firstName') {
			gameVariables.ContestantFirstName = String(value || '').trim() || 'Contestant';
			window.applyStudioContestantDetails();
		} else if (key === 'lastName') {
			gameVariables.ContestantLastName = String(value || '').trim();
			window.applyStudioContestantDetails();
		} else if (key === 'location') {
			gameVariables.ContestantLocation = String(value || '').trim() || 'Location';
			window.applyStudioContestantDetails();
		} else if (key === 'fullName') {
			var parts = String(value || '').trim().split(/\s+/);
			if (!parts[0]) {
				gameVariables.ContestantFirstName = 'Contestant';
				gameVariables.ContestantLastName = 'Name';
			} else if (parts.length === 1) {
				gameVariables.ContestantFirstName = parts[0];
				gameVariables.ContestantLastName = '';
			} else {
				gameVariables.ContestantFirstName = parts[0];
				gameVariables.ContestantLastName = parts.slice(1).join(' ');
			}
			window.applyStudioContestantDetails();
		}
		window.saveStudioSettings();
		window.syncStudioSettingsUI();
	};

	window.resetStudioSettings = function() {
		try {
			if (window.localStorage) {
				window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_STUDIO_SETTINGS));
				window.localStorage.setItem(PERF_STORAGE_KEY, 'auto');
			}
		} catch (e) {}
		_perfSetting = 'auto';
		applyPerfModeToDOM();
		window.__customStudioLightIndex = -1;
		window.applyStudioSettings({ silent: true });
		if (typeof window.setRemixMasterVolume === 'function') {
			window.setRemixMasterVolume(DEFAULT_STUDIO_SETTINGS.masterVolume);
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('↺ Studio settings restored to broadcast defaults.');
		}
	};

})(window.GameVariables = window.GameVariables || {});








