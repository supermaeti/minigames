(function () {
  var cleanup = function () {};
  var R = 6, C = 7, W = [], ORDER = [3, 2, 4, 1, 5, 0, 6];
  (function () {
    var D = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) D.forEach(function (d) {
      var w = [], ok = true;
      for (var k = 0; k < 4; k++) { var rr = r + d[0] * k, cc = c + d[1] * k; if (rr < 0 || rr >= R || cc < 0 || cc >= C) { ok = false; break; } w.push(rr * C + cc); }
      if (ok) W.push(w);
    });
  })();
  function winner(b) { for (var i = 0; i < W.length; i++) { var w = W[i], a = b[w[0]]; if (a && a === b[w[1]] && a === b[w[2]] && a === b[w[3]]) return { p: a, cells: w }; } return null; }
  function rowFor(b, col) { for (var r = R - 1; r >= 0; r--) if (!b[r * C + col]) return r; return -1; }
  function ev(b, me) {
    var s = 0, opp = 3 - me, i, k;
    for (i = 0; i < W.length; i++) {
      var m = 0, o = 0; for (k = 0; k < 4; k++) { var v = b[W[i][k]]; if (v === me) m++; else if (v === opp) o++; }
      if (m && o) continue; var e = 4 - m - o;
      if (m === 3 && e === 1) s += 5; else if (m === 2 && e === 2) s += 2;
      if (o === 3 && e === 1) s -= 6; else if (o === 2 && e === 2) s -= 2;
    }
    for (var r = 0; r < R; r++) { if (b[r * C + 3] === me) s += 3; else if (b[r * C + 3] === opp) s -= 3; }
    return s;
  }
  function mm(b, d, a, bt, turn, me) {
    var w = winner(b); if (w) return w.p === me ? 100000 + d : -100000 - d;
    if (d === 0) return ev(b, me);
    var any = false, best = turn === me ? -Infinity : Infinity;
    for (var i = 0; i < 7; i++) {
      var col = ORDER[i], r = rowFor(b, col); if (r < 0) continue; any = true;
      b[r * C + col] = turn; var s = mm(b, d - 1, a, bt, 3 - turn, me); b[r * C + col] = 0;
      if (turn === me) { if (s > best) best = s; if (best > a) a = best; } else { if (s < best) best = s; if (best < bt) bt = best; }
      if (a >= bt) break;
    }
    return any ? best : 0;
  }
  function aiMove(b, me, depth, randomness) {
    var cols = [], best = -Infinity, scores = {}, i;
    for (i = 0; i < 7; i++) {
      var col = ORDER[i], r = rowFor(b, col); if (r < 0) continue; cols.push(col);
      b[r * C + col] = me; var s = mm(b, depth - 1, -Infinity, Infinity, 3 - me, me); b[r * C + col] = 0; scores[col] = s; if (s > best) best = s;
    }
    if (randomness && Math.random() < randomness && best < 100000) return cols[Math.floor(Math.random() * cols.length)];
    var top = cols.filter(function (c) { return scores[c] === best; }); return top[Math.floor(Math.random() * top.length)];
  }
  var MODES = [['Computer: leicht', 2, 0.2], ['Computer: mittel', 4, 0], ['Computer: schwer', 6, 0], ['Zu zweit', 0, 0]];
  registerGame({
    id: 'viergewinnt', icon: '🔴', title: 'Vier gewinnt', desc: 'Bringe vier Steine in eine Reihe – gegen den Computer oder zu zweit.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'viergewinnt', mode = store.get('c4_mode', 1), streak = store.get('c4_streak', 0), b = [], turn = 1, over = false, starter = 1, tm = null, busy = false;
      el.innerHTML = '<div class="top"><div class="pts"><span data-st>0</span><small>Siege in Folge</small></div><div class="meta">Rekord: <span data-best></span></div></div>' +
        '<div class="msg" data-msg></div><div class="c4" data-board></div>' +
        '<div class="row"><button class="alt" data-mode></button></div><div class="row"><button class="alt" data-new>Neue Runde</button></div>';
      var q = function (s) { return el.querySelector(s); }, boardEl = q('[data-board]'), msg = q('[data-msg]');
      function cpu() { return MODES[mode][1] > 0; }
      function build() {
        clearTimeout(tm); busy = false; b = []; for (var i = 0; i < R * C; i++) b.push(0);
        starter = 3 - starter; turn = starter; over = false;
        boardEl.innerHTML = '';
        for (var c = 0; c < C; c++) {
          var col = document.createElement('button'); col.className = 'col'; col.setAttribute('data-c', c);
          for (var r = 0; r < R; r++) { var d = document.createElement('div'); d.className = 'dot'; col.appendChild(d); }
          boardEl.appendChild(col);
        }
        status(); head(); if (cpu() && turn === 2) think();
      }
      function head() {
        q('[data-st]').textContent = cpu() ? streak : '–'; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
        q('[data-mode]').textContent = MODES[mode][0] + ' (umschalten)';
      }
      function status() {
        msg.className = 'msg';
        msg.textContent = cpu() ? (turn === 1 ? 'Du bist dran (Rot).' : 'Der Computer überlegt …') : (turn === 1 ? 'Rot ist dran.' : 'Gelb ist dran.');
      }
      function paint(cells) {
        var cols = boardEl.children;
        for (var c = 0; c < C; c++) for (var r = 0; r < R; r++) {
          var v = b[r * C + c], d = cols[c].children[r]; d.className = 'dot' + (v ? ' p' + v : '') + (cells && cells.indexOf(r * C + c) >= 0 ? ' win' : '');
        }
      }
      function play(col) {
        if (over || busy) return; var r = rowFor(b, col); if (r < 0) return;
        b[r * C + col] = turn; var w = winner(b); paint(w ? w.cells : null);
        if (w) { finish(w.p); return; }
        if (b.every(function (v) { return v; })) { finish(0); return; }
        turn = 3 - turn; status();
        if (cpu() && turn === 2) think();
      }
      function think() { busy = true; tm = setTimeout(function () { busy = false; if (over) return; play(aiMove(b, 2, MODES[mode][1], MODES[mode][2])); }, 450); }
      function finish(p) {
        over = true;
        if (p === 0) { msg.textContent = 'Unentschieden.'; msg.className = 'msg'; if (cpu()) streak = 0; }
        else if (cpu()) {
          if (p === 1) { streak++; setBest(ID, streak); msg.textContent = '✓ Du hast gewonnen!'; msg.className = 'msg ok'; }
          else { streak = 0; msg.textContent = 'Der Computer hat gewonnen.'; msg.className = 'msg bad'; }
        } else { msg.textContent = (p === 1 ? 'Rot' : 'Gelb') + ' hat gewonnen!'; msg.className = 'msg ok'; }
        store.set('c4_streak', streak); head();
      }
      boardEl.addEventListener('click', function (e) { var c = e.target.closest('.col'); if (c) play(parseInt(c.getAttribute('data-c'), 10)); });
      q('[data-mode]').onclick = function () { mode = (mode + 1) % MODES.length; store.set('c4_mode', mode); streak = 0; store.set('c4_streak', 0); starter = 2; build(); };
      q('[data-new]').onclick = build;
      cleanup = function () { clearTimeout(tm); over = true; };
      el._dbg = function () { return { b: b.slice(), turn: turn, over: over, mode: mode }; };
      el._set = function (nb, t) { b = nb.slice(); turn = t; over = false; busy = false; paint(null); status(); };
      starter = 2; build();
    }
  });
})();
