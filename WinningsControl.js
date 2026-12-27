var __winUsFormatter = new Intl.NumberFormat('en-US');

function stopWinStrapSparkleBurst(){
	clearTimeout(window.__winSparkleDelayTimeout);
	clearTimeout(window.__winSparkleTimeout);
	if(window.__winSparkleRafId){
		cancelAnimationFrame(window.__winSparkleRafId);
		window.__winSparkleRafId = null;
	}
	var canvas = document.getElementById('winStrapSparkleCanvas');
	if(canvas){
		var ctx = canvas.getContext('2d');
		if(ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
	}
}

function drawWinStarFlare(ctx, x, y, arm, r, g, b, alpha){
	var k = arm * 0.14;
	ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
	ctx.beginPath();
	ctx.moveTo(x, y - arm);
	ctx.quadraticCurveTo(x + k, y - k, x + arm, y);
	ctx.quadraticCurveTo(x + k, y + k, x, y + arm);
	ctx.quadraticCurveTo(x - k, y + k, x - arm, y);
	ctx.quadraticCurveTo(x - k, y - k, x, y - arm);
	ctx.closePath();
	ctx.fill();
}

function startWinStrapSparkleBurst(isSuperpowerGold){
	stopWinStrapSparkleBurst();

	var canvas = document.getElementById('winStrapSparkleCanvas');
	if(!canvas) return;
	if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var ctx = canvas.getContext('2d');
	if(!ctx) return;

	var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
	var isGold = !!isSuperpowerGold;
	var TOTAL_DURATION = 2400;
	var PARTICLE_COUNT = isLite ? (isGold ? 28 : 22) : (isGold ? 170 : 144);
	var COLORS = [
		{ r: 255, g: 255, b: 255 }, // Brilliant white-gold core
		{ r: 255, g: 251, b: 235 }, // Luminous cream gold
		{ r: 254, g: 249, b: 195 }, // Champagne gold
		{ r: 254, g: 240, b: 138 }, // Sunlit gold
		{ r: 253, g: 224, b: 71 },  // Vivid broadcast gold
		{ r: 250, g: 204, b: 21 }   // Radiant pure gold
	];

	function smoothEdge(val, minEdge, maxEdge, feather){
		if(val <= minEdge || val >= maxEdge) return 0;
		var left = Math.min(1, (val - minEdge) / feather);
		var right = Math.min(1, (maxEdge - val) / feather);
		var t = Math.min(left, right);
		return t * t * (3 - 2 * t);
	}

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var dir = (i % 2 === 0) ? -1 : 1; // Equal symmetric outward flow left & right from center
		var spread = i / PARTICLE_COUNT;
		var spawnDelay = spread * 340 + (Math.random() - 0.5) * 45;
		if(spawnDelay < 0) spawnDelay = 0;
		var maxLife = Math.max(950, TOTAL_DURATION - spawnDelay);
		var life = Math.min(maxLife, 1380 + Math.random() * 680);
		var color = COLORS[Math.floor(Math.random() * COLORS.length)];
		var isStar = (i % 5 < 2);
		var baseY = 96 + (Math.random() - 0.5) * 76;

		particles.push({
			dir: dir,
			x: 960 + dir * (6 + Math.random() * 44),
			y: baseY,
			baseY: baseY,
			vx: dir * (400 + Math.pow(Math.random(), 0.85) * (isGold ? 560 : 500)),
			vy: (Math.random() - 0.5) * 18,
			driftAmp: 3 + Math.random() * 7.5,
			driftFreq: 1.2 + Math.random() * 1.4,
			driftPhase: Math.random() * Math.PI * 2,
			isStar: isStar,
			arm: (isGold ? 5.2 : 4.6) + Math.random() * 4.6,
			size: 1.15 + Math.random() * 1.25,
			streakLen: 9 + Math.random() * 14,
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

	function frame(ts){
		if(!startTime){
			startTime = ts;
			lastTime = ts;
		}
		var elapsed = ts - startTime;
		if(document.hidden){
			lastTime = ts;
			if(elapsed < TOTAL_DURATION + 120){
				window.__winSparkleRafId = requestAnimationFrame(frame);
			} else {
				ctx.clearRect(0, 0, 1920, 192);
				window.__winSparkleRafId = null;
			}
			return;
		}
		if(isLite && lastDrawTs && (ts - lastDrawTs) < 32){
			window.__winSparkleRafId = requestAnimationFrame(frame);
			return;
		}
		lastDrawTs = ts;
		var dt = Math.min(0.033, Math.max(0.001, (ts - lastTime) / 1000));
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 192);
		ctx.globalCompositeOperation = 'lighter';

		var drag = Math.exp(-0.82 * dt);
		var anyAlive = false;

		for(var i = 0; i < particles.length; i++){
			var p = particles[i];
			var age = elapsed - p.delay;
			if(age < 0){
				anyAlive = true;
				continue;
			}
			if(age >= p.life) continue;

			anyAlive = true;
			var ageSec = age / 1000;
			p.x += p.vx * dt;
			p.baseY += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;
			p.y = p.baseY + Math.sin(ageSec * p.driftFreq + p.driftPhase) * p.driftAmp;

			var edgeAlpha = smoothEdge(p.x, 80, 1840, 260) * smoothEdge(p.y, 10, 182, 34);
			if(edgeAlpha <= 0.005) continue;

			var u = age / p.life;
			var fadeIn = (u < 0.14) ? (0.5 - 0.5 * Math.cos((u / 0.14) * Math.PI)) : 1;
			var fadeOut = (u < 0.14) ? 1 : Math.pow(Math.max(0, 1 - (u - 0.14) / 0.86), 1.85);
			var shimmer = 0.84 + 0.16 * Math.sin(ageSec * p.twinkleFreq + p.phase);
			var alpha = Math.max(0, Math.min(1, fadeIn * fadeOut * shimmer * edgeAlpha));
			if(alpha <= 0.01) continue;

			if(p.isStar){
				var armNow = p.arm * (0.86 + 0.14 * shimmer) * (1 - u * 0.18);
				if(!isLite){
					var haloR = armNow * 1.45;
					var haloGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
					haloGrad.addColorStop(0, 'rgba(255,252,230,' + (alpha * 0.42).toFixed(3) + ')');
					haloGrad.addColorStop(0.45, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.14).toFixed(3) + ')');
					haloGrad.addColorStop(1, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					ctx.fillStyle = haloGrad;
					ctx.beginPath();
					ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
					ctx.fill();
				}
				drawWinStarFlare(ctx, p.x, p.y, armNow, p.color.r, p.color.g, p.color.b, alpha * 0.92);
				if(!isLite){
					drawWinStarFlare(ctx, p.x, p.y, armNow * 0.54, 255, 255, 245, Math.min(1, alpha * 0.96));
				}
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

				ctx.lineWidth = p.size * 1.25;
				ctx.lineCap = 'round';
				if(isLite){
					ctx.strokeStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.72).toFixed(3) + ')';
				} else {
					var grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
					grad.addColorStop(0, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					grad.addColorStop(0.55, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.48).toFixed(3) + ')');
					grad.addColorStop(1, 'rgba(255,253,238,' + (alpha * 0.94).toFixed(3) + ')');
					ctx.strokeStyle = grad;
				}
				ctx.beginPath();
				ctx.moveTo(tailX, tailY);
				ctx.lineTo(p.x, p.y);
				ctx.stroke();

				if(!isLite){
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.22).toFixed(3) + ')';
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
					ctx.fill();
				}
				ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha * 0.96).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
				ctx.fill();
			}
		}

		ctx.globalCompositeOperation = 'source-over';

		if(anyAlive && elapsed < TOTAL_DURATION + 120){
			window.__winSparkleRafId = requestAnimationFrame(frame);
		} else {
			ctx.clearRect(0, 0, 1920, 192);
			window.__winSparkleRafId = null;
		}
	}

	window.__winSparkleRafId = requestAnimationFrame(frame);
}

function stopShuffleLozengeParticleBurst(){
	if(window.__shuffleLozengeBurstRafId){
		cancelAnimationFrame(window.__shuffleLozengeBurstRafId);
		window.__shuffleLozengeBurstRafId = null;
	}
	clearTimeout(window.__shuffleLozengeBurstClassTimeout);
	var canvas = document.getElementById('shuffleLozengeBurstCanvas');
	if(canvas){
		var ctx = canvas.getContext('2d');
		if(ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
	}
}

function startShuffleLozengeParticleBurst(revealedAmount){
	stopShuffleLozengeParticleBurst();

	var canvas = document.getElementById('shuffleLozengeBurstCanvas');
	if(!canvas) return;
	if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var ctx = canvas.getContext('2d');
	if(!ctx) return;

	var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
	var amount = Number(revealedAmount) || 0;
	var isHighValue = amount >= 10000;
	var TOTAL_DURATION = 2500;
	var PARTICLE_COUNT = isLite ? (isHighValue ? 64 : 48) : (isHighValue ? 196 : 156);
	var CX = 960;
	var CY = 192;

	var PALETTE = [
		{ r: 255, g: 255, b: 255 },
		{ r: 254, g: 249, b: 195 },
		{ r: 253, g: 224, b: 71 },
		{ r: 245, g: 158, b: 11 },
		{ r: 110, g: 231, b: 183 },
		{ r: 52,  g: 211, b: 153 }
	];

	function smoothEdge(val, minEdge, maxEdge, feather){
		if(val <= minEdge || val >= maxEdge) return 0;
		var left = Math.min(1, (val - minEdge) / feather);
		var right = Math.min(1, (maxEdge - val) / feather);
		var t = Math.min(left, right);
		return t * t * (3 - 2 * t);
	}

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var isWaveTwo = i >= Math.floor(PARTICLE_COUNT * 0.65);
		var angle = (i / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
		var originX = CX + (Math.random() - 0.5) * 290;
		var originY = CY + (Math.random() - 0.5) * 40;
		var speedBase = isWaveTwo ? (145 + Math.random() * 290) : (230 + Math.pow(Math.random(), 0.8) * (isHighValue ? 560 : 480));
		var vx = Math.cos(angle) * speedBase * 1.42;
		var vy = Math.sin(angle) * speedBase * 0.68;
		var color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
		var kind = (i % 6 === 0) ? 'star' : ((i % 4 === 0) ? 'orb' : 'spark');

		particles.push({
			x: originX,
			y: originY,
			vx: vx,
			vy: vy,
			kind: kind,
			radius: kind === 'orb' ? (2.2 + Math.random() * 3.4) : (1.35 + Math.random() * 2.0),
			arm: (isHighValue ? 6.2 : 5.0) + Math.random() * 6.8,
			delay: isWaveTwo ? (140 + Math.random() * 300) : (Math.random() * 140),
			life: isWaveTwo ? (1250 + Math.random() * 780) : (1150 + Math.random() * 820),
			twinkleFreq: 2.0 + Math.random() * 1.6,
			phase: Math.random() * Math.PI * 2,
			color: color
		});
	}

	var startTime = null;
	var lastTime = null;
	var lastDrawTs = 0;

	function frame(ts){
		if(!startTime){
			startTime = ts;
			lastTime = ts;
		}
		var elapsed = ts - startTime;
		if(document.hidden){
			lastTime = ts;
			if(elapsed < TOTAL_DURATION + 120){
				window.__shuffleLozengeBurstRafId = requestAnimationFrame(frame);
			} else {
				ctx.clearRect(0, 0, 1920, 384);
				window.__shuffleLozengeBurstRafId = null;
			}
			return;
		}
		if(isLite && lastDrawTs && (ts - lastDrawTs) < 32){
			window.__shuffleLozengeBurstRafId = requestAnimationFrame(frame);
			return;
		}
		lastDrawTs = ts;
		var dt = Math.min(0.033, Math.max(0.001, (ts - lastTime) / 1000));
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 384);
		ctx.globalCompositeOperation = 'lighter';

		if(elapsed < 760){
			var uFlash = elapsed / 760;
			var easedFlash = 1 - Math.pow(1 - uFlash, 2.4);
			var flashAlpha = Math.pow(1 - uFlash, 2.35);
			var haloRx = 240 + easedFlash * 540;
			var haloRy = 60 + easedFlash * 108;

			ctx.save();
			ctx.translate(CX, CY);
			ctx.scale(1, haloRy / haloRx);
			if(isLite){
				ctx.fillStyle = 'rgba(253, 224, 71, ' + (flashAlpha * 0.25).toFixed(3) + ')';
			} else {
				var radial = ctx.createRadialGradient(0, 0, 8, 0, 0, haloRx);
				radial.addColorStop(0, 'rgba(255, 255, 255, ' + (flashAlpha * 0.52).toFixed(3) + ')');
				radial.addColorStop(0.28, 'rgba(253, 224, 71, ' + (flashAlpha * 0.36).toFixed(3) + ')');
				radial.addColorStop(0.62, 'rgba(52, 211, 153, ' + (flashAlpha * 0.20).toFixed(3) + ')');
				radial.addColorStop(1, 'rgba(16, 185, 129, 0)');
				ctx.fillStyle = radial;
			}
			ctx.beginPath();
			ctx.arc(0, 0, haloRx, 0, Math.PI * 2);
			ctx.fill();

			if(uFlash < 0.88){
				var ringU = uFlash / 0.88;
				var ringAlpha = Math.pow(1 - ringU, 1.9) * 0.62;
				ctx.strokeStyle = 'rgba(254, 240, 138, ' + ringAlpha.toFixed(3) + ')';
				ctx.lineWidth = Math.max(1.2, 5.0 * (1 - ringU));
				ctx.beginPath();
				ctx.arc(0, 0, 86 + easedFlash * 560, 0, Math.PI * 2);
				ctx.stroke();
			}
			ctx.restore();
		}

		var drag = Math.exp(-1.75 * dt);
		var anyAlive = elapsed < 760;

		for(var i = 0; i < particles.length; i++){
			var p = particles[i];
			var age = elapsed - p.delay;
			if(age < 0){
				anyAlive = true;
				continue;
			}
			if(age >= p.life) continue;

			anyAlive = true;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;
			p.vy -= 12 * dt;

			var edgeAlpha = smoothEdge(p.x, 30, 1890, 220) * smoothEdge(p.y, 12, 372, 62);
			if(edgeAlpha <= 0.005) continue;

			var u = age / p.life;
			var fadeIn = (u < 0.14) ? (0.5 - 0.5 * Math.cos((u / 0.14) * Math.PI)) : 1;
			var fadeOut = (u < 0.14) ? 1 : Math.pow(Math.max(0, 1 - (u - 0.14) / 0.86), 1.85);
			var twinkle = 0.82 + 0.18 * Math.sin((age / 1000) * p.twinkleFreq + p.phase);
			var alpha = Math.max(0, Math.min(1, fadeIn * fadeOut * twinkle * edgeAlpha));
			if(alpha <= 0.01) continue;

			if(p.kind === 'star'){
				var armNow = p.arm * (0.84 + 0.16 * twinkle) * (1 - u * 0.28);
				if(!isLite){
					var haloR = armNow * 1.5;
					var sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
					sg.addColorStop(0, 'rgba(255,255,255,' + (alpha * 0.36).toFixed(3) + ')');
					sg.addColorStop(0.5, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.12).toFixed(3) + ')');
					sg.addColorStop(1, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					ctx.fillStyle = sg;
					ctx.beginPath();
					ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
					ctx.fill();
				}
				drawWinStarFlare(ctx, p.x, p.y, armNow * 1.32, p.color.r, p.color.g, p.color.b, alpha * 0.84);
				if(!isLite){
					drawWinStarFlare(ctx, p.x, p.y, armNow * 0.62, 255, 255, 255, Math.min(1, alpha));
				}
			} else if(p.kind === 'orb'){
				var glowR = p.radius * (2.5 + (1 - u) * 0.8);
				if(isLite){
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.32).toFixed(3) + ')';
				} else {
					var og = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
					og.addColorStop(0, 'rgba(255,255,255,' + (alpha * 0.55).toFixed(3) + ')');
					og.addColorStop(0.42, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.28).toFixed(3) + ')');
					og.addColorStop(1, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					ctx.fillStyle = og;
				}
				ctx.beginPath();
				ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
				ctx.fill();

				ctx.fillStyle = 'rgba(255, 255, 255, ' + (alpha * 0.92).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.radius * 0.68, 0, Math.PI * 2);
				ctx.fill();
			} else {
				var tailX = p.x - p.vx * 0.048;
				var tailY = p.y - p.vy * 0.048;
				ctx.lineWidth = p.radius * 1.3;
				ctx.lineCap = 'round';
				if(isLite){
					ctx.strokeStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.72).toFixed(3) + ')';
				} else {
					var sGrad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
					sGrad.addColorStop(0, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
					sGrad.addColorStop(0.58, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.54).toFixed(3) + ')');
					sGrad.addColorStop(1, 'rgba(255, 255, 255, ' + Math.min(1, alpha * 0.96).toFixed(3) + ')');
					ctx.strokeStyle = sGrad;
				}
				ctx.beginPath();
				ctx.moveTo(tailX, tailY);
				ctx.lineTo(p.x, p.y);
				ctx.stroke();

				if(!isLite){
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.24).toFixed(3) + ')';
					ctx.beginPath();
					ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
					ctx.fill();
				}
			}
		}

		ctx.globalCompositeOperation = 'source-over';

		if(anyAlive && elapsed < TOTAL_DURATION + 120){
			window.__shuffleLozengeBurstRafId = requestAnimationFrame(frame);
		} else {
			ctx.clearRect(0, 0, 1920, 384);
			window.__shuffleLozengeBurstRafId = null;
		}
	}

	window.__shuffleLozengeBurstRafId = requestAnimationFrame(frame);
}

function showAmountWon(){
	var gv = window.GameVariables || {};
	var level = gv.QuestionLevel || 1;
	var baseAmount = (gv.PrizeAmounts && gv.PrizeAmounts[level - 1]) ? gv.PrizeAmounts[level - 1] : 500;
	var isSuperpowerLevel = (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)
		&& gv.SuperpowerEarnedOnLevel === level && (gv.SuperpowerEarnedBonus || 0) > 0;
	var bonusAmount = isSuperpowerLevel ? (gv.SuperpowerEarnedBonus || 0) : 0;
	var amount = baseAmount + bonusAmount;
	var fmtWin = function(val, allowTop){
		return (typeof window.formatMoneyForLanguage === 'function')
			? window.formatMoneyForLanguage(val, undefined, { allowTopLabel: !!allowTop })
			: ((allowTop && val >= 1000000) ? "Pts 1 MILLION" : ("Pts " + __winUsFormatter.format(val)));
	};
	var text = fmtWin(amount, baseAmount >= 1000000 && bonusAmount === 0);
	$('.winningsP').html(text);
	$('.totalPrizeMoneyWonDiv').html(text);
	var $bonusBadge = $('#winStrapBonusBadge');
	if($bonusBadge.length){
		if(isSuperpowerLevel){
			$bonusBadge.text('⚡ INCLUDES +' + fmtWin(bonusAmount, false) + ' 2X SUPERPOWER BONUS!').show();
		} else {
			$bonusBadge.hide().text('');
		}
	}
	var $winStrap = $('.winStrapDiv');
	clearTimeout(window.__winSparkleDelayTimeout);
	clearTimeout(window.__winSparkleTimeout);
	$winStrap.removeClass('win-sparkle-active win-superpower-gold');
	if ($winStrap.length && $winStrap[0]) {
		void $winStrap[0].offsetWidth;
	}
	stopWinStrapSparkleBurst();
	if(isSuperpowerLevel){
		$winStrap.addClass('win-superpower-gold');
	}
	$winStrap.css({ opacity: 1, 'pointer-events': 'auto' }).addClass('win-sparkle-active win-is-visible');
	window.__winSparkleDelayTimeout = setTimeout(function(){
		startWinStrapSparkleBurst(isSuperpowerLevel);
	}, 90);
	window.__winSparkleTimeout = setTimeout(function(){
		$winStrap.removeClass('win-sparkle-active');
	}, 3100);
	return text;
}

function hideAmountWon(){
	clearTimeout(window.__winSparkleDelayTimeout);
	clearTimeout(window.__winSparkleTimeout);
	stopWinStrapSparkleBurst();
	stopShuffleLozengeParticleBurst();
	$('#winStrapBonusBadge').hide().text('');
	$('.winStrapDiv').removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega win-is-visible').css({ opacity: 0, 'pointer-events': 'none' });
}

function reduceAmountWon(){
	var gv = window.GameVariables || {};
	var level = gv.QuestionLevel || 1;
	var amounts = (gv && gv.PrizeAmounts) ? gv.PrizeAmounts : [];
	var q5Safe = amounts[4] || 2500;
	var q10Safe = amounts[9] || 50000;
	var baseWon = 0;
	if(level <= 5){
		baseWon = 0;
	}
	else if(level <= 10){
		baseWon = q5Safe;
	}
	else {
		baseWon = q10Safe;
	}
	var wonText = (typeof window.formatMoneyForLanguage === 'function')
		? window.formatMoneyForLanguage(baseWon)
		: ("Pts " + __winUsFormatter.format(baseWon));
	$('.totalPrizeMoneyWonDiv').html(wonText);
	$('.winningsP').html(wonText);
	return wonText;
}

function showMillionaireTitleStrap(){
	$('.millionaireWinnerTitleDiv').transition({perspective:0, 'bottom':'0px'}, 500, 'ease-out');
}

function hideMillionaireTitleStrap(){
	$('.millionaireWinnerTitleDiv').transition({perspective:0, 'bottom':'-300px'}, 500, 'ease-in');
}

function stopTpmGoldParticles(){
	clearTimeout(window.__tpmParticleDelayTimeout);
	clearTimeout(window.__tpmRevealTimeout);
	if(window.__tpmParticleRafId){
		cancelAnimationFrame(window.__tpmParticleRafId);
		window.__tpmParticleRafId = null;
	}
	if(window.__tpmCountRafId){
		cancelAnimationFrame(window.__tpmCountRafId);
		window.__tpmCountRafId = null;
	}
	if(window.__tpmFinalPrizeText && $('.totalPrizeMoneyWonDiv').length){
		$('.totalPrizeMoneyWonDiv').text(window.__tpmFinalPrizeText);
		window.__tpmFinalPrizeText = null;
	}
	var canvas = document.getElementById('tpmGoldParticleCanvas');
	if(canvas){
		var ctx = canvas.getContext('2d');
		if(ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
	}
}

function startTpmGoldParticles(){
	clearTimeout(window.__tpmParticleDelayTimeout);
	if(window.__tpmParticleRafId){
		cancelAnimationFrame(window.__tpmParticleRafId);
		window.__tpmParticleRafId = null;
	}

	var canvas = document.getElementById('tpmGoldParticleCanvas');
	if(!canvas) return;
	if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var ctx = canvas.getContext('2d');
	if(!ctx) return;

	var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();
	var TOTAL_DURATION = 4400;
	var PARTICLE_COUNT = isLite ? 18 : 76;
	var COLORS = [
		{ r: 255, g: 253, b: 235 },
		{ r: 254, g: 249, b: 195 },
		{ r: 254, g: 240, b: 138 },
		{ r: 253, g: 224, b: 71 },
		{ r: 251, g: 191, b: 36 },
		{ r: 245, g: 158, b: 11 }
	];

	function smoothEdge(val, minEdge, maxEdge, feather){
		if(val <= minEdge || val >= maxEdge) return 0;
		var left = Math.min(1, (val - minEdge) / feather);
		var right = Math.min(1, (maxEdge - val) / feather);
		var t = Math.min(left, right);
		return t * t * (3 - 2 * t);
	}

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var isBurst = i < (isLite ? 14 : 36);
		var dir = (i % 2 === 0) ? -1 : 1;
		var delay = isBurst ? (Math.random() * 280) : (160 + Math.random() * 1950);
		var life = isBurst ? (1850 + Math.random() * 1150) : (1450 + Math.random() * 1150);
		var color = COLORS[Math.floor(Math.random() * COLORS.length)];
		var startX = isBurst ? (960 + dir * (24 + Math.random() * 200)) : (360 + Math.random() * 1200);

		particles.push({
			x: startX,
			baseX: startX,
			y: isBurst ? (256 + (Math.random() - 0.5) * 84) : (155 + Math.random() * 195),
			vx: isBurst ? (dir * (68 + Math.random() * 195)) : ((Math.random() - 0.5) * 26),
			vy: isBurst ? (-22 - Math.random() * 46) : (-14 - Math.random() * 26),
			swayAmp: isBurst ? (4 + Math.random() * 8) : (6 + Math.random() * 12),
			swayFreq: 0.9 + Math.random() * 1.1,
			swayPhase: Math.random() * Math.PI * 2,
			size: 1.2 + Math.pow(Math.random(), 1.6) * 2.6,
			twinkleFreq: 1.8 + Math.random() * 1.4,
			phase: Math.random() * Math.PI * 2,
			delay: delay,
			life: life,
			color: color
		});
	}

	var startTime = null;
	var lastTime = null;
	var lastDrawTs = 0;

	function frame(ts){
		if(!startTime){
			startTime = ts;
			lastTime = ts;
		}
		var elapsed = ts - startTime;
		if(document.hidden){
			lastTime = ts;
			if(elapsed < TOTAL_DURATION + 120){
				window.__tpmParticleRafId = requestAnimationFrame(frame);
			} else {
				ctx.clearRect(0, 0, 1920, 387);
				window.__tpmParticleRafId = null;
			}
			return;
		}
		if(isLite && lastDrawTs && (ts - lastDrawTs) < 34){
			window.__tpmParticleRafId = requestAnimationFrame(frame);
			return;
		}
		lastDrawTs = ts;
		var dt = Math.min(0.033, Math.max(0.001, (ts - lastTime) / 1000));
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 387);
		ctx.globalCompositeOperation = 'lighter';

		var drag = Math.exp(-0.98 * dt);
		var anyAlive = false;

		for(var i = 0; i < particles.length; i++){
			var p = particles[i];
			var age = elapsed - p.delay;
			if(age < 0){
				anyAlive = true;
				continue;
			}
			if(age >= p.life) continue;

			anyAlive = true;
			var ageSec = age / 1000;
			p.baseX += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;
			p.x = p.baseX + Math.sin(ageSec * p.swayFreq + p.swayPhase) * p.swayAmp;

			var edgeAlpha = smoothEdge(p.x, 40, 1880, 180) * smoothEdge(p.y, 16, 375, 54);
			if(edgeAlpha <= 0.005) continue;

			var u = age / p.life;
			var fadeIn = (u < 0.2) ? (0.5 - 0.5 * Math.cos((u / 0.2) * Math.PI)) : 1;
			var fadeOut = (u < 0.55) ? 1 : Math.pow(Math.max(0, 1 - (u - 0.55) / 0.45), 1.85);
			var twinkle = 0.78 + 0.22 * Math.sin(ageSec * p.twinkleFreq + p.phase);
			var alpha = Math.max(0, Math.min(0.84, fadeIn * fadeOut * twinkle * edgeAlpha * 0.8));
			if(alpha <= 0.01) continue;

			if(!isLite){
				var haloR = p.size * 2.8;
				var tg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
				tg.addColorStop(0, 'rgba(255,253,235,' + (alpha * 0.42).toFixed(3) + ')');
				tg.addColorStop(0.45, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.16).toFixed(3) + ')');
				tg.addColorStop(1, 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',0)');
				ctx.fillStyle = tg;
				ctx.beginPath();
				ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
				ctx.fill();
			}

			ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + alpha.toFixed(3) + ')';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
			ctx.fill();
		}

		ctx.globalCompositeOperation = 'source-over';

		if(anyAlive && elapsed < TOTAL_DURATION + 120){
			window.__tpmParticleRafId = requestAnimationFrame(frame);
		} else {
			ctx.clearRect(0, 0, 1920, 387);
			window.__tpmParticleRafId = null;
		}
	}

	window.__tpmParticleRafId = requestAnimationFrame(frame);
}

function showTotalPrizeMoneyStrap(overrideText){
	stopTpmGoldParticles();
	window.GameVariables.IsTotalPrizeMoneyShowing = true;

	var $tpm = $('.totalPrizeMoneyDiv');
	var $wonEl = $('.totalPrizeMoneyWonDiv');
	if(overrideText !== undefined && overrideText !== null && String(overrideText).trim() !== ''){
		var formattedOverride = (typeof overrideText === 'number')
			? (typeof window.formatMoneyForLanguage === 'function'
				? window.formatMoneyForLanguage(overrideText, undefined, { allowTopLabel: true })
				: (overrideText >= 1000000 ? 'Pts 1 MILLION' : ('Pts ' + __winUsFormatter.format(overrideText))))
			: String(overrideText).trim();
		$wonEl.text(formattedOverride);
	}
	var defaultZero = (typeof window.formatMoneyForLanguage === 'function') ? window.formatMoneyForLanguage(0) : 'Pts 0';
	var finalText = ($wonEl.text() || defaultZero).trim();
	var isMillionText = /million|millón|milhão|млн|100万|100만|10\s*लाख|10\s*লক্ষ|10\s*లక్షలు|10\s*ಲಕ್ಷ|10\s*ലക്ഷം|10\s*லட்சம்|1\s*مليون/i.test(finalText);
	var digitsOnly = finalText.replace(/[^0-9]/g, '');
	var numericAmount = isMillionText ? 1000000 : (parseInt(digitsOnly, 10) || 0);
	var hasWinnings = numericAmount > 0;
	var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

	$tpm.removeClass('tpm-reveal-active tpm-won');
	if($tpm.length && $tpm[0]){
		void $tpm[0].offsetWidth;
	}
	if(hasWinnings){
		$tpm.addClass('tpm-won tpm-reveal-active');
	}

	$tpm.css({'display': 'block', 'visibility': 'visible'}).stop(true, false).transition({perspective:0, 'bottom':'0px'}, 500, 'ease-out');

	if(hasWinnings && !reduceMotion){
		window.__tpmFinalPrizeText = finalText;
		var countDuration = 520;
		var startVal = Math.floor(numericAmount * 0.25);
		var countStart = null;
		var lastCountTs = 0;
		var isLite = typeof window.isLitePerformanceMode === 'function' && window.isLitePerformanceMode();

		function stepCount(ts){
			if(!window.GameVariables || !window.GameVariables.IsTotalPrizeMoneyShowing){
				$wonEl.text(finalText);
				window.__tpmFinalPrizeText = null;
				window.__tpmCountRafId = null;
				return;
			}
			if(!countStart) countStart = ts;
			var p = Math.min(1, (ts - countStart) / countDuration);
			if(isLite && p < 1 && lastCountTs && (ts - lastCountTs) < 34){
				window.__tpmCountRafId = requestAnimationFrame(stepCount);
				return;
			}
			lastCountTs = ts;
			var eased = 1 - Math.pow(1 - p, 3);
			if(p < 1){
				var currentVal = Math.round(startVal + (numericAmount - startVal) * eased);
				$wonEl.text(typeof window.formatMoneyForLanguage === 'function'
					? window.formatMoneyForLanguage(currentVal)
					: ('Pts ' + __winUsFormatter.format(currentVal)));
				window.__tpmCountRafId = requestAnimationFrame(stepCount);
			} else {
				$wonEl.text(finalText);
				window.__tpmFinalPrizeText = null;
				window.__tpmCountRafId = null;
			}
		}
		window.__tpmCountRafId = requestAnimationFrame(stepCount);

		window.__tpmParticleDelayTimeout = setTimeout(function(){
			if(window.GameVariables && window.GameVariables.IsTotalPrizeMoneyShowing){
				startTpmGoldParticles();
			}
		}, 240);

		window.__tpmRevealTimeout = setTimeout(function(){
			$tpm.removeClass('tpm-reveal-active');
		}, 5400);
	}
}

function hideTotalPrizeMoneyStrap(){
	stopTpmGoldParticles();
	window.__tpmFinalPrizeText = null;
	window.GameVariables.IsTotalPrizeMoneyShowing = false;
	$('.totalPrizeMoneyDiv').removeClass('tpm-reveal-active tpm-won').transition({perspective:0, 'bottom':'-450px'}, 500, 'ease-in');
}