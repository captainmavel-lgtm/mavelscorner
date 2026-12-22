/* Mavel's Corner shared navigation: mobile menu, listening menu, active page, focus handling. */
(function () {
  var doc = document, body = doc.body;
  var header = doc.getElementById('mainNav');
  var menu = doc.getElementById('mcMenu');
  var listen = doc.getElementById('mcListen');
  if (!header || !menu || !listen) return;

  var open = null, opener = null, DUR = 300;
  var FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function setExpanded(el, val) {
    var sel = el === menu ? '[data-menu-open]' : '[data-listen-open]';
    doc.querySelectorAll(sel).forEach(function (b) { b.setAttribute('aria-expanded', val ? 'true' : 'false'); });
  }
  function openPanel(el, from) {
    if (open) closePanel(true);
    open = el; opener = from || doc.activeElement;
    el.hidden = false;
    body.classList.add('mc-locked');
    // Hide the rest of the page from assistive technology while the dialog is open.
    Array.prototype.forEach.call(body.children, function (c) {
      if (c !== el && c !== menu && c !== listen && c.tagName !== 'SCRIPT') { c.setAttribute('inert', ''); c.dataset.mcInert = '1'; }
    });
    void el.offsetWidth;
    el.classList.add('is-open');
    setExpanded(el, true);
    var first = el.querySelector('.mc-close, a, button');
    if (first) first.focus();
  }
  function closePanel(skipFocus) {
    var el = open; if (!el) return;
    open = null;
    el.classList.remove('is-open');
    setExpanded(el, false);
    body.classList.remove('mc-locked');
    doc.querySelectorAll('[data-mc-inert]').forEach(function (c) { c.removeAttribute('inert'); delete c.dataset.mcInert; });
    var done = function () { if (!el.classList.contains('is-open')) el.hidden = true; };
    if (reduce.matches) done(); else setTimeout(done, DUR);
    if (!skipFocus && opener && doc.contains(opener) && opener.offsetParent !== null) opener.focus();
    else if (!skipFocus) { var m = doc.querySelector('.mc-listen-btn'); if (m) m.focus(); }
  }

  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-menu-open],[data-menu-close],[data-listen-open],[data-listen-close]');
    if (!t) return;
    if (t.hasAttribute('data-menu-open')) { openPanel(menu, t); }
    else if (t.hasAttribute('data-listen-open')) {
      var fromMenu = open === menu;
      if (fromMenu) { closePanel(true); opener = doc.querySelector('[data-menu-open]'); setTimeout(function () { openPanel(listen, opener); }, 0); }
      else openPanel(listen, t);
    }
    else closePanel();
  });

  doc.addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); closePanel(); return; }
    if (e.key !== 'Tab') return;
    var items = Array.prototype.filter.call(open.querySelectorAll(FOCUSABLE), function (n) { return n.offsetParent !== null; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Close the menu if the viewport grows to the desktop layout.
  var wide = window.matchMedia('(min-width: 1024px)');
  (wide.addEventListener ? wide.addEventListener.bind(wide, 'change') : wide.addListener.bind(wide))(function (m) { if (m.matches && open === menu) closePanel(true); });

  // Leaving by a menu link: release the scroll lock.
  menu.addEventListener('click', function (e) { if (e.target.closest('a[href]')) { body.classList.remove('mc-locked'); } });

  // Active page, from the address
  function current() {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    if (p === '/') return 'home';
    if (p === '/blog' || p.indexOf('/blog/') === 0) return 'blog';
    if (p === '/podcast') return 'podcast';
    if (p === '/about') return 'about';
    if (p === '/prayer-request') return 'prayer';
    if (p === '/contact') return 'contact';
    return null;
  }
  var key = current();
  if (key) doc.querySelectorAll('a[data-nav]').forEach(function (a) {
    if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });

  // Shadow once scrolled
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { header.classList.toggle('scrolled', window.scrollY > 8); ticking = false; });
  }, { passive: true });

  // Skip link: move focus to the main heading
  var skip = doc.querySelector('[data-skip]');
  if (skip) skip.addEventListener('click', function (e) {
    var h = doc.querySelector('.page.active h1, h1');
    if (h) { e.preventDefault(); h.setAttribute('tabindex', '-1'); h.focus(); h.scrollIntoView(); }
  });
})();
