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
		grand_finale: 'grand_win'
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
		ath: {
			rimPrimary: '#059669',
			rimSecondary: '#0d9488',
			archEdge: '#34d399',
			wallBand: '#10b981',
			tierGlow: '#2dd4bf',
			ribGlow: '#a7f3d0',
			rampGlow: '#14b8a6',
			trussGlow: '#ccfbf1',
			pillarFace: '#047857',
			floorAccent: '#10b981',
			podTrim: '#d1fae5',
			screenRay: '#10b981',
			screenCore: '#5eead4',
			beamColorLeft: '#34d399',
			beamColorRight: '#2dd4bf'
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
		crossfadeRaf: null,
		crossfadeId: 0,
		currentPalette: null,
		currentScalars: null,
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
		screenCore: '--studio-screen-core'
	};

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

	function writePaletteInstant(backdrop, palette, scalars) {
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
	}

	function crossfadePaletteTo(backdrop, targetPalette, durationMs, opts) {
		if (!backdrop || !targetPalette) return;
		opts = opts || {};
		var targetScalars = opts.scalars || null;
		var dur = (typeof durationMs === 'number') ? durationMs : 720;

		if (dur <= 0 || prefersReducedMotion() || isLitePerfMode() || !state.currentPalette) {
			cancelCrossfade();
			writePaletteInstant(backdrop, targetPalette, targetScalars);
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

		if (keys.length === 0 && scalarKeys.length === 0) {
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

		function frame(nowTs) {
			if (myId !== state.crossfadeId) return;
			var now = (typeof nowTs === 'number') ? nowTs : Date.now();
			var rawT = (now - startTime) / dur;
			var clamped = rawT >= 1 ? 1 : (rawT <= 0 ? 0 : rawT);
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

		if (prefersReducedMotion() || isLitePerfMode()) {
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
			working.beamColorLeft = ctx.customPair.leftColor;
			working.beamColorRight = ctx.customPair.rightColor;
			working.rimPrimary = ctx.customPair.leftColor;
			working.rimSecondary = ctx.customPair.rightColor;
			working.archEdge = mixHex(ctx.customPair.leftColor, '#ffffff', 0.22);
			working.wallBand = ctx.customPair.leftColor;
			working.tierGlow = ctx.customPair.rightColor;
			working.ribGlow = mixHex(ctx.customPair.leftColor, '#ffffff', 0.15);
			working.rampGlow = mixHex(ctx.customPair.leftColor, ctx.customPair.rightColor, 0.4);
			working.trussGlow = mixHex(ctx.customPair.rightColor, '#ffffff', 0.22);
			working.pillarFace = mixHex(ctx.customPair.leftColor, ctx.customPair.rightColor, 0.35);
			working.floorAccent = mixHex(ctx.customPair.leftColor, ctx.customPair.rightColor, 0.5);
			working.podTrim = mixHex(ctx.customPair.leftColor, '#ffffff', 0.3);
			working.screenRay = ctx.customPair.leftColor;
			working.screenCore = ctx.customPair.rightColor;
			beamInt = Math.max(beamInt, 0.82);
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
			screenCore: working.screenCore || working.rimSecondary
		};
		var targetScalars = {
			beamOpacity: beamInt,
			rayOpacity: rayOp,
			floorGlow: floorGlow,
			vignetteOpacity: vigOp
		};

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
				writePaletteInstant(backdrop, targetPalette, targetScalars);
			} else {
				var fadeDuration = (typeof ctx.crossfadeMs === 'number')
					? ctx.crossfadeMs
					: (activeLifelineKey ? 620 : (isOutcomePhase ? 1050 : 920));
				crossfadePaletteTo(backdrop, targetPalette, fadeDuration, {
					easing: 'inOut',
					scalars: targetScalars
				});
			}
		}
		rootStyle.setProperty('--studio-pulse-duration', working.pulseDuration || '9s');

		rootStyle.setProperty('--studio-beam-left-top', derived.leftTop);
		rootStyle.setProperty('--studio-beam-left-mid', derived.leftMid);
		rootStyle.setProperty('--studio-beam-right-top', derived.rightTop);
		rootStyle.setProperty('--studio-beam-right-mid', derived.rightMid);
		rootStyle.setProperty('--studio-beam-center-top', derived.centerTop);
		rootStyle.setProperty('--studio-beam-center-mid', derived.centerMid);
		rootStyle.setProperty('--studio-horizon-primary', derived.horizonPrimary);
		rootStyle.setProperty('--studio-horizon-secondary', derived.horizonSecondary);
		rootStyle.setProperty('--studio-ambient-tint', derived.ambient);
		rootStyle.setProperty('--studio-rim-primary-rgb', derived.rimPrimaryRgb);
		rootStyle.setProperty('--studio-rim-secondary-rgb', derived.rimSecondaryRgb);

		// Also keep --studio-beam-* directly synced on rig if customPair passed explicit RGBA strings
		if (ctx.customPair && ctx.customPair.leftTop) {
			rig.style.setProperty('--studio-beam-left-top', ctx.customPair.leftTop);
			rig.style.setProperty('--studio-beam-left-mid', ctx.customPair.leftMid);
			rig.style.setProperty('--studio-beam-right-top', ctx.customPair.rightTop);
			rig.style.setProperty('--studio-beam-right-mid', ctx.customPair.rightMid);
			rig.style.setProperty('--studio-beam-center-top', ctx.customPair.centerTop);
			rig.style.setProperty('--studio-beam-center-mid', ctx.customPair.centerMid);
			rig.style.setProperty('--studio-horizon-primary', ctx.customPair.horizonPrimary);
			rig.style.setProperty('--studio-horizon-secondary', ctx.customPair.horizonSecondary);
			rig.style.setProperty('--studio-ambient-tint', ctx.customPair.ambient);
		} else {
			rig.style.removeProperty('--studio-beam-left-top');
			rig.style.removeProperty('--studio-beam-left-mid');
			rig.style.removeProperty('--studio-beam-right-top');
			rig.style.removeProperty('--studio-beam-right-mid');
			rig.style.removeProperty('--studio-beam-center-top');
			rig.style.removeProperty('--studio-beam-center-mid');
			rig.style.removeProperty('--studio-horizon-primary');
			rig.style.removeProperty('--studio-horizon-secondary');
			rig.style.removeProperty('--studio-ambient-tint');
		}

		var activeModeKey = detectActiveGameMode();
		backdrop.setAttribute('data-game-mode', activeModeKey);
		rig.setAttribute('data-game-mode', activeModeKey);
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
			backdrop.classList.remove('is-light-shifting');
			rig.classList.remove('is-light-shifting');
			void rig.offsetWidth;
			backdrop.classList.add('is-light-shifting');
			rig.classList.add('is-light-shifting');
			clearTimeout(state.lightShiftTimer);
			state.lightShiftTimer = setTimeout(function() {
				var bEl = document.getElementById('studioStageBackdrop');
				var rEl = document.querySelector('.studio-lighting-rig');
				if (bEl) bEl.classList.remove('is-light-shifting');
				if (rEl) rEl.classList.remove('is-light-shifting');
			}, 1350);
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
		if (typeof meta.lifelineActive === 'boolean') state.lifelineActive = meta.lifelineActive;
		if (typeof meta.superpower === 'boolean') state.superpower = meta.superpower;

		state.activePhase = effectivePhase;
		state.lastContext = Object.assign({}, meta);

		var baseTheme = STUDIO_PHASE_THEMES[effectivePhase] || STUDIO_PHASE_THEMES.intro;
		var modeKeyNow = detectActiveGameMode();
		var modeOverride = (!meta.isPreview && MODE_LED_SCHEMES[modeKeyNow] && /^(round_1|round_2|round_3|round_4|round_finale)$/.test(effectivePhase))
			? MODE_LED_SCHEMES[modeKeyNow]
			: null;
		var theme = modeOverride ? Object.assign({}, baseTheme, modeOverride) : baseTheme;
		applyThemeToDOM(effectivePhase, theme, Object.assign({}, meta, {
			locked: (state.previewPhase && typeof meta.locked !== 'boolean') ? state.locked : !!meta.locked,
			lifelineActive: !!state.lifelineActive,
			superpower: !!state.superpower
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
	 * Distinct studio LED color scheme per game mode.
	 */
	var MODE_LED_SCHEMES = {
		solo: {
			rimPrimary: '#2563eb',
			rimSecondary: '#06b6d4',
			archEdge: '#38bdf8',
			wallBand: '#0ea5e9',
			tierGlow: '#fde047',
			ribGlow: '#7dd3fc',
			rampGlow: '#0284c7',
			trussGlow: '#fef08a',
			pillarFace: '#2563eb',
			floorAccent: '#22d3ee',
			floorGold: '#facc15',
			floorGoldHighlight: '#fffbeb',
			podTrim: '#bae6fd',
			screenRay: '#38bdf8',
			screenCore: '#1d4ed8',
			beamColorLeft: '#38bdf8',
			beamColorRight: '#22d3ee',
			beamIntensity: 0.90,
			rayOpacity: 0.78,
			floorGlow: 0.98
		},
		tournament: {
			rimPrimary: '#f59e0b',
			rimSecondary: '#e11d48',
			archEdge: '#fde047',
			wallBand: '#fbbf24',
			tierGlow: '#fef08a',
			ribGlow: '#fcd34d',
			rampGlow: '#d97706',
			trussGlow: '#fffbeb',
			pillarFace: '#f59e0b',
			floorAccent: '#fbbf24',
			floorGold: '#facc15',
			floorGoldHighlight: '#ffffff',
			podTrim: '#fef08a',
			screenRay: '#f59e0b',
			screenCore: '#b45309',
			beamColorLeft: '#facc15',
			beamColorRight: '#f43f5e',
			beamIntensity: 0.94,
			rayOpacity: 0.84,
			floorGlow: 1.0
		},
		rapidfire: {
			rimPrimary: '#f43f5e',
			rimSecondary: '#f97316',
			archEdge: '#fda4af',
			wallBand: '#fb7185',
			tierGlow: '#fdba74',
			ribGlow: '#fb7185',
			rampGlow: '#e11d48',
			trussGlow: '#fef08a',
			pillarFace: '#f43f5e',
			floorAccent: '#fb7185',
			floorGold: '#fb923c',
			floorGoldHighlight: '#fff7ed',
			podTrim: '#fecdd3',
			screenRay: '#f43f5e',
			screenCore: '#9f1239',
			beamColorLeft: '#fb7185',
			beamColorRight: '#fb923c',
			beamIntensity: 0.96,
			rayOpacity: 0.86,
			floorGlow: 1.0
		},
		gauntlet: {
			rimPrimary: '#9333ea',
			rimSecondary: '#e879f9',
			archEdge: '#c084fc',
			wallBand: '#a855f7',
			tierGlow: '#f0abfc',
			ribGlow: '#d8b4fe',
			rampGlow: '#7c3aed',
			trussGlow: '#fae8ff',
			pillarFace: '#8b5cf6',
			floorAccent: '#d946ef',
			floorGold: '#818cf8',
			floorGoldHighlight: '#fdf4ff',
			podTrim: '#f0abfc',
			screenRay: '#a855f7',
			screenCore: '#581c87',
			beamColorLeft: '#a855f7',
			beamColorRight: '#ec4899',
			beamIntensity: 0.94,
			rayOpacity: 0.82,
			floorGlow: 0.98
		},
		shuffle: {
			rimPrimary: '#10b981',
			rimSecondary: '#06b6d4',
			archEdge: '#34d399',
			wallBand: '#10b981',
			tierGlow: '#fde047',
			ribGlow: '#6ee7b7',
			rampGlow: '#059669',
			trussGlow: '#ccfbf1',
			pillarFace: '#14b8a6',
			floorAccent: '#2dd4bf',
			floorGold: '#facc15',
			floorGoldHighlight: '#ecfdf5',
			podTrim: '#a7f3d0',
			screenRay: '#10b981',
			screenCore: '#047857',
			beamColorLeft: '#34d399',
			beamColorRight: '#22d3ee',
			beamIntensity: 0.92,
			rayOpacity: 0.80,
			floorGlow: 0.98
		}
	};

	function detectActiveGameMode() {
		var gv = global.GameVariables || {};
		if (global.ShuffleEngine && global.ShuffleEngine.isActive) return 'shuffle';
		if (global.GauntletEngine && global.GauntletEngine.isActive) return 'gauntlet';
		if (global.RapidFireEngine && global.RapidFireEngine.isActive) return 'rapidfire';
		if (global.TournamentEngine && global.TournamentEngine.isActive) return 'tournament';
		if (gv.IsTenQuestionFormat || gv._isTournamentFinaleMode) return 'tournament';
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

		if (gv.IsSuperQuestionOpen) {
			return 'round_finale';
		}

		if (global.ShuffleEngine && global.ShuffleEngine.isActive) {
			var se = global.ShuffleEngine;
			if (se.outcome === 'millionaire') return 'grand_win';
			if (se.outcome === 'walkaway' || se.outcome === 'walk_away' || se.outcome === 'walked') return 'walk_away';
			if (se.outcome && String(se.outcome).indexOf('wrong') === 0) return 'wrong_answer';
			var sRound = (typeof opts.shuffleRound === 'number') ? opts.shuffleRound : (Number(se.round) || 1);
			var sQ = (typeof opts.shuffleQ === 'number') ? opts.shuffleQ : ((Number(se.qIndex) || 0) + 1);
			if (sRound >= 2 || sQ >= 11) {
				if (sQ >= 14) return 'round_finale';
				if (sQ === 13) return 'round_4';
				return 'round_3';
			}
			return sQ <= 5 ? 'round_1' : 'round_2';
		}

		if (global.GauntletEngine && global.GauntletEngine.isActive) {
			var ge = global.GauntletEngine;
			if (ge.eliminated) return 'wrong_answer';
			if (ge.finalShowdownWon && ge.phase === 'summary') return 'grand_win';
			var gRound = (typeof opts.gauntletRound === 'number') ? opts.gauntletRound : ((Number(ge.roundIndex) || 0) + 1);
			if (gRound <= 1) return 'round_1';
			if (gRound === 2) return 'round_2';
			if (gRound === 3) return 'round_3';
			if (gRound === 4) return 'round_4';
			return 'round_finale';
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
		} else if (global.__athLifelineActive) {
			activeLifeline = 'ath';
		} else if ((gv.pafLifeLineSequenceCounter && gv.pafLifeLineSequenceCounter > 0) || (se && se.isActive && se._pafStep > 0)) {
			activeLifeline = 'paf';
		} else if ((gv.ataLifeLineSequenceCounter && gv.ataLifeLineSequenceCounter > 0) || (se && se.isActive && se._ataStep > 0)) {
			activeLifeline = 'ata';
		} else if ((gv.stqLifeLineSequenceCounter && gv.stqLifeLineSequenceCounter > 0) || (se && se.isActive && se._stqStep > 0)) {
			activeLifeline = 'stq';
		}
		var lifelineActive = !!activeLifeline;
		var locked = !!(
			opts.locked ||
			(gv.QuestionSequenceCounter === 7 && gv.CurrentTargetAnswer) ||
			(se && se.isActive && se.phase === 'locked') ||
			(global.GauntletEngine && global.GauntletEngine.isActive && global.GauntletEngine.phase === 'locked')
		);
		var superpower = !!(gv.IsSuperpowerActiveOnQuestion || opts.superpower);
		var isSpecialEngine = !!(
			(global.ShuffleEngine && global.ShuffleEngine.isActive) ||
			(global.GauntletEngine && global.GauntletEngine.isActive) ||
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
		return {
			locked: locked,
			lifelineActive: lifelineActive,
			activeLifeline: activeLifeline,
			superpower: superpower,
			topDownPulse: topDownPulse,
			energyLift: !!opts.energyLift
		};
	}

	function refreshStudioLightingFromState(options) {
		options = options || {};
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
		var ldTheme = global.__lightsDownLightingTheme;
		if (!state.previewPhase && !customPair && ldTheme && !global.__wrongAnswerLightingActive && !global.__millionaireWinLightingActive && !global.__walkAwayLightingActive) {
			var ldMap = {
				'lights-down-1': { leftColor: '#3b82f6', rightColor: '#22d3ee' },
				'lights-down-2': { leftColor: '#a855f7', rightColor: '#facc15' },
				'lights-down-3': { leftColor: '#f43f5e', rightColor: '#38bdf8' }
			};
			if (ldMap[ldTheme]) {
				liveCtx.customPair = Object.assign({}, ldMap[ldTheme]);
				liveCtx.themeAttribute = ldTheme;
			}
		} else if (customPair) {
			liveCtx.customPair = customPair;
			liveCtx.themeAttribute = 'custom-h-' + customPair.id;
		} else {
			liveCtx.themeAttribute = options.themeAttribute || phase;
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
	global.crossfadeToStudioPhase = function(phase, durationMs, meta) {
		var m = Object.assign({}, meta || {}, { crossfadeMs: (typeof durationMs === 'number') ? durationMs : 950 });
		return setStudioPhase(phase, m);
	};
	global.getStudioCurrentPalette = function() {
		return state.currentPalette ? Object.assign({}, state.currentPalette) : null;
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
