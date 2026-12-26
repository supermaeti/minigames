(function () {
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function F(n, d) { d = d || 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function ap(op, a, b) {
    if (op === '+') return F(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === '−') return F(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === '×') return F(a.n * b.n, a.d * b.d);
    return b.n === 0 ? null : F(a.n * b.d, a.d * b.n);
  }
  function txt(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }
  function is24(f) { return f.n === 24 && f.d === 1; }
  var OPS = ['+', '−', '×', '÷'];
  function search(list, path, out) {
    if (out.limit && out.count >= out.limit) return;
    if (list.length === 1) { if (is24(list[0])) { out.count++; if (!out.first) out.first = path.slice(); } return; }
    for (var i = 0; i < list.length; i++) for (var j = 0; j < list.length; j++) {
      if (i === j) continue;
      for (var o = 0; o < 4; o++) {
        var op = OPS[o]; if ((op === '+' || op === '×') && i > j) continue;
        var r = ap(op, list[i], list[j]); if (!r) continue;
        var rest = []; for (var k = 0; k < list.length; k++) if (k !== i && k !== j) rest.push(list[k]); rest.push(r);
        path.push({ a: list[i], b: list[j], op: op, r: r }); search(rest, path, out); path.pop();
        if (out.limit && out.count >= out.limit) return;
      }
    }
  }
  registerGame({
    id: 'mach24', icon: '🎯', title: 'Mach 24', desc: 'Kombiniere vier Zahlen mit + − × ÷ zu genau 24.',
    stop: function () {},
    start: function (el) {
      var ID = 'mach24', rnd = function (k) { return Math.floor(Math.random() * k); };
      var level = 1, start = [], cards = [], hist = [], selA = -1, op = null, won = false, nid = 0, steps = [];
      el.innerHTML = '<div class="top"><div class="pts"><span data-lv>1</span><small>Level</small></div><div class="meta">Rekord: <span data-best></span> Level</div></div>' +
        '<div class="m24" data-cards></div><div class="ops" data-ops></div><div class="steps" data-steps></div><div class="msg" data-msg>Tippe eine Zahl, eine Rechenart und eine zweite Zahl.</div>' +
        '<div class="row"><button class="alt" data-hint>Tipp</button><button class="alt" data-undo>Zurück</button><button class="alt" data-new>Neu</button></div><div class="row"><button class="hide" data-next style="width:100%">Nächstes Level</button></div>';
      var q = function (s) { return el.querySelector(s); }, cardsEl = q('[data-cards]'), opsEl = q('[data-ops]'), msg = q('[data-msg]'), nextBtn = q('[data-next]');
      var DEF = 'Tippe eine Zahl, eine Rechenart und eine zweite Zahl.';
      function pick() {
        for (var t = 0; t < 5000; t++) {
          var nums = [rnd(9) + 1, rnd(9) + 1, rnd(9) + 1, rnd(9) + 1], out = { count: 0, limit: 20, first: null };
          search(nums.map(function (v) { return F(v); }), [], out);
          var c = out.count;
          if (level <= 2 ? c >= 20 : level <= 5 ? (c >= 6 && c <= 19) : (c >= 1 && c <= 5)) return nums;
        }
        return [3, 3, 8, 8];
      }
      function build() {
        start = pick(); cards = start.map(function (v) { return { id: nid++, f: F(v) }; }); hist = []; steps = []; selA = -1; op = null; won = false;
        msg.textContent = DEF; msg.className = 'msg'; nextBtn.classList.add('hide'); render();
      }
      function render() {
        cardsEl.style.gridTemplateColumns = 'repeat(' + Math.max(cards.length, 1) + ',1fr)'; cardsEl.innerHTML = '';
        cards.forEach(function (c, i) {
          var b = document.createElement('button'); b.className = 'm24c' + (i === selA ? ' sel' : ''); b.textContent = txt(c.f); b.setAttribute('data-i', i); cardsEl.appendChild(b);
        });
        opsEl.innerHTML = OPS.map(function (o) { return '<button class="alt' + (op === o ? ' on' : '') + '" data-o="' + o + '">' + o + '</button>'; }).join('');
        q('[data-steps]').textContent = steps.join('  ·  '); q('[data-lv]').textContent = level; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0));
      }
      function tapCard(i) {
        if (won) return;
        if (selA < 0) { selA = i; render(); return; }
        if (op === null) { selA = (selA === i) ? -1 : i; render(); return; }
        if (i === selA) { selA = -1; op = null; render(); return; }
        var a = cards[selA], b = cards[i], r = ap(op, a.f, b.f);
        if (!r) { msg.textContent = 'Durch 0 teilen geht nicht.'; msg.className = 'msg bad'; return; }
        hist.push({ cards: cards.slice(), steps: steps.slice() }); steps.push(txt(a.f) + ' ' + op + ' ' + txt(b.f) + ' = ' + txt(r));
        var keep = cards.filter(function (c, k) { return k !== selA && k !== i; }); keep.push({ id: nid++, f: r }); cards = keep; selA = -1; op = null;
        if (cards.length === 1) {
          if (is24(cards[0].f)) { won = true; setBest(ID, level); msg.textContent = '✓ 24 erreicht!'; msg.className = 'msg ok'; nextBtn.classList.remove('hide'); }
          else { msg.textContent = 'Ergebnis ' + txt(cards[0].f) + ' – nicht 24. Mit «Zurück» probierst du es anders.'; msg.className = 'msg bad'; }
        } else { msg.textContent = DEF; msg.className = 'msg'; }
        render();
      }
      cardsEl.addEventListener('pointerdown', function (e) { var b = e.target.closest('.m24c'); if (!b) return; e.preventDefault(); tapCard(parseInt(b.getAttribute('data-i'), 10)); });
      opsEl.addEventListener('pointerdown', function (e) {
        var b = e.target.closest('button'); if (!b || won) return; e.preventDefault();
        if (selA < 0) { msg.textContent = 'Wähle zuerst eine Zahl.'; msg.className = 'msg'; return; }
        var o = b.getAttribute('data-o'); op = op === o ? null : o; render();
      });
      q('[data-undo]').onclick = function () { if (!hist.length) return; var h = hist.pop(); cards = h.cards; steps = h.steps; selA = -1; op = null; won = false; nextBtn.classList.add('hide'); msg.textContent = DEF; msg.className = 'msg'; render(); };
      q('[data-hint]').onclick = function () {
        if (won) return; var out = { count: 0, limit: 1, first: null }; search(cards.map(function (c) { return c.f; }), [], out);
        if (!out.first) { msg.textContent = 'Von hier aus geht es nicht mehr. Tippe auf «Zurück».'; msg.className = 'msg bad'; return; }
        var s = out.first[0]; msg.textContent = 'Tipp: Rechne ' + txt(s.a) + ' ' + s.op + ' ' + txt(s.b) + '.'; msg.className = 'msg';
      };
      q('[data-new]').onclick = build; nextBtn.onclick = function () { level++; build(); };
      el._dbg = function () { var out = { count: 0, limit: 1, first: null }; search(start.map(function (v) { return F(v); }), [], out); return { start: start, level: level, solution: out.first.map(function (s) { return { a: txt(s.a), b: txt(s.b), op: s.op, r: txt(s.r) }; }) }; };
      build();
    }
  });
})();
