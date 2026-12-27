(function () {
  'use strict';
  var DEFAULT_CATS = ['All Games','Action','Adventure','Racing','Puzzle','Arcade','Sports','Strategy','Multiplayer','Casual'];
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function cats(g) { return [].concat(g.category || []); }

  // ---------- Likes ----------
  // DB = Firebase Realtime Database URL from likes-config.json (optional).
  // Without it, likes are kept on this device only.
  var DB = '', LIKES = {}, LIKED = {};
  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  LIKED = readJSON('gz_liked');
  LIKES = readJSON('gz_likes_cache');
  function count(id) { var n = +LIKES[id]; return n > 0 ? Math.floor(n) : 0; }
  function fmt(n) { return n >= 10000 ? Math.round(n / 1000) + 'k' : (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)); }

  function loadConfig() {
    return fetch('likes-config.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (c) {
        DB = String((c && c.databaseURL) || '').replace(/\/+$/, '');
        if (DB) {
          var seen = ''; try { seen = localStorage.getItem('gz_db') || ''; } catch (e) {}
          if (seen !== DB) { LIKED = {}; LIKES = {}; saveJSON('gz_liked', LIKED); saveJSON('gz_likes_cache', LIKES); try { localStorage.setItem('gz_db', DB); } catch (e) {} }
        }
      })
      .catch(function () { DB = ''; });
  }
  function fetchLikes() {
    if (!DB) return Promise.resolve(false);
    return fetch(DB + '/likes.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && typeof d === 'object') { LIKES = d; saveJSON('gz_likes_cache', LIKES); return true; } return false; })
      .catch(function () { return false; });
  }
  function likeBtn(id, title) {
    var on = !!LIKED[id];
    return '<span class="like' + (on ? ' on' : '') + '" role="button" tabindex="0" data-like="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Unlike ' : 'Like ') + esc(title) + '"><span class="h">' + (on ? '♥' : '♡') + '</span><span class="n">' + fmt(count(id)) + '</span></span>';
  }
  function refreshLikeButtons(onlyId) {
    var els = document.querySelectorAll('[data-like]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], id = el.getAttribute('data-like');
      if (onlyId && id !== onlyId) continue;
      var on = !!LIKED[id], h = el.querySelector('.h'), n = el.querySelector('.n');
      el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
      if (h) h.textContent = on ? '♥' : '♡';
      if (n) n.textContent = fmt(count(id));
    }
  }
  function toggleLike(id) {
    var on = !LIKED[id];
    if (on) LIKED[id] = 1; else delete LIKED[id];
    saveJSON('gz_liked', LIKED);
    LIKES[id] = Math.max(0, count(id) + (on ? 1 : -1));
    saveJSON('gz_likes_cache', LIKES);
    if (DB) {
      var body = {}; body[id] = { '.sv': { increment: on ? 1 : -1 } };
      fetch(DB + '/likes.json', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(function () {});
    }
    refreshLikeButtons(id);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-like]') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    toggleLike(b.getAttribute('data-like'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var b = e.target.closest ? e.target.closest('span[data-like]') : null;
    if (!b) return;
    e.preventDefault(); toggleLike(b.getAttribute('data-like'));
  });

  // ---------- Games ----------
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
      '<div class="card-body"><h3>' + esc(g.title) + '</h3><span class="tag">' + esc(cats(g).join(', ')) + '</span></div>' +
      likeBtn(g.id, g.title) + '</a>';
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

    // most liked first, then newest first
    function ranked() {
      return games.map(function (g, i) { return { g: g, i: i }; })
        .sort(function (a, b) { return (count(b.g.id) - count(a.g.id)) || (b.i - a.i); })
        .map(function (x) { return x.g; });
    }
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
      var list = ranked().filter(matches);
      var title = state.q.trim() ? 'Results for “' + state.q.trim() + '”' : state.cat;
      $('#results-title').textContent = title + ' (' + list.length + ')';
      $('#results-grid').innerHTML = list.map(card).join('');
      if (!list.length) status.textContent = '😕 No games found. Try another name, keyword or category.';
    }

    function refresh() {
      var r = ranked(), newest = games.slice().reverse();
      fill('#liked-grid', r.filter(function (g) { return count(g.id) > 0; }).slice(0, 8));
      fill('#new-grid', newest.slice(0, 8));
      fill('#popular-grid', r.filter(function (g) { return g.popular; }));
      fill('#featured-grid', r.filter(function (g) { return g.featured; }));
      fill('#all-grid', r);
      render();
    }
    refresh();
    return refresh;
  }

  function gamePage(games) {
    var id = new URLSearchParams(location.search).get('id');
    var g = games.filter(function (x) { return x.id === id; })[0];
    var err = $('#game-error');
    if (!g) {
      err.hidden = false; err.className = 'status';
      err.innerHTML = 'Game not found. <a href="index.html">Browse all games</a>.';
      return function () {};
    }
    document.title = g.title + ' – Play Free on MastiGamePlay';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', 'Play ' + g.title + ' free online. ' + (g.description || ''));
    $('#game-title').textContent = g.title;
    $('#game-cat').textContent = cats(g).join(', ');
    $('#game-instructions').textContent = g.instructions || g.description || 'Have fun!';
    var frame = $('#frame'); frame.title = g.title; frame.src = g.gameUrl;
    var lk = $('#like'); if (lk) { lk.setAttribute('data-like', g.id); }
    $('#game-view').hidden = false;
    refreshLikeButtons(g.id);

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
      } else { player.classList.add('pseudo-fs'); }
      label();
    });
    document.addEventListener('fullscreenchange', label);
    document.addEventListener('webkitfullscreenchange', label);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && player.classList.contains('pseudo-fs')) exit(); });

    setTimeout(function () { try { player.scrollIntoView({ block: 'start' }); } catch (e) {} }, 200);

    var rel = games.filter(function (x) { return x.id !== g.id && cats(x).some(function (c) { return cats(g).indexOf(c) !== -1; }); }).reverse();
    games.slice().reverse().forEach(function (x) { if (x.id !== g.id && rel.indexOf(x) === -1) rel.push(x); });
    $('#related-grid').innerHTML = rel.slice(0, 6).map(card).join('');
    return function () { refreshLikeButtons(); };
  }

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  var page = document.body.getAttribute('data-page');
  loadGames().then(function (games) {
    var refresh = page === 'game' ? gamePage(games) : home(games);
    loadConfig().then(fetchLikes).then(function (ok) { if (ok || DB === '') refresh(); });
  }).catch(function (e) { failMsg($('#status') || $('#game-error'), e); });
})();
