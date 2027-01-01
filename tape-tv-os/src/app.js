/*
 * Tape TV OS — Philips TPM196E (Saphi OS) Client Engine
 * Transpiled via esbuild (--target=chrome53) for zero ES6+ compatibility traps.
 */
(function () {
  'use strict';

  // Ensure CE-HTML / Smart TV VK_* constants exist on window
  var VK = {
    RED: 403,
    GREEN: 404,
    YELLOW: 405,
    BLUE: 406,
    BACK_CE: 461,
    BACK_TIZEN: 10009,
    PLAY: 415,
    PAUSE: 19,
    PLAY_PAUSE: 179,
    STOP: 413,
    NEXT: 425,
    NEXT_ALT: 176,
    PREV: 424,
    PREV_ALT: 177,
    FF: 417,
    RW: 412
  };
  if (typeof window.VK_RED === 'undefined') window.VK_RED = VK.RED;
  if (typeof window.VK_GREEN === 'undefined') window.VK_GREEN = VK.GREEN;
  if (typeof window.VK_YELLOW === 'undefined') window.VK_YELLOW = VK.YELLOW;
  if (typeof window.VK_BLUE === 'undefined') window.VK_BLUE = VK.BLUE;
  if (typeof window.VK_BACK === 'undefined') window.VK_BACK = VK.BACK_CE;

  var THEMES = ['theme-obsidian', 'theme-sunset', 'theme-emerald', 'theme-royal'];
  var THEME_NAMES = {
    'theme-obsidian': 'Piyano Kristal',
    'theme-sunset': 'Gün Batımı 3D',
    'theme-emerald': 'Nehir Zümrüt',
    'theme-royal': 'Lavanta Gece'
  };

  var EQ_FREQS = [60, 250, 1000, 3500, 10000];
  var EQ_LABELS = ['60 Hz', '250 Hz', '1 kHz', '3.5 kHz', '10 kHz'];
  var EQ_NAMES = ['Derin Bas', 'Alt-Orta', 'Orta Gövde', 'Vokal Netlik', 'Kristal Tiz'];
  var EQ_PRESETS = {
    flat: { name: 'Düz (Flat)', gains: [0, 0, 0, 0, 0] },
    studio: { name: 'Stüdyo Referans', gains: [3, 1, 0, 2, 3] },
    bass: { name: 'Bas Güçlendirme', gains: [7, 4, 0, 1, 2] },
    vocal: { name: 'Berrak Vokal', gains: [-2, 1, 4, 5, 2] },
    cinema: { name: 'Sinema Gece', gains: [5, 2, -1, 3, 4] }
  };

  var RADIO_QUEUE = [
    { id: 'trtfm', kind: 'audio', title: 'TRT FM Canlı', artist: 'Türkçe Pop & Yol', streamUrl: 'https://radio-trtfm.live.trt.com.tr/master_720.m3u8', fallbackUrl: 'https://ice2.somafm.com/groovesalad-128-mp3', proxy: false },
    { id: 'groovesalad', kind: 'audio', title: 'SomaFM Groove Salad', artist: 'Ambient Chill & Downtempo', streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3', proxy: true },
    { id: 'nightride', kind: 'audio', title: 'Nightride FM Synthwave', artist: 'Gece Sürüşü & Retrowave', streamUrl: 'https://stream.nightride.fm/nightride.m4a', proxy: true },
    { id: 'swissjazz', kind: 'audio', title: 'Radio Swiss Jazz', artist: '24 Saat Kesintisiz Caz', streamUrl: 'https://stream.srg-ssr.ch/m/rsj/mp3_128', proxy: true },
    { id: 'secretagent', kind: 'audio', title: 'SomaFM Secret Agent', artist: 'Retro Lounge & Spy Jazz', streamUrl: 'https://ice2.somafm.com/secretagent-128-mp3', proxy: true },
    { id: 'lush', kind: 'audio', title: 'SomaFM Lush Vocals', artist: 'Elektronik & Akustik Vokal', streamUrl: 'https://ice2.somafm.com/lush-128-mp3', proxy: true },
    { id: 'defcon', kind: 'audio', title: 'SomaFM DEF CON Radio', artist: 'Elektronik & Techno', streamUrl: 'https://ice2.somafm.com/defcon-128-mp3', proxy: true },
    { id: 'chillsynth', kind: 'audio', title: 'ChillSynth FM', artist: 'Lo-Fi Synth & Otoyol', streamUrl: 'https://stream.nightride.fm/chillsynth.m4a', proxy: true },
    { id: 'trtradyo3', kind: 'audio', title: 'TRT Radyo 3', artist: 'Klasik, Caz & Dünya', streamUrl: 'https://radio-trtradyo3.live.trt.com.tr/master_720.m3u8', proxy: false },
    { id: 'trtturku', kind: 'audio', title: 'TRT Türkü', artist: 'Halk Müziği & Türküler', streamUrl: 'https://radio-trtturku.live.trt.com.tr/master_720.m3u8', proxy: false },
    { id: 'trtnagme', kind: 'audio', title: 'TRT Nağme', artist: 'Türk Sanat Müziği', streamUrl: 'https://radio-trtnagme.live.trt.com.tr/master_720.m3u8', proxy: false },
    { id: 'trthaber', kind: 'audio', title: 'TRT Radyo Haber', artist: 'Canlı Haber & Gündem', streamUrl: 'https://radio-trtradyohaber.live.trt.com.tr/master_720.m3u8', proxy: false }
  ];

  var YT_MUSIC_QUEUE = [
    { id: 'yt_lofi', kind: 'yt', videoId: 'jfKfPfyJRdk', title: 'Lofi Girl — Beats to Relax/Study', artist: 'YouTube Music Canlı Akış' },
    { id: 'yt_synth', kind: 'yt', videoId: '4xDzrJKXOOY', title: 'Synthwave Radio — ChillSynth / Retro', artist: 'Lofi Girl Synthwave' },
    { id: 'yt_jazz', kind: 'yt', videoId: 'Dx5qFachd3A', title: 'Relaxing Jazz Piano Radio', artist: 'Slow Jazz Café' },
    { id: 'yt_4k_ist', kind: 'yt', videoId: 'LXb3EKWsInQ', title: '4K HDR Doğa & Sinema Vitrini', artist: 'Ultra HD Ambient Cinema' },
    { id: 'yt_space', kind: 'yt', videoId: '21X5lGlDOfg', title: 'NASA ISS Dünya Canlı Yayını', artist: 'NASA Live Stream' },
    { id: 'yt_trt_world', kind: 'yt', videoId: 'CV5Fooi8YJA', title: 'TRT World HD Canlı Yayın', artist: 'Canlı Televizyon Yayını' }
  ];

  var DEFAULT_HUB_CARDS = [
    { id: 'hub_ytm', cat: 'music', glyph: '▶', color: '#E11D48', tag: 'SIRALI YTM', title: 'YouTube Music Sahne', sub: 'Sıralı 01→02 Kuyruk', desc: 'TapeQueueAuthority ile şarkı atlamayan deterministik YouTube Music ve video oynatıcısını doğrudan TV sahnesinde açar.', mode: 'internal-yt', target: 'yt_lofi' },
    { id: 'hub_radio', cat: 'music', glyph: '♫', color: '#0284C7', tag: '5-BANT DSP', title: 'Canlı Radyo Stüdyo', sub: 'TRT FM, Jazz & SomaFM', desc: '12 yerleşik yüksek kaliteli Türkçe ve dünya radyo kanalını 5-bant WebAudio Biquad ekolayzır üzerinden kesintisiz çalar.', mode: 'internal-radio', target: 'groovesalad' },
    { id: 'hub_yttv', cat: 'video', glyph: 'TV', color: '#DC2626', tag: '10-FOOT', title: 'YouTube TV Portalı', sub: 'Tam Ekran Kumanda Modu', desc: 'Philips kumanda yön tuşlarıyla tam uyumlu YouTube TV arayüzünü doğrudan açar.', mode: 'url', target: 'https://www.youtube.com/tv' },
    { id: 'hub_tabii', cat: 'video', glyph: '◈', color: '#059669', tag: 'CANLI TV', title: 'TRT & Tabii Canlı', sub: 'TRT 1, Spor & Belgesel', desc: 'TRT canlı yayınlarına ve Tabii içerik portalına tek tuşla doğrudan geçiş yapar.', mode: 'url', target: 'https://www.tabii.com/tr' },
    { id: 'hub_netflix', cat: 'video', glyph: 'N', color: '#B91C1C', tag: 'SİNEMA', title: 'Netflix Web', sub: 'Dizi & Film Vitrini', desc: 'Netflix içerik vitrinine doğrudan geçiş sağlar; geri tuşuyla yer iminden Tape TV OS ana ekranına dönebilirsiniz.', mode: 'url', target: 'https://www.netflix.com/browse' },
    { id: 'hub_prime', cat: 'video', glyph: 'P', color: '#0EA5E9', tag: '4K VİTRİN', title: 'Prime Video', sub: 'Amazon Sinema', desc: 'Amazon Prime Video web sinema portalını başlatır.', mode: 'url', target: 'https://www.primevideo.com' },
    { id: 'hub_somafm', cat: 'music', glyph: '≈', color: '#7C3AED', tag: 'LOUNGE', title: 'Nightride Synthwave', sub: 'Gece Ambiyans Akışı', desc: 'Gece salon aydınlatması ve OLED saat kipiyle uyumlu kesintisiz synthwave yayını.', mode: 'internal-radio', target: 'nightride' },
    { id: 'hub_jellyfin', cat: 'web', glyph: '❖', color: '#6366F1', tag: 'YEREL SUNUCU', title: 'Medya & Web Portalı', sub: 'Jellyfin / Plex / IPTV', desc: 'Ev ağınızdaki Jellyfin/Plex sunucusunu veya özel web adresinizi Hub yöneticisinden tanımlayarak açabilirsiniz.', mode: 'modal', target: 'hub' }
  ];

  var DEFAULT_DOCK_SLOTS = ['hub_ytm', 'hub_radio', 'hub_yttv', 'hub_tabii', null];

  // --- STATE ---
  var state = {
    pin: loadLocal('tape_tv_pin', '') || generate4DigitPin(),
    theme: loadLocal('tape_tv_theme', 'theme-obsidian'),
    hubFilter: 'all',
    hubPageOffset: 0,
    editMode: false,
    pendingDockAssignIndex: -1,
    cards: loadJsonLocal('tape_tv_cards', DEFAULT_HUB_CARDS),
    dock: loadJsonLocal('tape_tv_dock', DEFAULT_DOCK_SLOTS),
    customStreams: loadJsonLocal('tape_tv_streams', []),
    activeSourceType: 'radio', // 'radio' | 'yt' | 'android'
    queueIndex: 0,
    lastSkipMs: 0,
    lastPrevRewindMs: 0,
    playing: false,
    elapsedSec: 0,
    durationSec: 0,
    volumePct: 85,
    eqPreset: loadLocal('tape_tv_eq_preset', 'studio'),
    eqGains: loadJsonLocal('tape_tv_eq_gains', [3, 1, 0, 2, 3]),
    modalOpen: null, // null | 'island' | 'queue' | 'eq' | 'hub' | 'dockpick'
    queueModalTab: 'radio', // 'radio' | 'yt' | 'add'
    queueVirtualCursor: 0,
    ambientOpen: false,
    ytFullscreen: false,
    wsConnected: false,
    androidPaired: false,
    androidDeviceName: '',
    androidRemoteState: null,
    rttMs: 0,
    notifications: [
      { time: nowHm(), sender: 'Tape TV OS', text: 'Philips TPM196E Saphi donanım hızlandırma kipi aktif.' }
    ],
    focusedCard: DEFAULT_HUB_CARDS[0]
  };
  saveLocal('tape_tv_pin', state.pin);

  // --- DOM REFERENCES (Cached O(1) — zero repeated query storms) ---
  var el = {
    islandMain: document.getElementById('islandMain'),
    islandLed: document.getElementById('islandLed'),
    islandTicker: document.getElementById('islandTicker'),
    islandSyncBadge: document.getElementById('islandSyncBadge'),
    islandClock: document.getElementById('islandClock'),
    topPinLabel: document.getElementById('topPinLabel'),
    heroBadgeCat: document.getElementById('heroBadgeCat'),
    heroBadgeMode: document.getElementById('heroBadgeMode'),
    heroTitle: document.getElementById('heroTitle'),
    heroSub: document.getElementById('heroSub'),
    heroDesc: document.getElementById('heroDesc'),
    stageSourceLabel: document.getElementById('stageSourceLabel'),
    stageEqBadge: document.getElementById('stageEqBadge'),
    stageViewport: document.getElementById('stageViewport'),
    audioPosterBox: document.getElementById('audioPosterBox'),
    posterTitle: document.getElementById('posterTitle'),
    posterSub: document.getElementById('posterSub'),
    ytPlayerMount: document.getElementById('ytPlayerMount'),
    stageStatusHint: document.getElementById('stageStatusHint'),
    btnHubEditMode: document.getElementById('btnHubEditMode'),
    hubCardsRow: document.getElementById('hubCardsRow'),
    pbArt: document.getElementById('pbArt'),
    pbTitle: document.getElementById('pbTitle'),
    pbArtist: document.getElementById('pbArtist'),
    pbPlay: document.getElementById('pbPlay'),
    pbElapsed: document.getElementById('pbElapsed'),
    pbTotal: document.getElementById('pbTotal'),
    pbFill: document.getElementById('pbFill'),
    pbQueueBadge: document.getElementById('pbQueueBadge'),
    bottomDockBar: document.getElementById('bottomDockBar'),
    modalBackdrop: document.getElementById('tvModalBackdrop'),
    modalTitle: document.getElementById('modalTitle'),
    modalSub: document.getElementById('modalSub'),
    modalBody: document.getElementById('modalBody'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    ambientOverlay: document.getElementById('ambientOverlay'),
    ambientBox: document.getElementById('ambientBox'),
    ambientClock: document.getElementById('ambientClock'),
    ambientTrack: document.getElementById('ambientTrack'),
    audio: document.getElementById('tapeDirectAudio'),
    eqBars: [
      document.getElementById('eqBar0'),
      document.getElementById('eqBar1'),
      document.getElementById('eqBar2'),
      document.getElementById('eqBar3'),
      document.getElementById('eqBar4')
    ]
  };

  // --- LOCAL STORAGE HELPERS (Safe on locked Saphi storage) ---
  function loadLocal(k, fallback) {
    try {
      var v = window.localStorage.getItem(k);
      return v !== null && v !== '' ? v : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function saveLocal(k, v) {
    try { window.localStorage.setItem(k, String(v)); } catch (err) {}
  }
  function loadJsonLocal(k, fallback) {
    try {
      var raw = window.localStorage.getItem(k);
      if (!raw) return cloneSimple(fallback);
      var parsed = JSON.parse(raw);
      return parsed || cloneSimple(fallback);
    } catch (err) {
      return cloneSimple(fallback);
    }
  }
  function saveJsonLocal(k, obj) {
    try { window.localStorage.setItem(k, JSON.stringify(obj)); } catch (err) {}
  }
  function cloneSimple(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  function generate4DigitPin() {
    var n = Math.floor(1000 + Math.random() * 9000);
    return String(n);
  }
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function twoDigits(n) {
    return n < 10 ? '0' + n : String(n);
  }
  function nowHm() {
    var d = new Date();
    return twoDigits(d.getHours()) + ':' + twoDigits(d.getMinutes());
  }
  function formatTimeSec(sec) {
    if (!sec || sec < 0 || !isFinite(sec)) return '0:00';
    var s = Math.floor(sec);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + twoDigits(r);
  }

  // --- WEBAUDIO 5-BAND BIQUAD EQUALIZER ENGINE ---
  var audioEngine = {
    ctx: null,
    sourceAttached: false,
    filters: [],
    preamp: null,
    failed: false,
    ensure: function () {
      if (this.failed || this.sourceAttached) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !el.audio) {
        this.failed = true;
        return;
      }
      try {
        if (!this.ctx) this.ctx = new AC();
        if (this.ctx.state === 'suspended' && this.ctx.resume) {
          this.ctx.resume();
        }
        var src = this.ctx.createMediaElementSource(el.audio);
        var pre = this.ctx.createGain();
        pre.gain.value = 0.96;
        var prevNode = pre;
        src.connect(pre);
        this.filters = [];
        for (var i = 0; i < EQ_FREQS.length; i++) {
          var f = this.ctx.createBiquadFilter();
          f.type = i === 0 ? 'lowshelf' : (i === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking');
          f.frequency.value = EQ_FREQS[i];
          if (f.type === 'peaking') f.Q.value = 1.1;
          f.gain.value = state.eqGains[i] || 0;
          prevNode.connect(f);
          prevNode = f;
          this.filters.push(f);
        }
        prevNode.connect(this.ctx.destination);
        this.preamp = pre;
        this.sourceAttached = true;
      } catch (err) {
        // Fallback gracefully to direct HTML5 audio output if TV WebAudio rejects source binding
        this.failed = true;
      }
    },
    applyGains: function (gains) {
      for (var i = 0; i < 5; i++) {
        var g = Math.max(-12, Math.min(12, Math.round(Number(gains[i]) || 0)));
        state.eqGains[i] = g;
        if (this.filters[i]) {
          try { this.filters[i].gain.value = g; } catch (err) {}
        }
      }
      saveJsonLocal('tape_tv_eq_gains', state.eqGains);
      saveLocal('tape_tv_eq_preset', state.eqPreset);
      updateMiniEqBars();
      var pInfo = EQ_PRESETS[state.eqPreset];
      el.stageEqBadge.textContent = 'EQ: ' + (pInfo ? pInfo.name : 'Özel');
    }
  };

  function updateMiniEqBars() {
    for (var i = 0; i < 5; i++) {
      var b = el.eqBars[i];
      if (!b) continue;
      var norm = (state.eqGains[i] + 12) / 24; // 0..1
      var activeBoost = state.playing ? (0.45 + norm * 0.85) : (0.25 + norm * 0.45);
      b.style.transform = 'scaleY(' + activeBoost.toFixed(2) + ')';
    }
  }

  // --- TAPE QUEUE AUTHORITY (WEB EDITION — 400ms MUTEX & 4000ms PREVIOUS REWIND) ---
  function activeQueueList() {
    if (state.activeSourceType === 'yt') {
      var ytList = YT_MUSIC_QUEUE.slice();
      for (var i = 0; i < state.customStreams.length; i++) {
        if (state.customStreams[i].kind === 'yt') ytList.push(state.customStreams[i]);
      }
      return ytList;
    }
    var rList = RADIO_QUEUE.slice();
    for (var j = 0; j < state.customStreams.length; j++) {
      if (state.customStreams[j].kind === 'audio') rList.push(state.customStreams[j]);
    }
    return rList;
  }

  function currentQueueItem() {
    var list = activeQueueList();
    if (!list.length) return RADIO_QUEUE[0];
    if (state.queueIndex < 0 || state.queueIndex >= list.length) state.queueIndex = 0;
    return list[state.queueIndex];
  }

  function allowTransportDebounce() {
    var now = Date.now();
    if (now - state.lastSkipMs < 400) return false;
    state.lastSkipMs = now;
    return true;
  }

  function playCurrentItem() {
    var item = currentQueueItem();
    if (!item) return;
    if (item.kind === 'yt') {
      stopDirectAudio();
      mountYouTubeEmbed(item);
      state.playing = true;
      state.durationSec = 0;
      showToast('YouTube Sıralı Sahne: ' + item.title);
    } else {
      unmountYouTubeEmbed();
      startDirectAudio(item);
    }
    renderPlaybackBar();
    pushStateToServer();
  }

  function startDirectAudio(item) {
    if (!el.audio) return;
    audioEngine.ensure();
    if (audioEngine.ctx && audioEngine.ctx.state === 'suspended' && audioEngine.ctx.resume) {
      try { audioEngine.ctx.resume(); } catch (err) {}
    }
    var targetSrc = item.proxy
      ? ('/api/stream?url=' + encodeURIComponent(item.streamUrl))
      : item.streamUrl;
    el.audio.volume = Math.max(0.05, Math.min(1, state.volumePct / 100));
    if (el.audio.getAttribute('data-track-id') !== item.id) {
      el.audio.setAttribute('data-track-id', item.id);
      el.audio.src = targetSrc;
    }
    state.playing = true;
    el.stageStatusHint.textContent = item.title + ' bağlanıyor…';
    var playPromise = el.audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(function () {
        if (el.audio.getAttribute('data-track-id') !== item.id) return;
        state.playing = true;
        el.stageStatusHint.textContent = 'CANLI AKIŞ AKTİF · ' + item.title;
        renderPlaybackBar();
      }, function (err) {
        if ((err && err.name === 'AbortError') || el.audio.getAttribute('data-track-id') !== item.id) {
          return;
        }
        // Fallback to direct stream without proxy or vice-versa if needed
        if (item.fallbackUrl && el.audio.src.indexOf(encodeURIComponent(item.fallbackUrl)) === -1) {
          el.audio.src = '/api/stream?url=' + encodeURIComponent(item.fallbackUrl);
          try {
            var fbPlay = el.audio.play();
            if (fbPlay && typeof fbPlay.then === 'function') fbPlay.then(null, function () {});
          } catch (e2) {}
        } else {
          el.stageStatusHint.textContent = 'Hazır · TV kumandasından OK / ▶ ile sesi etkinleştirin';
        }
        renderPlaybackBar();
      });
    }
    renderPlaybackBar();
  }

  function stopDirectAudio() {
    if (!el.audio) return;
    try { el.audio.pause(); } catch (err) {}
  }

  function mountYouTubeEmbed(item) {
    el.audioPosterBox.style.display = 'none';
    el.ytPlayerMount.style.display = 'block';
    var vid = encodeURIComponent(item.videoId || 'jfKfPfyJRdk');
    var src = 'https://www.youtube-nocookie.com/embed/' + vid +
      '?autoplay=1&controls=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1';
    var existing = el.ytPlayerMount.querySelector('iframe');
    if (!existing || existing.getAttribute('data-vid') !== vid) {
      el.ytPlayerMount.innerHTML = '<iframe data-vid="' + vid + '" src="' + src +
        '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>';
    }
    el.stageSourceLabel.textContent = 'YOUTUBE HARDWARE EMBED · ' + twoDigits(state.queueIndex + 1);
    el.stageStatusHint.textContent = 'Sıralı Oynatılıyor: ' + item.title;
  }

  function unmountYouTubeEmbed() {
    if (el.ytPlayerMount.innerHTML !== '') {
      el.ytPlayerMount.innerHTML = '';
    }
    el.ytPlayerMount.style.display = 'none';
    el.audioPosterBox.style.display = 'flex';
    el.stageSourceLabel.textContent = 'CANLI SES & DSP SAHNESİ';
    if (state.ytFullscreen) toggleYtFullscreen(false);
  }

  function toggleYtFullscreen(forceState) {
    state.ytFullscreen = typeof forceState === 'boolean' ? forceState : !state.ytFullscreen;
    if (state.ytFullscreen) {
      el.stageViewport.style.position = 'fixed';
      el.stageViewport.style.top = '0';
      el.stageViewport.style.left = '0';
      el.stageViewport.style.width = '100vw';
      el.stageViewport.style.height = '100vh';
      el.stageViewport.style.zIndex = '55';
      el.stageViewport.style.borderRadius = '0';
      showToast('Tam Ekran Sahne · Çıkmak için Kumanda Geri (←) tuşuna basın');
    } else {
      el.stageViewport.style.position = 'relative';
      el.stageViewport.style.top = '';
      el.stageViewport.style.left = '';
      el.stageViewport.style.width = '100%';
      el.stageViewport.style.height = '22.8vh';
      el.stageViewport.style.zIndex = '';
      el.stageViewport.style.borderRadius = '1.4vh';
    }
  }

  function transportTogglePlay(explicitPlay) {
    if (state.androidPaired && state.activeSourceType === 'android') {
      sendAndroidRemoteCommand(explicitPlay === true ? 'play' : (explicitPlay === false ? 'pause' : 'play_pause'));
      return;
    }
    var shouldPlay = typeof explicitPlay === 'boolean' ? explicitPlay : !state.playing;
    if (shouldPlay) {
      playCurrentItem();
    } else {
      state.playing = false;
      if (state.activeSourceType === 'yt') {
        var ifr = el.ytPlayerMount.querySelector('iframe');
        if (ifr && ifr.contentWindow) {
          try {
            ifr.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*');
          } catch (err) {}
        }
      } else {
        stopDirectAudio();
      }
      el.stageStatusHint.textContent = 'Duraklatıldı';
      renderPlaybackBar();
      pushStateToServer();
    }
  }

  function transportStepNext() {
    if (!allowTransportDebounce()) return;
    if (state.androidPaired && state.activeSourceType === 'android') {
      sendAndroidRemoteCommand('next');
      return;
    }
    var list = activeQueueList();
    if (!list.length) return;
    state.queueIndex = (state.queueIndex + 1) % list.length;
    state.elapsedSec = 0;
    playCurrentItem();
    if (state.modalOpen === 'queue') renderModalContent();
  }

  function transportStepPrev() {
    if (!allowTransportDebounce()) return;
    if (state.androidPaired && state.activeSourceType === 'android') {
      sendAndroidRemoteCommand('prev');
      return;
    }
    var now = Date.now();
    // > 4000ms Automotive / TV Rewind Rule unless double-pressed within 1800ms
    if (state.elapsedSec > 4 && (now - state.lastPrevRewindMs) > 1800) {
      state.lastPrevRewindMs = now;
      seekBySeconds(-state.elapsedSec);
      showToast('Parça Başına Sarıldı (0:00)');
      return;
    }
    state.lastPrevRewindMs = 0;
    var list = activeQueueList();
    if (!list.length) return;
    state.queueIndex = (state.queueIndex - 1 + list.length) % list.length;
    state.elapsedSec = 0;
    playCurrentItem();
    if (state.modalOpen === 'queue') renderModalContent();
  }

  function seekBySeconds(deltaSec) {
    if (state.activeSourceType !== 'yt' && el.audio && el.audio.duration && isFinite(el.audio.duration)) {
      var nextT = Math.max(0, Math.min(el.audio.duration, (el.audio.currentTime || 0) + deltaSec));
      try { el.audio.currentTime = nextT; } catch (err) {}
      state.elapsedSec = nextT;
    } else {
      state.elapsedSec = Math.max(0, state.elapsedSec + deltaSec);
    }
    renderPlaybackBar();
  }

  function adjustVolume(delta) {
    state.volumePct = Math.max(0, Math.min(100, state.volumePct + delta));
    if (el.audio) {
      el.audio.volume = state.volumePct / 100;
    }
    if (state.androidPaired) {
      sendAndroidRemoteCommand('volume_delta', { delta: delta });
    }
    showToast('Ses Seviyesi: %' + state.volumePct);
  }

  if (el.audio) {
    el.audio.addEventListener('timeupdate', function () {
      state.elapsedSec = el.audio.currentTime || 0;
      state.durationSec = isFinite(el.audio.duration) ? (el.audio.duration || 0) : 0;
      renderScrubberOnly();
    });
    el.audio.addEventListener('ended', function () {
      // Deterministic sequential auto-advance
      var list = activeQueueList();
      if (list.length > 0) {
        state.queueIndex = (state.queueIndex + 1) % list.length;
        playCurrentItem();
      }
    });
  }

  // --- UI RENDERERS (LOW DOM RECYCLING) ---
  function applyTheme(themeClass) {
    if (THEMES.indexOf(themeClass) === -1) themeClass = THEMES[0];
    state.theme = themeClass;
    document.body.className = themeClass;
    saveLocal('tape_tv_theme', themeClass);
  }

  function showToast(msg) {
    el.islandTicker.textContent = msg;
  }

  function updateClock() {
    var hm = nowHm();
    el.islandClock.textContent = hm;
    if (state.ambientOpen) {
      el.ambientClock.textContent = hm;
    }
  }

  function filteredHubCards() {
    var out = [];
    for (var i = 0; i < state.cards.length; i++) {
      var c = state.cards[i];
      if (state.hubFilter === 'all' || c.cat === state.hubFilter) {
        out.push(c);
      }
    }
    return out;
  }

  function renderHubRow() {
    var list = filteredHubCards();
    var pageSize = 5;
    if (state.hubPageOffset >= list.length) state.hubPageOffset = 0;
    if (state.hubPageOffset < 0) state.hubPageOffset = 0;

    var tabs = document.querySelectorAll('[data-zone="hubtab"]');
    for (var t = 0; t < tabs.length; t++) {
      var act = tabs[t].getAttribute('data-action') || '';
      if (act.indexOf('filter-hub:') === 0) {
        var cat = act.split(':')[1];
        if (cat === state.hubFilter) tabs[t].classList.add('active');
        else tabs[t].classList.remove('active');
      }
    }
    el.btnHubEditMode.textContent = state.editMode ? '✓ Düzenlemeyi Bitir' : '✎ Düzenle / Sil';
    if (state.editMode) el.btnHubEditMode.classList.add('active');
    else el.btnHubEditMode.classList.remove('active');

    var html = '';
    var end = Math.min(list.length, state.hubPageOffset + pageSize);
    for (var i = state.hubPageOffset; i < end; i++) {
      var card = list[i];
      var badge = state.editMode ? '✕ SİL / TAŞI' : card.tag;
      html += '<div class="hub-card tv-item" tabindex="0" data-zone="hub" data-card-id="' + escHtml(card.id) + '" data-action="hub-card:' + escHtml(card.id) + '">' +
        '<div class="hub-icon-row">' +
          '<span class="hub-glyph" style="background-color:' + escHtml(card.color || '#0284C7') + '">' + escHtml(card.glyph || '◈') + '</span>' +
          '<span class="hub-tag">' + escHtml(badge) + '</span>' +
        '</div>' +
        '<div>' +
          '<div class="hub-card-title">' + escHtml(card.title) + '</div>' +
          '<div class="hub-card-sub">' + escHtml(card.sub) + '</div>' +
        '</div>' +
      '</div>';
    }

    // 6th Slot: Pager or "+ Yeni Portal / Akış Ekle"
    if (list.length > pageSize) {
      var nextPage = (state.hubPageOffset + pageSize) >= list.length ? 0 : (state.hubPageOffset + pageSize);
      html += '<div class="hub-card add-card tv-item" tabindex="0" data-zone="hub" data-action="hub-page:' + nextPage + '">' +
        '<div style="font-size:2.8vh;font-weight:900;color:#38BDF8">⇄</div>' +
        '<div class="hub-card-title" style="margin-top:0.6vh">Diğer Kartlar</div>' +
        '<div class="hub-card-sub">' + (state.hubPageOffset + 1) + '–' + end + ' / ' + list.length + ' · + Ekle</div>' +
      '</div>';
    } else {
      html += '<div class="hub-card add-card tv-item" tabindex="0" data-zone="hub" data-action="open-modal:hub">' +
        '<div style="font-size:3.1vh;font-weight:900;color:#38BDF8">+</div>' +
        '<div class="hub-card-title" style="margin-top:0.5vh">Portal / Akış Ekle</div>' +
        '<div class="hub-card-sub">Özel URL veya Radyo</div>' +
      '</div>';
    }

    el.hubCardsRow.innerHTML = html;
  }

  function renderBottomDock() {
    var html = '';
    for (var i = 0; i < 5; i++) {
      var cardId = state.dock[i];
      var card = findCardById(cardId);
      if (card) {
        var prefix = state.editMode ? '✕ ' : '';
        html += '<div class="dock-slot tv-item" tabindex="0" data-zone="dock" data-action="dock-slot:' + i + '">' +
          escHtml(prefix + card.glyph + ' ' + card.title) +
        '</div>';
      } else {
        // Deleted or empty slot ALWAYS renders a styled "+" restoration button!
        html += '<div class="dock-slot empty-plus tv-item" tabindex="0" data-zone="dock" data-action="dock-add:' + i + '">' +
          '+ Yuva Ekle' +
        '</div>';
      }
    }
    el.bottomDockBar.innerHTML = html;
  }

  function findCardById(id) {
    if (!id) return null;
    for (var i = 0; i < state.cards.length; i++) {
      if (state.cards[i].id === id) return state.cards[i];
    }
    return null;
  }

  function updateHeroFromCard(card) {
    if (!card) return;
    state.focusedCard = card;
    el.heroBadgeCat.textContent = card.tag || 'TAPE PORTAL';
    el.heroTitle.textContent = card.title;
    el.heroSub.textContent = card.sub;
    el.heroDesc.textContent = card.desc || card.sub;
  }

  function renderPlaybackBar() {
    var title, artist, badgeText, artGlyph;
    if (state.activeSourceType === 'android' && state.androidRemoteState) {
      var rs = state.androidRemoteState;
      title = rs.title || 'Android Teyp Tuş';
      artist = (rs.artist || 'Canlı Senkron') + ' · 📱 ' + (state.androidDeviceName || 'Teyp Bağlı');
      badgeText = '📱 Teyp Senkron';
      artGlyph = '📱';
      state.playing = !!rs.playing;
    } else {
      var item = currentQueueItem();
      var list = activeQueueList();
      title = item ? item.title : 'Tape Medya';
      artist = item ? item.artist : 'Hazır';
      badgeText = 'Sıralı · ' + twoDigits(state.queueIndex + 1) + '/' + twoDigits(list.length);
      artGlyph = state.activeSourceType === 'yt' ? '▶' : '♫';
      el.posterTitle.textContent = title;
      el.posterSub.textContent = artist + (state.playing ? ' · Çalıyor' : ' · Hazır');
    }
    el.pbArt.textContent = artGlyph;
    el.pbTitle.textContent = title;
    el.pbArtist.textContent = artist;
    el.pbPlay.textContent = state.playing ? '⏸ Duraklat' : '▶ Oynat';
    el.pbQueueBadge.textContent = badgeText;
    el.ambientTrack.textContent = (state.playing ? '♫ ' : '⏸ ') + title + ' — ' + artist;
    renderScrubberOnly();
    updateMiniEqBars();
  }

  function renderScrubberOnly() {
    el.pbElapsed.textContent = formatTimeSec(state.elapsedSec);
    if (state.durationSec > 0) {
      el.pbTotal.textContent = formatTimeSec(state.durationSec);
      var pct = Math.max(0, Math.min(100, (state.elapsedSec / state.durationSec) * 100));
      el.pbFill.style.width = pct.toFixed(1) + '%';
    } else {
      el.pbTotal.textContent = state.playing ? 'CANLI' : 'HAZIR';
      el.pbFill.style.width = state.playing ? '100%' : '18%';
    }
  }

  // --- RECYCLED MODAL RENDERER (<400 DOM NODES GUARANTEED) ---
  function openModal(kind) {
    if (!kind) return;
    if (!state.modalOpen) {
      focusEngine.savedOpener = focusEngine.current;
    }
    state.modalOpen = kind;
    if (kind === 'queue') {
      state.queueModalTab = state.activeSourceType === 'yt' ? 'yt' : 'radio';
      state.queueVirtualCursor = state.queueIndex;
    }
    el.modalBackdrop.classList.add('open');
    renderModalContent();
    var firstInModal = el.modalBody.querySelector('.tv-item') || el.modalCloseBtn;
    focusEngine.setFocus(firstInModal);
  }

  function closeModal() {
    if (!state.modalOpen) return;
    state.modalOpen = null;
    state.pendingDockAssignIndex = -1;
    el.modalBackdrop.classList.remove('open');
    el.modalBody.innerHTML = '';
    if (focusEngine.savedOpener && document.body.contains(focusEngine.savedOpener)) {
      focusEngine.setFocus(focusEngine.savedOpener);
    } else {
      focusEngine.focusFirstInZone('hub');
    }
  }

  function renderModalContent() {
    var kind = state.modalOpen;
    if (!kind) return;

    if (kind === 'island') {
      el.modalTitle.textContent = '🔴 Dinamik Ada & Sistem Bildirim Merkezi';
      el.modalSub.textContent = 'Philips TPM196E Bellek/DOM Durumu ve Canlı Android Teyp Bildirimleri';
      var domCount = document.getElementsByTagName('*').length;
      var nh = '<div style="display:flex;justify-content:space-between;margin-bottom:1.4vh">' +
        '<div class="top-chip">Aktif DOM: <b style="margin-left:6px;color:#22C55E">' + domCount + ' / 400 (Ultra Hafif)</b></div>' +
        '<div class="top-chip">Railway WSS: <b style="margin-left:6px;color:#00E5FF">' + (state.wsConnected ? ('Bağlı · ' + state.rttMs + ' ms') : 'Yerel Kip') + '</b></div>' +
        '<div class="tv-btn tv-item" tabindex="0" data-zone="modal" data-action="clear-notifs">Bildirimleri Temizle</div>' +
      '</div><div class="q-list">';
      var maxN = Math.min(state.notifications.length, 6);
      for (var i = 0; i < maxN; i++) {
        var n = state.notifications[i];
        nh += '<div class="q-row tv-item" tabindex="0" data-zone="modal" data-action="notif-toast:' + i + '">' +
          '<span class="q-num">' + escHtml(n.time) + '</span>' +
          '<div class="q-main"><div class="q-title">' + escHtml(n.sender) + '</div><div class="q-sub">' + escHtml(n.text) + '</div></div>' +
          '<span class="q-badge">BİLDİRİM</span></div>';
      }
      nh += '</div>';
      el.modalBody.innerHTML = nh;
      return;
    }

    if (kind === 'queue') {
      el.modalTitle.textContent = '🟢 TapeQueueAuthority — Sıralı Müzik, YouTube & Canlı Radyo';
      el.modalSub.textContent = 'Atlama yapmayan 01 → 02 → 03 sıralı çalma listesi (7 satırlık sanallaştırılmış DOM penceresi)';
      var tabHtml = '<div style="display:flex;margin-bottom:1.1vh">' +
        '<div class="tv-btn ' + (state.queueModalTab === 'radio' ? 'primary ' : '') + 'tv-item" tabindex="0" data-zone="modal" data-action="qtab:radio">📻 Canlı Radyolar (' + getRadioList().length + ')</div>' +
        '<div class="tv-btn ' + (state.queueModalTab === 'yt' ? 'primary ' : '') + 'tv-item" tabindex="0" data-zone="modal" data-action="qtab:yt">▶ YouTube Sıralı (' + getYtList().length + ')</div>' +
        '<div class="tv-btn ' + (state.queueModalTab === 'add' ? 'primary ' : '') + 'tv-item" tabindex="0" data-zone="modal" data-action="qtab:add">+ Özel Akış / YouTube Ekle</div>' +
      '</div>';

      if (state.queueModalTab === 'add') {
        el.modalBody.innerHTML = tabHtml +
          '<div class="pair-panel" style="width:100%">' +
            '<div class="q-title">Yeni YouTube Video ID veya Canlı Radyo (MP3/AAC/M3U8) Ekle</div>' +
            '<input id="inpStreamTitle" class="tv-input tv-item" tabindex="0" data-zone="modal" placeholder="Başlık (ör. Power FM veya Favori Konser)" value="">' +
            '<input id="inpStreamUrl" class="tv-input tv-item" tabindex="0" data-zone="modal" placeholder="YouTube URL/ID (ör. jfKfPfyJRdk) veya https://.../stream.mp3" value="">' +
            '<div style="margin-top:1.4vh;display:flex">' +
              '<div class="tv-btn primary tv-item" tabindex="0" data-zone="modal" data-action="save-custom-stream">✓ Kuyruğa Kaydet &amp; Oynat</div>' +
            '</div>' +
          '</div>';
        return;
      }

      var list = state.queueModalTab === 'yt' ? getYtList() : getRadioList();
      var isSameSource = (state.queueModalTab === 'yt' && state.activeSourceType === 'yt') ||
                         (state.queueModalTab === 'radio' && state.activeSourceType === 'radio');
      var winSize = 6;
      var total = list.length;
      if (state.queueVirtualCursor < 0) state.queueVirtualCursor = 0;
      if (state.queueVirtualCursor >= total) state.queueVirtualCursor = Math.max(0, total - 1);
      var startIdx = Math.max(0, Math.min(Math.max(0, total - winSize), state.queueVirtualCursor - 2));
      var endIdx = Math.min(total, startIdx + winSize);

      var qh = tabHtml + '<div class="q-list">';
      if (startIdx > 0) {
        qh += '<div class="tv-btn tv-item" style="height:4.4vh;margin-bottom:0.6vh" tabindex="0" data-zone="modal" data-action="qpage:' + Math.max(0, startIdx - winSize) + '">▲ Önceki Parçalar (' + twoDigits(1) + '–' + twoDigits(startIdx) + ')</div>';
      }
      for (var r = startIdx; r < endIdx; r++) {
        var it = list[r];
        var isPlayingThis = isSameSource && r === state.queueIndex;
        var isNextThis = isSameSource && total > 1 && r === ((state.queueIndex + 1) % total);
        var cls = 'q-row tv-item' + (isPlayingThis ? ' active-track' : (isNextThis ? ' next-track' : ''));
        var badge = isPlayingThis
          ? '<span class="q-badge">Şu An Çalıyor</span>'
          : (isNextThis ? '<span class="q-badge next">Sıradaki</span>' : '');
        qh += '<div class="' + cls + '" tabindex="0" data-zone="modal" data-qidx="' + r + '" data-action="play-qitem:' + state.queueModalTab + ':' + r + '">' +
          '<span class="q-num">' + twoDigits(r + 1) + '</span>' +
          '<div class="q-main"><div class="q-title">' + escHtml(it.title) + '</div><div class="q-sub">' + escHtml(it.artist) + '</div></div>' +
          badge +
        '</div>';
      }
      if (endIdx < total) {
        qh += '<div class="tv-btn tv-item" style="height:4.4vh" tabindex="0" data-zone="modal" data-action="qpage:' + endIdx + '">▼ Sonraki Parçalar (' + twoDigits(endIdx + 1) + '–' + twoDigits(total) + ')</div>';
      }
      qh += '</div>';
      el.modalBody.innerHTML = qh;
      return;
    }

    if (kind === 'eq') {
      el.modalTitle.textContent = '🟡 5-Bant WebAudio BiquadFilter Ekolayzır & DSP';
      el.modalSub.textContent = 'Kumanda Sol/Sağ ile frekans bandı seçin, Yukarı/Aşağı ile ±1 dB kazanç ayarlayın';
      var ph = '<div style="display:flex;margin-bottom:0.8vh">';
      var pKeys = ['flat', 'studio', 'bass', 'vocal', 'cinema'];
      for (var p = 0; p < pKeys.length; p++) {
        var pk = pKeys[p];
        ph += '<div class="tv-btn ' + (state.eqPreset === pk ? 'primary ' : '') + 'tv-item" tabindex="0" data-zone="modal" data-action="eq-preset:' + pk + '">' +
          escHtml(EQ_PRESETS[pk].name) + '</div>';
      }
      ph += '</div><div class="eq-bands-grid">';
      for (var b = 0; b < 5; b++) {
        var gain = state.eqGains[b] || 0;
        var fillPct = Math.round(((gain + 12) / 24) * 100);
        var sign = gain > 0 ? '+' : '';
        ph += '<div class="eq-band-col tv-item" tabindex="0" data-zone="modal" data-eq-band="' + b + '" data-action="eq-band-step:' + b + '">' +
          '<div class="eq-gain-val" id="eqGainLbl' + b + '">' + sign + gain + ' dB</div>' +
          '<div class="eq-meter-track"><div class="eq-meter-fill" id="eqMeterFill' + b + '" style="height:' + fillPct + '%"></div></div>' +
          '<div class="eq-freq-lbl">' + EQ_LABELS[b] + '</div>' +
          '<div class="eq-band-name">' + EQ_NAMES[b] + ' (▲/▼)</div>' +
        '</div>';
      }
      ph += '</div>';
      el.modalBody.innerHTML = ph;
      return;
    }

    if (kind === 'dockpick') {
      el.modalTitle.textContent = '+ Alt Dock Yuvasına Kısayol Ata';
      el.modalSub.textContent = 'Seçtiğiniz uygulama veya medya sahnesi alt çubuğa sabitlenir';
      var dh = '<div class="q-list">';
      var maxCards = Math.min(state.cards.length, 6);
      for (var c = 0; c < maxCards; c++) {
        var cd = state.cards[c];
        dh += '<div class="q-row tv-item" tabindex="0" data-zone="modal" data-action="assign-dock:' + escHtml(cd.id) + '">' +
          '<span class="q-num">' + escHtml(cd.glyph) + '</span>' +
          '<div class="q-main"><div class="q-title">' + escHtml(cd.title) + '</div><div class="q-sub">' + escHtml(cd.sub) + '</div></div>' +
          '<span class="q-badge">ATA</span></div>';
      }
      dh += '</div>';
      el.modalBody.innerHTML = dh;
      return;
    }

    // Default: 'hub' (App Hub Customizer + 4-Digit Android Tape Live Sync)
    el.modalTitle.textContent = '🔵 Hub Yöneticisi & Android Teyp Canlı Eşleştirme (WSS)';
    el.modalSub.textContent = 'Telefon veya araçtaki Teyp Tuş uygulamasından 4 haneli kodu girerek ya da QR okutarak anında bağlanın';
    var pairUrl = window.location.origin + '/pair/' + encodeURIComponent(state.pin);
    el.modalBody.innerHTML =
      '<div class="pair-grid">' +
        '<div class="pair-panel">' +
          '<div class="q-title">Android Teyp &amp; Telefon Eşleştirme Kodu</div>' +
          '<div class="q-sub" style="margin-top:0.3vh">Teyp Ayarlar OS → Web TV Bağlantısı bölümüne bu 4 haneyi girin:</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-top:0.8vh">' +
            '<div>' +
              '<div class="pin-digits">' + escHtml(state.pin) + '</div>' +
              '<div class="q-sub">' + (state.androidPaired ? ('✓ Bağlı Cihaz: ' + escHtml(state.androidDeviceName || 'Android Teyp')) : 'Durum: Eşleşme Bekleniyor (Bağımsız TV Aktif)') + '</div>' +
            '</div>' +
            '<img src="/api/qr.svg?text=' + encodeURIComponent(pairUrl) + '" alt="QR" style="width:13.5vh;height:13.5vh;border-radius:1vh;background:#fff;padding:0.6vh">' +
          '</div>' +
          '<div style="display:flex;margin-top:1.2vh">' +
            '<div class="tv-btn tv-item" tabindex="0" data-zone="modal" data-action="regen-pin">↻ Yeni Kod Üret</div>' +
            '<div class="tv-btn danger tv-item" tabindex="0" data-zone="modal" data-action="reset-profile">Varsayılanlara Dön</div>' +
          '</div>' +
        '</div>' +
        '<div class="pair-panel">' +
          '<div class="q-title">+ Ana Ekrana Özel Web Portalı / IPTV / Jellyfin Ekle</div>' +
          '<input id="inpHubTitle" class="tv-input tv-item" tabindex="0" data-zone="modal" placeholder="Kart Adı (ör. Jellyfin Sinema veya BluTV)" value="">' +
          '<input id="inpHubUrl" class="tv-input tv-item" tabindex="0" data-zone="modal" placeholder="https://... Web veya Akış Adresi" value="">' +
          '<div style="display:flex;margin-top:1.4vh">' +
            '<div class="tv-btn primary tv-item" tabindex="0" data-zone="modal" data-action="save-hub-card">+ Ana Ekrana Sabitle</div>' +
          '</div>' +
          '<div class="q-sub" style="margin-top:1.2vh">Kaydedilen tüm kartlar Railway /data/tape-tv kalıcı diskinde saklanır.</div>' +
        '</div>' +
      '</div>';
  }

  function getRadioList() {
    var r = RADIO_QUEUE.slice();
    for (var i = 0; i < state.customStreams.length; i++) {
      if (state.customStreams[i].kind === 'audio') r.push(state.customStreams[i]);
    }
    return r;
  }

  function getYtList() {
    var y = YT_MUSIC_QUEUE.slice();
    for (var i = 0; i < state.customStreams.length; i++) {
      if (state.customStreams[i].kind === 'yt') y.push(state.customStreams[i]);
    }
    return y;
  }

  // --- DETERMINISTIC SPATIAL & ZONE D-PAD FOCUS ENGINE (`TvFocusEngine`) ---
  var ZONE_ORDER = ['island', 'hero', 'hubtab', 'hub', 'player', 'dock'];

  var focusEngine = {
    current: null,
    savedOpener: null,
    inputEditActive: false,
    lastByZone: {},

    candidates: function (zoneFilter) {
      var selector = state.modalOpen
        ? '#tvModalBox .tv-item'
        : (zoneFilter ? ('#tvSafeViewport .tv-item[data-zone="' + zoneFilter + '"]') : '#tvSafeViewport .tv-item');
      var nodes = document.querySelectorAll(selector);
      var list = [];
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (n.offsetWidth > 0 && n.offsetHeight > 0) list.push(n);
      }
      return list;
    },

    setFocus: function (target) {
      if (!target) return;
      if (this.current && this.current !== target) {
        this.current.classList.remove('tv-focused');
      }
      this.inputEditActive = false;
      this.current = target;
      target.classList.add('tv-focused');
      var z = target.getAttribute('data-zone');
      if (z && z !== 'modal') this.lastByZone[z] = target;
      try {
        if (target.tagName !== 'INPUT') target.focus();
      } catch (err) {}

      // Contextual live Hero update when focusing a Hub Card!
      var cardId = target.getAttribute('data-card-id');
      if (cardId) {
        var card = findCardById(cardId);
        if (card) updateHeroFromCard(card);
      }
    },

    focusFirstInZone: function (zone) {
      var remembered = this.lastByZone[zone];
      if (remembered && document.body.contains(remembered) && remembered.offsetWidth > 0) {
        this.setFocus(remembered);
        return true;
      }
      var list = this.candidates(zone);
      if (list.length) {
        this.setFocus(list[0]);
        return true;
      }
      return false;
    },

    move: function (dir) {
      if (!this.current || !document.body.contains(this.current) || this.current.offsetWidth === 0) {
        var initList = this.candidates(state.modalOpen ? 'modal' : 'hub');
        if (initList.length) this.setFocus(initList[0]);
        return;
      }

      // Special interactive controls on Left/Right or Up/Down
      var act = this.current.getAttribute('data-action') || '';
      if (act === 'media-scrub' && (dir === 'left' || dir === 'right')) {
        seekBySeconds(dir === 'right' ? 10 : -10);
        return;
      }
      if (this.current.hasAttribute('data-eq-band') && (dir === 'up' || dir === 'down')) {
        var bandIdx = parseInt(this.current.getAttribute('data-eq-band'), 10);
        if (dir === 'up' && state.eqGains[bandIdx] >= 12) {
          // Allow moving up to preset buttons row when at top or via normal spatial check if desired
        }
        stepEqBand(bandIdx, dir === 'up' ? 1 : -1);
        return;
      }

      var curZone = state.modalOpen ? 'modal' : (this.current.getAttribute('data-zone') || 'hub');
      var sameZoneItems = this.candidates(state.modalOpen ? null : curZone);
      var bestInZone = findDirectionalNeighbor(this.current, sameZoneItems, dir);
      if (bestInZone) {
        this.setFocus(bestInZone);
        return;
      }

      // Inside Queue Modal: virtualized seamless scrolling on Up/Down at window edges!
      if (state.modalOpen === 'queue' && this.current.hasAttribute('data-qidx') && (dir === 'up' || dir === 'down')) {
        var qIdx = parseInt(this.current.getAttribute('data-qidx'), 10);
        var qTotal = (state.queueModalTab === 'yt' ? getYtList() : getRadioList()).length;
        var nextQIdx = dir === 'down' ? (qIdx + 1) : (qIdx - 1);
        if (nextQIdx >= 0 && nextQIdx < qTotal) {
          state.queueVirtualCursor = nextQIdx;
          renderModalContent();
          var targetRow = el.modalBody.querySelector('[data-qidx="' + nextQIdx + '"]');
          if (targetRow) {
            this.setFocus(targetRow);
            return;
          }
        }
      }

      if (state.modalOpen) {
        // Never allow focus to escape behind an open modal!
        var allModalItems = this.candidates(null);
        var fallbackModal = findDirectionalNeighbor(this.current, allModalItems, dir);
        if (fallbackModal) this.setFocus(fallbackModal);
        return;
      }

      // Cross-zone vertical transition on Main Dashboard
      if (dir === 'up' || dir === 'down') {
        var zPos = ZONE_ORDER.indexOf(curZone);
        var step = dir === 'down' ? 1 : -1;
        for (var nextZ = zPos + step; nextZ >= 0 && nextZ < ZONE_ORDER.length; nextZ += step) {
          var zoneItems = this.candidates(ZONE_ORDER[nextZ]);
          if (zoneItems.length) {
            var nearest = findClosestHorizontally(this.current, zoneItems);
            this.setFocus(nearest || zoneItems[0]);
            return;
          }
        }
      }
    },

    activate: function () {
      if (!this.current) return;
      if (this.current.tagName === 'INPUT') {
        this.inputEditActive = true;
        try { this.current.focus(); } catch (err) {}
        return;
      }
      var action = this.current.getAttribute('data-action');
      if (action) executeAction(action);
    }
  };

  function findDirectionalNeighbor(originEl, list, dir) {
    var r0 = originEl.getBoundingClientRect();
    var cx = r0.left + r0.width / 2;
    var cy = r0.top + r0.height / 2;
    var best = null;
    var bestScore = Infinity;

    for (var i = 0; i < list.length; i++) {
      var cand = list[i];
      if (cand === originEl) continue;
      var r = cand.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - cx;
      var dy = (r.top + r.height / 2) - cy;
      var primary = dir === 'left' ? -dx : (dir === 'right' ? dx : (dir === 'up' ? -dy : dy));
      var ortho = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      if (primary <= 6) continue;
      if (!state.modalOpen && ortho > primary * 2.4 && ortho > 110) continue;
      var score = primary + ortho * 2.25;
      if (score < bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    return best;
  }

  function findClosestHorizontally(originEl, list) {
    var r0 = originEl.getBoundingClientRect();
    var cx = r0.left + r0.width / 2;
    var best = null;
    var bestDist = Infinity;
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      var d = Math.abs((r.left + r.width / 2) - cx);
      if (d < bestDist) {
        bestDist = d;
        best = list[i];
      }
    }
    return best;
  }

  // --- ACTION DISPATCHER ---
  function executeAction(action) {
    var parts = action.split(':');
    var cmd = parts[0];
    var arg1 = parts[1] || '';
    var arg2 = parts[2] || '';

    if (cmd === 'open-modal') {
      if (state.modalOpen === arg1) closeModal();
      else openModal(arg1);
      return;
    }
    if (cmd === 'close-modal') {
      closeModal();
      return;
    }
    if (cmd === 'cycle-theme') {
      var nextIdx = (THEMES.indexOf(state.theme) + 1) % THEMES.length;
      applyTheme(THEMES[nextIdx]);
      showToast('Tema Değiştirildi: ' + THEME_NAMES[state.theme]);
      persistProfile();
      return;
    }
    if (cmd === 'open-ambient') {
      openAmbient(true);
      return;
    }
    if (cmd === 'toggle-yt-fullscreen') {
      toggleYtFullscreen();
      return;
    }
    if (cmd === 'filter-hub') {
      state.hubFilter = arg1 || 'all';
      state.hubPageOffset = 0;
      renderHubRow();
      return;
    }
    if (cmd === 'hub-page') {
      state.hubPageOffset = parseInt(arg1, 10) || 0;
      renderHubRow();
      focusEngine.focusFirstInZone('hub');
      return;
    }
    if (cmd === 'toggle-edit-mode') {
      state.editMode = !state.editMode;
      renderHubRow();
      renderBottomDock();
      showToast(state.editMode
        ? 'Düzenleme Kipi: Silmek için kart üzerinde OK tuşuna basın'
        : 'Düzenleme Kipi Kapatıldı');
      return;
    }
    if (cmd === 'hub-card') {
      var card = findCardById(arg1);
      if (!card) return;
      if (state.editMode) {
        if (state.cards.length <= 2) {
          showToast('En az 2 ana kart kalmalıdır.');
          return;
        }
        var kept = [];
        for (var i = 0; i < state.cards.length; i++) {
          if (state.cards[i].id !== card.id) kept.push(state.cards[i]);
        }
        state.cards = kept;
        for (var d = 0; d < state.dock.length; d++) {
          if (state.dock[d] === card.id) state.dock[d] = null;
        }
        persistProfile();
        renderHubRow();
        renderBottomDock();
        focusEngine.focusFirstInZone('hub');
        showToast(card.title + ' kaldırıldı');
        return;
      }
      launchCard(card);
      return;
    }
    if (cmd === 'hero-primary') {
      launchCard(state.focusedCard || state.cards[0]);
      return;
    }
    if (cmd === 'hero-pin-dock') {
      var targetCard = state.focusedCard || state.cards[0];
      if (!targetCard) return;
      var placed = false;
      for (var s = 0; s < 5; s++) {
        if (!state.dock[s]) {
          state.dock[s] = targetCard.id;
          placed = true;
          break;
        }
      }
      if (!placed) state.dock[4] = targetCard.id;
      persistProfile();
      renderBottomDock();
      showToast(targetCard.title + ' alt çubuğa sabitlendi');
      return;
    }
    if (cmd === 'dock-slot') {
      var slotIdx = parseInt(arg1, 10);
      if (state.editMode) {
        state.dock[slotIdx] = null;
        persistProfile();
        renderBottomDock();
        var plusBtn = el.bottomDockBar.querySelectorAll('.dock-slot')[slotIdx];
        if (plusBtn) focusEngine.setFocus(plusBtn);
        showToast('Dock yuvası boşaltıldı (+ Yuva Ekle aktif)');
        return;
      }
      var cObj = findCardById(state.dock[slotIdx]);
      if (cObj) launchCard(cObj);
      return;
    }
    if (cmd === 'dock-add') {
      state.pendingDockAssignIndex = parseInt(arg1, 10);
      openModal('dockpick');
      return;
    }
    if (cmd === 'assign-dock') {
      if (state.pendingDockAssignIndex >= 0 && state.pendingDockAssignIndex < 5) {
        state.dock[state.pendingDockAssignIndex] = arg1;
        persistProfile();
        renderBottomDock();
      }
      closeModal();
      showToast('Kısayol alt dock yuvasına atandı');
      return;
    }
    if (cmd === 'media-toggle') {
      transportTogglePlay();
      return;
    }
    if (cmd === 'media-next') {
      transportStepNext();
      return;
    }
    if (cmd === 'media-prev') {
      transportStepPrev();
      return;
    }
    if (cmd === 'media-scrub') {
      seekBySeconds(10);
      return;
    }
    if (cmd === 'vol-up') {
      adjustVolume(5);
      return;
    }
    if (cmd === 'vol-down') {
      adjustVolume(-5);
      return;
    }
    if (cmd === 'qtab') {
      state.queueModalTab = arg1;
      state.queueVirtualCursor = 0;
      renderModalContent();
      var qFirst = el.modalBody.querySelector('.tv-item');
      if (qFirst) focusEngine.setFocus(qFirst);
      return;
    }
    if (cmd === 'qpage') {
      state.queueVirtualCursor = parseInt(arg1, 10) || 0;
      renderModalContent();
      var qRow = el.modalBody.querySelector('.q-row.tv-item') || el.modalBody.querySelector('.tv-item');
      if (qRow) focusEngine.setFocus(qRow);
      return;
    }
    if (cmd === 'play-qitem') {
      state.activeSourceType = arg1 === 'yt' ? 'yt' : 'radio';
      state.queueIndex = parseInt(arg2, 10) || 0;
      state.elapsedSec = 0;
      playCurrentItem();
      renderModalContent();
      var activeRow = el.modalBody.querySelector('[data-qidx="' + state.queueIndex + '"]');
      if (activeRow) focusEngine.setFocus(activeRow);
      return;
    }
    if (cmd === 'save-custom-stream') {
      var tInp = document.getElementById('inpStreamTitle');
      var uInp = document.getElementById('inpStreamUrl');
      var titleVal = tInp ? tInp.value.trim() : '';
      var urlVal = uInp ? uInp.value.trim() : '';
      if (!urlVal) {
        showToast('Lütfen geçerli bir URL veya YouTube ID girin');
        return;
      }
      var ytMatch = /(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/.exec(urlVal);
      var isBareYtId = /^[A-Za-z0-9_-]{11}$/.test(urlVal);
      if (ytMatch || isBareYtId) {
        var vid = ytMatch ? ytMatch[1] : urlVal;
        state.customStreams.push({
          id: 'cust_yt_' + Date.now(),
          kind: 'yt',
          videoId: vid,
          title: titleVal || ('Özel YouTube (' + vid + ')'),
          artist: 'Kullanıcı Sıralı Kuyruk'
        });
        state.activeSourceType = 'yt';
        state.queueIndex = getYtList().length - 1;
      } else {
        state.customStreams.push({
          id: 'cust_aud_' + Date.now(),
          kind: 'audio',
          streamUrl: urlVal,
          proxy: urlVal.indexOf('.m3u8') === -1,
          title: titleVal || 'Özel Radyo Akışı',
          artist: 'Doğrudan Ses Akışı'
        });
        state.activeSourceType = 'radio';
        state.queueIndex = getRadioList().length - 1;
      }
      persistProfile();
      playCurrentItem();
      state.queueModalTab = state.activeSourceType;
      renderModalContent();
      return;
    }
    if (cmd === 'eq-preset') {
      if (EQ_PRESETS[arg1]) {
        state.eqPreset = arg1;
        audioEngine.applyGains(EQ_PRESETS[arg1].gains);
        renderModalContent();
        if (state.androidPaired) sendAndroidRemoteCommand('eq_preset', { preset: arg1, gains: state.eqGains });
        pushStateToServer();
      }
      return;
    }
    if (cmd === 'eq-band-step') {
      stepEqBand(parseInt(arg1, 10) || 0, 2);
      return;
    }
    if (cmd === 'save-hub-card') {
      var hTitle = document.getElementById('inpHubTitle');
      var hUrl = document.getElementById('inpHubUrl');
      var nameStr = hTitle ? hTitle.value.trim() : '';
      var linkStr = hUrl ? hUrl.value.trim() : '';
      if (!linkStr) return;
      if (linkStr.indexOf('http') !== 0) linkStr = 'https://' + linkStr;
      var newCard = {
        id: 'custom_' + Date.now(),
        cat: 'web',
        glyph: '★',
        color: '#0284C7',
        tag: 'ÖZEL PORTAL',
        title: nameStr || 'Özel TV Portalı',
        sub: linkStr.replace(/^https?:\/\//, '').slice(0, 28),
        desc: 'Kullanıcı tarafından eklenen özel TV web portalı: ' + linkStr,
        mode: 'url',
        target: linkStr
      };
      state.cards.unshift(newCard);
      persistProfile();
      renderHubRow();
      closeModal();
      showToast(newCard.title + ' ana ekrana eklendi');
      return;
    }
    if (cmd === 'regen-pin') {
      state.pin = generate4DigitPin();
      saveLocal('tape_tv_pin', state.pin);
      el.topPinLabel.textContent = state.pin;
      state.androidPaired = false;
      connectSyncWebSocket();
      renderModalContent();
      return;
    }
    if (cmd === 'reset-profile') {
      state.cards = cloneSimple(DEFAULT_HUB_CARDS);
      state.dock = cloneSimple(DEFAULT_DOCK_SLOTS);
      state.customStreams = [];
      persistProfile();
      renderHubRow();
      renderBottomDock();
      closeModal();
      showToast('Ana ekran ve dock varsayılan düzene sıfırlandı');
      return;
    }
    if (cmd === 'clear-notifs') {
      state.notifications = [{ time: nowHm(), sender: 'Tape TV OS', text: 'Bildirim geçmişi temizlendi.' }];
      renderModalContent();
      return;
    }
    if (cmd === 'notif-toast') {
      var nf = state.notifications[parseInt(arg1, 10) || 0];
      if (nf) showToast(nf.sender + ': ' + nf.text);
      closeModal();
    }
  }

  function stepEqBand(bandIdx, delta) {
    if (bandIdx < 0 || bandIdx >= 5) return;
    var nextVal = state.eqGains[bandIdx] + delta;
    if (nextVal > 12) nextVal = delta === 2 ? -12 : 12;
    if (nextVal < -12) nextVal = -12;
    var copy = state.eqGains.slice();
    copy[bandIdx] = nextVal;
    state.eqPreset = 'custom';
    audioEngine.applyGains(copy);
    var lbl = document.getElementById('eqGainLbl' + bandIdx);
    var fill = document.getElementById('eqMeterFill' + bandIdx);
    if (lbl) lbl.textContent = (nextVal > 0 ? '+' : '') + nextVal + ' dB';
    if (fill) fill.style.height = Math.round(((nextVal + 12) / 24) * 100) + '%';
    if (state.androidPaired) sendAndroidRemoteCommand('eq_preset', { preset: 'custom', gains: state.eqGains });
    pushStateToServer();
  }

  function launchCard(card) {
    if (!card) return;
    updateHeroFromCard(card);
    if (card.mode === 'internal-yt') {
      state.activeSourceType = 'yt';
      var yList = getYtList();
      for (var i = 0; i < yList.length; i++) {
        if (yList[i].id === card.target) { state.queueIndex = i; break; }
      }
      playCurrentItem();
      return;
    }
    if (card.mode === 'internal-radio') {
      state.activeSourceType = 'radio';
      var rList = getRadioList();
      for (var j = 0; j < rList.length; j++) {
        if (rList[j].id === card.target) { state.queueIndex = j; break; }
      }
      playCurrentItem();
      return;
    }
    if (card.mode === 'modal') {
      openModal(card.target || 'hub');
      return;
    }
    if (card.mode === 'url' && card.target) {
      showToast(card.title + ' açılıyor…');
      window.location.href = card.target;
    }
  }

  function openAmbient(open) {
    state.ambientOpen = !!open;
    if (state.ambientOpen) {
      updateClock();
      el.ambientOverlay.classList.add('open');
    } else {
      el.ambientOverlay.classList.remove('open');
    }
  }

  // --- REMOTE CONTROL KEYBOARD / CE-HTML INTERCEPTOR ---
  function mapRemoteKey(e) {
    var kc = e.keyCode || e.which || 0;
    var key = e.key || '';
    var code = e.code || '';

    if (kc === VK.RED || key === 'ColorF0Red') return 'RED';
    if (kc === VK.GREEN || key === 'ColorF1Green') return 'GREEN';
    if (kc === VK.YELLOW || key === 'ColorF2Yellow') return 'YELLOW';
    if (kc === VK.BLUE || key === 'ColorF3Blue') return 'BLUE';

    if (kc === 38 || key === 'ArrowUp' || key === 'Up') return 'UP';
    if (kc === 40 || key === 'ArrowDown' || key === 'Down') return 'DOWN';
    if (kc === 37 || key === 'ArrowLeft' || key === 'Left') return 'LEFT';
    if (kc === 39 || key === 'ArrowRight' || key === 'Right') return 'RIGHT';
    if (kc === 13 || key === 'Enter' || code === 'NumpadEnter') return 'OK';

    if (kc === 27 || kc === VK.BACK_CE || kc === VK.BACK_TIZEN || kc === 8 ||
        key === 'Escape' || key === 'Backspace' || key === 'XF86Back' ||
        key === 'GoBack' || key === 'BrowserBack') {
      return 'BACK';
    }

    if (kc === VK.PLAY_PAUSE || key === 'MediaPlayPause') return 'PLAY_PAUSE';
    if (kc === VK.PLAY || key === 'MediaPlay') return 'PLAY';
    if (kc === VK.PAUSE || key === 'MediaPause') return 'PAUSE';
    if (kc === VK.STOP || key === 'MediaStop') return 'STOP';
    if (kc === VK.NEXT || kc === VK.NEXT_ALT || key === 'MediaTrackNext') return 'NEXT';
    if (kc === VK.PREV || kc === VK.PREV_ALT || key === 'MediaTrackPrevious') return 'PREV';
    if (kc === VK.FF || key === 'MediaFastForward') return 'FF';
    if (kc === VK.RW || key === 'MediaRewind') return 'RW';

    return null;
  }

  function handleKeyDown(e) {
    if (state.ambientOpen) {
      openAmbient(false);
      e.preventDefault();
      return;
    }

    var mapped = mapRemoteKey(e);
    if (!mapped) return;

    // Allow typing & Backspace inside active text input while letting Escape/461/Up/Down exit input cleanly
    if (focusEngine.inputEditActive && focusEngine.current && focusEngine.current.tagName === 'INPUT') {
      if ((e.keyCode === 8 || e.key === 'Backspace') && mapped === 'BACK') {
        return; // Let Backspace delete character inside input
      }
      if (mapped === 'LEFT' || mapped === 'RIGHT') {
        return; // Let caret move inside input
      }
      if (mapped === 'BACK' || mapped === 'UP' || mapped === 'DOWN' || mapped === 'OK') {
        focusEngine.inputEditActive = false;
        try { focusEngine.current.blur(); } catch (err) {}
        if (mapped === 'UP' || mapped === 'DOWN') {
          e.preventDefault();
          focusEngine.move(mapped.toLowerCase());
        } else {
          e.preventDefault();
        }
        return;
      }
    }

    e.preventDefault();
    e.stopPropagation();

    if (mapped === 'RED') {
      if (state.modalOpen === 'island') closeModal(); else openModal('island');
      return;
    }
    if (mapped === 'GREEN') {
      if (state.modalOpen === 'queue') closeModal(); else openModal('queue');
      return;
    }
    if (mapped === 'YELLOW') {
      if (state.modalOpen === 'eq') closeModal(); else openModal('eq');
      return;
    }
    if (mapped === 'BLUE') {
      if (state.modalOpen === 'hub') closeModal(); else openModal('hub');
      return;
    }

    if (mapped === 'PLAY_PAUSE') { transportTogglePlay(); return; }
    if (mapped === 'PLAY') { transportTogglePlay(true); return; }
    if (mapped === 'PAUSE' || mapped === 'STOP') { transportTogglePlay(false); return; }
    if (mapped === 'NEXT') { transportStepNext(); return; }
    if (mapped === 'PREV') { transportStepPrev(); return; }
    if (mapped === 'FF') { seekBySeconds(10); return; }
    if (mapped === 'RW') { seekBySeconds(-10); return; }

    if (mapped === 'BACK') {
      if (state.modalOpen) {
        closeModal();
      } else if (state.ytFullscreen) {
        toggleYtFullscreen(false);
      } else if (state.editMode) {
        state.editMode = false;
        renderHubRow();
        renderBottomDock();
        showToast('Düzenleme kipi kapatıldı');
      }
      return;
    }

    if (mapped === 'OK') {
      focusEngine.activate();
      return;
    }

    if (mapped === 'UP' || mapped === 'DOWN' || mapped === 'LEFT' || mapped === 'RIGHT') {
      focusEngine.move(mapped.toLowerCase());
    }
  }

  document.addEventListener('keydown', handleKeyDown, true);

  // Pointer / Air-Mouse click delegation (single listener — zero per-node listener leaks!)
  document.addEventListener('click', function (e) {
    if (state.ambientOpen) {
      openAmbient(false);
      return;
    }
    var target = e.target;
    while (target && target !== document.body) {
      if (target.classList && target.classList.contains('tv-item')) {
        focusEngine.setFocus(target);
        focusEngine.activate();
        return;
      }
      target = target.parentNode;
    }
  }, false);

  // --- RAILWAY PERSISTENCE & REAL-TIME WSS ANDROID SYNC ---
  var ws = null;
  var wsReconnectTimer = null;
  var lastPingSentMs = 0;

  function persistProfile() {
    saveJsonLocal('tape_tv_cards', state.cards);
    saveJsonLocal('tape_tv_dock', state.dock);
    saveJsonLocal('tape_tv_streams', state.customStreams);
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/profile', true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(JSON.stringify({
        pin: state.pin,
        theme: state.theme,
        cards: state.cards,
        dock: state.dock,
        customStreams: state.customStreams,
        eqPreset: state.eqPreset,
        eqGains: state.eqGains
      }));
    } catch (err) {}
  }

  function fetchPersistedProfile() {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', '/api/profile?pin=' + encodeURIComponent(state.pin), true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
          try {
            var data = JSON.parse(xhr.responseText);
            if (data && data.profile) {
              var p = data.profile;
              if (p.cards && p.cards.length) state.cards = p.cards;
              if (p.dock && p.dock.length === 5) state.dock = p.dock;
              if (p.customStreams) state.customStreams = p.customStreams;
              if (p.theme) applyTheme(p.theme);
              if (p.eqGains && p.eqGains.length === 5) {
                state.eqPreset = p.eqPreset || 'custom';
                audioEngine.applyGains(p.eqGains);
              }
              renderHubRow();
              renderBottomDock();
            }
          } catch (e2) {}
        }
      };
      xhr.send();
    } catch (err) {}
  }

  function buildTvLiveStatePayload() {
    var item = currentQueueItem();
    return {
      pin: state.pin,
      sourceType: state.activeSourceType,
      title: item ? item.title : '',
      artist: item ? item.artist : '',
      playing: state.playing,
      queueIndex: state.queueIndex,
      eqPreset: state.eqPreset,
      eqGains: state.eqGains,
      volumePct: state.volumePct
    };
  }

  function pushStateToServer() {
    var payload = buildTvLiveStatePayload();
    if (ws && ws.readyState === 1) {
      try {
        ws.send(JSON.stringify({ type: 'tv_state', pin: state.pin, state: payload }));
        return;
      } catch (err) {}
    }
  }

  function sendAndroidRemoteCommand(command, extra) {
    var msg = { type: 'tv_command', pin: state.pin, command: command, extra: extra || {} };
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify(msg)); return; } catch (err) {}
    }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/control', true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(JSON.stringify(msg));
    } catch (e2) {}
  }

  function connectSyncWebSocket() {
    if (!window.WebSocket) return;
    if (ws) {
      try { ws.onclose = null; ws.close(); } catch (err) {}
      ws = null;
    }
    var proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    var url = proto + '//' + window.location.host + '/ws/tv?pin=' + encodeURIComponent(state.pin) + '&role=tv';
    try {
      ws = new window.WebSocket(url);
      ws.onopen = function () {
        state.wsConnected = true;
        el.islandLed.className = 'island-led';
        updateSyncBadge();
        lastPingSentMs = Date.now();
        try { ws.send(JSON.stringify({ type: 'ping', ts: lastPingSentMs })); } catch (e1) {}
        pushStateToServer();
      };
      ws.onmessage = function (ev) {
        try {
          var msg = JSON.parse(ev.data);
          handleIncomingWsMessage(msg);
        } catch (err) {}
      };
      ws.onclose = function () {
        state.wsConnected = false;
        el.islandLed.className = 'island-led warn';
        updateSyncBadge();
        clearTimeout(wsReconnectTimer);
        wsReconnectTimer = setTimeout(connectSyncWebSocket, 5000);
      };
    } catch (err) {}
  }

  function handleIncomingWsMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === 'pong') {
      state.rttMs = Math.max(1, Date.now() - (msg.ts || lastPingSentMs));
      updateSyncBadge();
      return;
    }
    if (msg.type === 'peer_status') {
      state.androidPaired = !!msg.androidOnline;
      if (msg.deviceName) state.androidDeviceName = msg.deviceName;
      updateSyncBadge();
      if (state.modalOpen === 'hub') renderModalContent();
      return;
    }
    if (msg.type === 'android_state' && msg.state) {
      state.androidPaired = true;
      state.androidDeviceName = msg.state.deviceName || 'Teyp Tuş Android';
      state.androidRemoteState = msg.state;
      if (!state.playing && msg.state.title) {
        state.activeSourceType = 'android';
        renderPlaybackBar();
      }
      if (msg.state.eqGains && msg.state.eqGains.length === 5) {
        state.eqPreset = msg.state.eqPreset || 'custom';
        audioEngine.applyGains(msg.state.eqGains);
      }
      updateSyncBadge();
      return;
    }
    if (msg.type === 'notification' && msg.notification) {
      var nf = {
        time: nowHm(),
        sender: msg.notification.sender || 'Teyp Bildirim',
        text: msg.notification.text || ''
      };
      state.notifications.unshift(nf);
      if (state.notifications.length > 15) state.notifications.pop();
      showToast('💬 ' + nf.sender + ': ' + nf.text);
      if (state.modalOpen === 'island') renderModalContent();
      return;
    }
    if (msg.type === 'remote_control' && msg.command) {
      var c = msg.command;
      if (c === 'play_pause') transportTogglePlay();
      else if (c === 'play') transportTogglePlay(true);
      else if (c === 'pause') transportTogglePlay(false);
      else if (c === 'next') transportStepNext();
      else if (c === 'prev') transportStepPrev();
      else if (c === 'vol_up') adjustVolume(5);
      else if (c === 'vol_down') adjustVolume(-5);
      else if (c === 'eq_preset' && msg.extra && EQ_PRESETS[msg.extra.preset]) {
        state.eqPreset = msg.extra.preset;
        audioEngine.applyGains(EQ_PRESETS[msg.extra.preset].gains);
      } else if (c === 'open_url' && msg.extra && msg.extra.url) {
        var u = String(msg.extra.url).trim();
        var ytm = /(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/.exec(u);
        if (ytm || /^[A-Za-z0-9_-]{11}$/.test(u)) {
          var vid = ytm ? ytm[1] : u;
          state.customStreams.push({ id: 'beam_' + Date.now(), kind: 'yt', videoId: vid, title: msg.extra.title || 'Gönderilen YouTube', artist: 'Android Teyp Köprüsü' });
          state.activeSourceType = 'yt';
          state.queueIndex = getYtList().length - 1;
          playCurrentItem();
        } else if (u.indexOf('http') === 0) {
          window.location.href = u;
        }
      }
    }
  }

  function updateSyncBadge() {
    if (state.androidPaired) {
      el.islandSyncBadge.textContent = '📱 ' + (state.androidDeviceName || 'Teyp Bağlı');
    } else if (state.wsConnected) {
      el.islandSyncBadge.textContent = 'Bulut Hazır · ' + (state.rttMs ? (state.rttMs + 'ms') : 'WSS');
    } else {
      el.islandSyncBadge.textContent = 'Bağımsız TV';
    }
  }

  // Pooled single background timer (1 interval for clock + OLED burn-in drift + WS heartbeat)
  var ambientShiftStep = 0;
  setInterval(function () {
    updateClock();
    if (state.ambientOpen) {
      ambientShiftStep = (ambientShiftStep + 1) % 4;
      var dx = (ambientShiftStep === 1 ? 18 : (ambientShiftStep === 3 ? -18 : 0));
      var dy = (ambientShiftStep === 2 ? 12 : (ambientShiftStep === 0 ? -12 : 0));
      el.ambientBox.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
    }
    if (ws && ws.readyState === 1) {
      lastPingSentMs = Date.now();
      try { ws.send(JSON.stringify({ type: 'ping', ts: lastPingSentMs })); } catch (err) {}
    }
  }, 20000);

  // --- BOOTSTRAP ---
  applyTheme(state.theme);
  el.topPinLabel.textContent = state.pin;
  updateClock();
  audioEngine.applyGains(state.eqGains);
  renderHubRow();
  renderBottomDock();
  updateHeroFromCard(state.cards[0]);
  renderPlaybackBar();
  focusEngine.focusFirstInZone('hub');
  fetchPersistedProfile();
  connectSyncWebSocket();

  // Diagnostic & Headless Chrome Test Hook
  window.__TAPE_TV__ = {
    getState: function () { return state; },
    getFocusedAction: function () {
      return focusEngine.current ? (focusEngine.current.getAttribute('data-action') || focusEngine.current.id || focusEngine.current.tagName) : null;
    },
    getFocusedZone: function () {
      return focusEngine.current ? focusEngine.current.getAttribute('data-zone') : null;
    },
    countDomNodes: function () {
      return document.getElementsByTagName('*').length;
    },
    sendKey: function (keyCode, keyName) {
      var ev = new KeyboardEvent('keydown', {
        key: keyName || '',
        code: keyName || '',
        keyCode: keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true
      });
      Object.defineProperty(ev, 'keyCode', { get: function () { return keyCode; } });
      Object.defineProperty(ev, 'which', { get: function () { return keyCode; } });
      document.dispatchEvent(ev);
      return {
        modalOpen: state.modalOpen,
        ambientOpen: state.ambientOpen,
        focusedZone: this.getFocusedZone(),
        focusedAction: this.getFocusedAction(),
        playing: state.playing,
        queueIndex: state.queueIndex,
        eqPreset: state.eqPreset,
        eqGains: state.eqGains.slice(),
        domNodes: this.countDomNodes()
      };
    }
  };
})();
