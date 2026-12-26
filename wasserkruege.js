(function () {
  // Kürzester Weg (Breitensuche) von einem Zustand zu einem Zustand, in dem ein Krug genau 'target' Liter enthält
  function solve(caps, s0, target) {
    var n = caps.length, seen = {}, q = [s0], par = {}; seen[s0.join(',')] = 1;
    for (var h = 0; h < q.length; h++) {
      var s = q[h];
      if (s.some(function (v) { return v === target; })) {
        var path = [], k = s.join(','); while (par[k]) { path.unshift(par[k].a); k = par[k].p; } return path;
      }
      var nx = [], i, j;
      for (i = 0; i < n; i++) {
        var f = s.slice(); f[i] = caps[i]; nx.push([f, ['fill', i]]);
        var e = s.slice(); e[i] = 0; nx.push([e, ['empty', i]]);
        for (j = 0; j < n; j++) if (i !== j) { var t = Math.min(s[i], caps[j] - s[j]); if (t > 0) { var p = s.slice(); p[i] -= t; p[j] += t; nx.push([p, ['pour', i, j]]); } }
      }
      for (i = 0; i < nx.length; i++) { var key = nx[i][0].join(','); if (!seen[key]) { seen[key] = 1; par[key] = { p: s.join(','), a: nx[i][1] }; q.push(nx[i][0]); } }
    }
    return null;
  }
  registerGame({
    id: 'wasserkruege', icon: '🫗', title: 'Wasserkrüge', desc: 'Miss mit den Krügen genau die verlangte Menge ab.',
    stop: function () {},
    start: function (el) {
      var ID = 'wasserkruege', rnd = function (k) { return Math.floor(Math.random() * k); };
      var level = 1, caps = [], cont = [], target = 0, min = 0, moves = 0, sel = -1, won = false, hist = [];
      el.innerHTML = '<div class="top"><div class="pts"><span data-lv>1</span><small>Level</small></div><div class="meta">Züge: <span data-mv>0</span><br>Rekord: <span data-best></span> Level</div></div>' +
        '<div class="lbl" data-goal></div><div class="jugs" data-jugs></div><div class="msg" data-msg></div>' +
        '<div class="row"><button class="alt" data-fill>Füllen</button><button class="alt" data-empty>Leeren</button></div>' +
        '<div class="row"><button class="alt" data-undo>Zurück</button><button class="alt" data-hint>Tipp</button><button class="alt" data-new>Neu</button></div>' +
        '<div class="row"><button class="hide" data-next style="width:100%">Nächstes Level</button></div>';
      var q = function (s) { return el.querySelector(s); }, jugsEl = q('[data-jugs]'), msg = q('[data-msg]'), nextBtn = q('[data-next]');
      var DEF = 'Krug antippen, dann «Füllen», «Leeren» oder einen zweiten Krug zum Umgiessen antippen.';
      function gen() {
        var lo = level <= 2 ? 3 : level <= 4 ? 5 : level <= 6 ? 7 : 9, hi = level <= 2 ? 4 : level <= 4 ? 6 : level <= 6 ? 8 : 12, nj = level >= 6 ? 3 : 2;
        for (var t = 0; t < 8000; t++) {
          var cs = []; while (cs.length < nj) { var c = 2 + rnd(12); if (cs.indexOf(c) < 0) cs.push(c); } cs.sort(function (a, b) { return a - b; });
          var tg = 1 + rnd(cs[nj - 1] - 1); if (cs.indexOf(tg) >= 0) continue;
          var p = solve(cs, cs.map(function () { return 0; }), tg);
          if (p && p.length >= lo && p.length <= hi) return { caps: cs, target: tg, min: p.length };
        }
        return { caps: [3, 5], target: 4, min: 6 };
      }
      function build() {
        var g = gen(); caps = g.caps; target = g.target; min = g.min; cont = caps.map(function () { return 0; });
        moves = 0; sel = -1; won = false; hist = []; msg.textContent = DEF; msg.className = 'msg'; nextBtn.classList.add('hide'); render();
      }
      function render() {
        var scale = Math.min(16, Math.floor(190 / caps[caps.length - 1])); jugsEl.innerHTML = '';
        caps.forEach(function (c, i) {
          var w = document.createElement('div'); w.className = 'jw' + (i === sel ? ' sel' : ''); w.setAttribute('data-i', i);
          w.innerHTML = '<div class="jug" style="height:' + c * scale + 'px"><div class="water" style="height:' + (cont[i] / c * 100) + '%"></div></div><div class="jl">' + cont[i] + ' L<small>von ' + c + ' L</small></div>';
          jugsEl.appendChild(w);
        });
        q('[data-goal]').textContent = 'Ziel: in einem Krug genau ' + target + ' Liter'; q('[data-lv]').textContent = level; q('[data-mv]').textContent = moves; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
      }
      function apply(a) {
        hist.push(cont.slice()); var i = a[1], j = a[2];
        if (a[0] === 'fill') cont[i] = caps[i]; else if (a[0] === 'empty') cont[i] = 0;
        else { var t = Math.min(cont[i], caps[j] - cont[j]); cont[i] -= t; cont[j] += t; }
        moves++; sel = -1;
        if (cont.some(function (v) { return v === target; })) {
          won = true; setBest(ID, level);
          msg.textContent = '✓ Geschafft in ' + moves + ' Zügen' + (moves === min ? ' – das ist die kürzeste Lösung!' : ' (kürzeste Lösung: ' + min + ').'); msg.className = 'msg ok'; nextBtn.classList.remove('hide');
        } else { msg.textContent = DEF; msg.className = 'msg'; }
        render();
      }
      jugsEl.addEventListener('pointerdown', function (e) {
        var w = e.target.closest('.jw'); if (!w || won) return; e.preventDefault(); var i = parseInt(w.getAttribute('data-i'), 10);
        if (sel < 0) { sel = i; render(); } else if (sel === i) { sel = -1; render(); }
        else if (cont[sel] > 0 && cont[i] < caps[i]) apply(['pour', sel, i]);
        else { msg.textContent = cont[sel] === 0 ? 'Der gewählte Krug ist leer.' : 'Der Ziel-Krug ist schon voll.'; msg.className = 'msg bad'; sel = -1; render(); }
      });
      q('[data-fill]').onclick = function () { if (sel >= 0 && !won) apply(['fill', sel]); };
      q('[data-empty]').onclick = function () { if (sel >= 0 && !won) apply(['empty', sel]); };
      q('[data-undo]').onclick = function () { if (won || !hist.length) return; cont = hist.pop(); moves--; sel = -1; render(); };
      q('[data-hint]').onclick = function () {
        if (won) return; var p = solve(caps, cont, target); if (!p || !p.length) return; var a = p[0];
        msg.textContent = 'Tipp: ' + (a[0] === 'fill' ? 'Fülle den ' + caps[a[1]] + '-Liter-Krug.' : a[0] === 'empty' ? 'Leere den ' + caps[a[1]] + '-Liter-Krug.' : 'Giesse den ' + caps[a[1]] + '-Liter-Krug in den ' + caps[a[2]] + '-Liter-Krug.'); msg.className = 'msg';
      };
      q('[data-new]').onclick = build; nextBtn.onclick = function () { level++; build(); };
      el._dbg = function () { return { caps: caps, target: target, min: min, level: level, path: solve(caps, caps.map(function () { return 0; }), target) }; };
      build();
    }
  });
})();
