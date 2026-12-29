/* Custom Deck Studio (Build & Edit · AI Generate · Import & Share)
 * localStorage-backed custom decks for all game modes with optional cloud share.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'wwtbam_custom_question_decks_v1';
  var ACTIVE_KEY = 'wwtbam_active_custom_deck_v1';
  var parsedDraft = [];
  var editingDeckId = '';
  var editingQuestionIdx = -1;
  var currentTab = 'build';
  var isAiGenerating = false;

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

  function decodeBasicEntities(str) {
    return String(str == null ? '' : str)
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  function normalizeCorrect(val, options) {
    var s = sanitizeText(val).toLowerCase();
    if (/^[abcd]$/.test(s)) return s;
    var letterMatch = s.match(/^(?:option\s*)?([abcd])[\)\.\:]?$/i);
    if (letterMatch) return letterMatch[1].toLowerCase();
    if (/^[1-4]$/.test(s)) return ['a', 'b', 'c', 'd'][parseInt(s, 10) - 1];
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
    var q = sanitizeText(decodeBasicEntities(raw.question || raw.q || raw.prompt || raw.text));
    if (!q) return null;

    var opts = { a: '', b: '', c: '', d: '' };
    var correctRaw = raw.correct != null ? raw.correct : (raw.answer != null ? raw.answer : raw.correctAnswer);

    if (Array.isArray(raw.options) && raw.options.length >= 4) {
      opts.a = sanitizeText(decodeBasicEntities(raw.options[0]));
      opts.b = sanitizeText(decodeBasicEntities(raw.options[1]));
      opts.c = sanitizeText(decodeBasicEntities(raw.options[2]));
      opts.d = sanitizeText(decodeBasicEntities(raw.options[3]));
    } else if (raw.correct_answer !== undefined && Array.isArray(raw.incorrect_answers) && raw.incorrect_answers.length >= 3) {
      var combined = [
        { t: sanitizeText(decodeBasicEntities(raw.correct_answer)), ok: true },
        { t: sanitizeText(decodeBasicEntities(raw.incorrect_answers[0])), ok: false },
        { t: sanitizeText(decodeBasicEntities(raw.incorrect_answers[1])), ok: false },
        { t: sanitizeText(decodeBasicEntities(raw.incorrect_answers[2])), ok: false }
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
      opts.a = sanitizeText(decodeBasicEntities(raw.a || raw.A || raw.optionA));
      opts.b = sanitizeText(decodeBasicEntities(raw.b || raw.B || raw.optionB));
      opts.c = sanitizeText(decodeBasicEntities(raw.c || raw.C || raw.optionC));
      opts.d = sanitizeText(decodeBasicEntities(raw.d || raw.D || raw.optionD));
    }

    if (!opts.a || !opts.b || !opts.c || !opts.d) return null;
    var correct = normalizeCorrect(correctRaw, opts);
    if (!correct) return null;

    var imgUrl = sanitizeText(raw.imageUrl || raw.ImageUrl || raw.image || '');
    var audUrl = sanitizeText(raw.audioUrl || raw.AudioUrl || raw.audio || '');
    var audLabel = sanitizeText(raw.audioLabel || raw.AudioLabel || '');
    return {
      question: q,
      a: opts.a,
      b: opts.b,
      c: opts.c,
      d: opts.d,
      correct: correct,
      category: sanitizeText(raw.category || raw.Category) || 'Custom Deck',
      explanation: sanitizeText(decodeBasicEntities(raw.explanation || raw.note)),
      imageUrl: imgUrl,
      audioUrl: audUrl,
      audioLabel: audLabel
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
          var mImg = ln.match(/^(?:Image|ImageUrl|Picture)\s*[:\-]\s*(.+)$/i);
          var mAud = ln.match(/^(?:Audio|AudioUrl|Sound)\s*[:\-]\s*(.+)$/i);
          if (mOpt) obj[mOpt[1].toLowerCase()] = mOpt[2].trim();
          else if (mAns) obj.correct = mAns[1].trim();
          else if (mCat) obj.category = mCat[1].trim();
          else if (mExp) obj.explanation = mExp[1].trim();
          else if (mImg) obj.imageUrl = mImg[1].trim();
          else if (mAud) obj.audioUrl = mAud[1].trim();
        }
        var nb = normalizeItem(obj);
        if (nb) validB.push(nb); else skipB++;
      }
      if (validB.length > 0) return { items: validB, skipped: skipB, format: 'Q&A Text' };
    }

    var rawLines = text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var usePipe = rawLines.some(function (l) { return l.indexOf('|') !== -1; });
    var validL = [];
    var skipL = 0;
    for (var r = 0; r < rawLines.length; r++) {
      var cols = usePipe
        ? rawLines[r].split('|').map(function (c) { return c.trim(); })
        : parseCsvRow(rawLines[r]);
      if (r === 0 && /^question$/i.test(cols[0] || '') && /^(a|opt)/i.test(cols[1] || '')) {
        continue;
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
        explanation: cols[7] || '',
        imageUrl: cols[8] || '',
        audioUrl: cols[9] || ''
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

  function findDeck(id) {
    if (!id) return null;
    var decks = loadStore();
    for (var i = 0; i < decks.length; i++) {
      if (decks[i].id === id) return decks[i];
    }
    return null;
  }

  function getActiveDeck() {
    var deck = findDeck(getActiveDeckId());
    if (deck && Array.isArray(deck.questions) && deck.questions.length > 0) return deck;
    return null;
  }

  function getEditingDeck() {
    var decks = loadStore();
    if (!decks.length) return null;
    if (editingDeckId) {
      for (var i = 0; i < decks.length; i++) {
        if (decks[i].id === editingDeckId) return decks[i];
      }
    }
    var activeId = getActiveDeckId();
    if (activeId) {
      for (var j = 0; j < decks.length; j++) {
        if (decks[j].id === activeId) {
          editingDeckId = activeId;
          return decks[j];
        }
      }
    }
    editingDeckId = decks[0].id;
    return decks[0];
  }

  function updateDeckInStore(deckId, updater) {
    var decks = loadStore();
    var updated = null;
    for (var i = 0; i < decks.length; i++) {
      if (decks[i].id === deckId) {
        var copy = Object.assign({}, decks[i], { questions: Array.isArray(decks[i].questions) ? decks[i].questions.slice() : [] });
        updated = updater(copy) || copy;
        decks[i] = updated;
        break;
      }
    }
    if (updated) saveStore(decks);
    updateBadges();
    return updated;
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
        imageUrl: q.imageUrl || q.ImageUrl || '',
        ImageUrl: q.imageUrl || q.ImageUrl || '',
        audioUrl: q.audioUrl || q.AudioUrl || '',
        AudioUrl: q.audioUrl || q.AudioUrl || '',
        audioLabel: q.audioLabel || q.AudioLabel || '',
        AudioLabel: q.audioLabel || q.AudioLabel || '',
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
    var subtitle = document.getElementById('cqiModalSubtitle');
    if (subtitle) {
      subtitle.textContent = deck
        ? ('Active across all modes: ' + deck.name + ' (' + deck.questions.length + ' Qs)')
        : 'Using standard question pool · build, generate, or import custom decks';
    }
  }

  function notify(msg) {
    if (typeof global.showToastNotification === 'function') {
      global.showToastNotification(msg);
    }
  }

  function setStatus(elId, text, tone) {
    var el = document.getElementById(elId);
    if (!el) return;
    el.className = 'cqi-status' + (tone === 'error' ? ' is-error' : (tone === 'ok' ? ' is-ok' : ''));
    el.textContent = text;
  }

  function switchTab(tab) {
    var allowed = { build: true, ai: true, import: true };
    currentTab = allowed[tab] ? tab : 'build';
    ['build', 'ai', 'import'].forEach(function (t) {
      var btn = document.getElementById('cqiTabBtn_' + t);
      var pane = document.getElementById('cqiPane_' + t);
      if (btn) btn.classList.toggle('is-active', t === currentTab);
      if (pane) pane.classList.toggle('is-active', t === currentTab);
    });
    if (currentTab === 'build') {
      renderBuilder();
    } else if (currentTab === 'import') {
      renderSavedDecks();
    }
  }

  function renderBuilder() {
    var sel = document.getElementById('cqiBuilderDeckSelect');
    var nameInput = document.getElementById('cqiBuilderRenameInput');
    var listEl = document.getElementById('cqiBuilderQuestionList');
    var countEl = document.getElementById('cqiBuilderCountLabel');
    var toggleActiveBtn = document.getElementById('cqiBuilderToggleActiveBtn');
    var shareBtn = document.getElementById('cqiBuilderShareBtn');
    var exportBtn = document.getElementById('cqiBuilderExportBtn');
    var delDeckBtn = document.getElementById('cqiBuilderDeleteDeckBtn');
    if (!sel || !listEl) return;

    var decks = loadStore();
    var activeId = getActiveDeckId();
    var deck = getEditingDeck();

    while (sel.firstChild) sel.removeChild(sel.firstChild);
    if (!decks.length) {
      var optEmpty = document.createElement('option');
      optEmpty.value = '';
      optEmpty.textContent = 'No saved decks yet — click + New Deck';
      sel.appendChild(optEmpty);
      if (nameInput) nameInput.value = '';
      if (countEl) countEl.textContent = '0 questions';
      if (toggleActiveBtn) { toggleActiveBtn.disabled = true; toggleActiveBtn.textContent = 'Set Active'; }
      if (shareBtn) shareBtn.disabled = true;
      if (exportBtn) exportBtn.disabled = true;
      if (delDeckBtn) delDeckBtn.disabled = true;
      listEl.innerHTML = '<div class="cqi-q-item"><span class="cqi-status">Create a deck or use AI Generate to start building questions.</span></div>';
      clearQuestionForm();
      return;
    }

    decks.forEach(function (d) {
      var opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = (d.id === activeId ? '★ ' : '') + d.name + ' (' + d.questions.length + ' Qs)';
      if (deck && d.id === deck.id) opt.selected = true;
      sel.appendChild(opt);
    });

    if (nameInput) nameInput.value = deck ? deck.name : '';
    var qs = (deck && Array.isArray(deck.questions)) ? deck.questions : [];
    if (countEl) countEl.textContent = qs.length + (qs.length === 1 ? ' question' : ' questions');

    var isActive = deck && deck.id === activeId;
    if (toggleActiveBtn) {
      toggleActiveBtn.disabled = !deck || !qs.length;
      toggleActiveBtn.textContent = isActive ? 'Active (Deactivate)' : 'Set Active';
      toggleActiveBtn.className = 'cqi-btn cqi-btn--sm ' + (isActive ? 'cqi-btn--cyan' : 'cqi-btn--gold');
    }
    if (shareBtn) shareBtn.disabled = !deck || !qs.length;
    if (exportBtn) exportBtn.disabled = !deck || !qs.length;
    if (delDeckBtn) delDeckBtn.disabled = !deck;

    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
    if (!qs.length) {
      var emptyRow = document.createElement('div');
      emptyRow.className = 'cqi-q-item';
      var emptyMsg = document.createElement('span');
      emptyMsg.className = 'cqi-status';
      emptyMsg.textContent = 'This deck is empty. Add your first question below.';
      emptyRow.appendChild(emptyMsg);
      listEl.appendChild(emptyRow);
      return;
    }

    qs.forEach(function (q, idx) {
      var row = document.createElement('div');
      row.className = 'cqi-q-item' + (idx === editingQuestionIdx ? ' is-editing' : '');

      var info = document.createElement('div');
      info.style.flex = '1 1 auto';
      info.style.minWidth = '0';

      var meta = document.createElement('div');
      meta.className = 'cqi-q-meta';
      meta.textContent = 'Q' + (idx + 1) + ' · Answer ' + String(q.correct || 'a').toUpperCase() + ' · ' + (q.category || 'Custom Deck');

      var stem = document.createElement('div');
      stem.className = 'cqi-q-stem';
      stem.textContent = q.question;

      var opts = document.createElement('div');
      opts.className = 'cqi-q-opts';
      opts.textContent = 'A: ' + q.a + ' · B: ' + q.b + ' · C: ' + q.c + ' · D: ' + q.d;

      info.appendChild(meta);
      info.appendChild(stem);
      info.appendChild(opts);

      var actions = document.createElement('div');
      actions.className = 'cqi-q-actions';

      var btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'cqi-icon-btn';
      btnUp.textContent = '↑';
      btnUp.title = 'Move up';
      btnUp.disabled = idx === 0;
      btnUp.onclick = function () { moveQuestion(idx, -1); };

      var btnDown = document.createElement('button');
      btnDown.type = 'button';
      btnDown.className = 'cqi-icon-btn';
      btnDown.textContent = '↓';
      btnDown.title = 'Move down';
      btnDown.disabled = idx === qs.length - 1;
      btnDown.onclick = function () { moveQuestion(idx, 1); };

      var btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.className = 'cqi-icon-btn';
      btnEdit.textContent = 'Edit';
      btnEdit.title = 'Edit question';
      btnEdit.onclick = function () { loadQuestionIntoForm(idx); };

      var btnDup = document.createElement('button');
      btnDup.type = 'button';
      btnDup.className = 'cqi-icon-btn';
      btnDup.textContent = 'Dup';
      btnDup.title = 'Duplicate question';
      btnDup.onclick = function () { duplicateQuestion(idx); };

      var btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.className = 'cqi-icon-btn is-del';
      btnDel.textContent = '×';
      btnDel.title = 'Delete question';
      btnDel.onclick = function () { deleteQuestion(idx); };

      actions.appendChild(btnUp);
      actions.appendChild(btnDown);
      actions.appendChild(btnEdit);
      actions.appendChild(btnDup);
      actions.appendChild(btnDel);

      row.appendChild(info);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  }

  function selectBuilderDeck(deckId) {
    editingDeckId = deckId || '';
    editingQuestionIdx = -1;
    clearQuestionForm();
    renderBuilder();
  }

  function createNewDeck(defaultName) {
    var nameInput = document.getElementById('cqiBuilderRenameInput');
    var name = sanitizeText(defaultName || (nameInput && nameInput.value) || '');
    if (!name) {
      name = 'Custom Deck ' + (loadStore().length + 1);
    }
    var id = 'deck_' + Date.now();
    var decks = loadStore();
    decks.unshift({
      id: id,
      name: name.slice(0, 40),
      createdAt: Date.now(),
      questions: []
    });
    saveStore(decks.slice(0, 12));
    editingDeckId = id;
    editingQuestionIdx = -1;
    clearQuestionForm();
    renderBuilder();
    renderSavedDecks();
    setStatus('cqiBuilderStatus', 'Created "' + name.slice(0, 40) + '". Add questions below.', 'ok');
    return id;
  }

  function renameCurrentDeck() {
    var deck = getEditingDeck();
    if (!deck) return;
    var input = document.getElementById('cqiBuilderRenameInput');
    var nextName = sanitizeText(input ? input.value : '').slice(0, 40);
    if (!nextName) {
      setStatus('cqiBuilderStatus', 'Enter a deck name first.', 'error');
      return;
    }
    updateDeckInStore(deck.id, function (d) { d.name = nextName; return d; });
    renderBuilder();
    renderSavedDecks();
    setStatus('cqiBuilderStatus', 'Renamed deck to "' + nextName + '".', 'ok');
  }

  function deleteBuilderDeck() {
    var deck = getEditingDeck();
    if (!deck) return;
    var next = loadStore().filter(function (d) { return d.id !== deck.id; });
    saveStore(next);
    if (getActiveDeckId() === deck.id) setActiveDeckId('');
    editingDeckId = next.length ? next[0].id : '';
    editingQuestionIdx = -1;
    clearQuestionForm();
    renderBuilder();
    renderSavedDecks();
    setStatus('cqiBuilderStatus', 'Deleted deck "' + deck.name + '".', 'ok');
    notify('Deleted deck: ' + deck.name);
  }

  function toggleBuilderDeckActive() {
    var deck = getEditingDeck();
    if (!deck || !deck.questions.length) {
      setStatus('cqiBuilderStatus', 'Add at least 1 question before activating.', 'error');
      return;
    }
    if (getActiveDeckId() === deck.id) {
      setActiveDeckId('');
      setStatus('cqiBuilderStatus', 'Deck deactivated — using standard question pool.', '');
      notify('Returned to standard question pool.');
    } else {
      setActiveDeckId(deck.id);
      applyActiveDeckToSoloIfIdle();
      setStatus('cqiBuilderStatus', 'Active deck: "' + deck.name + '" (' + deck.questions.length + ' Qs).', 'ok');
      notify('Active deck: ' + deck.name + ' (' + deck.questions.length + ' Qs)');
    }
    renderBuilder();
    renderSavedDecks();
  }

  function clearQuestionForm() {
    editingQuestionIdx = -1;
    var ids = ['cqiFormQuestion', 'cqiFormOptA', 'cqiFormOptB', 'cqiFormOptC', 'cqiFormOptD', 'cqiFormCategory', 'cqiFormExplanation', 'cqiFormImageUrl', 'cqiFormAudioUrl'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    var corrEl = document.getElementById('cqiFormCorrect');
    if (corrEl) corrEl.value = 'a';
    var heading = document.getElementById('cqiFormHeading');
    if (heading) heading.textContent = 'Add Question';
    var saveBtn = document.getElementById('cqiFormSaveBtn');
    if (saveBtn) saveBtn.textContent = 'Add to Deck';
    var cancelBtn = document.getElementById('cqiFormCancelBtn');
    if (cancelBtn) cancelBtn.style.display = 'none';
  }

  function loadQuestionIntoForm(idx) {
    var deck = getEditingDeck();
    if (!deck || !deck.questions[idx]) return;
    var q = deck.questions[idx];
    editingQuestionIdx = idx;
    var setVal = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.value = val || '';
    };
    setVal('cqiFormQuestion', q.question);
    setVal('cqiFormOptA', q.a);
    setVal('cqiFormOptB', q.b);
    setVal('cqiFormOptC', q.c);
    setVal('cqiFormOptD', q.d);
    setVal('cqiFormCorrect', (q.correct || 'a').toLowerCase());
    setVal('cqiFormCategory', q.category || deck.name || 'Custom Deck');
    setVal('cqiFormExplanation', q.explanation || '');
    setVal('cqiFormImageUrl', q.imageUrl || q.ImageUrl || '');
    setVal('cqiFormAudioUrl', q.audioUrl || q.AudioUrl || '');
    var heading = document.getElementById('cqiFormHeading');
    if (heading) heading.textContent = 'Editing Q' + (idx + 1);
    var saveBtn = document.getElementById('cqiFormSaveBtn');
    if (saveBtn) saveBtn.textContent = 'Save Changes';
    var cancelBtn = document.getElementById('cqiFormCancelBtn');
    if (cancelBtn) cancelBtn.style.display = 'inline-flex';
    renderBuilder();
    var qEl = document.getElementById('cqiFormQuestion');
    if (qEl && qEl.focus) qEl.focus();
  }

  function saveQuestionForm() {
    var getVal = function (id) {
      var el = document.getElementById(id);
      return el ? sanitizeText(el.value) : '';
    };
    var item = normalizeItem({
      question: getVal('cqiFormQuestion'),
      a: getVal('cqiFormOptA'),
      b: getVal('cqiFormOptB'),
      c: getVal('cqiFormOptC'),
      d: getVal('cqiFormOptD'),
      correct: getVal('cqiFormCorrect') || 'a',
      category: getVal('cqiFormCategory') || 'Custom Deck',
      explanation: getVal('cqiFormExplanation'),
      imageUrl: getVal('cqiFormImageUrl'),
      audioUrl: getVal('cqiFormAudioUrl')
    });
    if (!item) {
      setStatus('cqiBuilderStatus', 'Please fill in the question and all 4 answer options (A–D).', 'error');
      return;
    }

    var deck = getEditingDeck();
    if (!deck) {
      var newId = createNewDeck('Custom Trivia Deck');
      deck = findDeck(newId);
    }
    if (!deck) return;

    var wasEditing = editingQuestionIdx >= 0 && editingQuestionIdx < deck.questions.length;
    updateDeckInStore(deck.id, function (d) {
      if (wasEditing) {
        d.questions[editingQuestionIdx] = item;
      } else {
        if (d.questions.length >= 200) return d;
        d.questions.push(item);
      }
      return d;
    });

    if (getActiveDeckId() === deck.id) applyActiveDeckToSoloIfIdle();
    clearQuestionForm();
    renderBuilder();
    renderSavedDecks();
    setStatus('cqiBuilderStatus', wasEditing ? 'Question updated.' : 'Question added to "' + deck.name + '".', 'ok');
  }

  function moveQuestion(idx, dir) {
    var deck = getEditingDeck();
    if (!deck) return;
    var target = idx + dir;
    if (target < 0 || target >= deck.questions.length) return;
    updateDeckInStore(deck.id, function (d) {
      var tmp = d.questions[idx];
      d.questions[idx] = d.questions[target];
      d.questions[target] = tmp;
      return d;
    });
    if (editingQuestionIdx === idx) editingQuestionIdx = target;
    else if (editingQuestionIdx === target) editingQuestionIdx = idx;
    renderBuilder();
  }

  function duplicateQuestion(idx) {
    var deck = getEditingDeck();
    if (!deck || !deck.questions[idx] || deck.questions.length >= 200) return;
    updateDeckInStore(deck.id, function (d) {
      var copy = Object.assign({}, d.questions[idx]);
      d.questions.splice(idx + 1, 0, copy);
      return d;
    });
    renderBuilder();
    setStatus('cqiBuilderStatus', 'Duplicated Q' + (idx + 1) + '.', 'ok');
  }

  function deleteQuestion(idx) {
    var deck = getEditingDeck();
    if (!deck || !deck.questions[idx]) return;
    updateDeckInStore(deck.id, function (d) {
      d.questions.splice(idx, 1);
      return d;
    });
    if (editingQuestionIdx === idx) clearQuestionForm();
    else if (editingQuestionIdx > idx) editingQuestionIdx--;
    renderBuilder();
    renderSavedDecks();
    setStatus('cqiBuilderStatus', 'Removed question from deck.', '');
  }

  function exportCurrentDeckJson() {
    var deck = getEditingDeck();
    if (!deck || !deck.questions.length) {
      setStatus('cqiBuilderStatus', 'Nothing to export in this deck yet.', 'error');
      return;
    }
    var payload = JSON.stringify({
      name: deck.name,
      exportedAt: new Date().toISOString(),
      questions: deck.questions
    }, null, 2);
    var blob = new Blob([payload], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = (deck.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom-deck') + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setStatus('cqiBuilderStatus', 'Exported "' + deck.name + '" as JSON.', 'ok');
  }

  function shareBuilderDeck() {
    var deck = getEditingDeck();
    if (!deck) return;
    shareDeckToCloud(deck);
  }

  function addQuestionToActiveDeck(rawQ) {
    var item = normalizeItem(rawQ);
    if (!item) {
      notify('Could not save this question to deck.');
      return false;
    }
    var deck = getActiveDeck() || getEditingDeck();
    if (!deck) {
      var id = 'deck_' + Date.now();
      deck = { id: id, name: 'Saved Favorites', createdAt: Date.now(), questions: [] };
      var store = loadStore();
      store.unshift(deck);
      saveStore(store.slice(0, 12));
      editingDeckId = id;
    }
    var exists = deck.questions.some(function (q) {
      return String(q.question || '').toLowerCase() === item.question.toLowerCase();
    });
    if (exists) {
      notify('Already in "' + deck.name + '".');
      return true;
    }
    updateDeckInStore(deck.id, function (d) {
      if (d.questions.length < 200) d.questions.push(item);
      return d;
    });
    renderBuilder();
    renderSavedDecks();
    notify('Saved to deck: ' + deck.name + ' (' + (deck.questions.length + 1) + ' Qs)');
    return true;
  }

  function generateAiDeck() {
    if (isAiGenerating) return;
    var topicEl = document.getElementById('cqiAiTopicInput');
    var diffEl = document.getElementById('cqiAiDiffSelect');
    var countEl = document.getElementById('cqiAiCountSelect');
    var nameEl = document.getElementById('cqiAiDeckNameInput');
    var modeEl = document.getElementById('cqiAiTargetSelect');
    var btn = document.getElementById('cqiAiGenerateBtn');

    var topic = sanitizeText(topicEl ? topicEl.value : '') || 'all';
    var diff = sanitizeText(diffEl ? diffEl.value : 'progressive') || 'progressive';
    var count = Math.min(Math.max(parseInt(countEl ? countEl.value : '15', 10) || 15, 5), 25);
    var appendMode = modeEl && modeEl.value === 'append';
    var deckName = sanitizeText(nameEl ? nameEl.value : '').slice(0, 40) ||
      (topic === 'all' ? ('Mix Trivia (' + count + 'Q)') : (topic.slice(0, 32) + ' Pack'));

    isAiGenerating = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Generating…'; }
    setStatus('cqiAiStatus', 'Building a fresh ' + count + '-question deck…', '');

    fetch('/api/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'solo',
        topic: topic,
        difficultyFilter: diff,
        batchSize: Math.max(10, count)
      })
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Server returned ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var rawList = (data && Array.isArray(data.questions)) ? data.questions : [];
        var normalized = [];
        var seen = {};
        for (var i = 0; i < rawList.length && normalized.length < count; i++) {
          var item = normalizeItem(rawList[i]);
          if (item && !seen[item.question.toLowerCase()]) {
            seen[item.question.toLowerCase()] = true;
            normalized.push(item);
          }
        }
        if (!normalized.length) throw new Error('No valid questions returned');

        var targetDeck = appendMode ? getEditingDeck() : null;
        if (targetDeck) {
          updateDeckInStore(targetDeck.id, function (d) {
            var existingSet = {};
            d.questions.forEach(function (q) { existingSet[String(q.question || '').toLowerCase()] = true; });
            normalized.forEach(function (q) {
              if (!existingSet[q.question.toLowerCase()] && d.questions.length < 200) {
                existingSet[q.question.toLowerCase()] = true;
                d.questions.push(q);
              }
            });
            return d;
          });
          editingDeckId = targetDeck.id;
          setStatus('cqiBuilderStatus', 'Appended ' + normalized.length + ' generated questions to "' + targetDeck.name + '".', 'ok');
          notify('Appended ' + normalized.length + ' questions to ' + targetDeck.name);
        } else {
          var newId = 'deck_' + Date.now();
          var decks = loadStore();
          decks.unshift({
            id: newId,
            name: deckName,
            createdAt: Date.now(),
            questions: normalized
          });
          saveStore(decks.slice(0, 12));
          editingDeckId = newId;
          setActiveDeckId(newId);
          applyActiveDeckToSoloIfIdle();
          setStatus('cqiBuilderStatus', 'Created & activated "' + deckName + '" (' + normalized.length + ' Qs). Edit any question below.', 'ok');
          notify('Generated & activated "' + deckName + '" (' + normalized.length + ' Qs)');
        }
        setStatus('cqiAiStatus', 'Done! Opened in Build & Edit so you can review or tweak any question.', 'ok');
        switchTab('build');
      })
      .catch(function (err) {
        setStatus('cqiAiStatus', 'Could not generate a deck right now (' + (err && err.message ? err.message : 'network error') + '). Try again.', 'error');
      })
      .finally(function () {
        isAiGenerating = false;
        if (btn) { btn.disabled = false; btn.textContent = 'Generate Deck'; }
      });
  }

  function renderSavedDecks() {
    var host = document.getElementById('cqiSavedDecks');
    if (!host) return;
    while (host.firstChild) host.removeChild(host.firstChild);
    var decks = loadStore();
    var activeId = getActiveDeckId();
    if (!decks.length) {
      var empty = document.createElement('div');
      empty.className = 'cqi-deck-row';
      empty.innerHTML = '<span class="cqi-status">No saved decks yet.</span>';
      host.appendChild(empty);
      return;
    }
    decks.forEach(function (deck) {
      var row = document.createElement('div');
      row.className = 'cqi-deck-row' + (deck.id === activeId ? ' is-active' : '');

      var label = document.createElement('span');
      label.className = 'cqi-deck-name';
      label.textContent = (deck.id === activeId ? 'Active · ' : '') + deck.name + ' (' + deck.questions.length + ' Qs)';
      label.title = 'Click to activate or deactivate this deck';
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

      var acts = document.createElement('div');
      acts.className = 'cqi-deck-actions';

      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'cqi-icon-btn';
      editBtn.textContent = 'Edit';
      editBtn.onclick = function (ev) {
        ev.stopPropagation();
        editingDeckId = deck.id;
        editingQuestionIdx = -1;
        switchTab('build');
      };

      var shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'cqi-icon-btn';
      shareBtn.textContent = 'Share';
      shareBtn.title = 'Upload deck to cloud and get a shareable link';
      shareBtn.onclick = function (ev) {
        ev.stopPropagation();
        shareDeckToCloud(deck);
      };

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'cqi-icon-btn is-del';
      del.textContent = '×';
      del.title = 'Delete deck';
      del.onclick = function (ev) {
        ev.stopPropagation();
        var next = loadStore().filter(function (d) { return d.id !== deck.id; });
        saveStore(next);
        if (getActiveDeckId() === deck.id) setActiveDeckId('');
        if (editingDeckId === deck.id) editingDeckId = next.length ? next[0].id : '';
        renderSavedDecks();
        notify('Deleted deck: ' + deck.name);
      };

      acts.appendChild(editBtn);
      acts.appendChild(shareBtn);
      acts.appendChild(del);
      row.appendChild(label);
      row.appendChild(acts);
      host.appendChild(row);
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
      more.textContent = '…and ' + (parsedDraft.length - showCount) + ' more questions';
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

  function openModal(initialTab) {
    var modal = document.getElementById('customQuestionImporterModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    updateBadges();
    switchTab(initialTab || currentTab || 'build');
    renderSavedDecks();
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
    editingDeckId = id;
    setActiveDeckId(id);
    applyActiveDeckToSoloIfIdle();
    renderSavedDecks();
    renderBuilder();
    notify('Saved & activated "' + deckName + '" (' + parsedDraft.length + ' Qs) across all modes!');
    switchTab('build');
  }

  function deactivateCurrent() {
    setActiveDeckId('');
    renderSavedDecks();
    renderBuilder();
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
    if (currentTab !== 'import') switchTab('import');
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
      editingDeckId = localId;
      setActiveDeckId(localId);
      applyActiveDeckToSoloIfIdle();
      renderSavedDecks();
      renderBuilder();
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
    switchTab: switchTab,
    selectBuilderDeck: selectBuilderDeck,
    createNewDeck: createNewDeck,
    renameCurrentDeck: renameCurrentDeck,
    deleteBuilderDeck: deleteBuilderDeck,
    toggleBuilderDeckActive: toggleBuilderDeckActive,
    saveQuestionForm: saveQuestionForm,
    clearQuestionForm: clearQuestionForm,
    exportCurrentDeckJson: exportCurrentDeckJson,
    shareBuilderDeck: shareBuilderDeck,
    addQuestionToActiveDeck: addQuestionToActiveDeck,
    generateAiDeck: generateAiDeck,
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
