/* Mavel's Corner listening player.
   One audio element serves every player on the page (the full players and the compact bar),
   so playback never restarts when the view changes and only one source plays at a time.
   Audio never starts by itself. Playback stops when a visitor opens another page (limitation documented in DESIGN-SYSTEM.md). */
(function () {
  'use strict';
  var doc = document;
  var cards = [];
  var nodes = doc.querySelectorAll('[data-mc-player]');
  if (!nodes.length) return;

  var audio = new Audio();
  audio.preload = 'none';
  var cur = null;          // the card whose source is loaded
  var closed = false;      // compact bar dismissed
  var rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
  var rateIx = 0;
  try { var sr = parseFloat(localStorage.getItem('mc_rate')); var i0 = rates.indexOf(sr); if (i0 > -1) rateIx = i0; } catch (e) {}

  function fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    s = Math.floor(s);
    var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function rateLabel() { return String(rates[rateIx]).replace(/^0\./, '0.') + 'x'; }
  function applyRate() { audio.defaultPlaybackRate = rates[rateIx]; audio.playbackRate = rates[rateIx]; }

  /* ── Article text, read from the page ── */
  function articleText() {
    var parts = [];
    var h1 = doc.querySelector('h1');
    if (h1) parts.push(h1.textContent.trim() + '.');
    var t = doc.querySelector('.ed-meta time');
    parts.push("Written by Emmanuel, on Mavel's Corner." + (t ? ' ' + t.textContent.trim() + '.' : ''));
    var verse = doc.querySelector('.ed-article-verse');
    if (verse) {
      var vp = verse.querySelector('p'), vc = verse.querySelector('cite');
      if (vp) parts.push('Scripture: ' + vp.textContent.trim() + (vc ? ' ' + vc.textContent.trim() + '.' : ''));
    }
    var prose = doc.querySelector('.ed-prose');
    if (!prose) return '';
    function clean(x) {
      return x.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, ', ').replace(/\s+/g, ' ').trim();
    }
    prose.querySelectorAll('h2,h3,h4,p,blockquote,li').forEach(function (n) {
      if (n.closest('blockquote') && n.tagName !== 'BLOCKQUOTE') return;
      var x = clean(n.textContent);
      if (!x || /^(#[A-Za-z]+\s*){3,}/.test(x)) return;
      if (n.tagName === 'BLOCKQUOTE') parts.push('Scripture: ' + x);
      else if (/^H[2-4]$/.test(n.tagName)) parts.push('', x + '.', '');
      else if (n.tagName === 'LI') parts.push(x + '.');
      else parts.push(x);
    });
    parts.push('', "That is the end of this post. Thank you for reading along with Mavel's Corner. God bless you.");
    return parts.filter(function (p, i) { return p || i; }).join('\n');
  }

  /* ── Podcast feed (shared by every feed player on the page) ── */
  var feedPromise = null;
  function loadFeed() {
    if (feedPromise) return feedPromise;
    feedPromise = fetch('/.netlify/functions/podcast-feed', { headers: { Accept: 'application/rss+xml' } })
      .then(function (r) { if (!r.ok) throw new Error('feed ' + r.status); return r.text(); })
      .then(function (xml) {
        var d = new DOMParser().parseFromString(xml, 'application/xml');
        var it = d.querySelector('item');
        if (!it) throw new Error('no items');
        function g(tag) { var e = it.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; }
        var enc = it.getElementsByTagName('enclosure')[0];
        var dur = g('itunes:duration');
        return { title: g('title'), link: g('link'), date: g('pubDate'), url: enc ? enc.getAttribute('url') : '', duration: /^0+:0+$/.test(dur) ? '' : dur };
      });
    return feedPromise;
  }

  /* ── Card ── */
  function Card(el) {
    this.el = el;
    this.id = el.dataset.id;
    this.mode = el.dataset.mode;
    this.title = el.dataset.title;
    this.page = el.dataset.page;
    this.src = null;
    this.q = function (n) { return el.querySelector('[data-el="' + n + '"]'); };
    this.playBtn = el.querySelector('[data-act="play"]');
    this.seek = this.q('seek'); this.cur = this.q('cur'); this.dur = this.q('dur');
    this.status = this.q('status'); this.dl = this.q('download');
    this.speed = el.querySelector('[data-act="speed"]');
  }
  Card.prototype.set = function (state, msg, link) {
    this.el.dataset.state = state;
    var playing = state === 'playing';
    this.playBtn.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + this.title);
    this.playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    this.status.textContent = '';
    if (msg) this.status.appendChild(doc.createTextNode(msg));
    if (link) { var a = doc.createElement('a'); a.href = link.href; a.textContent = link.text; a.className = 'mc-link'; this.status.appendChild(doc.createTextNode(' ')); this.status.appendChild(a); }
  };
  Card.prototype.setRate = function () {
    if (!this.speed) return;
    this.speed.textContent = rateLabel();
    this.speed.setAttribute('aria-label', 'Playback speed ' + String(rates[rateIx]) + ' times. Change speed');
  };
  Card.prototype.ready = function () { return this.el.dataset.ready === '1' || this.src; };
  Card.prototype.showTools = function () { this.el.classList.add('has-src'); };
  Card.prototype.setSrc = function (url) {
    this.src = url;
    if (this.dl) { this.dl.href = url; this.dl.hidden = false; this.dl.setAttribute('download', (this.id || 'message').replace(/[^a-z0-9-]/gi, '-') + '.mp3'); }
  };

  function prepare(card) {
    // Resolves with the audio address for a card, or rejects.
    if (card.src) return Promise.resolve(card.src);
    if (card.mode === 'article') {
      var text = articleText();
      if (!text) return Promise.reject(new Error('no text'));
      var slug = location.pathname.replace(/\//g, '-').replace(/^-|-$/g, '') || 'post';
      return fetch('/.netlify/functions/generate-audio', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text, postSlug: slug, voice: 'en-CA-ClaraNeural' })
      }).then(function (r) { if (!r.ok) throw new Error('gen ' + r.status); return r.json(); })
        .then(function (d) { if (!d.url) throw new Error('no url'); card.setSrc(d.url); return d.url; });
    }
    return Promise.reject(new Error('no source'));
  }

  function play(card) {
    if (cur === card && audio.src) {
      closed = false;
      var p = audio.play(); if (p && p.catch) p.catch(function () {});
      return;
    }
    // Switch source: stop whatever is playing first.
    audio.pause();
    if (cur && cur !== card) { cur.set('idle'); cur.seek.value = 0; cur.cur.textContent = '0:00'; cur.el.classList.remove('has-src'); }
    cur = card; closed = false;
    card.set('loading', card.mode === 'article' && !card.src ? 'Preparing the audio. The first time can take a few seconds.' : 'Loading the audio.');
    prepare(card).then(function (url) {
      if (cur !== card) return;
      audio.src = url; applyRate(); audio.load();
      var p = audio.play();
      if (p && p.catch) p.catch(function (e) { if (cur === card && e && e.name !== 'AbortError') fail(card); });
    }).catch(function () { if (cur === card) fail(card); });
  }
  function fail(card) {
    card.set('error', 'Sorry, this audio could not be played right now.', card.mode === 'feed' && card.page ? { href: card.page, text: 'Open the article to listen.' } : null);
    updateCompact();
  }

  function pauseCur() { audio.pause(); }
  function toggle(card) { if (cur === card && !audio.paused) pauseCur(); else play(card); }

  /* ── Audio events ── */
  audio.addEventListener('loadedmetadata', function () {
    if (!cur) return;
    cur.dur.textContent = fmt(audio.duration);
    cur.seek.max = audio.duration || 100;
    cur.showTools();
    applyRate();
  });
  audio.addEventListener('playing', function () { if (cur) { cur.showTools(); cur.set('playing'); updateCompact(); mediaSession(); } });
  audio.addEventListener('waiting', function () { if (cur && !audio.paused) cur.set('loading', 'Buffering.'); });
  audio.addEventListener('pause', function () { if (cur && !audio.ended && cur.el.dataset.state !== 'error') { cur.set('paused'); updateCompact(); } });
  audio.addEventListener('ended', function () { if (cur) { cur.set('paused'); cur.seek.value = 0; cur.cur.textContent = '0:00'; audio.currentTime = 0; updateCompact(); } });
  audio.addEventListener('error', function () { if (cur && audio.src) fail(cur); });
  audio.addEventListener('timeupdate', function () {
    if (!cur) return;
    if (!cur.seeking) cur.seek.value = audio.currentTime;
    cur.cur.textContent = fmt(audio.currentTime);
    cur.seek.setAttribute('aria-valuetext', fmt(audio.currentTime) + ' of ' + fmt(audio.duration));
    var f = audio.duration ? (audio.currentTime / audio.duration) : 0;
    if (cBar) cBar.style.transform = 'scaleX(' + f + ')';
  });

  function mediaSession() {
    if (!('mediaSession' in navigator) || !cur || !window.MediaMetadata) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: cur.title, artist: "Mavel's Corner", artwork: [{ src: '/images/brand/podcast-cover-480.jpg', sizes: '480x480', type: 'image/jpeg' }] });
    try {
      navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
      navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
      navigator.mediaSession.setActionHandler('seekbackward', function () { skip(-15); });
      navigator.mediaSession.setActionHandler('seekforward', function () { skip(15); });
    } catch (e) {}
  }
  function skip(n) { if (!audio.duration) return; audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + n)); }

  /* ── Compact player ── */
  var compact = doc.createElement('div');
  compact.className = 'mcp-compact'; compact.hidden = true;
  compact.setAttribute('role', 'region'); compact.setAttribute('aria-label', 'Now playing');
  compact.innerHTML =
    '<div class="mcp-c-progress" aria-hidden="true"><i></i></div>' +
    '<div class="mcp-c-row">' +
    '<button type="button" class="mcp-c-btn mcp-c-play" aria-label="Pause"><svg class="mcp-i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg><svg class="mcp-i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>' +
    '<a class="mcp-c-title" href="#"></a>' +
    '<button type="button" class="mcp-c-btn mcp-c-close" aria-label="Close the player and stop the audio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke-width="2" stroke-linecap="round"/></svg></button>' +
    '</div>';
  doc.body.appendChild(compact);
  var cBar = compact.querySelector('.mcp-c-progress i');
  var cPlay = compact.querySelector('.mcp-c-play');
  var cTitle = compact.querySelector('.mcp-c-title');
  var hostVisible = true;
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (cur && e.target === cur.el) { hostVisible = e.isIntersecting; updateCompact(); } });
    }, { threshold: 0 });
  }
  function watchHost() { if (io && cur) { io.disconnect(); hostVisible = true; io.observe(cur.el); } }
  function updateCompact() {
    var active = cur && audio.src && !closed && cur.el.dataset.state !== 'error' && cur.el.dataset.state !== 'idle';
    var show = !!active && !hostVisible;
    compact.hidden = !show;
    doc.body.classList.toggle('mcp-has-compact', show);
    if (!show) return;
    var playing = !audio.paused;
    compact.dataset.playing = playing ? '1' : '0';
    cPlay.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + cur.title);
    cTitle.textContent = cur.title;
    cTitle.href = cur.page || '#';
    if (!cur.page || cur.page === location.pathname) { cTitle.addEventListener('click', jumpToHost); }
  }
  function jumpToHost(e) { if (cur) { e.preventDefault(); cur.el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); } }
  cPlay.addEventListener('click', function () { if (cur) toggle(cur); });
  compact.querySelector('.mcp-c-close').addEventListener('click', function () { closed = true; audio.pause(); updateCompact(); });
  // Re-observe when the source changes
  var origPlay = play;
  play = function (c) { origPlay(c); watchHost(); };

  /* ── Wire every card ── */
  nodes.forEach(function (el) {
    var card = new Card(el); cards.push(card); card.setRate();
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b || !el.contains(b)) return;
      var a = b.dataset.act;
      if (a === 'play') toggle(card);
      else if (cur === card) {
        if (a === 'back') skip(-15);
        else if (a === 'fwd') skip(15);
      }
      if (a === 'speed') {
        rateIx = (rateIx + 1) % rates.length;
        try { localStorage.setItem('mc_rate', String(rates[rateIx])); } catch (x) {}
        applyRate(); cards.forEach(function (c) { c.setRate(); });
      }
    });
    card.seek.addEventListener('input', function () { card.seeking = true; if (cur === card) card.cur.textContent = fmt(card.seek.value); });
    card.seek.addEventListener('change', function () { card.seeking = false; if (cur === card && audio.duration) audio.currentTime = parseFloat(card.seek.value); });

    if (card.mode === 'feed') {
      el.hidden = true;
      loadFeed().then(function (ep) {
        if (!ep.url) throw new Error('no audio');
        card.title = ep.title || card.title; card.page = ep.link || card.page;
        card.setSrc(ep.url);
        var t = el.querySelector('[data-el="ep-title"]');
        if (t) t.textContent = card.title;
        var host = el.closest('[data-feed-host]');
        if (host) {
          host.querySelectorAll('[data-feed-title]').forEach(function (n) { n.textContent = card.title; });
          host.querySelectorAll('[data-feed-link]').forEach(function (n) { if (card.page) n.href = new URL(card.page, location.href).pathname; });
          host.querySelectorAll('[data-feed-date]').forEach(function (n) { if (ep.date) n.textContent = new Date(ep.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); });
          host.querySelectorAll('[data-feed-dur]').forEach(function (n) { if (ep.duration) { n.textContent = ep.duration + ' listen'; n.hidden = false; } });
          host.classList.add('feed-ready');
        }
        doc.body.classList.add('feed-ready');
        if (ep.duration) card.dur.textContent = ep.duration;
        card.playBtn.setAttribute('aria-label', 'Play ' + card.title);
        el.hidden = false;
      }).catch(function () { var host = el.closest('[data-feed-host]'); if (host) host.classList.add('feed-failed'); doc.body.classList.add('feed-failed'); });
    }
  });

  // Keep the audio element honest when the page is left
  window.addEventListener('pagehide', function () { audio.pause(); });
})();
