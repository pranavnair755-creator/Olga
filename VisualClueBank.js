/**
 * VisualClueBank.js
 * Crisp, offline-ready illustrated SVG flags and visual clue cards
 * mixed (~30%) into Rapid Fire and Shuffle rounds.
 * All imageUrl values are self-contained SVG data URIs (instant load, zero network).
 */
(function () {
  'use strict';

  function svgToDataUri(svgMarkup) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgMarkup.trim());
  }

  function wrapFlagCard(flagInner, subtitleTag) {
    var badge = subtitleTag
      ? '<text x="320" y="346" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="2.2" fill="#93c5fd">' + subtitleTag + '</text>'
      : '';
    return svgToDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 368" width="640" height="368">' +
        '<defs>' +
          '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#0b1b3d"/>' +
            '<stop offset="100%" stop-color="#030918"/>' +
          '</linearGradient>' +
          '<radialGradient id="glow" cx="50%" cy="46%" r="52%">' +
            '<stop offset="0%" stop-color="rgba(56,189,248,0.28)"/>' +
            '<stop offset="100%" stop-color="rgba(56,189,248,0)"/>' +
          '</radialGradient>' +
          '<clipPath id="flagClip"><rect x="112" y="42" width="416" height="270" rx="12"/></clipPath>' +
          '<filter id="drop" x="-10%" y="-10%" width="120%" height="130%">' +
            '<feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="0.62"/>' +
          '</filter>' +
        '</defs>' +
        '<rect width="640" height="368" fill="url(#bg)"/>' +
        '<rect width="640" height="368" fill="url(#glow)"/>' +
        '<g filter="url(#drop)">' +
          '<g clip-path="url(#flagClip)">' + flagInner + '</g>' +
          '<rect x="112" y="42" width="416" height="270" rx="12" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>' +
        '</g>' +
        badge +
      '</svg>'
    );
  }

  function wrapIllustrationCard(artInner, subtitleTag, accentHex) {
    var accent = accentHex || '#38bdf8';
    return svgToDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 368" width="640" height="368">' +
        '<defs>' +
          '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#0b1b3d"/>' +
            '<stop offset="100%" stop-color="#030918"/>' +
          '</linearGradient>' +
          '<radialGradient id="halo" cx="50%" cy="46%" r="48%">' +
            '<stop offset="0%" stop-color="' + accent + '" stop-opacity="0.34"/>' +
            '<stop offset="100%" stop-color="' + accent + '" stop-opacity="0"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<rect width="640" height="368" fill="url(#bg)"/>' +
        '<rect width="640" height="368" fill="url(#halo)"/>' +
        '<rect x="96" y="28" width="448" height="292" rx="18" fill="rgba(15,23,42,0.52)" stroke="rgba(148,163,184,0.24)" stroke-width="1.5"/>' +
        artInner +
        '<text x="320" y="346" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="2.2" fill="#93c5fd">' + (subtitleTag || 'VISUAL CLUE') + '</text>' +
      '</svg>'
    );
  }

  var VISUAL_CLUES = [
    // ---------- WORLD FLAGS (14) ----------
    {
      category: 'Flags',
      question: 'Which country does this national flag represent?',
      a: 'France', b: 'Netherlands', c: 'Russia', d: 'Belgium', correct: 'a',
      explanation: 'The French Tricolore features vertical stripes of blue, white, and red.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="139" height="270" fill="#002654"/>' +
        '<rect x="251" y="42" width="138" height="270" fill="#FFFFFF"/>' +
        '<rect x="389" y="42" width="139" height="270" fill="#CE1126"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country flies this flag featuring a red sun on a white field?',
      a: 'South Korea', b: 'Japan', c: 'China', d: 'Singapore', correct: 'b',
      explanation: 'Japan’s Nisshoki flag displays a bright red circle symbolizing the rising sun.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#FFFFFF"/>' +
        '<circle cx="320" cy="177" r="78" fill="#BC002D"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country does this green, white, and red vertical flag belong to?',
      a: 'Ireland', b: 'Italy', c: 'Hungary', d: 'Bulgaria', correct: 'b',
      explanation: 'Italy’s national flag consists of equal vertical bands of green, white, and red.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="139" height="270" fill="#009246"/>' +
        '<rect x="251" y="42" width="138" height="270" fill="#FFFFFF"/>' +
        '<rect x="389" y="42" width="139" height="270" fill="#CE2B37"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country is represented by this black, red, and gold flag?',
      a: 'Belgium', b: 'Germany', c: 'Austria', d: 'Spain', correct: 'b',
      explanation: 'Germany’s flag features horizontal stripes of black, red, and gold.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="90" fill="#111111"/>' +
        '<rect x="112" y="132" width="416" height="90" fill="#DD0000"/>' +
        '<rect x="112" y="222" width="416" height="90" fill="#FFCE00"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which European nation flies this bright red flag with a white cross?',
      a: 'Denmark', b: 'Switzerland', c: 'Poland', d: 'Norway', correct: 'b',
      explanation: 'Switzerland’s iconic flag shows a bold white cross centered on a red field.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#DA291C"/>' +
        '<rect x="290" y="95" width="60" height="164" fill="#FFFFFF"/>' +
        '<rect x="238" y="147" width="164" height="60" fill="#FFFFFF"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which Scandinavian country flies this blue flag with a yellow cross?',
      a: 'Finland', b: 'Norway', c: 'Sweden', d: 'Iceland', correct: 'c',
      explanation: 'Sweden’s flag displays a golden Nordic cross on a sky-blue background.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#006AA7"/>' +
        '<rect x="238" y="42" width="52" height="270" fill="#FECC00"/>' +
        '<rect x="112" y="151" width="416" height="52" fill="#FECC00"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which South American country does this green, yellow, and blue flag belong to?',
      a: 'Argentina', b: 'Brazil', c: 'Colombia', d: 'Peru', correct: 'b',
      explanation: 'Brazil’s flag features a yellow diamond and a blue starry globe on a green field.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#009739"/>' +
        '<polygon points="320,66 496,177 320,288 144,177" fill="#FEDD00"/>' +
        '<circle cx="320" cy="177" r="62" fill="#012169"/>' +
        '<path d="M259 169 Q320 144 381 182" fill="none" stroke="#FFFFFF" stroke-width="10"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which North American country flies this red-and-white flag with a maple leaf?',
      a: 'United States', b: 'Canada', c: 'Mexico', d: 'Greenland', correct: 'b',
      explanation: 'Canada’s flag features a red 11-pointed maple leaf centered between two red bands.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="104" height="270" fill="#FF0000"/>' +
        '<rect x="216" y="42" width="208" height="270" fill="#FFFFFF"/>' +
        '<rect x="424" y="42" width="104" height="270" fill="#FF0000"/>' +
        '<path d="M320 96 L332 132 L352 124 L344 156 L378 144 L370 162 L386 172 L356 196 L362 212 L326 206 L326 250 L314 250 L314 206 L278 212 L284 196 L254 172 L270 162 L262 144 L296 156 L288 124 L308 132 Z" fill="#FF0000"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country does this saffron, white, and green flag with a blue wheel represent?',
      a: 'Ireland', b: 'India', c: 'Pakistan', d: 'Thailand', correct: 'b',
      explanation: 'India’s Tiranga features saffron, white, and green bands with the navy Ashoka Chakra.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="90" fill="#FF9933"/>' +
        '<rect x="112" y="132" width="416" height="90" fill="#FFFFFF"/>' +
        '<rect x="112" y="222" width="416" height="90" fill="#138808"/>' +
        '<circle cx="320" cy="177" r="34" fill="none" stroke="#000080" stroke-width="5"/>' +
        '<circle cx="320" cy="177" r="7" fill="#000080"/>' +
        '<g stroke="#000080" stroke-width="2.5">' +
          '<line x1="320" y1="143" x2="320" y2="211"/>' +
          '<line x1="286" y1="177" x2="354" y2="177"/>' +
          '<line x1="296" y1="153" x2="344" y2="201"/>' +
          '<line x1="344" y1="153" x2="296" y2="201"/>' +
        '</g>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country is represented by this flag with blue-and-white stripes and a canton cross?',
      a: 'Greece', b: 'Finland', c: 'Israel', d: 'Argentina', correct: 'a',
      explanation: 'Greece’s flag has nine blue and white stripes symbolizing freedom, plus a white cross.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#0D5EAF"/>' +
        '<rect x="112" y="72" width="416" height="30" fill="#FFFFFF"/>' +
        '<rect x="112" y="132" width="416" height="30" fill="#FFFFFF"/>' +
        '<rect x="112" y="192" width="416" height="30" fill="#FFFFFF"/>' +
        '<rect x="112" y="252" width="416" height="30" fill="#FFFFFF"/>' +
        '<rect x="112" y="42" width="150" height="150" fill="#0D5EAF"/>' +
        '<rect x="172" y="42" width="30" height="150" fill="#FFFFFF"/>' +
        '<rect x="112" y="102" width="150" height="30" fill="#FFFFFF"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country flies this orange-white-green vertical flag?',
      a: 'Italy', b: 'Ireland', c: 'Hungary', d: 'Portugal', correct: 'b',
      explanation: 'Ireland’s tricolor features green, white, and orange vertical bands from hoist to fly.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="139" height="270" fill="#169B62"/>' +
        '<rect x="251" y="42" width="138" height="270" fill="#FFFFFF"/>' +
        '<rect x="389" y="42" width="139" height="270" fill="#FF883E"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which Nordic country flies this white flag with a bold blue cross?',
      a: 'Sweden', b: 'Norway', c: 'Finland', d: 'Denmark', correct: 'c',
      explanation: 'Finland’s flag represents its snow-covered winters and thousands of blue lakes.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="270" fill="#FFFFFF"/>' +
        '<rect x="234" y="42" width="58" height="270" fill="#003580"/>' +
        '<rect x="112" y="148" width="416" height="58" fill="#003580"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which country flies this red-white-red horizontal flag?',
      a: 'Poland', b: 'Austria', c: 'Denmark', d: 'Canada', correct: 'b',
      explanation: 'Austria’s flag consists of three equal horizontal stripes of red, white, and red.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="90" fill="#ED2939"/>' +
        '<rect x="112" y="132" width="416" height="90" fill="#FFFFFF"/>' +
        '<rect x="112" y="222" width="416" height="90" fill="#ED2939"/>',
        'FLAG CLUE'
      )
    },
    {
      category: 'Flags',
      question: 'Which Eastern European country flies this white-and-red horizontal flag?',
      a: 'Indonesia', b: 'Poland', c: 'Monaco', d: 'Austria', correct: 'b',
      explanation: 'Poland’s flag places white on top and crimson red on the bottom.',
      imageUrl: wrapFlagCard(
        '<rect x="112" y="42" width="416" height="135" fill="#FFFFFF"/>' +
        '<rect x="112" y="177" width="416" height="135" fill="#DC143C"/>',
        'FLAG CLUE'
      )
    },

    // ---------- ILLUSTRATED LANDMARK & CONCEPT CARDS (10) ----------
    {
      category: 'Landmarks',
      question: 'In which city does this famous iron lattice tower stand?',
      a: 'London', b: 'Paris', c: 'Rome', d: 'Berlin', correct: 'b',
      explanation: 'The Eiffel Tower rises 330 meters above Paris, France.',
      imageUrl: wrapIllustrationCard(
        '<g fill="#facc15" opacity="0.95">' +
          '<polygon points="320,58 327,76 313,76"/>' +
          '<rect x="313" y="76" width="14" height="58" rx="3"/>' +
          '<rect x="298" y="134" width="44" height="10" rx="3"/>' +
          '<path d="M302 144 L288 214 L352 214 L338 144 Z" fill="none" stroke="#facc15" stroke-width="8" stroke-linejoin="round"/>' +
          '<rect x="278" y="214" width="84" height="11" rx="3"/>' +
          '<path d="M284 225 L252 292 L278 292 Q320 232 362 292 L388 292 L356 225 Z"/>' +
        '</g>' +
        '<line x1="204" y1="292" x2="436" y2="292" stroke="rgba(255,255,255,0.4)" stroke-width="3" stroke-linecap="round"/>',
        'LANDMARK CLUE',
        '#facc15'
      )
    },
    {
      category: 'Landmarks',
      question: 'In which country would you find these ancient desert pyramids?',
      a: 'Egypt', b: 'Greece', c: 'China', d: 'India', correct: 'a',
      explanation: 'The Great Pyramids of Giza stand on the desert plateau outside Cairo, Egypt.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="438" cy="96" r="34" fill="#fbbf24" opacity="0.9"/>' +
        '<polygon points="295,94 176,262 414,262" fill="#d97706"/>' +
        '<polygon points="295,94 295,262 414,262" fill="#f59e0b"/>' +
        '<polygon points="418,144 334,262 502,262" fill="#b45309"/>' +
        '<polygon points="418,144 418,262 502,262" fill="#f59e0b"/>' +
        '<path d="M136 262 Q320 246 504 262 L504 294 L136 294 Z" fill="#92400e"/>',
        'LANDMARK CLUE',
        '#f59e0b'
      )
    },
    {
      category: 'Space',
      question: 'Which glowing object shown here is known as the Red Planet?',
      a: 'Venus', b: 'Mars', c: 'Jupiter', d: 'Mercury', correct: 'b',
      explanation: 'Iron oxide dust on Mars’s surface gives it its signature reddish color.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="176" cy="92" r="2.5" fill="#fff"/>' +
        '<circle cx="468" cy="76" r="2" fill="#fff"/>' +
        '<circle cx="496" cy="186" r="2.5" fill="#bae6fd"/>' +
        '<circle cx="162" cy="242" r="2" fill="#fff"/>' +
        '<defs><radialGradient id="mars" cx="38%" cy="35%" r="65%"><stop offset="0%" stop-color="#fb923c"/><stop offset="65%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></radialGradient></defs>' +
        '<circle cx="320" cy="176" r="96" fill="url(#mars)"/>' +
        '<ellipse cx="286" cy="144" rx="22" ry="14" fill="rgba(127,29,29,0.45)"/>' +
        '<ellipse cx="358" cy="204" rx="28" ry="17" fill="rgba(127,29,29,0.38)"/>' +
        '<circle cx="356" cy="136" r="12" fill="rgba(127,29,29,0.36)"/>',
        'SPACE CLUE',
        '#f97316'
      )
    },
    {
      category: 'Music',
      question: 'How many strings are usually on the classic instrument shown here?',
      a: 'Four', b: 'Six', c: 'Ten', d: 'Twelve', correct: 'b',
      explanation: 'A standard acoustic or electric guitar is strung with six strings (E-A-D-G-B-E).',
      imageUrl: wrapIllustrationCard(
        '<g transform="translate(320 178) rotate(-32)">' +
          '<ellipse cx="-42" cy="0" rx="56" ry="50" fill="#b45309" stroke="#fde68a" stroke-width="3"/>' +
          '<ellipse cx="16" cy="0" rx="38" ry="34" fill="#d97706" stroke="#fde68a" stroke-width="3"/>' +
          '<circle cx="-8" cy="0" r="18" fill="#1e1b4b" stroke="#fbbf24" stroke-width="3"/>' +
          '<rect x="-74" y="-14" width="10" height="28" rx="3" fill="#451a03"/>' +
          '<rect x="44" y="-9" width="108" height="18" rx="3" fill="#78350f"/>' +
          '<rect x="148" y="-14" width="34" height="28" rx="5" fill="#451a03"/>' +
          '<line x1="-68" y1="-5" x2="152" y2="-5" stroke="#fef3c7" stroke-width="1.2"/>' +
          '<line x1="-68" y1="-1.5" x2="152" y2="-1.5" stroke="#fef3c7" stroke-width="1.2"/>' +
          '<line x1="-68" y1="1.5" x2="152" y2="1.5" stroke="#fef3c7" stroke-width="1.2"/>' +
          '<line x1="-68" y1="5" x2="152" y2="5" stroke="#fef3c7" stroke-width="1.2"/>' +
        '</g>',
        'MUSIC CLUE',
        '#f59e0b'
      )
    },
    {
      category: 'Sports',
      question: 'Which sport uses the iconic black-and-white patterned ball shown here?',
      a: 'Basketball', b: 'Soccer (Football)', c: 'Tennis', d: 'Volleyball', correct: 'b',
      explanation: 'A classic Telstar-style soccer ball uses black pentagons and white hexagons.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="320" cy="176" r="96" fill="#f8fafc" stroke="#cbd5e1" stroke-width="4"/>' +
        '<polygon points="320,136 358,162 344,206 296,206 282,162" fill="#0f172a"/>' +
        '<line x1="320" y1="136" x2="320" y2="82" stroke="#0f172a" stroke-width="5"/>' +
        '<line x1="358" y1="162" x2="404" y2="146" stroke="#0f172a" stroke-width="5"/>' +
        '<line x1="282" y1="162" x2="236" y2="146" stroke="#0f172a" stroke-width="5"/>' +
        '<line x1="344" y1="206" x2="378" y2="250" stroke="#0f172a" stroke-width="5"/>' +
        '<line x1="296" y1="206" x2="262" y2="250" stroke="#0f172a" stroke-width="5"/>' +
        '<polygon points="296,82 344,82 320,104" fill="#0f172a"/>' +
        '<polygon points="414,132 414,174 394,150" fill="#0f172a"/>' +
        '<polygon points="226,132 226,174 246,150" fill="#0f172a"/>',
        'SPORTS CLUE',
        '#38bdf8'
      )
    },
    {
      category: 'Nature',
      question: 'Which colorful sky phenomenon appears after sunlight shines through rain?',
      a: 'Tornado', b: 'Rainbow', c: 'Aurora', d: 'Blizzard', correct: 'b',
      explanation: 'Raindrops split sunlight into red, orange, yellow, green, blue, indigo, and violet arcs.',
      imageUrl: wrapIllustrationCard(
        '<path d="M168 258 A152 152 0 0 1 472 258" fill="none" stroke="#ef4444" stroke-width="18"/>' +
        '<path d="M186 258 A134 134 0 0 1 454 258" fill="none" stroke="#f97316" stroke-width="18"/>' +
        '<path d="M204 258 A116 116 0 0 1 436 258" fill="none" stroke="#facc15" stroke-width="18"/>' +
        '<path d="M222 258 A98 98 0 0 1 418 258" fill="none" stroke="#22c55e" stroke-width="18"/>' +
        '<path d="M240 258 A80 80 0 0 1 400 258" fill="none" stroke="#3b82f6" stroke-width="18"/>' +
        '<path d="M258 258 A62 62 0 0 1 382 258" fill="none" stroke="#a855f7" stroke-width="18"/>' +
        '<g fill="#f8fafc"><circle cx="176" cy="260" r="28"/><circle cx="206" cy="268" r="22"/><circle cx="464" cy="260" r="28"/><circle cx="434" cy="268" r="22"/></g>',
        'NATURE CLUE',
        '#22c55e'
      )
    },
    {
      category: 'Animals',
      question: 'How many legs does the creature shown in this illustration have?',
      a: 'Six', b: 'Eight', c: 'Ten', d: 'Four', correct: 'b',
      explanation: 'Spiders are arachnids and always have eight legs, unlike six-legged insects.',
      imageUrl: wrapIllustrationCard(
        '<g stroke="#e2e8f0" stroke-width="7" fill="none" stroke-linecap="round">' +
          '<path d="M292 162 Q232 118 194 140"/><path d="M286 178 Q220 162 186 186"/>' +
          '<path d="M286 196 Q224 214 196 244"/><path d="M294 210 Q246 246 226 278"/>' +
          '<path d="M348 162 Q408 118 446 140"/><path d="M354 178 Q420 162 454 186"/>' +
          '<path d="M354 196 Q416 214 444 244"/><path d="M346 210 Q394 246 414 278"/>' +
        '</g>' +
        '<ellipse cx="320" cy="212" rx="40" ry="48" fill="#1e293b" stroke="#94a3b8" stroke-width="3"/>' +
        '<circle cx="320" cy="148" r="26" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>' +
        '<circle cx="310" cy="140" r="4" fill="#38bdf8"/><circle cx="330" cy="140" r="4" fill="#38bdf8"/>',
        'NATURE CLUE',
        '#94a3b8'
      )
    },
    {
      category: 'Geography',
      question: 'Which cardinal direction is typically highlighted in red at the top of this instrument?',
      a: 'South', b: 'North', c: 'East', d: 'West', correct: 'b',
      explanation: 'A magnetic compass needle points toward magnetic North.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="320" cy="176" r="100" fill="#0f172a" stroke="#facc15" stroke-width="6"/>' +
        '<circle cx="320" cy="176" r="84" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>' +
        '<polygon points="320,96 342,176 320,162 298,176" fill="#ef4444"/>' +
        '<polygon points="320,256 342,176 320,190 298,176" fill="#e2e8f0"/>' +
        '<circle cx="320" cy="176" r="9" fill="#facc15"/>' +
        '<text x="320" y="68" text-anchor="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="900" fill="#f8fafc">?</text>' +
        '<text x="320" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#94a3b8">S</text>' +
        '<text x="196" y="182" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#94a3b8">W</text>' +
        '<text x="444" y="182" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#94a3b8">E</text>',
        'NAVIGATION CLUE',
        '#ef4444'
      )
    },
    {
      category: 'Time',
      question: 'How many minutes pass when the minute hand travels once all the way around this clock?',
      a: '30', b: '60', c: '12', d: '100', correct: 'b',
      explanation: 'One full rotation of the minute hand represents 60 minutes, or 1 hour.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="320" cy="176" r="98" fill="#f8fafc" stroke="#facc15" stroke-width="8"/>' +
        '<g stroke="#0f172a" stroke-width="5" stroke-linecap="round">' +
          '<line x1="320" y1="90" x2="320" y2="106"/>' +
          '<line x1="320" y1="246" x2="320" y2="262"/>' +
          '<line x1="234" y1="176" x2="250" y2="176"/>' +
          '<line x1="390" y1="176" x2="406" y2="176"/>' +
        '</g>' +
        '<line x1="320" y1="176" x2="320" y2="112" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>' +
        '<line x1="320" y1="176" x2="372" y2="176" stroke="#2563eb" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="320" cy="176" r="9" fill="#ef4444"/>',
        'TIME CLUE',
        '#38bdf8'
      )
    },
    {
      category: 'Astronomy',
      question: 'What is the name of this glowing crescent shape seen in the night sky?',
      a: 'The Sun', b: 'The Moon', c: 'Jupiter', d: 'Comet', correct: 'b',
      explanation: 'Sunlight shining across the Moon creates its changing phases, including the crescent Moon.',
      imageUrl: wrapIllustrationCard(
        '<circle cx="196" cy="94" r="3" fill="#fff"/>' +
        '<circle cx="448" cy="112" r="2.5" fill="#fef08a"/>' +
        '<circle cx="418" cy="242" r="3" fill="#fff"/>' +
        '<circle cx="222" cy="236" r="2" fill="#bae6fd"/>' +
        '<circle cx="468" cy="196" r="2" fill="#fff"/>' +
        '<path d="M342 86 A92 92 0 1 0 386 244 A74 74 0 1 1 342 86 Z" fill="#fef08a"/>',
        'NIGHT SKY CLUE',
        '#fde047'
      )
    }
  ];

  function shuffleCopy(arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function cloneClue(c, extra) {
    var copy = {
      category: c.category,
      question: c.question,
      q: c.question,
      rawText: c.question,
      a: c.a,
      b: c.b,
      c: c.c,
      d: c.d,
      correct: c.correct,
      imageUrl: c.imageUrl,
      ImageUrl: c.imageUrl,
      explanation: c.explanation,
      isVisualClue: true
    };
    if (extra && typeof extra === 'object') {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) copy[k] = extra[k];
      }
    }
    return copy;
  }

  window.VisualClueBank = {
    all: function () {
      return VISUAL_CLUES.map(function (c) { return cloneClue(c); });
    },
    getShuffled: function (count, seenMap) {
      var pool = shuffleCopy(VISUAL_CLUES);
      if (seenMap && typeof seenMap === 'object') {
        var fresh = pool.filter(function (c) { return !seenMap[c.question]; });
        if (fresh.length > 0) pool = fresh;
      }
      var max = (typeof count === 'number' && count > 0) ? count : pool.length;
      return pool.slice(0, max).map(function (c) { return cloneClue(c); });
    },
    /**
     * Randomly replaces ~ratio (default 0.30) of items in a question array with visual clues.
     */
    mixIntoList: function (questions, ratio, seenMap, extraProps) {
      if (!Array.isArray(questions) || questions.length === 0) return questions || [];
      var r = (typeof ratio === 'number' && ratio >= 0 && ratio <= 1) ? ratio : 0.30;
      var targetCount = Math.max(1, Math.round(questions.length * r));
      var clues = this.getShuffled(targetCount, seenMap);
      if (clues.length === 0) return questions;

      // Pick spread-out random indices so clues feel naturally interspersed (~30%)
      var indices = [];
      for (var i = 0; i < questions.length; i++) {
        indices.push(i);
      }
      indices = shuffleCopy(indices);

      var chosen = [];
      for (var k = 0; k < indices.length && chosen.length < clues.length; k++) {
        chosen.push(indices[k]);
      }

      var result = questions.slice();
      for (var cIdx = 0; cIdx < chosen.length; cIdx++) {
        var pos = chosen[cIdx];
        var clue = cloneClue(clues[cIdx], extraProps);
        if (seenMap && typeof seenMap === 'object') {
          seenMap[clue.rawText] = true;
        }
        result[pos] = clue;
      }
      return result;
    }
  };
})();
