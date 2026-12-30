/**
 * SuperQuestionControl.js
 *
 * Solo Mode:
 * 1. "Super Question" mini-game after Question 5 (typed answer, no options).
 * 2. "Double Money / 2x Superpower (Dugnaastra)" mechanic usable once across Q6–Q10.
 */

(function () {
	'use strict';

	var SUPER_QUESTION_AUDIO_URL = '/public/assets/aistudio/Super_Question_b7099e2a.mpeg';
	var SUPERPOWER_AUDIO_URL = '/public/assets/aistudio/2x_Super_Power_a62b7bf8.mpeg';
	var SUPERPOWER_ACTIVATE_TRANSITION_URL = '/public/assets/aistudio/Transition_When_2x_Super_Power_Activate_f072a2d3.mp3';

	function ensureSuperQuestionAudioPlaying(forceRestart) {
		if (typeof startLongPassiveSound !== 'function') return;
		var gv = window.GameVariables;
		var lp = gv && gv.LongPassiveSound;
		var alreadyPlaying = !!(lp && !lp.paused && lp.src && lp.src.indexOf('Super_Question_b7099e2a.mpeg') !== -1);
		if (forceRestart || !alreadyPlaying) {
			startLongPassiveSound(SUPER_QUESTION_AUDIO_URL, true);
		}
	}

	function ensureSuperpowerAudioPlaying(forceRestart) {
		if (typeof startLongPassiveSound !== 'function') return;
		var gv = window.GameVariables;
		var lp = gv && gv.LongPassiveSound;
		var alreadyPlaying = !!(lp && !lp.paused && lp.src && lp.src.indexOf('2x_Super_Power_a62b7bf8.mpeg') !== -1);
		if (forceRestart || !alreadyPlaying) {
			startLongPassiveSound(SUPERPOWER_AUDIO_URL, true);
		}
	}

	var SUPER_QUESTIONS = [
		{
			category: 'Geography',
			question: 'Which narrow sea passage divides the southern tip of South America from Antarctica?',
			answer: 'Drake Passage',
			aliases: ['drake passage', 'drake strait', 'hoces sea'],
			hint: 'Named after 16th-century English explorer Sir Francis Drake.'
		},
		{
			category: 'Chemistry',
			question: 'Which lightweight alkali metal with atomic number 3 has the symbol "Li" and powers phone batteries?',
			answer: 'Lithium',
			aliases: ['lithium', 'li'],
			hint: 'It is the least dense solid metallic element on Earth.'
		},
		{
			category: 'Astronomy',
			question: 'What is the name of the enormous spherical shell of icy comets thought to surround our Solar System far beyond Neptune?',
			answer: 'Oort Cloud',
			aliases: ['oort cloud', 'oort', 'opik oort cloud'],
			hint: 'Named after Dutch astronomer Jan Oort.'
		},
		{
			category: 'World Capitals',
			question: 'What is the capital city of Portugal, perched across seven hills beside the Tagus River estuary?',
			answer: 'Lisbon',
			aliases: ['lisbon', 'lisboa'],
			hint: 'Famous for its historic yellow trams and Alfama district.'
		},
		{
			category: 'Human Body',
			question: 'Which crescent-shaped organ sitting behind the ribcage on the left side filters worn-out red blood cells?',
			answer: 'Spleen',
			aliases: ['spleen'],
			hint: 'Also acts as an important reservoir for immune cells.'
		},
		{
			category: 'Mathematics',
			question: 'What is the name of a seven-sided flat polygon in geometry?',
			answer: 'Heptagon',
			aliases: ['heptagon', 'septagon'],
			hint: 'Its interior angles add up to 900 degrees.'
		},
		{
			category: 'History',
			question: 'In which year did the RMS Titanic strike an iceberg and sink in the North Atlantic Ocean?',
			answer: '1912',
			aliases: ['1912'],
			hint: 'Occurred in mid-April during her maiden voyage.'
		},
		{
			category: 'Literature',
			question: 'Which Roman hero leads his surviving Trojans to Italy in Virgil’s great Latin epic poem?',
			answer: 'Aeneas',
			aliases: ['aeneas'],
			hint: 'Gives his name to the poem "The Aeneid".'
		},
		{
			category: 'Music',
			question: 'Which Italian dynamic marking instructs musicians to play very softly, abbreviated "pp"?',
			answer: 'Pianissimo',
			aliases: ['pianissimo', 'pp'],
			hint: 'Softer than piano ("p").'
		},
		{
			category: 'Cell Biology',
			question: 'Which spherical organelle inside eukaryotic cells houses chromosomes and coordinates gene expression?',
			answer: 'Nucleus',
			aliases: ['nucleus', 'cell nucleus'],
			hint: 'Often called the control center of the cell.'
		},
		{
			category: 'Physics',
			question: 'What SI unit measures electrical power equal to one joule of energy per second?',
			answer: 'Watt',
			aliases: ['watt', 'watts'],
			hint: 'Named after Scottish engineer James Watt.'
		},
		{
			category: 'Cinema',
			question: 'Which 2010 Christopher Nolan thriller follows dream-infiltrating thief Dom Cobb inside layered subconscious worlds?',
			answer: 'Inception',
			aliases: ['inception'],
			hint: 'Features a spinning brass top as Cobb’s totem.'
		},
		{
			category: 'Indian Heritage',
			question: 'Which historic stone victory tower stands in southern New Delhi as India’s tallest brick minaret?',
			answer: 'Qutub Minar',
			aliases: ['qutub minar', 'qutb minar', 'qutab minar'],
			hint: 'UNESCO World Heritage site rising over 72 meters.'
		},
		{
			category: 'Marine Life',
			question: 'Which intelligent eight-armed sea mollusk can camouflage instantaneously and possesses three beating hearts?',
			answer: 'Octopus',
			aliases: ['octopus', 'octopuses'],
			hint: 'Uses copper-rich blue blood called hemocyanin.'
		},
		{
			category: 'Technology',
			question: 'What three-letter acronym stands for Random Access Memory in computers and smartphones?',
			answer: 'RAM',
			aliases: ['ram', 'random access memory'],
			hint: 'Volatile memory that holds actively running apps and data.'
		},
		{
			category: 'World Landmarks',
			question: 'In which southern European country stands the ancient marble Parthenon atop the Acropolis?',
			answer: 'Greece',
			aliases: ['greece', 'hellenic republic'],
			hint: 'Overlooks the modern capital city of Athens.'
		},
		{
			category: 'Sports',
			question: 'How many regulation periods of 20 minutes make up a standard ice hockey game before overtime?',
			answer: '3',
			aliases: ['3', 'three'],
			hint: 'Totaling 60 minutes of regulation play.'
		},
		{
			category: 'Culinary Arts',
			question: 'Which Spanish rice dish flavored with saffron, olive oil, and seafood or chicken takes its name from the wide pan it cooks in?',
			answer: 'Paella',
			aliases: ['paella'],
			hint: 'A culinary emblem of Valencia, Spain.'
		},
		{
			category: 'Space Exploration',
			question: 'Which legendary NASA space probe launched in 1977 became the first human-made object to enter interstellar space?',
			answer: 'Voyager 1',
			aliases: ['voyager 1', 'voyager one'],
			hint: 'Carries the famous Golden Record greeting.'
		},
		{
			category: 'Mythology',
			question: 'In Greek mythology, what is the name of the three-headed hound guarding the gates of the Underworld?',
			answer: 'Cerberus',
			aliases: ['cerberus', 'kerberos'],
			hint: 'Heracles captured it as his twelfth labor.'
		},
		{
			category: 'Chemistry',
			question: 'Which bright yellow precious metal with atomic number 79 carries the chemical symbol "Au" from Latin aurum?',
			answer: 'Gold',
			aliases: ['gold', 'au'],
			hint: 'Its Latin root means "shining dawn".'
		},
		{
			category: 'Geography',
			question: 'Which sweeping desert stretches across Botswana, Namibia, and South Africa in southern Africa?',
			answer: 'Kalahari Desert',
			aliases: ['kalahari', 'kalahari desert'],
			hint: 'A vast semi-arid sandy savanna basin.'
		},
		{
			category: 'Arts & Culture',
			question: 'Which Norwegian painter created the haunting 1893 expressionist canvas "The Scream"?',
			answer: 'Edvard Munch',
			aliases: ['edvard munch', 'munch'],
			hint: 'Shows a figure against a blazing orange-red sky.'
		},
		{
			category: 'Games',
			question: 'How many total playing cards are inside a standard French-suited deck excluding jokers?',
			answer: '52',
			aliases: ['52', 'fifty two', 'fifty-two'],
			hint: 'Four suits of thirteen ranks each.'
		},
		{
			category: 'Currencies',
			question: 'What is the official national currency of Switzerland and Liechtenstein?',
			answer: 'Swiss Franc',
			aliases: ['swiss franc', 'franc', 'chf'],
			hint: 'Abbreviated CHF internationally.'
		},
		{
			category: 'Physics',
			question: 'At standard sea-level pressure, at what Celsius temperature does pure water boil?',
			answer: '100',
			aliases: ['100', '100c', '100 c', '100 degrees', 'one hundred'],
			hint: 'Equals 212 degrees Fahrenheit.'
		},
		{
			category: 'Geography',
			question: 'Which snow-capped dormant volcano in Tanzania is Africa’s highest mountain peak?',
			answer: 'Mount Kilimanjaro',
			aliases: ['mount kilimanjaro', 'kilimanjaro', 'mt kilimanjaro'],
			hint: 'Contains three volcanic cones: Kibo, Mawenzi, and Shira.'
		},
		{
			category: 'Indian Culture',
			question: 'Which major autumn Hindu festival of lights celebrates the triumph of light over darkness with clay diyas?',
			answer: 'Diwali',
			aliases: ['diwali', 'deepavali', 'deepawali'],
			hint: 'Often illuminates homes with intricate rangoli patterns.'
		},
		{
			category: 'Biology',
			question: 'What tough protein makes up human fingernails, hair, and the outer protective layer of skin?',
			answer: 'Keratin',
			aliases: ['keratin'],
			hint: 'Also forms rhinoceros horns and bird feathers.'
		},
		{
			category: 'World Capitals',
			question: 'What is the capital city of Australia, chosen as a planned compromise between Sydney and Melbourne?',
			answer: 'Canberra',
			aliases: ['canberra'],
			hint: 'Sits inside the Australian Capital Territory.'
		},
		{
			category: 'Botany',
			question: 'Which massive evergreen redwood trees of California are the tallest living trees on Earth?',
			answer: 'Coast redwood',
			aliases: ['coast redwood', 'redwood', 'sequoia', 'sequoias', 'hyperion'],
			hint: 'Individual specimens soar past 115 meters tall.'
		},
		{
			category: 'Astronomy',
			question: 'What astronomical term describes the brilliant exploding death of a massive star at the end of its lifecycle?',
			answer: 'Supernova',
			aliases: ['supernova', 'supernovae'],
			hint: 'Can briefly outshine an entire host galaxy.'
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
	var superpowerBedStartTimeout = null;
	var sqTpmSparkleRafId = null;
	var sqTpmSparkleDelayTimeout = null;
	var superpowerPromptShowing = false;
	var superpowerPromptDismissedOnQuestion = false;
	var superpowerPromptActiveTimeout = null;

	var _sqUsFormatter = new Intl.NumberFormat('en-US');
	function formatDollars(amount) {
		var val = Number(amount) || 0;
		if (typeof window.formatMoneyForLanguage === 'function') {
			return window.formatMoneyForLanguage(val, undefined, { allowTopLabel: val === 1000000 });
		}
		var prefix = (window.GameVariables && window.GameVariables.NumberPrefix) ? window.GameVariables.NumberPrefix : 'Pts ';
		if (val >= 1000000 && (val % 1000000 === 0)) {
			return (val === 1000000) ? 'Pts 1 MILLION' : (prefix + _sqUsFormatter.format(val));
		}
		return prefix + _sqUsFormatter.format(val);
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
		if (targetObj._localized) {
			if (targetObj._localized.answer) candidates.push(targetObj._localized.answer);
			if (Array.isArray(targetObj._localized.aliases)) {
				candidates = candidates.concat(targetObj._localized.aliases);
			}
		}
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
		if (window.ShuffleEngine && window.ShuffleEngine.isActive) return false;
		if (window.GameVariables.IsTenQuestionFormat) return false;
		if (window.GameVariables.PrizeAmounts && window.GameVariables.PrizeAmounts.length === 10) return false;
		if (window.GameVariables.IsNoTimerMode) return false;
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

		var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
		var TOTAL_DURATION = 2500;
		var PARTICLE_COUNT = isLite ? 48 : 168;
		var COLORS = [
			{ r: 255, g: 255, b: 255 },
			{ r: 254, g: 249, b: 195 },
			{ r: 254, g: 240, b: 138 },
			{ r: 253, g: 224, b: 71 },
			{ r: 250, g: 204, b: 21 }
		];

		function smoothEdge(val, minEdge, maxEdge, feather) {
			if (val <= minEdge || val >= maxEdge) return 0;
			var left = Math.min(1, (val - minEdge) / feather);
			var right = Math.min(1, (maxEdge - val) / feather);
			var t = Math.min(left, right);
			return t * t * (3 - 2 * t);
		}

		var particles = [];
		for (var i = 0; i < PARTICLE_COUNT; i++) {
			var dir = (i % 2 === 0) ? -1 : 1;
			var spread = i / PARTICLE_COUNT;
			var spawnDelay = spread * 340 + (Math.random() - 0.5) * 45;
			if (spawnDelay < 0) spawnDelay = 0;
			var maxLife = Math.max(950, TOTAL_DURATION - spawnDelay);
			var life = Math.min(maxLife, 1450 + Math.random() * 680);
			var color = COLORS[Math.floor(Math.random() * COLORS.length)];
			var baseY = 72.5 + (Math.random() - 0.5) * 66;

			particles.push({
				dir: dir,
				x: 960 + dir * (6 + Math.random() * 44),
				y: baseY,
				baseY: baseY,
				vx: dir * (380 + Math.pow(Math.random(), 0.85) * 580),
				vy: (Math.random() - 0.5) * 20,
				driftAmp: 2.5 + Math.random() * 6.5,
				driftFreq: 1.2 + Math.random() * 1.4,
				driftPhase: Math.random() * Math.PI * 2,
				isStar: (i % 5 < 2),
				arm: 4.4 + Math.random() * 4.4,
				size: 1.15 + Math.random() * 1.2,
				streakLen: 8 + Math.random() * 13,
				twinkleFreq: 1.8 + Math.random() * 1.4,
				phase: Math.random() * Math.PI * 2,
				delay: spawnDelay,
				life: life,
				color: color
			});
		}

		var startTime = null;
		var lastTime = null;
		var lastDrawTs = 0;

		function frame(ts) {
			if (!startTime) {
				startTime = ts;
				lastTime = ts;
			}
			var elapsed = ts - startTime;
			if (document.hidden) {
				lastTime = ts;
				if (elapsed < TOTAL_DURATION + 120) {
					sqTpmSparkleRafId = requestAnimationFrame(frame);
				} else {
					ctx.clearRect(0, 0, 1920, 145);
					sqTpmSparkleRafId = null;
				}
				return;
			}
			if (isLite && lastDrawTs && (ts - lastDrawTs) < 32) {
				sqTpmSparkleRafId = requestAnimationFrame(frame);
				return;
			}
			lastDrawTs = ts;
			var dt = Math.min(0.033, Math.max(0.001, (ts - lastTime) / 1000));
			lastTime = ts;

			ctx.clearRect(0, 0, 1920, 145);
			ctx.globalCompositeOperation = 'lighter';

			var drag = Math.exp(-0.84 * dt);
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
				var ageSec = age / 1000;
				p.x += p.vx * dt;
				p.baseY += p.vy * dt;
				p.vx *= drag;
				p.vy *= drag;
				p.y = p.baseY + Math.sin(ageSec * p.driftFreq + p.driftPhase) * p.driftAmp;

				var edgeAlpha = smoothEdge(p.x, 80, 1840, 260) * smoothEdge(p.y, 6, 139, 28);
				if (edgeAlpha <= 0.005) continue;

				var u = age / p.life;
				var fadeIn = (u < 0.14) ? (0.5 - 0.5 * Math.cos((u / 0.14) * Math.PI)) : 1;
				var fadeOut = (u < 0.14) ? 1 : Math.pow(Math.max(0, 1 - (u - 0.14) / 0.86), 1.85);
				var shimmer = 0.84 + 0.16 * Math.sin(ageSec * p.twinkleFreq + p.phase);
				var alpha = Math.max(0, Math.min(1, fadeIn * fadeOut * shimmer * edgeAlpha));
				if (alpha <= 0.01) continue;

				if (p.isStar) {
					var armNow = p.arm * (0.86 + 0.14 * shimmer) * (1 - u * 0.18);
					if (!isLite) {
						var haloR = armNow * 1.45;
						var hg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
						hg.addColorStop(0, 'rgba(255,252,230,' + (alpha * 0.42).toFixed(3) + ')');
						hg.addColorStop(0.45, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.14).toFixed(3) + ')');
						hg.addColorStop(1, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
						ctx.fillStyle = hg;
						ctx.beginPath();
						ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
						ctx.fill();
					}
					var k = armNow * 0.14;
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.92).toFixed(3) + ')';
					ctx.beginPath();
					ctx.moveTo(p.x, p.y - armNow);
					ctx.quadraticCurveTo(p.x + k, p.y - k, p.x + armNow, p.y);
					ctx.quadraticCurveTo(p.x + k, p.y + k, p.x, p.y + armNow);
					ctx.quadraticCurveTo(p.x - k, p.y + k, p.x - armNow, p.y);
					ctx.quadraticCurveTo(p.x - k, p.y - k, p.x, p.y - armNow);
					ctx.closePath();
					ctx.fill();

					ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha).toFixed(3) + ')';
					ctx.beginPath();
					ctx.arc(p.x, p.y, 1.15, 0, Math.PI * 2);
					ctx.fill();
				} else {
					var speedRatio = Math.min(1.25, Math.abs(p.vx) / 300);
					var tailLen = p.streakLen * (0.4 + 0.7 * speedRatio);
					var tailX = p.x - p.dir * tailLen;
					var vySlope = p.vy + Math.cos(ageSec * p.driftFreq + p.driftPhase) * p.driftAmp * p.driftFreq;
					var tailY = p.y - (vySlope / Math.max(120, Math.abs(p.vx))) * tailLen;

					if (isLite) {
						ctx.strokeStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.72).toFixed(3) + ')';
					} else {
						var grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
						grad.addColorStop(0, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
						grad.addColorStop(0.55, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.48).toFixed(3) + ')');
						grad.addColorStop(1, 'rgba(255,253,238,' + (alpha * 0.94).toFixed(3) + ')');
						ctx.strokeStyle = grad;
					}
					ctx.lineWidth = p.size * 1.2;
					ctx.lineCap = 'round';
					ctx.beginPath();
					ctx.moveTo(tailX, tailY);
					ctx.lineTo(p.x, p.y);
					ctx.stroke();

					if (!isLite) {
						ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.22).toFixed(3) + ')';
						ctx.beginPath();
						ctx.arc(p.x, p.y, p.size * 2.3, 0, Math.PI * 2);
						ctx.fill();
					}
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
		clearTimeout(superpowerBedStartTimeout);
		superpowerBedStartTimeout = null;
		clearTimeout(superpowerPromptActiveTimeout);
		superpowerPromptActiveTimeout = null;
		stopSqTpmSparkleBurst();
		if (typeof stopLongPassiveSound === 'function' && window.GameVariables && window.GameVariables.LongPassiveSound && window.GameVariables.LongPassiveSound.src && /Super_Question_b7099e2a\.mpeg|2x_Super_Power_a62b7bf8\.mpeg/.test(window.GameVariables.LongPassiveSound.src)) {
			stopLongPassiveSound();
		}
		if (typeof stopLongActiveSound === 'function' && window.GameVariables && window.GameVariables.LongActiveSound && window.GameVariables.LongActiveSound.src && /lights_down_classic\.mp3|final_answer_5\.mp3/.test(window.GameVariables.LongActiveSound.src)) {
			stopLongActiveSound();
		}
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

	var sqTranslationCache = {};
	var sqTranslateSeq = 0;
	var SQ_RTL_LANGS = { ar: true, fa: true, ur: true };

	function getSqDisplayPack(langCode) {
		if (!activeSuperQuestion) return null;
		var code = String(langCode || 'en').toLowerCase();
		if (code === 'en') {
			return {
				title: 'SUPER QUESTION',
				category: activeSuperQuestion.category || 'GENERAL',
				question: activeSuperQuestion.question || '',
				answer: activeSuperQuestion.answer || '',
				aliases: Array.isArray(activeSuperQuestion.aliases) ? activeSuperQuestion.aliases : [],
				placeholder: 'Type your answer here...'
			};
		}
		var cacheKey = (activeSuperQuestion.question || '') + '|' + code;
		return sqTranslationCache[cacheKey] || null;
	}

	function renderSqTextPack(pack, langCode) {
		if (!pack || !activeSuperQuestion) return;
		var code = String(langCode || 'en').toLowerCase();
		var isRtl = !!SQ_RTL_LANGS[code];
		var fontScale = (typeof window.getLanguageFontScale === 'function') ? window.getLanguageFontScale(code) : 1;
		var qText = pack.question || activeSuperQuestion.question || '';
		var basePt = qText.length > 105 ? 23 : (qText.length > 78 ? 26 : 29);
		var finalPt = (basePt * fontScale).toFixed(1) + 'pt';
		$('#sqQuestionText')
			.attr('dir', isRtl ? 'rtl' : 'ltr')
			.css({ 'font-size': finalPt, 'line-height': fontScale > 1.05 ? '1.16' : '' })
			.text(qText);
		$('#sqAnswerInput')
			.attr('dir', isRtl ? 'rtl' : 'ltr')
			.attr('placeholder', pack.placeholder || 'Type your answer here...');
		activeSuperQuestion._localized = (code === 'en') ? null : pack;
		setSuperQuestionSideStraps(
			(pack.title || 'SUPER QUESTION').toUpperCase(),
			(pack.category || activeSuperQuestion.category || 'GENERAL').toUpperCase(),
			false
		);
		if (superQuestionStage === 'revealed') {
			var ansShow = pack.answer || activeSuperQuestion.answer || '';
			var $bottomResult = $('#sqBottomResultDisplay');
			if (superQuestionResultState === 'correct') {
				$bottomResult.html('<span>' + escapeHtmlSafe(ansShow) + '</span>').css('display', 'flex');
			} else if (superQuestionResultState === 'wrong') {
				$bottomResult.html(
					'<span>Answer: ' + escapeHtmlSafe(ansShow) + '</span>' +
					'<span class="sq-bottom-result-sub">· You typed: ' + escapeHtmlSafe(lockedRawAnswer) + '</span>'
				).css('display', 'flex');
			}
		}
	}

	window.applySuperQuestionLanguage = function (targetLang, opts) {
		opts = opts || {};
		var gv = window.GameVariables || {};
		if (!gv.IsSuperQuestionOpen || !activeSuperQuestion) return false;
		var code = String(targetLang || (typeof window.getGameLanguage === 'function' ? window.getGameLanguage() : 'en')).toLowerCase();
		var hit = getSqDisplayPack(code);
		if (hit) {
			sqTranslateSeq++;
			renderSqTextPack(hit, code);
			if (!opts.silent && typeof window.showToastNotification === 'function') {
				window.showToastNotification('Super Question switched to ' + code.toUpperCase() + '.');
			}
			return true;
		}
		var mySeq = ++sqTranslateSeq;
		fetch('/api/translate-super-question', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json; charset=utf-8' },
			body: JSON.stringify({
				category: activeSuperQuestion.category || 'General Knowledge',
				question: activeSuperQuestion.question || '',
				answer: activeSuperQuestion.answer || '',
				aliases: Array.isArray(activeSuperQuestion.aliases) ? activeSuperQuestion.aliases : [],
				targetLanguage: code
			})
		})
			.then(function (r) { return r.json(); })
			.then(function (data) {
				if (mySeq !== sqTranslateSeq || !window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || !activeSuperQuestion) return;
				if (!data || !data.success || !data.question || !data.answer) {
					if (!opts.silent && typeof window.showToastNotification === 'function') {
						window.showToastNotification('Live translation unavailable right now for Super Question.');
					}
					return;
				}
				var pack = {
					title: String(data.title || 'SUPER QUESTION').trim(),
					category: String(data.category || activeSuperQuestion.category || 'GENERAL').trim(),
					question: String(data.question).trim(),
					answer: String(data.answer).trim(),
					aliases: Array.isArray(data.aliases) ? data.aliases : [],
					placeholder: String(data.placeholder || 'Type your answer here...').trim()
				};
				var cacheKey = (activeSuperQuestion.question || '') + '|' + code;
				sqTranslationCache[cacheKey] = pack;
				renderSqTextPack(pack, code);
			})
			.catch(function () {
				if (mySeq !== sqTranslateSeq) return;
				if (!opts.silent && typeof window.showToastNotification === 'function') {
					window.showToastNotification('Live translation unavailable right now for Super Question.');
				}
			});
		return false;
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

		var activeLang = (typeof window.getGameLanguage === 'function') ? window.getGameLanguage() : (gv.SelectedLanguage || 'en');
		var qText = activeSuperQuestion.question || '';
		var qFontScale = (typeof window.getLanguageFontScale === 'function') ? window.getLanguageFontScale(activeLang) : 1;
		var qBasePt = qText.length > 105 ? 23 : (qText.length > 78 ? 26 : 29);
		var catLabel = (activeSuperQuestion.category || 'GENERAL').toUpperCase();

		$('#sqQuestionText').attr('dir', SQ_RTL_LANGS[activeLang] ? 'rtl' : 'ltr').css('font-size', (qBasePt * qFontScale).toFixed(1) + 'pt').text(qText);
		$('#sqAnswerInput').attr('dir', SQ_RTL_LANGS[activeLang] ? 'rtl' : 'ltr').attr('placeholder', 'Type your answer here...').val('').prop('disabled', false).show();
		$('#sqBottomResultDisplay').hide().empty();

		var $overlay = $('#superQuestionStageOverlay');
		var $qStrap = $('#sqQuestionStrap');
		var $tpmStrap = $('#sqTpmInputStrap');

		$overlay.find('.sq-tpm-green-fill').css('opacity', 0);
		$overlay.removeClass('sq-state-locked sq-state-correct sq-state-wrong').show();
		$('.stageContainerDiv').addClass('superpower-gold-glint');
		$qStrap.stop(true, true).transition({ perspective: 4096, bottom: '-192px', rotateX: '0deg' }, 0);
		$tpmStrap.stop(true, true).transition({ perspective: 4096, bottom: '-200px' }, 0);

		setSuperQuestionSideStraps('SUPER QUESTION', catLabel, false);
		if (activeLang && activeLang !== 'en') {
			window.applySuperQuestionLanguage(activeLang, { silent: true });
		}

		// Play Lights Down music before revealing the Super Question; press [→] to reveal question + start Super Question bed
		window.__lightsDownLightingTheme = null;
		window.__lightsDownManual = false;
		if (typeof window.setStudioLightsMilestonePulse === 'function') {
			window.setStudioLightsMilestonePulse(false);
		}
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting();
		}
		if (typeof stopLongPassiveSound === 'function') {
			stopLongPassiveSound();
		}
		if (typeof startLongActiveSound === 'function') {
			startLongActiveSound('lights_down_classic.mp3');
		}
		if (typeof window.triggerStudioLedCue === 'function') {
			window.triggerStudioLedCue('lights-down');
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('⚡ Lights Down for the Super Question! Press [→] Next to reveal the question.');
		}
		window.updateSuperpowerHud();
	};

	function revealSuperQuestionStrap() {
		if (!window.GameVariables || !window.GameVariables.IsSuperQuestionOpen || superQuestionStage !== 'lights_down') return;
		superQuestionStage = 'question';

		ensureSuperQuestionAudioPlaying(true);
		if (typeof stopLongActiveSound === 'function') {
			setTimeout(function () {
				if (superQuestionStage === 'question' || superQuestionStage === 'typing') {
					stopLongActiveSound();
				}
			}, 150);
		}
		if (typeof window.triggerStudioLedCue === 'function') {
			window.triggerStudioLedCue('reveal');
		}

		var locPack = activeSuperQuestion && activeSuperQuestion._localized;
		var catLabel = ((locPack && locPack.category) || (activeSuperQuestion && activeSuperQuestion.category) || 'GENERAL').toUpperCase();
		var titleLabel = ((locPack && locPack.title) || 'SUPER QUESTION').toUpperCase();
		setSuperQuestionSideStraps(titleLabel, catLabel, true);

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

		// Play Final Answer music on lock-in, cross-fading cleanly out of the Super Question bed
		if (typeof startLongActiveSound === 'function') {
			startLongActiveSound('final_answer_5.mp3');
		}
		if (typeof stopLongPassiveSound === 'function') {
			setTimeout(function () {
				if (superQuestionStage === 'locked') {
					stopLongPassiveSound();
				}
			}, 200);
		}
		if (typeof window.triggerStudioLedCue === 'function') {
			window.triggerStudioLedCue('lock-in');
		}
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting({ locked: true });
		}
		if (window.AudienceAudio && typeof window.AudienceAudio.playMurmur === 'function') {
			window.AudienceAudio.playMurmur({ durationMs: 1900, intensity: 0.7, tension: 0.6 });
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

		var displayAns = (activeSuperQuestion._localized && activeSuperQuestion._localized.answer) ? activeSuperQuestion._localized.answer : activeSuperQuestion.answer;
		if (isCorrect) {
			superQuestionResultState = 'correct';
			window.GameVariables.IsSuperpowerUnlocked = true;
			window.GameVariables.IsSuperpowerConsumed = false;
			window.GameVariables.IsSuperpowerExpired = false;
			window.GameVariables.IsSuperpowerActiveOnQuestion = false;

			$overlay.addClass('sq-state-correct');
			$bottomResult.html(
				'<span>' + escapeHtmlSafe(displayAns) + '</span>'
			).css('display', 'flex');

			runGreenBlinkSteps(1, function () {
				startSqTpmSparkleBurst();
			});

			if (typeof window.setStudioLightsMilestonePulse === 'function') {
				window.setStudioLightsMilestonePulse(true);
			}
			if (window.StudioStats && typeof window.StudioStats.recordSuperQuestionWin === 'function') {
				window.StudioStats.recordSuperQuestionWin();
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
				'<span>Answer: ' + escapeHtmlSafe(displayAns) + '</span>' +
				'<span class="sq-bottom-result-sub">· You typed: ' + escapeHtmlSafe(lockedRawAnswer) + '</span>'
			).css('display', 'flex');

			if (typeof startGeneralSound === 'function') {
				startGeneralSound('q1_to_q5_lose.mp3', false);
			}
			if (window.AudienceAudio && typeof window.AudienceAudio.playGasp === 'function') {
				window.AudienceAudio.playGasp({ intensity: 0.78 });
			}
			if (typeof showToastNotification === 'function') {
				showToastNotification('Incorrect (Answer: ' + displayAns + '). Press [→] Next to continue to Question 6.');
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
		if (typeof stopLongPassiveSound === 'function' && window.GameVariables && window.GameVariables.LongPassiveSound && window.GameVariables.LongPassiveSound.src && window.GameVariables.LongPassiveSound.src.indexOf('Super_Question_b7099e2a.mpeg') !== -1) {
			stopLongPassiveSound();
		}
		if (typeof stopLongActiveSound === 'function' && window.GameVariables && window.GameVariables.LongActiveSound && window.GameVariables.LongActiveSound.src && /lights_down_classic\.mp3|final_answer_5\.mp3/.test(window.GameVariables.LongActiveSound.src)) {
			stopLongActiveSound();
		}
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
			$('.stageContainerDiv').removeClass('superpower-gold-glint');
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
			(!gv.stqLifeLineSequenceCounter || gv.stqLifeLineSequenceCounter === 0)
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
			(gv.stqLifeLineSequenceCounter && gv.stqLifeLineSequenceCounter > 0)) {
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
		if (window.LifelineUndo && typeof window.LifelineUndo.capture === 'function') {
			window.LifelineUndo.capture({
				type: 'superpower',
				level: level,
				savedTimerSeconds: gv.SuperpowerSavedTimerSeconds || 0
			});
		}

		if (typeof pauseTimer === 'function') pauseTimer();
		if (typeof hideTimer === 'function') hideTimer();

		if (typeof stopLongActiveSound === 'function') {
			stopLongActiveSound();
		}
		if (typeof stopLongPassiveSound === 'function') {
			stopLongPassiveSound();
		}
		if (typeof startShortActiveSound === 'function') {
			startShortActiveSound(SUPERPOWER_ACTIVATE_TRANSITION_URL);
		}
		if (window.AudienceAudio && typeof window.AudienceAudio.playApplause === 'function') {
			window.AudienceAudio.playApplause({ durationMs: 2200, intensity: 0.84 });
		}
		clearTimeout(superpowerBedStartTimeout);
		superpowerBedStartTimeout = setTimeout(function () {
			superpowerBedStartTimeout = null;
			if (window.GameVariables && window.GameVariables.QuestionInProgress && window.GameVariables.IsSuperpowerActiveOnQuestion) {
				ensureSuperpowerAudioPlaying(true);
			}
		}, 650);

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
		if (typeof window.updateStudioLighting === 'function') {
			window.updateStudioLighting({ superpower: true, energyLift: true });
		}
		if (typeof showToastNotification === 'function') {
			showToastNotification('⚡ 2X SUPERPOWER ACTIVATED for Question ' + level + '! Gold glint active, timer removed & lifelines locked — Bonus: +' + formatDollars(qPrize) + '.');
		}
		return true;
	};

	function getDefaultTierSecondsForLevel(level) {
		if (typeof window.getConfiguredTierTimerSeconds === 'function') {
			return window.getConfiguredTierTimerSeconds(level);
		}
		var gv = window.GameVariables || {};
		var setting = level < 6
			? (gv.FirstTierTimer !== undefined ? gv.FirstTierTimer : 3)
			: (level < 11
				? (gv.SecondTierTimer !== undefined ? gv.SecondTierTimer : 4)
				: (gv.ThirdTierTimer !== undefined ? gv.ThirdTierTimer : 0));
		if (setting == 0) return 0;
		if (setting == 10) return 10;
		if (setting == 1) return 15;
		if (setting == 20) return 20;
		if (setting == 2) return 30;
		if (setting == 3) return 45;
		if (setting == 4) return 60;
		if (setting == 5) return 90;
		return level < 6 ? 45 : (level < 11 ? 60 : 0);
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
		clearTimeout(superpowerBedStartTimeout);
		superpowerBedStartTimeout = null;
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
		clearTimeout(superpowerBedStartTimeout);
		superpowerBedStartTimeout = null;
		if (gv.IsSuperpowerActiveOnQuestion) {
			gv.IsSuperpowerActiveOnQuestion = false;
			gv.SuperpowerPendingBonus = 0;
			gv.IsSuperpowerUnlocked = false;
			gv.IsSuperpowerConsumed = true;
			if (typeof stopLongPassiveSound === 'function' && gv.LongPassiveSound && gv.LongPassiveSound.src && gv.LongPassiveSound.src.indexOf('2x_Super_Power_a62b7bf8.mpeg') !== -1) {
				stopLongPassiveSound();
			}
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

		$('.stageContainerDiv').toggleClass('superpower-gold-glint', !!(activeNow || gv.IsSuperQuestionOpen));
		$('#btn5050, #btnPAF, #btnATA, #btnSTQ').toggleClass('btn-sp-locked', !!activeNow);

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

	window.getSuperQuestionHostState = function () {
		var gv = window.GameVariables || {};
		var active = !!gv.IsSuperQuestionOpen;
		var sq = activeSuperQuestion;
		var loc = (sq && sq._localized) ? sq._localized : null;
		var inp = document.getElementById('sqAnswerInput');
		var typedVal = inp ? String(inp.value || '').trim() : '';
		return {
			active: active,
			completed: !!gv.SuperQuestionCompleted,
			stage: superQuestionStage || 'lights_down',
			resultState: superQuestionResultState || null,
			category: (loc && loc.category) || (sq && sq.category) || 'General Knowledge',
			question: (loc && loc.question) || (sq && sq.question) || '',
			answer: (loc && loc.answer) || (sq && sq.answer) || '',
			aliases: (loc && Array.isArray(loc.aliases) && loc.aliases.length)
				? loc.aliases.slice(0, 6)
				: (sq && Array.isArray(sq.aliases) ? sq.aliases.slice(0, 6) : []),
			hint: (sq && sq.hint) || '',
			typedAnswer: typedVal,
			lockedAnswer: lockedRawAnswer || '',
			superpowerUnlocked: !!gv.IsSuperpowerUnlocked,
			superpowerActive: !!gv.IsSuperpowerActiveOnQuestion
		};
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
