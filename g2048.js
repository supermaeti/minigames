(function () {
  var cleanup = function () {};
  registerGame({
    id: 'g2048', icon: '🟨', title: '2048', desc: 'Wische und schiebe gleiche Zahlen zusammen.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'g2048', N = 4, rnd = function (n) { return Math.floor(Math.random() * n); };
      var b = [], score = 0, over = false, won = false, hist = null, sx = 0, sy = 0, down = false;
      el.innerHTML = '<div class="top"><div class="pts"><span data-score>0</span><small>Punkte</small></div><div class="meta">Rekord: <span data-best></span></div></div>' +
        '<div class="g48" data-grid></div><div class="msg" data-msg>Wische in eine Richtung. Gleiche Zahlen verschmelzen.</div>' +
        '<div class="row"><button class="alt" data-undo>Zurück</button><button class="alt" data-new>Neu</button></div>';
      var q = function (s) { return el.querySelector(s); }, grid = q('[data-grid]'), msg = q('[data-msg]');
      function copy(a) { return a.map(function (r) { return r.slice(); }); }
      function add() {
        var e = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!b[r][c]) e.push([r, c]);
        if (!e.length) return; var p = e[rnd(e.length)]; b[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4;
      }
      function slide(line) {
        var a = line.filter(function (v) { return v; }), out = [], gain = 0;
        for (var i = 0; i < a.length; i++) { if (a[i] === a[i + 1]) { out.push(a[i] * 2); gain += a[i] * 2; i++; } else out.push(a[i]); }
        while (out.length < N) out.push(0); return { line: out, gain: gain };
      }
      // dir: 0 links, 1 oben, 2 rechts, 3 unten
      function move(dir) {
        var nb = copy(b), moved = false, gain = 0;
        for (var i = 0; i < N; i++) {
          var line = [], pos = [];
          for (var k = 0; k < N; k++) {
            var r, c;
            if (dir === 0) { r = i; c = k; } else if (dir === 2) { r = i; c = N - 1 - k; } else if (dir === 1) { r = k; c = i; } else { r = N - 1 - k; c = i; }
            line.push(b[r][c]); pos.push([r, c]);
          }
          var res = slide(line); gain += res.gain;
          for (k = 0; k < N; k++) { nb[pos[k][0]][pos[k][1]] = res.line[k]; if (res.line[k] !== line[k]) moved = true; }
        }
        return { moved: moved, gain: gain, nb: nb };
      }
      function can() { for (var d = 0; d < 4; d++) if (move(d).moved) return true; return false; }
      function render() {
        grid.innerHTML = '';
        for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
          var v = b[r][c], d = document.createElement('div'), len = String(v).length;
          d.className = 't' + (v ? ' v' + (v > 2048 ? 'big' : v) : '') + (len === 3 ? ' l3' : len >= 4 ? ' l4' : '');
          d.textContent = v || ''; grid.appendChild(d);
        }
        q('[data-score]').textContent = score; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
      }
      function build() {
        b = []; for (var r = 0; r < N; r++) { b.push([]); for (var c = 0; c < N; c++) b[r].push(0); }
        score = 0; over = false; won = false; hist = null; add(); add();
        msg.textContent = 'Wische in eine Richtung. Gleiche Zahlen verschmelzen.'; msg.className = 'msg'; render();
      }
      function go(dir) {
        if (over) return; var m = move(dir); if (!m.moved) return;
        hist = { b: copy(b), score: score }; b = m.nb; score += m.gain; add(); setBest(ID, score);
        var has2048 = b.some(function (row) { return row.indexOf(2048) >= 0; });
        if (has2048 && !won) { won = true; msg.textContent = '🎉 2048 erreicht! Du kannst weiterspielen.'; msg.className = 'msg ok'; }
        else if (!can()) { over = true; msg.textContent = 'Keine Züge mehr. Endstand: ' + score + ' Punkte.'; msg.className = 'msg bad'; }
        render();
      }
      function undo() { if (!hist) return; b = hist.b; score = hist.score; hist = null; over = false; msg.textContent = ''; render(); }
      function key(e) {
        var d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key];
        if (d !== undefined) { e.preventDefault(); go(d); }
      }
      grid.addEventListener('pointerdown', function (e) { e.preventDefault(); down = true; sx = e.clientX; sy = e.clientY; });
      function up(e) {
        if (!down) return; down = false;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3));
      }
      window.addEventListener('pointerup', up); document.addEventListener('keydown', key);
      q('[data-undo]').onclick = undo; q('[data-new]').onclick = build;
      cleanup = function () { window.removeEventListener('pointerup', up); document.removeEventListener('keydown', key); };
      el._dbg = function () { return b; }; el._set = function (nb) { b = nb; over = false; render(); };
      build();
    }
  });
})();
