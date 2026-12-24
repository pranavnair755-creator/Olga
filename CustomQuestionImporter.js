/* Custom Question List Importer (JSON / CSV / Pipe / Q&A text)
 * Lightweight localStorage-backed custom decks for all game modes.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'wwtbam_custom_question_decks_v1';
  var ACTIVE_KEY = 'wwtbam_active_custom_deck_v1';
  var parsedDraft = [];

  var SAMPLE_TEXT = [
    'What is the capital of Australia? | Sydney | Melbourne | Canberra | Perth | C | Geography | Canberra became the capital in 1913.',
    'Which planet is known as the Morning Star? | Mars | Venus | Mercury | Jupiter | B | Astronomy | Venus shines brightest near sunrise and sunset.',
    'Who wrote "The Hobbit"? | C.S. Lewis | J.R.R. Tolkien | Roald Dahl | Ursula Le Guin | B | Literature | Published in 1937.',
    'How many bones are in the adult human body? | 186 | 206 | 226 | 246 | B | Science | Babies are born with more, which fuse over time.',
    'Which country won the first FIFA World Cup in 1930? | Brazil | Argentina | Uruguay | Italy | C | Sports | Uruguay hosted and won in Montevideo.'
  ].join('\n');

  function safeParseJson(str) {
    try { return JSON.parse(str); } catch (e) { return null; }
  }

  function loadStore() {
    var raw = '';
    try { raw = localStorage.getItem(STORAGE_KEY) || ''; } catch (e) {}
    var arr = safeParseJson(raw);
    return Array.isArray(arr) ? arr : [];
  }

  function saveStore(decks) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(decks)); } catch (e) {}
  }

  function getActiveDeckId() {
    try { return localStorage.getItem(ACTIVE_KEY) || ''; } catch (e) { return ''; }
  }

  function setActiveDeckId(id) {
    try {
      if (id) localStorage.setItem(ACTIVE_KEY, String(id));
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (e) {}
    updateBadges();
  }

  function sanitizeText(val) {
    return String(val == null ? '' : val).replace(/\r/g, '').trim();
  }

  function normalizeCorrect(val, options) {
    var s = sanitizeText(val).toLowerCase();
    if (/^[abcd]$/.test(s)) return s;
    var letterMatch = s.match(/^(?:option\s*)?([abcd])[\)\.\:]?$/i);
    if (letterMatch) return letterMatch[1].toLowerCase();
    if (/^[1-4]$/.test(s)) return ['a', 'b', 'c', 'd'][parseInt(s, 10) - 1];
    // Match exact answer text if provided
    if (options && s) {
      var letters = ['a', 'b', 'c', 'd'];
      for (var i = 0; i < letters.length; i++) {
        if (sanitizeText(options[letters[i]]).toLowerCase() === s) return letters[i];
      }
    }
    return '';
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var q = sanitizeText(raw.question || raw.q || raw.prompt || raw.text);
    if (!q) return null;

    var opts = { a: '', b: '', c: '', d: '' };
    var correctRaw = raw.correct != null ? raw.correct : (raw.answer != null ? raw.answer : raw.correctAnswer);

    if (Array.isArray(raw.options) && raw.options.length >= 4) {
      opts.a = sanitizeText(raw.options[0]);
      opts.b = sanitizeText(raw.options[1]);
      opts.c = sanitizeText(raw.options[2]);
      opts.d = sanitizeText(raw.options[3]);
    } else if (raw.correct_answer !== undefined && Array.isArray(raw.incorrect_answers) && raw.incorrect_answers.length >= 3) {
      var combined = [
        { t: sanitizeText(raw.correct_answer), ok: true },
        { t: sanitizeText(raw.incorrect_answers[0]), ok: false },
        { t: sanitizeText(raw.incorrect_answers[1]), ok: false },
        { t: sanitizeText(raw.incorrect_answers[2]), ok: false }
      ];
      for (var i = combined.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = combined[i]; combined[i] = combined[j]; combined[j] = tmp;
      }
      var ltrs = ['a', 'b', 'c', 'd'];
      for (var k = 0; k < 4; k++) {
        opts[ltrs[k]] = combined[k].t;
        if (combined[k].ok) correctRaw = ltrs[k];
      }
    } else {
      opts.a = sanitizeText(raw.a || raw.A || raw.optionA);
      opts.b = sanitizeText(raw.b || raw.B || raw.optionB);
      opts.c = sanitizeText(raw.c || raw.C || raw.optionC);
      opts.d = sanitizeText(raw.d || raw.D || raw.optionD);
    }

    if (!opts.a || !opts.b || !opts.c || !opts.d) return null;
    var correct = normalizeCorrect(correctRaw, opts);
    if (!correct) return null;

    return {
      question: q,
      a: opts.a,
      b: opts.b,
      c: opts.c,
      d: opts.d,
      correct: correct,
      category: sanitizeText(raw.category || raw.Category) || 'Custom Deck',
      explanation: sanitizeText(raw.explanation || raw.note)
    };
  }

  function parseCsvRow(line) {
    var out = [];
    var cur = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseRawText(input) {
    var text = String(input || '').replace(/\r/g, '').trim();
    if (!text) return { items: [], skipped: 0, format: 'empty' };

    // 1. JSON array or { questions: [...] }
    if (text[0] === '[' || text[0] === '{') {
      var json = safeParseJson(text);
      if (json) {
        var list = Array.isArray(json) ? json : (Array.isArray(json.questions) ? json.questions : null);
        if (list) {
          var validJ = [];
          var skipJ = 0;
          for (var i = 0; i < list.length; i++) {
            var n = normalizeItem(list[i]);
            if (n) validJ.push(n); else skipJ++;
          }
          return { items: validJ, skipped: skipJ, format: 'JSON' };
        }
      }
    }

    // 2. Q:/A)/B)/C)/D)/Answer: block format
    if (/(?:^|\n)\s*(?:Q\d*|Question)?\s*[:\.\-]?\s*.+\n\s*A[\)\.\:]\s+/i.test(text)) {
      var blocks = text.split(/\n\s*\n+/);
      var validB = [];
      var skipB = 0;
      for (var b = 0; b < blocks.length; b++) {
        var lines = blocks[b].split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
        if (lines.length < 6) { skipB++; continue; }
        var qLine = lines[0].replace(/^(?:Q\s*\d*|Question\s*\d*|\d+)\s*[:\.\-\)]\s*/i, '');
        var obj = { question: qLine };
        for (var li = 1; li < lines.length; li++) {
          var ln = lines[li];
          var mOpt = ln.match(/^([ABCD])[\)\.\:]\s*(.+)$/i);
          var mAns = ln.match(/^(?:Ans(?:wer)?|Correct)\s*[:\-\=]\s*(.+)$/i);
          var mCat = ln.match(/^Category\s*[:\-]\s*(.+)$/i);
          var mExp = ln.match(/^(?:Explanation|Note)\s*[:\-]\s*(.+)$/i);
          if (mOpt) obj[mOpt[1].toLowerCase()] = mOpt[2].trim();
          else if (mAns) obj.correct = mAns[1].trim();
          else if (mCat) obj.category = mCat[1].trim();
          else if (mExp) obj.explanation = mExp[1].trim();
        }
        var nb = normalizeItem(obj);
        if (nb) validB.push(nb); else skipB++;
      }
      if (validB.length > 0) return { items: validB, skipped: skipB, format: 'Q&A Text' };
    }

    // 3. Pipe-separated or CSV rows
    var rawLines = text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var usePipe = rawLines.some(function (l) { return l.indexOf('|') !== -1; });
    var validL = [];
    var skipL = 0;
    for (var r = 0; r < rawLines.length; r++) {
      var cols = usePipe
        ? rawLines[r].split('|').map(function (c) { return c.trim(); })
        : parseCsvRow(rawLines[r]);
      if (r === 0 && /^question$/i.test(cols[0] || '') && /^(a|opt)/i.test(cols[1] || '')) {
        continue; // skip header row
      }
      if (cols.length < 6) { skipL++; continue; }
      var item = normalizeItem({
        question: cols[0],
        a: cols[1],
        b: cols[2],
        c: cols[3],
        d: cols[4],
        correct: cols[5],
        category: cols[6] || 'Custom Deck',
        explanation: cols[7] || ''
      });
      if (item) validL.push(item); else skipL++;
    }
    return { items: validL, skipped: skipL, format: usePipe ? 'Pipe List' : 'CSV' };
  }

  function escapeTextForHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getActiveDeck() {
    var id = getActiveDeckId();
    if (!id) return null;
    var decks = loadStore();
    for (var i = 0; i < decks.length; i++) {
      if (decks[i].id === id && Array.isArray(decks[i].questions) && decks[i].questions.length > 0) {
        return decks[i];
      }
    }
    return null;
  }

  function getActiveQuestions() {
    var deck = getActiveDeck();
    if (!deck) return [];
    return deck.questions.map(function (q) {
      return {
        category: q.category || deck.name || 'Custom Deck',
        question: escapeTextForHtml(q.question),
        a: escapeTextForHtml(q.a),
        b: escapeTextForHtml(q.b),
        c: escapeTextForHtml(q.c),
        d: escapeTextForHtml(q.d),
        correct: (q.correct || 'a').toLowerCase(),
        explanation: q.explanation || '',
        isCustomImported: true
      };
    });
  }

  function mergeWithBaseQuestions(baseList, neededCount) {
    var custom = getActiveQuestions();
    if (!custom.length) return Array.isArray(baseList) ? baseList : [];
    var out = custom.slice();
    var seen = {};
    for (var i = 0; i < out.length; i++) {
      seen[String(out[i].question || '').toLowerCase()] = true;
    }
    var base = Array.isArray(baseList) ? baseList : [];
    for (var j = 0; j < base.length && out.length < neededCount; j++) {
      var key = String(base[j].question || '').toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        out.push(base[j]);
      }
    }
    return out;
  }

  function updateBadges() {
    var deck = getActiveDeck();
    var count = deck ? deck.questions.length : 0;
    var targets = ['welcomeImportBadge', 'hostImportBadge'];
    for (var i = 0; i < targets.length; i++) {
      var el = document.getElementById(targets[i]);
      if (!el) continue;
      if (count > 0) {
        el.textContent = String(count);
        el.style.display = 'inline-block';
      } else {
        el.style.display = 'none';
      }
    }
  }

  function renderSavedDecks() {
    var host = document.getElementById('cqiSavedDecks');
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    var decks = loadStore();
    var activeId = getActiveDeckId();
    if (!decks.length) {
      var empty = document.createElement('span');
      empty.className = 'cqi-status';
      empty.textContent = 'No saved decks yet.';
      host.appendChild(empty);
      return;
    }
    decks.forEach(function (deck) {
      var chip = document.createElement('div');
      chip.className = 'cqi-deck-chip' + (deck.id === activeId ? ' is-active' : '');
      var label = document.createElement('span');
      label.textContent = (deck.id === activeId ? '● ' : '') + deck.name + ' (' + deck.questions.length + ')';
      label.onclick = function () {
        if (getActiveDeckId() === deck.id) {
          setActiveDeckId('');
          notify('Custom deck deactivated — using standard question pool.');
        } else {
          setActiveDeckId(deck.id);
          applyActiveDeckToSoloIfIdle();
          notify('Active deck: ' + deck.name + ' (' + deck.questions.length + ' Qs)');
        }
        renderSavedDecks();
      };
      var shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'cqi-share-btn';
      shareBtn.textContent = 'Share';
      shareBtn.title = 'Upload deck to cloud and get a shareable link';
      shareBtn.onclick = function (ev) {
        ev.stopPropagation();
        shareDeckToCloud(deck);
      };
      var del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.title = 'Delete deck';
      del.style.cssText = 'border:none;background:transparent;color:#fca5a5;font-weight:800;cursor:pointer;padding:0 2px;font-size:14px;';
      del.onclick = function (ev) {
        ev.stopPropagation();
        var next = loadStore().filter(function (d) { return d.id !== deck.id; });
        saveStore(next);
        if (getActiveDeckId() === deck.id) setActiveDeckId('');
        renderSavedDecks();
        notify('Deleted deck: ' + deck.name);
      };
      chip.appendChild(label);
      chip.appendChild(shareBtn);
      chip.appendChild(del);
      host.appendChild(chip);
    });
  }

  function renderPreview(result) {
    var box = document.getElementById('cqiPreviewBox');
    var status = document.getElementById('cqiStatusText');
    if (!box || !status) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    parsedDraft = result.items || [];

    if (!parsedDraft.length) {
      status.className = 'cqi-status is-error';
      status.textContent = result.format === 'empty'
        ? 'Paste questions or choose a .json, .csv, or .txt file.'
        : 'No valid questions found. Use Pipe, CSV, JSON, or Q:/A)–D)/Answer: format.';
      box.style.display = 'none';
      return;
    }

    status.className = 'cqi-status is-ok';
    status.textContent = 'Ready: ' + parsedDraft.length + ' valid (' + result.format + ')' +
      (result.skipped ? ' · ' + result.skipped + ' skipped' : '');
    box.style.display = 'flex';

    var showCount = Math.min(parsedDraft.length, 25);
    for (var i = 0; i < showCount; i++) {
      var q = parsedDraft[i];
      var row = document.createElement('div');
      row.className = 'cqi-preview-item';
      var strong = document.createElement('strong');
      strong.textContent = 'Q' + (i + 1) + ' (' + q.correct.toUpperCase() + '): ';
      var txt = document.createTextNode(q.question + ' — [' + q.a + ' / ' + q.b + ' / ' + q.c + ' / ' + q.d + ']');
      row.appendChild(strong);
      row.appendChild(txt);
      box.appendChild(row);
    }
    if (parsedDraft.length > showCount) {
      var more = document.createElement('div');
      more.className = 'cqi-status';
      more.textContent = '...and ' + (parsedDraft.length - showCount) + ' more questions';
      box.appendChild(more);
    }
  }

  function applyActiveDeckToSoloIfIdle() {
    var deck = getActiveDeck();
    if (!deck || !global.GameVariables) return;
    if (global.GameVariables.QuestionInProgress) return;
    if (typeof global.fetchAndLoadQuestions === 'function') {
      global.fetchAndLoadQuestions(function () {
        if (typeof global.setQuestion === 'function' && !global.GameVariables.QuestionInProgress) {
          global.setQuestion(false);
        }
      }, { forceNew: true });
    }
  }

  function notify(msg) {
    if (typeof global.showToastNotification === 'function') {
      global.showToastNotification(msg);
    }
  }

  function openModal() {
    var modal = document.getElementById('customQuestionImporterModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    renderSavedDecks();
    updateBadges();
  }

  function closeModal() {
    var modal = document.getElementById('customQuestionImporterModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function previewCurrentInput() {
    var ta = document.getElementById('cqiTextInput');
    if (!ta) return;
    renderPreview(parseRawText(ta.value));
  }

  function loadSample() {
    var ta = document.getElementById('cqiTextInput');
    var nameInput = document.getElementById('cqiDeckNameInput');
    if (ta) ta.value = SAMPLE_TEXT;
    if (nameInput && !nameInput.value.trim()) nameInput.value = 'Party Night Sample';
    previewCurrentInput();
  }

  function handleFileUpload(fileInput) {
    var file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return;
    var nameInput = document.getElementById('cqiDeckNameInput');
    if (nameInput && !nameInput.value.trim()) {
      nameInput.value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
    }
    var reader = new FileReader();
    reader.onload = function () {
      var ta = document.getElementById('cqiTextInput');
      if (ta) ta.value = String(reader.result || '');
      previewCurrentInput();
    };
    reader.readAsText(file);
    fileInput.value = '';
  }

  function saveAndActivate() {
    previewCurrentInput();
    if (!parsedDraft.length) return;
    var nameInput = document.getElementById('cqiDeckNameInput');
    var deckName = (nameInput && nameInput.value.trim()) ? nameInput.value.trim().slice(0, 40) : ('Custom Deck ' + (loadStore().length + 1));
    var id = 'deck_' + Date.now();
    var decks = loadStore();
    decks.unshift({
      id: id,
      name: deckName,
      createdAt: Date.now(),
      questions: parsedDraft.slice(0, 200)
    });
    saveStore(decks.slice(0, 12));
    setActiveDeckId(id);
    applyActiveDeckToSoloIfIdle();
    renderSavedDecks();
    notify('Saved & activated "' + deckName + '" (' + parsedDraft.length + ' Qs) across all modes!');
    closeModal();
  }

  function deactivateCurrent() {
    setActiveDeckId('');
    renderSavedDecks();
    if (typeof global.fetchAndLoadQuestions === 'function' && global.GameVariables && !global.GameVariables.QuestionInProgress) {
      global.fetchAndLoadQuestions(function () {
        if (typeof global.setQuestion === 'function' && !global.GameVariables.QuestionInProgress) {
          global.setQuestion(false);
        }
      }, { forceNew: true });
    }
    notify('Returned to standard question pool.');
  }

  var _sharedUrlChecked = false;

  function extractDeckIdFromInput(raw) {
    var s = sanitizeText(raw);
    if (!s) return '';
    var match = s.match(/[?&]deck=([a-zA-Z0-9_\-]{3,80})/);
    if (match) return match[1];
    if (/^[a-zA-Z0-9_\-]{3,80}$/.test(s)) return s;
    return '';
  }

  function showShareBox(url) {
    var box = document.getElementById('cqiShareBox');
    var input = document.getElementById('cqiShareUrlInput');
    if (input) input.value = url;
    if (box) box.classList.add('is-open');
  }

  function copyShareUrl() {
    var input = document.getElementById('cqiShareUrlInput');
    if (!input || !input.value) return;
    var url = input.value;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(url).then(function () {
        notify('Share link copied to clipboard!');
      }).catch(function () {
        input.select();
        notify('Link ready — press Ctrl+C / Copy.');
      });
    } else {
      input.select();
      try { document.execCommand('copy'); notify('Share link copied!'); } catch (e) { notify('Select and copy the link.'); }
    }
  }

  async function shareDeckToCloud(deck) {
    if (!deck || !Array.isArray(deck.questions) || !deck.questions.length) {
      notify('Deck has no questions to share.');
      return;
    }
    var fb = global.MillionaireFeatures && global.MillionaireFeatures.firebase;
    if (!fb || !fb.isReady || !fb.db || !fb.user) {
      notify('Cloud connection not ready yet — try again in a second.');
      return;
    }

    var safeQuestions = deck.questions.slice(0, 60);
    var jsonStr = JSON.stringify(safeQuestions);
    if (jsonStr.length > 175000) {
      notify('Deck is too large to share (max 60 questions).');
      return;
    }

    var deckId = (deck.cloudId && /^sd_[a-zA-Z0-9_\-]+$/.test(deck.cloudId))
      ? deck.cloudId
      : ('sd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8));
    var author = (typeof global.getResolvedPlayerName === 'function') ? global.getResolvedPlayerName() : 'Player';

    try {
      var mod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var ref = mod.doc(fb.db, 'sharedDecks', deckId);
      await mod.setDoc(ref, {
        ownerId: fb.user.uid,
        name: sanitizeText(deck.name || 'Shared Deck').slice(0, 60),
        authorName: sanitizeText(author).slice(0, 48),
        questionsCount: safeQuestions.length,
        questionsJson: jsonStr,
        createdAt: new Date().toISOString()
      });

      // Remember cloudId locally so future updates reuse the same link
      var all = loadStore().map(function (d) {
        if (d.id === deck.id) return Object.assign({}, d, { cloudId: deckId });
        return d;
      });
      saveStore(all);

      var shareUrl = window.location.origin + window.location.pathname + '?deck=' + encodeURIComponent(deckId);
      showShareBox(shareUrl);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(shareUrl).catch(function () {});
      }
      if (global.StudioSFX && typeof global.StudioSFX.deckSharedChime === 'function') {
        global.StudioSFX.deckSharedChime();
      }
      notify('Cloud deck link ready & copied! Share it with your group.');
    } catch (err) {
      if (typeof global.handleFirestoreError === 'function') {
        global.handleFirestoreError(err, 'create', 'sharedDecks/' + deckId);
      }
      notify('Could not share deck right now — please try again.');
    }
  }

  async function importSharedDeckById(rawId, opts) {
    opts = opts || {};
    var deckId = extractDeckIdFromInput(rawId);
    if (!deckId) {
      if (!opts.silent) notify('Enter a valid shared deck link or code.');
      return false;
    }
    var fb = global.MillionaireFeatures && global.MillionaireFeatures.firebase;
    if (!fb || !fb.isReady || !fb.db || !fb.user) {
      if (!opts.silent) notify('Cloud connection not ready yet — try again in a second.');
      return false;
    }
    try {
      var mod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var snap = await mod.getDoc(mod.doc(fb.db, 'sharedDecks', deckId));
      if (!snap.exists()) {
        if (!opts.silent) notify('Shared deck not found.');
        return false;
      }
      var data = snap.data() || {};
      var parsed = safeParseJson(data.questionsJson || '[]');
      if (!Array.isArray(parsed) || !parsed.length) {
        if (!opts.silent) notify('Shared deck contains no valid questions.');
        return false;
      }
      var normalized = [];
      for (var i = 0; i < parsed.length; i++) {
        var n = normalizeItem(parsed[i]);
        if (n) normalized.push(n);
      }
      if (!normalized.length) {
        if (!opts.silent) notify('Shared deck could not be parsed.');
        return false;
      }

      var decks = loadStore().filter(function (d) { return d.cloudId !== deckId; });
      var localId = 'deck_' + Date.now();
      var deckName = sanitizeText(data.name || 'Shared Deck').slice(0, 40);
      decks.unshift({
        id: localId,
        cloudId: deckId,
        name: deckName,
        authorName: sanitizeText(data.authorName || ''),
        createdAt: Date.now(),
        questions: normalized.slice(0, 60)
      });
      saveStore(decks.slice(0, 12));
      setActiveDeckId(localId);
      applyActiveDeckToSoloIfIdle();
      renderSavedDecks();
      if (global.StudioSFX && typeof global.StudioSFX.deckSharedChime === 'function') {
        global.StudioSFX.deckSharedChime();
      }
      notify('Loaded shared deck: "' + deckName + '" (' + normalized.length + ' Qs)!');
      return true;
    } catch (err) {
      if (typeof global.handleFirestoreError === 'function') {
        global.handleFirestoreError(err, 'get', 'sharedDecks/' + deckId);
      }
      if (!opts.silent) notify('Could not load shared deck.');
      return false;
    }
  }

  function importFromLinkInput() {
    var input = document.getElementById('cqiImportLinkInput');
    if (!input) return;
    importSharedDeckById(input.value, { silent: false }).then(function (ok) {
      if (ok) input.value = '';
    });
  }

  function checkUrlForSharedDeck() {
    if (_sharedUrlChecked) return;
    _sharedUrlChecked = true;
    try {
      var params = new URLSearchParams(window.location.search || '');
      var deckParam = params.get('deck');
      if (!deckParam) return;
      importSharedDeckById(deckParam, { silent: false }).then(function () {
        try {
          params.delete('deck');
          var nextQuery = params.toString();
          var nextUrl = window.location.pathname + (nextQuery ? ('?' + nextQuery) : '') + window.location.hash;
          window.history.replaceState({}, document.title, nextUrl);
        } catch (e) {}
      });
    } catch (e) {}
  }

  global.CustomQuestionDeck = {
    getActiveDeck: getActiveDeck,
    getActiveQuestions: getActiveQuestions,
    hasActiveDeck: function () { return !!getActiveDeck(); },
    mergeWithBaseQuestions: mergeWithBaseQuestions,
    openModal: openModal,
    closeModal: closeModal,
    previewCurrentInput: previewCurrentInput,
    loadSample: loadSample,
    handleFileUpload: handleFileUpload,
    saveAndActivate: saveAndActivate,
    deactivateCurrent: deactivateCurrent,
    shareDeckToCloud: shareDeckToCloud,
    copyShareUrl: copyShareUrl,
    importSharedDeckById: importSharedDeckById,
    importFromLinkInput: importFromLinkInput,
    checkUrlForSharedDeck: checkUrlForSharedDeck,
    updateBadges: updateBadges,
    parseRawText: parseRawText
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', updateBadges);
    } else {
      updateBadges();
    }
  }
})(window);
