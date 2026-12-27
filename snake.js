(function () {
  var cleanup = function () {};
  registerGame({
    id: 'snake', icon: '🐍', title: 'Snake', desc: 'Friss Äpfel und werde länger, ohne dich oder die Wand zu berühren.',
    stop: function () { cleanup(); },
    start: function (el) {
      cleanup();
      var ID = 'snake', G = 15, S = 20, W = G * S, rnd = function (k) { return Math.floor(Math.random() * k); };
      var snake = [], dir = [1, 0], queue = [], apple = null, score = 0, state = 'ready', tm = null, sx = 0, sy = 0, sdown = false;
      el.innerHTML = '<div class="top"><div class="pts"><span data-score>0</span><small>Äpfel</small></div><div class="meta">Rekord: <span data-best></span></div></div>' +
        '<canvas class="sn" data-cv></canvas><div class="msg" data-msg>Wische über das Feld oder nutze die Pfeile. Tippe auf «Start».</div>' +
        '<div class="dp"><span></span><button class="alt" data-d="0,-1">▲</button><span></span><button class="alt" data-d="-1,0">◀</button><button class="alt" data-d="0,1">▼</button><button class="alt" data-d="1,0">▶</button></div>' +
        '<div class="row"><button data-start>Start</button></div>';
      var q = function (s) { return el.querySelector(s); }, cv = q('[data-cv]'), msg = q('[data-msg]'), startBtn = q('[data-start]');
      var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = W * dpr;
      var ctx = cv.getContext('2d'); if (ctx && ctx.scale) ctx.scale(dpr, dpr);
      function upd() { q('[data-score]').textContent = score; q('[data-best]').textContent = fmt(store.get('best_' + ID, 0)); }
      function place() {
        var free = []; for (var x = 0; x < G; x++) for (var y = 0; y < G; y++) if (!snake.some(function (s) { return s[0] === x && s[1] === y; })) free.push([x, y]);
        apple = free.length ? free[rnd(free.length)] : null;
      }
      function draw() {
        if (!ctx) return; ctx.clearRect(0, 0, W, W);
        if (apple) { ctx.fillStyle = '#d9382b'; ctx.beginPath(); ctx.arc(apple[0] * S + S / 2, apple[1] * S + S / 2, S / 2 - 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3f9a4b'; ctx.fillRect(apple[0] * S + S / 2, apple[1] * S + 1, 2, 5); }
        snake.forEach(function (s, i) { ctx.fillStyle = i === 0 ? '#1f6f3a' : '#4aa66a'; ctx.fillRect(s[0] * S + 1, s[1] * S + 1, S - 2, S - 2); });
        if (snake.length) { var h = snake[0]; ctx.fillStyle = '#fff'; ctx.fillRect(h[0] * S + 5 + dir[0] * 3, h[1] * S + 5 + dir[1] * 3, 3, 3); ctx.fillRect(h[0] * S + 12 + dir[0] * 3, h[1] * S + 12 + dir[1] * 3, 3, 3); }
      }
      function schedule() { clearTimeout(tm); tm = setTimeout(function () { step(); if (state === 'running') schedule(); }, Math.max(75, 150 - snake.length * 3)); }
      function begin() {
        snake = [[7, 7], [6, 7], [5, 7]]; dir = [1, 0]; queue = []; score = 0; place(); state = 'running'; msg.textContent = ''; msg.className = 'msg'; startBtn.classList.add('hide'); upd(); draw(); schedule();
      }
      function die(text) {
        state = 'over'; clearTimeout(tm); var old = store.get('best_' + ID, 0); setBest(ID, score); upd();
        msg.textContent = text + ' ' + score + ' Äpfel' + (score > old ? ' – neuer Rekord!' : '.'); msg.className = 'msg ' + (score > old ? 'ok' : 'bad'); startBtn.textContent = 'Nochmal'; startBtn.classList.remove('hide'); draw();
      }
      function step() {
        if (state !== 'running') return;
        if (queue.length) dir = queue.shift();
        var h = snake[0], nh = [h[0] + dir[0], h[1] + dir[1]];
        if (nh[0] < 0 || nh[0] >= G || nh[1] < 0 || nh[1] >= G) { die('Gegen die Wand!'); return; }
        if (snake.some(function (s, i) { return i < snake.length - 1 && s[0] === nh[0] && s[1] === nh[1]; })) { die('Selbst gebissen!'); return; }
        snake.unshift(nh);
        if (apple && nh[0] === apple[0] && nh[1] === apple[1]) { score++; place(); if (!apple) { upd(); die('Das ganze Feld ist voll – gewonnen!'); return; } } else snake.pop();
        upd(); draw();
      }
      function setDir(dx, dy) {
        if (state !== 'running') return; var last = queue.length ? queue[queue.length - 1] : dir;
        if ((last[0] === -dx && last[1] === -dy) || (last[0] === dx && last[1] === dy)) return; if (queue.length < 2) queue.push([dx, dy]);
      }
      cv.addEventListener('pointerdown', function (e) { e.preventDefault(); if (state !== 'running') { begin(); return; } sdown = true; sx = e.clientX; sy = e.clientY; });
      cv.addEventListener('pointermove', function (e) {
        if (!sdown) return; var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx < 0 ? -1 : 1, 0); else setDir(0, dy < 0 ? -1 : 1); sx = e.clientX; sy = e.clientY;
      });
      function up() { sdown = false; }
      window.addEventListener('pointerup', up);
      el.querySelector('.dp').addEventListener('pointerdown', function (e) {
        var b = e.target.closest('button'); if (!b) return; e.preventDefault(); var d = b.getAttribute('data-d').split(','); setDir(+d[0], +d[1]);
      });
      function key(e) {
        var m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key];
        if (m) { e.preventDefault(); setDir(m[0], m[1]); }
      }
      document.addEventListener('keydown', key);
      startBtn.onclick = begin;
      cleanup = function () { clearTimeout(tm); state = 'gone'; window.removeEventListener('pointerup', up); document.removeEventListener('keydown', key); };
      el._dbg = function () { return { snake: snake.map(function (s) { return s.slice(); }), dir: dir, apple: apple, state: state, score: score, queue: queue.length }; };
      el._step = step; el._set = function (s, d, a) { snake = s; dir = d; apple = a; queue = []; state = 'running'; };
      upd(); snake = [[7, 7], [6, 7], [5, 7]]; draw();
    }
  });
})();
