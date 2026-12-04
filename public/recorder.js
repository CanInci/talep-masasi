// Sesli mesaj ve ekran kaydı: tarayıcıda kaydeder, dosya olarak talebe ekler.
// Kullanım: TMRecorder.mount(kapsayıcı, dosya => { ... })
(function () {
  var LIMITS = { audio: 120, screen: 60 }; // saniye
  function pickType(kind) {
    var list = kind === 'audio' ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    for (var i = 0; i < list.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    return '';
  }
  function fmt(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function mount(box, onFile) {
    if (!box) return;
    var canAudio = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    var canScreen = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder);
    if (!canAudio && !canScreen) return;
    box.innerHTML = '';
    var state = document.createElement('span'); state.className = 'rec-state';
    function btn(label, kind) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost small rec-btn'; b.textContent = label;
      b.addEventListener('click', function () { start(kind, b); });
      box.appendChild(b); return b;
    }
    var EN = document.documentElement.lang === 'en';
    var L = EN ? { audio: '🎤 Voice message', screen: '🖥️ Screen recording', stop: '⏹ Stop', rec: '● Recording ', added: ' recording added (', a: 'Voice', s: 'Screen', denied: 'Permission denied.', fail: 'Could not start recording.' }
      : { audio: '🎤 Sesli mesaj', screen: '🖥️ Ekran kaydı', stop: '⏹ Durdur', rec: '● Kayıt ', added: ' kaydı eklendi (', a: 'Ses', s: 'Ekran', denied: 'İzin verilmedi.', fail: 'Kayıt başlatılamadı.' };
    var audioBtn = canAudio ? btn(L.audio, 'audio') : null;
    var screenBtn = canScreen && !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? btn(L.screen, 'screen') : null;
    box.appendChild(state);
    var rec = null, timer = null, stream = null;

    function stopAll() {
      if (timer) clearInterval(timer);
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      timer = null; stream = null;
    }
    function start(kind, b) {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      var get = kind === 'audio'
        ? navigator.mediaDevices.getUserMedia({ audio: true })
        : navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 10 }, audio: false });
      get.then(function (s) {
        stream = s;
        var type = pickType(kind === 'audio' ? 'audio' : 'video');
        var opts = type ? { mimeType: type } : {};
        if (kind === 'screen') opts.videoBitsPerSecond = 1200000; else opts.audioBitsPerSecond = 64000;
        rec = new MediaRecorder(s, opts);
        var chunks = [], secs = 0, limit = LIMITS[kind];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          stopAll();
          b.textContent = kind === 'audio' ? L.audio : L.screen; b.classList.remove('recording');
          [audioBtn, screenBtn].forEach(function (x) { if (x) x.disabled = false; });
          if (!chunks.length) { state.textContent = ''; return; }
          var base = (rec.mimeType || type || (kind === 'audio' ? 'audio/webm' : 'video/webm')).split(';')[0];
          var ext = base.indexOf('mp4') >= 0 ? (kind === 'audio' ? 'm4a' : 'mp4') : base.indexOf('ogg') >= 0 ? 'ogg' : 'webm';
          var stamp = new Date().toLocaleString('tr-TR').replace(/[^\d]+/g, '-');
          var file = new File([new Blob(chunks, { type: base })], (kind === 'audio' ? 'sesli-mesaj-' : 'ekran-kaydi-') + stamp + '.' + ext, { type: base });
          state.textContent = '✓ ' + (kind === 'audio' ? L.a : L.s) + L.added + fmt(secs) + ')';
          onFile(file);
        };
        // Kullanıcı tarayıcıdan "Paylaşımı durdur" derse
        s.getVideoTracks().forEach(function (t) { t.onended = function () { if (rec.state === 'recording') rec.stop(); }; });
        rec.start(1000);
        b.classList.add('recording'); b.textContent = L.stop;
        [audioBtn, screenBtn].forEach(function (x) { if (x && x !== b) x.disabled = true; });
        state.textContent = L.rec + '0:00 / ' + fmt(limit);
        timer = setInterval(function () {
          secs++; state.textContent = L.rec + fmt(secs) + ' / ' + fmt(limit);
          if (secs >= limit && rec.state === 'recording') rec.stop();
        }, 1000);
      }).catch(function (err) {
        state.textContent = err && err.name === 'NotAllowedError' ? L.denied : L.fail;
      });
    }
  }
  window.TMRecorder = { mount: mount };
})();
