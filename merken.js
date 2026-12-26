(function () {
  var cleanup = function () {};
  var COLS = ['#e03c31', '#2f6fdf', '#2f9e4f', '#f2b01e'], FREQ = [261.6, 329.6, 392, 523.3];
  registerGame({
    id: 'merken', icon: '🎵', title: 'Merk-Reihenfolge', desc: 'Merke dir die Farbfolge und tippe sie nach.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'merken', rnd = function (k) { return Math.floor(Math.random() * k); };
      var seq = [], pos = 0, state = 'ready', tms = [], sound = store.get('merk_sound', true), ac = null, pads = [];
      el.innerHTML = '<div class="top"><div class="pts"><span data-len>0</span><small>Runde</small></div><div class="meta">Rekord: <span data-best></span></div></div>' +
        '<div class="sp4" data-pads></div><div class="msg" data-msg>Drücke «Start». Dann zeigt das Spiel eine Farbfolge, die du nachtippst.</div>' +
        '<div class="row"><button data-start>Start</button><button class="alt" data-snd></button></div>';
      var q = function (s) { return el.querySelector(s); }, padsEl = q('[data-pads]'), msg = q('[data-msg]'), startBtn = q('[data-start]');
      for (var i = 0; i < 4; i++) { var b = document.createElement('button'); b.className = 'mp'; b.style.background = COLS[i]; b.setAttribute('data-i', i); padsEl.appendChild(b); pads.push(b); }
      function later(fn, ms) { tms.push(setTimeout(fn, ms)); }
      function beep(i, dur) {
        if (!sound) return;
        try {
          ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain();
          o.frequency.value = FREQ[i]; g.gain.value = 0.15; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur / 1000);
        } catch (e) {}
      }
      function light(i, dur) { pads[i].classList.add('on'); beep(i, dur); later(function () { pads[i].classList.remove('on'); }, dur); }
      function upd() { q('[data-len]').textContent = seq.length; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0)); q('[data-snd]').textContent = 'Ton: ' + (sound ? 'an' : 'aus'); }
      function playSeq() {
        state = 'show'; msg.textContent = 'Schau genau hin …'; msg.className = 'msg';
        var dur = Math.max(250, 650 - seq.length * 25), gap = Math.max(120, 250 - seq.length * 8);
        seq.forEach(function (c, k) { later(function () { light(c, dur); }, 500 + k * (dur + gap)); });
        later(function () { state = 'input'; pos = 0; msg.textContent = 'Du bist dran!'; }, 500 + seq.length * (dur + gap));
      }
      function nextRound() { seq.push(rnd(4)); upd(); playSeq(); }
      function begin() { tms.forEach(clearTimeout); tms = []; seq = []; pos = 0; startBtn.classList.add('hide'); nextRound(); }
      function tap(i) {
        if (state !== 'input') return; light(i, 180);
        if (i !== seq[pos]) {
          state = 'over'; var r = seq.length - 1; msg.textContent = 'Falsch! Du hast ' + r + ' Runde' + (r === 1 ? '' : 'n') + ' geschafft.'; msg.className = 'msg bad';
          startBtn.textContent = 'Nochmal'; startBtn.classList.remove('hide'); return;
        }
        pos++;
        if (pos === seq.length) { state = 'wait'; setBest(ID, seq.length); upd(); msg.textContent = '✓ Richtig!'; msg.className = 'msg ok'; later(nextRound, 800); }
      }
      padsEl.addEventListener('pointerdown', function (e) { var b = e.target.closest('.mp'); if (!b) return; e.preventDefault(); tap(parseInt(b.getAttribute('data-i'), 10)); });
      startBtn.onclick = begin;
      q('[data-snd]').onclick = function () { sound = !sound; store.set('merk_sound', sound); upd(); };
      cleanup = function () { tms.forEach(clearTimeout); state = 'gone'; };
      el._dbg = function () { return { seq: seq.slice(), state: state, pos: pos }; };
      upd();
    }
  });
})();
