/* Copied unchanged from the approved v2 landing mockups (.superpowers/landing-mockups/v2/base/universe.js). */
/* universe.js · the round-11 sky and black hole, as a small reusable base for the v2 landing mockups.
   Vanilla JS, no libraries. Exposes window.Universe:

     Universe.mountSky(canvas, opts)  -> { start(), stop(), destroy() }
       The page-wide drifting starfield (round-11 #bg): faint twinkling stars with scroll parallax, slow dust,
       and the stars near any mounted hole are lensed round it. opts: { lens: true }.

     Universe.mountHole(canvas, opts) -> { pulse(o), start(), stop(), setHover(v), coreRect(), destroy() }
       The round-11 "Einstein Ring" black hole: lensed deep field with the cyan haze nebula, disk gas, grains,
       photon ring, glow, plasma wisps and the infall sparkles. The canvas sizes itself to its CSS box.
       opts: { size: 1, tilt: -7, cx: .5, cy: .5, infall: 75, comets: false }

   Ported from round-11/full-page.html (script 1). Streams, sparkles along streams, constellations, layoutZenith,
   ghost items, hover hot-zones and the mockup controls are gone; the physics and look of the hole are unchanged. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, D2R = Math.PI / 180;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function rgba(r, g, b, a) { return 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
  function cubic(a, b, c, d, n, out) {
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, E = t * t * t;
      out.push([A * a[0] + B * b[0] + C * c[0] + E * d[0], A * a[1] + B * b[1] + C * c[1] + E * d[1]]);
    }
    return out;
  }
  function resample(raw, M) {
    var cum = [0], i, N = raw.length - 1;
    for (i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    var len = cum[N] || 1, X = new Float32Array(M), Y = new Float32Array(M), k = 0;
    for (i = 0; i < M; i++) {
      var dd = len * i / (M - 1);
      while (k < N - 1 && cum[k + 1] < dd) k++;
      var f = (dd - cum[k]) / ((cum[k + 1] - cum[k]) || 1);
      X[i] = raw[k][0] + (raw[k + 1][0] - raw[k][0]) * f;
      Y[i] = raw[k][1] + (raw[k + 1][1] - raw[k][1]) * f;
    }
    return { X: X, Y: Y, M: M, len: len };
  }

  /* ============ value noise (the turbulence, the plasma wisps) ============ */
  function hash3(i, j, k) {
    var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    var a = hash3(xi, yi, zi), b = hash3(xi + 1, yi, zi), c = hash3(xi, yi + 1, zi), d = hash3(xi + 1, yi + 1, zi);
    var e = hash3(xi, yi, zi + 1), f = hash3(xi + 1, yi, zi + 1), g = hash3(xi, yi + 1, zi + 1), h = hash3(xi + 1, yi + 1, zi + 1);
    var x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
    var y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
    return y1 + (y2 - y1) * w;
  }
  function fbm(x, y, z) { return vnoise(x, y, z) * .62 + vnoise(x * 2.07 + 5.2, y * 2.07 + 1.3, z * 1.6 + 3.1) * .38; }

  /* ============ sprites (shared) ============ */
  function sprite(r, g, b, w) {
    var c = document.createElement('canvas'); c.width = c.height = 48;
    var x = c.getContext('2d'), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, w || 'rgba(255,255,255,1)');
    gr.addColorStop(.12, 'rgba(' + r + ',' + g + ',' + b + ',.95)');
    gr.addColorStop(.34, 'rgba(' + r + ',' + g + ',' + b + ',.26)');
    gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); return c;
  }
  var SPW, SPC, SPO, SPH;
  function makeSprites() {
    if (SPW) return;
    SPW = sprite(206, 218, 234); SPC = sprite(79, 216, 235); SPO = sprite(255, 146, 100, 'rgba(255,214,190,1)');
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.16, 'rgba(255,240,220,.7)'); gr.addColorStop(.45, 'rgba(255,196,150,.2)'); gr.addColorStop(1, 'rgba(255,170,120,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); SPH = c;
  }

  /* ============ disk physics constants and colour (shared, from round-11) ============ */
  var INC = .16;    /* how far the disk is tipped towards us: nearly edge-on */
  var WOUT = -.2;   /* angular speed of the outer disk (rad/s); negative: the left side moves towards us (Doppler-bright) */
  /* gravity along a path: slow far out, faster and faster towards the hole (the comet uses it) */
  function accel(u) { return .3 + 3.7 * Math.pow(u, 2.2); }
  /* temperature palette, hottest first: blue-white (approaching, inner) to the accent orange (receding, outer) */
  var PAL = [[200, 236, 255], [255, 255, 255], [255, 241, 222], [255, 212, 168], [255, 172, 124], [255, 138, 92]];
  var TCOL = PAL.map(function (p) { return 'rgb(' + p.join(',') + ')'; });
  function tempU(cs, f) { return clamp((.95 + f + .95 * cs) / 2.9, 0, 1); }
  function palRGB(u) { var x = u * 5, i = Math.min(4, x | 0), f = x - i, a = PAL[i], b = PAL[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
  /* relativistic beaming: the side coming towards us is far brighter than the side going away */
  function dop(cs) { var q = 1 - .42 * cs; return q * q * q * .714; }
  /* emissivity: the inner disk is hotter */
  function emis(f) { return .3 + (1 - f) * (1 - f); }
  /* light (any brightness) to a colour + alpha pixel that adds onto the sky; over-bright light runs to white */
  function px32(R, G, B) {
    var m = R > G ? (R > B ? R : B) : (G > B ? G : B);
    if (m < 1) return 0;
    var tm = 255 * (1 - Math.exp(-m / 210)), s0 = tm / m, ex = m > 420 ? smooth(420, 1400, m) * .3 : 0;
    R *= s0; G *= s0; B *= s0; m = tm;
    if (ex) { R += (m - R) * ex; G += (m - G) * ex; B += (m - B) * ex; }
    var s = 255 / m;
    return ((m | 0) << 24) | (((B * s) | 0) << 16) | (((G * s) | 0) << 8) | ((R * s) | 0);
  }
  /* fine ringlets with gaps */
  var RINGS = [[0, .06, .6], [.08, .19, 1], [.21, .25, .55], [.27, .41, .9], [.44, .46, .4], [.49, .63, .78], [.66, .69, .38], [.72, .85, .6], [.88, .9, .32], [.93, 1, .38]];

  /* ============ the disk's gas: a turbulent texture in the disk's own polar frame (shared, size-independent) ============
     One row per radius, one column per angle. Each row slides at its own Keplerian speed, so clumps and filaments shear into
     streaks as they orbit. A pattern lives for TP seconds, then a fresh one fades in over it (two phases, crossfaded). */
  var TNR = 96, TNA = 1024, TMASK = TNA - 1, TEX = null, TP = 26, ROWOM = new Float32Array(TNR);
  function ringDen(f) {
    var d = 0;
    for (var i = 0; i < RINGS.length; i++) { var r = RINGS[i]; d = Math.max(d, r[2] * smooth(r[0] - .014, r[0] + .014, f) * (1 - smooth(r[1] - .014, r[1] + .014, f))); }
    return Math.max(.16, d) * (1 - .6 * smooth(.86, 1, f));
  }
  function makeTex() {
    if (TEX) return;
    TEX = new Float32Array(TNR * TNA);
    var ca = new Float32Array(TNA), sa = new Float32Array(TNA), q0 = 1.28 / 5.7, r, c, s, spots = [];
    for (c = 0; c < TNA; c++) { ca[c] = Math.cos(c / TNA * TAU); sa[c] = Math.sin(c / TNA * TAU); }
    for (r = 0; r < TNR; r++) {
      var f = r / (TNR - 1), rr = q0 + (1 - q0) * f, Rn = 2.6 + 6 * rr, den = ringDen(f);
      ROWOM[r] = WOUT * Math.pow(1 / rr, 1.5);
      for (c = 0; c < TNA; c++) {
        var x = ca[c], y = sa[c];
        var n1 = fbm(x * Rn + 7.3, y * Rn - 2.1, f * 26);
        var n2 = vnoise(x * Rn * 2.6 + 1.7, y * Rn * 2.6 + 9.1, f * 64 + 4.4);
        var rd = 1 - Math.abs(2 * n2 - 1); rd *= rd; rd *= rd; rd *= rd;
        var n3 = vnoise(x * Rn * .45 + 4.2, y * Rn * .45 - 6.1, f * 7 + 2.2);
        var base = smooth(.28, .8, n1);
        TEX[r * TNA + c] = den * (.08 + .95 * base + .5 * rd * (.3 + base)) * (.45 + 1.1 * n3);
      }
    }
    /* hot spots: compact bright knots, stretched along the orbit */
    for (s = 0; s < 26; s++) spots.push({ f: Math.pow(Math.random(), 1.4), a: Math.random() * TNA, sf: .01 + Math.random() * .025, sa: .05 + Math.random() * .3, A: .5 + Math.random() * 1.5 });
    spots.forEach(function (sp) {
      var r0 = Math.max(0, Math.floor((sp.f - 3 * sp.sf) * (TNR - 1))), r1 = Math.min(TNR - 1, Math.ceil((sp.f + 3 * sp.sf) * (TNR - 1)));
      var cw = Math.ceil(3 * sp.sa / TAU * TNA), c0 = Math.round(sp.a);
      for (var rw = r0; rw <= r1; rw++) {
        var df = (rw / (TNR - 1) - sp.f) / sp.sf, dn = .5 + .5 * ringDen(rw / (TNR - 1));
        for (var dc = -cw; dc <= cw; dc++) {
          var da = dc / TNA * TAU / sp.sa, cc = ((c0 + dc) % TNA + TNA) % TNA;
          TEX[rw * TNA + cc] += sp.A * Math.exp(-(df * df + da * da)) * dn;
        }
      }
    });
  }

  /* ---- the disk's own light: blurred into a glow (shared helpers) ---- */
  function blurInto(x, src, r, a) {
    if ('filter' in x) { x.filter = 'blur(' + r.toFixed(1) + 'px)'; x.globalAlpha = a; x.drawImage(src, 0, 0); x.filter = 'none'; x.globalAlpha = 1; return; }
    for (var i = 0; i < 12; i++) { var an = i / 12 * TAU; x.globalAlpha = a / 12; x.drawImage(src, Math.cos(an) * r * .6, Math.sin(an) * r * .6); }
    x.globalAlpha = 1;
  }
  /* the glow is painted as light on black, then turned into colour + alpha so it can be added over the sky */
  function toAlpha(cv) {
    var x = cv.getContext('2d'), im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
    for (var i = 0; i < d.length; i += 4) {
      var m = Math.max(d[i], d[i + 1], d[i + 2]);
      if (!m) { d[i + 3] = 0; continue; }
      var s = 255 / m; d[i] = d[i] * s; d[i + 1] = d[i + 1] * s; d[i + 2] = d[i + 2] * s; d[i + 3] = m;
    }
    x.putImageData(im, 0, 0);
  }

  /* every live hole, so the page's starfield can bend round each one */
  var HOLES = [];

  /* ======================================================================================================
     mountHole: one black hole on one canvas
     ====================================================================================================== */
  function mountHole(canvas, opts) {
    opts = opts || {};
    makeSprites(); makeTex();
    var size = +opts.size > 0 ? +opts.size : 1;
    var K = 1.1 * size;   /* round-11 desktop hero draws the hole at k = 1.1 */
    var TILT = (opts.tilt == null ? -7 : +opts.tilt) * D2R, CTL = Math.cos(TILT), STL = Math.sin(TILT);
    var CXF = opts.cx == null ? .5 : +opts.cx, CYF = opts.cy == null ? .5 : +opts.cy;
    var RATE = opts.infall == null ? 75 : Math.max(0, +opts.infall);
    var COMETS = !!opts.comets;
    /* the nebula, locked to the approved round-11 setting */
    var NEB = .6, AREA = 1, CS = 1;   /* NTYPE 'haze', NCOL 'cyan' */
    var cx2 = canvas.getContext('2d');
    var reduce = reduceMQ.matches;
    var F = { W: 0, H: 0, core: null, k: K, ks: Math.max(.75, K), compact: false, t: 0, run: false, raf: 0, last: 0, inView: true, want: true, dpr: 1,
      rs: 31, rin: 40, D: 177, G: 240, RL: 310, RW: 310, thE: 54, disk: null, wsp: [], glowB: null, glowF: null, bound: null,
      heat: new Float32Array(96), e: .3, flare: 0, pr: 0, hov: 0, hovT: 0, rips: [], lands: [], comet: null, nextC: 4.5,
      cTrail: null, cTrailA: 0, warm: false, geoKey: '', drift: 0, fc: 0, parts: [], entries: [], acc: 0, pend: [], dead: false };
    var SA = new Float32Array(TNR), SB2 = new Float32Array(TNR), TW = [1, 0];

    /* ---------- geometry: the hole in its own frame (x right, y down) turned by TILT ----------
       The disk is a flat ring seen nearly edge-on: a point (rho, ph) on the near half (sin ph >= 0) is drawn where it is, squashed
       by INC. A point on the far half is lensed up over the shadow towards a tight band hugging the photon ring, and the same
       far-half light makes a thin secondary image under the shadow. */
    var LP = [0, 0, 0];
    function lensXY(rho, ph) {
      var cs = Math.cos(ph), sn = Math.sin(ph);
      if (sn >= 0) { LP[0] = rho * cs; LP[1] = rho * sn * INC; LP[2] = 0; return LP; }
      var w = Math.pow(-sn, .7), bl = F.rs * 1.05 + (rho - F.rin) * .21, b = rho + (bl - rho) * w;
      LP[0] = b * cs; LP[1] = b * sn * (INC + (1 - INC) * w); LP[2] = w; return LP;
    }
    function secXY(rho, ph) { var b2 = F.rs * 1.02 + (rho - F.rin) * .045; LP[0] = b2 * Math.cos(ph) * .985; LP[1] = -b2 * Math.sin(ph); return LP; }
    function toLocal(x, y) { var dx = x - F.core.x, dy = y - F.core.y; return [dx * CTL + dy * STL, -dx * STL + dy * CTL]; }
    function toScreen(lx, ly) { return [F.core.x + lx * CTL - ly * STL, F.core.y + lx * STL + ly * CTL]; }

    /* the outline of the disk-plus-halo as seen on screen: radius and disk angle for every screen direction */
    function buildBound() {
      var NB = 720, R = new Float32Array(NB), P = new Float32Array(NB), ok = new Uint8Array(NB), i, j;
      for (i = 0; i < 6000; i++) {
        var ph = -Math.PI + TAU * i / 6000, q = lensXY(F.D, ph), r = Math.hypot(q[0], q[1]);
        var b = Math.floor((Math.atan2(q[1], q[0]) + Math.PI) / TAU * NB) % NB;
        if (!ok[b] || r > R[b]) { R[b] = r; P[b] = ph; ok[b] = 1; }
      }
      for (i = 0; i < NB; i++) if (!ok[i]) {
        for (j = 1; j < NB / 2; j++) {
          var a = (i + j) % NB, c = (i - j + NB) % NB;
          if (ok[a]) { R[i] = R[a]; P[i] = P[a]; break; }
          if (ok[c]) { R[i] = R[c]; P[i] = P[c]; break; }
        }
      }
      F.bound = { R: R, P: P, NB: NB };
    }
    function boundBin(lx, ly) { var B = F.bound; return Math.floor((Math.atan2(ly, lx) + Math.PI) / TAU * B.NB) % B.NB; }
    function inHole(x, y) { var L = toLocal(x, y); return Math.hypot(L[0], L[1]) <= F.bound.R[boundBin(L[0], L[1])]; }
    /* the disk angle seen at the drawn edge in a local screen direction (radians) */
    function edgePhase(a) { return F.bound.P[boundBin(Math.cos(a), Math.sin(a))]; }

    /* ---- the disk: every grain on its own Keplerian orbit (inner grains run faster) ---- */
    var PX, PY, PA, DS, S2X, S2Y, S2A, KEY, ORD, BC = new Int32Array(12), BO = new Int32Array(12), BP = new Int32Array(12);
    function makeDisk() {
      var total = F.compact ? 700 : 1500, wsum = 0, tmp = [], k = F.k;
      RINGS.forEach(function (r) { wsum += (r[1] - r[0]) * r[2]; });
      RINGS.forEach(function (r) {
        var n = Math.round(total * (r[1] - r[0]) * r[2] / wsum);
        for (var i = 0; i < n; i++) {
          var f = r[0] + (r[1] - r[0]) * Math.random(), rho = F.rin + (F.D - F.rin) * f;
          tmp.push({ f: f, rho: rho, phi: Math.random() * TAU, om: WOUT * Math.pow(F.D / rho, 1.5) * (.96 + Math.random() * .08),
            sz: (.5 + Math.pow(Math.random(), 3) * 1.25) * Math.max(.8, k), al: (.22 + Math.random() * .55) * (.6 + .4 * r[2]),
            sp: .6 + Math.random() * 2.4, p2: Math.random() * TAU });
        }
      });
      var n = tmp.length, d = { n: n, f: new Float32Array(n), rho: new Float32Array(n), phi: new Float32Array(n), om: new Float32Array(n),
        sz: new Float32Array(n), al: new Float32Array(n), em: new Float32Array(n), sp: new Float32Array(n), p2: new Float32Array(n) };
      tmp.forEach(function (g, i) { d.f[i] = g.f; d.rho[i] = g.rho; d.phi[i] = g.phi; d.om[i] = g.om; d.sz[i] = g.sz; d.al[i] = g.al; d.em[i] = emis(g.f); d.sp[i] = g.sp; d.p2[i] = g.p2; });
      F.disk = d;
      PX = new Float32Array(n); PY = new Float32Array(n); PA = new Float32Array(n); DS = new Float32Array(n);
      S2X = new Float32Array(n); S2Y = new Float32Array(n); S2A = new Float32Array(n); KEY = new Uint8Array(n); ORD = new Int32Array(n);
    }
    /* the plasma corona: faint wisps in a flattened haze round the hole */
    function makeWisps() {
      F.wsp = [];
      for (var i = 0, n = F.compact ? 50 : 96; i < n; i++) F.wsp.push({ a: Math.random() * TAU, r0: 1.12 + Math.random() * 1.2, len: .4 + Math.random() * .8, sd: Math.random() * 50 });
    }

    /* where each row's gas pattern has slid to at time t (both crossfade phases) */
    function prepTex(t) {
      var pa = t / TP, ea = Math.floor(pa), fa = pa - ea, pb = pa + .5, eb = Math.floor(pb), fb = pb - eb, Kc = TNA / TAU;
      TW[0] = 1 - Math.abs(2 * fa - 1); TW[1] = 1 - TW[0];
      var oa = hash3(ea, 3, 7) * TNA, ob = hash3(eb, 11, 5) * TNA;
      for (var r = 0; r < TNR; r++) {
        var s1 = (oa - ROWOM[r] * fa * TP * Kc) % TNA, s2 = (ob - ROWOM[r] * fb * TP * Kc) % TNA;
        SA[r] = s1 < 0 ? s1 + TNA : s1; SB2[r] = s2 < 0 ? s2 + TNA : s2;
      }
    }
    function texAt(r, c) {
      var c1 = c + SA[r], c2 = c + SB2[r], b = r * TNA;
      return TEX[b + ((c1 | 0) & TMASK)] * TW[0] + TEX[b + ((c2 | 0) & TMASK)] * TW[1];
    }

    /* the disk's pixels: every screen pixel of the disk (near side, lensed far side, thin secondary image) is traced back once
       to the disk radius and angle it shows, with its Doppler colour and brightness. Each frame only looks the gas up. */
    var DM = null;
    function buildDiskMap() {
      var bs = Math.min(F.dpr, 1.5), rs = F.rs, rin = F.rin, D = F.D, DK = .95;
      var XB = D * 1.02 + 3, YT = rs * 1.05 + (D - rin) * .21 + 5, YB = Math.max(D * INC, rs * 1.02 + (D - rin) * .045) + 5;
      var W = Math.ceil(2 * XB * bs), H = Math.ceil((YT + YB) * bs), N = W * H;
      var lay = [0, 1].map(function () { var o = { row: new Int16Array(N), col: new Float32Array(N), cnt: new Uint16Array(N), w: new Float32Array(N * 3) }; o.row.fill(-1); return o; });
      var NRf = Math.ceil((D - rin) * bs * 1.6), NAf = Math.ceil(TAU * D * bs * 1.6), ia, ir;
      function put(L, x, y, f, col, cs, I) {
        var px = Math.floor((x + XB) * bs), py = Math.floor((y + YT) * bs);
        if (px < 0 || py < 0 || px >= W || py >= H) return;
        var i = py * W + px, u = tempU(cs, f) * 5, k0 = Math.min(4, u | 0), fr = u - k0, A = PAL[k0], B = PAL[k0 + 1], e = emis(f) * I;
        L.cnt[i]++;
        L.w[3 * i] += (A[0] + (B[0] - A[0]) * fr) * e; L.w[3 * i + 1] += (A[1] + (B[1] - A[1]) * fr) * e; L.w[3 * i + 2] += (A[2] + (B[2] - A[2]) * fr) * e;
        if (L.row[i] < 0 || Math.random() * L.cnt[i] < 1) { L.row[i] = Math.round(f * (TNR - 1)); L.col[i] = col; }
      }
      for (ia = 0; ia < NAf; ia++) {
        var ph = TAU * (ia + .5) / NAf, cs = Math.cos(ph), sn = Math.sin(ph), col = ph / TAU * TNA, dp = dop(cs);
        if (sn >= 0) {
          for (ir = 0; ir < NRf; ir++) { var f = (ir + .5) / NRf, rho = rin + (D - rin) * f; put(lay[1], rho * cs, rho * sn * INC, f, col, cs, dp); }
        } else {
          var s = -sn, w = Math.pow(s, .7), sq = INC + (1 - INC) * w, I = dp * (1 + .2 * w), I2 = I * .6 * Math.sqrt(s);
          for (ir = 0; ir < NRf; ir++) {
            var f2 = (ir + .5) / NRf, rho2 = rin + (D - rin) * f2, bl = rs * 1.05 + (rho2 - rin) * .21, b = rho2 + (bl - rho2) * w;
            put(lay[0], b * cs, b * sn * sq, f2, col, cs, I);
            if (!(ir & 1)) { var b2 = rs * 1.02 + (rho2 - rin) * .045; put(lay[0], b2 * cs * .985, b2 * s, f2, col, cs, I2); }
          }
        }
      }
      DM = { bs: bs, XB: XB, YT: YT, W: W, H: H, L: [] };
      lay.forEach(function (L) {
        var m = 0, i, j = 0;
        for (i = 0; i < N; i++) if (L.cnt[i]) m++;
        var o = { n: m, pix: new Int32Array(m), row: new Int16Array(m), col: new Float32Array(m), hb: new Float32Array(m), hot: new Uint8Array(m),
          wr: new Float32Array(m), wg: new Float32Array(m), wb: new Float32Array(m) };
        for (i = 0; i < N; i++) if (L.cnt[i]) {
          var cn = L.cnt[i] / DK;
          o.pix[j] = i; o.row[j] = L.row[i]; o.col[j] = L.col[i]; o.hb[j] = L.col[i] / TNA * 96; o.hot[j] = L.row[i] > .42 * (TNR - 1) ? 1 : 0;
          o.wr[j] = L.w[3 * i] / cn; o.wg[j] = L.w[3 * i + 1] / cn; o.wb[j] = L.w[3 * i + 2] / cn;
          j++;
        }
        o.cv = document.createElement('canvas'); o.cv.width = W; o.cv.height = H;
        o.ctx = o.cv.getContext('2d'); o.img = o.ctx.createImageData(W, H); o.o32 = new Uint32Array(o.img.data.buffer);
        DM.L.push(o);
      });
    }
    function renderDisk(t, bright) {
      var heat = F.heat, hoff = ((-WOUT * t / TAU * 96) % 96 + 96) % 96;
      for (var l = 0; l < 2; l++) {
        var o = DM.L[l], n = o.n, o32 = o.o32, row = o.row, col = o.col;
        for (var j = 0; j < n; j++) {
          var r = row[j], c = col[j], c1 = c + SA[r], c2 = c + SB2[r];
          if (c1 >= TNA) c1 -= TNA; if (c2 >= TNA) c2 -= TNA;
          var i1 = c1 | 0, i2 = c2 | 0, b = r * TNA, t1 = TEX[b + i1], t2 = TEX[b + i2];
          var v = ((t1 + (TEX[b + ((i1 + 1) & TMASK)] - t1) * (c1 - i1)) * TW[0] + (t2 + (TEX[b + ((i2 + 1) & TMASK)] - t2) * (c2 - i2)) * TW[1]) * bright;
          if (o.hot[j]) { var hb = o.hb[j] + hoff; if (hb >= 96) hb -= 96; v *= 1 + 2.4 * heat[hb | 0]; }
          o32[o.pix[j]] = px32(v * o.wr[j], v * o.wg[j], v * o.wb[j]);
        }
        o.ctx.putImageData(o.img, 0, 0);
      }
    }

    /* the photon ring, drawn per pixel at device resolution: a thin bright ring whose radius and width wander a little, two finer
       sub-rings just inside it, light falling off into the shadow; clumps run round it with the flow, the approaching side is
       brighter and bluer */
    var RG = null;
    function buildRing() {
      var rs = F.rs, dpr = F.dpr, RR = rs * 1.3, S = Math.ceil(RR * 2 * dpr), L = [], a;
      var s2 = Math.max(rs * .006, .42 / dpr), s3 = Math.max(rs * .004, .34 / dpr);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var lx = (x + .5) / dpr - RR, ly = (y + .5) / dpr - RR, r = Math.sqrt(lx * lx + ly * ly);
        if (r < rs * .6 || r > RR) continue;
        var th = Math.atan2(ly, lx), ux = Math.cos(th), uy = Math.sin(th);
        var n1 = vnoise(ux * 3.5 + 3, uy * 3.5, 1.3), n2 = vnoise(ux * 8 + 1, uy * 8 + 5, 2.7);
        var R1 = rs * (1.018 + .014 * (n1 - .5)), s1 = Math.max(rs * (.01 + .012 * n2), .55 / dpr);
        var d1 = (r - R1) / s1, d2 = (r - rs * .984) / s2, d3 = (r - rs * .968) / s3;
        var p = Math.exp(-d1 * d1) + .45 * Math.exp(-d2 * d2) * (.5 + n2) + .24 * Math.exp(-d3 * d3);
        p += r < rs ? .15 * Math.exp(-(rs - r) / (rs * .08)) : (r > R1 ? .3 * Math.exp(-(r - R1) / (rs * .055)) : .3);
        if (p < .004) continue;
        L.push(y * S + x, p, Math.floor((th + Math.PI) / TAU * 512) & 511);
      }
      var n = L.length / 3, cv = document.createElement('canvas'); cv.width = cv.height = S;
      RG = { RR: RR, S: S, n: n, pix: new Int32Array(n), p: new Float32Array(n), ai: new Uint16Array(n), dp: new Float32Array(512), cr: new Float32Array(512),
        cg: new Float32Array(512), cb: new Float32Array(512), cl: new Float32Array(512), cv: cv, ctx: cv.getContext('2d') };
      for (var i = 0; i < n; i++) { RG.pix[i] = L[3 * i]; RG.p[i] = L[3 * i + 1]; RG.ai[i] = L[3 * i + 2]; }
      for (a = 0; a < 512; a++) {
        var cs = Math.cos(a / 512 * TAU - Math.PI), q = 1 - .36 * cs, m = (1 + cs) / 2;
        RG.dp[a] = q * q;
        RG.cr[a] = 228 + 27 * m; RG.cg[a] = 246 - 40 * m; RG.cb[a] = 255 - 89 * m;
      }
      RG.img = RG.ctx.createImageData(S, S); RG.o32 = new Uint32Array(RG.img.data.buffer);
    }
    function renderRing(t, gain) {
      var R = RG, a, cl = R.cl;
      for (a = 0; a < 512; a++) {
        var th = a / 512 * TAU - Math.PI + .8 * t;
        cl[a] = (.35 + 1.3 * fbm(Math.cos(th) * 3 + 5, Math.sin(th) * 3, t * .2)) * R.dp[a] * gain * 235;
      }
      for (var i = 0; i < R.n; i++) {
        a = R.ai[i]; var v = R.p[i] * cl[a];
        R.o32[R.pix[i]] = px32(v * R.cr[a] / 255, v * R.cg[a] / 255, v * R.cb[a] / 255);
      }
      R.ctx.putImageData(R.img, 0, 0);
    }

    /* ============ Einstein ring: the sky behind the hole, warped through a point-mass lens ============
       The local deep field (stars + the cyan haze nebula) lives in a source plane that wraps left to right and drifts slowly.
       Every pixel in a circle round the hole looks up where its light came from: beta = theta (1 - thetaE^2 / theta^2). */
    var WP = null;
    function buildWarp() {
      var RW = F.RW, sc = clamp(Math.min(F.dpr, Math.sqrt(230000 / (Math.PI * RW * RW))), .8, 2);
      var S = Math.ceil(2 * RW * sc), T = Math.ceil(2.3 * RW * sc), HS = S + 4, n = T * HS, i, x, y;
      var SR = new Float32Array(n), SG = new Float32Array(n), SB = new Float32Array(n);
      /* nebular haze: computed coarse, smoothly upsampled, tileable across x (noise sampled on a cylinder) */
      var q = 4, cw = Math.ceil(T / q), ch = Math.ceil(HS / q) + 2, NB = new Float32Array(cw * ch), NC = new Float32Array(cw * ch), U = 13.8 / T;
      for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) {
        var a = x / cw * TAU, zz = y * q * U;
        var nn = fbm(Math.cos(a) * 2.2 * CS + 4.1, Math.sin(a) * 2.2 * CS - 1.7, zz * CS);
        var lane = vnoise(Math.cos(a) * 5 * CS + 9, Math.sin(a) * 5 * CS + 2, zz * 2.3 * CS + 7);
        var haze = Math.pow(smooth(.36, .9, nn), 1.5) * (.45 + .55 * smooth(.25, .7, lane));
        NB[y * cw + x] = haze;   /* NTYPE 'haze' */
        NC[y * cw + x] = vnoise(Math.cos(a) * 1.4 + 2, Math.sin(a) * 1.4 + 6, zz * .7 + 3);
      }
      for (y = 0; y < HS; y++) {
        var gy = y / q, y0 = Math.min(ch - 2, gy | 0), fy = gy - y0;
        for (x = 0; x < T; x++) {
          var gx = x / T * cw, x0 = gx | 0, fx = gx - x0, x1 = (x0 + 1) % cw; x0 %= cw;
          var i00 = y0 * cw + x0, i10 = y0 * cw + x1, i01 = i00 + cw, i11 = i10 + cw;
          var nb = (NB[i00] * (1 - fx) + NB[i10] * fx) * (1 - fy) + (NB[i01] * (1 - fx) + NB[i11] * fx) * fy;
          var nc = (NC[i00] * (1 - fx) + NC[i10] * fx) * (1 - fy) + (NC[i01] * (1 - fx) + NC[i11] * fx) * fy;
          var L = nb * 30 * NEB, j = y * T + x;
          /* NCOL 'cyan' */
          SR[j] = L * (.34 - .12 * nc); SG[j] = L * (.48 + .3 * nc); SB[j] = L * (.86 - .08 * nc);
        }
      }
      /* stars: small gaussians of light, a few with a soft halo; mostly blue-white, a few warm */
      function splat(sx, sy, sg, lum, tc) {
        var Rr = Math.ceil(sg * 3), xa = Math.floor(sx) - Rr, ya = Math.floor(sy) - Rr, i2 = 1 / (2 * sg * sg);
        for (var yy = ya; yy <= ya + 2 * Rr; yy++) {
          if (yy < 0 || yy >= HS) continue;
          for (var xx = xa; xx <= xa + 2 * Rr; xx++) {
            var ddx = xx + .5 - sx, ddy = yy + .5 - sy, g = Math.exp(-(ddx * ddx + ddy * ddy) * i2) * lum;
            if (g < .4) continue;
            var jj = yy * T + ((xx % T) + T) % T;
            SR[jj] += g * tc[0]; SG[jj] += g * tc[1]; SB[jj] += g * tc[2];
          }
        }
      }
      var nS = Math.round(T * HS / (sc * sc) / 600);
      for (i = 0; i < nS; i++) {
        var px = Math.random() * T, py = 2 + Math.random() * (HS - 4), cr = Math.random();
        var lum = 34 + 210 * Math.pow(Math.random(), 3.4), sg = (.45 + .45 * Math.pow(Math.random(), 4)) * sc;
        var tc = cr < .12 ? [1, .86, .72] : cr < .55 ? [.82, .91, 1] : [1, 1, 1];
        splat(px, py, sg, lum, tc);
        if (lum > 140) splat(px, py, sg * 3.4, lum * .05, tc);
      }
      /* the output pixels: a disc round the hole, minus the shadow (that light fell in) */
      var rs = F.rs, P = [];
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
        var tx = (x + .5) / sc - RW, ty = (y + .5) / sc - RW, r = Math.sqrt(tx * tx + ty * ty);
        if (r < rs || r > RW) continue;
        var gn = (1 - smooth(.6 * RW, RW, r)) * (1 - .6 * smooth(55 * F.k, 150 * F.k, ty));
        if (gn < .01) continue;
        P.push(y * S + x, tx, ty, gn);
      }
      var m = P.length / 4, cv = document.createElement('canvas'); cv.width = cv.height = S;
      WP = { S: S, T: T, HS: HS, sc: sc, SR: SR, SG: SG, SB: SB, n: m, pix: new Int32Array(m), tx: new Float32Array(m), ty: new Float32Array(m), gn: new Float32Array(m),
        tp: new Float32Array(m), mx: new Float32Array(m), my: new Int32Array(m), bx: new Float32Array(m), by: new Float32Array(m), cv: cv, ctx: cv.getContext('2d'), clean: false };
      for (i = 0; i < m; i++) {
        WP.pix[i] = P[4 * i]; WP.tx[i] = P[4 * i + 1]; WP.ty[i] = P[4 * i + 2]; WP.gn[i] = P[4 * i + 3];
        WP.tp[i] = 1 - smooth(.5 * RW, RW, Math.hypot(WP.tx[i], WP.ty[i]));   /* the deflection eases out towards the rim */
      }
      WP.img = WP.ctx.createImageData(S, S); WP.o32 = new Uint32Array(WP.img.data.buffer);
      mapWarp();
    }
    function mapWarp() {
      var W = WP, th = F.thE * (1 + .12 * F.pr), th2 = th * th, RW = F.RW, sc = W.sc, off = (W.T - W.S) / 2, rip = F.rips.length > 0, rs = F.rs, T = W.T, HS = W.HS;
      for (var i = 0; i < W.n; i++) {
        var tx = W.tx[i], ty = W.ty[i], r = Math.sqrt(tx * tx + ty * ty), re = rip ? Math.max(rs, r - ripOff(r)) : r;
        var fac = re / r * (1 - th2 / (re * re) * W.tp[i]), bx = tx * fac, by = ty * fac;
        W.bx[i] = bx; W.by[i] = by;
        W.mx[i] = clamp((bx + RW) * sc + off, 0, T - 1);
        W.my[i] = clamp(((by + RW) * sc + 2) | 0, 0, HS - 1) * T;
      }
    }
    function renderWarp(t) {
      var W = WP;
      if (F.rips.length || F.pr > .004) { mapWarp(); W.clean = false; }
      else if (!W.clean) { mapWarp(); W.clean = true; }
      var k = F.k, gx = (3 + 8 * Math.sin(t * .045)) * k, gy = (-2 + 4 * Math.sin(t * .031 + 1)) * k, gs2 = 49 * k * k, GL = 46;
      var T = W.T, ox = (F.drift * W.sc) % T, SR = W.SR, SG = W.SG, SB = W.SB, o = W.o32, n = W.n, mx = W.mx, my = W.my, bx = W.bx, by = W.by, gn = W.gn, pix = W.pix;
      for (var i = 0; i < n; i++) {
        var x = mx[i] + ox, xi = x | 0, f = x - xi;
        if (xi >= T) xi -= T;
        var x1 = xi + 1 >= T ? 0 : xi + 1, a = my[i] + xi, b = my[i] + x1;
        var R = SR[a] + (SR[b] - SR[a]) * f, G = SG[a] + (SG[b] - SG[a]) * f, B = SB[a] + (SB[b] - SB[a]) * f;
        var dx = bx[i] - gx, dy = by[i] - gy, d2 = dx * dx + dy * dy;
        if (d2 < gs2) { var qq = 1 - d2 / gs2; qq *= qq * GL; R += qq; G += qq * .94; B += qq * .88; }
        var g = gn[i];
        o[pix[i]] = px32(R * g, G * g, B * g);
      }
      W.ctx.putImageData(W.img, 0, 0);
    }

    /* ---- the disk's own light, painted once per size: emissive quads through the lens map, blurred into a glow ---- */
    function buildGlow() {
      var dpr = F.dpr, k = F.k, G = Math.ceil(F.D * 1.2 + 26 * k), S = Math.ceil(G * 2 * dpr);
      F.G = G;
      function mk() {
        var cv = document.createElement('canvas'); cv.width = cv.height = S;
        var x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.setTransform(dpr, 0, 0, dpr, G * dpr, G * dpr);
        return cv;
      }
      function quad(x, r0, r1, a0, a1, I, col, sec) {
        var c = 'rgb(' + Math.round(col[0] * I) + ',' + Math.round(col[1] * I) + ',' + Math.round(col[2] * I) + ')';
        x.fillStyle = c; x.strokeStyle = c;
        var C = [[r0, a0], [r1, a0], [r1, a1], [r0, a1]];
        x.beginPath();
        for (var q = 0; q < 4; q++) { var P = sec ? secXY(C[q][0], C[q][1]) : lensXY(C[q][0], C[q][1]); if (q) x.lineTo(P[0], P[1]); else x.moveTo(P[0], P[1]); }
        x.closePath(); x.fill(); x.stroke();
      }
      function paint(cv, front) {
        var x = cv.getContext('2d'), NR = 24, NA = 96, rin = F.rin, D = F.D, pass, j, i;
        x.lineWidth = .7; x.lineJoin = 'round';
        for (pass = front ? 1 : 0; pass < 2; pass++) {
          for (j = 0; j < NR; j++) {
            var f0 = j / NR, f1 = (j + 1) / NR, fm = (f0 + f1) / 2, r0 = rin + (D - rin) * f0, r1 = rin + (D - rin) * f1, em = emis(fm);
            for (i = 0; i < NA; i++) {
              var a0 = (front ? 0 : -Math.PI) + Math.PI * i / NA, a1 = a0 + Math.PI / NA, am = (a0 + a1) / 2, cs = Math.cos(am), s = Math.abs(Math.sin(am));
              var w = front ? 0 : Math.pow(s, .7), I = Math.min(1, em * dop(cs) * .24 * (1 - .4 * w));
              /* pass 0: the thin secondary image under the shadow; pass 1: the disk itself (or its lensed halo) */
              if (pass === 0) quad(x, r0, r1, a0, a1, I * .34 * Math.sqrt(s), palRGB(tempU(cs, fm)), true);
              else quad(x, r0, r1, a0, a1, I, palRGB(tempU(cs, fm)), false);
            }
          }
        }
      }
      function finish(src) {
        var out = mk(), x = out.getContext('2d');
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalCompositeOperation = 'lighter';
        blurInto(x, src, 18 * k * dpr, .5);
        blurInto(x, src, 4.5 * k * dpr, .7);
        x.globalAlpha = .16; x.drawImage(src, 0, 0); x.globalAlpha = 1;
        toAlpha(out);
        return out;
      }
      var b = mk(), f = mk();
      paint(b, false); paint(f, true);
      F.glowB = finish(b); F.glowF = finish(f);
    }

    /* ---- infall: sparkles of gas arriving at the disk's edge and spiralling in (in round-11 they were fed by the project
       streams; here they arrive at a few fixed points near the disk's two ends, the same places the streams joined) ---- */
    function makeEntries() {
      F.entries = [];
      for (var i = 0; i < 8; i++) {
        var side = i & 1 ? Math.PI : 0, a = side + (Math.random() * 50 - 25) * D2R;
        F.entries.push(edgePhase(a));
      }
    }
    function spawnPart(ph) {
      return { rho: F.D, phi: ph, age: 0, a: .32 + Math.random() * .58, sz: .45 + Math.pow(Math.random(), 2.4) * 1.25 };
    }
    function heatAdd(ph, v) {
      var b = Math.floor(((((ph - WOUT * F.t) % TAU) + TAU) % TAU) / TAU * 96) % 96, H = F.heat;
      H[b] = Math.min(1.5, H[b] + v);
      H[(b + 1) % 96] = Math.min(1.5, H[(b + 1) % 96] + v * .6); H[(b + 95) % 96] = Math.min(1.5, H[(b + 95) % 96] + v * .6);
      H[(b + 2) % 96] = Math.min(1.5, H[(b + 2) % 96] + v * .25); H[(b + 94) % 96] = Math.min(1.5, H[(b + 94) % 96] + v * .25);
    }

    /* ---- the comet: falls in from a direction, touches the disk, spirals in, and strikes ---- */
    function launchComet(from, start, speed) {
      if (!F.core) return;
      var a = from == null ? Math.random() * TAU : +from, cx = F.core.x, cy = F.core.y;
      var R0 = Math.max(Math.hypot(cx, cy), Math.hypot(F.W - cx, cy), Math.hypot(cx, F.H - cy), Math.hypot(F.W - cx, F.H - cy)) + 30;
      R0 = Math.max(R0, F.D * 1.8);
      if (start) { a = Math.atan2(start[1] - cy, start[0] - cx); R0 = Math.max(F.D * 1.05, Math.hypot(start[0] - cx, start[1] - cy)); }
      var sx = start ? start[0] : cx + Math.cos(a) * R0, sy = start ? start[1] : cy + Math.sin(a) * R0, sg = Math.random() < .5 ? -1 : 1, nx = -Math.sin(a) * sg, ny = Math.cos(a) * sg;
      var raw = cubic([sx, sy], [sx + (cx - sx) * .4 + nx * R0 * .16, sy + (cy - sy) * .4 + ny * R0 * .16],
        [cx + Math.cos(a) * R0 * .28 + nx * R0 * .24, cy + Math.sin(a) * R0 * .28 + ny * R0 * .24], [cx, cy], 90, []);
      var cut = raw.length - 1, i;
      for (i = 1; i < raw.length; i++) if (inHole(raw[i][0], raw[i][1])) { cut = i; break; }
      raw = raw.slice(0, Math.max(2, cut + 1));
      var L0 = 0;
      for (i = 1; i < raw.length; i++) L0 += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
      var s = resample(raw, Math.max(60, Math.ceil(L0 / 2.5)));
      var e = toLocal(s.X[s.M - 1], s.Y[s.M - 1]);
      s.jp = F.bound.P[boundBin(e[0], e[1])];
      F.comet = { s: s, u: 0, m: 0, rho: 0, phi: 0, age: 0, trail: [], hidden: false, v: speed > 0 ? +speed : 1 };
    }
    function cometXY(C) {
      if (!C.m) {
        var s = C.s, fi = clamp(C.u, 0, 1) * (s.M - 1), i0 = fi | 0, i1 = Math.min(s.M - 1, i0 + 1), f = fi - i0;
        return [s.X[i0] + (s.X[i1] - s.X[i0]) * f, s.Y[i0] + (s.Y[i1] - s.Y[i0]) * f];
      }
      var q = lensXY(C.rho, C.phi);
      return toScreen(q[0], q[1]);
    }
    /* it touches the disk: the disk flares there, and the flare is carried round with the orbit */
    function land(ph) {
      heatAdd(ph, 1.1);
      F.lands.push({ ph: ph, rho: F.D * .95, t0: F.t, k: 0 });
      if (F.lands.length > 6) F.lands.shift();
      F.flare = Math.max(F.flare, .55);
    }
    /* it crosses the horizon: the photon ring brightens and a lensing ripple runs out through the starfield */
    function strike() {
      F.pr = 1; F.flare = Math.max(F.flare, 1); F.rips.push({ k: 0 }); if (F.rips.length > 3) F.rips.shift();
      F.e = Math.min(1.4, F.e + .35);
      if (F.comet) { F.cTrail = F.comet.trail; F.cTrailA = 1; F.comet = null; }
    }

    function update(dt) {
      F.t += dt;
      var D = F.D, rin = F.rin, i;
      F.hov += (F.hovT - F.hov) * Math.min(1, dt * 5);
      /* infall: new gas arrives at the entry points, then is carried on into orbit, faster while falling inward, gone at the horizon */
      if (RATE && F.entries.length) {
        F.acc += RATE * dt;
        while (F.acc >= 1) {
          F.acc -= 1;
          var jp = F.entries[(Math.random() * F.entries.length) | 0];
          F.parts.push(spawnPart(jp)); heatAdd(jp, .02);
        }
      }
      for (i = F.parts.length - 1; i >= 0; i--) {
        var p = F.parts[i];
        p.age += dt;
        p.phi -= Math.min(9, 1.5 * Math.pow(D / p.rho, 1.5)) * dt;
        p.rho -= p.rho * (.75 + p.age * .5) * dt;
        if (p.rho < rin * .9) { F.e = Math.min(1.4, F.e + .004); F.parts.splice(i, 1); }
      }
      if (!F.warm && COMETS) {
        F.nextC -= dt;
        if (F.nextC <= 0 && !F.comet) { launchComet(); F.nextC = 8 + Math.random() * 4; }
      }
      /* pulses waiting for their strike */
      for (i = F.pend.length - 1; i >= 0; i--) if (F.t >= F.pend[i]) { F.pend.splice(i, 1); strike(); }
      var C = F.comet;
      if (C) {
        if (!C.m) {
          C.u += 300 * C.v * F.ks * accel(C.u) * dt / C.s.len;
          if (C.u >= 1) { C.m = 1; C.rho = D; C.phi = C.s.jp; C.age = 0; land(C.phi); }
        } else {
          C.age += dt * C.v;
          C.phi -= Math.min(11, 1.7 * Math.pow(D / C.rho, 1.5)) * dt * C.v;
          C.rho -= C.rho * (.9 + C.age * 1.4) * dt * C.v;
          if (C.rho < rin * .93) strike();
        }
        if (F.comet) { var q = cometXY(C); C.trail.push(q[0], q[1]); trimTrail(C.trail, 24, 150 * F.ks); }
      }
      if (F.cTrail) { F.cTrailA -= dt * 3; if (F.cTrailA <= 0) F.cTrail = null; }
      var hd = Math.exp(-dt * .7);
      for (i = 0; i < 96; i++) F.heat[i] *= hd;
      F.e *= Math.exp(-dt * 1.1);
      F.flare *= Math.exp(-dt * 1.5);
      F.pr *= Math.exp(-dt * 1.7);
      for (i = F.lands.length - 1; i >= 0; i--) { F.lands[i].k += dt / 1.7; if (F.lands[i].k >= 1) F.lands.splice(i, 1); }
      for (i = F.rips.length - 1; i >= 0; i--) { F.rips[i].k += dt / 1.6; if (F.rips[i].k >= 1) F.rips.splice(i, 1); }
      /* the deep field drifts slowly past the hole */
      F.drift += 3.6 * F.k * dt;
    }
    /* the comet's trail: a fixed number of points, never longer than maxL */
    function trimTrail(tr, maxN, maxL) {
      if (tr.length > maxN * 2) tr.splice(0, tr.length - maxN * 2);
      var L = 0;
      for (var j = tr.length - 2; j >= 2; j -= 2) {
        L += Math.hypot(tr[j] - tr[j - 2], tr[j + 1] - tr[j - 1]);
        if (L > maxL) { tr.splice(0, j - 2); break; }
      }
    }

    /* ---- lensing ripple offset at distance d1 (used by the deep field here and by the page's starfield) ---- */
    function ripOff(d1) {
      var o = 0, R = F.rips;
      for (var i = 0; i < R.length; i++) {
        var q = R[i].k, Rw = F.rs * 1.4 + (1 - Math.pow(1 - q, 2)) * F.RL * 1.1, sg = 26 * F.k, x = (d1 - Rw) / sg;
        if (x > -3 && x < 3) o += 10 * F.k * Math.pow(1 - q, 1.4) * Math.sin(x * 2.4) * Math.exp(-x * x);
      }
      return o;
    }

    /* ---- the black hole, layer by layer ---- */
    function computeGrains(t, bright) {
      var d = F.disk, n = d.n, heat = F.heat, rs = F.rs, rin = F.rin, rsb = rs * 1.05, wt = WOUT * t, i, key;
      BC.fill(0);
      for (i = 0; i < n; i++) {
        var ph = d.phi[i] + d.om[i] * t, cs = Math.cos(ph), sn = Math.sin(ph), rho = d.rho[i], f = d.f[i];
        var q = 1 - .42 * cs, a = d.al[i] * q * q * q * .714 * d.em[i] * (.8 + .2 * Math.sin(t * d.sp[i] + d.p2[i])) * bright;
        /* grains are bright only where the gas is: they glint along the filaments and hot spots */
        a *= .1 + .9 * texAt((f * (TNR - 1) + .5) | 0, (((ph % TAU) + TAU) % TAU) * TNA / TAU);
        if (f > .42) { var hb = Math.floor(((((ph - wt) % TAU) + TAU) % TAU) / TAU * 96) % 96; a *= 1 + 2.4 * heat[hb]; }
        var ci = (tempU(cs, f) * 5 + .5) | 0; if (ci > 5) ci = 5;
        if (sn >= 0) {
          PX[i] = rho * cs; PY[i] = rho * sn * INC; key = 6 + ci; DS[i] = d.sz[i]; S2A[i] = 0;
        } else {
          var s = -sn, w = Math.pow(s, .7), bl = rsb + (rho - rin) * .21, b = rho + (bl - rho) * w;
          PX[i] = b * cs; PY[i] = b * sn * (INC + (1 - INC) * w); key = ci;
          a *= 1 - .4 * w; DS[i] = d.sz[i] * (1 - .3 * w);
          if (!(i & 1)) { var b2 = rs * 1.02 + (rho - rin) * .045; S2X[i] = b2 * cs * .985; S2Y[i] = b2 * s; S2A[i] = a * .3 * Math.sqrt(s); }
          else S2A[i] = 0;
        }
        PA[i] = a > 1 ? 1 : a; KEY[i] = key; BC[key]++;
      }
      BO[0] = 0;
      for (key = 1; key < 12; key++) BO[key] = BO[key - 1] + BC[key - 1];
      for (key = 0; key < 12; key++) BP[key] = BO[key];
      for (i = 0; i < n; i++) ORD[BP[KEY[i]]++] = i;
    }
    function drawGrains(c, layer) {
      var k0 = layer * 6;
      for (var key = k0; key < k0 + 6; key++) {
        var a0 = BO[key], a1 = a0 + BC[key];
        if (a1 === a0) continue;
        c.fillStyle = TCOL[key - k0];
        for (var j = a0; j < a1; j++) {
          var i = ORD[j], s = DS[i];
          c.globalAlpha = PA[i]; c.fillRect(PX[i] - s / 2, PY[i] - s / 2, s, s);
          if (!layer && S2A[i] > .008) { c.globalAlpha = S2A[i]; c.fillRect(S2X[i] - s * .4, S2Y[i] - s * .4, s * .8, s * .8); }
        }
      }
      c.globalAlpha = 1;
    }
    function drawWisps(c, t, bright) {
      var rs = F.rs, P = [new Path2D(), new Path2D(), new Path2D()], i, j, b;
      for (i = 0; i < F.wsp.length; i++) {
        var wp = F.wsp[i], a = wp.a - t * .035, n = fbm(Math.cos(a) * 1.6 + wp.sd, Math.sin(a) * 1.6, t * .12), L = rs * (.25 + 1.4 * n * n * wp.len);
        b = n > .62 ? 2 : n > .44 ? 1 : 0;
        for (j = 0; j <= 4; j++) {
          var r = rs * wp.r0 + L * j / 4, bend = (vnoise(wp.sd + j * .4, t * .18, 1.7) - .5) * .6 * j / 4, an = a + bend;
          var x = Math.cos(an) * r, y = Math.sin(an) * r * .58;
          if (j) P[b].lineTo(x, y); else P[b].moveTo(x, y);
        }
      }
      var AL = [.01, .018, .032];
      c.lineWidth = .6;
      for (b = 0; b < 3; b++) { c.strokeStyle = rgba(255, 228, 202, AL[b] * bright); c.stroke(P[b]); }
    }
    function drawInfall(c, layer) {
      var rin = F.rin, D = F.D, ks = F.ks, parts = F.parts;
      for (var n = 0; n < parts.length; n++) {
        var p = parts[n];
        if ((Math.sin(p.phi) >= 0 ? 1 : 0) !== layer) continue;
        var q = lensXY(p.rho, p.phi), x = q[0], y = q[1], w = q[2], f = p.rho / D;
        /* near the horizon the sparkle dims and reddens (gravitational redshift) before it is gone */
        var fr = smooth(rin * .9, rin * 2.4, p.rho);
        var al = p.a * (.55 + .7 * (1 - f)) * Math.pow(fr, .7) * (1 - .4 * w) * smooth(0, .12, p.age + .05);
        var size = p.sz * 9 * ks * (1 - .3 * w) * (.75 + .5 * (1 - f));
        if (fr > .02) { c.globalAlpha = Math.min(1, al * fr); c.drawImage(SPC, x - size / 2, y - size / 2, size, size); }
        if (fr < .98) { c.globalAlpha = Math.min(1, al * (1 - fr) * 1.4); c.drawImage(SPO, x - size / 2, y - size / 2, size, size); }
      }
      c.globalAlpha = 1;
    }
    function drawBH(c, t) {
      var core = F.core, ks = F.ks, rs = F.rs, D = F.D, G = F.G, R, g;
      var fl = F.flare, pr = F.pr, hov = F.hov, e = Math.min(1, F.e);
      var bright = 1 + .5 * fl + .14 * hov + .1 * e;
      prepTex(t);
      renderDisk(t, bright);
      renderRing(t, Math.min(2, .85 + .8 * pr + .18 * hov + .12 * fl));
      var DL = DM.L, dw = DM.W / DM.bs, dh = DM.H / DM.bs;
      c.save(); c.translate(core.x, core.y); c.rotate(TILT);
      c.globalCompositeOperation = 'lighter';
      /* 1 · warm light thrown on the surrounding sky, a whisper of cyan at its edge */
      R = D * 2.3; g = c.createRadialGradient(0, 0, rs, 0, 0, R);
      g.addColorStop(0, rgba(255, 214, 172, .07 + .05 * fl + .02 * hov)); g.addColorStop(.22, rgba(255, 190, 146, .026 + .02 * fl));
      g.addColorStop(.55, 'rgba(79,216,235,.012)'); g.addColorStop(1, 'rgba(79,216,235,0)');
      c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
      /* 2 · the plasma haze: a flattened glow hugging the inner disk, with slow churning wisps */
      c.save(); c.scale(1, .62);
      R = rs * 3.4; g = c.createRadialGradient(0, 0, rs * .8, 0, 0, R);
      g.addColorStop(0, rgba(255, 226, 196, .12 + .1 * fl + .03 * Math.sin(t * .7))); g.addColorStop(.35, rgba(255, 205, 165, .045 + .04 * fl)); g.addColorStop(1, 'rgba(255,200,160,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.restore();
      drawWisps(c, t, bright);
      /* 3 · the far side, lensed up over the top (and its thin secondary image under the bottom): bloom, gas, glints, infall */
      c.globalAlpha = .5; c.drawImage(F.glowB, -G, -G, G * 2, G * 2);
      if (fl > .02) { c.globalAlpha = Math.min(1, fl * .5); c.drawImage(F.glowB, -G, -G, G * 2, G * 2); }
      c.globalAlpha = 1;
      c.drawImage(DL[0].cv, -DM.XB, -DM.YT, dw, dh);
      computeGrains(t, bright);
      drawGrains(c, 0);
      drawInfall(c, 0);
      /* 4 · the shadow: black, with a soft edge (no outline); it hides everything behind it */
      c.globalCompositeOperation = 'source-over';
      R = rs * 1.07; g = c.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.88, 'rgba(0,0,0,1)'); g.addColorStop(.935, 'rgba(0,0,0,.9)'); g.addColorStop(.975, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      /* 5 · the photon ring */
      c.drawImage(RG.cv, -RG.RR, -RG.RR, RG.RR * 2, RG.RR * 2);
      if (pr > .02) {
        R = rs * 1.9; g = c.createRadialGradient(0, 0, rs * .98, 0, 0, R);
        g.addColorStop(0, 'rgba(255,236,214,0)'); g.addColorStop(.06, rgba(255, 236, 214, .26 * pr)); g.addColorStop(.3, rgba(255, 210, 170, .07 * pr)); g.addColorStop(1, 'rgba(255,200,160,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.arc(0, 0, rs * .98, 0, TAU, true); c.fill();
      }
      /* 6 · the near side of the disk: a bright band of gas crossing in front of the shadow */
      c.globalAlpha = .5; c.drawImage(F.glowF, -G, -G, G * 2, G * 2);
      if (fl > .02) { c.globalAlpha = Math.min(1, fl * .5); c.drawImage(F.glowF, -G, -G, G * 2, G * 2); }
      c.globalAlpha = 1;
      c.drawImage(DL[1].cv, -DM.XB, -DM.YT, dw, dh);
      drawGrains(c, 1);
      drawInfall(c, 1);
      /* 7 · where a comet landed, a flare smeared along the orbit and carried round with it */
      for (var i = 0; i < F.lands.length; i++) {
        var Ld = F.lands[i], ph = Ld.ph + WOUT * Math.pow(D / Ld.rho, 1.5) * (t - Ld.t0), q = lensXY(Ld.rho, ph), e2 = 1 - Math.pow(1 - Ld.k, 3);
        var sz = (16 + 40 * e2) * ks * (1 - .35 * q[2]), al = Math.pow(1 - Ld.k, 1.6) * .95;
        c.globalAlpha = al; c.drawImage(SPH, q[0] - sz * .9, q[1] - sz * .32, sz * 1.8, sz * .64);
        c.globalAlpha = al * .8; c.drawImage(SPH, q[0] - sz * .25, q[1] - sz * .25, sz * .5, sz * .5);
      }
      c.globalAlpha = 1;
      c.restore();
    }
    function drawTrail(c, tr, a0) {
      var n = tr.length / 2, ks = F.ks, j, f;
      if (n < 2) return;
      c.lineCap = 'round';
      for (j = 1; j < n; j++) {
        f = j / (n - 1);
        c.strokeStyle = rgba(196, 246, 252, a0 * f * f * .6); c.lineWidth = (.5 + 2.2 * f) * ks;
        c.beginPath(); c.moveTo(tr[2 * j - 2], tr[2 * j - 1]); c.lineTo(tr[2 * j], tr[2 * j + 1]); c.stroke();
      }
      for (j = 0; j < n; j++) {
        f = j / (n - 1);
        var sz = (6 + 18 * f) * ks;
        c.globalAlpha = a0 * f * f * .32; c.drawImage(SPC, tr[2 * j] - sz / 2, tr[2 * j + 1] - sz / 2, sz, sz);
      }
      c.globalAlpha = 1;
    }
    function drawComet(c) {
      if (F.cTrail) drawTrail(c, F.cTrail, Math.max(0, F.cTrailA));
      var C = F.comet;
      if (!C || C.trail.length < 2) return;
      drawTrail(c, C.trail, 1);
      var x = C.trail[C.trail.length - 2], y = C.trail[C.trail.length - 1], ks = F.ks, sz = 32 * ks;
      c.globalAlpha = .85; c.drawImage(SPC, x - sz / 2, y - sz / 2, sz, sz);
      sz = 13 * ks; c.globalAlpha = 1; c.drawImage(SPW, x - sz / 2, y - sz / 2, sz, sz);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 1.5 * ks, 0, TAU); c.fill();
    }

    function draw() {
      var c = cx2, t = F.t;
      if (!F.core || !F.disk) return;
      c.clearRect(0, 0, F.W, F.H);
      /* the lensed deep field, behind everything (updated every other frame while running; it moves slowly) */
      c.globalCompositeOperation = 'lighter';
      if (!F.run || !(F.fc & 1)) renderWarp(t);
      c.drawImage(WP.cv, F.core.x - F.RW, F.core.y - F.RW, F.RW * 2, F.RW * 2);
      drawBH(c, t);
      drawComet(c);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }

    /* ---------- size to the CSS box ---------- */
    function layout() {
      if (F.dead) return;
      var W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
      F.W = W; F.H = H; F.dpr = dpr; F.core = { x: W * CXF, y: H * CYF };
      F.compact = W < 700;
      F.rs = 31 * K; F.rin = 1.28 * F.rs; F.D = 5.7 * F.rs; F.thE = 2.2 * F.rs; F.RL = 3.2 * F.thE; F.RW = F.RL * AREA;
      var key = K + '|' + dpr + '|' + F.compact;
      if (key !== F.geoKey) {
        F.geoKey = key;
        buildBound(); makeDisk(); makeWisps(); buildDiskMap(); buildRing(); buildWarp(); buildGlow(); makeEntries();
        F.heat.fill(0); F.lands = []; F.rips = []; F.comet = null; F.cTrail = null; F.flare = 0; F.pr = 0; F.parts = []; F.acc = 0; F.pend = [];
        /* run the simulation forward so the first frame (and the reduced-motion still) is already full of infall */
        F.warm = true;
        for (var w = 0; w < 150; w++) update(1 / 30);
        F.warm = false;
      } else if (F.comet && !F.comet.m) F.comet = null;   /* its path was laid out for the old box */
      draw();
      sync();
    }

    /* ---------- the loop ---------- */
    function frame(now) {
      F.raf = 0;
      var dt = Math.min(.05, (now - F.last) / 1000 || .016); F.last = now;
      F.fc++; update(dt); draw();
      if (F.run) F.raf = requestAnimationFrame(frame);
    }
    function play() {
      if (F.run || F.dead || reduce || !F.want || !F.inView || document.hidden || !F.disk) return;
      F.run = true; F.last = performance.now(); F.raf = requestAnimationFrame(frame);
    }
    function halt() { F.run = false; if (F.raf) cancelAnimationFrame(F.raf); F.raf = 0; }
    function sync() { if (reduce || !F.want || !F.inView || document.hidden) halt(); else play(); }

    var ro = null, io = null, rsT = 0;
    function onResize() { if (rsT) return; rsT = requestAnimationFrame(function () { rsT = 0; layout(); }); }
    if ('ResizeObserver' in window) { ro = new ResizeObserver(onResize); ro.observe(canvas); }
    window.addEventListener('resize', onResize);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (en) { F.inView = en[en.length - 1].isIntersecting; sync(); });
      io.observe(canvas);
    }
    function onVis() { sync(); }
    document.addEventListener('visibilitychange', onVis);
    function onReduce(e) {
      reduce = e.matches;
      if (reduce) { F.comet = null; F.cTrail = null; F.pend = []; halt(); draw(); } else sync();
    }
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduce);
    else if (reduceMQ.addListener) reduceMQ.addListener(onReduce);

    var handle = {
      /* the comet-strike reaction. o.angle: screen direction (radians, 0 = right, PI/2 = down) where the disk flares, default random.
         o.delay: seconds from the disk flare to the strike (ring brightening, lensing ripple), default .6; 0 = all at once.
         o.comet: true sends a visible comet in from o.angle (or a random direction) instead; it lands and strikes on its own.
         o.from: {clientX, clientY} (viewport px) starts the comet at that point, e.g. a clicked list row. o.speed: comet speed multiplier, default 1.
         Does nothing under prefers-reduced-motion. */
      pulse: function (o) {
        o = o || {};
        if (reduce || !F.disk || F.dead) return handle;
        if (o.comet) {
          var st = null;
          if (o.from) { var bb = canvas.getBoundingClientRect(); st = [o.from.clientX - bb.left, o.from.clientY - bb.top]; }
          launchComet(o.angle == null ? null : +o.angle, st, o.speed); sync(); return handle;
        }
        var a = o.angle == null ? Math.random() * TAU : +o.angle - TILT;
        land(edgePhase(a));
        var delay = o.delay == null ? .6 : Math.max(0, +o.delay);
        if (delay === 0) strike(); else { F.pend.push(F.t + delay); if (F.pend.length > 4) F.pend.shift(); }
        sync();
        return handle;
      },
      start: function () { F.want = true; sync(); return handle; },
      stop: function () { F.want = false; halt(); return handle; },
      /* warms the hole a little (round-11 did this while the core was hovered); v from 0 to 1 */
      setHover: function (v) { F.hovT = clamp(+v || 0, 0, 1); if (!F.run) { F.hov = F.hovT; draw(); } return handle; },
      /* the hole on screen, CSS px. x, y: centre relative to the canvas box; clientX, clientY: centre in the viewport.
         r: shadow edge (the photon ring sits at about 1.02 r); disk: outer radius of the disk along its long axis;
         lens: radius of the lensed-sky region; tilt: the disk's tilt in degrees. */
      coreRect: function () {
        if (!F.core) return null;
        var b = canvas.getBoundingClientRect();
        return { x: F.core.x, y: F.core.y, clientX: b.left + F.core.x, clientY: b.top + F.core.y, r: F.rs, disk: F.D, lens: F.RW, tilt: TILT / D2R };
      },
      destroy: function () {
        F.dead = true; halt();
        if (ro) ro.disconnect(); if (io) io.disconnect();
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        if (reduceMQ.removeEventListener) reduceMQ.removeEventListener('change', onReduce);
        var i = HOLES.indexOf(handle); if (i >= 0) HOLES.splice(i, 1);
      },
      /* for the starfield: where to bend the page's stars */
      _lens: function () {
        if (!F.core || F.dead) return null;
        var b = canvas.getBoundingClientRect(), th = F.thE * (1 + .12 * F.pr);
        return { x: b.left + F.core.x, y: b.top + F.core.y, RLb: F.RL * 1.15, th4: 4 * th * th, rs: F.rs, ripOff: ripOff };
      }
    };
    HOLES.push(handle);
    layout();
    return handle;
  }

  /* ======================================================================================================
     mountSky: the page-wide starfield. Faint stars and drifting dust; the stars near a hole are lensed round it.
     Give the canvas a fixed full-viewport box in CSS (position:fixed; inset:0; width:100%; height:100%).
     ====================================================================================================== */
  function mountSky(cv, opts) {
    opts = opts || {};
    var LENS = opts.lens !== false;
    var ctx = cv.getContext('2d'), BW = 0, BH = 0, stars = [], dust = [], raf = 0, want = true, dead = false;
    var reduce = reduceMQ.matches;
    function sizeBg() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      BW = cv.clientWidth || window.innerWidth; BH = cv.clientHeight || window.innerHeight;
      cv.width = Math.round(BW * dpr); cv.height = Math.round(BH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(BW * BH / 5200);
      stars = [];
      for (var i = 0; i < n; i++) {
        var big = Math.random() < .07;
        stars.push({ x: Math.random() * BW, y: Math.random() * BH * 1.4, r: big ? .9 + Math.random() * .5 : .25 + Math.random() * .55, a: .1 + Math.random() * .45, p: Math.random() * 6.28, s: .2 + Math.random() * .6, z: .02 + Math.random() * .06 });
      }
      dust = [];
      for (var j = 0; j < Math.round(BW / 30); j++) {
        dust.push({ x: Math.random() * BW, y: Math.random() * BH, r: .6 + Math.random() * 1.4, a: .03 + Math.random() * .07, vx: (Math.random() - .5) * .07, vy: -(.02 + Math.random() * .08) });
      }
    }
    function paintBg(t, still) {
      ctx.clearRect(0, 0, BW, BH);
      var sy = window.scrollY, span = BH * 1.4, lenses = [], h, L, ob = null;
      if (LENS) for (h = 0; h < HOLES.length; h++) {
        L = HOLES[h]._lens();
        if (!L) continue;
        if (!ob) ob = cv.getBoundingClientRect();
        L.x -= ob.left; L.y -= ob.top;
        if (L.x < -L.RLb || L.y < -L.RLb || L.x > BW + L.RLb || L.y > BH + L.RLb) continue;
        lenses.push(L);
      }
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], y = ((s.y - sy * s.z) % span + span) % span, x = s.x, hidden = false;
        if (y > BH) continue;
        var al = still ? s.a : s.a * (.72 + .28 * Math.sin(t * .001 * s.s + s.p));
        for (h = 0; h < lenses.length; h++) {
          L = lenses[h];
          var dx = x - L.x, dy = y - L.y, dd = dx * dx + dy * dy, RLb = L.RLb;
          if (dd < RLb * RLb) {
            var d = Math.sqrt(dd) || .01, sq = Math.sqrt(dd + L.th4), d1 = (d + sq) / 2;
            if (d1 < L.rs * 1.05) { hidden = true; break; }
            var tap = 1 - smooth(RLb * .6, RLb, d), dr = d + (d1 - d + L.ripOff(d1)) * tap;
            x = L.x + dx / d * dr; y = L.y + dy / d * dr;
            al *= 1 + (Math.min(1.8, d1 / d * .5 * (1 + d / sq)) - 1) * tap;
          }
        }
        if (hidden) continue;
        ctx.fillStyle = 'rgba(216,222,233,' + Math.min(1, al).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
      }
      for (var j = 0; j < dust.length; j++) {
        var dt = dust[j];
        if (!still) { dt.x += dt.vx; dt.y += dt.vy; if (dt.y < -4) dt.y = BH + 4; if (dt.x < -4) dt.x = BW + 4; if (dt.x > BW + 4) dt.x = -4; }
        ctx.fillStyle = 'rgba(154,167,187,' + dt.a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(dt.x, dt.y, dt.r, 0, 6.283); ctx.fill();
      }
    }
    function loop(t) { raf = 0; paintBg(t, false); if (running()) raf = requestAnimationFrame(loop); }
    function running() { return want && !reduce && !dead && !document.hidden; }
    function sync() {
      if (running()) { if (!raf) raf = requestAnimationFrame(loop); }
      else { if (raf) cancelAnimationFrame(raf); raf = 0; if (!dead) paintBg(0, true); }
    }
    function onScroll() { if (!running() && !dead) paintBg(0, true); }
    var rsT = 0;
    function onResize() { clearTimeout(rsT); rsT = setTimeout(function () { if (dead) return; sizeBg(); paintBg(0, true); }, 200); }
    function onReduce(e) { reduce = e.matches; sync(); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', sync);
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduce);
    else if (reduceMQ.addListener) reduceMQ.addListener(onReduce);
    sizeBg();
    paintBg(0, true);
    /* holes mounted after the sky: repaint the still frame once they exist */
    if (!running()) requestAnimationFrame(function () { if (!running() && !dead) paintBg(0, true); });
    sync();
    var handle = {
      start: function () { want = true; sync(); return handle; },
      stop: function () { want = false; sync(); return handle; },
      destroy: function () {
        dead = true; if (raf) cancelAnimationFrame(raf); raf = 0;
        window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', sync);
        if (reduceMQ.removeEventListener) reduceMQ.removeEventListener('change', onReduce);
      }
    };
    return handle;
  }

  window.Universe = { mountSky: mountSky, mountHole: mountHole };
})();
