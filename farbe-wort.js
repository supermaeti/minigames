(function () {
  var cleanup = function () {};
  registerGame({
    id: 'farbe-wort', icon: '🎨', title: 'Farbe oder Wort', desc: 'Tippe die Farbe der Schrift, nicht das Wort.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'farbe-wort', C = [['Rot', '#e03c31'], ['Blau', '#2f6fdf'], ['Grün', '#2f9e4f'], ['Gelb', '#d9a400']];
      var rnd = function (n) { return Math.floor(Math.random() * n); };
      var score = 0, lives = 3, ans = 0, state = 'ready', tm = null, dtm = null;
      var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Ab 50 Treffern kommen Ablenkungen dazu, alle 5 Treffer wechselt die Art
      var DNAMES = { words: 'Störwörter im Hintergrund', flash: 'Farbblitze', tip: 'falsche Tipps', shuffle: 'gemischte Knöpfe' };
      function distAt(n) { return n >= 50 ? ['words', 'flash', 'tip', 'shuffle'][Math.floor((n - 50) / 5) % 4] : null; }
      el.innerHTML = '<div class="top"><div class="pts"><span data-score>0</span><small>Punkte</small></div><div class="meta"><span data-lives></span><br>Zeit pro Wort: <span data-t></span> s<br>Rekord: <span data-best></span></div></div>' +
        '<div class="stage s" data-stage></div><div class="tbar"><i data-bar></i></div><div class="msg" data-msg></div><div data-ctl></div>';
      var q = function (s) { return el.querySelector(s); }, stage = q('[data-stage]'), bar = q('[data-bar]'), msg = q('[data-msg]'), ctl = q('[data-ctl]');
      // Tempo: alle 5 Treffer 0,5 s weniger Zeit pro Wort, mindestens 2,0 s
      function limitAt(n) { return Math.max(2000, 5000 - Math.floor(n / 5) * 500); }
      function upd() {
        q('[data-t]').textContent = fmt((limitAt(score) / 1000).toFixed(1));
        q('[data-score]').textContent = score; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
        q('[data-lives]').textContent = '❤️'.repeat(lives) + '🖤'.repeat(3 - lives);
      }
      function stopBar() { bar.style.transition = 'none'; bar.style.width = '0%'; }
      function startBar(ms) { bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth; bar.style.transition = 'width ' + ms + 'ms linear'; bar.style.width = '0%'; }
      function single(label) { ctl.innerHTML = '<button data-k="go" style="width:100%">' + label + '</button>'; }
      function buttons(mixed) {
        var idx = [0, 1, 2, 3]; if (mixed) idx.sort(function () { return Math.random() - 0.5; });
        var h = '<div class="g2">'; idx.forEach(function (i) { h += '<button data-k="' + i + '">' + C[i][0] + '</button>'; });
        ctl.innerHTML = h + '</div>';
      }
      function noise() {
        for (var i = 0; i < 7; i++) {
          var sp = document.createElement('span'); sp.className = 'dw'; sp.textContent = C[rnd(4)][0]; sp.style.color = C[rnd(4)][1];
          sp.style.left = rnd(80) + '%'; sp.style.top = rnd(80) + '%'; sp.style.fontSize = (14 + rnd(10)) + 'px';
          sp.style.setProperty('--dx', (rnd(120) - 60) + 'px'); sp.style.setProperty('--dy', (rnd(80) - 40) + 'px'); stage.appendChild(sp);
        }
      }
      function flash() { stage.style.background = 'hsla(' + rnd(360) + ',70%,50%,0.22)'; dtm = setTimeout(flash, 800 + rnd(400)); }
      function next() {
        clearTimeout(dtm); stage.style.background = '';
        var d = distAt(score), w = rnd(4), c = (w + 1 + rnd(3)) % 4; ans = c;
        stage.innerHTML = '<div class="big" style="color:' + C[c][1] + '">' + C[w][0] + '</div>' + (d === 'tip' ? '<div class="tip">Tipp: ' + C[rnd(4)][0] + '!</div>' : '');
        if (d === 'words') noise();
        if (d === 'flash' && !REDUCED) flash();
        buttons(d === 'shuffle');
        var lim = limitAt(score); startBar(lim);
        tm = setTimeout(function () { answer(-1); }, lim);
      }
      function answer(i) {
        clearTimeout(tm); clearTimeout(dtm);
        if (i === ans) {
          score++; msg.className = 'msg ok';
          var parts = [];
          if (score % 5 === 0 && limitAt(score) < limitAt(score - 1)) parts.push('Tempo +  (jetzt ' + fmt((limitAt(score) / 1000).toFixed(1)) + ' s pro Wort)');
          if (score >= 50 && score % 5 === 0) parts.push((score === 50 ? 'Ab jetzt: Ablenkungen! ' : 'Neue Ablenkung: ') + DNAMES[distAt(score)]);
          msg.textContent = parts.join(' · ');
        }
        else { lives--; msg.textContent = (i === -1 ? 'Zeit! ' : '✗ ') + 'Es war ' + C[ans][0]; msg.className = 'msg bad'; }
        upd();
        if (lives <= 0) over(); else next();
      }
      function over() {
        state = 'over'; stopBar(); clearTimeout(dtm); stage.style.background = '';
        var old = store.get('best_' + ID, 0); setBest(ID, score); upd();
        stage.innerHTML = '<div class="big">' + score + ' Punkte</div><div>' + (score > old ? 'Neuer Rekord!' : 'Vorbei') + '</div>';
        single('Nochmal');
      }
      function begin() { score = 0; lives = 3; state = 'running'; msg.textContent = ''; msg.className = 'msg'; buttons(); upd(); next(); }
      ctl.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.preventDefault();
        var k = b.getAttribute('data-k');
        if (k === 'go') begin(); else if (state === 'running') answer(parseInt(k, 10));
      });
      cleanup = function () { clearTimeout(tm); clearTimeout(dtm); state = 'gone'; };
      stage.innerHTML = '<div class="big">Bereit?</div>'; single('Start'); upd();
    }
  });
})();
