// Menü, Routing, Speicher. Spiele melden sich mit registerGame({...}) an.
(function () {
  var games = [];
  window.registerGame = function (g) { games.push(g); };
  window.fmt = function (n) { return String(n).replace('.', ','); };
  window.store = {
    get: function (k, d) { try { var v = localStorage.getItem('mg_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('mg_' + k, JSON.stringify(v)); } catch (e) {} }
  };
  window.setBest = function (id, v) { if (v > store.get('best_' + id, 0)) store.set('best_' + id, v); };

  var app = document.getElementById('app'), current = null;
  function leave() { if (current && current.stop) current.stop(); current = null; }
  // Kategorien fürs Menü. Neue Spiele hier mit ihrer id eintragen (ein Spiel kann in mehreren Kategorien stehen).
  var CATS = [['all', 'Alle'], ['zahlen', 'Zahlen & Karten'], ['knobeln', 'Knobeln'], ['reaktion', 'Reaktion'], ['wissen', 'Wissen'], ['zweit', 'Zu zweit']];
  var MAP = {
    'higher-lower': 'zahlen', 'kopfrechnen': 'zahlen', 'zahlenfolge': 'zahlen', 'binaer': 'zahlen', 'programm': 'zahlen', 'primzahl': 'zahlen', 'mach24': 'zahlen',
    'memory': 'knobeln', 'schiebepuzzle': 'knobeln', 'safe': 'knobeln', 'roehren': 'knobeln', 'lightsout': 'knobeln', 'g2048': 'knobeln', 'sudoku': 'knobeln', 'wasserkruege': 'knobeln',
    'time-guess': 'reaktion', 'blitz-tippen': 'reaktion', 'farbe-wort': 'reaktion', 'hasenlauf': 'reaktion', 'maulwurf': 'reaktion', 'snake': 'reaktion', 'merken': 'reaktion',
    'wortsuche': 'wissen', 'wippe': 'wissen', 'schwimmt': 'wissen', 'quiz': 'wissen',
    'viergewinnt': ['knobeln', 'zweit'], 'duell': ['reaktion', 'zweit']
  };
  function catsOf(g) { var c = MAP[g.id]; return c ? (Array.isArray(c) ? c : [c]) : []; }
  function menu() {
    leave();
    var cur = store.get('menu_cat', 'all');
    if (!CATS.some(function (c) { return c[0] === cur; })) cur = 'all';
    app.innerHTML = '<h1>Minigames</h1><div class="cats"></div><div class="grid"></div>';
    var cr = app.querySelector('.cats'), grid = app.querySelector('.grid');
    CATS.forEach(function (c) {
      var n = c[0] === 'all' ? games.length : games.filter(function (g) { return catsOf(g).indexOf(c[0]) >= 0; }).length;
      if (c[0] !== 'all' && !n) return;
      var b = document.createElement('button'); b.className = 'alt' + (cur === c[0] ? ' on' : ''); b.textContent = c[1] + ' (' + n + ')';
      b.onclick = function () { store.set('menu_cat', c[0]); menu(); };
      cr.appendChild(b);
    });
    games.filter(function (g) { return cur === 'all' || catsOf(g).indexOf(cur) >= 0; }).forEach(function (g) {
      var a = document.createElement('a');
      a.className = 'tile'; a.href = '#' + g.id;
      a.innerHTML = '<strong>' + g.icon + ' ' + g.title + '</strong><span>' + g.desc + '</span><small>' + (g.note || ('Rekord: ' + fmt(store.get('best_' + g.id, 0)))) + '</small>';
      grid.appendChild(a);
    });
  }
  function open(id) {
    var g = games.filter(function (x) { return x.id === id; })[0];
    if (!g) return menu();
    leave(); current = g;
    app.innerHTML = '<div class="bar"><a class="back" href="#">← Menü</a><b>' + g.title + '</b></div><div id="game"></div>';
    g.start(document.getElementById('game'));
  }
  function route() { var id = location.hash.slice(1); id ? open(id) : menu(); }
  addEventListener('hashchange', route);
  addEventListener('DOMContentLoaded', route);
  if ('serviceWorker' in navigator) addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
