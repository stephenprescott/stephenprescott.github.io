/* landing.js · the v2 landing page (/), ported from the approved mockup .superpowers/landing-mockups/v2/round-7/dossier.html.
   Enhances the server-rendered markup (partials/landing.njk); without this script the page is complete and static.
   Needs universe.js (window.Universe) for the sky and the hole: without it the page stays static and stacked.

   Sections, in order (later tasks slot into the marked places):
     scene     the sky and the hole canvas; the still first-screen hole under reduced motion
     layout    places and scales the hole for the descent; sizes the stage
     scroll    the scroll-linked descent: hero fade, hole travel, sticky bar
     cards     the rotating capability cards
     explorer  one build and one pair at a time (Task 5: tabs, menu, pairs, comets)
     fly       the fly-down (Task 6: flyTo, the orange links, arriving hashes, the AI button)

   window.Landing = { state() -> { card, build, pair, comets, flying }, flyTo(y) -> Promise<void> }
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

  /* ============ explorer state (Task 5 fills in the behaviour) ============ */
  var buildEls = $$('section.lp-build', lists);
  var st = { b: 0, p: 0, comets: 0, flying: 0 };
  function showBuild(i, p) {
    st.b = i; st.p = p || 0;
    buildEls.forEach(function (s, k) {
      s.classList.toggle('on', k === i);
      $$(':scope > article.dz', s).forEach(function (d, j) { d.classList.toggle('on', k === i && j === st.p); });
    });
  }
  showBuild(0, 0);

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
    /* Task 5: the tab underline, the tab row's edge fades and the pair picker's end fade are re-placed here */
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
    flyTo: flyTo,
    /* for tests: the explorer hole's handle (coreRect) */
    _hole: function () { return hole; }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();
