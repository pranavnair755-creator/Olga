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
    { level: 1, file: '/public/assets/aistudio/Q1-5_18fc82cd.mpeg', prize: 'Pts 500 – 2,500', tier: 'Q1–Q5 Continuous Flow (60s)', desc: 'Uninterrupted Tier 1 flow bed across Q1 to Q5 — no lights down breaks.' },
    { level: 6, file: '/public/assets/aistudio/Q6_Music_7b82beac.mp3', prize: 'Pts 5,000', tier: 'Q6 • Tier 2 Entry (90s)', desc: 'Authentic Q6 suspense bed as Tier 2 begins.' },
    { level: 7, file: '/public/assets/aistudio/Q7_Music_55ceb6e4.mp3', prize: 'Pts 10,000', tier: 'Q7 • Tier 2 (90s)', desc: 'Authentic Q7 suspense bed with deepening tension.' },
    { level: 8, file: '/public/assets/aistudio/Q8_Music_a6b6e892.mp3', prize: 'Pts 20,000', tier: 'Q8 • Tier 2 (90s)', desc: 'Authentic Q8 rising suspense bed.' },
    { level: 9, file: '/public/assets/aistudio/Q9_Music_8f62c081.mp3', prize: 'Pts 30,000', tier: 'Q9 • Pre-Milestone (90s)', desc: 'One step from the Pts 50,000 safe haven.' },
    { level: 10, file: '/public/assets/aistudio/Q10_Music_197eae2e.mp3', prize: 'Pts 50,000', tier: 'Q10 • Safety Net 2 (90s)', desc: 'Authentic Q10 milestone suspense bed.' },
    { level: 11, file: '/public/assets/aistudio/Q11_Music_398c6ac4.mp3', prize: 'Pts 75,000', tier: 'Q11 • Tier 3 High Stakes', desc: 'Authentic Q11 high-stakes suspense bed.' },
    { level: 12, file: '/public/assets/aistudio/Q12_Music_db052bc3.mp3', prize: 'Pts 125,000', tier: 'Q12 • Tier 3', desc: 'Authentic Q12 intense suspense bed.' },
    { level: 13, file: '/public/assets/aistudio/Q13_Music_d3bc119c.mp3', prize: 'Pts 250,000', tier: 'Q13 • Quarter-Million', desc: 'Authentic Q13 quarter-million tension bed.' },
    { level: 14, file: '/public/assets/aistudio/Q14_Music_21900ae7.mp3', prize: 'Pts 500,000', tier: 'Q14 • Penultimate Climax', desc: 'Authentic Q14 Pts 500,000 climax bed.' },
    { level: 15, file: '/public/assets/aistudio/Q15_Music_2fa1f24b.mp3', prize: 'Pts 1 MILLION', tier: 'Q15 • Pts 1 Million Grand Finale', desc: 'Authentic Q15 ultimate Pts 1 Million suspense bed.' }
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
      var bedScale = (typeof window.getTrackVolumeScale === 'function') ? window.getTrackVolumeScale(bedSrc) : 1.0;
      window.MillionaireFeatures.currentRemixAudio.volume = window.isGameMuted ? 0 : Math.max(0, Math.min(1, (window.MillionaireFeatures.masterVolume || 0.85) * bedScale));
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
    var isLightsDownCue = (fname.indexOf('lights_down') !== -1 || fname.indexOf('before_q') !== -1 || lbl.indexOf('lights down') !== -1);
    if (isLightsDownCue) {
      if (typeof window.triggerLightsDownLighting === 'function') {
        var preset = 'lights-down-1';
        if (fname.indexOf('lights_down_5') !== -1 || fname.indexOf('before_q10') !== -1 || lbl.indexOf('q10') !== -1) {
          preset = 'lights-down-3';
        } else if (fname.indexOf('lights_down_') !== -1 || fname.indexOf('before_q6') !== -1 || fname.indexOf('before_q7') !== -1 || fname.indexOf('before_q8') !== -1 || fname.indexOf('before_q9') !== -1 || lbl.indexOf('q6') !== -1) {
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
      var cueScale = (typeof window.getTrackVolumeScale === 'function') ? window.getTrackVolumeScale(cueSrc) : 1.0;
      audio.volume = window.isGameMuted ? 0 : Math.max(0, Math.min(1, (window.MillionaireFeatures.masterVolume || 0.85) * cueScale));
      if (isLightsDownCue && typeof window.trackLightsDownAudioBrightness === 'function') {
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

    // 2. Check engine LongPassiveSound (Question beds)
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
    var scaleFn = (typeof window.getTrackVolumeScale === 'function') ? window.getTrackVolumeScale : function() { return 1.0; };
    if (window.MillionaireFeatures.currentRemixAudio) {
      window.MillionaireFeatures.currentRemixAudio.volume = Math.max(0, Math.min(1, effectiveVolume * scaleFn(window.MillionaireFeatures.currentRemixAudio)));
    }
    if (window.AudienceAudio && typeof window.AudienceAudio.syncMuteAndVolume === 'function') {
      window.AudienceAudio.syncMuteAndVolume();
    }
    if (window.GameVariables) {
      var gvKeys = ['GeneralSound', 'LongPassiveSound', 'ShortPassiveSound', 'LongActiveSound', 'ShortActiveSound', 'LifelineActiveSound', 'LifelinePassiveSound'];
      for (var gvi = 0; gvi < gvKeys.length; gvi++) {
        var gva = window.GameVariables[gvKeys[gvi]];
        if (gva) gva.volume = Math.max(0, Math.min(1, effectiveVolume * scaleFn(gva)));
      }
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
        syncLeaderboardNameInput();
        if (user) {
          syncUserProfile(user);
          loadUserGameHistory(user.uid);
          refreshCloudLeaderboard(false);
          if (window.CustomQuestionDeck && typeof window.CustomQuestionDeck.checkUrlForSharedDeck === 'function') {
            window.CustomQuestionDeck.checkUrlForSharedDeck();
          }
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

  var OperationType = {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write'
  };

  function handleFirestoreError(error, operationType, path) {
    var auth = window.MillionaireFeatures && window.MillionaireFeatures.firebase ? window.MillionaireFeatures.firebase.auth : null;
    var u = auth ? auth.currentUser : null;
    var errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo: (u && Array.isArray(u.providerData)) ? u.providerData.map(function(p) {
          return { providerId: p.providerId, email: p.email };
        }) : []
      },
      operationType: operationType,
      path: path || null
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    return errInfo;
  }
  window.handleFirestoreError = handleFirestoreError;
  window.FirestoreOperationType = OperationType;

  var LB_NAME_STORAGE_KEY = 'wwtbam_player_display_name_v1';
  var LB_MODE_BESTS_KEY = 'wwtbam_mode_bests_v1';
  var LB_VALID_MODES = ['classic', 'notimer', 'shuffle', 'rapidfire', 'tournament'];
  var LB_MODE_LABELS = {
    classic: 'Classic',
    notimer: 'No Timer',
    shuffle: 'Shuffle',
    rapidfire: 'Rapid Fire',
    tournament: 'Tournament'
  };
  var _activeLbMode = 'classic';
  var _cachedLbEntries = [];
  var _lastLbFetchMs = 0;

  function getResolvedPlayerName() {
    var fbUser = window.MillionaireFeatures && window.MillionaireFeatures.firebase ? window.MillionaireFeatures.firebase.user : null;
    if (fbUser && fbUser.displayName && !fbUser.isAnonymous) {
      return String(fbUser.displayName).trim().slice(0, 48);
    }
    try {
      var saved = localStorage.getItem(LB_NAME_STORAGE_KEY);
      if (saved && saved.trim()) return saved.trim().slice(0, 48);
    } catch (e) {}
    var gv = window.GameVariables || {};
    var full = ((gv.ContestantFirstName || '') + ' ' + (gv.ContestantLastName || '')).trim();
    if (full && full.toLowerCase() !== 'contestant') return full.slice(0, 48);
    return 'Guest Player';
  }
  window.getResolvedPlayerName = getResolvedPlayerName;

  function syncLeaderboardNameInput() {
    var el = document.getElementById('lbDisplayNameInput');
    if (el && document.activeElement !== el) {
      el.value = getResolvedPlayerName();
    }
  }

  window.saveLeaderboardDisplayName = function(rawName, notifyUser) {
    var cleaned = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!cleaned) cleaned = 'Guest Player';
    try { localStorage.setItem(LB_NAME_STORAGE_KEY, cleaned); } catch (e) {}
    if (window.GameVariables) {
      var parts = cleaned.split(' ');
      window.GameVariables.ContestantFirstName = parts[0] || cleaned;
      window.GameVariables.ContestantLastName = parts.slice(1).join(' ');
    }
    var introInput = document.getElementById('introContestantNameInput');
    if (introInput && !introInput.value.trim()) introInput.value = cleaned;
    syncLeaderboardNameInput();
    if (notifyUser && typeof showToastNotification === 'function') {
      showToastNotification('Leaderboard name saved: ' + cleaned);
    }
  };

  function readLocalModeBests() {
    try {
      var raw = localStorage.getItem(LB_MODE_BESTS_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function writeLocalModeBests(map) {
    try {
      localStorage.setItem(LB_MODE_BESTS_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function formatModeScoreLabel(mode, entry) {
    var score = Number(entry && entry.score) || 0;
    var prize = Number(entry && entry.prize) || 0;
    if (mode === 'rapidfire') return score + ' streak';
    if (mode === 'tournament') return score + ' pts';
    var pVal = prize || score;
    if (typeof window.formatMoneyForLanguage === 'function') {
      return window.formatMoneyForLanguage(pVal);
    }
    return pVal >= 1000000 ? 'Pts 1,000,000' : ('Pts ' + pVal.toLocaleString('en-US'));
  }

  window.submitModeLeaderboardScore = async function(mode, opts) {
    opts = opts || {};
    var safeMode = String(mode || 'classic').toLowerCase();
    if (LB_VALID_MODES.indexOf(safeMode) === -1) safeMode = 'classic';

    var score = Math.max(0, Math.min(10000000, Number(opts.score) || 0));
    var prize = Math.max(0, Math.min(10000000, Number(opts.prize) || 0));
    var level = Math.max(0, Math.min(200, Number(opts.level) || 1));
    var secondaryStat = String(opts.secondaryStat || '').slice(0, 64);
    var outcome = String(opts.outcome || 'finished').slice(0, 32);
    var nowIso = new Date().toISOString();
    var displayName = getResolvedPlayerName();

    // Always update local per-mode best immediately (works offline!)
    var localBests = readLocalModeBests();
    var prevLocal = localBests[safeMode];
    var isNewLocalBest = !prevLocal || score > (Number(prevLocal.score) || 0) || (score === (Number(prevLocal.score) || 0) && prize > (Number(prevLocal.prize) || 0));
    if (isNewLocalBest) {
      localBests[safeMode] = {
        mode: safeMode,
        displayName: displayName,
        score: score,
        prize: prize,
        level: level,
        secondaryStat: secondaryStat,
        outcome: outcome,
        updatedAt: nowIso
      };
      writeLocalModeBests(localBests);
      if (score > 0 && window.StudioSFX && typeof window.StudioSFX.leaderboardFanfare === 'function') {
        window.StudioSFX.leaderboardFanfare();
      }
      if (score > 0 && typeof showToastNotification === 'function') {
        showToastNotification('🏆 New ' + (LB_MODE_LABELS[safeMode] || safeMode) + ' Best: ' + formatModeScoreLabel(safeMode, localBests[safeMode]));
      }
    }

    // Record local history ledger entry for non-solo modes too
    if (safeMode !== 'classic' && safeMode !== 'notimer' && typeof window.appendLocalHistoryRecord === 'function') {
      window.appendLocalHistoryRecord({
        id: 'local_' + safeMode + '_' + Date.now(),
        userName: displayName,
        mode: safeMode,
        currentQuestionIndex: level,
        currentPrize: prize,
        score: score,
        secondaryStat: secondaryStat,
        isGameOver: true,
        isWalkAway: outcome === 'walked',
        outcome: outcome,
        updatedAt: nowIso
      });
    }

    renderPersonalBestsGrid();

    var fb = window.MillionaireFeatures && window.MillionaireFeatures.firebase;
    if (!fb || !fb.isReady || !fb.db || !fb.user) return;

    var user = fb.user;
    var db = fb.db;
    var entryId = 'lb_' + user.uid + '_' + safeMode;

    try {
      var { doc, getDoc, setDoc } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var entryRef = doc(db, 'leaderboard', entryId);
      var existingSnap = null;
      try {
        existingSnap = await getDoc(entryRef);
      } catch (getErr) {
        // Entry may not exist yet
      }

      var shouldWrite = true;
      if (existingSnap && existingSnap.exists()) {
        var prev = existingSnap.data();
        var prevScore = Number(prev.score) || 0;
        var prevPrize = Number(prev.prize) || 0;
        shouldWrite = score > prevScore || (score === prevScore && prize > prevPrize) || prev.displayName !== displayName;
      }

      if (shouldWrite) {
        var payload = {
          userId: user.uid,
          displayName: displayName.slice(0, 48),
          mode: safeMode,
          score: score,
          prize: prize,
          level: level,
          secondaryStat: secondaryStat,
          outcome: outcome,
          isGoogleUser: !user.isAnonymous,
          updatedAt: nowIso
        };
        await setDoc(entryRef, payload, { merge: true });
      }

      // Also save session record in /games/{gameId} for personal cloud history
      if (safeMode !== 'classic' && safeMode !== 'notimer') {
        var gameId = 'game_' + user.uid + '_' + safeMode + '_' + Date.now();
        await setDoc(doc(db, 'games', gameId), {
          userId: user.uid,
          userName: displayName.slice(0, 100),
          mode: safeMode,
          currentQuestionIndex: level,
          currentPrize: prize,
          isGameOver: true,
          isWalkAway: outcome === 'walked',
          score: score,
          secondaryStat: secondaryStat,
          createdAt: nowIso,
          updatedAt: nowIso
        }, { merge: true });
      }

      if (shouldWrite) {
        _lastLbFetchMs = 0;
        refreshCloudLeaderboard(false);
      }
    } catch (lbErr) {
      handleFirestoreError(lbErr, OperationType.WRITE, 'leaderboard/' + entryId);
    }
  };

  window.refreshCloudLeaderboard = async function(force) {
    var fb = window.MillionaireFeatures && window.MillionaireFeatures.firebase;
    if (!fb || !fb.isReady || !fb.db || !fb.user) {
      renderLeaderboardTable();
      renderPersonalBestsGrid();
      return;
    }
    var now = Date.now();
    if (!force && _cachedLbEntries.length && (now - _lastLbFetchMs) < 25000) {
      renderLeaderboardTable();
      renderPersonalBestsGrid();
      return;
    }
    try {
      var { collection, query, where, limit, getDocs } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var lbRef = collection(fb.db, 'leaderboard');
      var q = query(lbRef, where('mode', 'in', LB_VALID_MODES), limit(200));
      var snap = await getDocs(q);
      var rows = [];
      snap.forEach(function(d) {
        rows.push(d.data());
      });
      _cachedLbEntries = rows;
      _lastLbFetchMs = now;
      renderLeaderboardTable();
      renderPersonalBestsGrid();
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      renderLeaderboardTable();
      renderPersonalBestsGrid();
    }
  };

  window.setLeaderboardModeFilter = function(mode) {
    var safeMode = LB_VALID_MODES.indexOf(mode) !== -1 ? mode : 'classic';
    _activeLbMode = safeMode;
    $('#lbModeFilterPills .lb-mode-pill').each(function() {
      $(this).toggleClass('is-active', $(this).attr('data-lb-mode') === safeMode);
    });
    renderLeaderboardTable();
  };

  window.switchRecordsTab = function(tab) {
    var t = (tab === 'bests' || tab === 'history') ? tab : 'rankings';
    $('#lbTabRankings').toggleClass('is-active', t === 'rankings');
    $('#lbTabBests').toggleClass('is-active', t === 'bests');
    $('#lbTabHistory').toggleClass('is-active', t === 'history');
    $('#lbPanelRankings').toggle(t === 'rankings');
    $('#lbPanelBests').toggle(t === 'bests');
    $('#lbPanelHistory').toggle(t === 'history');
    if (t === 'rankings') renderLeaderboardTable();
    else if (t === 'bests') renderPersonalBestsGrid();
    else renderHistoryTable(_lastCloudGames);
  };

  window.openRankingsModal = function(tab) {
    syncLeaderboardNameInput();
    window.switchRecordsTab(tab || 'rankings');
    window.refreshCloudLeaderboard(false);
    $('#gameHistoryModal').css('display', 'flex').hide().fadeIn(180);
  };

  function renderLeaderboardTable() {
    var $tbody = $('#lbRankingsTableBody');
    if (!$tbody.length) return;
    $tbody.empty();

    var fbUser = window.MillionaireFeatures && window.MillionaireFeatures.firebase ? window.MillionaireFeatures.firebase.user : null;
    var myUid = fbUser ? fbUser.uid : '';

    var rows = _cachedLbEntries.filter(function(r) { return r && r.mode === _activeLbMode; });
    var localBest = readLocalModeBests()[_activeLbMode];
    var haveMine = myUid && rows.some(function(r) { return r.userId === myUid; });
    if (!haveMine && localBest) {
      rows.push(Object.assign({ userId: myUid || 'local_me', _isLocalOnly: true }, localBest));
    }

    if (!rows.length) {
      $tbody.append('<tr><td colspan="5" style="text-align:center;padding:20px;color:#94a3b8;">No scores posted for <strong>' + escHtmlSafe(LB_MODE_LABELS[_activeLbMode] || _activeLbMode) + '</strong> yet. Play a round to claim #1!</td></tr>');
      return;
    }

    rows.sort(function(a, b) {
      var diffScore = (Number(b.score) || 0) - (Number(a.score) || 0);
      if (diffScore !== 0) return diffScore;
      var diffPrize = (Number(b.prize) || 0) - (Number(a.prize) || 0);
      if (diffPrize !== 0) return diffPrize;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });

    rows.slice(0, 30).forEach(function(r, idx) {
      var rank = idx + 1;
      var isYou = (myUid && r.userId === myUid) || r._isLocalOnly;
      var rankCls = rank <= 3 ? (' rank-' + rank) : '';
      var scoreText = formatModeScoreLabel(_activeLbMode, r);
      var detail = r.secondaryStat ? r.secondaryStat : ('Q' + (Number(r.level) || 1));
      var dateStr = r.updatedAt ? new Date(r.updatedAt).toLocaleDateString() : 'Today';
      var nameHtml = escHtmlSafe(r.displayName || 'Player') + (isYou ? ' <span style="font-size:10px;color:#38bdf8;font-weight:800;">(YOU)</span>' : '') + (r.isGoogleUser ? ' <span title="Verified Google Player" style="font-size:10px;color:#4ade80;">✓</span>' : '');

      $tbody.append(
        '<tr class="' + (isYou ? 'lb-you-row' : '') + '">' +
          '<td><span class="lb-rank-badge' + rankCls + '">#' + rank + '</span></td>' +
          '<td style="color:#f8fafc;font-weight:700;">' + nameHtml + '</td>' +
          '<td style="text-align:right;color:#fde047;font-weight:800;">' + escHtmlSafe(scoreText) + '</td>' +
          '<td style="color:#cbd5e1;font-size:11.5px;">' + escHtmlSafe(detail) + '</td>' +
          '<td style="text-align:right;color:#94a3b8;font-size:11px;">' + escHtmlSafe(dateStr) + '</td>' +
        '</tr>'
      );
    });
  }

  function renderPersonalBestsGrid() {
    var $grid = $('#lbPersonalBestsGrid');
    if (!$grid.length) return;
    $grid.empty();

    var localBests = readLocalModeBests();
    var fbUser = window.MillionaireFeatures && window.MillionaireFeatures.firebase ? window.MillionaireFeatures.firebase.user : null;
    var myUid = fbUser ? fbUser.uid : '';

    LB_VALID_MODES.forEach(function(mode) {
      var best = localBests[mode] || null;
      var cloudMine = myUid ? _cachedLbEntries.find(function(r) { return r.mode === mode && r.userId === myUid; }) : null;
      if (cloudMine && (!best || (Number(cloudMine.score) || 0) >= (Number(best.score) || 0))) {
        best = cloudMine;
      }
      var valStr = best ? formatModeScoreLabel(mode, best) : '—';
      var metaStr = best ? (best.secondaryStat || ('Level Q' + (Number(best.level) || 1))) : 'Not played yet';
      var modeRows = _cachedLbEntries.filter(function(r) { return r.mode === mode; });
      if (myUid && modeRows.length) {
        modeRows.sort(function(a, b) { return (Number(b.score) || 0) - (Number(a.score) || 0); });
        var myIdx = modeRows.findIndex(function(r) { return r.userId === myUid; });
        if (myIdx !== -1) metaStr += ' · Rank #' + (myIdx + 1);
      }

      $grid.append(
        '<div class="lb-best-card">' +
          '<span class="lb-best-mode">' + escHtmlSafe(LB_MODE_LABELS[mode] || mode) + '</span>' +
          '<span class="lb-best-val">' + escHtmlSafe(valStr) + '</span>' +
          '<span class="lb-best-meta">' + escHtmlSafe(metaStr) + '</span>' +
        '</div>'
      );
    });
  }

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
          displayName: (user.displayName || getResolvedPlayerName()).slice(0, 100),
          email: (user.email || '').slice(0, 100),
          photoURL: (user.photoURL || '').slice(0, 500),
          createdAt: new Date().toISOString(),
          gamesPlayed: 0,
          highestPrize: 0
        });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'users/' + user.uid);
    }
  }

  window.saveGameplaySession = async function(isFinished, isWalkAway) {
    var gv = window.GameVariables || {};
    var isNoTimer = !!(gv.IsNoTimerMode || gv.IsTimerDisabled);
    var modeKey = isNoTimer ? 'notimer' : 'classic';
    if ((window.TournamentEngine && window.TournamentEngine.isActive) ||
        (window.RapidFireEngine && window.RapidFireEngine.isActive) ||
        (window.ShuffleEngine && window.ShuffleEngine.isActive)) {
      return;
    }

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

    if (isFinished) {
      var clearedCount = isWalkAway ? Math.max(0, level - 1) : (level === maxQ ? maxQ : Math.max(0, level - 1));
      window.submitModeLeaderboardScore(modeKey, {
        score: prize || 0,
        prize: prize || 0,
        level: level,
        secondaryStat: clearedCount + '/' + maxQ + ' Qs',
        outcome: (prize >= 1000000 && !isWalkAway) ? 'millionaire' : (isWalkAway ? 'walked' : 'wrong')
      });
    }

    if (!window.MillionaireFeatures.firebase.isReady || !window.MillionaireFeatures.firebase.user) return;
    var user = window.MillionaireFeatures.firebase.user;
    var db = window.MillionaireFeatures.firebase.db;

    try {
      var { doc, setDoc } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var gameId = 'game_' + user.uid + '_' + (isFinished ? Date.now() : 'active');
      var gameRef = doc(db, 'games', gameId);

      var payload = {
        userId: user.uid,
        userName: getResolvedPlayerName().slice(0, 100),
        mode: modeKey,
        currentQuestionIndex: level,
        currentPrize: prize || 0,
        isGameOver: !!isFinished,
        isWalkAway: !!isWalkAway,
        score: isFinished ? (prize || 0) : level,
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
      handleFirestoreError(saveErr, OperationType.WRITE, 'games');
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
      handleFirestoreError(e, OperationType.UPDATE, 'users/' + userId);
    }
  }

  var _lastCloudGames = [];

  window.refreshMergedHistoryTable = function() {
    renderHistoryTable(_lastCloudGames);
    renderPersonalBestsGrid();
    renderLeaderboardTable();
  };

  async function loadUserGameHistory(userId) {
    if (!window.MillionaireFeatures.firebase.db) {
      renderHistoryTable([]);
      return;
    }
    try {
      var { collection, query, where, limit, getDocs } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      var db = window.MillionaireFeatures.firebase.db;
      var gamesRef = collection(db, 'games');
      var q = query(gamesRef, where('userId', '==', userId), limit(50));
      var snap = await getDocs(q);

      var list = [];
      snap.forEach(function(doc) {
        list.push(doc.data());
      });

      _lastCloudGames = list;
      renderHistoryTable(list);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'games');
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
      var key = stamp + '|' + (g.mode || 'classic') + '|' + (Number(g.currentPrize) || 0) + '|' + (Number(g.currentQuestionIndex) || 1);
      if (!seenKeys[key]) {
        seenKeys[key] = true;
        combined.push(g);
      }
    });

    if (typeof window.computeCareerStats === 'function') {
      var stats = window.computeCareerStats(combined);
      $('#careerStatPlayed').text(stats.gamesPlayed);
      var _mfBest = (typeof window.formatMoneyForLanguage === 'function')
        ? window.formatMoneyForLanguage(stats.bestPrize, undefined, { compact: stats.bestPrize >= 1000000 })
        : (stats.bestPrize >= 1000000 ? 'Pts 1M' : ('Pts ' + (Number(stats.bestPrize) || 0).toLocaleString('en-US')));
      $('#careerStatBest').text(_mfBest);
      $('#careerStatMillionaires').text(stats.millionaires);
      $('#careerStatBestQ').text(stats.bestLevel > 0 ? ('Q' + stats.bestLevel) : '—');
    }

    if (!combined.length) {
      $tbody.append('<tr><td colspan="5" style="text-align:center;padding:16px;color:#94a3b8;">No stored games yet. Play now to save your record!</td></tr>');
      return;
    }

    combined.sort(function(a, b) {
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

    combined.slice(0, 20).forEach(function(g, idx) {
      var modeKey = g.mode || 'classic';
      var modeLabel = LB_MODE_LABELS[modeKey] || 'Classic';
      var prizeVal = Number(g.currentPrize) || 0;
      var resultStr = '';
      if (modeKey === 'tournament') {
        resultStr = (Number(g.score) || 0).toLocaleString('en-US') + ' pts';
      } else if (modeKey === 'rapidfire') {
        resultStr = (Number(g.score) || 0) + ' streak';
      } else {
        resultStr = (typeof window.formatMoneyForLanguage === 'function')
          ? window.formatMoneyForLanguage(prizeVal, undefined, { allowTopLabel: true })
          : (prizeVal >= 1000000 ? 'Pts 1 MILLION' : 'Pts ' + prizeVal.toLocaleString('en-US'));
      }
      var statusStr = prizeVal >= 1000000 ? '🏆' : (g.isWalkAway ? 'Walked' : (g.isGameOver ? (g.secondaryStat || 'Done') : 'Active'));
      var dateStr = g.updatedAt ? new Date(g.updatedAt).toLocaleDateString() : 'Today';
      var qNum = Number(g.currentQuestionIndex) || 1;

      $tbody.append(
        '<tr>' +
          '<td style="color:#94a3b8;font-weight:600;">' + (idx + 1) + '</td>' +
          '<td style="color:#7dd3fc;font-weight:700;font-size:11px;">' + escHtmlSafe(modeLabel) + '</td>' +
          '<td style="color:#fbbf24;font-weight:700;">' + escHtmlSafe(resultStr) + '</td>' +
          '<td style="color:#cbd5e1;">Q' + qNum + ' · ' + escHtmlSafe(statusStr) + '</td>' +
          '<td style="text-align:right;color:#94a3b8;font-size:11px;">' + escHtmlSafe(dateStr) + '</td>' +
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
        showToastNotification("✅ Signed in with Google! Group rankings & cloud sync active.");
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
      $('#userAuthBtn').html('<img src="' + safePhoto + '" class="user-avatar-mini" /> ' + safeName).attr('title', 'Click to view Rankings & Sign Out');
      $('#userStatusText').text('Cloud Saved ☁️');
      $('#userStatusBadge').addClass('synced');
    } else {
      $('#userAuthBtn').html('🔑 Sign In').attr('title', 'Sign in with Google to sync rankings & history');
      $('#userStatusText').text('Guest Mode');
      $('#userStatusBadge').removeClass('synced');
    }
  }

  $(document).ready(function() {
    renderHistoryTable([]);
    renderPersonalBestsGrid();
    renderLeaderboardTable();
    window.initFirebaseServices();
  });

})();
