(function () {
  var cleanup = function () {};
  registerGame({
    id: 'duell', icon: '⚡', title: 'Reaktionsduell', desc: 'Zwei Spieler, ein Handy: Wer nach dem Signal zuerst tippt, gewinnt.', note: 'Zu zweit · kein Rekord',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var WIN = 3, rnd = function (k) { return Math.floor(Math.random() * k); };
      var sc = [0, 0], state = 'ready', tms = [], t0 = 0, fast = store.get('duell_fast', 0), txt = ['', ''];
      el.innerHTML = '<div class="dl"><button class="dbtn p1" data-p="1"></button><div class="msg dmsg" data-msg></div><button class="dbtn p0" data-p="0"></button></div>' +
        '<div class="lbl" data-fast></div><div class="row"><button data-start>Start</button></div>';
      var q = function (s) { return el.querySelector(s); }, msg = q('[data-msg]'), startBtn = q('[data-start]'), bt = [q('[data-p="0"]'), q('[data-p="1"]')];
      function later(fn, ms) { var id = setTimeout(fn, ms); tms.push(id); return id; }
      function clearAll() { tms.forEach(clearTimeout); tms = []; }
      function paint() {
        for (var p = 0; p < 2; p++) {
          bt[p].innerHTML = (txt[p] || (state === 'ready' ? 'Bereit' : '')) + '<small>Spieler ' + (p + 1) + ' · Punkte ' + sc[p] + '</small>';
          bt[p].classList.toggle('wait', state === 'wait');
        }
        q('[data-fast]').textContent = fast ? 'Schnellste Reaktion bisher: ' + fast + ' ms' : '';
      }
      function round() {
        state = 'wait'; txt = ['Warte …', 'Warte …']; msg.textContent = 'Nicht zu früh tippen!'; msg.className = 'msg'; paint();
        later(function () { state = 'go'; t0 = performance.now(); txt = ['JETZT!', 'JETZT!']; msg.textContent = ''; paint(); }, 1500 + rnd(3500));
      }
      function after(m) {
        state = 'result'; msg.textContent = m; msg.className = 'msg'; paint();
        if (sc[0] >= WIN || sc[1] >= WIN) {
          var w = sc[0] >= WIN ? 0 : 1; txt = [w === 0 ? '🏆 Gewonnen!' : 'Verloren', w === 1 ? '🏆 Gewonnen!' : 'Verloren']; msg.textContent = 'Spieler ' + (w + 1) + ' gewinnt ' + sc[w] + ' : ' + sc[1 - w] + '!'; msg.className = 'msg ok';
          state = 'over'; startBtn.textContent = 'Nochmal'; startBtn.classList.remove('hide'); paint();
        } else later(round, 2000);
      }
      function tap(p) {
        if (state === 'wait') {
          clearAll(); sc[1 - p]++; txt = [p === 0 ? '✗ Zu früh!' : '✓ Punkt!', p === 1 ? '✗ Zu früh!' : '✓ Punkt!']; after('Spieler ' + (p + 1) + ' war zu früh.');
        } else if (state === 'go') {
          var ms = Math.round(performance.now() - t0); state = 'result'; sc[p]++; txt = [p === 0 ? '✓ ' + ms + ' ms' : '✗', p === 1 ? '✓ ' + ms + ' ms' : '✗'];
          if (!fast || ms < fast) { fast = ms; store.set('duell_fast', fast); }
          after('Spieler ' + (p + 1) + ' war schneller: ' + ms + ' ms.');
        }
      }
      bt.forEach(function (b, p) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(p); }); });
      startBtn.onclick = function () { clearAll(); sc = [0, 0]; txt = ['', '']; startBtn.classList.add('hide'); round(); };
      cleanup = function () { clearAll(); state = 'gone'; };
      el._dbg = function () { return { state: state, sc: sc.slice(), txt: txt.slice() }; };
      paint();
    }
  });
})();
