(function () {
  var cleanup = function () {};
  var CATS = [['ch', 'Schweiz'], ['aw', 'Wissen'], ['nt', 'Natur'], ['tp', 'Technik']];
  var LV = { k: 'Kinder', m: 'Mittel', e: 'Erwachsene' };
  var NAMES = { ch: 'Schweiz & Geografie', aw: 'Allgemeinwissen', nt: 'Natur & Tiere', tp: 'Technik & Physik' };
  registerGame({
    id: 'quiz', icon: '❓', title: 'Quiz', desc: 'Fragen aus Schweiz, Wissen, Natur und Technik – für Gross und Klein.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'quiz', N = 10, level = store.get('quiz_level', store.get('quiz_kids', false) ? 'k' : 'e'), cats = store.get('quiz_cats', ['ch', 'aw', 'nt', 'tp']);
      var score = 0, no = 0, list = [], cur = null, answers = [], state = 'ready', joker = true, locked = false;
      el.innerHTML = '<div class="top"><div class="pts"><span data-score>0</span><small>Punkte</small></div><div class="meta">Frage <span data-no>0</span>/<span data-n>10</span><br>Rekord: <span data-best></span></div></div>' +
        '<div class="row" data-cats></div><div class="row"><button class="alt" data-mode></button></div>' +
        '<div class="stage a" data-q></div><div class="qa" data-ans></div><div class="msg" data-msg></div>' +
        '<div class="row"><button class="alt hide" data-joker>Joker 50:50</button><button data-next style="flex:2">Start</button></div>';
      var q = function (s) { return el.querySelector(s); }, stage = q('[data-q]'), ansEl = q('[data-ans]'), msg = q('[data-msg]'), nextBtn = q('[data-next]'), jokerBtn = q('[data-joker]');
      var POOL = window.QUIZ_FRAGEN || [];
      function pool() { return POOL.filter(function (f) { return f[1] === level && cats.indexOf(f[0]) >= 0; }); }
      function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
      function head() { q('[data-score]').textContent = score; q('[data-no]').textContent = no; q('[data-n]').textContent = list.length || N; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0)); }
      function settings() {
        var open = state !== 'running';
        var cr = q('[data-cats]'); cr.innerHTML = '';
        CATS.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'alt sm' + (cats.indexOf(c[0]) >= 0 ? ' on' : ''); b.textContent = c[1]; b.disabled = !open;
          b.onclick = function () {
            var i = cats.indexOf(c[0]);
            if (i >= 0) { if (cats.length > 1) cats.splice(i, 1); } else cats.push(c[0]);
            store.set('quiz_cats', cats); settings(); ready();
          };
          cr.appendChild(b);
        });
        var m = q('[data-mode]'); m.textContent = 'Stufe: ' + LV[level] + ' (umschalten)'; m.disabled = !open;
        m.onclick = function () { level = level === 'k' ? 'm' : level === 'm' ? 'e' : 'k'; store.set('quiz_level', level); ready(); };
      }
      function ready() {
        state = 'ready'; settings(); ansEl.innerHTML = ''; jokerBtn.classList.add('hide'); nextBtn.textContent = 'Start'; nextBtn.classList.remove('hide');
        var n = pool().length;
        stage.innerHTML = '<div class="big">Bereit?</div><div>' + LV[level] + ' · ' + Math.min(N, n) + ' Fragen aus ' + n + ' möglichen</div>';
        msg.textContent = n ? '' : 'Für diese Auswahl gibt es keine Fragen.'; msg.className = 'msg'; score = 0; no = 0; list = []; head();
      }
      function begin() {
        list = shuffle(pool()).slice(0, N); if (!list.length) return;
        score = 0; no = 0; joker = true; state = 'running'; settings(); show();
      }
      function show() {
        cur = list[no]; no++; locked = false;
        answers = shuffle([cur[3], cur[4], cur[5], cur[6]]);
        stage.innerHTML = '<div class="qcat">' + NAMES[cur[0]] + '</div><div class="qt">' + cur[2] + '</div>';
        ansEl.innerHTML = ''; answers.forEach(function (a, i) {
          var b = document.createElement('button'); b.textContent = a; b.setAttribute('data-i', i);
          b.onclick = function () { pick(i); }; ansEl.appendChild(b);
        });
        msg.textContent = ''; msg.className = 'msg'; nextBtn.classList.add('hide');
        jokerBtn.classList.remove('hide'); jokerBtn.disabled = !joker; jokerBtn.textContent = joker ? 'Joker 50:50' : 'Joker verbraucht'; head();
      }
      function pick(i) {
        if (locked) return; locked = true;
        var ok = answers[i] === cur[3], bs = ansEl.children;
        for (var k = 0; k < bs.length; k++) { if (answers[k] === cur[3]) bs[k].classList.add('right'); else if (k === i) bs[k].classList.add('wrong'); }
        if (ok) score++;
        msg.textContent = (ok ? '✓ Richtig! ' : '✗ Richtig ist: ' + cur[3] + '. ') + (cur[7] || ''); msg.className = 'msg ' + (ok ? 'ok' : 'bad');
        jokerBtn.classList.add('hide'); nextBtn.textContent = no >= list.length ? 'Ergebnis' : 'Weiter'; nextBtn.classList.remove('hide'); head();
      }
      function finish() {
        state = 'over'; var old = store.get('best_' + ID, 0); setBest(ID, score);
        var rate = score >= list.length * 0.9 ? 'Ausgezeichnet!' : score >= list.length * 0.6 ? 'Gut gemacht!' : 'Beim nächsten Mal klappt mehr.';
        stage.innerHTML = '<div class="big">' + score + ' / ' + list.length + '</div><div>' + rate + (score > old && score > 0 ? ' Neuer Rekord!' : '') + '</div>';
        ansEl.innerHTML = ''; msg.textContent = ''; jokerBtn.classList.add('hide'); nextBtn.textContent = 'Nochmal'; settings(); head();
        state = 'ready';
      }
      nextBtn.onclick = function () {
        if (state === 'ready') begin(); else if (state === 'running') { if (no >= list.length) finish(); else show(); }
      };
      jokerBtn.onclick = function () {
        if (!joker || locked) return; joker = false; jokerBtn.disabled = true;
        var wrong = []; answers.forEach(function (a, i) { if (a !== cur[3]) wrong.push(i); });
        shuffle(wrong).slice(0, 2).forEach(function (i) { ansEl.children[i].style.display = 'none'; });
        jokerBtn.textContent = 'Joker verbraucht'; msg.textContent = '50:50: Zwei falsche Antworten wurden entfernt.'; msg.className = 'msg';
      };
      el._dbg = function () { return { cur: cur, answers: answers, state: state, n: pool().length }; };
      cleanup = function () {};
      if (!POOL.length) { stage.innerHTML = '<div class="big">Quiz</div><div>Die Datei fragen.js fehlt im Repository.</div>'; nextBtn.classList.add('hide'); settings(); return; }
      ready();
    }
  });
})();
