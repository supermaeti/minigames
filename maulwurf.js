(function () {
  var cleanup = function () {};
  registerGame({
    id: 'maulwurf', icon: '🔨', title: 'Maulwurf-Jagd', desc: 'Tippe die Maulwürfe, bevor sie verschwinden – 30 Sekunden.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'maulwurf', T = 30000, N = 9, rnd = function (k) { return Math.floor(Math.random() * k); };
      var holes = [], score = 0, running = false, t0 = 0, nextSpawn = 0, iv = null;
      for (var i = 0; i < N; i++) holes.push(null);
      el.innerHTML = '<div class="top"><div class="pts"><span data-score>0</span><small>Punkte</small></div><div class="meta">Zeit: <span data-t>30</span> s<br>Rekord: <span data-best></span></div></div>' +
        '<div class="mg" data-grid></div><div class="msg" data-msg>🐹 +1 · 🌟 +3 · 💣 −3 · daneben getippt −1</div><div class="row"><button data-start>Start</button></div>';
      var q = function (s) { return el.querySelector(s); }, grid = q('[data-grid]'), msg = q('[data-msg]'), startBtn = q('[data-start]');
      var DEF = msg.textContent, btns = [];
      for (i = 0; i < N; i++) { var b = document.createElement('button'); b.className = 'mh'; b.setAttribute('data-i', i); grid.appendChild(b); btns.push(b); }
      function draw() {
        holes.forEach(function (h, k) { btns[k].className = 'mh' + (h ? ' ' + h.type : ''); btns[k].textContent = h ? (h.type === 'm' ? '🐹' : h.type === 'g' ? '🌟' : '💣') : ''; });
        q('[data-score]').textContent = score;
      }
      function tick() {
        var now = performance.now(), el_ = now - t0;
        if (el_ >= T) { end(); return; }
        q('[data-t]').textContent = Math.ceil((T - el_) / 1000);
        for (var k = 0; k < N; k++) if (holes[k] && holes[k].until <= now) holes[k] = null;
        if (now >= nextSpawn) {
          var free = []; for (k = 0; k < N; k++) if (!holes[k]) free.push(k);
          if (free.length) {
            var r = Math.random(), type = (el_ > 8000 && r < 0.14) ? 'b' : r > 0.9 ? 'g' : 'm';
            holes[free[rnd(free.length)]] = { type: type, until: now + Math.max(550, 1100 - el_ * 0.018) };
          }
          nextSpawn = now + Math.max(330, 800 - el_ * 0.016) * (0.7 + Math.random() * 0.6);
        }
        draw();
      }
      function end() {
        clearInterval(iv); running = false; for (var k = 0; k < N; k++) holes[k] = null; draw(); q('[data-t]').textContent = 0;
        var old = store.get('best_' + ID, 0); setBest(ID, score); q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
        msg.textContent = 'Zeit um! ' + score + ' Punkte' + (score > old ? ' – neuer Rekord!' : ''); msg.className = 'msg ' + (score > old ? 'ok' : ''); startBtn.textContent = 'Nochmal'; startBtn.classList.remove('hide');
      }
      function begin() {
        score = 0; for (var k = 0; k < N; k++) holes[k] = null; running = true; t0 = performance.now(); nextSpawn = t0 + 500;
        msg.textContent = DEF; msg.className = 'msg'; startBtn.classList.add('hide'); draw(); clearInterval(iv); iv = setInterval(tick, 40);
      }
      grid.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('.mh'); if (!b || !running) return; e.preventDefault(); var k = parseInt(b.getAttribute('data-i'), 10), h = holes[k];
        if (!h) score = Math.max(0, score - 1);
        else { score = Math.max(0, score + (h.type === 'm' ? 1 : h.type === 'g' ? 3 : -3)); holes[k] = null; }
        draw();
      });
      startBtn.onclick = begin;
      q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
      cleanup = function () { clearInterval(iv); running = false; };
      el._dbg = function () { return { holes: holes.map(function (h) { return h && h.type; }), score: score, running: running }; };
    }
  });
})();
