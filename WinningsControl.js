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
	var TOTAL_DURATION = 2000;
	var PARTICLE_COUNT = isLite ? (isGold ? 28 : 22) : (isGold ? 180 : 150);
	var COLORS = [
		{ r: 255, g: 255, b: 255 }, // Brilliant white-gold core
		{ r: 255, g: 251, b: 235 }, // Luminous cream gold
		{ r: 254, g: 249, b: 195 }, // Champagne gold
		{ r: 254, g: 240, b: 138 }, // Sunlit gold
		{ r: 253, g: 224, b: 71 },  // Vivid broadcast gold
		{ r: 250, g: 204, b: 21 }   // Radiant pure gold
	];

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var dir = (i % 2 === 0) ? -1 : 1; // Equal symmetric outward flow left & right from center
		var spawnDelay = Math.random() * 200;
		var maxLife = Math.max(700, TOTAL_DURATION - spawnDelay);
		var life = Math.min(maxLife, 1150 + Math.random() * 650);
		var color = COLORS[Math.floor(Math.random() * COLORS.length)];
		var isStar = (i % 5 < 2);

		particles.push({
			dir: dir,
			x: 960 + dir * (3 + Math.random() * 34),
			y: 96 + (Math.random() - 0.5) * 86,
			vx: dir * (480 + Math.pow(Math.random(), 0.78) * (isGold ? 680 : 620)),
			vy: (Math.random() - 0.5) * 32,
			isStar: isStar,
			arm: (isGold ? 5.2 : 4.8) + Math.random() * 5.0,
			size: 1.2 + Math.random() * 1.3,
			streakLen: 7 + Math.random() * 12,
			twinkleFreq: 4 + Math.random() * 5,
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
		var dt = Math.min(0.05, (ts - lastTime) / 1000);
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 192);
		ctx.globalCompositeOperation = 'lighter';

		var drag = Math.exp(-0.92 * dt);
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
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;

			if(p.y < 36){ p.y = 36; p.vy = Math.abs(p.vy) * 0.35; }
			if(p.y > 156){ p.y = 156; p.vy = -Math.abs(p.vy) * 0.35; }
			if(p.x < 130 || p.x > 1790) continue;

			var u = age / p.life;
			var env = (u < 0.1) ? (u / 0.1) : Math.pow(1 - (u - 0.1) / 0.9, 1.2);
			var shimmer = 0.8 + 0.2 * Math.sin((age / 1000) * p.twinkleFreq + p.phase);
			var alpha = Math.max(0, Math.min(1, env * shimmer));
			if(alpha <= 0.02) continue;

			if(p.isStar){
				var armNow = p.arm * (0.82 + 0.18 * shimmer);
				drawWinStarFlare(ctx, p.x, p.y, armNow, p.color.r, p.color.g, p.color.b, alpha);
				if(!isLite){
					drawWinStarFlare(ctx, p.x, p.y, armNow * 0.56, 255, 255, 240, Math.min(1, alpha * 0.96));
				}
				ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, 1.25, 0, Math.PI * 2);
				ctx.fill();
			} else {
				var tailX = p.x - p.dir * p.streakLen * Math.min(1.15, Math.abs(p.vx) / 340);
				var midX = (tailX + p.x) * 0.5;
				ctx.lineWidth = p.size * 1.25;
				ctx.lineCap = 'round';
				ctx.strokeStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.52).toFixed(3) + ')';
				ctx.beginPath();
				ctx.moveTo(tailX, p.y);
				ctx.lineTo(midX, p.y);
				ctx.stroke();

				ctx.strokeStyle = 'rgba(255,252,230,' + (alpha * 0.94).toFixed(3) + ')';
				ctx.beginPath();
				ctx.moveTo(midX, p.y);
				ctx.lineTo(p.x, p.y);
				ctx.stroke();

				ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, alpha * 0.98).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size * 0.95, 0, Math.PI * 2);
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
	var TOTAL_DURATION = 2250;
	var PARTICLE_COUNT = isLite ? (isHighValue ? 64 : 48) : (isHighValue ? 210 : 165);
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

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var angle = Math.random() * Math.PI * 2;
		var originX = CX + (Math.random() - 0.5) * 320;
		var originY = CY + (Math.random() - 0.5) * 44;
		var isWaveTwo = i >= Math.floor(PARTICLE_COUNT * 0.68);
		var speedBase = isWaveTwo ? (160 + Math.random() * 320) : (260 + Math.pow(Math.random(), 0.72) * (isHighValue ? 640 : 540));
		var vx = Math.cos(angle) * speedBase * 1.45;
		var vy = Math.sin(angle) * speedBase * 0.72;
		var color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
		var kind = (i % 6 === 0) ? 'star' : ((i % 4 === 0) ? 'orb' : 'spark');

		particles.push({
			x: originX,
			y: originY,
			px: originX,
			py: originY,
			vx: vx,
			vy: vy,
			kind: kind,
			radius: kind === 'orb' ? (2.4 + Math.random() * 3.8) : (1.4 + Math.random() * 2.2),
			arm: (isHighValue ? 6.5 : 5.2) + Math.random() * 7.5,
			delay: isWaveTwo ? (120 + Math.random() * 260) : (Math.random() * 75),
			life: isWaveTwo ? (1100 + Math.random() * 850) : (950 + Math.random() * 850),
			twinkleFreq: 6 + Math.random() * 9,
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
		var dt = Math.min(0.05, (ts - lastTime) / 1000);
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 384);
		ctx.globalCompositeOperation = 'lighter';

		if(elapsed < 680){
			var uFlash = elapsed / 680;
			var flashAlpha = Math.pow(1 - uFlash, 2.1);
			var haloRx = 260 + uFlash * 520;
			var haloRy = 64 + uFlash * 105;

			ctx.save();
			ctx.translate(CX, CY);
			ctx.scale(1, haloRy / haloRx);
			if(isLite){
				ctx.fillStyle = 'rgba(253, 224, 71, ' + (flashAlpha * 0.28).toFixed(3) + ')';
			} else {
				var radial = ctx.createRadialGradient(0, 0, 8, 0, 0, haloRx);
				radial.addColorStop(0, 'rgba(255, 255, 255, ' + (flashAlpha * 0.58).toFixed(3) + ')');
				radial.addColorStop(0.28, 'rgba(253, 224, 71, ' + (flashAlpha * 0.42).toFixed(3) + ')');
				radial.addColorStop(0.62, 'rgba(52, 211, 153, ' + (flashAlpha * 0.24).toFixed(3) + ')');
				radial.addColorStop(1, 'rgba(16, 185, 129, 0)');
				ctx.fillStyle = radial;
			}
			ctx.beginPath();
			ctx.arc(0, 0, haloRx, 0, Math.PI * 2);
			ctx.fill();

			if(uFlash < 0.85){
				var ringAlpha = Math.pow(1 - uFlash / 0.85, 1.5) * 0.72;
				ctx.strokeStyle = 'rgba(254, 240, 138, ' + ringAlpha.toFixed(3) + ')';
				ctx.lineWidth = Math.max(1.5, 5.5 * (1 - uFlash));
				ctx.beginPath();
				ctx.arc(0, 0, 90 + uFlash * 560, 0, Math.PI * 2);
				ctx.stroke();
			}
			ctx.restore();
		}

		var drag = Math.exp(-2.15 * dt);
		var anyAlive = elapsed < 680;

		for(var i = 0; i < particles.length; i++){
			var p = particles[i];
			var age = elapsed - p.delay;
			if(age < 0){
				anyAlive = true;
				continue;
			}
			if(age >= p.life) continue;

			anyAlive = true;
			p.px = p.x;
			p.py = p.y;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;
			p.vy -= 18 * dt;

			var u = age / p.life;
			var env = u < 0.08 ? (u / 0.08) : Math.pow(1 - (u - 0.08) / 0.92, 1.35);
			var twinkle = 0.68 + 0.32 * Math.sin((age / 1000) * p.twinkleFreq + p.phase);
			var alpha = Math.max(0, Math.min(1, env * twinkle));
			if(alpha <= 0.02) continue;

			if(p.kind === 'star'){
				var armNow = p.arm * (0.72 + 0.28 * twinkle) * (1 - u * 0.35);
				drawWinStarFlare(ctx, p.x, p.y, armNow * 1.4, p.color.r, p.color.g, p.color.b, alpha * 0.82);
				if(!isLite){
					drawWinStarFlare(ctx, p.x, p.y, armNow * 0.65, 255, 255, 255, Math.min(1, alpha));
				}
			} else if(p.kind === 'orb'){
				var glowR = p.radius * (2.6 + (1 - u) * 0.9);
				ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.34).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
				ctx.fill();

				ctx.fillStyle = 'rgba(255, 255, 255, ' + (alpha * 0.92).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.radius * 0.72, 0, Math.PI * 2);
				ctx.fill();
			} else {
				var tailX = p.x - p.vx * 0.042;
				var tailY = p.y - p.vy * 0.042;
				var midX = (tailX + p.x) * 0.5;
				var midY = (tailY + p.y) * 0.5;
				ctx.lineWidth = p.radius * 1.35;
				ctx.lineCap = 'round';
				ctx.strokeStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.58).toFixed(3) + ')';
				ctx.beginPath();
				ctx.moveTo(tailX, tailY);
				ctx.lineTo(midX, midY);
				ctx.stroke();

				ctx.strokeStyle = 'rgba(255, 255, 255, ' + Math.min(1, alpha * 0.96).toFixed(3) + ')';
				ctx.beginPath();
				ctx.moveTo(midX, midY);
				ctx.lineTo(p.x, p.y);
				ctx.stroke();

				if(!isLite){
					ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.36).toFixed(3) + ')';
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
	var isSuperpowerLevel = (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.GauntletEngine || !window.GauntletEngine.isActive) && (!window.ShuffleEngine || !window.ShuffleEngine.isActive)
		&& gv.SuperpowerEarnedOnLevel === level && (gv.SuperpowerEarnedBonus || 0) > 0;
	var bonusAmount = isSuperpowerLevel ? (gv.SuperpowerEarnedBonus || 0) : 0;
	var amount = baseAmount + bonusAmount;
	var text = (baseAmount >= 1000000 && bonusAmount === 0)
		? "$1 MILLION"
		: ("$" + __winUsFormatter.format(amount));
	$('.winningsP').html(text);
	$('.totalPrizeMoneyWonDiv').html(text);
	var $bonusBadge = $('#winStrapBonusBadge');
	if($bonusBadge.length){
		if(isSuperpowerLevel){
			$bonusBadge.text('⚡ INCLUDES +$' + __winUsFormatter.format(bonusAmount) + ' 2X SUPERPOWER BONUS!').show();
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
	$winStrap.css('opacity', 1).addClass('win-sparkle-active');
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
	$('.winStrapDiv').removeClass('win-sparkle-active win-superpower-gold win-shuffle-burst win-jumped-out win-value-low win-value-high win-value-mega').css('opacity', 0);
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
	var wonText = "$" + __winUsFormatter.format(baseWon);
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
	var TOTAL_DURATION = 4200;
	var PARTICLE_COUNT = isLite ? 18 : 76;
	var COLORS = [
		{ r: 255, g: 253, b: 235 },
		{ r: 254, g: 249, b: 195 },
		{ r: 254, g: 240, b: 138 },
		{ r: 253, g: 224, b: 71 },
		{ r: 251, g: 191, b: 36 },
		{ r: 245, g: 158, b: 11 }
	];

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var isBurst = i < (isLite ? 14 : 36);
		var dir = (i % 2 === 0) ? -1 : 1;
		var delay = isBurst ? (Math.random() * 220) : (180 + Math.random() * 1900);
		var life = isBurst ? (1600 + Math.random() * 1200) : (1300 + Math.random() * 1100);
		var color = COLORS[Math.floor(Math.random() * COLORS.length)];

		particles.push({
			x: isBurst ? (960 + dir * (24 + Math.random() * 210)) : (360 + Math.random() * 1200),
			y: isBurst ? (256 + (Math.random() - 0.5) * 86) : (150 + Math.random() * 200),
			vx: isBurst ? (dir * (75 + Math.random() * 220)) : ((Math.random() - 0.5) * 32),
			vy: isBurst ? (-26 - Math.random() * 52) : (-16 - Math.random() * 30),
			size: 1.2 + Math.pow(Math.random(), 1.6) * 2.7,
			twinkleFreq: 5 + Math.random() * 9,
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
		var dt = Math.min(0.05, (ts - lastTime) / 1000);
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 387);
		ctx.globalCompositeOperation = 'lighter';

		var drag = Math.exp(-1.15 * dt);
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
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.vx *= drag;
			p.vy *= drag;

			var u = age / p.life;
			var env = (u < 0.18) ? (u / 0.18) : (u > 0.6 ? Math.pow(1 - (u - 0.6) / 0.4, 1.5) : 1);
			var twinkle = 0.45 + 0.55 * Math.abs(Math.sin((age / 1000) * p.twinkleFreq + p.phase));
			var alpha = Math.max(0, Math.min(0.85, env * twinkle * 0.78));
			if(alpha <= 0.02) continue;

			if(!isLite){
				ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.34).toFixed(3) + ')';
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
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
			? (overrideText >= 1000000 ? '$1 MILLION' : ('$' + __winUsFormatter.format(overrideText)))
			: String(overrideText).trim();
		$wonEl.text(formattedOverride);
	}
	var finalText = ($wonEl.text() || '$0').trim();
	var isMillionText = /million/i.test(finalText);
	var digitsOnly = finalText.replace(/[^0-9]/g, '');
	var numericAmount = isMillionText ? 1000000 : (parseInt(digitsOnly, 10) || 0);
	var hasWinnings = numericAmount > 0;
	var prefixMatch = finalText.match(/^([^0-9]*)/);
	var prefix = (prefixMatch && prefixMatch[1]) ? prefixMatch[1] : '$';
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
				$wonEl.text(prefix + __winUsFormatter.format(currentVal));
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