/* landing.js · the v2 landing page (/), ported from the approved mockup .superpowers/landing-mockups/v2/round-7/dossier.html.
   Enhances the server-rendered markup (partials/landing.njk); without this script the page is complete and static.
   Needs universe.js (window.Universe) for the sky and the hole: without it the page stays static and stacked.

   Sections, in order (later tasks slot into the marked places):
     scene     the sky and the hole canvas; the still first-screen hole under reduced motion
     layout    places and scales the hole for the descent; sizes the stage
     scroll    the scroll-linked descent: hero fade, hole travel, sticky bar
     cards     the rotating capability cards
     explorer  one build and one pair at a time: tabs, the Other projects menu, the pair picker, the swap fade, comets
     fly       the fly-down (Task 6: flyTo, the orange links, arriving hashes, the AI button)

   window.Landing = { state() -> { card, build, pair, comets, flying }, select(buildId, pairIndex = 0) -> bool, flyTo(y) -> Promise<void> }
     comets: comets launched so far; flying: comets in flight (0 or 1). select shows a build and pair with no comet.
   Explorer handlers do nothing once html.lp-off is set (the fail-safe gave up).
   html.lp-on is set once the page is enhanced; window.Landing is assigned after the first layout (the ready signal). */
(function () {
  'use strict';
  var root = document.documentElement;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  var hero = $('#top'), stage = $('#lp-stage'), bar = $('#lp-bar'), mark = $('#lp-mark'), lists = $('#builds'), cue = $('.lp-cue');
  var holeCv = $('#lp-hole'), skyCv = $('#lp-sky'), cardsEl = $('#lp-cards');
  if (!hero || !stage || !bar || !mark || !lists || !holeCv || !skyCv || !cardsEl) return;
  /* the fail-safe in layouts/landing.njk already gave up (a script failed to load or threw): stay static */
  if (root.classList.contains('lp-off')) return;
  /* the scene failed to load: show the page as it is without script (every card and build stacked) */
  if (!window.Universe) { root.classList.remove('lp-js', 'lp-on'); root.classList.add('lp-off'); return; }
  root.classList.add('lp-on');

  var reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  var RM = reduceMQ.matches;
  function smooth(a, b, x) { var k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }

  /* ============ explorer: one build and one pair at a time, swapped in place ============ */
  /* Tabs choose a main build; "Other projects" (a tab that opens a menu) chooses the rest; the pair picker chooses
     the pair. Every change fades the old content out and the new in, eases the height, sends one comet from the
     control into the hole and says where the visitor now is. Selection follows focus (arrow keys). */
  var tabsW = $('.lp-tabsw', lists), tabsEl = $('[role=tablist]', lists), menu = $('#lp-other'), trig = $('.tb-other', lists);
  var tboV = trig ? $('.tbo-v', trig) : null, sayEl = $('#lp-say');
  var buildEls = $$('section.lp-build', lists);
  var IDS = buildEls.map(function (s) { return s.dataset.build; });
  var ITEMS = menu ? $$('[role=menuitemradio]', menu) : [];
  var mainTabs = $$('.tb[data-build]', tabsEl);
  /* TABS[i]: the row item that stands for build i (its own tab, or "Other projects") */
  var TABS = IDS.map(function (id) { return mainTabs.filter(function (t) { return t.dataset.build === id; })[0] || trig; });
  var st = { b: 0, p: 0, comets: 0, flying: 0 };
  function off() { return root.classList.contains('lp-off'); }
  function dzOf(s) { return $$(':scope > article.dz', s); }
  function pairsOf(s) { return $(':scope > .lp-pairs', s); }
  function clampPair(i, p) { return Math.max(0, Math.min(dzOf(buildEls[i]).length - 1, (+p || 0) | 0)); }

  /* the builds share one box, so a swap can ease its height; the box carries the gap above the first build */
  var stk = document.createElement('div');
  stk.className = 'lp-stk';
  buildEls[0].parentNode.insertBefore(stk, buildEls[0]);
  buildEls.forEach(function (s) { stk.appendChild(s); });
  /* the sliding underline under the chosen tab */
  var ind = document.createElement('span');
  ind.className = 'ind'; ind.setAttribute('aria-hidden', 'true');
  tabsEl.appendChild(ind);

  function markOn(i, p) {
    st.b = i; st.p = p;
    buildEls.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    dzOf(buildEls[i]).forEach(function (d, j) { d.classList.toggle('on', j === p); });
  }
  /* every change: the old part fades up and out (lifted out of the flow), the new one rises 8px into place,
     the box eases to its new height. A change during a fade first settles the one running. */
  var fadeT = 0;
  function settle() {
    clearTimeout(fadeT);
    $$('.lp-out', stk).forEach(function (o) { o.classList.remove('lp-out'); o.inert = false; o.removeAttribute('aria-hidden'); o.style.top = ''; });
    $$('.lp-in', stk).forEach(function (n) { n.classList.remove('lp-in'); });
    stk.classList.remove('lp-anim'); stk.style.height = '';
  }
  function swap(oldEl, newEl, apply) {
    settle();
    if (RM || !oldEl || oldEl === newEl || !stk.offsetHeight) { apply(); return; }
    var h0 = stk.offsetHeight, top = oldEl.getBoundingClientRect().top - stk.getBoundingClientRect().top;
    apply();
    oldEl.classList.add('lp-out'); oldEl.style.top = top + 'px'; oldEl.inert = true; oldEl.setAttribute('aria-hidden', 'true');
    newEl.classList.add('lp-in');
    var h1 = stk.offsetHeight;
    stk.style.height = h0 + 'px'; stk.classList.add('lp-anim'); void stk.offsetHeight;
    stk.style.height = h1 + 'px';
    newEl.classList.remove('lp-in');
    fadeT = setTimeout(settle, 300);
  }

  /* the sliding tab line */
  function placeInd(now) {
    var t = TABS[st.b]; if (!t) return;
    ind.classList.toggle('now', !!now || RM);
    ind.style.width = Math.max(10, t.offsetWidth - 24) + 'px';
    ind.style.transform = 'translateX(' + (t.offsetLeft + 12) + 'px)';
  }
  /* the row's edge fades (and, wide, its nudge arrows) while tabs are cut off on that side */
  function edges() {
    var max = tabsEl.scrollWidth - tabsEl.clientWidth;
    tabsW.classList.toggle('fl', tabsEl.scrollLeft > 2);
    tabsW.classList.toggle('fr', tabsEl.scrollLeft < max - 2);
  }
  function keepTabInView(t) {
    var pad = 56, l = t.offsetLeft, r = l + t.offsetWidth, sl = tabsEl.scrollLeft, w = tabsEl.clientWidth, to = null;
    if (l - pad < sl) to = Math.max(0, l - pad);
    else if (r + pad > sl + w) to = r + pad - w;
    if (to != null) tabsEl.scrollTo({ left: to, behavior: RM ? 'auto' : 'smooth' });
  }
  tabsEl.addEventListener('scroll', edges, { passive: true });
  /* the pair picker (phones) loses its edge fade once scrolled to its end */
  function pickEnd() { var k = pairsOf(buildEls[st.b]); if (k) k.classList.toggle('end', k.scrollLeft >= k.scrollWidth - k.clientWidth - 2); }
  stk.addEventListener('scroll', pickEnd, true);
  $$('.lp-nudge', tabsW).forEach(function (n) {
    n.addEventListener('click', function () { if (!off()) tabsEl.scrollBy({ left: +n.dataset.dir * tabsEl.clientWidth * .6, behavior: RM ? 'auto' : 'smooth' }); });
  });

  function bname(i) { var h = $('.lp-bname', buildEls[i]); return h ? h.textContent.trim() : ''; }
  function paintControls() {
    var cur = TABS[st.b], ob = cur === trig;
    $$('.tb', tabsEl).forEach(function (t) { var on = t === cur; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    ITEMS.forEach(function (m) { m.setAttribute('aria-checked', String(m.dataset.build === IDS[st.b])); });
    if (tboV) {
      /* "Other projects · Role Telemetry" once one of them is chosen; "Other projects" otherwise */
      tboV.hidden = !ob;
      tboV.textContent = '';
      if (ob) {
        var d = document.createElement('span'); d.className = 'tbo-d'; d.setAttribute('aria-hidden', 'true'); d.textContent = '·';
        var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = ': ';
        tboV.appendChild(d); tboV.appendChild(sr); tboV.appendChild(document.createTextNode(bname(st.b)));
      }
    }
    var pk = pairsOf(buildEls[st.b]);
    if (pk) $$('.pk', pk).forEach(function (k) { var on = +k.dataset.pair === st.p; k.setAttribute('aria-checked', String(on)); k.tabIndex = on ? 0 : -1; });
    placeInd(); edges();
  }
  /* the live region: "Ops Telemetry: Ops Telemetry and Reimagined Ops Calendar" (cleared first, so a repeat is heard) */
  var sayT = 0;
  function say(t) { if (!sayEl) return; clearTimeout(sayT); sayEl.textContent = ''; sayT = setTimeout(function () { sayEl.textContent = t; }, 40); }
  function where() {
    var d = dzOf(buildEls[st.b])[st.p], n = d && $('.dz-n', d), c = d && $('.dz-cn', d);
    return bname(st.b) + ': ' + (n ? n.textContent.trim() : '') + (c ? ' and ' + c.textContent.trim() : '');
  }

  /* one comet from the control just used (its side facing the hole) into the hole. The hole holds one comet at a
     time (a new one replaces it), so at most one is in flight. FLIGHT covers the longest flight measured at speed 1.8
     (launch to strike: 1.0-2.45 s at 1440 and 390). */
  var FLIGHT = 2500, flyT = 0;
  function comet(el) {
    if (RM || !hole || !el) return;
    var r = el.getBoundingClientRect(), bb = holeCv.getBoundingClientRect(), s = scaleNow || 1;
    if (!r.width || bb.bottom < 0 || bb.top > window.innerHeight) return;
    var x = G.wide ? r.right + 10 : r.left + r.width / 2, y = r.top + r.height / 2;
    x = Math.max(bb.left + 4, Math.min(bb.right - 4, x));
    y = Math.max(bb.top + 4, Math.min(bb.bottom - 4, y));
    /* the canvas may be scaled by the descent's transform: the hole reads `from` in its unscaled box */
    hole.pulse({ comet: true, speed: 1.8, from: { clientX: bb.left + (x - bb.left) / s, clientY: bb.top + (y - bb.top) / s } });
    st.comets++; st.flying = 1;
    clearTimeout(flyT); flyT = setTimeout(function () { st.flying = 0; }, FLIGHT);
  }

  function setBuild(i, el, p) {
    if (i < 0 || i === st.b) return;
    var oldS = buildEls[st.b], newS = buildEls[i];
    p = clampPair(i, p);
    swap(oldS, newS, function () { markOn(i, p); });
    paintControls(); keepTabInView(TABS[i]); pickEnd();
    comet(el); say(where());
  }
  function setPair(p, el) {
    p = clampPair(st.b, p);
    if (p === st.p) return;
    var ds = dzOf(buildEls[st.b]), b = st.b;
    swap(ds[st.p], ds[p], function () { markOn(b, p); });
    paintControls();
    comet(el); say(where());
  }
  /* for Task 6 (Case Studies, an arriving hash): show a build and pair, no comet */
  function select(id, p) {
    if (off()) return false;
    var i = IDS.indexOf(id);
    if (i < 0) return false;
    closeMenu(false);
    p = clampPair(i, p);
    if (i !== st.b) setBuild(i, null, p); else setPair(p, null);
    return true;
  }

  /* clicks */
  tabsEl.addEventListener('click', function (e) {
    var t = !off() && e.target.closest('.tb');
    if (t && t !== trig) setBuild(IDS.indexOf(t.dataset.build), t);
  });
  stk.addEventListener('click', function (e) {
    var k = !off() && e.target.closest('.pk');
    if (k && buildEls[st.b].contains(k)) setPair(+k.dataset.pair, k);
  });

  /* "Other projects": a menu button inside the tab row */
  function placeMenu() {
    var wr = tabsW.getBoundingClientRect(), tr = trig.getBoundingClientRect(), vw = root.clientWidth;
    var mw = menu.offsetWidth, left = Math.max(16, Math.min(vw - 16 - mw, tr.left));
    menu.style.left = Math.round(left - wr.left) + 'px';
  }
  function openMenu(focusAt) {
    if (!menu || off()) return;
    if (menu.hidden) {
      /* bring the trigger fully into the row's view first, so the panel opens right under it */
      var l = trig.offsetLeft, r = l + trig.offsetWidth, sl = tabsEl.scrollLeft, w = tabsEl.clientWidth;
      if (r + 8 > sl + w) tabsEl.scrollLeft = r + 8 - w; else if (l < sl) tabsEl.scrollLeft = Math.max(0, l - 8);
      menu.hidden = false; trig.setAttribute('aria-expanded', 'true');
      placeMenu();
      void menu.offsetWidth; menu.classList.add('on');
    }
    var k = ITEMS.findIndex(function (m) { return m.getAttribute('aria-checked') === 'true'; });
    if (focusAt === 'last') k = ITEMS.length - 1; else if (k < 0) k = 0;
    ITEMS[k].focus({ preventScroll: true });
  }
  function closeMenu(refocus) {
    if (!menu || menu.hidden) return;
    menu.classList.remove('on'); menu.hidden = true; trig.setAttribute('aria-expanded', 'false');
    if (refocus) trig.focus({ preventScroll: true });
  }
  function choose(m) {
    setBuild(IDS.indexOf(m.dataset.build), m);   /* the comet leaves from the item itself, before the panel closes */
    closeMenu(true);
  }
  if (menu && trig) {
    trig.addEventListener('click', function () { if (off()) return; if (menu.hidden) openMenu(); else closeMenu(false); });
    trig.addEventListener('keydown', function (e) {
      if (off()) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); openMenu('last'); }
    });
    menu.addEventListener('click', function (e) { var m = !off() && e.target.closest('[role=menuitemradio]'); if (m) choose(m); });
    menu.addEventListener('keydown', function (e) {
      if (off()) return;
      var i = ITEMS.indexOf(document.activeElement), n = ITEMS.length;
      var map = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: n - 1 };
      if (e.key in map) { e.preventDefault(); ITEMS[(map[e.key] + n) % n].focus({ preventScroll: true }); }
      else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); choose(ITEMS[i]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
      else if (e.key === 'Tab') closeMenu(true);   /* focus goes back to the trigger, then Tab moves on from there */
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault();
    });
    document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && !trig.contains(e.target)) closeMenu(false); });
    menu.addEventListener('focusout', function (e) { if (!menu.hidden && e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== trig) closeMenu(false); });
    tabsEl.addEventListener('scroll', function () { if (!menu.hidden) placeMenu(); }, { passive: true });
    window.addEventListener('resize', function () { closeMenu(false); });
  }

  /* keys: tabs take Left/Right/Home/End; the pair picker also takes Up/Down; selection follows focus */
  function roving(container, sel, horizontalOnly, pick) {
    container.addEventListener('keydown', function (e) {
      if (off()) return;
      var list = $$(sel, container), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 };
      if (!horizontalOnly) { map.ArrowDown = i + 1; map.ArrowUp = i - 1; }
      var n = map[e.key];
      if (n == null) return;
      e.preventDefault();
      var t = list[(n + list.length) % list.length];
      t.focus({ preventScroll: true }); pick(t);
    });
  }
  /* the trigger is part of the row's roving focus; landing on it opens nothing and changes nothing */
  roving(tabsEl, '.tb', true, function (t) { if (t !== trig) setBuild(IDS.indexOf(t.dataset.build), t); });
  $$('.lp-pairs', stk).forEach(function (k) { roving(k, '.pk', false, function (b) { setPair(+b.dataset.pair, b); }); });

  markOn(0, 0);
  paintControls();

  /* ============ scene: the sky and the hole ============ */
  Universe.mountSky(skyCv);
  var hole = null, holeKey = '', scaleNow = 1, markHole = null, FX = .5, FY = .5;
  /* the hole's canvas is scaled by a CSS transform during the descent: the starfield's lens follows the drawn hole */
  function wrapLens(h, cv, scaleFn, fx, fy) {
    var orig = h._lens;
    h._lens = function () {
      var L = orig(); if (!L) return L;
      var b = cv.getBoundingClientRect(), s = scaleFn(), ro = L.ripOff;
      L.x = b.left + b.width * fx(); L.y = b.top + b.height * fy();
      L.RLb *= s; L.th4 *= s * s; L.rs *= s;
      L.ripOff = function (d) { return ro(d / s) * s; };
      return L;
    };
  }
  var UNIT = 5.7 * 31 * 1.1;           /* disk radius at size 1, CSS px */
  var DMAX = 210;                      /* the largest disk radius: about 420px across at 1440 x 900 */
  var G = {};
  /* wide: the canvas's right, top and bottom edges fade into the sky, so no straight edge shows during the descent
     (canvas-local px; the left stays clear, where the comets start) */
  function maskHole(W, H, hx, D) {
    var s = holeCv.style;
    if (!G.wide) {
      s.webkitMaskImage = s.maskImage = s.webkitMaskComposite = s.maskComposite = s.webkitMaskSize = s.maskSize = s.webkitMaskRepeat = s.maskRepeat = '';
      return;
    }
    /* an eased ramp (no visible knee where the fade starts or ends) */
    function ramp(a, b, dir) {
      var A = [1, .93, .75, .5, .25, .07, 0], out = [];
      A.forEach(function (v, k) { out.push('rgba(0,0,0,' + (dir ? v : 1 - v) + ') ' + (a + (b - a) * k / 6).toFixed(1) + 'px'); });
      return out.join(',');
    }
    /* the hole's warm light reaches zero at 2.3 disk radii; the fade starts there, so it never reshapes the glow */
    var x0 = Math.round(Math.min(hx + D * 2.3, W - 24));
    var m = 'linear-gradient(90deg,' + ramp(x0, W, 1) + '),' +
      'linear-gradient(180deg,' + ramp(0, 60, 0) + ',' + ramp(H - 80, H, 1) + ')';
    s.webkitMaskImage = m; s.maskImage = m;
    s.webkitMaskSize = s.maskSize = '100% 100%';
    s.webkitMaskRepeat = s.maskRepeat = 'no-repeat';
    s.webkitMaskComposite = 'source-in'; s.maskComposite = 'intersect';
  }
  function placeHole(S, W, H, hx, hy, D) {
    holeCv.style.width = W + 'px'; holeCv.style.height = H + 'px';
    holeCv.style.transformOrigin = hx + 'px ' + hy + 'px';
    maskHole(W, H, hx, D);
    var key = [S.toFixed(3), W, H, Math.round(hx), Math.round(hy)].join('|');
    if (key === holeKey) return;
    holeKey = key; FX = hx / W; FY = hy / H;
    if (hole) hole.destroy();
    hole = Universe.mountHole(holeCv, { size: S, infall: 60, cx: FX, cy: FY });
    wrapLens(hole, holeCv, function () { return scaleNow; }, function () { return FX; }, function () { return FY; });
  }
  function mountMark(m) {   /* reduced motion only: a still hole in the first screen */
    var key = m.toFixed(3);
    if (markHole && mark.dataset.k === key) return;
    if (markHole) { markHole.destroy(); mark.innerHTML = ''; }
    mark.dataset.k = key;
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    var side = Math.ceil(UNIT * 2.3 * 2 * m) + 6;
    cv.style.width = cv.style.height = side + 'px';
    mark.appendChild(cv);
    markHole = Universe.mountHole(cv, { size: m, infall: 60 });
    wrapLens(markHole, cv, function () { return 1; }, function () { return .5; }, function () { return .5; });
  }
  function unmountMark() { if (markHole) { markHole.destroy(); markHole = null; mark.innerHTML = ''; delete mark.dataset.k; } }

  /* ============ layout ============ */
  function layout() {
    var vw = root.clientWidth, vh = window.innerHeight, wide = vw >= 760;
    var barH = bar.offsetHeight, hx, hy, D, D1, H, stageH = 0, boxH = 0;
    G.wide = wide; G.vw = vw; G.vh = vh;
    if (wide) {
      stageH = Math.max(560, vh - barH);
      var padX = vw >= 1200 ? 64 : 40;
      /* the first-screen hole keeps exactly the size the approved top gives it */
      var oldW = Math.min(600, Math.round(vw * .5)), oldGap = vw >= 1200 ? 48 : 28;
      var oldD = Math.min(DMAX, (vw - padX - (padX + oldW + oldGap)) * .36, stageH * .3);
      D1 = Math.min(DMAX, vw * .146, vh * .235, oldD);
      /* the feature takes the left two-thirds, the hole the centre of the right third */
      var inner = vw - 2 * padX, gapX = vw >= 1200 ? 56 : 40;
      var featW = Math.round(inner * 2 / 3 - gapX / 2);
      var holeL = padX + featW + gapX, holeR = vw - padX;
      hx = Math.round((holeL + holeR) / 2); hy = Math.round(stageH / 2);
      D = Math.max(D1, Math.min(DMAX, (holeR - holeL) * .46, stageH * .3));
      H = stageH;
      stage.style.setProperty('--stageH', stageH + 'px');
      stage.style.setProperty('--barH', barH + 'px');
      stage.style.setProperty('--padX', padX + 'px');
      stage.style.setProperty('--featW', featW + 'px');
      stage.style.setProperty('--innerW', inner + 'px');
      /* tight above the tabs, so the whole dossier fits the first view of the explorer at 1440 x 900 */
      stage.style.setProperty('--exTop', Math.round(Math.max(24, Math.min(56, stageH * .035))) + 'px');
    } else {
      D = Math.min(DMAX, (vw - 40) / 2 * .78);
      D1 = D;
      boxH = Math.round(D * 2.05);
      hx = vw / 2; hy = boxH / 2;
      H = boxH + 480;               /* covers the tabs and the build name, where the comets start; its foot fades out */
      stage.style.setProperty('--boxH', boxH + 'px');
    }
    /* phones: the canvas also reaches up past the hole's warm light (2.3 disk radii), so its top edge never cuts the glow */
    var ext = wide ? 0 : Math.round(D * 1.4);
    holeCv.style.top = wide ? '' : -ext + 'px';
    mark.style.width = Math.round(D1 * 2.24) + 'px';
    mark.style.height = Math.round(D1 * 1.2) + 'px';
    /* the first screen: hole, name, card and links sit as one group, a little above centre, with room for the cue below */
    hero.style.paddingTop = '0px';
    var groupH = hero.offsetHeight + bar.offsetHeight + parseFloat(getComputedStyle(bar).marginTop);
    hero.style.paddingTop = Math.max(16, Math.round((vh - groupH - 56) / 2)) + 'px';
    /* wide: the canvas runs past the viewport's right edge (main clips it) so the hole's glow has room to fade out */
    placeHole(D / UNIT, wide ? Math.max(vw, Math.round(hx + D * 2.9)) : vw, H + ext, hx, hy + ext, D);
    G.hx = hx; G.hy = hy; G.barH = barH; G.D = D; G.D1 = D1;

    /* the descent: from the hole in the first screen to its place beside the explorer */
    var prev = holeCv.style.transform; holeCv.style.transform = '';
    var mr = mark.getBoundingClientRect(), sr = stage.getBoundingClientRect(), sy = window.scrollY;
    holeCv.style.transform = prev;
    G.markX = mr.left + mr.width / 2; G.markY = mr.top + mr.height / 2 + sy;
    G.tgtX = sr.left + hx; G.tgtY = sr.top + sy + hy;
    G.T = Math.max(1, sr.top + sy - barH);
    G.finalY = G.tgtY - G.T;
    G.s0 = D1 / D;
    /* the bar's natural top (once stuck, its own offsetTop reports the stuck place): just under the hero */
    G.N0 = hero.offsetTop + hero.offsetHeight + parseFloat(getComputedStyle(bar).marginTop);
    if (RM) mountMark(D1 / UNIT); else unmountMark();
    /* the tab underline, the tab row's edge fades and the pair picker's end fade follow the new sizes */
    placeInd(true); edges(); pickEnd();
    update();
  }

  /* ============ scroll: the descent ============ */
  var ticking = false, heroAway = false;
  function update() {
    ticking = false;
    var y = window.scrollY, p = RM ? 1 : Math.max(0, Math.min(1, y / G.T)), e = smooth(0, 1, p);
    bar.classList.toggle('stuck', y >= G.N0 - .5);
    heroAway = Math.max(0, Math.min(1, y / G.T)) > .3;
    /* Task 6: on phones the AI button parks beside the footer once the explorer reaches it */
    if (RM) { scaleNow = 1; holeCv.style.transform = ''; return; }
    var sx = G.markX + (G.tgtX - G.markX) * e;
    var syScreen = G.markY + (G.finalY - G.markY) * e;
    var docY = syScreen + Math.min(y, G.T);
    scaleNow = G.s0 + (1 - G.s0) * e;
    holeCv.style.transform = scaleNow > .9999 && Math.abs(docY - G.tgtY) < .05 ? '' : 'translate(' + (sx - G.tgtX).toFixed(1) + 'px,' + (docY - G.tgtY).toFixed(1) + 'px) scale(' + scaleNow.toFixed(4) + ')';
    hero.style.opacity = (1 - smooth(.08, .5, p)).toFixed(3);
    if (cue) cue.style.opacity = (1 - smooth(0, .1, p)).toFixed(3);
    lists.style.opacity = smooth(.5, .92, p).toFixed(3);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  var rsT = 0;
  window.addEventListener('resize', function () { clearTimeout(rsT); rsT = setTimeout(layout, 120); });

  /* ============ cards: one at a time, a calm cross-fade every 4.32 s ============ */
  var DUR = 4320, CI = 0, elapsed = 0, lastT = 0, hoverP = false, focusP = false;
  var cardEls = $$('.lp-card', cardsEl), deck = $('.lp-deck', cardsEl), NC = cardEls.length;
  function showCard(i) {
    if (i === CI) return;
    CI = i; elapsed = 0;
    deck.setAttribute('aria-live', 'off');   /* automatic changes are not announced */
    cardEls.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    /* the hole quietly acknowledges each new capability: one plain pulse, flaring on the side that faces the card */
    if (!RM && hole && !heroAway) hole.pulse({ angle: Math.PI / 2, delay: .7 });
  }
  /* paused while the pointer is on the visible words or focus is inside, offscreen (the hero scrolled away) and in hidden tabs */
  function paused() { return hoverP || focusP || document.hidden || heroAway; }
  function tick(t) {
    requestAnimationFrame(tick);
    var dt = lastT ? Math.min(100, t - lastT) : 0; lastT = t;
    if (RM || NC < 2 || paused()) return;
    elapsed += dt;
    if (elapsed >= DUR) showCard((CI + 1) % NC);
  }
  cardsEl.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') hoverP = !!(e.target.closest && e.target.closest('.lp-card.on h2, .lp-card.on p')); });
  cardsEl.addEventListener('pointerleave', function () { hoverP = false; });
  cardsEl.addEventListener('focusin', function () { focusP = true; });
  cardsEl.addEventListener('focusout', function (e) { if (!cardsEl.contains(e.relatedTarget)) focusP = false; });
  requestAnimationFrame(tick);

  /* ============ fly (Task 6 replaces this with the 1.5 s glide) ============ */
  function flyTo(y) {
    window.scrollTo({ top: y, behavior: 'instant' });
    return Promise.resolve();
  }

  reduceMQ.addEventListener && reduceMQ.addEventListener('change', function (e) {
    RM = e.matches;
    if (RM) { hero.style.opacity = ''; lists.style.opacity = ''; if (cue) cue.style.opacity = ''; }
    layout();
  });

  layout();
  /* window.Landing is the ready signal: from here on the fail-safe in layouts/landing.njk ignores script errors */
  window.Landing = {
    state: function () {
      return { card: CI, build: buildEls[st.b] ? buildEls[st.b].dataset.build : null, pair: st.p, comets: st.comets, flying: st.flying };
    },
    select: select,
    flyTo: flyTo,
    /* for tests: the explorer hole's handle (coreRect) */
    _hole: function () { return hole; }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();
