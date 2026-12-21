(function () {
  'use strict';
  var DEFAULT_CATS = ['All Games','Action','Adventure','Racing','Puzzle','Arcade','Sports','Strategy','Multiplayer','Casual'];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function cats(g) { return [].concat(g.category || []); }

  // Relative path => works on user.github.io/repo/ and on custom domains.
  function loadGames() {
    return fetch('games.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) { return (d && d.games) || []; });
  }

  function card(g) {
    return '<a class="card" href="game.html?id=' + encodeURIComponent(g.id) + '" aria-label="Play ' + esc(g.title) + '">' +
      '<img src="' + esc(g.thumbnail) + '" alt="' + esc(g.title) + ' thumbnail" loading="lazy" width="320" height="240">' +
      '<span class="play">▶ Play</span>' +
      '<div class="card-body"><h3>' + esc(g.title) + '</h3><span class="tag">' + esc(cats(g).join(', ')) + '</span></div></a>';
  }
  function fill(sel, list) {
    var el = $(sel); if (!el) return;
    el.innerHTML = list.map(card).join('');
    var sec = el.closest('section'); if (sec) sec.hidden = list.length === 0;
  }
  function failMsg(el, e) {
    el.hidden = false; el.className = 'status error';
    el.textContent = location.protocol === 'file:'
      ? 'Games cannot load when the page is opened as a file. Publish on GitHub Pages or run a local server.'
      : 'Could not load games.json. Check that the file exists and is valid JSON.';
    if (window.console) console.error(e);
  }

  function home(games) {
    var state = { cat: 'All Games', q: '' };
    var seen = {}; var catList = DEFAULT_CATS.slice();
    catList.forEach(function (c) { seen[c] = 1; });
    games.forEach(function (g) { cats(g).forEach(function (c) { if (!seen[c]) { seen[c] = 1; catList.push(c); } }); });

    var catsEl = $('#cats');
    catsEl.innerHTML = catList.map(function (c) {
      return '<button type="button" class="cat' + (c === 'All Games' ? ' active' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (c === 'All Games') + '">' + esc(c) + '</button>';
    }).join('');
    catsEl.addEventListener('click', function (e) {
      var b = e.target.closest('.cat'); if (!b) return;
      state.cat = b.getAttribute('data-cat'); render();
    });

    var input = $('#search'), clear = $('#clear');
    input.addEventListener('input', function () { state.q = input.value; render(); });
    clear.addEventListener('click', function () { input.value = ''; state.q = ''; render(); input.focus(); });

    function matches(g) {
      if (state.cat !== 'All Games' && cats(g).indexOf(state.cat) === -1) return false;
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.length) return true;
      var hay = [g.title, cats(g).join(' '), g.description, (g.keywords || []).join(' ')].join(' ').toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    }

    function render() {
      Array.prototype.forEach.call(catsEl.children, function (b) {
        var on = b.getAttribute('data-cat') === state.cat;
        b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
      });
      clear.hidden = !state.q;
      var filtering = state.q.trim() !== '' || state.cat !== 'All Games';
      $('#sections').hidden = filtering;
      $('#results').hidden = !filtering;
      var status = $('#status'); status.className = 'status'; status.textContent = '';
      if (!filtering) return;
      var list = games.filter(matches);
      var title = state.q.trim() ? 'Results for “' + state.q.trim() + '”' : state.cat;
      $('#results-title').textContent = title + ' (' + list.length + ')';
      $('#results-grid').innerHTML = list.map(card).join('');
      if (!list.length) status.textContent = '😕 No games found. Try another name, keyword or category.';
    }

    fill('#popular-grid', games.filter(function (g) { return g.popular; }));
    var fresh = games.filter(function (g) { return g.new; });
    if (!fresh.length) fresh = games.slice(-6).reverse();
    fill('#new-grid', fresh);
    fill('#featured-grid', games.filter(function (g) { return g.featured; }));
    fill('#all-grid', games);
    render();
  }

  function gamePage(games) {
    var id = new URLSearchParams(location.search).get('id');
    var g = games.filter(function (x) { return x.id === id; })[0];
    var err = $('#game-error');
    if (!g) {
      err.hidden = false; err.className = 'status';
      err.innerHTML = 'Game not found. <a href="index.html">Browse all games</a>.';
      return;
    }
    document.title = g.title + ' – Play Free on MastiGamePlay';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', 'Play ' + g.title + ' free online. ' + (g.description || ''));
    $('#game-title').textContent = g.title;
    $('#game-cat').textContent = cats(g).join(', ');
    $('#game-instructions').textContent = g.instructions || g.description || 'Have fun!';
    var frame = $('#frame'); frame.title = g.title; frame.src = g.gameUrl;
    $('#game-view').hidden = false;

    $('#restart').addEventListener('click', function () {
      try { frame.contentWindow.location.reload(); } catch (e) { frame.src = g.gameUrl; }
    });

    var player = $('#player'), fsBtn = $('#fs');
    function isFs() { return document.fullscreenElement || document.webkitFullscreenElement || player.classList.contains('pseudo-fs'); }
    function exit() {
      if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen();
      else if (document.webkitExitFullscreen && document.webkitFullscreenElement) document.webkitExitFullscreen();
      player.classList.remove('pseudo-fs'); label();
    }
    function label() { fsBtn.textContent = isFs() ? '✕ Exit fullscreen' : '⛶ Fullscreen'; }
    fsBtn.addEventListener('click', function () {
      if (isFs()) return exit();
      var req = player.requestFullscreen || player.webkitRequestFullscreen;
      if (req) {
        try { var p = req.call(player); if (p && p.catch) p.catch(function () { player.classList.add('pseudo-fs'); label(); }); }
        catch (e) { player.classList.add('pseudo-fs'); }
      } else { player.classList.add('pseudo-fs'); } // iPhone Safari fallback
      label();
    });
    document.addEventListener('fullscreenchange', label);
    document.addEventListener('webkitfullscreenchange', label);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && player.classList.contains('pseudo-fs')) exit(); });

    setTimeout(function () { try { player.scrollIntoView({ block: 'start' }); } catch (e) {} }, 200);

    var rel = games.filter(function (x) { return x.id !== g.id && cats(x).some(function (c) { return cats(g).indexOf(c) !== -1; }); });
    games.forEach(function (x) { if (x.id !== g.id && rel.indexOf(x) === -1) rel.push(x); });
    $('#related-grid').innerHTML = rel.slice(0, 6).map(card).join('');
  }

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  var page = document.body.getAttribute('data-page');
  loadGames().then(function (games) {
    if (page === 'game') gamePage(games); else home(games);
  }).catch(function (e) { failMsg($('#status') || $('#game-error'), e); });
})();
