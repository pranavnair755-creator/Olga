/**
 * SuperQuestionControl.js
 *
 * Solo Mode:
 * 1. "Super Question" mini-game after Question 5 (typed answer, no options).
 * 2. "Double Money / 2x Superpower (Dugnaastra)" mechanic usable once across Q6–Q10.
 */

(function () {
	'use strict';

	var SUPER_QUESTIONS = [
		{
			category: 'Holiday Classics',
			question: 'In the song "The Twelve Days of Christmas", how many golden rings are given on the fifth day?',
			answer: '5',
			aliases: ['5', 'five'],
			hint: 'Matches the day number.'
		},
		{
			category: 'Astronomy',
			question: 'Which planet is known as the Morning Star and Evening Star because it shines brightest after the Sun and Moon?',
			answer: 'Venus',
			aliases: ['venus'],
			hint: 'Second planet from the Sun.'
		},
		{
			category: 'Winter Geography',
			question: 'Which country is home to Lapland’s town of Rovaniemi on the Arctic Circle?',
			answer: 'Finland',
			aliases: ['finland'],
			hint: 'Its capital is Helsinki.'
		},
		{
			category: 'Chemistry',
			question: 'What is the chemical symbol for Silver on the periodic table?',
			answer: 'Ag',
			aliases: ['ag'],
			hint: 'From the Latin word argentum.'
		},
		{
			category: 'Literature',
			question: 'What is the first name of Ebenezer Scrooge’s loyal, underpaid clerk in "A Christmas Carol"?',
			answer: 'Bob',
			aliases: ['bob', 'bob cratchit', 'robert'],
			hint: 'Father of Tiny Tim.'
		},
		{
			category: 'Biology',
			question: 'What is the largest internal organ in the human body?',
			answer: 'Liver',
			aliases: ['liver', 'the liver'],
			hint: 'Produces bile and filters blood.'
		},
		{
			category: 'World Capitals',
			question: 'What is the capital city of Austria, famous for its Christmas markets and classical concerts?',
			answer: 'Vienna',
			aliases: ['vienna', 'wien'],
			hint: 'Located along the Danube River.'
		},
		{
			category: 'Physics',
			question: 'What SI unit is used to measure electrical current?',
			answer: 'Ampere',
			aliases: ['ampere', 'amperes', 'amp', 'amps', 'a'],
			hint: 'Named after French physicist André-Marie Ampère.'
		},
		{
			category: 'Cinema',
			question: 'What is the first name of the young boy accidentally left behind when his family flies to Paris in "Home Alone"?',
			answer: 'Kevin',
			aliases: ['kevin', 'kevin mccallister'],
			hint: 'Played by Macaulay Culkin.'
		},
		{
			category: 'Geography',
			question: 'Which ocean is the deepest on Earth and contains the Mariana Trench?',
			answer: 'Pacific Ocean',
			aliases: ['pacific', 'pacific ocean', 'the pacific'],
			hint: 'Covers roughly one-third of Earth’s surface.'
		},
		{
			category: 'Music',
			question: 'Which instrument family does the oboe belong to in a symphony orchestra?',
			answer: 'Woodwind',
			aliases: ['woodwind', 'woodwinds'],
			hint: 'Uses a double reed.'
		},
		{
			category: 'Mathematics',
			question: 'What is the smallest prime number?',
			answer: '2',
			aliases: ['2', 'two'],
			hint: 'It is also the only even prime.'
		},
		{
			category: 'History',
			question: 'In which city was the Declaration of Independence adopted on July 4, 1776?',
			answer: 'Philadelphia',
			aliases: ['philadelphia', 'philly'],
			hint: 'Largest city in Pennsylvania.'
		},
		{
			category: 'Culinary Arts',
			question: 'Which warm brown spice comes from the dried inner bark of Cinnamomum trees and flavors winter cider?',
			answer: 'Cinnamon',
			aliases: ['cinnamon'],
			hint: 'Sold both ground and in curled sticks.'
		},
		{
			category: 'Space Exploration',
			question: 'What is the name of the NASA rover that landed on Mars inside Jezero Crater in February 2021?',
			answer: 'Perseverance',
			aliases: ['perseverance', 'percy'],
			hint: 'Carried the Ingenuity helicopter.'
		},
		{
			category: 'Mythology',
			question: 'In Norse mythology, what is the name of Thor’s enchanted hammer?',
			answer: 'Mjolnir',
			aliases: ['mjolnir', 'mjölnir'],
			hint: 'Forged by dwarven smiths.'
		},
		{
			category: 'Sports',
			question: 'In bowling, what is the maximum possible score in a standard ten-frame game?',
			answer: '300',
			aliases: ['300', 'three hundred'],
			hint: 'Twelve consecutive strikes.'
		},
		{
			category: 'Indian Heritage',
			question: 'Which Jaipur palace is famously known as the "Palace of Winds" for its 953 jharokha lattice windows?',
			answer: 'Hawa Mahal',
			aliases: ['hawa mahal', 'the hawa mahal'],
			hint: 'Built of red and pink sandstone in 1799.'
		},
		{
			category: 'Nature',
			question: 'Which nocturnal bird can rotate its head up to 270 degrees without breaking blood vessels?',
			answer: 'Owl',
			aliases: ['owl', 'owls'],
			hint: 'Known for silent flight feathers.'
		},
		{
			category: 'Technology',
			question: 'What three-letter abbreviation refers to the central silicon chip that executes instructions in a computer?',
			answer: 'CPU',
			aliases: ['cpu', 'central processing unit'],
			hint: 'Stands for Central Processing Unit.'
		},
		{
			category: 'World Landmarks',
			question: 'In which country does the ancient pink-stone city of Petra sit carved into desert cliffs?',
			answer: 'Jordan',
			aliases: ['jordan'],
			hint: 'Built by the Nabataeans.'
		},
		{
			category: 'Holiday Folklore',
			question: 'What jolly animated snowman in a classic Christmas song comes to life after an old silk hat is placed on his head?',
			answer: 'Frosty',
			aliases: ['frosty', 'frosty the snowman'],
			hint: 'Had a corncob pipe and a button nose.'
		},
		{
			category: 'Chemistry',
			question: 'Which gas is used in bright reddish-orange glowing shop signs and has atomic number 10?',
			answer: 'Neon',
			aliases: ['neon', 'ne'],
			hint: 'A noble gas.'
		},
		{
			category: 'Geography',
			question: 'Which South American country is home to both the Amazon River’s mouth and the city of Rio de Janeiro?',
			answer: 'Brazil',
			aliases: ['brazil'],
			hint: 'Largest nation in South America.'
		},
		{
			category: 'Literature',
			question: 'Which author wrote the wintery fantasy classic "The Lion, the Witch and the Wardrobe"?',
			answer: 'C. S. Lewis',
			aliases: ['cs lewis', 'c s lewis', 'c. s. lewis', 'clive staples lewis', 'lewis'],
			hint: 'First published in The Chronicles of Narnia.'
		},
		{
			category: 'Human Body',
			question: 'How many chambers are in a healthy human heart?',
			answer: '4',
			aliases: ['4', 'four'],
			hint: 'Two atria and two ventricles.'
		},
		{
			category: 'Currencies',
			question: 'What is the official currency of Japan?',
			answer: 'Yen',
			aliases: ['yen', 'japanese yen', 'jpy'],
			hint: 'Symbolized as ¥.'
		},
		{
			category: 'Winter Science',
			question: 'On the Celsius temperature scale, at what degree does pure water freeze at standard atmospheric pressure?',
			answer: '0',
			aliases: ['0', 'zero'],
			hint: 'Matches the lower anchor of Celsius.'
		},
		{
			category: 'Arts & Culture',
			question: 'Which Dutch artist painted "Girl with a Pearl Earring" around 1665?',
			answer: 'Johannes Vermeer',
			aliases: ['vermeer', 'johannes vermeer', 'jan vermeer'],
			hint: 'Dutch Golden Age painter from Delft.'
		},
		{
			category: 'Games',
			question: 'In a standard deck of playing cards (excluding jokers), how many total cards are there?',
			answer: '52',
			aliases: ['52', 'fifty two', 'fifty-two'],
			hint: 'Four suits of thirteen cards each.'
		},
		{
			category: 'Geography',
			question: 'Which European strait separates Great Britain from northern France at its narrowest crossing?',
			answer: 'Strait of Dover',
			aliases: ['dover', 'strait of dover', 'english channel'],
			hint: 'Beneath which the Channel Tunnel runs.'
		},
		{
			category: 'Astronomy',
			question: 'Which galaxy is the nearest major spiral galaxy to our own Milky Way?',
			answer: 'Andromeda',
			aliases: ['andromeda', 'andromeda galaxy', 'm31'],
			hint: 'Cataloged as Messier 31.'
		}
	];

	var NUMBER_WORDS = {
		'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
		'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9',
		'ten': '10', 'eleven': '11', 'twelve': '12', 'thirteen': '13',
		'fourteen': '14', 'fifteen': '15', 'sixteen': '16', 'seventeen': '17',
		'eighteen': '18', 'nineteen': '19', 'twenty': '20', 'twenty six': '26',
		'thirty': '30', 'forty': '40', 'fifty': '50', 'sixty': '60', 'seventy': '70',
		'eighty': '80', 'ninety': '90', 'hundred': '100', 'one hundred': '100',
		'two hundred six': '206', 'two hundred twenty five': '225'
	};

	var activeSuperQuestion = null;
	var lastSuperQuestionIndex = -1;
	var superQuestionResultState = null; // null | 'correct' | 'wrong'
	var superQuestionStage = 'lights_down'; // 'lights_down' | 'question' | 'typing' | 'locked' | 'revealed'
	var lockedRawAnswer = '';
	var superQuestionBlinkTimeout = null;
	var superQuestionBedTimeout = null;
	var sqTpmSparkleRafId = null;
	var sqTpmSparkleDelayTimeout = null;
	var superpowerPromptShowing = false;
	var superpowerPromptDismissedOnQuestion = false;
	var superpowerPromptActiveTimeout = null;

	function formatDollars(amount) {
		var val = Number(amount) || 0;
		var prefix = (window.GameVariables && window.GameVariables.NumberPrefix) ? window.GameVariables.NumberPrefix : '$';
		if (val >= 1000000 && (val % 1000000 === 0)) {
			return (val === 1000000) ? '$1 MILLION' : (prefix + new Intl.NumberFormat('en-US').format(val));
		}
		return prefix + new Intl.NumberFormat('en-US').format(val);
	}

	function normalizeAnswerString(raw) {
		var s = String(raw || '').toLowerCase().trim();
		s = s.replace(/[’'`"]/g, '');
		s = s.replace(/[$€£¥,%°]/g, ' ');
		s = s.replace(/[-_.,!?;:()\/\\]+/g, ' ');
		s = s.replace(/\s+/g, ' ').trim();
		s = s.replace(/^(the|a|an)\s+/i, '').trim();
		if (NUMBER_WORDS[s] !== undefined) {
			s = NUMBER_WORDS[s];
		}
		return s;
	}

	function levenshtein(a, b) {
		var m = a.length;
		var n = b.length;
		if (m === 0) return n;
		if (n === 0) return m;
		var dp = [];
		for (var i = 0; i <= m; i++) {
			dp[i] = [i];
		}
		for (var j = 0; j <= n; j++) {
			dp[0][j] = j;
		}
		for (var r = 1; r <= m; r++) {
			for (var c = 1; c <= n; c++) {
				var cost = a.charAt(r - 1) === b.charAt(c - 1) ? 0 : 1;
				dp[r][c] = Math.min(
					dp[r - 1][c] + 1,
					dp[r][c - 1] + 1,
					dp[r - 1][c - 1] + cost
				);
			}
		}
		return dp[m][n];
	}

	window.checkSuperQuestionAnswer = function (userInput, questionObj) {
		var targetObj = questionObj || activeSuperQuestion;
		if (!targetObj) return false;
		var normalizedInput = normalizeAnswerString(userInput);
		if (!normalizedInput) return false;

		var candidates = [targetObj.answer].concat(Array.isArray(targetObj.aliases) ? targetObj.aliases : []);
		for (var i = 0; i < candidates.length; i++) {
			var normCand = normalizeAnswerString(candidates[i]);
			if (!normCand) continue;
			if (normalizedInput === normCand) {
				return true;
			}
			// Allow small typos only on non-numeric words >= 5 characters
			if (!/^\d+$/.test(normCand) && !/^\d+$/.test(normalizedInput) && normCand.length >= 5) {
				var maxDist = normCand.length >= 9 ? 2 : 1;
				if (levenshtein(normalizedInput, normCand) <= maxDist) {
					return true;
				}
			}
		}
		return false;
	};

	window.isSoloStandardMode = function () {
		if (!window.GameVariables) return false;
		if (window.TournamentEngine && window.TournamentEngine.isActive) return false;
		if (window.RapidFireEngine && window.RapidFireEngine.isActive) return false;
		if (window.GauntletEngine && window.GauntletEngine.isActive) return false;
		if (window.GameVariables.IsTenQuestionFormat) return false;
		if (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) return false;
		return true;
	};

	function stopSqTpmSparkleBurst() {
		clearTimeout(sqTpmSparkleDelayTimeout);
		if (sqTpmSparkleRafId) {
			cancelAnimationFrame(sqTpmSparkleRafId);
			sqTpmSparkleRafId = null;
		}
		var canvas = document.getElementById('sqTpmSparkleCanvas');
		if (canvas) {
			var ctx = canvas.getContext('2d');
			if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
		}
	}

	function startSqTpmSparkleBurst() {
		stopSqTpmSparkleBurst();

		var canvas = document.getElementById('sqTpmSparkleCanvas');
		if (!canvas) return;
		if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		var ctx = canvas.getContext('2d');
		if (!ctx) return;

		var TOTAL_DURATION = 2150;
		var PARTICLE_COUNT = 180;
		var COLORS = [
			{ r: 255, g: 255, b: 255 }, // Pure brilliant white-gold
			{ r: 254, g: 249, b: 195 }, // Champagne gold shimmer
			{ r: 254, g: 240, b: 138 }, // Bright sunlit gold
			{ r: 253, g: 224, b: 71 },  // Warm broadcast gold
			{ r: 250, g: 204, b: 21 }   // Radiant gold
		];

		var particles = [];
		for (var i = 0; i < PARTICLE_COUNT; i++) {
			var dir = (i % 2 === 0) ? -1 : 1; // Spread symmetrically from center (960) outward to left & right at the same time
			var spawnDelay = Math.random() * 200;
			var life = 1350 + Math.random() * (TOTAL_DURATION - 1350 - spawnDelay);
			var color = COLORS[Math.floor(Math.random() * COLORS.length)];

			particles.push({
				dir: dir,
				x: 960 + dir * (4 + Math.random() * 38),
				y: 72.5 + (Math.random() - 0.5) * 78,
				vx: dir * (420 + Math.pow(Math.random(), 0.78) * 720),
				vy: (Math.random() - 0.5) * 40,
				isStar: (i % 5 < 2),
				arm: 4.5 + Math.random() * 4.5,
				size: 1.15 + Math.random() * 1.25,
				streakLen: 6 + Math.random() * 11,
				twinkleFreq: 4 + Math.random() * 5,
				phase: Math.random() * Math.PI * 2,
				delay: spawnDelay,
				life: life,
				color: color
			});
		}

		var startTime = null;
		var lastTime = null;

		function frame(ts) {
			if (!startTime) {
				startTime = ts;
				lastTime = ts;
			}
			var elapsed = ts - startTime;
			var dt = Math.min(0.05, (ts - lastTime) / 1000);
			lastTime = ts;

			ctx.clearRect(0, 0, 1920, 145);
			ctx.globalCompositeOperation = 'lighter';

			var drag = Math.exp(-0.95 * dt);
			var anyAlive = false;

			for (var i = 0; i < particles.length; i++) {
				var p = particles[i];
				var age = elapsed - p.delay;
				if (age < 0) {
					anyAlive = true;
					continue;
				}
				if (age >= p.life) continue;

				anyAlive = true;
				p.x += p.vx * dt;
				p.y += p.vy * dt;
				p.vx *= drag;
				p.vy *= drag;

				if (p.y < 18) { p.y = 18; p.vy = Math.abs(p.vy) * 0.4; }
				if (p.y > 127) { p.y = 127; p.vy = -Math.abs(p.vy) * 0.4; }
				if (p.x < 130 || p.x > 1790) continue;

				var u = age / p.life;
				var env = (u < 0.1) ? (u / 0.1) : Math.pow(1 - (u - 0.1) / 0.9, 1.25);
				var shimmer = 0.8 + 0.2 * Math.sin((age / 1000) * p.twinkleFreq + p.phase);
				var alpha = Math.max(0, Math.min(1, env * shimmer));
				if (alpha <= 0.02) continue;

				if (p.isStar) {
					var armNow = p.arm * (0.82 + 0.18 * shimmer);
					ctx.save();
					ctx.translate(p.x, p.y);
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + alpha.toFixed(3) + ')';
					ctx.beginPath();
					ctx.moveTo(0, -armNow);
					ctx.quadraticCurveTo(armNow * 0.14, -armNow * 0.14, armNow, 0);
					ctx.quadraticCurveTo(armNow * 0.14, armNow * 0.14, 0, armNow);
					ctx.quadraticCurveTo(-armNow * 0.14, armNow * 0.14, -armNow, 0);
					ctx.quadraticCurveTo(-armNow * 0.14, -armNow * 0.14, 0, -armNow);
					ctx.closePath();
					ctx.fill();
					ctx.restore();

					ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha).toFixed(3) + ')';
					ctx.beginPath();
					ctx.arc(p.x, p.y, 1.15, 0, Math.PI * 2);
					ctx.fill();
				} else {
					var tailX = p.x - p.dir * p.streakLen * Math.min(1.15, Math.abs(p.vx) / 340);
					var grad = ctx.createLinearGradient(tailX, p.y, p.x, p.y);
					grad.addColorStop(0, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					grad.addColorStop(1, 'rgba(255,252,230,' + (alpha * 0.92).toFixed(3) + ')');
					ctx.strokeStyle = grad;
					ctx.lineWidth = p.size * 1.2;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(tailX, p.y);
					ctx.lineTo(p.x, p.y);
					ctx.stroke();

					ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha * 0.96).toFixed(3) + ')';
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
					ctx.fill();
				}
			}

			ctx.globalCompositeOperation = 'source-over';

			if (anyAlive && elapsed < TOTAL_DURATION + 120) {
				sqTpmSparkleRafId = requestAnimationFrame(frame);
			} else {
				ctx.clearRect(0, 0, 1920, 145);
				sqTpmSparkleRafId = null;
			}
		}

		sqTpmSparkleRafId = requestAnimationFrame(frame);
	}

	function slideInSuperpowerPromptStrap(mode, htmlText) {
		var $strap = $('#superpowerPromptSideStrap');
		if (!$strap.length) return;
		var $text = $('#superpowerPromptText');
		if ($text.length && htmlText) {
			$text.html(htmlText);
		}
		$strap.toggleClass('sp-prompt-active', mode === 'active');
		if (!superpowerPromptShowing || $strap.css('left') !== '0px') {
			superpowerPromptShowing = true;
			$strap.stop(true, false).transition({ perspective: 0, left: '0px' }, 400, 'ease-out');
			if (typeof window.triggerOneTimeStrapGlint === 'function') {
				window.triggerOneTimeStrapGlint('#superpowerPromptSideStrap');
			}
		}
	}

	function slideOutSuperpowerPromptStrap(immediate) {
		superpowerPromptShowing = false;
		var $strap = $('#superpowerPromptSideStrap');
		if (!$strap.length) return;
		$strap.removeClass('sp-prompt-active');
		if (immediate) {
			$strap.stop(true, true).transition({ perspective: 0, left: '-504px' }, 0);
		} else {
			$strap.stop(true, false).transition({ perspective: 0, left: '-504px' }, 380, 'ease-in');
		}
	}

	window.resetSuperpowerPromptForNewQuestion = function () {
		var gv = window.GameVariables || {};
		superpowerPromptDismissedOnQuestion = false;
		if (!gv.IsSuperpowerActiveOnQuestion) {
			clearTimeout(superpowerPromptActiveTimeout);
			superpowerPromptActiveTimeout = null;
			slideOutSuperpowerPromptStrap(true);
		}
	};

	window.dismissSuperpowerPromptStrap = function () {
		var gv = window.GameVariables || {};
		if (superpowerPromptShowing && !gv.IsSuperpowerActiveOnQuestion) {
			superpowerPromptDismissedOnQuestion = true;
			slideOutSuperpowerPromptStrap(false);
			return true;
		}
		return false;
	};

	window.resetSuperQuestionAndSuperpowerState = function () {
		if (!window.GameVariables) return;
		window.GameVariables.SuperQuestionCompleted = false;
		window.GameVariables.IsSuperQuestionOpen = false;
		window.GameVariables.IsSuperpowerUnlocked = false;
		window.GameVariables.IsSuperpowerActiveOnQuestion = false;
		window.GameVariables.IsSuperpowerConsumed = false;
		window.GameVariables.IsSuperpowerExpired = false;
		window.GameVariables.SuperpowerPendingBonus = 0;
		window.GameVariables.SuperpowerEarnedBonus = 0;
		window.GameVariables.SuperpowerEarnedOnLevel = 0;
		window.GameVariables.SuperpowerSavedTimerSeconds = 0;
		window.GameVariables.SuperpowerSavedTimerWasActive = false;
		activeSuperQuestion = null;
		superQuestionResultState = null;
		superQuestionStage = 'lights_down';
		lockedRawAnswer = '';
		superpowerPromptDismissedOnQuestion = false;
		clearTimeout(superQuestionBlinkTimeout);
		clearTimeout(superQuestionBedTimeout);
		clearTimeout(superpowerPromptActiveTimeout);
		superpowerPromptActiveTimeout = null;
		stopSqTpmSparkleBurst();
		slideOutSuperpowerPromptStrap(true);
		if (typeof window.clearWrongAnswerLighting === 'function') {
			window.clearWrongAnswerLighting();
		}
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting();
		}

		var $overlay = $('#superQuestionStageOverlay');
		if ($overlay.length) {
			$('#sqQuestionStrap').stop(true, false);
			$('#sqTpmInputStrap').stop(true, false);
			$overlay.find('.sq-tpm-green-fill').css('opacity', 0);
			$overlay.hide().removeClass('sq-state-locked sq-state-correct sq-state-wrong');
		}
		$('.stageContainerDiv').removeClass('superpower-gold-glint');
		$('.currentLevelStrapAmountDiv').removeClass('sq-side-strap-title').css({ 'font-size': '', 'letter-spacing': '', 'line-height': '' });
		window.updateSuperpowerHud();
	};

	function setSuperQuestionSideStraps(topText, bottomCategoryText, shouldSlideIn) {
		var $topText = $('.currentLevelStrapAmountDiv');
		if ($topText.length) {
			var topStr = String(topText || 'SUPER QUESTION').trim();
			$topText
				.addClass('sq-side-strap-title')
				.css({ 'font-size': '', 'letter-spacing': '', 'line-height': '' })
				.text(topStr);
		}
		if (typeof window.updateQuestionStrapCategory === 'function') {
			window.updateQuestionStrapCategory(bottomCategoryText || 'General Knowledge');
		}
		if (shouldSlideIn) {
			if (window.GameVariables) {
				window.GameVariables.IsLevelStrapShowing = true;
			}
			$('.currentLevelStrapDiv, .currentCategoryStrapDiv')
				.stop(true, true)
				.css('opacity', 1)
				.transition({ perspective: 0, left: '0px' }, 400, 'ease-out');
		}
	}

	window.shouldTriggerSuperQuestionBeforeQ6 = function () {
		if (!window.isSoloStandardMode()) return false;
		var gv = window.GameVariables;
		return gv.QuestionLevel === 6 && !gv.SuperQuestionCompleted && !gv.IsSuperQuestionOpen;
	};

	function pickSuperQuestion() {
		var idx = Math.floor(Math.random() * SUPER_QUESTIONS.length);
		if (SUPER_QUESTIONS.length > 1 && idx === lastSuperQuestionIndex) {
			idx = (idx + 1) % SUPER_QUESTIONS.length;
		}
		lastSuperQuestionIndex = idx;
		return SUPER_QUESTIONS[idx];
	}

	window.openSuperQuestionMiniGame = function () {
		if (!window.isSoloStandardMode()) return;
		var gv = window.GameVariables;
		if (gv.IsSuperQuestionOpen || gv.SuperQuestionCompleted) return;

		activeSuperQuestion = pickSuperQuestion();
		superQuestionResultState = null;
		superQuestionStage = 'lights_down';
		lockedRawAnswer = '';
		clearTimeout(superQuestionBlinkTimeout);
		clearTimeout(superQuestionBedTimeout);
		stopSqTpmSparkleBurst();
		slideOutSuperpowerPromptStrap(true);
		gv.IsSuperQuestionOpen = true;

		if (typeof pauseTimer === 'function') {
			try { pauseTimer(); } catch (e) {}
		}
		if (typeof hideTimer === 'function') {
			try { hideTimer(); } catch (e) {}
		}
		if (typeof slideOutMoneyTree === 'function' && gv.IsMoneyTreeShowing) {
			slideOutMoneyTree();
		}
		if (typeof hideAmountWon === 'function') hideAmountWon();
		if (typeof hideQuestionAndAnswerStraps === 'function') hideQuestionAndAnswerStraps();

		var qText = activeSuperQuestion.question || '';
		var qFontSize = qText.length > 105 ? '23pt' : (qText.length > 78 ? '26pt' : '29pt');
		var catLabel = (activeSuperQuestion.category || 'GENERAL').toUpperCase();

		$('#sqQuestionText').css('font-size', qFontSize).text(qText);
		$('#sqAnswerInput').val('').prop('disabled', false).show();
		$('#sqBottomResultDisplay').hide().empty();

		var $overlay = $('#superQuestionStageOverlay');
		var $qStrap = $('#sqQuestionStrap');
		var $tpmStrap = $('#sqTpmInputStrap');

		$overlay.find('.sq-tpm-green-fill').css('opacity', 0);
		$overlay.removeClass('sq-state-locked sq-state-correct sq-state-wrong').show();
		$qStrap.stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);
		$tpmStrap.stop(true, true).transition({ perspective: 4096, bottom: '-200px' }, 0);

		setSuperQuestionSideStraps('SUPER QUESTION', catLabel, false);

		// Play Q6 Lights Down cue; let host/user press [→] manually to reveal question + side straps together
		if (typeof window.setStudioLightsMilestonePulse === 'function') {
			window.setStudioLightsMilestonePulse(false);
		}
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting();
		}
		if (typeof startLongActiveSound === 'function') {
			startLongActiveSound('lights_down_1.mp3');
		}
		if (typeof stopLongPassiveSound === 'function') {
			setTimeout(stopLongPassiveSound, 250);
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('⚡ Super Question! Press [→] Next to reveal the question.');
		}
		window.updateSuperpowerHud();
	};

	function revealSuperQuestionStrap() {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || superQuestionStage !== 'lights_down') return;
		superQuestionStage = 'question';

		if (typeof startLongPassiveSound === 'function') {
			startLongPassiveSound('/public/assets/aistudio/q10_bed_c1cab28e.mp3', true);
		}
		if (typeof stopLongActiveSound === 'function') {
			setTimeout(stopLongActiveSound, 200);
		}

		var catLabel = (activeSuperQuestion && activeSuperQuestion.category ? activeSuperQuestion.category : 'GENERAL').toUpperCase();
		setSuperQuestionSideStraps('SUPER QUESTION', catLabel, true);

		$('#sqQuestionStrap').stop(true, false).transition({ perspective: 4096, bottom: '62px' }, 700, 'cubic-bezier(0.5, 2, 0.5, 1)');
		if (typeof window.triggerOneTimeStrapGlint === 'function') {
			window.triggerOneTimeStrapGlint('#sqQuestionStrap');
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('⚡ Super Question revealed! Press [→] Next to open the answer strap.');
		}
	}

	function revealSuperQuestionTypingStrap() {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || superQuestionStage !== 'question') return;
		var runIdOpen = window.GameVariables.SoloRunId;
		superQuestionStage = 'typing';

		var $qStrap = $('#sqQuestionStrap');
		var $tpmStrap = $('#sqTpmInputStrap');

		$qStrap.stop(true, false).transition({ perspective: 4096, bottom: '229px' }, 250, 'linear', function () {
			$qStrap.transition({ perspective: 4096, bottom: '220px' }, 375, 'linear');
		});

		$tpmStrap.stop(true, false).transition({ perspective: 4096, bottom: '92px' }, 500, 'cubic-bezier(0.5, 1.35, 0.5, 1)', function () {
			if (!window.GameVariables || window.GameVariables.SoloRunId !== runIdOpen || !window.GameVariables.IsSuperQuestionOpen) return;
			var inp = document.getElementById('sqAnswerInput');
			if (inp && superQuestionStage === 'typing') {
				inp.focus();
			}
		});
		if (typeof showToastNotification === 'function') {
			showToastNotification('⌨️ Type your answer in the bottom strap and press [Enter] to lock it in!');
		}
	}

	window.lockInSuperQuestionAnswer = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || !activeSuperQuestion) return;
		if (superQuestionStage !== 'typing') return;

		var rawVal = ($('#sqAnswerInput').val() || '').trim();
		if (!rawVal) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⌨️ Type your answer in the bottom lozenge first, then press [Enter] to lock it in!');
			}
			var inp = document.getElementById('sqAnswerInput');
			if (inp) inp.focus();
			return;
		}

		lockedRawAnswer = rawVal;
		superQuestionStage = 'locked';
		clearTimeout(superQuestionBedTimeout);

		var inpEl = document.getElementById('sqAnswerInput');
		if (inpEl) inpEl.blur();
		$('#sqAnswerInput').prop('disabled', true).hide();

		var $overlay = $('#superQuestionStageOverlay');
		$overlay.removeClass('sq-state-correct sq-state-wrong').addClass('sq-state-locked');
		$overlay.find('.sq-tpm-green-fill').css('opacity', 0);

		$('#sqBottomResultDisplay')
			.html('<span>' + escapeHtmlSafe(rawVal) + '</span>')
			.css('display', 'flex');

		// Play Q6 Final Answer cue when locking in
		if (typeof startLongActiveSound === 'function') {
			startLongActiveSound('final_answer_1.mp3');
		}
		if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
			window.AudienceAudio.playMurmur({ durationMs: 1900, intensity: 0.7, tension: 0.6 });
		}
		if (typeof stopLongPassiveSound === 'function') {
			setTimeout(stopLongPassiveSound, 200);
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('🔒 Answer locked in! Press [→] Right Arrow to reveal.');
		}
	};

	function runGreenBlinkSteps(step, onDone) {
		var $green = $('#superQuestionStageOverlay .sq-tpm-green-fill');
		if (!$green.length || !window.GameVariables || !window.GameVariables.IsSuperQuestionOpen) return;
		var showGreen = (step % 2 === 1);
		$green.css('opacity', showGreen ? 1 : 0);
		if (step < 5) {
			superQuestionBlinkTimeout = setTimeout(function () {
				runGreenBlinkSteps(step + 1, onDone);
			}, 200);
		} else if (typeof onDone === 'function') {
			onDone();
		}
	}

	window.revealSuperQuestionResult = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || !activeSuperQuestion) return;
		if (superQuestionStage !== 'locked') return;

		superQuestionStage = 'revealed';
		window.GameVariables.SuperQuestionCompleted = true;
		clearTimeout(superQuestionBlinkTimeout);

		if (typeof stopLongPassiveSound === 'function') stopLongPassiveSound();
		if (typeof stopLongActiveSound === 'function') stopLongActiveSound();
		if (typeof stopShortActiveSound === 'function') stopShortActiveSound();

		var isCorrect = window.checkSuperQuestionAnswer(lockedRawAnswer, activeSuperQuestion);
		var $overlay = $('#superQuestionStageOverlay');
		var $bottomResult = $('#sqBottomResultDisplay');

		if (isCorrect) {
			superQuestionResultState = 'correct';
			window.GameVariables.IsSuperpowerUnlocked = true;
			window.GameVariables.IsSuperpowerConsumed = false;
			window.GameVariables.IsSuperpowerExpired = false;
			window.GameVariables.IsSuperpowerActiveOnQuestion = false;

			$overlay.addClass('sq-state-correct');
			$bottomResult.html(
				'<span>' + escapeHtmlSafe(activeSuperQuestion.answer) + '</span>'
			).css('display', 'flex');

			runGreenBlinkSteps(1, function () {
				startSqTpmSparkleBurst();
			});

			if (typeof window.setStudioLightsMilestonePulse === 'function') {
				window.setStudioLightsMilestonePulse(true);
			}

			if (typeof startGeneralSound === 'function') {
				startGeneralSound('q5_correct.mp3', false);
			}
			if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
				window.AudienceAudio.playApplause({ durationMs: 2800, intensity: 0.88 });
			}
			if (typeof showToastNotification === 'function') {
				showToastNotification('✅ CORRECT! Press [→] Next for Question 6.');
			}
		} else {
			superQuestionResultState = 'wrong';
			window.GameVariables.IsSuperpowerUnlocked = false;
			window.GameVariables.IsSuperpowerConsumed = false;
			window.GameVariables.IsSuperpowerActiveOnQuestion = false;

			if (typeof window.triggerWrongAnswerLighting === 'function') {
				window.triggerWrongAnswerLighting();
			}
			$overlay.removeClass('sq-state-locked').addClass('sq-state-wrong');
			$overlay.find('.sq-tpm-green-fill').css('opacity', 0);
			$bottomResult.html(
				'<span>Answer: ' + escapeHtmlSafe(activeSuperQuestion.answer) + '</span>' +
				'<span class="sq-bottom-result-sub">· You typed: ' + escapeHtmlSafe(lockedRawAnswer) + '</span>'
			).css('display', 'flex');

			if (typeof startGeneralSound === 'function') {
				startGeneralSound('q1_to_q5_lose.mp3', false);
			}
			if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
				window.AudienceAudio.playGasp({ intensity: 0.78 });
			}
			if (typeof showToastNotification === 'function') {
				showToastNotification('Incorrect (Answer: ' + activeSuperQuestion.answer + '). Press [→] Next to continue to Question 6.');
			}
		}

		window.updateSuperpowerHud();
	};

	window.submitSuperQuestionAnswer = function () {
		if (superQuestionStage === 'lights_down') {
			revealSuperQuestionStrap();
		} else if (superQuestionStage === 'question') {
			revealSuperQuestionTypingStrap();
		} else if (superQuestionStage === 'typing') {
			window.lockInSuperQuestionAnswer();
		} else if (superQuestionStage === 'locked') {
			window.revealSuperQuestionResult();
		} else {
			window.continueFromSuperQuestion();
		}
	};

	window.handleSuperQuestionStrapClick = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen) return;
		if (superQuestionStage === 'typing') {
			var inp = document.getElementById('sqAnswerInput');
			if (inp) inp.focus();
		} else if (superQuestionStage === 'locked') {
			window.revealSuperQuestionResult();
		} else if (superQuestionStage === 'revealed') {
			window.continueFromSuperQuestion();
		}
	};

	window.advanceSuperQuestionStep = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen) return;
		if (superQuestionStage === 'lights_down') {
			revealSuperQuestionStrap();
		} else if (superQuestionStage === 'question') {
			revealSuperQuestionTypingStrap();
		} else if (superQuestionStage === 'locked') {
			window.revealSuperQuestionResult();
		} else if (superQuestionStage === 'revealed') {
			window.continueFromSuperQuestion();
		} else {
			var inp = document.getElementById('sqAnswerInput');
			if (inp) inp.focus();
			if (typeof showToastNotification === 'function') {
				showToastNotification('⌨️ Type your answer in the bottom strap and press [Enter] to lock it in!');
			}
		}
	};

	window.advanceSuperQuestionWithEnter = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen) return;
		if (superQuestionStage === 'lights_down') {
			revealSuperQuestionStrap();
		} else if (superQuestionStage === 'question') {
			revealSuperQuestionTypingStrap();
		} else if (superQuestionStage === 'typing') {
			window.lockInSuperQuestionAnswer();
		} else if (superQuestionStage === 'locked') {
			window.revealSuperQuestionResult();
		} else if (superQuestionStage === 'revealed') {
			window.continueFromSuperQuestion();
		}
	};

	window.continueFromSuperQuestion = function () {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen) return;
		var gv = window.GameVariables;
		var runIdExit = gv.SoloRunId;
		gv.IsSuperQuestionOpen = false;
		gv.SuperQuestionCompleted = true;
		clearTimeout(superQuestionBlinkTimeout);
		clearTimeout(superQuestionBedTimeout);
		stopSqTpmSparkleBurst();
		if (typeof window.clearWrongAnswerLighting === 'function') {
			window.clearWrongAnswerLighting();
		}
		if (typeof window.setStudioLightsMilestonePulse === 'function') {
			window.setStudioLightsMilestonePulse(false);
		}
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting();
		}

		if (typeof hideLevelStrap === 'function') {
			hideLevelStrap();
		}
		gv.IsLevelStrapShowing = false;

		var $overlay = $('#superQuestionStageOverlay');
		$('#sqTpmInputStrap').stop(true, true).transition({ perspective: 4096, bottom: '-200px' }, 340, 'linear');
		$('#sqQuestionStrap').stop(true, true).transition({ perspective: 4096, bottom: '-192px' }, 375, 'linear', function () {
			$overlay.find('.sq-tpm-green-fill').css('opacity', 0);
			$overlay.hide().removeClass('sq-state-locked sq-state-correct sq-state-wrong');
			$('.currentLevelStrapAmountDiv').removeClass('sq-side-strap-title').css({ 'font-size': '', 'letter-spacing': '', 'line-height': '' });
			if (window.GameVariables && window.GameVariables.SoloRunId === runIdExit) {
				gv.QuestionInProgress = false;
				gv.QuestionSequenceCounter = 0;
				if (typeof showToastNotification === 'function') {
					showToastNotification('✨ Ready for Question 6! Press [→] or [Next →] for Lights Down.');
				}
			}
			window.updateSuperpowerHud();
		});
	};

	window.checkExpireSuperpowerAfterQ10 = function () {
		var gv = window.GameVariables;
		if (!gv) return;
		if (gv.QuestionLevel > 10 && gv.IsSuperpowerUnlocked && !gv.IsSuperpowerConsumed && !gv.IsSuperpowerExpired) {
			gv.IsSuperpowerExpired = true;
			gv.IsSuperpowerConsumed = true;
			gv.IsSuperpowerActiveOnQuestion = false;
			gv.SuperpowerPendingBonus = 0;
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚡ 2x Superpower expired unused after Question 10.');
			}
		}
		window.updateSuperpowerHud();
	};

	window.canActivateSuperpowerBuzzer = function () {
		if (!window.isSoloStandardMode()) return false;
		var gv = window.GameVariables;
		var level = gv.QuestionLevel || 1;
		return !!(
			gv.IsSuperpowerUnlocked &&
			!gv.IsSuperpowerConsumed &&
			!gv.IsSuperpowerExpired &&
			!gv.IsSuperpowerActiveOnQuestion &&
			!gv.IsSuperQuestionOpen &&
			!gv.IsPlayingFasestFinger &&
			level >= 6 && level <= 10 &&
			gv.QuestionInProgress &&
			gv.QuestionSequenceCounter === 2 &&
			gv.CurrentTargetAnswer === '' &&
			!gv.IsInCommercial &&
			gv.commericalSequenceCounter === 0 &&
			!gv.IsMoneyTreeShowing &&
			!gv.IsExplainingRules &&
			!gv.IsNameStrapShowing &&
			!gv.IsTotalPrizeMoneyShowing &&
			(!gv.pafLifeLineSequenceCounter || gv.pafLifeLineSequenceCounter === 0) &&
			(!gv.ataLifeLineSequenceCounter || gv.ataLifeLineSequenceCounter === 0) &&
			(!gv.stqLifeLineSequenceCounter || gv.stqLifeLineSequenceCounter === 0) &&
			!window.__athLifelineActive
		);
	};

	window.activateSuperpowerBuzzer = function () {
		if (!window.GameVariables) return false;
		var gv = window.GameVariables;

		if (!window.isSoloStandardMode() || !gv.IsSuperpowerUnlocked || gv.IsSuperpowerConsumed || gv.IsSuperpowerExpired) {
			return false;
		}
		if (gv.IsSuperpowerActiveOnQuestion) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚡ 2x Superpower is already active for Question ' + (gv.QuestionLevel || 6) + '!');
			}
			return false;
		}
		var level = gv.QuestionLevel || 1;
		if (level < 6 || level > 10) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚡ 2x Superpower can only be activated on Questions 6–10.');
			}
			return false;
		}
		if (!gv.QuestionInProgress) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚡ Wait for the question to appear first, then press [B] / [V] before releasing options!');
			}
			return false;
		}
		if (gv.QuestionSequenceCounter !== 2) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚡ 2x Superpower can only be activated after the question appears and before options are released!');
			}
			return false;
		}
		if (gv.CurrentTargetAnswer !== '') {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⚠️ Answer already locked!');
			}
			return false;
		}
		if (gv.IsSuperQuestionOpen || gv.IsPlayingFasestFinger || gv.commericalSequenceCounter > 0 || gv.IsInCommercial ||
			gv.IsMoneyTreeShowing || gv.IsExplainingRules || gv.IsNameStrapShowing || gv.IsTotalPrizeMoneyShowing ||
			(gv.pafLifeLineSequenceCounter && gv.pafLifeLineSequenceCounter > 0) ||
			(gv.ataLifeLineSequenceCounter && gv.ataLifeLineSequenceCounter > 0) ||
			(gv.stqLifeLineSequenceCounter && gv.stqLifeLineSequenceCounter > 0) ||
			window.__athLifelineActive) {
			if (typeof showToastNotification === 'function') {
				showToastNotification('⏳ Close overlays or finish current break first.');
			}
			return false;
		}

		// Capture prior timer state before removing timer
		var currentRemaining = (typeof window.getTimerRemainingSeconds === 'function') ? window.getTimerRemainingSeconds() : 0;
		gv.SuperpowerSavedTimerSeconds = currentRemaining > 0 ? currentRemaining : getDefaultTierSecondsForLevel(level);
		gv.SuperpowerSavedTimerWasActive = (level <= 10);

		// Record pending bonus equal to this question's dollar value
		var qPrize = (gv.PrizeAmounts && gv.PrizeAmounts[level - 1]) ? gv.PrizeAmounts[level - 1] : 0;
		gv.SuperpowerPendingBonus = qPrize;
		gv.IsSuperpowerActiveOnQuestion = true;
		gv.TimerReady = false;
		superpowerPromptDismissedOnQuestion = true;

		if (typeof pauseTimer === 'function') pauseTimer();
		if (typeof hideTimer === 'function') hideTimer();

		if (typeof startLifelineActiveSound === 'function') {
			startLifelineActiveSound('lifeline_1_on.mp3');
		}
		if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
			window.AudienceAudio.playApplause({ durationMs: 2200, intensity: 0.84 });
		}
		if (typeof playBackgroundSound === 'function') {
			setTimeout(function () {
				if (window.GameVariables && window.GameVariables.QuestionInProgress && window.GameVariables.IsSuperpowerActiveOnQuestion) {
					playBackgroundSound();
				}
			}, 350);
		}

		$('.stageContainerDiv').addClass('superpower-gold-glint');
		if (typeof window.triggerOneTimeStrapGlint === 'function') {
			window.triggerOneTimeStrapGlint('.questionStrapDiv, .answerStrapDiv');
		}
		clearTimeout(superpowerPromptActiveTimeout);
		slideInSuperpowerPromptStrap('active', '2X SUPER POWER ACTIVE<br/>+' + formatDollars(qPrize) + ' BONUS');
		superpowerPromptActiveTimeout = setTimeout(function () {
			superpowerPromptActiveTimeout = null;
			slideOutSuperpowerPromptStrap(false);
		}, 2200);

		window.updateSuperpowerHud();
		if (typeof showToastNotification === 'function') {
			showToastNotification('⚡ 2X SUPERPOWER ACTIVATED for Question ' + level + '! Gold glint active, timer removed & lifelines locked — Bonus: +' + formatDollars(qPrize) + '.');
		}
		return true;
	};

	function getDefaultTierSecondsForLevel(level) {
		var gv = window.GameVariables || {};
		var setting = level < 6 ? (gv.FirstTierTimer || 3) : (gv.SecondTierTimer || 4);
		if (setting == 1) return 15;
		if (setting == 2) return 30;
		if (setting == 3) return 45;
		if (setting == 4) return 60;
		if (setting == 5) return 90;
		return level < 6 ? 45 : 60;
	}

	window.completeSuperpowerOnQuestionWin = function () {
		var gv = window.GameVariables;
		if (!gv || !gv.IsSuperpowerActiveOnQuestion) return 0;

		var earned = gv.SuperpowerPendingBonus || 0;
		gv.SuperpowerEarnedBonus = (gv.SuperpowerEarnedBonus || 0) + earned;
		gv.SuperpowerEarnedOnLevel = gv.QuestionLevel || 0;
		gv.SuperpowerPendingBonus = 0;
		gv.IsSuperpowerActiveOnQuestion = false;
		gv.IsSuperpowerUnlocked = false;
		gv.IsSuperpowerConsumed = true;
		clearTimeout(superpowerPromptActiveTimeout);
		superpowerPromptActiveTimeout = null;
		slideOutSuperpowerPromptStrap(false);
		$('.stageContainerDiv').removeClass('superpower-gold-glint');
		window.updateSuperpowerHud();
		return earned;
	};

	window.clearActiveSuperpowerOnLossOrExit = function () {
		var gv = window.GameVariables;
		if (!gv) return;
		if (gv.IsSuperpowerActiveOnQuestion) {
			gv.IsSuperpowerActiveOnQuestion = false;
			gv.SuperpowerPendingBonus = 0;
			gv.IsSuperpowerUnlocked = false;
			gv.IsSuperpowerConsumed = true;
		}
		clearTimeout(superpowerPromptActiveTimeout);
		superpowerPromptActiveTimeout = null;
		slideOutSuperpowerPromptStrap(false);
		$('.stageContainerDiv').removeClass('superpower-gold-glint');
		window.updateSuperpowerHud();
	};

	window.updateSuperpowerHud = function () {
		var $deckBtn = $('#btnSuperpowerBuzzer');
		var gv = window.GameVariables || {};
		var level = gv.QuestionLevel || 1;
		var isSolo = window.isSoloStandardMode();
		var inWindow = isSolo && level >= 6 && level <= 10;
		var unlockedAndAvailable = gv.IsSuperpowerUnlocked && !gv.IsSuperpowerConsumed && !gv.IsSuperpowerExpired;
		var activeNow = isSolo && gv.IsSuperpowerActiveOnQuestion;

		$('.stageContainerDiv').toggleClass('superpower-gold-glint', !!activeNow);
		$('#btn5050, #btnPAF, #btnATH, #btnATA, #btnSTQ').toggleClass('btn-sp-locked', !!activeNow);

		// Hide on commercial break, welcome screen, money tree, or outside Q6-Q10
		if (!inWindow || (!unlockedAndAvailable && !activeNow) || gv.IsInCommercial || gv.commericalSequenceCounter > 0 || gv.IsSuperQuestionOpen || gv.IsMoneyTreeShowing || gv.QuestionSequenceCounter === 99) {
			if (!superpowerPromptActiveTimeout) {
				slideOutSuperpowerPromptStrap(true);
			}
			if ($deckBtn.length) {
				$deckBtn.hide().prop('disabled', true);
			}
			return;
		}

		// Show Control Deck button in Q6-Q10 while unlocked/active
		if ($deckBtn.length) $deckBtn.show();

		if (activeNow) {
			if ($deckBtn.length) {
				$deckBtn.prop('disabled', true).addClass('sp-deck-active').find('.btn-text').text('2x Active');
			}
		} else if (window.canActivateSuperpowerBuzzer()) {
			if (!superpowerPromptDismissedOnQuestion) {
				slideInSuperpowerPromptStrap('prompt', 'PRESS B TO ACTIVATE<br/>SUPER POWER');
			}
			if ($deckBtn.length) {
				$deckBtn.prop('disabled', false).removeClass('sp-deck-active').find('.btn-text').text('2x Buzzer');
			}
		} else {
			if (!superpowerPromptActiveTimeout) {
				slideOutSuperpowerPromptStrap(false);
			}
			if ($deckBtn.length) {
				$deckBtn.prop('disabled', true).removeClass('sp-deck-active').find('.btn-text').text('2x Ready');
			}
		}
	};

	function escapeHtmlSafe(str) {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}
})();
