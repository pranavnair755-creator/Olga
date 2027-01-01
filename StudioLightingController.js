/* ============================================================================
   WWTBAM 20th-Anniversary Dynamic Studio Lighting & Game-Phase Controller
   Centralizes studio architecture colors, overhead beams, radial screen rays,
   tier accents, floor ribbon gold, and smooth phase transitions across all modes.
   ============================================================================ */
(function(global) {
	'use strict';

	function hexToRgb(hex) {
		var clean = String(hex || '#38bdf8').replace('#', '').trim();
		if (clean.length === 3) {
			clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
		}
		var num = parseInt(clean, 16);
		if (isNaN(num)) return { r: 56, g: 189, b: 248 };
		return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
	}

	function rgba(hexOrRgb, alpha) {
		var rgb = (typeof hexOrRgb === 'string') ? hexToRgb(hexOrRgb) : hexOrRgb;
		return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')';
	}

	function mixHex(hexA, hexB, ratio) {
		var t = (typeof ratio === 'number') ? Math.max(0, Math.min(1, ratio)) : 0.5;
		var a = hexToRgb(hexA);
		var b = hexToRgb(hexB);
		var r = Math.round(a.r + (b.r - a.r) * t);
		var g = Math.round(a.g + (b.g - a.g) * t);
		var bl = Math.round(a.b + (b.b - a.b) * t);
		return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
	}

	function buildDerivedFromColors(theme) {
		var pri = hexToRgb(theme.rimPrimary);
		var sec = hexToRgb(theme.rimSecondary);
		var wall = hexToRgb(theme.wallBand || theme.rimPrimary);
		var beamL = hexToRgb(theme.beamColorLeft || theme.rimPrimary);
		var beamR = hexToRgb(theme.beamColorRight || theme.rimSecondary);
		var centerRgb = hexToRgb(mixHex(theme.beamColorLeft || theme.rimPrimary, theme.beamColorRight || theme.rimSecondary, 0.5));
		var beamStrength = (typeof theme.beamIntensity === 'number') ? theme.beamIntensity : 0.68;

		return {
			leftTop: rgba(beamL, (0.68 * beamStrength).toFixed(3)),
			leftMid: rgba(beamL, (0.31 * beamStrength).toFixed(3)),
			rightTop: rgba(beamR, (0.68 * beamStrength).toFixed(3)),
			rightMid: rgba(beamR, (0.31 * beamStrength).toFixed(3)),
			centerTop: rgba(centerRgb, (0.50 * beamStrength).toFixed(3)),
			centerMid: rgba(centerRgb, (0.22 * beamStrength).toFixed(3)),
			horizonPrimary: rgba(pri, Math.min(0.86, 0.58 * beamStrength + 0.14).toFixed(3)),
			horizonSecondary: rgba(sec, Math.min(0.76, 0.46 * beamStrength + 0.10).toFixed(3)),
			ambient: rgba(wall, Math.min(0.55, 0.30 * beamStrength + 0.06).toFixed(3)),
			rimPrimaryRgb: pri.r + ', ' + pri.g + ', ' + pri.b,
			rimSecondaryRgb: sec.r + ', ' + sec.g + ', ' + sec.b
		};
	}

	// Default Arena Phase Theme Definitions (editable live via Phase Lighting Tester)
	var DEFAULT_PHASE_THEMES = {
		intro: {
			id: 'intro',
			label: 'Intro / Title',
			description: 'Champagne-gold sculpted hourglass pillars, warm amber rear ribs & stairs, cobalt dome rings, and glowing V lectern.',
			rimPrimary: '#2563eb',
			rimSecondary: '#a855f7',
			archEdge: '#38bdf8',
			wallBand: '#0ea5e9',
			tierGlow: '#fde047',
			ribGlow: '#f5b963',
			rampGlow: '#38bdf8',
			trussGlow: '#fbbf24',
			pillarFace: '#d9a45c',
			floorAccent: '#38bdf8',
			floorGold: '#facc15',
			floorGoldHighlight: '#fef9c3',
			podTrim: '#bae6fd',
			screenRay: '#3b82f6',
			screenCore: '#1d4ed8',
			beamColorLeft: '#38bdf8',
			beamColorRight: '#c084fc',
			beamIntensity: 0.90,
			rayOpacity: 0.78,
			floorGlow: 0.98,
			vignetteOpacity: 0.28,
			pulseDuration: '11s'
		},
		round_1: {
			id: 'round_1',
			label: 'Round 1 · Ice Cyan & Cobalt',
			description: 'Round 1 / Early Tier: Crisp electric cobalt & ice-cyan LEDs with warm gold floor ribbons.',
			rimPrimary: '#1d4ed8',
			rimSecondary: '#0284c7',
			archEdge: '#38bdf8',
			wallBand: '#0ea5e9',
			tierGlow: '#60a5fa',
			ribGlow: '#38bdf8',
			rampGlow: '#0284c7',
			trussGlow: '#7dd3fc',
			pillarFace: '#3b82f6',
			floorAccent: '#38bdf8',
			floorGold: '#eab308',
			floorGoldHighlight: '#fef08a',
			podTrim: '#7dd3fc',
			screenRay: '#0ea5e9',
			screenCore: '#1e3a8a',
			beamColorLeft: '#3b82f6',
			beamColorRight: '#22d3ee',
			beamIntensity: 0.68,
			rayOpacity: 0.48,
			floorGlow: 0.80,
			vignetteOpacity: 0.34,
			pulseDuration: '10s'
		},
		round_2: {
			id: 'round_2',
			label: 'Round 2 · Emerald Teal',
			description: 'Round 2 / Rising Tier: Luminous emerald-teal & aqua LED bands with amber-gold floor arcs.',
			rimPrimary: '#0d9488',
			rimSecondary: '#059669',
			archEdge: '#2dd4bf',
			wallBand: '#14b8a6',
			tierGlow: '#34d399',
			ribGlow: '#2dd4bf',
			rampGlow: '#10b981',
			trussGlow: '#5eead4',
			pillarFace: '#14b8a6',
			floorAccent: '#2dd4bf',
			floorGold: '#f59e0b',
			floorGoldHighlight: '#fef08a',
			podTrim: '#5eead4',
			screenRay: '#10b981',
			screenCore: '#065f46',
			beamColorLeft: '#14b8a6',
			beamColorRight: '#34d399',
			beamIntensity: 0.76,
			rayOpacity: 0.56,
			floorGlow: 0.86,
			vignetteOpacity: 0.40,
			pulseDuration: '8s'
		},
		round_3: {
			id: 'round_3',
			label: 'Round 3 · Amethyst Violet',
			description: 'Round 3 / Climbing Stakes: Ultraviolet amethyst & electric magenta LEDs with champagne gold.',
			rimPrimary: '#7c3aed',
			rimSecondary: '#c026d3',
			archEdge: '#e879f9',
			wallBand: '#9333ea',
			tierGlow: '#c084fc',
			ribGlow: '#d946ef',
			rampGlow: '#a855f7',
			trussGlow: '#f0abfc',
			pillarFace: '#a855f7',
			floorAccent: '#d946ef',
			floorGold: '#fbbf24',
			floorGoldHighlight: '#fef3c7',
			podTrim: '#f0abfc',
			screenRay: '#a855f7',
			screenCore: '#581c87',
			beamColorLeft: '#9333ea',
			beamColorRight: '#e879f9',
			beamIntensity: 0.84,
			rayOpacity: 0.64,
			floorGlow: 0.90,
			vignetteOpacity: 0.48,
			pulseDuration: '6.2s'
		},
		round_4: {
			id: 'round_4',
			label: 'Round 4 · Crimson & Amber',
			description: 'Round 4 / Danger Zone: Molten ruby-crimson & burnt amber LEDs with high-tension pulse.',
			rimPrimary: '#be123c',
			rimSecondary: '#ea580c',
			archEdge: '#fb923c',
			wallBand: '#e11d48',
			tierGlow: '#fb7185',
			ribGlow: '#f59e0b',
			rampGlow: '#e11d48',
			trussGlow: '#fbbf24',
			pillarFace: '#f59e0b',
			floorAccent: '#fb7185',
			floorGold: '#fbbf24',
			floorGoldHighlight: '#fef3c7',
			podTrim: '#fda4af',
			screenRay: '#e11d48',
			screenCore: '#881337',
			beamColorLeft: '#e11d48',
			beamColorRight: '#f59e0b',
			beamIntensity: 0.92,
			rayOpacity: 0.72,
			floorGlow: 0.92,
			vignetteOpacity: 0.58,
			pulseDuration: '4.4s'
		},
		round_finale: {
			id: 'round_finale',
			label: 'Final Round · Championship Gold',
			description: 'Final Showdown / Top Question: Imperial gold & white-hot rose-amber championship LEDs.',
			rimPrimary: '#d97706',
			rimSecondary: '#e11d48',
			archEdge: '#fde047',
			wallBand: '#f59e0b',
			tierGlow: '#fef08a',
			ribGlow: '#fde047',
			rampGlow: '#fbbf24',
			trussGlow: '#ffffff',
			pillarFace: '#fbbf24',
			floorAccent: '#fde047',
			floorGold: '#facc15',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef08a',
			screenRay: '#fbbf24',
			screenCore: '#92400e',
			beamColorLeft: '#facc15',
			beamColorRight: '#f43f5e',
			beamIntensity: 0.98,
			rayOpacity: 0.86,
			floorGlow: 0.98,
			vignetteOpacity: 0.44,
			pulseDuration: '3.6s'
		},
		correct_answer: {
			id: 'correct_answer',
			label: 'Correct / Milestone Clear',
			description: 'Bright celebratory gold-cyan & emerald illumination wave across pillars, tiers, ramps, and floor.',
			rimPrimary: '#059669',
			rimSecondary: '#eab308',
			archEdge: '#fde047',
			wallBand: '#10b981',
			tierGlow: '#22d3ee',
			ribGlow: '#fde047',
			rampGlow: '#34d399',
			trussGlow: '#fde047',
			pillarFace: '#facc15',
			floorAccent: '#34d399',
			floorGold: '#facc15',
			floorGoldHighlight: '#fffbeb',
			podTrim: '#fde047',
			screenRay: '#22d3ee',
			screenCore: '#10b981',
			beamColorLeft: '#10b981',
			beamColorRight: '#facc15',
			beamIntensity: 0.98,
			rayOpacity: 0.84,
			floorGlow: 1.0,
			vignetteOpacity: 0.22,
			pulseDuration: '2.4s'
		},
		wrong_answer: {
			id: 'wrong_answer',
			label: 'Wrong Answer',
			description: 'Muted crimson/ruby rim lights with dimmed spotlights, cool-down floor fade, and dark falloff.',
			rimPrimary: '#991b1b',
			rimSecondary: '#7f1d1d',
			archEdge: '#ef4444',
			wallBand: '#7f1d1d',
			tierGlow: '#991b1b',
			ribGlow: '#b91c1c',
			rampGlow: '#7f1d1d',
			trussGlow: '#ef4444',
			pillarFace: '#991b1b',
			floorAccent: '#dc2626',
			floorGold: '#92400e',
			floorGoldHighlight: '#fca5a5',
			podTrim: '#f87171',
			screenRay: '#b91c1c',
			screenCore: '#450a0a',
			beamColorLeft: '#ef4444',
			beamColorRight: '#991b1b',
			beamIntensity: 0.52,
			rayOpacity: 0.26,
			floorGlow: 0.38,
			vignetteOpacity: 0.78,
			pulseDuration: '8s'
		},
		walk_away: {
			id: 'walk_away',
			label: 'Walk Away / Game Over',
			description: 'Subdued slate-blue rim lights with dimmed overhead truss spots and calm studio cool-down.',
			rimPrimary: '#334155',
			rimSecondary: '#1e293b',
			archEdge: '#64748b',
			wallBand: '#334155',
			tierGlow: '#475569',
			ribGlow: '#475569',
			rampGlow: '#334155',
			trussGlow: '#64748b',
			pillarFace: '#475569',
			floorAccent: '#64748b',
			floorGold: '#78716c',
			floorGoldHighlight: '#cbd5e1',
			podTrim: '#94a3b8',
			screenRay: '#475569',
			screenCore: '#0f172a',
			beamColorLeft: '#64748b',
			beamColorRight: '#334155',
			beamIntensity: 0.42,
			rayOpacity: 0.24,
			floorGlow: 0.32,
			vignetteOpacity: 0.74,
			pulseDuration: '9s'
		},
		grand_win: {
			id: 'grand_win',
			label: 'Top Prize / Grand Win',
			description: 'Radiant championship gold & warm champagne highlights across pillars, truss rig, ramps, and floor.',
			rimPrimary: '#d97706',
			rimSecondary: '#facc15',
			archEdge: '#fef08a',
			wallBand: '#f59e0b',
			tierGlow: '#fbbf24',
			ribGlow: '#fef08a',
			rampGlow: '#facc15',
			trussGlow: '#fef9c3',
			pillarFace: '#fef08a',
			floorAccent: '#fde047',
			floorGold: '#facc15',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef3c7',
			screenRay: '#fde047',
			screenCore: '#f59e0b',
			beamColorLeft: '#fbbf24',
			beamColorRight: '#fef08a',
			beamIntensity: 1.0,
			rayOpacity: 0.94,
			floorGlow: 1.0,
			vignetteOpacity: 0.16,
			pulseDuration: '4.2s'
		},
		jump_blackout: {
			id: 'jump_blackout',
			label: 'Jump Blackout',
			description: 'Obsidian-midnight studio blackout with razor ice-silver rims and tight spotlight tunnel while Jump is active.',
			rimPrimary: '#0f172a',
			rimSecondary: '#1e3a8a',
			archEdge: '#e0f2fe',
			wallBand: '#1e293b',
			tierGlow: '#38bdf8',
			ribGlow: '#94a3b8',
			rampGlow: '#334155',
			trussGlow: '#e2e8f0',
			pillarFace: '#1e293b',
			floorAccent: '#38bdf8',
			floorGold: '#64748b',
			floorGoldHighlight: '#f1f5f9',
			podTrim: '#e0f2fe',
			screenRay: '#38bdf8',
			screenCore: '#020617',
			beamColorLeft: '#e0f2fe',
			beamColorRight: '#38bdf8',
			beamIntensity: 0.42,
			rayOpacity: 0.22,
			floorGlow: 0.20,
			vignetteOpacity: 0.86,
			pulseDuration: '6s'
		},
		fff_intro: {
			id: 'fff_intro',
			label: 'FFF · Electric Ice',
			description: 'Fastest Finger First arena welcome: glacial cyan & electric sapphire sweeps with crisp silver-gold dome accents.',
			rimPrimary: '#0284c7',
			rimSecondary: '#22d3ee',
			archEdge: '#7dd3fc',
			wallBand: '#0ea5e9',
			tierGlow: '#e0f2fe',
			ribGlow: '#38bdf8',
			rampGlow: '#0369a1',
			trussGlow: '#f0f9ff',
			pillarFace: '#0ea5e9',
			floorAccent: '#38bdf8',
			floorGold: '#fde68a',
			floorGoldHighlight: '#ffffff',
			podTrim: '#bae6fd',
			screenRay: '#22d3ee',
			screenCore: '#0c4a6e',
			beamColorLeft: '#38bdf8',
			beamColorRight: '#818cf8',
			beamIntensity: 0.88,
			rayOpacity: 0.72,
			floorGlow: 0.92,
			vignetteOpacity: 0.30,
			pulseDuration: '7.5s'
		},
		fff_reading: {
			id: 'fff_reading',
			label: 'FFF · Focused Cobalt',
			description: 'Fastest Finger question reading: tight royal cobalt beams, hushed outer vignette, and warm amber lectern trim.',
			rimPrimary: '#1e40af',
			rimSecondary: '#0369a1',
			archEdge: '#60a5fa',
			wallBand: '#1d4ed8',
			tierGlow: '#93c5fd',
			ribGlow: '#f59e0b',
			rampGlow: '#1e3a8a',
			trussGlow: '#fef3c7',
			pillarFace: '#2563eb',
			floorAccent: '#60a5fa',
			floorGold: '#f59e0b',
			floorGoldHighlight: '#fef9c3',
			podTrim: '#fde68a',
			screenRay: '#3b82f6',
			screenCore: '#172554',
			beamColorLeft: '#3b82f6',
			beamColorRight: '#0284c7',
			beamIntensity: 0.74,
			rayOpacity: 0.50,
			floorGlow: 0.72,
			vignetteOpacity: 0.50,
			pulseDuration: '8.5s'
		},
		fff_countdown: {
			id: 'fff_countdown',
			label: 'FFF · Cyan-Violet Pulse',
			description: 'Fastest Finger 20s race: energized electric cyan & ultraviolet beams pulsing across the arena floor.',
			rimPrimary: '#0891b2',
			rimSecondary: '#7c3aed',
			archEdge: '#22d3ee',
			wallBand: '#06b6d4',
			tierGlow: '#c084fc',
			ribGlow: '#67e8f9',
			rampGlow: '#6d28d9',
			trussGlow: '#e0f2fe',
			pillarFace: '#06b6d4',
			floorAccent: '#22d3ee',
			floorGold: '#a855f7',
			floorGoldHighlight: '#f5f3ff',
			podTrim: '#67e8f9',
			screenRay: '#8b5cf6',
			screenCore: '#164e63',
			beamColorLeft: '#22d3ee',
			beamColorRight: '#a855f7',
			beamIntensity: 0.94,
			rayOpacity: 0.80,
			floorGlow: 0.96,
			vignetteOpacity: 0.34,
			pulseDuration: '4.2s'
		},
		fff_locked: {
			id: 'fff_locked',
			label: 'FFF · Order Locked',
			description: 'Fastest Finger locked hold: deep sapphire focus with warm champagne-gold horizon rims awaiting reveal.',
			rimPrimary: '#1d4ed8',
			rimSecondary: '#d97706',
			archEdge: '#fbbf24',
			wallBand: '#1e3a8a',
			tierGlow: '#fde68a',
			ribGlow: '#f59e0b',
			rampGlow: '#1e40af',
			trussGlow: '#fef08a',
			pillarFace: '#1d4ed8',
			floorAccent: '#fbbf24',
			floorGold: '#facc15',
			floorGoldHighlight: '#fffbeb',
			podTrim: '#fde047',
			screenRay: '#f59e0b',
			screenCore: '#1e293b',
			beamColorLeft: '#2563eb',
			beamColorRight: '#f59e0b',
			beamIntensity: 0.82,
			rayOpacity: 0.58,
			floorGlow: 0.84,
			vignetteOpacity: 0.54,
			pulseDuration: '6.0s'
		},
		fff_reveal: {
			id: 'fff_reveal',
			label: 'FFF · Emerald Cascade',
			description: 'Fastest Finger correct-order reveal: crisp emerald-teal & aqua wash spotlighting each sequence step.',
			rimPrimary: '#059669',
			rimSecondary: '#0891b2',
			archEdge: '#34d399',
			wallBand: '#10b981',
			tierGlow: '#67e8f9',
			ribGlow: '#6ee7b7',
			rampGlow: '#0d9488',
			trussGlow: '#ecfeff',
			pillarFace: '#10b981',
			floorAccent: '#2dd4bf',
			floorGold: '#34d399',
			floorGoldHighlight: '#f0fdfa',
			podTrim: '#a7f3d0',
			screenRay: '#14b8a6',
			screenCore: '#064e3b',
			beamColorLeft: '#10b981',
			beamColorRight: '#22d3ee',
			beamIntensity: 0.90,
			rayOpacity: 0.74,
			floorGlow: 0.94,
			vignetteOpacity: 0.30,
			pulseDuration: '5.5s'
		},
		fff_winner: {
			id: 'fff_winner',
			label: 'FFF · Championship Gold',
			description: 'Fastest Finger winner celebration: bright championship gold & sky-white beams sweeping the Hot Seat.',
			rimPrimary: '#d97706',
			rimSecondary: '#facc15',
			archEdge: '#fef08a',
			wallBand: '#f59e0b',
			tierGlow: '#fde047',
			ribGlow: '#fef9c3',
			rampGlow: '#eab308',
			trussGlow: '#ffffff',
			pillarFace: '#f59e0b',
			floorAccent: '#fde047',
			floorGold: '#facc15',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef3c7',
			screenRay: '#fde047',
			screenCore: '#92400e',
			beamColorLeft: '#facc15',
			beamColorRight: '#38bdf8',
			beamIntensity: 1.0,
			rayOpacity: 0.92,
			floorGlow: 1.0,
			vignetteOpacity: 0.18,
			pulseDuration: '3.8s'
		}
	};

	function cloneThemes(source) {
		var out = {};
		for (var k in source) {
			if (Object.prototype.hasOwnProperty.call(source, k)) {
				out[k] = Object.assign({}, source[k]);
			}
		}
		return out;
	}

	var PHASE_ALIASES = {
		title: 'intro',
		round1: 'round_1',
		early: 'round_1',
		early_questions: 'round_1',
		round2: 'round_2',
		mid: 'round_2',
		mid_game: 'round_2',
		round3: 'round_3',
		round4: 'round_4',
		high: 'round_4',
		high_stakes: 'round_4',
		milestone_tension: 'round_4',
		hot_seat: 'round_4',
		round5: 'round_finale',
		final_round: 'round_finale',
		finale: 'round_finale',
		milestone_win: 'correct_answer',
		correct: 'correct_answer',
		wrong: 'wrong_answer',
		game_over: 'walk_away',
		millionaire_win: 'grand_win',
		grand_finale: 'grand_win',
		fff_ice: 'fff_intro',
		fff_pulse: 'fff_countdown',
		fff_emerald: 'fff_reveal',
		fff_gold: 'fff_winner'
	};

	function normalizePhaseKey(raw) {
		var k = String(raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
		if (PHASE_ALIASES[k]) k = PHASE_ALIASES[k];
		return DEFAULT_PHASE_THEMES[k] ? k : 'intro';
	}

	var STUDIO_PHASE_THEMES = cloneThemes(DEFAULT_PHASE_THEMES);

	// Distinct arena LED color palettes triggered whenever a lifeline is active
	var LIFELINE_LED_THEMES = {
		ff: {
			rimPrimary: '#06b6d4',
			rimSecondary: '#0284c7',
			archEdge: '#67e8f9',
			wallBand: '#22d3ee',
			tierGlow: '#38bdf8',
			ribGlow: '#a5f3fc',
			rampGlow: '#0ea5e9',
			trussGlow: '#e0f2fe',
			pillarFace: '#0891b2',
			floorAccent: '#22d3ee',
			podTrim: '#cffafe',
			screenRay: '#06b6d4',
			screenCore: '#67e8f9',
			beamColorLeft: '#22d3ee',
			beamColorRight: '#38bdf8'
		},
		paf: {
			rimPrimary: '#d97706',
			rimSecondary: '#ea580c',
			archEdge: '#fbbf24',
			wallBand: '#f59e0b',
			tierGlow: '#fb923c',
			ribGlow: '#fde68a',
			rampGlow: '#f59e0b',
			trussGlow: '#fef08a',
			pillarFace: '#b45309',
			floorAccent: '#fbbf24',
			podTrim: '#fef9c3',
			screenRay: '#f59e0b',
			screenCore: '#fde047',
			beamColorLeft: '#fbbf24',
			beamColorRight: '#fb923c'
		},
		ata: {
			rimPrimary: '#7c3aed',
			rimSecondary: '#6366f1',
			archEdge: '#c084fc',
			wallBand: '#8b5cf6',
			tierGlow: '#818cf8',
			ribGlow: '#e9d5ff',
			rampGlow: '#a855f7',
			trussGlow: '#f3e8ff',
			pillarFace: '#6d28d9',
			floorAccent: '#a855f7',
			podTrim: '#ede9fe',
			screenRay: '#8b5cf6',
			screenCore: '#c084fc',
			beamColorLeft: '#a855f7',
			beamColorRight: '#60a5fa'
		},
		stq: {
			rimPrimary: '#db2777',
			rimSecondary: '#c026d3',
			archEdge: '#f472b6',
			wallBand: '#ec4899',
			tierGlow: '#e879f9',
			ribGlow: '#fbcfe8',
			rampGlow: '#d946ef',
			trussGlow: '#fae8ff',
			pillarFace: '#be185d',
			floorAccent: '#ec4899',
			podTrim: '#fce7f3',
			screenRay: '#ec4899',
			screenCore: '#e879f9',
			beamColorLeft: '#f472b6',
			beamColorRight: '#e879f9'
		}
	};

	var state = {
		activePhase: 'intro',
		autoPhase: 'intro',
		previewPhase: null,
		locked: false,
		timerUrgent: false,
		lifelineActive: false,
		superpower: false,
		milestoneClear: false,
		customPairId: null,
		transientTimer: null,
		questionEnergyTimer: null,
		questionEnergyActive: false,
		sweepTimers: [],
		activeSweepType: null,
		lastSweepKey: '',
		lastSweepAt: 0,
		lightShowActive: false,
		lightShowTimers: [],
		lightShowEndTimer: null,
		crossfadeRaf: null,
		crossfadeId: 0,
		currentPalette: null,
		currentScalars: null,
		currentDerived: null,
		lastContext: {}
	};

	var CROSSFADE_TOKEN_MAP = {
		rimPrimary: '--studio-rim-primary',
		rimSecondary: '--studio-rim-secondary',
		archEdge: '--studio-arch-edge',
		wallBand: '--studio-wall-band',
		tierGlow: '--studio-tier-glow',
		ribGlow: '--studio-rib-glow',
		rampGlow: '--studio-ramp-glow',
		trussGlow: '--studio-truss-glow',
		pillarFace: '--studio-pillar-face',
		floorAccent: '--studio-floor-accent',
		floorGold: '--studio-floor-gold',
		floorGoldHighlight: '--studio-floor-gold-hi',
		podTrim: '--studio-pod-trim',
		screenRay: '--studio-screen-ray',
		screenCore: '--studio-screen-core',
		baseTop: '--studio-mode-base-top',
		baseMid: '--studio-mode-base-mid',
		baseEdge: '--studio-mode-base-edge'
	};

	// Distinct full-stage lighting identity & symmetric beam alignment for every game mode
	var MODE_LIGHTING_SIGNATURES = {
		solo: {
			label: 'Classic Sapphire',
			weight: 0.0,
			baseTop: '#071b44',
			baseMid: '#030b22',
			baseEdge: '#01030b',
			geometry: { spotX: 28, spotY: 0, spotTilt: 12, floorX: 9, floorY: 98, fTilt: 18, fTilt2: 33, centerX: 50, centerY: 0 }
		},
		notimer: {
			label: 'Arctic Glacier',
			weight: 0.68,
			baseTop: '#052336',
			baseMid: '#02121f',
			baseEdge: '#01060c',
			rimPrimary: '#0369a1',
			rimSecondary: '#22d3ee',
			archEdge: '#67e8f9',
			wallBand: '#0ea5e9',
			tierGlow: '#a5f3fc',
			ribGlow: '#bae6fd',
			rampGlow: '#0891b2',
			trussGlow: '#e0f2fe',
			pillarFace: '#0284c7',
			floorAccent: '#22d3ee',
			floorGold: '#7dd3fc',
			floorGoldHighlight: '#f0f9ff',
			podTrim: '#cffafe',
			screenRay: '#38bdf8',
			screenCore: '#0c4a6e',
			beamColorLeft: '#0ea5e9',
			beamColorRight: '#67e8f9',
			geometry: { spotX: 24, spotY: 0, spotTilt: 2, floorX: 14, floorY: 98, fTilt: 8, fTilt2: 20, centerX: 50, centerY: 0 }
		},
		tournament: {
			label: 'Imperial Gold',
			weight: 0.72,
			baseTop: '#261806',
			baseMid: '#120b03',
			baseEdge: '#060301',
			rimPrimary: '#b45309',
			rimSecondary: '#fbbf24',
			archEdge: '#fde047',
			wallBand: '#d97706',
			tierGlow: '#fef08a',
			ribGlow: '#fcd34d',
			rampGlow: '#b45309',
			trussGlow: '#fffbeb',
			pillarFace: '#d97706',
			floorAccent: '#fbbf24',
			floorGold: '#facc15',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef3c7',
			screenRay: '#f59e0b',
			screenCore: '#78350f',
			beamColorLeft: '#f59e0b',
			beamColorRight: '#fde047',
			geometry: { spotX: 34, spotY: 0, spotTilt: 16, floorX: 11, floorY: 98, fTilt: 22, fTilt2: 36, centerX: 50, centerY: 0 }
		},
		rapidfire: {
			label: 'Midnight Champagne',
			weight: 0.74,
			baseTop: '#081434',
			baseMid: '#03081a',
			baseEdge: '#01030b',
			rimPrimary: '#1d4ed8',
			rimSecondary: '#38bdf8',
			archEdge: '#fde68a',
			wallBand: '#2563eb',
			tierGlow: '#fef3c7',
			ribGlow: '#fcd34d',
			rampGlow: '#1e40af',
			trussGlow: '#fffbeb',
			pillarFace: '#2563eb',
			floorAccent: '#93c5fd',
			floorGold: '#fde68a',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef9c3',
			screenRay: '#60a5fa',
			screenCore: '#0f295c',
			beamColorLeft: '#2563eb',
			beamColorRight: '#fde68a',
			geometry: { spotX: 20, spotY: 0, spotTilt: 22, floorX: 7, floorY: 98, fTilt: 28, fTilt2: 42, centerX: 50, centerY: 0 }
		},
		shuffle: {
			label: 'Emerald Jade',
			weight: 0.72,
			baseTop: '#05261e',
			baseMid: '#02120f',
			baseEdge: '#010705',
			rimPrimary: '#047857',
			rimSecondary: '#34d399',
			archEdge: '#6ee7b7',
			wallBand: '#059669',
			tierGlow: '#a7f3d0',
			ribGlow: '#6ee7b7',
			rampGlow: '#0d9488',
			trussGlow: '#ecfdf5',
			pillarFace: '#059669',
			floorAccent: '#34d399',
			floorGold: '#facc15',
			floorGoldHighlight: '#fef9c3',
			podTrim: '#a7f3d0',
			screenRay: '#10b981',
			screenCore: '#064e3b',
			beamColorLeft: '#10b981',
			beamColorRight: '#2dd4bf',
			geometry: { spotX: 30, spotY: 0, spotTilt: 8, floorX: 8, floorY: 98, fTilt: 24, fTilt2: 40, centerX: 50, centerY: 0 }
		},
		fff: {
			label: 'Electric Ice',
			weight: 0.65,
			baseTop: '#062040',
			baseMid: '#021022',
			baseEdge: '#01050c',
			rimPrimary: '#0284c7',
			rimSecondary: '#818cf8',
			archEdge: '#7dd3fc',
			wallBand: '#0ea5e9',
			tierGlow: '#e0f2fe',
			ribGlow: '#7dd3fc',
			rampGlow: '#0369a1',
			trussGlow: '#f0f9ff',
			pillarFace: '#0ea5e9',
			floorAccent: '#38bdf8',
			floorGold: '#bae6fd',
			floorGoldHighlight: '#ffffff',
			podTrim: '#e0f2fe',
			screenRay: '#22d3ee',
			screenCore: '#0c4a6e',
			beamColorLeft: '#38bdf8',
			beamColorRight: '#818cf8',
			geometry: { spotX: 32, spotY: 0, spotTilt: 10, floorX: 12, floorY: 98, fTilt: 16, fTilt2: 30, centerX: 50, centerY: 0 }
		}
	};

	// Curated neon color palettes selectable from Studio Settings (host override over mode lighting)
	var NEON_LIGHTING_PALETTES = [
		{
			id: 'auto',
			label: 'Auto (Mode)',
			leftColor: '#3b82f6',
			rightColor: '#22d3ee',
			accentColor: '#fbbf24',
			isAuto: true
		},
		{
			id: 'cyberpunk',
			label: 'Cyber Magenta',
			leftColor: '#ff00e5',
			rightColor: '#00f5ff',
			accentColor: '#c084fc',
			baseTop: '#2a0633',
			baseMid: '#120319',
			baseEdge: '#050108'
		},
		{
			id: 'synthwave',
			label: 'Synthwave',
			leftColor: '#ff2e88',
			rightColor: '#ffaa00',
			accentColor: '#a855f7',
			baseTop: '#2c0a2a',
			baseMid: '#140516',
			baseEdge: '#060108'
		},
		{
			id: 'electric-lime',
			label: 'Electric Lime',
			leftColor: '#39ff14',
			rightColor: '#00e5ff',
			accentColor: '#a3e635',
			baseTop: '#062b1c',
			baseMid: '#03150e',
			baseEdge: '#010705'
		},
		{
			id: 'laser-cobalt',
			label: 'Laser Cobalt',
			leftColor: '#00d4ff',
			rightColor: '#7c3aed',
			accentColor: '#38bdf8',
			baseTop: '#071c45',
			baseMid: '#030c22',
			baseEdge: '#01040b'
		},
		{
			id: 'neon-coral',
			label: 'Neon Coral',
			leftColor: '#ff3d5a',
			rightColor: '#ffe600',
			accentColor: '#ff7a00',
			baseTop: '#310912',
			baseMid: '#160409',
			baseEdge: '#070103'
		},
		{
			id: 'uv-arcade',
			label: 'UV Arcade',
			leftColor: '#b026ff',
			rightColor: '#00ffd5',
			accentColor: '#ff4fd8',
			baseTop: '#1d0738',
			baseMid: '#0d031c',
			baseEdge: '#04010a'
		},
		{
			id: 'arctic-mint',
			label: 'Arctic Mint',
			leftColor: '#00ffaa',
			rightColor: '#38bdf8',
			accentColor: '#67e8f9',
			baseTop: '#042a2c',
			baseMid: '#021518',
			baseEdge: '#010709'
		},
		{
			id: 'solar-gold',
			label: 'Solar Gold',
			leftColor: '#ffd000',
			rightColor: '#ff5e00',
			accentColor: '#fff08a',
			baseTop: '#2b1804',
			baseMid: '#140a02',
			baseEdge: '#070301'
		}
	];

	function isValidHexColor(val) {
		return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
	}

	function resolveNeonThemePair(neonId, customColors) {
		var id = String(neonId || 'auto').trim().toLowerCase();
		if (!id || id === 'auto') return null;
		if (id === 'custom') {
			var cc = customColors || {};
			var left = isValidHexColor(cc.leftColor) ? cc.leftColor.trim() : '#ff00e5';
			var right = isValidHexColor(cc.rightColor) ? cc.rightColor.trim() : '#00f5ff';
			var accent = isValidHexColor(cc.accentColor) ? cc.accentColor.trim() : mixHex(left, right, 0.5);
			var blended = mixHex(left, right, 0.5);
			return {
				id: 'custom',
				label: 'Custom Neon',
				leftColor: left,
				rightColor: right,
				accentColor: accent,
				baseTop: mixHex('#05070e', blended, 0.24),
				baseMid: mixHex('#03040a', blended, 0.12),
				baseEdge: mixHex('#010205', blended, 0.05)
			};
		}
		for (var i = 0; i < NEON_LIGHTING_PALETTES.length; i++) {
			var p = NEON_LIGHTING_PALETTES[i];
			if (p.id === id && !p.isAuto) {
				return Object.assign({}, p);
			}
		}
		return null;
	}

	function readPersistedNeonTheme() {
		try {
			if (global.__neonLightingTheme && global.__neonLightingTheme.id) {
				return global.__neonLightingTheme;
			}
			var raw = global.localStorage ? global.localStorage.getItem('wwtbam_studio_settings_v1') : null;
			if (!raw) return { id: 'auto', leftColor: '#ff00e5', rightColor: '#00f5ff', accentColor: '#c084fc' };
			var parsed = JSON.parse(raw);
			return {
				id: String(parsed.neonTheme || 'auto').toLowerCase(),
				leftColor: isValidHexColor(parsed.neonLeftColor) ? parsed.neonLeftColor : '#ff00e5',
				rightColor: isValidHexColor(parsed.neonRightColor) ? parsed.neonRightColor : '#00f5ff',
				accentColor: isValidHexColor(parsed.neonAccentColor) ? parsed.neonAccentColor : '#c084fc'
			};
		} catch (e) {
			return { id: 'auto', leftColor: '#ff00e5', rightColor: '#00f5ff', accentColor: '#c084fc' };
		}
	}

	function getNeonColorTheme() {
		var cur = readPersistedNeonTheme();
		return {
			id: cur.id || 'auto',
			leftColor: cur.leftColor || '#ff00e5',
			rightColor: cur.rightColor || '#00f5ff',
			accentColor: cur.accentColor || '#c084fc'
		};
	}

	function setNeonColorTheme(themeId, customColors, opts) {
		opts = opts || {};
		var id = String(themeId || 'auto').trim().toLowerCase();
		var prev = getNeonColorTheme();
		var left = (customColors && isValidHexColor(customColors.leftColor)) ? customColors.leftColor.trim() : prev.leftColor;
		var right = (customColors && isValidHexColor(customColors.rightColor)) ? customColors.rightColor.trim() : prev.rightColor;
		var accent = (customColors && isValidHexColor(customColors.accentColor)) ? customColors.accentColor.trim() : prev.accentColor;

		global.__neonLightingTheme = {
			id: id,
			leftColor: left,
			rightColor: right,
			accentColor: accent
		};

		// When picking a neon palette override, release any prior 100-lights manual pair index
		if (id !== 'auto') {
			global.__customStudioLightIndex = -1;
			global.__lightsDownLightingTheme = null;
			global.__lightsDownManual = false;
		}

		// Sync with studio settings persistence unless caller is already doing so
		if (!opts.skipSettingsSync && typeof global.saveStudioSettings === 'function') {
			if (global.GameVariables) {
				global.GameVariables.NeonLightingTheme = id;
				global.GameVariables.NeonLeftColor = left;
				global.GameVariables.NeonRightColor = right;
				global.GameVariables.NeonAccentColor = accent;
			}
			global.saveStudioSettings();
		}

		var instant = !!opts.instant;
		refreshStudioLightingFromState({
			source: instant ? 'color-picker' : 'neon-theme',
			instant: instant,
			crossfadeMs: instant ? 0 : 650
		});

		if (typeof global.syncStudioLightUI === 'function') {
			global.syncStudioLightUI();
		}
		if (typeof global.syncStudioSettingsUI === 'function' && !opts.skipUISync) {
			global.syncStudioSettingsUI();
		}
		if (!opts.silent && typeof global.showToastNotification === 'function') {
			var resolved = resolveNeonThemePair(id, { leftColor: left, rightColor: right, accentColor: accent });
			global.showToastNotification(resolved ? ('🎨 Stage neon theme: ' + resolved.label) : '💡 Stage lighting restored to Auto (Mode Colors)');
		}
		return getNeonColorTheme();
	}

	function applyModeBeamGeometry(backdrop, modeKey) {
		if (!backdrop) return;
		var sig = MODE_LIGHTING_SIGNATURES[modeKey] || MODE_LIGHTING_SIGNATURES.solo;
		var g = sig.geometry || MODE_LIGHTING_SIGNATURES.solo.geometry;
		var st = backdrop.style;

		var spotRightX = 100 - g.spotX;
		var floorRightX = 100 - g.floorX;

		// Conic-gradient math: 0deg = UP, 90deg = RIGHT, 180deg = DOWN, 270deg = LEFT
		// Overhead beams are 64deg wide (peak centered at +32deg from "from")
		var spotLeftFrom = 148 - g.spotTilt;
		var spotRightFrom = 148 + g.spotTilt;

		// Floor uplight cones: primary 48deg wide (+24 center), secondary 42deg wide (+21 center)
		var floorLeftFrom = ((g.fTilt - 24) + 360) % 360;
		var floorRightFrom = ((336 - g.fTilt) + 360) % 360;
		var floorLeftFrom2 = ((g.fTilt2 - 21) + 360) % 360;
		var floorRightFrom2 = ((339 - g.fTilt2) + 360) % 360;

		// Razor beams: 10deg wide (+5 center), perfectly aligned on primary & secondary floor axes
		var bwLeftFrom = ((g.fTilt - 5) + 360) % 360;
		var bwRightFrom = ((355 - g.fTilt) + 360) % 360;
		var bwLeftFrom2 = ((g.fTilt2 - 5) + 360) % 360;
		var bwRightFrom2 = ((355 - g.fTilt2) + 360) % 360;

		st.setProperty('--spot-left-x', g.spotX + '%');
		st.setProperty('--spot-right-x', spotRightX + '%');
		st.setProperty('--spot-y', g.spotY + '%');
		st.setProperty('--spot-left-from', spotLeftFrom + 'deg');
		st.setProperty('--spot-right-from', spotRightFrom + 'deg');

		st.setProperty('--center-beam-x', (g.centerX || 50) + '%');
		st.setProperty('--center-beam-y', (g.centerY || 0) + '%');

		st.setProperty('--floor-left-x', g.floorX + '%');
		st.setProperty('--floor-right-x', floorRightX + '%');
		st.setProperty('--floor-y', g.floorY + '%');
		st.setProperty('--floor-left-from', floorLeftFrom + 'deg');
		st.setProperty('--floor-right-from', floorRightFrom + 'deg');
		st.setProperty('--floor-left-from-2', floorLeftFrom2 + 'deg');
		st.setProperty('--floor-right-from-2', floorRightFrom2 + 'deg');

		st.setProperty('--bw-left-from', bwLeftFrom + 'deg');
		st.setProperty('--bw-right-from', bwRightFrom + 'deg');
		st.setProperty('--bw-left-from-2', bwLeftFrom2 + 'deg');
		st.setProperty('--bw-right-from-2', bwRightFrom2 + 'deg');
	}

	// Dynamic multi-stage LED color sweeps synchronized with music drops & reveals (each stage crossfades smoothly via rAF)
	var LED_COLOR_SWEEPS = {
		music_drop: {
			cueClass: 'is-cue-lights-down',
			settleAfterMs: 1520,
			settleFadeMs: 920,
			steps: [
				{
					delayMs: 0,
					fadeMs: 340,
					easing: 'out',
					colors: {
						rimPrimary: '#0284c7',
						rimSecondary: '#22d3ee',
						archEdge: '#7dd3fc',
						wallBand: '#0ea5e9',
						tierGlow: '#38bdf8',
						ribGlow: '#bae6fd',
						rampGlow: '#0ea5e9',
						trussGlow: '#e0f2fe',
						floorAccent: '#38bdf8',
						podTrim: '#e0f2fe',
						screenCore: '#0ea5e9'
					},
					scalars: { floorGlow: 0.98, rayOpacity: 0.72 }
				},
				{
					delayMs: 460,
					fadeMs: 580,
					easing: 'inOut',
					colors: {
						rimPrimary: '#d97706',
						rimSecondary: '#f59e0b',
						archEdge: '#fde047',
						wallBand: '#fbbf24',
						tierGlow: '#facc15',
						ribGlow: '#fef08a',
						rampGlow: '#f59e0b',
						trussGlow: '#fef9c3',
						floorAccent: '#fbbf24',
						podTrim: '#fffbeb',
						screenCore: '#b45309'
					},
					scalars: { floorGlow: 1.0, rayOpacity: 0.80 }
				}
			]
		},
		correct_reveal: {
			cueClass: 'is-cue-correct-sweep',
			settleAfterMs: 1480,
			settleFadeMs: 960,
			steps: [
				{
					delayMs: 0,
					fadeMs: 240,
					easing: 'out',
					colors: {
						rimPrimary: '#059669',
						rimSecondary: '#10b981',
						archEdge: '#6ee7b7',
						wallBand: '#10b981',
						tierGlow: '#34d399',
						ribGlow: '#a7f3d0',
						rampGlow: '#10b981',
						trussGlow: '#d1fae5',
						floorAccent: '#34d399',
						podTrim: '#ecfdf5',
						screenCore: '#059669'
					},
					scalars: { floorGlow: 1.0, rayOpacity: 0.82 }
				},
				{
					delayMs: 420,
					fadeMs: 540,
					easing: 'inOut',
					colors: {
						rimPrimary: '#ca8a04',
						rimSecondary: '#10b981',
						archEdge: '#fde047',
						wallBand: '#facc15',
						tierGlow: '#fde68a',
						ribGlow: '#fef08a',
						rampGlow: '#eab308',
						trussGlow: '#fffbeb',
						floorAccent: '#fde047',
						podTrim: '#ffffff',
						screenCore: '#eab308'
					},
					scalars: { floorGlow: 1.0, rayOpacity: 0.86 }
				}
			]
		},
		wrong_reveal: {
			cueClass: 'is-cue-wrong-sweep',
			settleAfterMs: 0,
			settleFadeMs: 0,
			steps: [
				{
					delayMs: 0,
					fadeMs: 300,
					easing: 'out',
					colors: {
						rimPrimary: '#e11d48',
						rimSecondary: '#9f1239',
						archEdge: '#fb7185',
						wallBand: '#be123c',
						tierGlow: '#f43f5e',
						ribGlow: '#fda4af',
						rampGlow: '#be123c',
						trussGlow: '#ffe4e6',
						floorAccent: '#f43f5e',
						podTrim: '#fecdd3',
						screenCore: '#881337'
					},
					scalars: { floorGlow: 0.72, rayOpacity: 0.44 }
				},
				{
					delayMs: 580,
					fadeMs: 1050,
					easing: 'inOut',
					colors: {
						rimPrimary: '#7f1d1d',
						rimSecondary: '#4c0519',
						archEdge: '#9f1239',
						wallBand: '#581c1c',
						tierGlow: '#881337',
						ribGlow: '#7f1d1d',
						rampGlow: '#450a0a',
						trussGlow: '#9f1239',
						floorAccent: '#7f1d1d',
						podTrim: '#be123c',
						screenCore: '#2a0710'
					},
					scalars: { floorGlow: 0.48, rayOpacity: 0.28 }
				}
			]
		},
		lock_in: {
			cueClass: 'is-cue-lock-in',
			settleAfterMs: 0,
			settleFadeMs: 0,
			steps: [
				{
					delayMs: 0,
					fadeMs: 680,
					easing: 'inOut',
					colors: {
						archEdge: '#fbbf24',
						podTrim: '#fef3c7',
						trussGlow: '#fde68a',
						rampGlow: '#f59e0b',
						wallBand: '#d97706'
					},
					scalars: { floorGlow: 0.90, rayOpacity: 0.66 }
				}
			]
		},
		option_reveal: {
			cueClass: 'is-cue-reveal',
			settleAfterMs: 260,
			settleFadeMs: 420,
			steps: [
				{
					delayMs: 0,
					fadeMs: 180,
					easing: 'out',
					colors: {
						archEdge: '#bae6fd',
						podTrim: '#f0f9ff',
						ribGlow: '#e0f2fe',
						floorAccent: '#7dd3fc'
					},
					scalars: { floorGlow: 0.96 }
				}
			]
		}
	};

	function prefersReducedMotion() {
		try {
			return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
		} catch (e) {
			return false;
		}
	}

	function isLitePerfMode() {
		try {
			return !!(document && document.documentElement && document.documentElement.getAttribute('data-perf-mode') === 'lite');
		} catch (e) {
			return false;
		}
	}

	function easeValue(t, mode) {
		var x = Math.max(0, Math.min(1, t));
		if (mode === 'out') {
			return 1 - Math.pow(1 - x, 3);
		}
		return x < 0.5 ? (4 * x * x * x) : (1 - Math.pow(-2 * x + 2, 3) / 2);
	}

	function cancelCrossfade() {
		state.crossfadeId++;
		if (state.crossfadeRaf !== null) {
			if (typeof global.cancelAnimationFrame === 'function') {
				global.cancelAnimationFrame(state.crossfadeRaf);
			} else {
				clearTimeout(state.crossfadeRaf);
			}
			state.crossfadeRaf = null;
		}
	}

	var DERIVED_RGBA_MAP = {
		leftTop: '--studio-beam-left-top',
		leftMid: '--studio-beam-left-mid',
		rightTop: '--studio-beam-right-top',
		rightMid: '--studio-beam-right-mid',
		centerTop: '--studio-beam-center-top',
		centerMid: '--studio-beam-center-mid',
		horizonPrimary: '--studio-horizon-primary',
		horizonSecondary: '--studio-horizon-secondary',
		ambient: '--studio-ambient-tint'
	};

	var DERIVED_RGB_MAP = {
		rimPrimaryRgb: '--studio-rim-primary-rgb',
		rimSecondaryRgb: '--studio-rim-secondary-rgb'
	};

	function parseRgbaString(str) {
		if (!str) return null;
		var s = String(str).trim();
		var m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
		if (m) {
			return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]), a: m[4] !== undefined ? parseFloat(m[4]) : 1 };
		}
		if (s.charAt(0) === '#') {
			var c = hexToRgb(s);
			return { r: c.r, g: c.g, b: c.b, a: 1 };
		}
		return null;
	}

	function parseTripletString(str) {
		if (!str) return null;
		var m = String(str).trim().match(/^([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)$/);
		if (!m) return null;
		return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]) };
	}

	function writeDerivedInstant(st, derived) {
		if (!derived) return;
		if (!state.currentDerived) state.currentDerived = {};
		var dk;
		for (dk in DERIVED_RGBA_MAP) {
			if (Object.prototype.hasOwnProperty.call(DERIVED_RGBA_MAP, dk) && derived[dk]) {
				st.setProperty(DERIVED_RGBA_MAP[dk], derived[dk]);
				state.currentDerived[dk] = derived[dk];
			}
		}
		for (dk in DERIVED_RGB_MAP) {
			if (Object.prototype.hasOwnProperty.call(DERIVED_RGB_MAP, dk) && derived[dk]) {
				st.setProperty(DERIVED_RGB_MAP[dk], derived[dk]);
				state.currentDerived[dk] = derived[dk];
			}
		}
	}

	function writePaletteInstant(backdrop, palette, scalars, derived) {
		if (!backdrop) return;
		var st = backdrop.style;
		if (palette) {
			if (!state.currentPalette) state.currentPalette = {};
			for (var key in palette) {
				if (Object.prototype.hasOwnProperty.call(palette, key) && CROSSFADE_TOKEN_MAP[key] && palette[key]) {
					st.setProperty(CROSSFADE_TOKEN_MAP[key], palette[key]);
					state.currentPalette[key] = palette[key];
				}
			}
		}
		if (scalars) {
			if (!state.currentScalars) state.currentScalars = { floorGlow: 0.88, rayOpacity: 0.56, beamOpacity: 0.72, vignetteOpacity: 0.36 };
			if (typeof scalars.floorGlow === 'number') {
				st.setProperty('--studio-floor-glow', scalars.floorGlow.toFixed(2));
				state.currentScalars.floorGlow = scalars.floorGlow;
			}
			if (typeof scalars.rayOpacity === 'number') {
				st.setProperty('--studio-ray-opacity', scalars.rayOpacity.toFixed(2));
				state.currentScalars.rayOpacity = scalars.rayOpacity;
			}
			if (typeof scalars.beamOpacity === 'number') {
				st.setProperty('--studio-beam-opacity', scalars.beamOpacity.toFixed(2));
				state.currentScalars.beamOpacity = scalars.beamOpacity;
			}
			if (typeof scalars.vignetteOpacity === 'number') {
				st.setProperty('--studio-vignette-opacity', scalars.vignetteOpacity.toFixed(2));
				state.currentScalars.vignetteOpacity = scalars.vignetteOpacity;
			}
		}
		if (derived) {
			writeDerivedInstant(st, derived);
		}
	}

	function crossfadePaletteTo(backdrop, targetPalette, durationMs, opts) {
		if (!backdrop || !targetPalette) return;
		opts = opts || {};
		var targetScalars = opts.scalars || null;
		var targetDerived = opts.derived || null;
		var dur = (typeof durationMs === 'number') ? durationMs : 720;

		if (dur <= 0 || prefersReducedMotion() || !state.currentPalette) {
			cancelCrossfade();
			writePaletteInstant(backdrop, targetPalette, targetScalars, targetDerived);
			if (typeof opts.onComplete === 'function') opts.onComplete();
			return;
		}

		var startColors = {};
		var endColors = {};
		var keys = [];
		for (var k in targetPalette) {
			if (!Object.prototype.hasOwnProperty.call(targetPalette, k) || !CROSSFADE_TOKEN_MAP[k] || !targetPalette[k]) continue;
			var fromHex = state.currentPalette[k] || targetPalette[k];
			if (String(fromHex).toLowerCase() === String(targetPalette[k]).toLowerCase()) continue;
			startColors[k] = hexToRgb(fromHex);
			endColors[k] = hexToRgb(targetPalette[k]);
			keys.push(k);
		}

		var scalarKeys = [];
		var startScalars = {};
		var endScalars = {};
		var curScalars = state.currentScalars || { floorGlow: 0.88, rayOpacity: 0.56, beamOpacity: 0.72, vignetteOpacity: 0.36 };
		if (targetScalars) {
			var sNames = ['floorGlow', 'rayOpacity', 'beamOpacity', 'vignetteOpacity'];
			for (var si = 0; si < sNames.length; si++) {
				var sn = sNames[si];
				if (typeof targetScalars[sn] === 'number' && Math.abs((curScalars[sn] || 0) - targetScalars[sn]) > 0.005) {
					startScalars[sn] = (typeof curScalars[sn] === 'number') ? curScalars[sn] : targetScalars[sn];
					endScalars[sn] = targetScalars[sn];
					scalarKeys.push(sn);
				}
			}
		}

		var rgbaKeys = [];
		var startRgba = {};
		var endRgba = {};
		var rgbKeys = [];
		var startTriplet = {};
		var endTriplet = {};
		if (targetDerived) {
			var curDerived = state.currentDerived || {};
			for (var rk in DERIVED_RGBA_MAP) {
				if (!Object.prototype.hasOwnProperty.call(DERIVED_RGBA_MAP, rk) || !targetDerived[rk]) continue;
				var toR = parseRgbaString(targetDerived[rk]);
				if (!toR) continue;
				var fromR = parseRgbaString(curDerived[rk]) || toR;
				if (Math.abs(fromR.r - toR.r) < 0.5 && Math.abs(fromR.g - toR.g) < 0.5 && Math.abs(fromR.b - toR.b) < 0.5 && Math.abs(fromR.a - toR.a) < 0.005) continue;
				startRgba[rk] = fromR;
				endRgba[rk] = toR;
				rgbaKeys.push(rk);
			}
			for (var tk in DERIVED_RGB_MAP) {
				if (!Object.prototype.hasOwnProperty.call(DERIVED_RGB_MAP, tk) || !targetDerived[tk]) continue;
				var toT = parseTripletString(targetDerived[tk]);
				if (!toT) continue;
				var fromT = parseTripletString(curDerived[tk]) || toT;
				if (Math.abs(fromT.r - toT.r) < 0.5 && Math.abs(fromT.g - toT.g) < 0.5 && Math.abs(fromT.b - toT.b) < 0.5) continue;
				startTriplet[tk] = fromT;
				endTriplet[tk] = toT;
				rgbKeys.push(tk);
			}
		}

		if (keys.length === 0 && scalarKeys.length === 0 && rgbaKeys.length === 0 && rgbKeys.length === 0) {
			if (targetDerived) writeDerivedInstant(backdrop.style, targetDerived);
			if (typeof opts.onComplete === 'function') opts.onComplete();
			return;
		}

		cancelCrossfade();
		var myId = state.crossfadeId;
		var startTime = (typeof global.performance === 'object' && typeof global.performance.now === 'function')
			? global.performance.now()
			: Date.now();
		var easing = opts.easing || 'inOut';
		var scheduleNext = (typeof global.requestAnimationFrame === 'function')
			? function(cb) { return global.requestAnimationFrame(cb); }
			: function(cb) { return setTimeout(function() { cb(Date.now()); }, 16); };

		var lastTickTs = 0;
		var minFrameMs = isLitePerfMode() ? 50 : 33; // ~20fps in Lite Mode, ~30fps in High Mode keeps smooth fades cool on low-end GPUs

		function frame(nowTs) {
			if (myId !== state.crossfadeId) return;
			if (typeof document !== 'undefined' && document.hidden) {
				state.crossfadeRaf = scheduleNext(frame);
				return;
			}
			var now = (typeof nowTs === 'number') ? nowTs : Date.now();
			var rawT = (now - startTime) / dur;
			var clamped = rawT >= 1 ? 1 : (rawT <= 0 ? 0 : rawT);
			if (clamped < 1 && lastTickTs && (now - lastTickTs) < minFrameMs) {
				state.crossfadeRaf = scheduleNext(frame);
				return;
			}
			lastTickTs = now;
			var p = easeValue(clamped, easing);
			var st = backdrop.style;

			if (!state.currentPalette) state.currentPalette = {};
			for (var i = 0; i < keys.length; i++) {
				var key = keys[i];
				var a = startColors[key];
				var b = endColors[key];
				var r = Math.round(a.r + (b.r - a.r) * p);
				var g = Math.round(a.g + (b.g - a.g) * p);
				var bl = Math.round(a.b + (b.b - a.b) * p);
				var hex = '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
				st.setProperty(CROSSFADE_TOKEN_MAP[key], hex);
				state.currentPalette[key] = hex;
			}

			if (scalarKeys.length > 0) {
				if (!state.currentScalars) state.currentScalars = {};
				var sCssMap = {
					floorGlow: '--studio-floor-glow',
					rayOpacity: '--studio-ray-opacity',
					beamOpacity: '--studio-beam-opacity',
					vignetteOpacity: '--studio-vignette-opacity'
				};
				for (var j = 0; j < scalarKeys.length; j++) {
					var sk = scalarKeys[j];
					var v = startScalars[sk] + (endScalars[sk] - startScalars[sk]) * p;
					st.setProperty(sCssMap[sk], v.toFixed(2));
					state.currentScalars[sk] = v;
				}
			}

			if (rgbaKeys.length > 0 || rgbKeys.length > 0) {
				if (!state.currentDerived) state.currentDerived = {};
				for (var ri = 0; ri < rgbaKeys.length; ri++) {
					var rKey = rgbaKeys[ri];
					var ra = startRgba[rKey];
					var rb = endRgba[rKey];
					var rr = Math.round(ra.r + (rb.r - ra.r) * p);
					var rg = Math.round(ra.g + (rb.g - ra.g) * p);
					var rbl = Math.round(ra.b + (rb.b - ra.b) * p);
					var ral = ra.a + (rb.a - ra.a) * p;
					var rgbaStr = 'rgba(' + rr + ', ' + rg + ', ' + rbl + ', ' + ral.toFixed(3) + ')';
					st.setProperty(DERIVED_RGBA_MAP[rKey], rgbaStr);
					state.currentDerived[rKey] = rgbaStr;
				}
				for (var ti = 0; ti < rgbKeys.length; ti++) {
					var tKey = rgbKeys[ti];
					var ta = startTriplet[tKey];
					var tb = endTriplet[tKey];
					var tr = Math.round(ta.r + (tb.r - ta.r) * p);
					var tg = Math.round(ta.g + (tb.g - ta.g) * p);
					var tbl = Math.round(ta.b + (tb.b - ta.b) * p);
					var tStr = tr + ', ' + tg + ', ' + tbl;
					st.setProperty(DERIVED_RGB_MAP[tKey], tStr);
					state.currentDerived[tKey] = tStr;
				}
			}

			if (clamped < 1) {
				state.crossfadeRaf = scheduleNext(frame);
			} else {
				state.crossfadeRaf = null;
				if (typeof opts.onComplete === 'function') opts.onComplete();
			}
		}

		state.crossfadeRaf = scheduleNext(frame);
	}

	function clearLedColorSweeps(keepLockClass) {
		for (var i = 0; i < state.sweepTimers.length; i++) {
			clearTimeout(state.sweepTimers[i]);
		}
		state.sweepTimers = [];
		state.activeSweepType = null;
		var backdrop = document.getElementById('studioStageBackdrop');
		if (!backdrop) return;
		backdrop.removeAttribute('data-led-sweep');
		backdrop.classList.remove('is-cue-reveal', 'is-cue-lights-down', 'is-cue-correct-sweep', 'is-cue-wrong-sweep');
		if (!keepLockClass) {
			backdrop.classList.remove('is-cue-lock-in');
		}
	}

	function triggerLedColorSweep(sweepType, opts) {
		opts = opts || {};
		var map = {
			'lights-down': 'music_drop',
			'music-drop': 'music_drop',
			'correct-sweep': 'correct_reveal',
			'correct': 'correct_reveal',
			'wrong-sweep': 'wrong_reveal',
			'wrong': 'wrong_reveal',
			'lock-in': 'lock_in',
			'reveal': 'option_reveal'
		};
		var norm = map[sweepType] || sweepType;
		var def = LED_COLOR_SWEEPS[norm];
		var backdrop = document.getElementById('studioStageBackdrop');
		if (!def || !backdrop) return false;

		if (state.lightShowActive) {
			if (norm === 'correct_reveal' || norm === 'wrong_reveal') {
				stopEasterEggLightShow({ skipRefresh: true, silent: true });
			} else {
				return false;
			}
		}

		var now = Date.now();
		var dedupeKey = norm + ':' + (opts.step || '');
		if (!opts.force && state.lastSweepKey === dedupeKey && (now - state.lastSweepAt) < 180) {
			return false;
		}
		state.lastSweepKey = dedupeKey;
		state.lastSweepAt = now;

		clearLedColorSweeps(norm === 'lock_in');
		state.activeSweepType = norm;
		backdrop.setAttribute('data-led-sweep', norm);
		if (norm === 'option_reveal' && opts.step) {
			backdrop.setAttribute('data-cue-step', String(opts.step));
		} else {
			backdrop.removeAttribute('data-cue-step');
		}
		if (!prefersReducedMotion()) {
			backdrop.classList.remove(def.cueClass);
			void backdrop.offsetWidth;
		}
		backdrop.classList.add(def.cueClass);

		if (prefersReducedMotion()) {
			var finalStep = def.steps[def.steps.length - 1];
			if (finalStep) writePaletteInstant(backdrop, finalStep.colors, finalStep.scalars);
		} else {
			for (var i = 0; i < def.steps.length; i++) {
				(function(stepObj) {
					var runStep = function() {
						crossfadePaletteTo(backdrop, stepObj.colors, stepObj.fadeMs || 420, {
							easing: stepObj.easing || 'inOut',
							scalars: stepObj.scalars || null
						});
					};
					if (stepObj.delayMs <= 0) {
						runStep();
					} else {
						var tid = setTimeout(runStep, stepObj.delayMs);
						state.sweepTimers.push(tid);
					}
				})(def.steps[i]);
			}
		}

		var settleMs = (typeof opts.durationMs === 'number') ? opts.durationMs : def.settleAfterMs;
		if (opts.isMilestone && norm === 'correct_reveal' && settleMs < 2050) {
			settleMs = 2050;
		}
		if (settleMs > 0) {
			var settleFadeMs = def.settleFadeMs || 850;
			var settleTid = setTimeout(function() {
				state.activeSweepType = null;
				backdrop.removeAttribute('data-led-sweep');
				backdrop.classList.remove('is-cue-reveal', 'is-cue-lights-down', 'is-cue-correct-sweep', 'is-cue-wrong-sweep');
				if (!state.previewPhase && !global.__wrongAnswerLightingActive && !global.__millionaireWinLightingActive && !global.__walkAwayLightingActive) {
					refreshStudioLightingFromState({ source: 'sweep-settle', crossfadeMs: settleFadeMs });
				}
			}, settleMs);
			state.sweepTimers.push(settleTid);
		}
		return true;
	}

	function syncStudioAudioDropCue(filename) {
		var name = String(filename || '').toLowerCase();
		if (!name) return false;
		if (
			name.indexOf('lights_down') !== -1 ||
			name.indexOf('before_q') !== -1 ||
			name.indexOf('lets_play') !== -1 ||
			name.indexOf('main_theme') !== -1 ||
			name.indexOf('q6_') !== -1 ||
			name.indexOf('q11_') !== -1 ||
			name.indexOf('q14_') !== -1 ||
			name.indexOf('q15_') !== -1 && name.indexOf('correct') === -1 && name.indexOf('wrong') === -1
		) {
			return triggerLedColorSweep('music_drop', { source: 'audio-drop' });
		}
		if (name.indexOf('final_answer') !== -1 || name.indexOf('tension') !== -1) {
			return triggerLedColorSweep('lock_in', { source: 'audio-lock' });
		}
		if (name.indexOf('q5_correct') !== -1 || name.indexOf('q10_correct') !== -1 || name.indexOf('q15_correct') !== -1 || name.indexOf('millionaire') !== -1) {
			return triggerLedColorSweep('correct_reveal', { isMilestone: true, source: 'audio-correct' });
		}
		if (name.indexOf('correct') !== -1) {
			return triggerLedColorSweep('correct_reveal', { source: 'audio-correct' });
		}
		if (name.indexOf('wrong') !== -1) {
			return triggerLedColorSweep('wrong_reveal', { source: 'audio-wrong' });
		}
		return false;
	}

	// =========================================================================
	// Hidden Easter Egg: Multi-Act Studio Light Show (Key 'G')
	// Drives every real rig beam, laser cone, floor lamp, wave ring, and arch.
	// =========================================================================
	function buildLightShowScene(left, right, accent, opts) {
		opts = opts || {};
		var baseTop = opts.baseTop || mixHex('#040814', left, 0.22);
		var baseMid = opts.baseMid || mixHex('#030612', right, 0.16);
		var baseEdge = opts.baseEdge || '#010308';
		return {
			palette: {
				rimPrimary: left,
				rimSecondary: right,
				archEdge: mixHex(accent, '#ffffff', 0.25),
				wallBand: mixHex(left, right, 0.35),
				tierGlow: mixHex(right, '#ffffff', 0.14),
				ribGlow: mixHex(left, '#ffffff', 0.18),
				rampGlow: mixHex(left, right, 0.5),
				trussGlow: mixHex(accent, '#ffffff', 0.32),
				pillarFace: mixHex(left, accent, 0.3),
				floorAccent: accent,
				floorGold: opts.gold || accent,
				floorGoldHighlight: mixHex(opts.gold || accent, '#ffffff', 0.6),
				podTrim: mixHex(accent, '#ffffff', 0.35),
				screenRay: left,
				screenCore: right,
				baseTop: baseTop,
				baseMid: baseMid,
				baseEdge: baseEdge
			},
			scalars: {
				beamOpacity: (typeof opts.beamOpacity === 'number') ? opts.beamOpacity : 1.0,
				rayOpacity: (typeof opts.rayOpacity === 'number') ? opts.rayOpacity : 0.94,
				floorGlow: (typeof opts.floorGlow === 'number') ? opts.floorGlow : 1.0,
				vignetteOpacity: (typeof opts.vignetteOpacity === 'number') ? opts.vignetteOpacity : 0.26
			},
			derived: buildDerivedFromColors({
				beamColorLeft: left,
				beamColorRight: right,
				rimPrimary: left,
				rimSecondary: right,
				floorAccent: accent,
				floorGold: opts.gold || accent,
				screenRay: left,
				beamIntensity: (typeof opts.beamOpacity === 'number') ? opts.beamOpacity : 1.0
			})
		};
	}

	var EASTER_EGG_LIGHT_SHOW_CUES = [
		// Calm, photosensitive-safe multi-act broadcast crossfade (no blackout dips or white flashes)
		{ delayMs: 0,     fadeMs: 1400, act: 'act-1', scene: buildLightShowScene('#2563eb', '#eab308', '#60a5fa', { gold: '#eab308', beamOpacity: 0.88, rayOpacity: 0.76, floorGlow: 0.90, vignetteOpacity: 0.36 }) },
		{ delayMs: 2100,  fadeMs: 1700, act: 'act-2', scene: buildLightShowScene('#0d9488', '#7c3aed', '#2dd4bf', { gold: '#38bdf8', beamOpacity: 0.88, rayOpacity: 0.76, floorGlow: 0.90, vignetteOpacity: 0.38 }) },
		{ delayMs: 4300,  fadeMs: 1700, act: 'act-2', scene: buildLightShowScene('#1d4ed8', '#d97706', '#fbbf24', { gold: '#f59e0b', beamOpacity: 0.88, rayOpacity: 0.78, floorGlow: 0.90, vignetteOpacity: 0.36 }) },
		{ delayMs: 6500,  fadeMs: 1700, act: 'act-3', scene: buildLightShowScene('#4338ca', '#10b981', '#34d399', { gold: '#2dd4bf', beamOpacity: 0.88, rayOpacity: 0.76, floorGlow: 0.90, vignetteOpacity: 0.38 }) },
		{ delayMs: 8700,  fadeMs: 1700, act: 'act-3', scene: buildLightShowScene('#9333ea', '#0284c7', '#c084fc', { gold: '#60a5fa', beamOpacity: 0.88, rayOpacity: 0.76, floorGlow: 0.90, vignetteOpacity: 0.38 }) },
		{ delayMs: 10900, fadeMs: 1800, act: 'act-4', scene: buildLightShowScene('#1e40af', '#f59e0b', '#fde68a', { gold: '#f59e0b', beamOpacity: 0.90, rayOpacity: 0.78, floorGlow: 0.90, vignetteOpacity: 0.34 }) }
	];
	var EASTER_EGG_LIGHT_SHOW_DURATION_MS = 14800;

	function stopEasterEggLightShow(options) {
		options = options || {};
		var wasActive = state.lightShowActive;
		for (var i = 0; i < state.lightShowTimers.length; i++) {
			clearTimeout(state.lightShowTimers[i]);
		}
		state.lightShowTimers = [];
		if (state.lightShowEndTimer) {
			clearTimeout(state.lightShowEndTimer);
			state.lightShowEndTimer = null;
		}
		state.lightShowActive = false;

		var els = getBackdropAndRig();
		if (els.backdrop) {
			els.backdrop.classList.remove('is-easter-egg-lightshow');
			els.backdrop.removeAttribute('data-lightshow-act');
		}
		if (els.rig) {
			els.rig.classList.remove('is-easter-egg-lightshow');
			els.rig.removeAttribute('data-lightshow-act');
		}

		if (wasActive && !options.skipRefresh) {
			refreshStudioLightingFromState({ source: 'light-show-end', crossfadeMs: options.crossfadeMs || 950 });
		}
		if (wasActive && !options.silent && typeof global.showToastNotification === 'function') {
			global.showToastNotification(options.autoEnded ? '✨ Light show complete' : '↺ Light show stopped');
		}
		return wasActive;
	}

	function triggerEasterEggLightShow(options) {
		options = options || {};
		var els = getBackdropAndRig();
		if (!els.backdrop || !els.rig) return false;

		if (state.lightShowActive) {
			stopEasterEggLightShow({ skipRefresh: true, silent: true });
		}
		clearLedColorSweeps(false);
		state.lightShowActive = true;

		els.backdrop.classList.add('is-easter-egg-lightshow');
		els.rig.classList.add('is-easter-egg-lightshow');
		els.backdrop.setAttribute('data-lightshow-act', 'act-1');
		els.rig.setAttribute('data-lightshow-act', 'act-1');

		var reduced = prefersReducedMotion();
		var cues = reduced
			? [
				{ delayMs: 0,    fadeMs: 1600, act: 'act-1', scene: EASTER_EGG_LIGHT_SHOW_CUES[0].scene },
				{ delayMs: 3600, fadeMs: 1800, act: 'act-2', scene: EASTER_EGG_LIGHT_SHOW_CUES[2].scene },
				{ delayMs: 7400, fadeMs: 1800, act: 'act-3', scene: EASTER_EGG_LIGHT_SHOW_CUES[4].scene },
				{ delayMs: 11200, fadeMs: 1800, act: 'act-4', scene: EASTER_EGG_LIGHT_SHOW_CUES[5].scene }
			]
			: EASTER_EGG_LIGHT_SHOW_CUES;

		for (var i = 0; i < cues.length; i++) {
			(function(cue) {
				var runCue = function() {
					if (!state.lightShowActive) return;
					if (els.backdrop && cue.act) els.backdrop.setAttribute('data-lightshow-act', cue.act);
					if (els.rig && cue.act) els.rig.setAttribute('data-lightshow-act', cue.act);
					crossfadePaletteTo(els.backdrop, cue.scene.palette, cue.fadeMs, {
						easing: 'inOut',
						scalars: cue.scene.scalars,
						derived: cue.scene.derived
					});
				};
				if (cue.delayMs <= 0) {
					runCue();
				} else {
					state.lightShowTimers.push(setTimeout(runCue, cue.delayMs));
				}
			})(cues[i]);
		}

		state.lightShowEndTimer = setTimeout(function() {
			stopEasterEggLightShow({ autoEnded: true, crossfadeMs: 1100, silent: !!options.silent });
		}, EASTER_EGG_LIGHT_SHOW_DURATION_MS);

		if (!options.silent && typeof global.showToastNotification === 'function') {
			global.showToastNotification('✨ Studio Light Show! (Press G to stop)');
		}
		return true;
	}

	function toggleEasterEggLightShow() {
		if (state.lightShowActive) {
			stopEasterEggLightShow({ crossfadeMs: 700 });
			return false;
		}
		return triggerEasterEggLightShow();
	}

	function getBackdropAndRig() {
		var backdrop = document.getElementById('studioStageBackdrop');
		var rig = backdrop ? backdrop.querySelector('.studio-lighting-rig') : null;
		return { backdrop: backdrop, rig: rig };
	}

	function applyThemeToDOM(phaseKey, theme, context) {
		var els = getBackdropAndRig();
		var backdrop = els.backdrop;
		var rig = els.rig;
		if (!backdrop || !rig) return null;

		var ctx = context || {};
		var working = Object.assign({}, theme);

		// Context modulations (preserve base hue while tightening focus or lifting energy)
		var beamInt = typeof working.beamIntensity === 'number' ? working.beamIntensity : 0.7;
		var rayOp = typeof working.rayOpacity === 'number' ? working.rayOpacity : 0.55;
		var floorGlow = typeof working.floorGlow === 'number' ? working.floorGlow : 0.8;
		var vigOp = typeof working.vignetteOpacity === 'number' ? working.vignetteOpacity : 0.42;

		if (ctx.locked) {
			// "Final answer?" — tighter focus, stronger outer vignette, warm gold-amber rim flare while preserving round identity
			vigOp = Math.min(0.84, vigOp + 0.18);
			beamInt = Math.min(1.0, beamInt + 0.14);
			rayOp = Math.min(0.9, rayOp + 0.12);
			if (phaseKey === 'round_1' || phaseKey === 'round_2' || phaseKey === 'round_3') {
				working.archEdge = mixHex(working.archEdge, '#fbbf24', 0.45);
				working.podTrim = mixHex(working.podTrim, '#f59e0b', 0.56);
				working.trussGlow = mixHex(working.trussGlow, '#fef08a', 0.50);
			}
		}

		if (ctx.lifelineActive) {
			beamInt = Math.min(1.0, beamInt + 0.12);
			floorGlow = Math.min(1.0, floorGlow + 0.10);
			rayOp = Math.min(0.92, rayOp + 0.10);
		}

		if (ctx.superpower) {
			working.floorGold = '#facc15';
			working.floorGoldHighlight = '#fffbeb';
			working.archEdge = mixHex(working.archEdge, '#facc15', 0.5);
			beamInt = Math.min(1.0, beamInt + 0.14);
		}

		if (state.questionEnergyActive) {
			beamInt = Math.min(1.0, beamInt + 0.10);
			floorGlow = Math.min(1.0, floorGlow + 0.08);
		}

		if (ctx.customPair && ctx.customPair.leftColor && ctx.customPair.rightColor) {
			var cpLeft = ctx.customPair.leftColor;
			var cpRight = ctx.customPair.rightColor;
			var cpAccent = isValidHexColor(ctx.customPair.accentColor) ? ctx.customPair.accentColor : mixHex(cpLeft, cpRight, 0.5);
			working.beamColorLeft = cpLeft;
			working.beamColorRight = cpRight;
			working.rimPrimary = cpLeft;
			working.rimSecondary = cpRight;
			working.archEdge = mixHex(cpLeft, '#ffffff', 0.22);
			working.wallBand = cpLeft;
			working.tierGlow = cpRight;
			working.ribGlow = mixHex(cpLeft, '#ffffff', 0.15);
			working.rampGlow = mixHex(cpLeft, cpRight, 0.4);
			working.trussGlow = mixHex(cpAccent, '#ffffff', 0.22);
			working.pillarFace = mixHex(cpLeft, cpRight, 0.35);
			working.floorAccent = cpAccent;
			working.floorGold = ctx.customPair.accentColor ? cpAccent : working.floorGold;
			working.floorGoldHighlight = ctx.customPair.accentColor ? mixHex(cpAccent, '#ffffff', 0.58) : working.floorGoldHighlight;
			working.podTrim = mixHex(cpAccent, '#ffffff', 0.3);
			working.screenRay = cpLeft;
			working.screenCore = cpRight;
			beamInt = Math.max(beamInt, ctx.customPair.isNeonOverride ? 0.90 : 0.82);
			rayOp = Math.max(rayOp, ctx.customPair.isNeonOverride ? 0.78 : rayOp);
			floorGlow = Math.max(floorGlow, ctx.customPair.isNeonOverride ? 0.96 : floorGlow);
		}

		var isOutcomePhase = (phaseKey === 'correct_answer' || phaseKey === 'wrong_answer' || phaseKey === 'walk_away' || phaseKey === 'grand_win');
		var activeLifelineKey = null;
		if (!isOutcomePhase) {
			if (ctx.activeLifeline && LIFELINE_LED_THEMES[ctx.activeLifeline]) {
				activeLifelineKey = ctx.activeLifeline;
			} else if (ctx.lifelineActive) {
				activeLifelineKey = 'ata';
			}
		}
		if (activeLifelineKey) {
			var llPalette = LIFELINE_LED_THEMES[activeLifelineKey];
			for (var llProp in llPalette) {
				if (Object.prototype.hasOwnProperty.call(llPalette, llProp)) {
					working[llProp] = llPalette[llProp];
				}
			}
			beamInt = Math.max(beamInt, 0.86);
			floorGlow = Math.max(floorGlow, 0.96);
			rayOp = Math.max(rayOp, 0.72);
		}

		// Strong distinct per-mode lighting identity + base dome tones + aligned beam geometry
		var activeModeNow = detectActiveGameMode();
		var modeSig = MODE_LIGHTING_SIGNATURES[activeModeNow] || MODE_LIGHTING_SIGNATURES.solo;
		var useNeonBase = !!(ctx.customPair && ctx.customPair.baseTop && !isOutcomePhase && phaseKey !== 'jump_blackout');
		working.baseTop = useNeonBase ? ctx.customPair.baseTop : modeSig.baseTop;
		working.baseMid = useNeonBase ? (ctx.customPair.baseMid || modeSig.baseMid) : modeSig.baseMid;
		working.baseEdge = useNeonBase ? (ctx.customPair.baseEdge || modeSig.baseEdge) : modeSig.baseEdge;

		if (!isOutcomePhase && !activeLifelineKey && !ctx.customPair && !ctx.locked && phaseKey !== 'jump_blackout' && modeSig.weight > 0) {
			var mw = phaseKey === 'intro' ? (modeSig.weight * 0.52) : modeSig.weight;
			var modeBlendKeys = [
				'rimPrimary', 'rimSecondary', 'archEdge', 'wallBand', 'tierGlow', 'ribGlow',
				'rampGlow', 'trussGlow', 'pillarFace', 'floorAccent', 'floorGold',
				'floorGoldHighlight', 'podTrim', 'screenRay', 'screenCore',
				'beamColorLeft', 'beamColorRight'
			];
			for (var mk = 0; mk < modeBlendKeys.length; mk++) {
				var mKey = modeBlendKeys[mk];
				if (modeSig[mKey]) {
					working[mKey] = mixHex(working[mKey] || modeSig[mKey], modeSig[mKey], mw);
				}
			}
		}

		// Smooth timer-pressure color shift (warning -> warm amber, critical -> urgent crimson)
		var tp = (!isOutcomePhase && !activeLifelineKey && typeof ctx.timerPressure === 'number')
			? Math.max(0, Math.min(1, ctx.timerPressure))
			: (!isOutcomePhase && !activeLifelineKey && ctx.timerUrgent ? 1 : 0);
		if (tp > 0.05) {
			var warnTarget = tp >= 0.85 ? '#ef4444' : '#f59e0b';
			var warnAccent = tp >= 0.85 ? '#f87171' : '#fbbf24';
			var blendAmt = tp >= 0.85 ? 0.56 : 0.34;
			working.rimSecondary = mixHex(working.rimSecondary, warnTarget, blendAmt);
			working.archEdge = mixHex(working.archEdge, warnAccent, blendAmt * 0.9);
			working.podTrim = mixHex(working.podTrim, warnAccent, blendAmt);
			working.trussGlow = mixHex(working.trussGlow || working.archEdge, warnAccent, blendAmt * 0.85);
			working.beamColorRight = mixHex(working.beamColorRight, warnTarget, blendAmt);
			working.floorAccent = mixHex(working.floorAccent, warnTarget, blendAmt * 0.65);
			vigOp = Math.min(0.86, vigOp + (tp >= 0.85 ? 0.18 : 0.09));
			beamInt = Math.min(1.0, beamInt + (tp >= 0.85 ? 0.12 : 0.06));
			working.pulseDuration = tp >= 0.85 ? '3.4s' : '5.2s';
		}

		working.beamIntensity = beamInt;
		var derived = buildDerivedFromColors(working);

		// Set architectural + rig CSS variables on #studioStageBackdrop with smooth RGB crossfades between dramatic cues
		var rootStyle = backdrop.style;
		var targetPalette = {
			rimPrimary: working.rimPrimary,
			rimSecondary: working.rimSecondary,
			archEdge: working.archEdge,
			wallBand: working.wallBand,
			tierGlow: working.tierGlow,
			ribGlow: working.ribGlow || working.archEdge,
			rampGlow: working.rampGlow || working.floorAccent,
			trussGlow: working.trussGlow || working.beamColorLeft || working.archEdge,
			pillarFace: working.pillarFace || working.rimPrimary,
			floorAccent: working.floorAccent,
			floorGold: working.floorGold,
			floorGoldHighlight: working.floorGoldHighlight || '#fef08a',
			podTrim: working.podTrim,
			screenRay: working.screenRay,
			screenCore: working.screenCore || working.rimSecondary,
			baseTop: working.baseTop || modeSig.baseTop,
			baseMid: working.baseMid || modeSig.baseMid,
			baseEdge: working.baseEdge || modeSig.baseEdge
		};
		var targetScalars = {
			beamOpacity: beamInt,
			rayOpacity: rayOp,
			floorGlow: floorGlow,
			vignetteOpacity: vigOp
		};

		// Merge any explicit RGBA overrides from customPair (e.g. 100 studio light presets) into derived so beams fade synchronously with the walls
		var targetDerived = Object.assign({}, derived);
		if (ctx.customPair && ctx.customPair.leftTop) {
			var cpFields = ['leftTop', 'leftMid', 'rightTop', 'rightMid', 'centerTop', 'centerMid', 'horizonPrimary', 'horizonSecondary', 'ambient'];
			for (var cpi = 0; cpi < cpFields.length; cpi++) {
				var cpf = cpFields[cpi];
				if (ctx.customPair[cpf]) targetDerived[cpf] = ctx.customPair[cpf];
			}
		}

		// Clear any stale direct overrides on rig.style so #studioStageBackdrop is the single smoothly animated source of truth
		rig.style.removeProperty('--studio-beam-left-top');
		rig.style.removeProperty('--studio-beam-left-mid');
		rig.style.removeProperty('--studio-beam-right-top');
		rig.style.removeProperty('--studio-beam-right-mid');
		rig.style.removeProperty('--studio-beam-center-top');
		rig.style.removeProperty('--studio-beam-center-mid');
		rig.style.removeProperty('--studio-horizon-primary');
		rig.style.removeProperty('--studio-horizon-secondary');
		rig.style.removeProperty('--studio-ambient-tint');

		var skipSweepInterrupt = (
			(state.activeSweepType === 'music_drop' || state.activeSweepType === 'correct_reveal' || state.activeSweepType === 'wrong_reveal') &&
			ctx.source !== 'sweep-settle' &&
			ctx.source !== 'init' &&
			ctx.source !== 'dom-ready' &&
			ctx.source !== 'preview-auto' &&
			ctx.source !== 'color-picker'
		);

		var useInstant = !state.currentPalette ||
			ctx.instant === true ||
			ctx.source === 'init' ||
			ctx.source === 'dom-ready' ||
			ctx.source === 'color-picker';

		if (!skipSweepInterrupt) {
			if (useInstant) {
				cancelCrossfade();
				writePaletteInstant(backdrop, targetPalette, targetScalars, targetDerived);
			} else {
				var fadeDuration = (typeof ctx.crossfadeMs === 'number')
					? ctx.crossfadeMs
					: (ctx.customPair ? 1400 : (activeLifelineKey ? 1550 : (isOutcomePhase ? 1900 : (tp >= 0.85 ? 520 : (tp > 0.05 ? 760 : 1850)))));
				crossfadePaletteTo(backdrop, targetPalette, fadeDuration, {
					easing: 'inOut',
					scalars: targetScalars,
					derived: targetDerived
				});
			}
		}
		rootStyle.setProperty('--studio-pulse-duration', working.pulseDuration || '9s');

		var activeModeKey = detectActiveGameMode();
		applyModeBeamGeometry(backdrop, activeModeKey);
		backdrop.setAttribute('data-game-mode', activeModeKey);
		rig.setAttribute('data-game-mode', activeModeKey);
		if (document.body) {
			document.body.setAttribute('data-game-mode', activeModeKey);
		}
		backdrop.setAttribute('data-studio-phase', phaseKey);
		if (activeLifelineKey) {
			backdrop.setAttribute('data-active-lifeline', activeLifelineKey);
		} else {
			backdrop.removeAttribute('data-active-lifeline');
		}
		var prevThemeAttr = rig.getAttribute('data-lighting-theme');
		var nextThemeAttr = activeLifelineKey ? ('lifeline-' + activeLifelineKey) : (ctx.themeAttribute || phaseKey);
		rig.setAttribute('data-studio-phase', phaseKey);
		rig.setAttribute('data-lighting-theme', nextThemeAttr);

		if (prevThemeAttr && prevThemeAttr !== nextThemeAttr) {
			backdrop.classList.add('is-light-shifting');
			rig.classList.add('is-light-shifting');
			clearTimeout(state.lightShiftTimer);
			state.lightShiftTimer = setTimeout(function() {
				var bEl = document.getElementById('studioStageBackdrop');
				var rEl = document.querySelector('.studio-lighting-rig');
				if (bEl) bEl.classList.remove('is-light-shifting');
				if (rEl) rEl.classList.remove('is-light-shifting');
			}, 2200);
		}

		backdrop.classList.toggle('is-phase-intro', phaseKey === 'intro');
		backdrop.classList.toggle('is-phase-round-1', phaseKey === 'round_1');
		backdrop.classList.toggle('is-phase-round-2', phaseKey === 'round_2');
		backdrop.classList.toggle('is-phase-round-3', phaseKey === 'round_3');
		backdrop.classList.toggle('is-phase-round-4', phaseKey === 'round_4');
		backdrop.classList.toggle('is-phase-round-finale', phaseKey === 'round_finale');
		backdrop.classList.toggle('is-phase-early', phaseKey === 'round_1');
		backdrop.classList.toggle('is-phase-mid', phaseKey === 'round_2' || phaseKey === 'round_3');
		backdrop.classList.toggle('is-phase-high-stakes', phaseKey === 'round_4' || phaseKey === 'round_finale');
		backdrop.classList.toggle('is-phase-correct', phaseKey === 'correct_answer');
		backdrop.classList.toggle('is-phase-wrong', phaseKey === 'wrong_answer');
		backdrop.classList.toggle('is-phase-walk-away', phaseKey === 'walk_away');
		backdrop.classList.toggle('is-phase-grand-win', phaseKey === 'grand_win');
		backdrop.classList.toggle('is-phase-millionaire', phaseKey === 'grand_win');
		backdrop.classList.toggle('is-phase-jump-blackout', phaseKey === 'jump_blackout');
		rig.classList.toggle('is-phase-jump-blackout', phaseKey === 'jump_blackout');
		var isFffPhase = phaseKey.indexOf('fff_') === 0;
		backdrop.classList.toggle('is-phase-fff', isFffPhase);
		backdrop.classList.toggle('is-phase-fff-intro', phaseKey === 'fff_intro');
		backdrop.classList.toggle('is-phase-fff-reading', phaseKey === 'fff_reading');
		backdrop.classList.toggle('is-phase-fff-countdown', phaseKey === 'fff_countdown');
		backdrop.classList.toggle('is-phase-fff-locked', phaseKey === 'fff_locked');
		backdrop.classList.toggle('is-phase-fff-reveal', phaseKey === 'fff_reveal');
		backdrop.classList.toggle('is-phase-fff-winner', phaseKey === 'fff_winner');
		rig.classList.toggle('is-phase-fff', isFffPhase);
		backdrop.classList.toggle('is-answer-locked', !!ctx.locked);
		rig.classList.toggle('is-answer-locked', !!ctx.locked);
		backdrop.classList.toggle('is-lifeline-lifted', !!ctx.lifelineActive);
		backdrop.classList.toggle('is-superpower-aura', !!ctx.superpower);
		backdrop.classList.toggle('is-topdown-pulse', !!ctx.topDownPulse);
		rig.classList.toggle('is-topdown-pulse', !!ctx.topDownPulse);
		backdrop.classList.toggle('is-question-energy-lift', !!state.questionEnergyActive);

		return phaseKey;
	}

	/**
	 * Primary centralized studio phase controller.
	 * @param {string} phase - 'intro' | 'early_questions' | 'mid_game' | 'high_stakes' | 'correct_answer' | 'wrong_answer' | 'walk_away' | 'grand_win' (plus aliases)
	 * @param {object} [meta] - Optional runtime metadata:
	 *   { source, locked, timerUrgent, lifelineActive, superpower, energyLift, transientMs, settleToPhase, isPreview, customPair, themeAttribute, clearPreview }
	 */
	function setStudioPhase(phase, meta) {
		meta = meta || {};
		var normalized = normalizePhaseKey(phase);

		if (meta.clearPreview) {
			state.previewPhase = null;
		}
		if (meta.isPreview) {
			state.previewPhase = normalized;
		}

		// Record live auto phase whenever non-preview update arrives
		if (!meta.isPreview && !meta.transientOnly) {
			state.autoPhase = normalized;
		}

		// Clear pending transient auto-settle if explicitly setting a non-transient or preview state
		if (state.transientTimer && (!meta.transientMs || meta.isPreview)) {
			clearTimeout(state.transientTimer);
			state.transientTimer = null;
		}

		if (meta.energyLift) {
			state.questionEnergyActive = true;
			clearTimeout(state.questionEnergyTimer);
			state.questionEnergyTimer = setTimeout(function() {
				state.questionEnergyActive = false;
				var backdropEl = document.getElementById('studioStageBackdrop');
				if (backdropEl) backdropEl.classList.remove('is-question-energy-lift');
			}, 1450);
		}

		// If Preview mode is active and this call is a background game update, preserve preview phase
		var effectivePhase = (state.previewPhase && !meta.isPreview) ? state.previewPhase : normalized;

		if (typeof meta.locked === 'boolean') state.locked = meta.locked;
		if (typeof meta.timerUrgent === 'boolean') state.timerUrgent = meta.timerUrgent;
		if (typeof meta.timerPressure === 'number') state.timerPressure = Math.max(0, Math.min(1, meta.timerPressure));
		if (typeof meta.lifelineActive === 'boolean') state.lifelineActive = meta.lifelineActive;
		if (typeof meta.superpower === 'boolean') state.superpower = meta.superpower;

		state.activePhase = effectivePhase;
		state.lastContext = Object.assign({}, meta);

		var baseTheme = STUDIO_PHASE_THEMES[effectivePhase] || STUDIO_PHASE_THEMES.intro;
		var modeKeyNow = detectActiveGameMode();
		var isRoundPhaseNow = /^(round_1|round_2|round_3|round_4|round_finale)$/.test(effectivePhase);
		var gvNow = global.GameVariables || {};
		var soloOverride = null;
		if (modeKeyNow === 'solo' && !meta.isPreview && isRoundPhaseNow) {
			var qLevelSolo = gvNow.IsSuperQuestionOpen
				? 15
				: Math.max(1, Math.min(15, Number(meta.questionLevel || gvNow.QuestionLevel || 1)));
			soloOverride = SOLO_QUESTION_THEMES[qLevelSolo] || SOLO_QUESTION_THEMES[1];
		}
		var diffOverride = (!meta.isPreview && !soloOverride && isRoundPhaseNow && modeKeyNow === 'solo' && DIFFICULTY_LED_THEMES[effectivePhase])
			? DIFFICULTY_LED_THEMES[effectivePhase]
			: null;
		var theme = soloOverride
			? Object.assign({}, baseTheme, soloOverride)
			: (diffOverride ? Object.assign({}, baseTheme, diffOverride) : baseTheme);
		applyThemeToDOM(effectivePhase, theme, Object.assign({}, meta, {
			locked: (state.previewPhase && typeof meta.locked !== 'boolean') ? state.locked : !!meta.locked,
			lifelineActive: !!state.lifelineActive,
			superpower: !!state.superpower,
			timerPressure: (typeof meta.timerPressure === 'number') ? meta.timerPressure : (state.timerPressure || 0),
			timerUrgent: (typeof meta.timerUrgent === 'boolean') ? meta.timerUrgent : !!state.timerUrgent
		}));

		// Brief celebration surge that smoothly settles into live current round's phase
		if (meta.transientMs && meta.transientMs > 0 && !state.previewPhase) {
			var explicitSettle = meta.settleToPhase ? normalizePhaseKey(meta.settleToPhase) : null;
			clearTimeout(state.transientTimer);
			state.transientTimer = setTimeout(function() {
				state.transientTimer = null;
				if (!state.previewPhase && !global.__wrongAnswerLightingActive && !global.__millionaireWinLightingActive && !global.__walkAwayLightingActive) {
					global.__correctAnswerLightingActive = false;
					if (explicitSettle) {
						setStudioPhase(explicitSettle, { source: 'transient-settle' });
					} else {
						refreshStudioLightingFromState({ source: 'transient-settle' });
					}
				}
			}, meta.transientMs);
		}

		if (typeof global.syncStudioPhasePreviewUI === 'function') {
			global.syncStudioPhasePreviewUI();
		}
		return effectivePhase;
	}

	/**
	 * Distinct studio LED color palette for every single round/question (Q1–Q15) in Solo Mode.
	 */
	var SOLO_QUESTION_THEMES = {
		1:  { rimPrimary: '#2563eb', rimSecondary: '#38bdf8', archEdge: '#60a5fa', wallBand: '#0ea5e9', tierGlow: '#93c5fd', ribGlow: '#7dd3fc', rampGlow: '#1d4ed8', trussGlow: '#e0f2fe', pillarFace: '#2563eb', floorAccent: '#38bdf8', floorGold: '#60a5fa', floorGoldHighlight: '#f0f9ff', podTrim: '#bae6fd', screenRay: '#38bdf8', screenCore: '#1e40af', beamColorLeft: '#3b82f6', beamColorRight: '#38bdf8', beamIntensity: 0.88, rayOpacity: 0.76, floorGlow: 0.96, vignetteOpacity: 0.36, pulseDuration: '9.0s' },
		2:  { rimPrimary: '#0891b2', rimSecondary: '#22d3ee', archEdge: '#67e8f9', wallBand: '#06b6d4', tierGlow: '#a5f3fc', ribGlow: '#67e8f9', rampGlow: '#0e7490', trussGlow: '#ecfeff', pillarFace: '#0891b2', floorAccent: '#22d3ee', floorGold: '#38bdf8', floorGoldHighlight: '#ecfeff', podTrim: '#cffafe', screenRay: '#22d3ee', screenCore: '#155e75', beamColorLeft: '#06b6d4', beamColorRight: '#67e8f9', beamIntensity: 0.89, rayOpacity: 0.78, floorGlow: 0.97, vignetteOpacity: 0.36, pulseDuration: '8.8s' },
		3:  { rimPrimary: '#0284c7', rimSecondary: '#2dd4bf', archEdge: '#5eead4', wallBand: '#0ea5e9', tierGlow: '#99f6e4', ribGlow: '#5eead4', rampGlow: '#0369a1', trussGlow: '#f0fdfa', pillarFace: '#0284c7', floorAccent: '#2dd4bf', floorGold: '#38bdf8', floorGoldHighlight: '#f0fdfa', podTrim: '#ccfbf1', screenRay: '#2dd4bf', screenCore: '#075985', beamColorLeft: '#0ea5e9', beamColorRight: '#2dd4bf', beamIntensity: 0.90, rayOpacity: 0.79, floorGlow: 0.98, vignetteOpacity: 0.35, pulseDuration: '8.6s' },
		4:  { rimPrimary: '#0d9488', rimSecondary: '#34d399', archEdge: '#5eead4', wallBand: '#14b8a6', tierGlow: '#6ee7b7', ribGlow: '#99f6e4', rampGlow: '#0f766e', trussGlow: '#ecfdf5', pillarFace: '#0d9488', floorAccent: '#34d399', floorGold: '#2dd4bf', floorGoldHighlight: '#f0fdfa', podTrim: '#a7f3d0', screenRay: '#14b8a6', screenCore: '#115e59', beamColorLeft: '#14b8a6', beamColorRight: '#34d399', beamIntensity: 0.91, rayOpacity: 0.80, floorGlow: 0.99, vignetteOpacity: 0.35, pulseDuration: '8.4s' },
		5:  { rimPrimary: '#10b981', rimSecondary: '#facc15', archEdge: '#34d399', wallBand: '#059669', tierGlow: '#fde047', ribGlow: '#6ee7b7', rampGlow: '#047857', trussGlow: '#fef08a', pillarFace: '#10b981', floorAccent: '#34d399', floorGold: '#facc15', floorGoldHighlight: '#fffbeb', podTrim: '#fde68a', screenRay: '#10b981', screenCore: '#065f46', beamColorLeft: '#34d399', beamColorRight: '#facc15', beamIntensity: 0.95, rayOpacity: 0.85, floorGlow: 1.0,  vignetteOpacity: 0.34, pulseDuration: '7.4s' },
		6:  { rimPrimary: '#16a34a', rimSecondary: '#a3e635', archEdge: '#4ade80', wallBand: '#22c55e', tierGlow: '#bef264', ribGlow: '#86efac', rampGlow: '#15803d', trussGlow: '#f7fee7', pillarFace: '#16a34a', floorAccent: '#4ade80', floorGold: '#a3e635', floorGoldHighlight: '#f7fee7', podTrim: '#bbf7d0', screenRay: '#22c55e', screenCore: '#166534', beamColorLeft: '#22c55e', beamColorRight: '#84cc16', beamIntensity: 0.91, rayOpacity: 0.80, floorGlow: 0.98, vignetteOpacity: 0.36, pulseDuration: '8.0s' },
		7:  { rimPrimary: '#4f46e5', rimSecondary: '#60a5fa', archEdge: '#818cf8', wallBand: '#6366f1', tierGlow: '#a5b4fc', ribGlow: '#93c5fd', rampGlow: '#4338ca', trussGlow: '#eef2ff', pillarFace: '#4f46e5', floorAccent: '#818cf8', floorGold: '#60a5fa', floorGoldHighlight: '#eef2ff', podTrim: '#c7d2fe', screenRay: '#6366f1', screenCore: '#312e81', beamColorLeft: '#6366f1', beamColorRight: '#60a5fa', beamIntensity: 0.92, rayOpacity: 0.81, floorGlow: 0.99, vignetteOpacity: 0.37, pulseDuration: '7.8s' },
		8:  { rimPrimary: '#7c3aed', rimSecondary: '#c084fc', archEdge: '#a78bfa', wallBand: '#8b5cf6', tierGlow: '#d8b4fe', ribGlow: '#c4b5fd', rampGlow: '#6d28d9', trussGlow: '#f5f3ff', pillarFace: '#7c3aed', floorAccent: '#a855f7', floorGold: '#c084fc', floorGoldHighlight: '#faf5ff', podTrim: '#ddd6fe', screenRay: '#8b5cf6', screenCore: '#4c1d95', beamColorLeft: '#8b5cf6', beamColorRight: '#c084fc', beamIntensity: 0.93, rayOpacity: 0.82, floorGlow: 1.0,  vignetteOpacity: 0.38, pulseDuration: '7.5s' },
		9:  { rimPrimary: '#a855f7', rimSecondary: '#f472b6', archEdge: '#d946ef', wallBand: '#c026d3', tierGlow: '#f0abfc', ribGlow: '#f5d0fe', rampGlow: '#9333ea', trussGlow: '#fdf4ff', pillarFace: '#a855f7', floorAccent: '#e879f9', floorGold: '#f472b6', floorGoldHighlight: '#fdf4ff', podTrim: '#f5d0fe', screenRay: '#d946ef', screenCore: '#701a75', beamColorLeft: '#c084fc', beamColorRight: '#f472b6', beamIntensity: 0.94, rayOpacity: 0.84, floorGlow: 1.0,  vignetteOpacity: 0.38, pulseDuration: '7.2s' },
		10: { rimPrimary: '#db2777', rimSecondary: '#fde047', archEdge: '#f472b6', wallBand: '#ec4899', tierGlow: '#fef08a', ribGlow: '#f9a8d4', rampGlow: '#be185d', trussGlow: '#fffbeb', pillarFace: '#db2777', floorAccent: '#f472b6', floorGold: '#facc15', floorGoldHighlight: '#fffbeb', podTrim: '#fde68a', screenRay: '#ec4899', screenCore: '#831843', beamColorLeft: '#f472b6', beamColorRight: '#facc15', beamIntensity: 0.97, rayOpacity: 0.88, floorGlow: 1.0,  vignetteOpacity: 0.34, pulseDuration: '6.6s' },
		11: { rimPrimary: '#e11d48', rimSecondary: '#fb7185', archEdge: '#fda4af', wallBand: '#f43f5e', tierGlow: '#fecdd3', ribGlow: '#fb7185', rampGlow: '#be123c', trussGlow: '#fff1f2', pillarFace: '#e11d48', floorAccent: '#fb7185', floorGold: '#fb923c', floorGoldHighlight: '#fff1f2', podTrim: '#fecdd3', screenRay: '#f43f5e', screenCore: '#881337', beamColorLeft: '#f43f5e', beamColorRight: '#fb7185', beamIntensity: 0.95, rayOpacity: 0.85, floorGlow: 1.0,  vignetteOpacity: 0.39, pulseDuration: '6.8s' },
		12: { rimPrimary: '#ea580c', rimSecondary: '#fbbf24', archEdge: '#fb923c', wallBand: '#f97316', tierGlow: '#fde68a', ribGlow: '#fdba74', rampGlow: '#c2410c', trussGlow: '#fff7ed', pillarFace: '#ea580c', floorAccent: '#fb923c', floorGold: '#fbbf24', floorGoldHighlight: '#fffbeb', podTrim: '#fed7aa', screenRay: '#f97316', screenCore: '#7c2d12', beamColorLeft: '#f97316', beamColorRight: '#fbbf24', beamIntensity: 0.96, rayOpacity: 0.86, floorGlow: 1.0,  vignetteOpacity: 0.39, pulseDuration: '6.4s' },
		13: { rimPrimary: '#dc2626', rimSecondary: '#f59e0b', archEdge: '#f87171', wallBand: '#ef4444', tierGlow: '#fcd34d', ribGlow: '#fca5a5', rampGlow: '#b91c1c', trussGlow: '#fef2f2', pillarFace: '#dc2626', floorAccent: '#ef4444', floorGold: '#f59e0b', floorGoldHighlight: '#fffbeb', podTrim: '#fecaca', screenRay: '#ef4444', screenCore: '#7f1d1d', beamColorLeft: '#ef4444', beamColorRight: '#f59e0b', beamIntensity: 0.98, rayOpacity: 0.88, floorGlow: 1.0,  vignetteOpacity: 0.40, pulseDuration: '6.0s' },
		14: { rimPrimary: '#f43f5e', rimSecondary: '#fcd34d', archEdge: '#fda4af', wallBand: '#fbbf24', tierGlow: '#fef08a', ribGlow: '#fde68a', rampGlow: '#e11d48', trussGlow: '#fffbeb', pillarFace: '#e11d48', floorAccent: '#fbbf24', floorGold: '#fde047', floorGoldHighlight: '#ffffff', podTrim: '#fef08a', screenRay: '#f59e0b', screenCore: '#9f1239', beamColorLeft: '#fb7185', beamColorRight: '#fde047', beamIntensity: 0.99, rayOpacity: 0.90, floorGlow: 1.0,  vignetteOpacity: 0.36, pulseDuration: '5.6s' },
		15: { rimPrimary: '#f59e0b', rimSecondary: '#fef08a', archEdge: '#fde047', wallBand: '#fbbf24', tierGlow: '#fffbeb', ribGlow: '#fef08a', rampGlow: '#d97706', trussGlow: '#ffffff', pillarFace: '#f59e0b', floorAccent: '#fde047', floorGold: '#facc15', floorGoldHighlight: '#ffffff', podTrim: '#fef9c3', screenRay: '#fde047', screenCore: '#92400e', beamColorLeft: '#fde047', beamColorRight: '#fffbeb', beamIntensity: 1.0,  rayOpacity: 0.94, floorGlow: 1.0,  vignetteOpacity: 0.30, pulseDuration: '5.0s' }
	};

	/**
	 * Difficulty-driven studio LED palettes shared across non-Solo modes
	 * (Tournament, Shuffle, Rapid Fire, 10Q Finale) so lights visibly
	 * escalate with answer difficulty in every mode.
	 */
	var DIFFICULTY_LED_THEMES = {
		round_1: {
			rimPrimary: '#2563eb', rimSecondary: '#22d3ee', archEdge: '#60a5fa', wallBand: '#0ea5e9',
			tierGlow: '#a5f3fc', ribGlow: '#7dd3fc', rampGlow: '#1d4ed8', trussGlow: '#e0f2fe',
			pillarFace: '#2563eb', floorAccent: '#38bdf8', floorGold: '#38bdf8', floorGoldHighlight: '#f0f9ff',
			podTrim: '#bae6fd', screenRay: '#38bdf8', screenCore: '#1e40af',
			beamColorLeft: '#3b82f6', beamColorRight: '#22d3ee', beamIntensity: 0.89, rayOpacity: 0.78, floorGlow: 0.96, vignetteOpacity: 0.36, pulseDuration: '8.6s'
		},
		round_2: {
			rimPrimary: '#059669', rimSecondary: '#2dd4bf', archEdge: '#34d399', wallBand: '#10b981',
			tierGlow: '#6ee7b7', ribGlow: '#5eead4', rampGlow: '#047857', trussGlow: '#ecfdf5',
			pillarFace: '#0d9488', floorAccent: '#34d399', floorGold: '#2dd4bf', floorGoldHighlight: '#f0fdfa',
			podTrim: '#a7f3d0', screenRay: '#10b981', screenCore: '#065f46',
			beamColorLeft: '#10b981', beamColorRight: '#2dd4bf', beamIntensity: 0.92, rayOpacity: 0.81, floorGlow: 0.98, vignetteOpacity: 0.35, pulseDuration: '7.8s'
		},
		round_3: {
			rimPrimary: '#6366f1', rimSecondary: '#c084fc', archEdge: '#818cf8', wallBand: '#8b5cf6',
			tierGlow: '#d8b4fe', ribGlow: '#a78bfa', rampGlow: '#4f46e5', trussGlow: '#f5f3ff',
			pillarFace: '#7c3aed', floorAccent: '#a855f7', floorGold: '#c084fc', floorGoldHighlight: '#faf5ff',
			podTrim: '#ddd6fe', screenRay: '#8b5cf6', screenCore: '#4c1d95',
			beamColorLeft: '#6366f1', beamColorRight: '#c084fc', beamIntensity: 0.94, rayOpacity: 0.84, floorGlow: 1.0, vignetteOpacity: 0.38, pulseDuration: '7.0s'
		},
		round_4: {
			rimPrimary: '#ea580c', rimSecondary: '#fbbf24', archEdge: '#fb923c', wallBand: '#f97316',
			tierGlow: '#fde68a', ribGlow: '#fdba74', rampGlow: '#c2410c', trussGlow: '#fff7ed',
			pillarFace: '#ea580c', floorAccent: '#fb923c', floorGold: '#fbbf24', floorGoldHighlight: '#fffbeb',
			podTrim: '#fed7aa', screenRay: '#f97316', screenCore: '#7c2d12',
			beamColorLeft: '#f97316', beamColorRight: '#fbbf24', beamIntensity: 0.97, rayOpacity: 0.87, floorGlow: 1.0, vignetteOpacity: 0.39, pulseDuration: '6.0s'
		},
		round_finale: {
			rimPrimary: '#e11d48', rimSecondary: '#fde047', archEdge: '#fb7185', wallBand: '#f43f5e',
			tierGlow: '#fef08a', ribGlow: '#fde68a', rampGlow: '#be123c', trussGlow: '#fffbeb',
			pillarFace: '#e11d48', floorAccent: '#facc15', floorGold: '#fde047', floorGoldHighlight: '#ffffff',
			podTrim: '#fef08a', screenRay: '#f59e0b', screenCore: '#9f1239',
			beamColorLeft: '#f43f5e', beamColorRight: '#fde047', beamIntensity: 1.0, rayOpacity: 0.92, floorGlow: 1.0, vignetteOpacity: 0.34, pulseDuration: '5.0s'
		}
	};

	function detectActiveGameMode() {
		var gv = global.GameVariables || {};
		if (gv.IsPlayingFasestFinger) return 'fff';
		if (global.ShuffleEngine && global.ShuffleEngine.isActive) return 'shuffle';
		if (global.RapidFireEngine && global.RapidFireEngine.isActive) return 'rapidfire';
		if (global.TournamentEngine && global.TournamentEngine.isActive) return 'tournament';
		if (gv.IsTenQuestionFormat || gv._isTournamentFinaleMode) return 'tournament';
		if (gv.IsNoTimerMode) return 'notimer';
		return 'solo';
	}

	/**
	 * Infer the appropriate arena lighting round/phase from live game state across all 5 game modes.
	 */
	function detectGamePhase(opts) {
		opts = opts || {};
		var gv = global.GameVariables || {};
		var welcomeEl = document.getElementById('stageWelcomeOverlay');
		var welcomeVisible = false;
		if (welcomeEl && welcomeEl.style.display !== 'none' && typeof global.getComputedStyle === 'function') {
			var isDismissed = !!(global.$ && global.$(welcomeEl).data('dismissed'));
			var cs = global.getComputedStyle(welcomeEl);
			welcomeVisible = !isDismissed && cs.display !== 'none' && parseFloat(cs.opacity || '1') > 0.05;
		}

		if (!opts.ignoreOutcome) {
			if (global.__millionaireWinLightingActive) return 'grand_win';
			if (global.__walkAwayLightingActive) return 'walk_away';
			if (global.__wrongAnswerLightingActive) return 'wrong_answer';
			if (global.__correctAnswerLightingActive) return 'correct_answer';
		}

		if (welcomeVisible) {
			return 'intro';
		}

		if (gv.IsPlayingFasestFinger) {
			if (global.__fffLightingModeOverride && global.__fffLightingModeOverride !== 'auto') {
				return normalizePhaseKey(global.__fffLightingModeOverride);
			}
			return normalizePhaseKey(global.__fffLightingPhase || 'fff_intro');
		}

		if (gv.IsSuperQuestionOpen) {
			return 'round_finale';
		}

		if (global.ShuffleEngine && global.ShuffleEngine.isActive) {
			var se = global.ShuffleEngine;
			if (se.outcome === 'millionaire') return 'grand_win';
			if (se.outcome === 'walkaway' || se.outcome === 'walk_away' || se.outcome === 'walked') return 'walk_away';
			if (se.outcome && String(se.outcome).indexOf('wrong') === 0) return 'wrong_answer';
			if (se._jumpStep >= 1 && se._jumpStep <= 4) return 'jump_blackout';
			var sRound = (typeof opts.shuffleRound === 'number') ? opts.shuffleRound : (Number(se.round) || 1);
			var sQ = (typeof opts.shuffleQ === 'number') ? opts.shuffleQ : ((Number(se.qIndex) || 0) + 1);
			if (sRound >= 2 || sQ >= 11) {
				if (sQ >= 14) return 'round_finale';
				if (sQ === 13) return 'round_4';
				return 'round_3';
			}
			return sQ <= 5 ? 'round_1' : 'round_2';
		}

		if (global.RapidFireEngine && global.RapidFireEngine.isActive) {
			var rf = global.RapidFireEngine;
			if (rf.roundOver) {
				return (rf.streak >= (rf.maxQuestions || 100)) ? 'grand_win' : 'walk_away';
			}
			if (rf.streak >= 75) return 'round_finale';
			if (rf.streak >= 50) return 'round_4';
			if (rf.streak >= 25) return 'round_3';
			if (rf.streak >= 10) return 'round_2';
			return 'round_1';
		}

		if (global.TournamentEngine && global.TournamentEngine.isActive) {
			var te = global.TournamentEngine;
			var tIdx = Number(te.currentQuestionIndex) || 0;
			if (tIdx >= 9) return 'round_finale';
			if (tIdx >= 8) return 'round_4';
			if (tIdx >= 6) return 'round_3';
			if (tIdx >= 3) return 'round_2';
			return 'round_1';
		}

		// Classic Solo 15Q / 10Q Finale
		var qLevel = (typeof opts.questionLevel === 'number') ? opts.questionLevel : (Number(gv.QuestionLevel) || 1);
		var isTenQ = (typeof opts.isTenQuestionFormat === 'boolean')
			? opts.isTenQuestionFormat
			: !!((gv.PrizeAmounts && gv.PrizeAmounts.length === 10) || gv.IsTenQuestionFormat);

		if (isTenQ) {
			if (qLevel >= 10) return 'round_finale';
			if (qLevel === 9) return 'round_4';
			if (qLevel >= 7) return 'round_3';
			if (qLevel >= 4) return 'round_2';
			return 'round_1';
		}

		if (qLevel >= 15) return 'round_finale';
		if (qLevel >= 13) return 'round_4';
		if (qLevel >= 11) return 'round_3';
		if (qLevel >= 6) return 'round_2';
		return 'round_1';
	}

	function detectLiveContext(opts) {
		opts = opts || {};
		var gv = global.GameVariables || {};
		var se = global.ShuffleEngine;
		var activeLifeline = null;
		if (opts.activeLifeline && LIFELINE_LED_THEMES[opts.activeLifeline]) {
			activeLifeline = opts.activeLifeline;
		} else if (global.__ffLifelineActive) {
			activeLifeline = 'ff';
		} else if ((gv.pafLifeLineSequenceCounter && gv.pafLifeLineSequenceCounter > 0) || (se && se.isActive && se._pafStep > 0)) {
			activeLifeline = 'paf';
		} else if ((gv.ataLifeLineSequenceCounter && gv.ataLifeLineSequenceCounter > 0) || (se && se.isActive && se._ataStep > 0)) {
			activeLifeline = 'ata';
		} else if (gv.stqLifeLineSequenceCounter && gv.stqLifeLineSequenceCounter > 0) {
			activeLifeline = 'stq';
		}
		var lifelineActive = !!activeLifeline;
		var locked = !!(
			opts.locked ||
			(gv.QuestionSequenceCounter === 7 && gv.CurrentTargetAnswer) ||
			(se && se.isActive && se.phase === 'locked')
		);
		var superpower = !!(gv.IsSuperpowerActiveOnQuestion || opts.superpower);
		var isSpecialEngine = !!(
			(global.ShuffleEngine && global.ShuffleEngine.isActive) ||
			(global.RapidFireEngine && global.RapidFireEngine.isActive) ||
			(global.TournamentEngine && global.TournamentEngine.isActive)
		);
		var qLevelNow = (typeof opts.questionLevel === 'number') ? opts.questionLevel : (Number(gv.QuestionLevel) || 1);
		var isTenQNow = (typeof opts.isTenQuestionFormat === 'boolean')
			? opts.isTenQuestionFormat
			: !!((gv.PrizeAmounts && gv.PrizeAmounts.length === 10) || gv.IsTenQuestionFormat);
		var isMilestoneQuestion = !isSpecialEngine && (isTenQNow ? (qLevelNow === 5 || qLevelNow === 10) : (qLevelNow === 5 || qLevelNow === 10 || qLevelNow === 15));
		var isOutcomeActive = !!(
			global.__wrongAnswerLightingActive ||
			global.__correctAnswerLightingActive ||
			global.__walkAwayLightingActive ||
			global.__millionaireWinLightingActive
		);
		var welcomeElNow = document.getElementById('stageWelcomeOverlay');
		var isWelcomeNow = !!(welcomeElNow && welcomeElNow.style.display !== 'none' && typeof global.getComputedStyle === 'function' && global.getComputedStyle(welcomeElNow).display !== 'none');
		var topDownPulse = !isOutcomeActive && !isWelcomeNow && (isMilestoneQuestion || !!gv.IsSuperQuestionOpen || superpower);
		var backdropElNow = document.getElementById('studioStageBackdrop');
		var timerPressure = 0;
		if (typeof opts.timerPressure === 'number') {
			timerPressure = Math.max(0, Math.min(1, opts.timerPressure));
		} else if (opts.timerUrgent === true) {
			timerPressure = 1;
		} else if (backdropElNow && backdropElNow.classList.contains('is-timer-critical')) {
			timerPressure = 1;
		} else if (backdropElNow && backdropElNow.classList.contains('is-timer-warning')) {
			timerPressure = 0.55;
		} else if (typeof opts.timerUrgent !== 'boolean' && typeof opts.timerPressure !== 'number') {
			timerPressure = 0;
		}
		var timerUrgent = (timerPressure >= 0.85) || !!opts.timerUrgent;
		return {
			locked: locked,
			lifelineActive: lifelineActive,
			activeLifeline: activeLifeline,
			superpower: superpower,
			topDownPulse: topDownPulse,
			energyLift: !!opts.energyLift,
			timerPressure: timerPressure,
			timerUrgent: timerUrgent
		};
	}

	function refreshStudioLightingFromState(options) {
		options = options || {};
		if (state.lightShowActive && options.source !== 'light-show-end') {
			return state.activePhase;
		}
		var els = getBackdropAndRig();
		if (!els.rig || !els.backdrop) return null;

		var gv = global.GameVariables || {};
		var phase = detectGamePhase(options);
		var liveCtx = detectLiveContext(options);

		// Support custom 'H' Spotlight Pairs if selected & not overridden by preview/outcome
		var customIdx = global.__customStudioLightIndex;
		var customPairs = global.STUDIO_LIGHT_PAIRS || [];
		var customPair = (
			!state.previewPhase &&
			!global.__wrongAnswerLightingActive &&
			!global.__millionaireWinLightingActive &&
			!global.__walkAwayLightingActive &&
			typeof customIdx === 'number' &&
			customIdx >= 0 &&
			customIdx < customPairs.length
		) ? customPairs[customIdx] : null;

		// Preserve special Lights Down button overrides on beams/arches when active
		var activeModeKey = detectActiveGameMode();
		var isSoloLive = (activeModeKey === 'solo' || activeModeKey === 'notimer');
		var ldTheme = global.__lightsDownLightingTheme;
		if (!state.previewPhase && !customPair && ldTheme && (!isSoloLive || global.__lightsDownManual) && !global.__wrongAnswerLightingActive && !global.__millionaireWinLightingActive && !global.__walkAwayLightingActive) {
			var ldMap = {
				'lights-down-1': { leftColor: '#3b82f6', rightColor: '#22d3ee' },
				'lights-down-2': { leftColor: '#a855f7', rightColor: '#facc15' },
				'lights-down-3': { leftColor: '#f43f5e', rightColor: '#38bdf8' }
			};
			if (ldMap[ldTheme]) {
				liveCtx.customPair = Object.assign({}, ldMap[ldTheme]);
				liveCtx.themeAttribute = ldTheme;
			}
		}
		// Support custom neon palette selected in Studio Settings
		var activeNeonCfg = readPersistedNeonTheme();
		var neonPair = (
			!state.previewPhase &&
			!global.__wrongAnswerLightingActive &&
			!global.__millionaireWinLightingActive &&
			!global.__walkAwayLightingActive &&
			phase !== 'jump_blackout' &&
			activeNeonCfg && activeNeonCfg.id && activeNeonCfg.id !== 'auto'
		) ? resolveNeonThemePair(activeNeonCfg.id, activeNeonCfg) : null;

		var qLevelCtx = (typeof options.questionLevel === 'number') ? options.questionLevel : (Number(gv.QuestionLevel) || 1);
		liveCtx.questionLevel = qLevelCtx;
		if (customPair) {
			liveCtx.customPair = customPair;
			liveCtx.themeAttribute = 'custom-h-' + customPair.id;
		} else if (neonPair) {
			neonPair.isNeonOverride = true;
			liveCtx.customPair = neonPair;
			liveCtx.themeAttribute = 'neon-' + neonPair.id;
		} else if (!liveCtx.themeAttribute) {
			var tpTag = liveCtx.timerPressure >= 0.85 ? '-tp2' : (liveCtx.timerPressure > 0.05 ? '-tp1' : '');
			if (isSoloLive && /^(round_1|round_2|round_3|round_4|round_finale)$/.test(phase)) {
				liveCtx.themeAttribute = (options.themeAttribute || (gv.IsSuperQuestionOpen ? 'solo-super' : ('solo-q' + Math.max(1, Math.min(15, qLevelCtx))))) + tpTag;
			} else {
				var activeModeTag = detectActiveGameMode();
				liveCtx.themeAttribute = (options.themeAttribute || (activeModeTag + '-' + phase)) + tpTag;
			}
		}

		setStudioPhase(phase, liveCtx);
		return phase;
	}

	// =========================================================================
	// Studio Lighting / Phase Preview Drawer & Live Color Fine-Tuner UI Helpers
	// =========================================================================
	function getEditablePhaseKey() {
		return state.previewPhase || state.activePhase || 'intro';
	}

	function syncStudioPhasePreviewUI() {
		var drawer = document.getElementById('studioPhasePreviewDrawer');
		var topBtn = document.getElementById('btnTopPhasePreview');
		var activeKey = state.activePhase || 'intro';
		var theme = STUDIO_PHASE_THEMES[activeKey] || STUDIO_PHASE_THEMES.intro;

		if (topBtn) {
			topBtn.classList.toggle('is-active', !!state.previewPhase || (drawer && drawer.classList.contains('is-open')));
			topBtn.textContent = state.previewPhase ? ('Phase: ' + theme.label.split(' ')[0]) : 'Phase Tester';
		}

		if (!drawer) return;

		var badge = document.getElementById('sppActivePhaseBadge');
		if (badge) {
			badge.textContent = state.previewPhase
				? ('TESTER: ' + theme.label)
				: ('LIVE AUTO: ' + theme.label);
			badge.style.borderColor = theme.archEdge;
			badge.style.color = theme.floorGoldHighlight || '#f8fafc';
		}

		var desc = document.getElementById('sppPhaseDescription');
		if (desc) {
			desc.textContent = theme.description || '';
		}

		var btns = drawer.querySelectorAll('.spp-phase-btn');
		for (var i = 0; i < btns.length; i++) {
			var pAttr = btns[i].getAttribute('data-phase');
			if (pAttr === 'auto') {
				btns[i].classList.toggle('is-active', !state.previewPhase);
			} else {
				var normAttr = normalizePhaseKey(pAttr);
				btns[i].classList.toggle('is-active', state.previewPhase === normAttr || (!state.previewPhase && activeKey === normAttr));
				btns[i].classList.toggle('is-previewing', state.previewPhase === normAttr);
			}
		}

		var chkLock = document.getElementById('sppToggleLocked');
		var chkTimer = document.getElementById('sppToggleTimer');
		var chkLife = document.getElementById('sppToggleLifeline');
		if (chkLock) chkLock.checked = !!state.locked;
		if (chkTimer) chkTimer.checked = !!state.timerUrgent;
		if (chkLife) chkLife.checked = !!state.lifelineActive;

		// Sync live color inputs to current phase's palette
		var colorMap = {
			sppColorPillarFace: theme.pillarFace || theme.rimPrimary,
			sppColorRimPrimary: theme.rimPrimary,
			sppColorRimSecondary: theme.rimSecondary,
			sppColorArchEdge: theme.archEdge,
			sppColorRibGlow: theme.ribGlow || theme.archEdge,
			sppColorRampGlow: theme.rampGlow || theme.floorAccent,
			sppColorFloorGold: theme.floorGold,
			sppColorBeamLeft: theme.beamColorLeft
		};
		for (var inputId in colorMap) {
			if (Object.prototype.hasOwnProperty.call(colorMap, inputId)) {
				var el = document.getElementById(inputId);
				if (el && el.value.toLowerCase() !== String(colorMap[inputId]).toLowerCase()) {
					el.value = colorMap[inputId];
				}
				var valLbl = document.getElementById(inputId + 'Hex');
				if (valLbl) valLbl.textContent = String(colorMap[inputId]).toUpperCase();
			}
		}
	}

	function toggleStudioPhasePreviewDrawer(forceOpen) {
		var drawer = document.getElementById('studioPhasePreviewDrawer');
		if (!drawer) return;
		var shouldOpen = (typeof forceOpen === 'boolean') ? forceOpen : !drawer.classList.contains('is-open');
		drawer.classList.toggle('is-open', shouldOpen);
		drawer.setAttribute('aria-hidden', shouldOpen ? 'false' : 'true');
		var topBtn = document.getElementById('btnTopPhasePreview');
		if (topBtn) topBtn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
		syncStudioPhasePreviewUI();
	}

	function previewStudioPhaseFromUI(phaseKey) {
		if (phaseKey === 'auto') {
			state.previewPhase = null;
			state.locked = false;
			state.timerUrgent = false;
			state.lifelineActive = false;
			if (typeof global.setStudioLightsTimerPulse === 'function') {
				global.setStudioLightsTimerPulse(false);
			}
			refreshStudioLightingFromState({ source: 'preview-auto' });
			syncStudioPhasePreviewUI();
			return;
		}
		var norm = normalizePhaseKey(phaseKey);
		setStudioPhase(norm, {
			isPreview: true,
			locked: state.locked,
			timerUrgent: state.timerUrgent,
			lifelineActive: state.lifelineActive
		});
		syncStudioPhasePreviewUI();
	}

	function setStudioPreviewModifier(key, enabled) {
		var on = !!enabled;
		if (key === 'locked') state.locked = on;
		if (key === 'lifelineActive') state.lifelineActive = on;
		if (key === 'timerUrgent') {
			state.timerUrgent = on;
			if (typeof global.setStudioLightsTimerPulse === 'function') {
				global.setStudioLightsTimerPulse(on);
			}
		}
		var targetPhase = state.previewPhase || state.activePhase || 'intro';
		setStudioPhase(targetPhase, {
			isPreview: !!state.previewPhase,
			locked: state.locked,
			timerUrgent: state.timerUrgent,
			lifelineActive: state.lifelineActive
		});
		syncStudioPhasePreviewUI();
	}

	function updateStudioPhaseColorToken(tokenName, hexValue) {
		var key = getEditablePhaseKey();
		var theme = STUDIO_PHASE_THEMES[key];
		if (!theme || !/^#[0-9a-fA-F]{6}$/.test(String(hexValue || ''))) return;

		theme[tokenName] = hexValue;
		if (tokenName === 'rimPrimary') {
			theme.wallBand = mixHex(hexValue, theme.archEdge, 0.25);
			theme.screenRay = hexValue;
		} else if (tokenName === 'rimSecondary') {
			theme.tierGlow = hexValue;
			theme.beamColorRight = hexValue;
		} else if (tokenName === 'archEdge') {
			theme.floorAccent = hexValue;
			theme.podTrim = mixHex(hexValue, '#ffffff', 0.25);
		} else if (tokenName === 'beamColorLeft') {
			theme.trussGlow = mixHex(hexValue, '#ffffff', 0.2);
		} else if (tokenName === 'floorGold') {
			theme.floorGoldHighlight = mixHex(hexValue, '#ffffff', 0.62);
		}

		setStudioPhase(key, {
			isPreview: !!state.previewPhase,
			locked: state.locked,
			timerUrgent: state.timerUrgent,
			lifelineActive: state.lifelineActive
		});
		syncStudioPhasePreviewUI();
	}

	function resetStudioPhaseColors() {
		var key = getEditablePhaseKey();
		if (DEFAULT_PHASE_THEMES[key]) {
			STUDIO_PHASE_THEMES[key] = Object.assign({}, DEFAULT_PHASE_THEMES[key]);
			setStudioPhase(key, {
				isPreview: !!state.previewPhase,
				locked: state.locked,
				timerUrgent: state.timerUrgent,
				lifelineActive: state.lifelineActive
			});
			syncStudioPhasePreviewUI();
			if (typeof global.showToastNotification === 'function') {
				global.showToastNotification('↺ Reset "' + STUDIO_PHASE_THEMES[key].label + '" lighting colors');
			}
		}
	}

	function copyStudioPhaseThemeJson() {
		var key = getEditablePhaseKey();
		var payload = JSON.stringify(STUDIO_PHASE_THEMES[key], null, 2);
		if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
			navigator.clipboard.writeText(payload).then(function() {
				if (typeof global.showToastNotification === 'function') {
					global.showToastNotification('📋 Copied "' + key + '" theme palette JSON');
				}
			}).catch(function() {});
		}
	}

	// Expose clean modular public API
	global.STUDIO_PHASE_THEMES = STUDIO_PHASE_THEMES;
	global.MODE_LIGHTING_SIGNATURES = MODE_LIGHTING_SIGNATURES;
	global.NEON_LIGHTING_PALETTES = NEON_LIGHTING_PALETTES;
	global.setNeonColorTheme = setNeonColorTheme;
	global.getNeonColorTheme = getNeonColorTheme;
	global.resolveNeonThemePair = resolveNeonThemePair;
	global.getActiveModeLightingSignature = function() {
		var key = detectActiveGameMode();
		return Object.assign({ id: key }, MODE_LIGHTING_SIGNATURES[key] || MODE_LIGHTING_SIGNATURES.solo);
	};
	global.setStudioPhase = setStudioPhase;
	global.refreshStudioLightingFromState = refreshStudioLightingFromState;
	global.getStudioPhaseState = function() {
		return Object.assign({}, state);
	};
	global.toggleStudioPhasePreviewDrawer = toggleStudioPhasePreviewDrawer;
	global.previewStudioPhaseFromUI = previewStudioPhaseFromUI;
	global.setStudioPreviewModifier = setStudioPreviewModifier;
	global.updateStudioPhaseColorToken = updateStudioPhaseColorToken;
	global.resetStudioPhaseColors = resetStudioPhaseColors;
	global.copyStudioPhaseThemeJson = copyStudioPhaseThemeJson;
	global.syncStudioPhasePreviewUI = syncStudioPhasePreviewUI;
	global.triggerLedColorSweep = triggerLedColorSweep;
	global.clearLedColorSweeps = clearLedColorSweeps;
	global.syncStudioAudioDropCue = syncStudioAudioDropCue;
	global.triggerEasterEggLightShow = triggerEasterEggLightShow;
	global.stopEasterEggLightShow = stopEasterEggLightShow;
	global.toggleEasterEggLightShow = toggleEasterEggLightShow;
	global.isEasterEggLightShowActive = function() {
		return !!state.lightShowActive;
	};
	global.crossfadeToStudioPhase = function(phase, durationMs, meta) {
		var m = Object.assign({}, meta || {}, { crossfadeMs: (typeof durationMs === 'number') ? durationMs : 950 });
		return setStudioPhase(phase, m);
	};
	global.getStudioCurrentPalette = function() {
		return state.currentPalette ? Object.assign({}, state.currentPalette) : null;
	};
	global.setFffLightingPhase = function(phase, meta) {
		var m = Object.assign({}, meta || {});
		var requested = normalizePhaseKey(phase || 'fff_intro');
		global.__fffLightingPhase = requested;
		var target = (global.__fffLightingModeOverride && global.__fffLightingModeOverride !== 'auto' && !m.forcePhase)
			? normalizePhaseKey(global.__fffLightingModeOverride)
			: requested;
		if (typeof m.crossfadeMs !== 'number') {
			m.crossfadeMs = (requested === 'fff_countdown' || (m.timerPressure && m.timerPressure >= 0.5)) ? 550 : 950;
		}
		m.source = m.source || 'fff-phase';
		m.themeAttribute = m.themeAttribute || ('fff-' + target);
		return setStudioPhase(target, m);
	};

	// Sync initial intro lighting as soon as DOM is ready
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', function() {
			refreshStudioLightingFromState({ source: 'dom-ready' });
			syncStudioPhasePreviewUI();
		});
	} else {
		refreshStudioLightingFromState({ source: 'init' });
	}
})(window);
