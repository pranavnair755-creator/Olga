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
	ctx.save();
	ctx.translate(x, y);
	ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
	ctx.beginPath();
	ctx.moveTo(0, -arm);
	ctx.quadraticCurveTo(arm * 0.14, -arm * 0.14, arm, 0);
	ctx.quadraticCurveTo(arm * 0.14, arm * 0.14, 0, arm);
	ctx.quadraticCurveTo(-arm * 0.14, arm * 0.14, -arm, 0);
	ctx.quadraticCurveTo(-arm * 0.14, -arm * 0.14, 0, -arm);
	ctx.closePath();
	ctx.fill();
	ctx.restore();
}

function startWinStrapSparkleBurst(isSuperpowerGold){
	stopWinStrapSparkleBurst();

	var canvas = document.getElementById('winStrapSparkleCanvas');
	if(!canvas) return;
	if(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	var ctx = canvas.getContext('2d');
	if(!ctx) return;

	var isGold = !!isSuperpowerGold;
	var TOTAL_DURATION = isGold ? 4600 : 3400;
	var PARTICLE_COUNT = isGold ? 580 : 400;
	var COLORS = isGold ? [
		{ r: 255, g: 255, b: 255 }, // Pure brilliant white
		{ r: 254, g: 249, b: 195 }, // Champagne gold shimmer
		{ r: 254, g: 240, b: 138 }, // Pale sunlit gold
		{ r: 253, g: 224, b: 71 },  // Warm broadcast gold
		{ r: 251, g: 191, b: 36 },  // Deep amber-gold
		{ r: 245, g: 158, b: 11 }   // Burnished gold flare
	] : [
		{ r: 255, g: 255, b: 255 }, // Crisp snow white
		{ r: 52,  g: 211, b: 153 }, // Christmas emerald green
		{ r: 16,  g: 185, b: 129 }, // Deep holly green
		{ r: 167, g: 243, b: 208 }, // Mint frost glint
		{ r: 248, g: 113, b: 113 }, // Festive ruby red
		{ r: 254, g: 240, b: 138 }, // Warm Christmas starlight gold
		{ r: 224, g: 242, b: 254 }  // Ice crystal shimmer
	];

	var particles = [];
	for(var i = 0; i < PARTICLE_COUNT; i++){
		var dir = (i % 2 === 0) ? -1 : 1; // Equal symmetric spread left & right
		var isAmbientShimmer = isGold ? (i >= 360) : (i >= 240);
		var spawnDelay = isAmbientShimmer
			? (240 + Math.random() * (isGold ? 2400 : 1850))
			: (Math.random() * (isGold ? 240 : 160));
		var maxLife = Math.max(850, TOTAL_DURATION - spawnDelay);
		var life = isAmbientShimmer
			? Math.min(maxLife, 1100 + Math.random() * 1100)
			: (1450 + Math.random() * Math.max(250, maxLife - 1450));
		var color = COLORS[Math.floor(Math.random() * COLORS.length)];

		particles.push({
			x: isAmbientShimmer
				? (240 + Math.random() * 1440)
				: (960 + dir * (6 + Math.random() * 76)),
			y: isAmbientShimmer
				? (34 + Math.random() * 124)
				: (96 + (Math.random() - 0.5) * 102),
			vx: isAmbientShimmer
				? (Math.random() - 0.5) * 65
				: dir * (420 + Math.pow(Math.random(), 0.72) * (isGold ? 1080 : 1020)),
			vy: isAmbientShimmer
				? (Math.random() - 0.5) * 28
				: (Math.random() - 0.5) * 68,
			size: (isGold ? 1.25 : 1.15) + Math.pow(Math.random(), 1.55) * (isGold ? 3.2 : 2.9),
			isStar: isGold ? (Math.random() < 0.28) : (Math.random() < 0.24),
			twinkleFreq: 14 + Math.random() * 22,
			phase: Math.random() * Math.PI * 2,
			delay: spawnDelay,
			life: life,
			color: color
		});
	}

	var startTime = null;
	var lastTime = null;

	function frame(ts){
		if(!startTime){
			startTime = ts;
			lastTime = ts;
		}
		var elapsed = ts - startTime;
		var dt = Math.min(0.05, (ts - lastTime) / 1000);
		lastTime = ts;

		ctx.clearRect(0, 0, 1920, 192);
		ctx.globalCompositeOperation = 'lighter';

		var drag = Math.exp(-1.55 * dt);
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

			// Keep particles gently bounded within lozenge height (34..158)
			if(p.y < 34){ p.y = 34; p.vy = Math.abs(p.vy) * 0.4; }
			if(p.y > 158){ p.y = 158; p.vy = -Math.abs(p.vy) * 0.4; }

			var u = age / p.life;
			var env = (u < 0.14) ? (u / 0.14) : (u > 0.65 ? Math.pow(1 - (u - 0.65) / 0.35, 1.4) : 1);
			var twinkle = 0.38 + 0.62 * Math.abs(Math.sin((age / 1000) * p.twinkleFreq + p.phase));
			var alpha = Math.max(0, Math.min(1, env * twinkle));
			if(alpha <= 0.02) continue;

			// Soft halo + bright stardust core
			ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + (alpha * 0.36).toFixed(3) + ')';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size * 2.3, 0, Math.PI * 2);
			ctx.fill();

			ctx.fillStyle = 'rgba(' + p.color.r + ',' + p.color.g + ',' + p.color.b + ',' + alpha.toFixed(3) + ')';
			ctx.beginPath();
			ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
			ctx.fill();

			if(p.isStar){
				drawWinStarFlare(ctx, p.x, p.y, p.size * 3.8, p.color.r, p.color.g, p.color.b, alpha * 0.92);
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

function showAmountWon(){
	var gv = window.GameVariables || {};
	var level = gv.QuestionLevel || 1;
	var baseAmount = (gv.PrizeAmounts && gv.PrizeAmounts[level - 1]) ? gv.PrizeAmounts[level - 1] : 100;
	var isSuperpowerLevel = (!window.TournamentEngine || !window.TournamentEngine.isActive) && (!window.RapidFireEngine || !window.RapidFireEngine.isActive) && (!window.GauntletEngine || !window.GauntletEngine.isActive)
		&& gv.SuperpowerEarnedOnLevel === level && (gv.SuperpowerEarnedBonus || 0) > 0;
	var bonusAmount = isSuperpowerLevel ? (gv.SuperpowerEarnedBonus || 0) : 0;
	var amount = baseAmount + bonusAmount;
	var text = (baseAmount >= 1000000 && bonusAmount === 0)
		? "$1 MILLION"
		: ("$" + new Intl.NumberFormat('en-US').format(amount));
	$('.winningsP').html(text);
	$('.totalPrizeMoneyWonDiv').html(text);
	var $bonusBadge = $('#winStrapBonusBadge');
	if($bonusBadge.length){
		if(isSuperpowerLevel){
			$bonusBadge.text('⚡ INCLUDES +$' + new Intl.NumberFormat('en-US').format(bonusAmount) + ' 2X SUPERPOWER BONUS!').show();
		} else {
			$bonusBadge.hide().text('');
		}
	}
	var $winStrap = $('.winStrapDiv');
	$winStrap.removeClass('win-sparkle-active win-superpower-gold');
	if ($winStrap.length && $winStrap[0]) {
		void $winStrap[0].offsetWidth;
	}
	stopWinStrapSparkleBurst();
	if(isSuperpowerLevel){
		$winStrap.addClass('win-superpower-gold');
	}
	$winStrap.css('opacity', 1).addClass('win-sparkle-active');
	// Fire center-to-wings particle burst right as the lozenge flips open
	window.__winSparkleDelayTimeout = setTimeout(function(){
		startWinStrapSparkleBurst(isSuperpowerLevel);
	}, 140);
	window.__winSparkleTimeout = setTimeout(function(){
		$winStrap.removeClass('win-sparkle-active');
	}, isSuperpowerLevel ? 4800 : 3250);
	return text;
}

function hideAmountWon(){
	stopWinStrapSparkleBurst();
	$('#winStrapBonusBadge').hide().text('');
	$('.winStrapDiv').removeClass('win-sparkle-active win-superpower-gold').css('opacity', 0);
}

function reduceAmountWon(){
	var gv = window.GameVariables || {};
	var level = gv.QuestionLevel || 1;
	var amounts = (gv && gv.PrizeAmounts) ? gv.PrizeAmounts : [];
	var q5Safe = amounts[4] || 1000;
	var q10Safe = amounts[9] || 32000;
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
	var wonText = "$" + new Intl.NumberFormat('en-US').format(baseWon);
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

function showTotalPrizeMoneyStrap(){
	window.GameVariables.IsTotalPrizeMoneyShowing = true;
	$('.totalPrizeMoneyDiv').css({'display': 'block', 'visibility': 'visible'}).transition({perspective:0, 'bottom':'0px'}, 500, 'ease-out');
}

function hideTotalPrizeMoneyStrap(){
	window.GameVariables.IsTotalPrizeMoneyShowing = false;
	$('.totalPrizeMoneyDiv').transition({perspective:0, 'bottom':'-450px'}, 500, 'ease-in');
}