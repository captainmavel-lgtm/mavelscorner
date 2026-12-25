/* Seasonal controller: "A Gift from Mavel's Corner".
   Reads the schedule in season-config.js, works out which season (if any) is active, and only then
   loads that season's stylesheet, ornament and photograph. Outside the schedule it does nothing:
   no stylesheet, no timers, no listeners. No tracking and no personal data: the only thing stored
   is a "seen" flag per season in the visitor's own browser. */
(function () {
  'use strict';
  var CFG = window.MC_SEASONS;
  if (!CFG || !CFG.seasons) return;
  var doc = document, win = window, root = doc.documentElement;
  if (/^\/(admin|\.netlify)(\/|$)/.test(location.pathname)) return;

  /* ── Clock, with a preview-only override ─────────────────── */
  var host = location.hostname;
  var previewHost = CFG.previewOverride && (
    host === 'localhost' || host === '127.0.0.1' ||
    /^(deploy-preview-\d+|[a-z0-9][a-z0-9-]*)--[a-z0-9-]+\.netlify\.app$/i.test(host));
  var params = new URLSearchParams(location.search);
  var PV = 'mcs_preview', PD = 'mcs_preview_date';

  var memory = {};   // last resort when no browser storage works
  function store(kind) {
    try { var s = win[kind]; var k = '__mcs'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return null; }
  }
  var ls = store('localStorage'), ss = store('sessionStorage');
  function get(k) {
    try { if (ls) { var v = ls.getItem(k); if (v !== null) return v; } } catch (e) {}
    try { if (ss) { var w = ss.getItem(k); if (w !== null) return w; } } catch (e) {}
    return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null;
  }
  function set(k, v) {
    var ok = false;
    try { if (ls) { ls.setItem(k, v); ok = true; } } catch (e) {}
    if (!ok) { try { if (ss) { ss.setItem(k, v); ok = true; } } catch (e) {} }
    if (!ok) memory[k] = v;
  }
  function del(k) { try { if (ls) ls.removeItem(k); } catch (e) {} try { if (ss) ss.removeItem(k); } catch (e) {} delete memory[k]; }

  var forced = null, offset = 0, freshVisit = false;
  if (previewHost) {
    var q = params.get('season');
    if (q !== null) {
      if (q === '' || q === 'auto') { try { ss && ss.removeItem(PV); } catch (e) {} }
      else { try { ss && ss.setItem(PV, q); } catch (e) {} freshVisit = q !== 'off'; }
    }
    var qd = params.get('date');
    if (qd) { try { ss && ss.setItem(PD, String(Date.parse(qd) - Date.now())); } catch (e) {} }
    try { forced = ss && ss.getItem(PV); var o = ss && ss.getItem(PD); offset = o ? parseInt(o, 10) || 0 : 0; } catch (e) {}
    if (params.has('date') && !params.get('date')) { try { ss && ss.removeItem(PD); } catch (e) {} offset = 0; }
  }
  function now() { return Date.now() + offset; }

  function bySeason(key) { for (var i = 0; i < CFG.seasons.length; i++) if (CFG.seasons[i].key === key) return CFG.seasons[i]; return null; }
  function activeSeason() {
    if (forced) return forced === 'off' ? null : bySeason(forced);
    var t = now();
    for (var i = 0; i < CFG.seasons.length; i++) {
      var s = CFG.seasons[i];
      if (t >= Date.parse(s.start) && t < Date.parse(s.end)) return s;
    }
    return null;
  }
  // The next moment the answer could change (a start or an end that is still ahead).
  function nextBoundary() {
    if (forced) return null;
    var t = now(), best = null;
    CFG.seasons.forEach(function (s) {
      [Date.parse(s.start), Date.parse(s.end)].forEach(function (b) { if (b > t && (best === null || b < best)) best = b; });
    });
    return best;
  }

  /* ── State for the mounted season ────────────────────────── */
  var cur = null;        // mounted season config
  var cleanups = [];     // everything to undo on teardown
  var boundaryTimer = null;
  var motionQuery = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var DUR_IN = 450, DUR_OUT = 250;

  function on(target, type, fn, opts) { target.addEventListener(type, fn, opts); cleanups.push(function () { target.removeEventListener(type, fn, opts); }); }
  function later(fn, ms) { var id = setTimeout(fn, ms); cleanups.push(function () { clearTimeout(id); }); return id; }
  function el(tag, cls, attrs) {
    var n = doc.createElement(tag); if (cls) n.className = cls;
    if (attrs) for (var k in attrs) if (attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    return n;
  }
  function url(p) { return CFG.base + p + '?v=' + CFG.version; }

  /* ── Mounting and teardown ───────────────────────────────── */
  function mount(season) {
    cur = season;
    root.setAttribute('data-mcs', season.key);
    cleanups.push(function () { root.removeAttribute('data-mcs'); });

    var link = el('link', null, { rel: 'stylesheet', href: url('seasonal.css'), 'data-mcs': '' });
    var cssReady = new Promise(function (res) { link.onload = link.onerror = res; });
    doc.head.appendChild(link);
    cleanups.push(function () { if (link.parentNode) link.parentNode.removeChild(link); });

    var alive = true; cleanups.push(function () { alive = false; });
    var svgReady = fetch(url(season.ornament)).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; });

    Promise.all([cssReady, svgReady]).then(function (r) { if (alive && cur === season) buildDock(season, r[1]); });
    scheduleWelcome(season);
    scheduleParticles(season);
  }

  function teardown() {
    var fns = cleanups; cleanups = [];
    for (var i = fns.length - 1; i >= 0; i--) { try { fns[i](); } catch (e) {} }
    cur = null; dock = null; modal = null;
  }

  /* ── Ornament dock ───────────────────────────────────────── */
  var dock = null, orn = null;
  function motionOff() { return motionQuery.matches || get('mc_seasonal_motion_off') === '1'; }
  function applyMotion() { if (dock) dock.classList.toggle('mcs-still', motionOff()); root.classList.toggle('mcs-still', motionOff()); }

  function buildDock(season, svg) {
    dock = el('div', 'mcs-dock'); dock.setAttribute('data-season', season.key);
    orn = el('button', 'mcs-orn', { type: 'button', 'aria-haspopup': 'dialog', 'aria-label': season.ornamentLabel });
    var swing = el('span', 'mcs-swing'); swing.setAttribute('aria-hidden', 'true');
    var art = el('span', 'mcs-art'); art.innerHTML = svg; swing.appendChild(art);
    var tip = el('span', 'mcs-tip'); tip.setAttribute('aria-hidden', 'true'); tip.textContent = season.tip;
    orn.appendChild(swing); orn.appendChild(tip);

    var pause = el('button', 'mcs-pause', { type: 'button', 'aria-pressed': 'false' });
    pause.innerHTML = '<span class="mcs-pause-ic" aria-hidden="true"></span><span class="mcs-sr">Pause decorative motion</span>';
    function syncPause() {
      var off = get('mc_seasonal_motion_off') === '1';
      pause.setAttribute('aria-pressed', off ? 'true' : 'false');
      pause.querySelector('.mcs-sr').textContent = off ? 'Resume decorative motion' : 'Pause decorative motion';
      pause.classList.toggle('is-off', off);
    }
    syncPause();
    on(pause, 'click', function () { set('mc_seasonal_motion_off', get('mc_seasonal_motion_off') === '1' ? '0' : '1'); syncPause(); applyMotion(); });

    dock.appendChild(pause); dock.appendChild(orn);
    doc.body.appendChild(dock);
    cleanups.push(function () { if (dock && dock.parentNode) dock.parentNode.removeChild(dock); });
    applyMotion();
    on(motionQuery, 'change', applyMotion);
    on(orn, 'click', function () { openCard(season, 'user'); });
  }

  /* ── Greeting card ───────────────────────────────────────── */
  var modal = null;
  function openCard(season, how) {
    if (modal) return;
    var c = season.card, im = season.image;
    var prev = doc.activeElement;
    var scrim = el('div', 'mcs-scrim'); scrim.setAttribute('data-season', season.key);
    var card = el('div', 'mcs-card', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mcsTitle', 'aria-describedby': 'mcsLead', tabindex: '-1' });

    var fig = el('div', 'mcs-photo');
    var img = el('img', null, { alt: im.alt, width: im.width, height: im.height, decoding: 'async',
      src: url(im.src), srcset: url(im.small) + ' 800w, ' + url(im.src) + ' ' + im.width + 'w', sizes: '(min-width: 720px) 400px, 92vw' });
    img.style.setProperty('--mcs-pos-m', im.posMobile); img.style.setProperty('--mcs-pos-d', im.posDesktop);
    fig.appendChild(img);

    var txt = el('div', 'mcs-text');
    var logo = el('img', 'mcs-logo', { src: '/images/brand/mavels-corner-horizontal-dark.png', alt: 'Mavel\u2019s Corner', width: 1000, height: 235 });
    var eyebrow = el('p', 'mcs-eyebrow'); eyebrow.textContent = c.eyebrow;
    var h = el('h2', 'mcs-title', { id: 'mcsTitle' }); h.textContent = c.title;
    var lead = el('p', 'mcs-lead', { id: 'mcsLead' }); lead.textContent = c.lead;
    var body = el('p', 'mcs-body'); body.textContent = c.body;
    var fq = el('figure', 'mcs-verse'); var bq = el('blockquote'); bq.textContent = c.scripture;
    var fc = el('figcaption'); fc.textContent = c.reference; fq.appendChild(bq); fq.appendChild(fc);
    var sign = el('p', 'mcs-sign');
    sign.innerHTML = '<span></span><strong></strong><em></em>';
    sign.children[0].textContent = c.closing; sign.children[1].textContent = c.signature; sign.children[2].textContent = c.tagline;
    var acts = el('div', 'mcs-actions');
    var primary = el('a', 'mcs-btn mcs-btn-primary', { href: c.primary.href }); primary.textContent = c.primary.label;
    var secondary = el('button', 'mcs-btn mcs-btn-quiet', { type: 'button' }); secondary.textContent = c.secondary;
    acts.appendChild(primary); acts.appendChild(secondary);
    [logo, eyebrow, h, lead, body, fq, sign, acts].forEach(function (n) { txt.appendChild(n); });

    var close = el('button', 'mcs-close', { type: 'button', 'aria-label': 'Close greeting' });
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

    card.appendChild(fig); card.appendChild(txt); card.appendChild(close); scrim.appendChild(card);

    // Hide the page from assistive technology and the tab order while the card is open.
    var inerted = [];
    Array.prototype.forEach.call(doc.body.children, function (n) {
      if (n.tagName !== 'SCRIPT' && !n.hasAttribute('inert')) { n.setAttribute('inert', ''); inerted.push(n); }
    });
    doc.body.appendChild(scrim);
    root.classList.add('mcs-lock');

    var closing = false;
    var m = { scrim: scrim, close: finish };
    modal = m;
    function finish() {
      if (closing) return; closing = true;
      scrim.classList.remove('is-in'); scrim.classList.add('is-out');
      var done = function () {
        if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
        inerted.forEach(function (n) { n.removeAttribute('inert'); });
        root.classList.remove('mcs-lock');
        doc.removeEventListener('keydown', onKey, true);
        if (modal === m) modal = null;
        var back = (prev && prev !== doc.body && doc.contains(prev) && prev.offsetParent !== null) ? prev : orn;
        if (back && back.focus) back.focus({ preventScroll: true });
      };
      if (motionQuery.matches) done(); else setTimeout(done, DUR_OUT);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); return; }
      if (e.key !== 'Tab') return;
      var f = card.querySelectorAll('a[href], button:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = doc.activeElement;
      if (e.shiftKey && (a === first || a === card)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (!card.contains(a)) { e.preventDefault(); first.focus(); }
    }
    doc.addEventListener('keydown', onKey, true);
    scrim.addEventListener('mousedown', function (e) { if (e.target === scrim) finish(); });
    close.addEventListener('click', finish);
    secondary.addEventListener('click', finish);
    cleanups.push(function () {   // season ended while the card was open
      closing = true;
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
      inerted.forEach(function (n) { n.removeAttribute('inert'); });
      root.classList.remove('mcs-lock');
      doc.removeEventListener('keydown', onKey, true);
      modal = null;
    });

    void scrim.offsetWidth;
    scrim.classList.add('is-in');
    card.focus({ preventScroll: true });
    // Counted as seen only now, because the card really is on screen.
    set(season.seenKey, '1');
  }

  /* ── Automatic welcome: once per browser per season ──────── */
  function quiet() {
    if (doc.visibilityState !== 'visible') return false;
    if (modal) return false;
    if (doc.querySelector('.mc-menu.is-open, .mc-listen.is-open, dialog[open], body.mc-locked')) return false;
    var a = doc.activeElement;
    if (a && a !== doc.body && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
    var media = doc.querySelectorAll('audio, video');
    for (var i = 0; i < media.length; i++) if (!media[i].paused && !media[i].ended) return false;
    if (doc.querySelector('.mcp-compact[data-playing="1"]:not([hidden]), [data-state="playing"]')) return false;
    if (/^\/reading-plans\/[^/]+\/?$/.test(location.pathname)) return false; // a devotional reading session
    return true;
  }
  function scheduleWelcome(season) {
    if (freshVisit) del(season.seenKey);
    if (get(season.seenKey) === '1') return;
    var started = Date.now(), WAIT = 3000, GIVE_UP = 60000, pre = new Image();
    later(function () { pre.src = url(season.image.small); }, 800);
    function attempt() {
      if (!cur || cur !== season || get(season.seenKey) === '1') return;
      if (quiet() && dock) { openCard(season, 'auto'); return; }
      if (Date.now() - started < GIVE_UP) later(attempt, 1500);   // otherwise it stays available through the ornament
    }
    later(attempt, WAIT);
  }

  /* ── Particles: one short, gentle shower on the first homepage visit ── */
  function scheduleParticles(season) {
    if (!/^\/(index\.html)?$/.test(location.pathname)) return;
    if (freshVisit) del(season.fxKey);
    if (get(season.fxKey) === '1') return;
    if (motionOff()) return;
    var canvas = null, raf = 0, stopped = false;
    function stop() {
      stopped = true; cancelAnimationFrame(raf);
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      canvas = null;
    }
    cleanups.push(stop);
    later(function () {
      if (stopped || motionOff()) return;
      set(season.fxKey, '1');
      var w = win.innerWidth;
      var count = w >= 1024 ? 30 : w >= 640 ? 18 : 10;
      var kind = season.particles.kind, total = season.particles.durationMs;
      canvas = el('canvas', 'mcs-fx'); canvas.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(canvas);
      var ctx = canvas.getContext('2d'); if (!ctx) { stop(); return; }
      var dpr = Math.min(win.devicePixelRatio || 1, 2), W = 0, H = 0;
      function size() { W = win.innerWidth; H = win.innerHeight; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      size(); on(win, 'resize', size);
      var ps = [], R = Math.random;
      for (var i = 0; i < count; i++) {
        var type, r = R();
        if (kind === 'christmas') type = r < .34 ? 'star' : r < .72 ? 'dust' : r < .88 ? 'snow' : 'shimmer';
        else type = r < .38 ? 'glow' : r < .66 ? 'star' : 'sparkle';
        ps.push({ type: type, x: R() * W, y: kind === 'christmas' ? -R() * H * .4 : H * (.5 + R() * .6), s: type === 'star' || type === 'sparkle' ? 3 + R() * 3.5 : type === 'glow' ? 10 + R() * 14 : type === 'snow' ? 2.5 + R() * 2.5 : 1 + R() * 1.6,
          vy: (kind === 'christmas' ? 1 : -1) * (14 + R() * 22), vx: (R() - .5) * 10, ph: R() * 6.28, tw: .8 + R() * 1.6, a: .35 + R() * .5 });
      }
      var elapsed = 0, last = performance.now(), lastDraw = 0;
      function star(x, y, s, rot) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
        for (var k = 0; k < 4; k++) { var a = k * Math.PI / 2; ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s); ctx.lineTo(Math.cos(a + Math.PI / 4) * s * .28, Math.sin(a + Math.PI / 4) * s * .28); }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      function frame(t) {
        if (stopped) return;
        raf = requestAnimationFrame(frame);
        if (doc.visibilityState !== 'visible') { last = t; return; }   // time does not pass while the tab is hidden
        if (t - lastDraw < 33) return; lastDraw = t;                    // about 30 frames a second is plenty
        var dt = Math.min((t - last) / 1000, .1); last = t; elapsed += dt * 1000;
        if (elapsed >= total) { stop(); return; }
        var env = Math.min(1, elapsed / 1500, (total - elapsed) / 3500);   // gentle fade in and out
        ctx.clearRect(0, 0, W, H);
        if (kind === 'newyear') {   // faint sunrise shimmer along the bottom edge
          var g = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, Math.max(W, H) * .7);
          g.addColorStop(0, 'rgba(245,223,173,' + (.16 * env * (.8 + .2 * Math.sin(elapsed / 900))) + ')'); g.addColorStop(1, 'rgba(245,223,173,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        for (var j = 0; j < ps.length; j++) {
          var p = ps[j];
          p.y += p.vy * dt; p.x += (p.vx + Math.sin(elapsed / 1000 * p.tw + p.ph) * 8) * dt;
          if (p.y > H + 20) p.y = -10; if (p.y < -20) p.y = H + 10;
          var tw = .65 + .35 * Math.sin(elapsed / 1000 * p.tw * 2 + p.ph), al = p.a * tw * env;
          if (p.type === 'star') { ctx.fillStyle = 'rgba(232,193,92,' + al + ')'; star(p.x, p.y, p.s, p.ph + elapsed / 4000); }
          else if (p.type === 'sparkle') { ctx.fillStyle = 'rgba(245,223,173,' + al + ')'; star(p.x, p.y, p.s, 0); }
          else if (p.type === 'glow') { var rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); rg.addColorStop(0, 'rgba(245,223,173,' + al * .8 + ')'); rg.addColorStop(1, 'rgba(212,175,55,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.2832); ctx.fill(); }
          else if (p.type === 'snow') { ctx.fillStyle = 'rgba(255,255,255,' + al * .9 + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.2832); ctx.fill(); }
          else { ctx.fillStyle = (p.type === 'dust' ? 'rgba(212,175,55,' : 'rgba(255,240,200,') + al + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.2832); ctx.fill(); }
        }
      }
      raf = requestAnimationFrame(frame);
    }, 400);
  }

  /* ── Season changes: at a boundary and when a tab is revisited ── */
  function evaluate() {
    var next = activeSeason();
    if (next !== cur) {
      if (cur) teardown();
      if (next) mount(next);
    }
    armBoundary();
  }
  var visHandler = null;
  function armBoundary() {
    if (boundaryTimer) { clearTimeout(boundaryTimer); boundaryTimer = null; }
    var b = nextBoundary();
    if (b !== null) boundaryTimer = setTimeout(evaluate, Math.min(Math.max(b - now(), 0) + 50, 2147483000));
    var needListeners = b !== null || cur;
    if (needListeners && !visHandler) {
      visHandler = function () { if (doc.visibilityState === 'visible') evaluate(); };
      doc.addEventListener('visibilitychange', visHandler); win.addEventListener('pageshow', visHandler);
    } else if (!needListeners && visHandler) {
      doc.removeEventListener('visibilitychange', visHandler); win.removeEventListener('pageshow', visHandler); visHandler = null;
    }
  }
  evaluate();
})();
