(function () {
  registerGame({
    id: 'sudoku', icon: '🔲', title: 'Mini-Sudoku', desc: 'Jede Zahl genau einmal pro Zeile, Spalte und Box.',
    stop: function () {},
    start: function (el) {
      var ID = 'sudoku', rnd = function (k) { return Math.floor(Math.random() * k); };
      var level = 1, n = 4, bh = 2, bw = 2, sol = [], puz = [], cur = [], sel = -1, won = false;
      el.innerHTML = '<div class="top"><div class="pts"><span data-lv>1</span><small>Level</small></div><div class="meta"><span data-size></span><br>Rekord: <span data-best></span> Level</div></div>' +
        '<div class="sg" data-grid></div><div class="msg" data-msg></div><div class="sp" data-pad></div>' +
        '<div class="row"><button class="alt" data-hint>Tipp</button><button class="alt" data-new>Neu</button></div><div class="row"><button class="hide" data-next style="width:100%">Nächstes Level</button></div>';
      var q = function (s) { return el.querySelector(s); }, gridEl = q('[data-grid]'), msg = q('[data-msg]'), padEl = q('[data-pad]'), nextBtn = q('[data-next]');
      function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
      function ok(g, p, v) {
        var r = Math.floor(p / n), c = p % n, i, j;
        for (i = 0; i < n; i++) if (g[r * n + i] === v || g[i * n + c] === v) return false;
        var br = r - r % bh, bc = c - c % bw;
        for (i = 0; i < bh; i++) for (j = 0; j < bw; j++) if (g[(br + i) * n + bc + j] === v) return false;
        return true;
      }
      function count(g, limit) {
        var best = -1, opts = null, p, v;
        for (p = 0; p < g.length; p++) if (!g[p]) {
          var o = []; for (v = 1; v <= n; v++) if (ok(g, p, v)) o.push(v);
          if (!o.length) return 0; if (best < 0 || o.length < opts.length) { best = p; opts = o; if (o.length === 1) break; }
        }
        if (best < 0) return 1;
        var c = 0; for (var i = 0; i < opts.length; i++) { g[best] = opts[i]; c += count(g, limit); g[best] = 0; if (c >= limit) break; }
        return c;
      }
      function fill(g) {
        var p = g.indexOf(0); if (p < 0) return true;
        var vs = []; for (var v = 1; v <= n; v++) vs.push(v); vs = shuffle(vs);
        for (var i = 0; i < vs.length; i++) if (ok(g, p, vs[i])) { g[p] = vs[i]; if (fill(g)) return true; g[p] = 0; }
        return false;
      }
      function build() {
        if (level <= 2) { n = 4; bh = 2; bw = 2; } else { n = 6; bh = 2; bw = 3; }
        var keep = level === 1 ? 9 : level === 2 ? 7 : Math.max(14, 22 - (level - 3) * 2);
        sol = []; for (var i = 0; i < n * n; i++) sol.push(0); fill(sol);
        puz = sol.slice(); var given = n * n, pos = []; for (i = 0; i < n * n; i++) pos.push(i);
        shuffle(pos).forEach(function (p) {
          if (given <= keep) return; var v = puz[p]; puz[p] = 0;
          if (count(puz.slice(), 2) !== 1) puz[p] = v; else given--;
        });
        cur = puz.slice(); sel = -1; won = false; msg.textContent = ''; msg.className = 'msg'; nextBtn.classList.add('hide'); render();
      }
      function conflicts() {
        var bad = {}, i, j;
        for (i = 0; i < n * n; i++) {
          if (!cur[i]) continue; var r = Math.floor(i / n), c = i % n;
          for (j = 0; j < n * n; j++) {
            if (j === i || cur[j] !== cur[i]) continue; var r2 = Math.floor(j / n), c2 = j % n;
            if (r === r2 || c === c2 || (Math.floor(r / bh) === Math.floor(r2 / bh) && Math.floor(c / bw) === Math.floor(c2 / bw))) bad[i] = true;
          }
        }
        return bad;
      }
      function render() {
        var bad = conflicts(); gridEl.style.gridTemplateColumns = 'repeat(' + n + ',1fr)'; gridEl.innerHTML = '';
        cur.forEach(function (v, i) {
          var r = Math.floor(i / n), c = i % n, b = document.createElement('button');
          b.className = 'sc' + (puz[i] ? ' fix' : '') + (i === sel ? ' sel' : '') + (bad[i] ? ' bad' : ''); b.textContent = v || ''; b.setAttribute('data-i', i);
          if ((c + 1) % bw === 0 && c < n - 1) b.style.borderRight = '3px solid var(--fg)';
          if ((r + 1) % bh === 0 && r < n - 1) b.style.borderBottom = '3px solid var(--fg)';
          gridEl.appendChild(b);
        });
        padEl.style.gridTemplateColumns = 'repeat(' + (n + 1) + ',1fr)'; var h = '';
        for (var v = 1; v <= n; v++) h += '<button data-k="' + v + '">' + v + '</button>';
        padEl.innerHTML = h + '<button class="alt" data-k="0">⌫</button>';
        q('[data-lv]').textContent = level; q('[data-size]').textContent = n + '×' + n; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
      }
      function check() {
        if (cur.some(function (v) { return !v; }) || Object.keys(conflicts()).length) return;
        won = true; sel = -1; setBest(ID, level); render(); msg.textContent = '✓ Gelöst!'; msg.className = 'msg ok'; nextBtn.classList.remove('hide');
      }
      function setVal(v) {
        if (won || sel < 0 || puz[sel]) return; cur[sel] = v; render(); check();
      }
      gridEl.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('.sc'); if (!b || won) return; e.preventDefault(); sel = parseInt(b.getAttribute('data-i'), 10); render();
      });
      padEl.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.preventDefault(); setVal(parseInt(b.getAttribute('data-k'), 10));
      });
      function key(e) { if (/^[0-9]$/.test(e.key) && +e.key <= n) setVal(+e.key); else if (e.key === 'Backspace') setVal(0); }
      document.addEventListener('keydown', key);
      q('[data-hint]').onclick = function () {
        if (won) return;
        var p = sel >= 0 && !puz[sel] ? sel : cur.findIndex(function (v, i) { return !puz[i] && v !== sol[i]; });
        if (p < 0) return; sel = p; cur[p] = sol[p]; render(); msg.textContent = 'Tipp: Dieses Feld ist jetzt ausgefüllt.'; msg.className = 'msg'; check();
      };
      q('[data-new]').onclick = build; nextBtn.onclick = function () { level++; build(); };
      el._dbg = function () { return { n: n, puz: puz.slice(), sol: sol.slice(), bh: bh, bw: bw }; };
      build();
    }
  });
})();
