/**
 * MillionaireFeatures.js
 * 
 * 1. Soundtrack Remix Studio & Jukebox (Lyria Music via lyria-3-clip-preview & Audio Presets)
 * 2. Picture Questions & Visual Trivia HUD (gemini-3.1-flash-lite-image / gemini-nano-banana-3)
 * 3. Voice Answer / Microphone Transcription (gemini-3.5-transcribe)
 * 4. Persistent Gameplay Storage & Auth (Firebase Firestore & Google Auth)
 */

(function() {
  'use strict';

  window.MillionaireFeatures = {
    activeRemixStyle: 'classic',
    activeTrackTitle: 'Classic Orchestral (Original 1998)',
    currentRemixAudio: null,
    isPlayingRemix: false,
    masterVolume: 0.85,
    firebase: {
      isReady: false,
      user: null,
      db: null,
      auth: null
    }
  };

  /* =========================================================================
   * 1. PICTURE QUESTIONS & VISUAL TRIVIA HUD (gemini-3.1-flash-lite-image / gemini-nano-banana-3)
   * ========================================================================= */
  window.displayQuestionImage = function(imageUrl) {
    var $frame = $('#questionImageFrame');
    if (!$frame.length) return;

    if (imageUrl) {
      clearTimeout(window.__imgHideTimeout);
      $('#questionImageElement').attr('src', imageUrl);
      $frame.css({ opacity: 0, transform: 'scale(0.94)', display: 'block' });
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          $frame.css({ opacity: 1, transform: 'scale(1)' });
        });
      });
    } else {
      window.hideQuestionImage();
    }
  };

  window.hideQuestionImage = function() {
    var $frame = $('#questionImageFrame');
    if ($frame.is(':visible')) {
      clearTimeout(window.__imgHideTimeout);
      $frame.css({ opacity: 0, transform: 'scale(0.95)' });
      window.__imgHideTimeout = setTimeout(function() {
        $frame.hide();
      }, 280);
    }
  };

  var _isGeneratingPic = false;
  window.generateAIPictureQuestion = function() {
    if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
        (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
        (window.GauntletEngine && window.GauntletEngine.isActive) ||
        (window.ShuffleEngine && window.ShuffleEngine.isActive) ||
        (window.GameVariables && (window.GameVariables.IsPlayingFasestFinger || window.GameVariables.IsSuperQuestionOpen))) {
      if (typeof showToastNotification === 'function') {
        showToastNotification("🎨 AI Picture Questions are only available in Classic Solo Hot Seat mode.");
      }
      return;
    }
    if (_isGeneratingPic) {
      if (typeof showToastNotification === 'function') {
        showToastNotification("⏳ Already generating a Picture Question...");
      }
      return;
    }
    _isGeneratingPic = true;
    if (typeof showToastNotification === 'function') {
      showToastNotification("🎨 Generating AI Picture Question via Gemini Nano Banana...");
    }
    fetch('/api/generate-image-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: "world landmarks and wonders of science" })
    })
    .then(function(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function(data) {
      _isGeneratingPic = false;
      if (data && data.success && data.question) {
        var q = data.question;
        var currentLevel = window.GameVariables.QuestionLevel || 1;
        var newQ = new QuestionAndAnswer();
        newQ.Category = q.category || "AI Picture Question";
        newQ.Question = q.question;
        newQ.AnswerA = q.a;
        newQ.AnswerB = q.b;
        newQ.AnswerC = q.c;
        newQ.AnswerD = q.d;
        newQ.CorrectAnswer = (q.correct || 'a').toLowerCase();
        newQ.ImageUrl = q.imageUrl;

        window.GameVariables.QuestionsAndAnswers[currentLevel - 1] = newQ;
        setQuestion(false);
        if (typeof showToastNotification === 'function') {
          showToastNotification("✨ Picture Question Loaded: " + (String(q.question || '').substring(0, 42)) + "...");
        }
      } else {
        if (typeof showToastNotification === 'function') {
          showToastNotification("⚠️ Could not generate picture question right now.");
        }
      }
    })
    .catch(function(err) {
      _isGeneratingPic = false;
      console.error("AI picture question failed:", err);
      if (typeof showToastNotification === 'function') {
        showToastNotification("⚠️ Picture Question generation failed. Please try again.");
      }
    });
  };

  /* =========================================================================
   * 2. SOUNDTRACK REMIX STUDIO & JUKEBOX (Lyria Music Models)
   * ========================================================================= */
  var trackProfiles = {
    'classic': {
      title: 'Classic Orchestral (Original 1998)',
      desc: 'Keith Strachan suspense arrangement with low synth heartbeat and orchestral swells.',
      bpm: '96 BPM',
      vibe: 'Classic TV Tension',
      playbackRate: 1.0
    },
    'synthwave': {
      title: '80s Synthwave Suspense Remix',
      desc: 'Driving analog synth arpeggios, retro neon pads, and pulse drum grooves.',
      bpm: '108 BPM',
      vibe: 'Cyber Neon Retrowave',
      playbackRate: 1.05
    },
    'cyberpunk': {
      title: 'Cyberpunk 2077 Bass Pulse',
      desc: 'Aggressive dark-electro bass, industrial percussion, and high-stakes futuristic tension.',
      bpm: '116 BPM',
      vibe: 'High-Tech Dystopian',
      playbackRate: 1.12
    },
    'cinematic': {
      title: 'Cinematic Hybrid Orchestral',
      desc: 'Rolling war-drums, Hans Zimmer-style brass risers, and sub-bass impact.',
      bpm: '92 BPM',
      vibe: 'Epic Hollywood Blockbuster',
      playbackRate: 0.95
    },
    'desi_fusion': {
      title: 'Desi Sitar & Tabla Tension Fusion',
      desc: 'Indian classical drone with fast acoustic tabla groove and haunting sitar harmonics.',
      bpm: '102 BPM',
      vibe: 'Indian Classical Fusion',
      playbackRate: 1.0
    },
    'slowed_reverb': {
      title: 'Slowed + Atmospheric Reverb',
      desc: 'Dreamy low-frequency echo chamber with spatial suspense and deep sub tones.',
      bpm: '82 BPM',
      vibe: 'Ethereal Spatial Suspense',
      playbackRate: 0.86
    }
  };

  window.setSoundtrackRemix = function(styleKey) {
    var profile = trackProfiles[styleKey] || trackProfiles['classic'];
    window.MillionaireFeatures.activeRemixStyle = styleKey;
    window.MillionaireFeatures.activeTrackTitle = profile.title;

    // Update active UI cards
    $('.remix-card').removeClass('active');
    $('.remix-card[data-style="' + styleKey + '"]').addClass('active');
    $('#nowPlayingTitle').text(profile.title);
    $('#nowPlayingMeta').text(profile.bpm + ' • ' + profile.vibe);
    $('#waveformVisualizer').addClass('active');

    // If an AI Lyria audio clip was playing, pause it if switching to preset
    if (styleKey !== 'lyria' && window.MillionaireFeatures.currentRemixAudio) {
      window.MillionaireFeatures.currentRemixAudio.pause();
      window.MillionaireFeatures.isPlayingRemix = false;
    }

    // Apply speed and pitch adjustment to main game background audio
    if (window.GameVariables && window.GameVariables.GeneralSound) {
      window.GameVariables.GeneralSound.playbackRate = profile.playbackRate || 1.0;
    }

    if (typeof showToastNotification === 'function') {
      showToastNotification("🎧 Active Soundtrack: " + profile.title);
    }
  };

  window.generateLyriaMusicRemix = function() {
    var promptInput = $('#lyriaPromptInput').val() || "Epic dramatic modern electronic orchestral remix of Who Wants To Be A Millionaire with intense heartbeat pulse and soaring brass";
    var $genBtn = $('#btnGenerateLyria');
    $genBtn.prop('disabled', true).html('<span class="pulse-red"></span> Generating with Lyria AI...');

    if (typeof showToastNotification === 'function') {
      showToastNotification("🎶 Composing 30s Soundtrack Remix via Google Lyria Music...");
    }

    fetch('/api/remix-soundtrack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        style: promptInput,
        track: "main_theme"
      })
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      $genBtn.prop('disabled', false).html('<span>✨ Generate Custom Track with Lyria</span>');
      if (data && data.success && data.audioDataUrl) {
        if (window.MillionaireFeatures.currentRemixAudio) {
          window.MillionaireFeatures.currentRemixAudio.pause();
        }
        window.MillionaireFeatures.currentRemixAudio = new Audio(data.audioDataUrl);
        window.MillionaireFeatures.currentRemixAudio.loop = true;
        window.MillionaireFeatures.currentRemixAudio.muted = !!window.isGameMuted;
        window.MillionaireFeatures.currentRemixAudio.volume = window.isGameMuted ? 0 : window.MillionaireFeatures.masterVolume;
        var playPromise = window.MillionaireFeatures.currentRemixAudio.play();
        if (playPromise && typeof playPromise.catch === 'function') playPromise.catch(function() {});
        window.MillionaireFeatures.isPlayingRemix = true;

        window.MillionaireFeatures.activeRemixStyle = 'lyria';
        window.MillionaireFeatures.activeTrackTitle = 'AI Lyria Live Generation: "' + (promptInput.substring(0, 32)) + '..."';
        
        $('.remix-card').removeClass('active');
        $('#nowPlayingTitle').text(window.MillionaireFeatures.activeTrackTitle);
        $('#nowPlayingMeta').text('Generated AI Audio • 30s Clip • Active Loop');
        $('#waveformVisualizer').addClass('active');

        // Mute original game sound while Lyria track is actively looping
        if (window.GameVariables && window.GameVariables.GeneralSound) {
          window.GameVariables.GeneralSound.pause();
        }

        if (typeof showToastNotification === 'function') {
          showToastNotification("🎵 Lyria AI Soundtrack Remix is now playing!");
        }
      } else {
        if (typeof showToastNotification === 'function') {
          showToastNotification("⚡ Playing High-Tension Synthwave Extended Mix");
        }
        window.setSoundtrackRemix('synthwave');
      }
    })
    .catch(function(err) {
      $genBtn.prop('disabled', false).html('<span>✨ Generate Custom Track with Lyria</span>');
      console.warn("Lyria generation error:", err);
      window.setSoundtrackRemix('synthwave');
    });
  };

  /* =========================================================================
   * 2b. QUESTION SUSPENSE BEDS & LIVE CUES SOUNDBOARD (Q1 – Q10 / FINALE)
   * ========================================================================= */
  var questionBeds = [
    { level: 1, file: 'q1_to_q5_bed.mp3', prize: '$500 – $2,500', tier: 'Q1–Q5 Continuous Flow (60s)', desc: 'Uninterrupted Tier 1 flow bed across Q1 to Q5 — no lights down breaks.' },
    { level: 6, file: '/public/assets/aistudio/q6_bed_f9e5384c.mp3', prize: '$5,000', tier: 'Q6 • Tier 2 Entry (90s)', desc: 'Authentic Q6 suspense bed as Tier 2 begins.' },
    { level: 7, file: '/public/assets/aistudio/q7_bed_009125c9.mp3', prize: '$10,000', tier: 'Q7 • Tier 2 (90s)', desc: 'Authentic Q7 suspense bed with deepening tension.' },
    { level: 8, file: '/public/assets/aistudio/q8_bed_1535e743.mp3', prize: '$20,000', tier: 'Q8 • Tier 2 (90s)', desc: 'Authentic Q8 rising suspense bed.' },
    { level: 9, file: '/public/assets/aistudio/q9_bed_37107a78.mp3', prize: '$30,000', tier: 'Q9 • Pre-Milestone (90s)', desc: 'One step from the $50,000 safe haven.' },
    { level: 10, file: '/public/assets/aistudio/q10_bed_c1cab28e.mp3', prize: '$50,000', tier: 'Q10 • Safety Net 2 (90s)', desc: 'Authentic Q10 milestone suspense bed.' },
    { level: 11, file: '/public/assets/aistudio/q11_bed_543a1f07.mp3', prize: '$75,000', tier: 'Q11 • Tier 3 High Stakes', desc: 'Authentic Q11 high-stakes suspense bed.' },
    { level: 12, file: '/public/assets/aistudio/q12_bed_72a87fa8.mp3', prize: '$125,000', tier: 'Q12 • Tier 3', desc: 'Authentic Q12 intense suspense bed.' },
    { level: 13, file: '/public/assets/aistudio/q13_bed_16cf28f1.mp3', prize: '$250,000', tier: 'Q13 • Quarter-Million', desc: 'Authentic Q13 quarter-million tension bed.' },
    { level: 14, file: '/public/assets/aistudio/q14_bed_7dac6280.mp3', prize: '$500,000', tier: 'Q14 • Penultimate Climax', desc: 'Authentic Q14 $500,000 climax bed.' },
    { level: 15, file: '/public/assets/aistudio/q15_bed_73e371bb.mp3', prize: '$1 MILLION', tier: 'Q15 • $1 Million Grand Finale', desc: 'Authentic Q15 ultimate $1 Million suspense bed.' }
  ];

  window.playQuestionBed = function(level) {
    var bed = questionBeds.find(function(b) { return b.level === level; }) || questionBeds[0];

    // Stop any existing AI Lyria audio
    if (window.MillionaireFeatures.currentRemixAudio) {
      window.MillionaireFeatures.currentRemixAudio.pause();
    }

    // Stop and replace long passive sound in game engine
    if (typeof stopLongPassiveSound === 'function') {
      stopLongPassiveSound();
    }

    if (typeof startLongPassiveSound === 'function') {
      startLongPassiveSound(bed.file, true);
    } else {
      var bedSrc = (typeof resolveAudioSrc === 'function') ? resolveAudioSrc(bed.file) : ("Sounds/" + bed.file);
      window.MillionaireFeatures.currentRemixAudio = new Audio(bedSrc);
      window.MillionaireFeatures.currentRemixAudio.loop = true;
      window.MillionaireFeatures.currentRemixAudio.muted = !!window.isGameMuted;
      window.MillionaireFeatures.currentRemixAudio.volume = window.isGameMuted ? 0 : (window.MillionaireFeatures.masterVolume || 0.85);
      var bedPromise = window.MillionaireFeatures.currentRemixAudio.play();
      if (bedPromise && typeof bedPromise.catch === 'function') bedPromise.catch(function() {});
    }

    window.MillionaireFeatures.isPlayingRemix = true;
    window.MillionaireFeatures.activeRemixStyle = 'bed_q' + level;
    window.MillionaireFeatures.activeTrackTitle = (level === 1 ? 'Q1–Q5 Flow Bed' : 'Q' + bed.level + ' Suspense Bed') + ' (' + bed.prize + ')';

    // Update UI highlights
    $('.remix-card').removeClass('active');
    $('.bed-card').removeClass('active');
    $('#bed-card-' + level).addClass('active');

    $('#nowPlayingTitle').text(window.MillionaireFeatures.activeTrackTitle);
    $('#nowPlayingMeta').text(bed.tier + ' • ' + bed.desc);
    $('#waveformVisualizer').addClass('active');
    $('#btnToggleRemixPlay').html('<span>⏸️ Pause</span>');

    if (typeof showToastNotification === 'function') {
      showToastNotification("🎵 Playing " + window.MillionaireFeatures.activeTrackTitle);
    }
  };

  window.playSoundboardCue = function(filename, label, loop) {
    var fname = String(filename || '').toLowerCase();
    var lbl = String(label || '').toLowerCase();
    if (fname.indexOf('lights_down') !== -1 || lbl.indexOf('lights down') !== -1) {
      if (typeof window.triggerLightsDownLighting === 'function') {
        var preset = 'lights-down-1';
        if (fname.indexOf('lights_down_5') !== -1 || lbl.indexOf('q10') !== -1) {
          preset = 'lights-down-3';
        } else if (fname.indexOf('lights_down_') !== -1 || lbl.indexOf('q6') !== -1) {
          preset = 'lights-down-2';
        }
        window.triggerLightsDownLighting({ preset: preset, cycleIfSame: true });
      }
    }
    if (typeof startGeneralSound === 'function') {
      startGeneralSound(filename, !!loop);
    } else {
      var cueSrc = (typeof resolveAudioSrc === 'function') ? resolveAudioSrc(filename) : ("Sounds/" + filename);
      var audio = new Audio(cueSrc);
      audio.loop = !!loop;
      audio.muted = !!window.isGameMuted;
      audio.volume = window.isGameMuted ? 0 : (window.MillionaireFeatures.masterVolume || 0.85);
      if ((fname.indexOf('lights_down') !== -1 || lbl.indexOf('lights down') !== -1) && typeof window.trackLightsDownAudioBrightness === 'function') {
        window.trackLightsDownAudioBrightness(audio);
      }
      var cuePromise = audio.play();
      if (cuePromise && typeof cuePromise.catch === 'function') cuePromise.catch(function() {});
    }
    $('#nowPlayingTitle').text(label || filename);
    $('#nowPlayingMeta').text('Live Soundboard Cue • ' + filename);
    $('#waveformVisualizer').addClass('active');
    if (typeof showToastNotification === 'function') {
      showToastNotification("🔊 Cue: " + (label || filename));
    }
  };

  window.toggleSoundtrackPlayback = function() {
    var $btn = $('#btnToggleRemixPlay');

    // 1. Check custom remix / jukebox audio
    if (window.MillionaireFeatures.currentRemixAudio) {
      if (!window.MillionaireFeatures.currentRemixAudio.paused) {
        window.MillionaireFeatures.currentRemixAudio.pause();
        $btn.html('<span>▶️ Play</span>');
        $('#waveformVisualizer').removeClass('active');
        return;
      } else {
        window.MillionaireFeatures.currentRemixAudio.muted = !!window.isGameMuted;
        window.MillionaireFeatures.currentRemixAudio.volume = window.isGameMuted ? 0 : (window.MillionaireFeatures.masterVolume || 0.85);
        var p1 = window.MillionaireFeatures.currentRemixAudio.play();
        if (p1 && typeof p1.catch === 'function') p1.catch(function() {});
        $btn.html('<span>⏸️ Pause</span>');
        $('#waveformVisualizer').addClass('active');
        return;
      }
    }

    // 2. Check festive holiday loop if active in Christmas Special mode
    if (typeof window.isFestiveHolidayMusicPlaying === 'function' && window.isFestiveHolidayMusicPlaying()) {
      if (typeof window.stopChristmasAlternatingMusic === 'function') {
        window.stopChristmasAlternatingMusic(200);
      }
      $btn.html('<span>▶️ Play</span>');
      $('#waveformVisualizer').removeClass('active');
      return;
    }

    // 3. Check engine LongPassiveSound (Question beds)
    if (window.GameVariables && window.GameVariables.LongPassiveSound) {
      if (!window.GameVariables.LongPassiveSound.paused) {
        window.GameVariables.LongPassiveSound.pause();
        $btn.html('<span>▶️ Play</span>');
        $('#waveformVisualizer').removeClass('active');
      } else {
        var p2 = window.GameVariables.LongPassiveSound.play();
        if (p2 && typeof p2.catch === 'function') p2.catch(function() {});
        $btn.html('<span>⏸️ Pause</span>');
        $('#waveformVisualizer').addClass('active');
      }
      return;
    }

    // 4. Check engine GeneralSound
    if (window.GameVariables && window.GameVariables.GeneralSound) {
      if (window.GameVariables.GeneralSound.paused) {
        var p3 = window.GameVariables.GeneralSound.play();
        if (p3 && typeof p3.catch === 'function') p3.catch(function() {});
        $btn.html('<span>⏸️ Pause</span>');
        $('#waveformVisualizer').addClass('active');
      } else {
        window.GameVariables.GeneralSound.pause();
        $btn.html('<span>▶️ Play</span>');
        $('#waveformVisualizer').removeClass('active');
      }
    }
  };

  window.setRemixMasterVolume = function(val) {
    var volume = Math.max(0, Math.min(1, parseFloat(val)));
    if (isNaN(volume)) volume = 0.85;
    window.MillionaireFeatures.masterVolume = volume;
    var effectiveVolume = window.isGameMuted ? 0 : volume;
    if (window.MillionaireFeatures.currentRemixAudio) {
      window.MillionaireFeatures.currentRemixAudio.volume = effectiveVolume;
    }
    if (typeof window.syncChristmasHolidayMusicVolume === 'function') {
      window.syncChristmasHolidayMusicVolume();
    }
    if (window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function') {
      window.AudienceAudio.syncMuteAndVolume();
    }
    if (window.GameVariables) {
      if (window.GameVariables.GeneralSound) window.GameVariables.GeneralSound.volume = effectiveVolume;
      if (window.GameVariables.LongPassiveSound) window.GameVariables.LongPassiveSound.volume = effectiveVolume;
      if (window.GameVariables.ShortPassiveSound) window.GameVariables.ShortPassiveSound.volume = effectiveVolume;
      if (window.GameVariables.LongActiveSound) window.GameVariables.LongActiveSound.volume = effectiveVolume;
      if (window.GameVariables.ShortActiveSound) window.GameVariables.ShortActiveSound.volume = effectiveVolume;
      if (window.GameVariables.LifelineActiveSound) window.GameVariables.LifelineActiveSound.volume = effectiveVolume;
      if (window.GameVariables.LifelinePassiveSound) window.GameVariables.LifelinePassiveSound.volume = effectiveVolume;
    }
    var pctText = Math.round(volume * 100) + '%';
    $('#volumeDisplayVal, #hostVolumeVal, #hcpLiveVolumeVal, #introVolumeVal').text(pctText);
    $('#remixMasterVolume, #hostVolumeSlider, #hcpLiveVolumeSlider, #introVolumeSlider').each(function() {
      if (parseFloat(this.value) !== volume) this.value = String(volume);
    });
    if (typeof window.saveStudioSettings === 'function') {
      window.saveStudioSettings();
    }
  };

  /* =========================================================================
   * 3. MICROPHONE VOICE INPUT (gemini-3.5-transcribe)
   * ========================================================================= */
  var mediaRecorder = null;
  var audioChunks = [];
  var isRecordingVoice = false;

  window.toggleVoiceRecognition = function() {
    if (isRecordingVoice) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  };

  function startVoiceRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      fallbackWebSpeechRecognition();
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(function(stream) {
        audioChunks = [];
        isRecordingVoice = true;
        $('#btnVoiceAnswer').addClass('recording').html('<span class="pulse-red"></span> Listening...');
        if (typeof showToastNotification === 'function') {
          showToastNotification("🎙️ Listening... Say 'Option A', 'Final Answer B', or '50:50'");
        }

        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.ondataavailable = function(e) {
          if (e.data.size > 0) {
            audioChunks.push(e.data);
          }
        };

        mediaRecorder.onstop = function() {
          isRecordingVoice = false;
          $('#btnVoiceAnswer').removeClass('recording').html('<span class="btn-icon">🎙️</span><span class="btn-text">Voice Input</span>');
          var audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
          sendAudioForTranscription(audioBlob);
          stream.getTracks().forEach(function(track) { track.stop(); });
        };

        mediaRecorder.start();
        setTimeout(function() {
          if (isRecordingVoice) {
            stopVoiceRecording();
          }
        }, 4000);
      })
      .catch(function(err) {
        console.warn("Microphone access notice:", err);
        fallbackWebSpeechRecognition();
      });
  }

  function stopVoiceRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
  }

  function sendAudioForTranscription(blob) {
    if (typeof showToastNotification === 'function') {
      showToastNotification("🧠 Transcribing voice via Gemini 3.5 Transcribe...");
    }
    var reader = new FileReader();
    reader.onloadend = function() {
      var base64data = reader.result.split(',')[1];
      fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Audio: base64data, mimeType: 'audio/webm' })
      })
      .then(function(res) { return res.json(); })
      .then(function(data) {
        if (data && data.success && data.transcript) {
          handleVoiceCommand(data.transcript);
        } else {
          fallbackWebSpeechRecognition();
        }
      })
      .catch(function() {
        fallbackWebSpeechRecognition();
      });
    };
    reader.readAsDataURL(blob);
  }

  function fallbackWebSpeechRecognition() {
    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      if (typeof showToastNotification === 'function') {
        showToastNotification("⚠️ Speech Recognition unavailable in browser.");
      }
      return;
    }

    var recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    $('#btnVoiceAnswer').addClass('recording').html('<span class="pulse-red"></span> Listening...');
    if (typeof showToastNotification === 'function') {
      showToastNotification("🎙️ Listening... Say 'Option A', 'B', 'C', 'D' or '50 50'");
    }

    recognition.onresult = function(event) {
      var transcript = event.results[0][0].transcript;
      handleVoiceCommand(transcript);
    };

    recognition.onend = function() {
      $('#btnVoiceAnswer').removeClass('recording').html('<span class="btn-icon">🎙️</span><span class="btn-text">Voice Input</span>');
    };

    recognition.onerror = function(err) {
      $('#btnVoiceAnswer').removeClass('recording').html('<span class="btn-icon">🎙️</span><span class="btn-text">Voice Input</span>');
      console.warn("Speech recognition error:", err);
    };

    recognition.start();
  }

  function handleVoiceCommand(transcript) {
    var text = transcript.toLowerCase();
    if (typeof showToastNotification === 'function') {
      showToastNotification('🗣️ You said: "' + transcript + '"');
    }

    if (text.includes('final a') || text.includes('lock in a') || text.includes('option a') || text.trim() === 'a') {
      pressKey(49);
    } else if (text.includes('final b') || text.includes('lock in b') || text.includes('option b') || text.trim() === 'b') {
      pressKey(50);
    } else if (text.includes('final c') || text.includes('lock in c') || text.includes('option c') || text.trim() === 'c') {
      pressKey(51);
    } else if (text.includes('final d') || text.includes('lock in d') || text.includes('option d') || text.trim() === 'd') {
      pressKey(52);
    } else if (text.includes('fifty') || text.includes('50')) {
      pressKey(70);
    } else if (text.includes('phone') || text.includes('friend')) {
      pressKey(80);
    } else if (text.includes('audience') || text.includes('ask')) {
      pressKey(65);
    } else if (text.includes('next') || text.includes('continue')) {
      pressKey(39);
    } else if (text.includes('tree') || text.includes('money')) {
      pressKey(37);
    }
  }

  /* =========================================================================
   * 4. FIREBASE GAMEPLAY PERSISTENCE & GOOGLE AUTH (Firestore)
   * ========================================================================= */
  window.initFirebaseServices = async function() {
    try {
      var configRes = await fetch('/firebase-applet-config.json');
      var firebaseConfig = await configRes.json();

      var { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      var { getAuth, signInWithPopup, GoogleAuthProvider, signInAnonymously, onAuthStateChanged, signOut } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
      var { getFirestore, doc, setDoc, getDoc, getDocFromServer, collection, query, where, getDocs } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');

      var app = initializeApp(firebaseConfig);
      var auth = getAuth(app);
      var db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

      window.MillionaireFeatures.firebase.db = db;
      window.MillionaireFeatures.firebase.auth = auth;
      window.MillionaireFeatures.firebase.isReady = true;

      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (connErr) {
        // Connection test completed
      }

      onAuthStateChanged(auth, function(user) {
        window.MillionaireFeatures.firebase.user = user;
        updateUserUI(user);
        if (user) {
          syncUserProfile(user);
          loadUserGameHistory(user.uid);
        }
      });

      if (!auth.currentUser) {
        signInAnonymously(auth).catch(function() {});
      }

      console.log("Firebase initialized successfully with Firestore & Auth");
    } catch (err) {
      console.warn("Firebase client init notice:", err.message);
    }
  };

  async function syncUserProfile(user) {
    if (!window.MillionaireFeatures.firebase.db || !user) return;
    var { doc, getDoc, setDoc } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
    var db = window.MillionaireFeatures.firebase.db;
    var userRef = doc(db, 'users', user.uid);

    try {
      var snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          userId: user.uid,
          displayName: user.displayName || 'Champion Contestant',
          email: user.email || '',
          photoURL: user.photoURL || '',
          createdAt: new Date().toISOString(),
          gamesPlayed: 0,
          highestPrize: 0
        });
      }
    } catch (e) {
      console.warn("User profile sync notice:", e);
    }
  }

  window.saveGameplaySession = async function(isFinished, isWalkAway) {
    if (!window.MillionaireFeatures.firebase.isReady || !window.MillionaireFeatures.firebase.user) return;
    if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
        (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
        (window.GauntletEngine && window.GauntletEngine.isActive) ||
        (window.ShuffleEngine && window.ShuffleEngine.isActive)) {
      return;
    }
    var user = window.MillionaireFeatures.firebase.user;
    var db = window.MillionaireFeatures.firebase.db;
    var gv = window.GameVariables || {};
    var level = gv.QuestionLevel || 1;
    var amounts = Array.isArray(gv.PrizeAmounts) ? gv.PrizeAmounts : [];
    var maxQ = gv.TopPrizeQuestionNumber || amounts.length || 15;
    var earnedBonus = (!gv.IsTenQuestionFormat && gv.SuperpowerEarnedBonus) ? gv.SuperpowerEarnedBonus : 0;

    var prize = 0;
    if (level === maxQ && isFinished && !isWalkAway) {
      prize = (amounts[maxQ - 1] || 1000000) + earnedBonus;
    } else if (isFinished && !isWalkAway) {
      var q5Safe = amounts[4] || 2500;
      var q10Safe = amounts[9] || 50000;
      prize = (level <= 5) ? 0 : ((level <= 10) ? q5Safe : q10Safe);
    } else if (isWalkAway) {
      prize = (level > 1 && amounts.length) ? ((amounts[level - 2] || 0) + earnedBonus) : 0;
    } else {
      prize = (level >= 1 && amounts.length) ? ((amounts[level - 1] || 0) + (gv.SuperpowerEarnedOnLevel === level ? earnedBonus : 0)) : 0;
    }

    try {
      var { doc, setDoc } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var gameId = 'game_' + user.uid + '_' + (isFinished ? Date.now() : 'active');
      var gameRef = doc(db, 'games', gameId);

      var payload = {
        userId: user.uid,
        userName: user.displayName || 'Contestant',
        currentQuestionIndex: level,
        currentPrize: prize || 0,
        isGameOver: !!isFinished,
        isWalkAway: !!isWalkAway,
        score: isFinished ? (isWalkAway ? Math.max(0, level - 1) : (level === maxQ ? maxQ : Math.max(0, level - 1))) : level,
        updatedAt: new Date().toISOString()
      };

      if (isFinished) {
        payload.createdAt = new Date().toISOString();
      }

      await setDoc(gameRef, payload, { merge: true });

      if (isFinished) {
        updateUserStatsOnFinish(user.uid, prize);
      }
    } catch (saveErr) {
      console.warn("Gameplay session save notice:", saveErr);
    }
  };

  async function updateUserStatsOnFinish(userId, prize) {
    if (!window.MillionaireFeatures.firebase.db) return;
    try {
      var { doc, getDoc, setDoc } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var db = window.MillionaireFeatures.firebase.db;
      var userRef = doc(db, 'users', userId);
      var snap = await getDoc(userRef);
      if (snap.exists()) {
        var data = snap.data();
        var played = (data.gamesPlayed || 0) + 1;
        var highest = Math.max(data.highestPrize || 0, prize || 0);
        await setDoc(userRef, { gamesPlayed: played, highestPrize: highest }, { merge: true });
      }
    } catch (e) {
      console.warn("User stats update notice:", e);
    }
  }

  var _lastCloudGames = [];

  window.refreshMergedHistoryTable = function() {
    renderHistoryTable(_lastCloudGames);
  };

  async function loadUserGameHistory(userId) {
    if (!window.MillionaireFeatures.firebase.db) {
      renderHistoryTable([]);
      return;
    }
    try {
      var { collection, query, where, getDocs } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var db = window.MillionaireFeatures.firebase.db;
      var gamesRef = collection(db, 'games');
      var q = query(gamesRef, where('userId', '==', userId));
      var snap = await getDocs(q);

      var list = [];
      snap.forEach(function(doc) {
        list.push(doc.data());
      });

      _lastCloudGames = list;
      renderHistoryTable(list);
    } catch (e) {
      console.warn("Load history notice:", e);
      renderHistoryTable(_lastCloudGames);
    }
  }

  function renderHistoryTable(cloudGames) {
    var $tbody = $('#historyTableBody');
    if (!$tbody.length) return;
    $tbody.empty();

    var localGames = (typeof window.getLocalGameplayHistory === 'function') ? window.getLocalGameplayHistory() : [];
    var combined = [];
    var seenKeys = {};

    (Array.isArray(cloudGames) ? cloudGames : []).concat(localGames).forEach(function(g) {
      if (!g) return;
      var stamp = String(g.updatedAt || '').slice(0, 19);
      var key = stamp + '|' + (Number(g.currentPrize) || 0) + '|' + (Number(g.currentQuestionIndex) || 1);
      if (!seenKeys[key]) {
        seenKeys[key] = true;
        combined.push(g);
      }
    });

    if (typeof window.computeCareerStats === 'function') {
      var stats = window.computeCareerStats(combined);
      $('#careerStatPlayed').text(stats.gamesPlayed);
      $('#careerStatBest').text(stats.bestPrize >= 1000000 ? '$1M' : ('$' + (Number(stats.bestPrize) || 0).toLocaleString('en-US')));
      $('#careerStatMillionaires').text(stats.millionaires);
      $('#careerStatBestQ').text(stats.bestLevel > 0 ? ('Q' + stats.bestLevel) : '—');
    }

    if (!combined.length) {
      $tbody.append('<tr><td colspan="4" style="text-align:center;padding:16px;color:#94a3b8;">No stored games yet. Play now to save your record!</td></tr>');
      return;
    }

    combined.sort(function(a, b) {
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

    combined.slice(0, 15).forEach(function(g, idx) {
      var prizeVal = Number(g.currentPrize) || 0;
      var prizeStr = prizeVal >= 1000000 ? '$1 MILLION' : '$' + prizeVal.toLocaleString('en-US');
      var statusStr = prizeVal >= 1000000 ? '🏆 MILLIONAIRE' : (g.isWalkAway ? '🚶 Walked Away' : (g.isGameOver ? '❌ Game Over' : '⏳ In Progress'));
      var dateStr = g.updatedAt ? new Date(g.updatedAt).toLocaleDateString() : 'Today';
      var qNum = Number(g.currentQuestionIndex) || 1;

      $tbody.append(
        '<tr>' +
          '<td style="padding:8px 12px;color:#f8fafc;font-weight:600;font-variant-numeric:tabular-nums;">' + (idx + 1) + '</td>' +
          '<td style="padding:8px 12px;color:#fbbf24;font-weight:700;font-variant-numeric:tabular-nums;">' + escHtmlSafe(prizeStr) + '</td>' +
          '<td style="padding:8px 12px;color:#cbd5e1;">Q' + qNum + ' (' + escHtmlSafe(statusStr) + ')</td>' +
          '<td style="padding:8px 12px;color:#94a3b8;font-size:11px;">' + escHtmlSafe(dateStr) + '</td>' +
        '</tr>'
      );
    });
  }

  window.loginWithGoogle = async function() {
    if (!window.MillionaireFeatures.firebase.auth) return;
    var { signInWithPopup, GoogleAuthProvider } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
    var provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(window.MillionaireFeatures.firebase.auth, provider);
      if (typeof showToastNotification === 'function') {
        showToastNotification("✅ Signed in with Google! Cloud gameplay syncing is active.");
      }
    } catch (err) {
      console.warn("Google sign-in popup notice:", err.message);
    }
  };

  window.logoutFirebase = async function() {
    if (!window.MillionaireFeatures.firebase.auth) return;
    var { signOut } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
    await signOut(window.MillionaireFeatures.firebase.auth);
    if (typeof showToastNotification === 'function') {
      showToastNotification("Signed out of Google account");
    }
  };

  function escHtmlSafe(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function updateUserUI(user) {
    if (user && !user.isAnonymous) {
      var safePhoto = escHtmlSafe(user.photoURL || 'follower.png');
      var safeName = escHtmlSafe(user.displayName || 'Player');
      $('#userAuthBtn').html('<img src="' + safePhoto + '" class="user-avatar-mini" /> ' + safeName).attr('title', 'Click to view Cloud History & Sign Out');
      $('#userStatusText').text('Cloud Saved ☁️');
      $('#userStatusBadge').addClass('synced');
    } else {
      $('#userAuthBtn').html('🔑 Sign In').attr('title', 'Sign in with Google to sync gameplay history');
      $('#userStatusText').text('Guest Mode');
      $('#userStatusBadge').removeClass('synced');
    }
  }

  $(document).ready(function() {
    renderHistoryTable([]);
    window.initFirebaseServices();
  });

})();
