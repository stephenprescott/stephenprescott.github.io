// AI Utilization 2026: the year plays day by day as a stacked aurora over water, split by model, with a running total.
// Dim = simulated (Claude before Oct 14, and every non-Claude model), bright = measured Claude days. Plays once; the restart button replays it.
(function () {
  var COL = ['#e8875f', '#6fa8dc', '#b88be0', '#93c47d', '#4fd1d9', '#f1c75b', '#f07ab8', '#cfd3dc', '#e04848'];
  var M = COL.length;
  var FONT = '"Space Grotesk", system-ui, sans-serif';
  var restartAt = 0;

  function lakeChart(host, RAW) {
    var NAMES = ['Opus', 'Sonnet', 'Fable', 'Haiku', 'Kimi K3', 'DeepSeek', 'Gemini', 'Ollama', 'Grok'];
    var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
    // Claude (first four) is simulated before Oct 14; the other models are always simulated.
    var days = RAW.map(function (r) { var v = r.slice(1, 1 + M); return { doy: r[0], v: v, t: sum(v), sim: r[1 + M], ms: v.map(function (_, i) { return i < 4 ? r[1 + M] : 1; }) }; });
    var maxT = Math.max.apply(null, [1].concat(days.map(function (d) { return d.t; }))), N = days.length;
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var MSTART = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var rgba = function (hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, a)) + ')'; };
    var ease = function (p) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3); };
    var fmt = function (t) { return t >= 1e9 ? (t / 1e9).toFixed(2) + 'B' : t >= 1e6 ? Math.round(t / 1e6) + 'M' : Math.round(t / 1e3) + 'K'; };
    var dateOf = function (doy) { var d = new Date(Date.UTC(2026, 0, 1 + doy)); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
    var hf = function (t) { return Math.pow(t / maxT, 0.35); };
    var cum = [], mcum = [];
    (function () { var r = 0, m = COL.map(function () { return 0; }); days.forEach(function (d) { cum.push(r += d.t); d.v.forEach(function (v, i) { m[i] += v; }); mcum.push(m.slice()); }); })();

    // Canvas and the water layer: the aurora is drawn above the x-axis, then mirrored below it.
    var h = 520, w = host.clientWidth || 600, dpr = window.devicePixelRatio || 1, hz = Math.round(h * 0.6);
    var c = document.createElement('canvas');
    c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Animated chart of AI tokens per day in 2026, stacked by model, with a running total. Claude from October 14 is measured; everything else is simulated and drawn dimmer.');
    host.replaceChildren(c);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    var oc = document.createElement('canvas'); oc.width = w * dpr; oc.height = hz * dpr;
    var sky = oc.getContext('2d'); sky.scale(dpr, dpr);
    var X = function (doy) { return 20 + doy / 365 * (w - 40); };
    var ncol = Math.ceil(w / 8);
    var label = function (s, px, py) { x.fillStyle = '#8a8aa8'; x.font = (w < 500 ? '9px ' : '12px ') + FONT; x.textAlign = 'center'; x.fillText(s, px, py); };

    function finish(el, amp) {
      x.drawImage(oc, 0, 0, w, hz);
      var H = h - hz - 24;
      for (var y = 0; y < H; y += 3) {
        var sy = hz - (y + 3) / 0.6; if (sy < 0) break;
        var fall = 0.9 * Math.pow(1 - y / H, 0.8), band = Math.sin(el * 3 - y * 0.35);
        var wob = Math.sin(el * 2.2 + y * 0.18) * (1.5 + y * 0.09) + Math.sin(el * 3.7 + y * 0.5) * (0.5 + y * 0.03);
        for (var k = 0; k < ncol; k++) {
          var a = amp[k], sx = k * 8, cw = Math.min(9, w - sx);
          x.globalAlpha = fall * (1 - 0.35 * a + 0.35 * a * band);
          x.drawImage(oc, sx * dpr, sy * dpr, cw * dpr, 3 / 0.6 * dpr, sx + wob * (0.12 + 1.6 * a), hz + 2 + y, cw, 3);
        }
      }
      x.globalAlpha = 1;
      x.fillStyle = 'rgba(7,8,15,0.22)';
      for (var yy = hz + 5; yy < h - 24; yy += 5) x.fillRect(0, yy + Math.sin(el * 2 + yy), w, 2);
      x.fillStyle = '#07080f'; x.fillRect(0, h - 24, w, 24);
      x.fillStyle = 'rgba(200,205,230,0.55)'; x.fillRect(20, hz, w - 40, 1);
      MONTHS.forEach(function (m, i) { x.fillStyle = 'rgba(200,205,230,0.45)'; x.fillRect(X(MSTART[i]), hz, 1, 5); label(m, X(MSTART[i] + 15), h - 8); });
    }
    function stackCurtain(d, px, top, base, cw, al) {
      var ht = base - top; if (ht < 1) return; var y = base;
      d.v.forEach(function (v, i) {
        if (!v) return; var sh = ht * v / d.t, g = sky.createLinearGradient(0, y - sh, 0, y);
        var last = y - sh <= top + 0.5;
        var a = al * (d.ms[i] ? 0.55 : 0.9);
        g.addColorStop(0, rgba(COL[i], last ? 0 : a * 0.9)); g.addColorStop(1, rgba(COL[i], a * 0.55));
        sky.fillStyle = g; sky.fillRect(px - cw / 2, y - sh, cw, sh); y -= sh;
      });
    }
    function counter(pi) {
      var d = days[pi];
      x.textAlign = 'left'; x.fillStyle = '#e8875f'; x.font = '400 44px ' + FONT;
      x.fillText(fmt(cum[pi]), 24, 54);
      x.font = '13px ' + FONT; x.fillStyle = '#9a9ab0';
      x.fillText('tokens through ' + dateOf(d.doy), 26, 76);
    }

    var cw = (w - 40) / 365 * 1.3;
    var SPEED = 28, PLAY = N / SPEED;
    var lastLoop = -1, prevEl = 0;
    // Model readouts: Claude on one row and the others on a second on wide screens; three columns on narrow ones.
    var narrow = w < 500, AH = hz - (narrow ? 142 : 130);
    var MON = MONTHS.map(function (m, mi) {
      var ds = days.filter(function (d) { return d.doy >= MSTART[mi] && (mi === 11 || d.doy < MSTART[mi + 1]); }), v = COL.map(function () { return 0; });
      ds.forEach(function (d) { d.v.forEach(function (a, i) { v[i] += a; }); });
      var endDoy = mi === 11 ? days[N - 1].doy + 1 : MSTART[mi + 1];
      return { m: m, v: v, t: sum(v), end: ds.length ? days.indexOf(ds[ds.length - 1]) : -1, sim: ds.every(function (d) { return d.sim; }), cx: X((MSTART[mi] + endDoy) / 2), x0: X(MSTART[mi]) + 2, x1: X(endDoy) - 2, born: null };
    }).filter(function (q) { return q.t; });

    function frame(el) {
      var loop = 0, lt = el, p = Math.min(N, lt * SPEED), i, k;
      if (loop !== lastLoop || el < prevEl) { lastLoop = loop; MON.forEach(function (q) { q.born = null; }); } prevEl = el;
      MON.forEach(function (q) { if (q.born === null && p >= q.end + 1) q.born = el; });
      x.clearRect(0, 0, w, h); sky.clearRect(0, 0, w, hz);
      for (i = 0; i < p; i++) {
        var d = days[i]; if (!d.t) continue;
        var age = p - i, flare = Math.max(0, 1 - age / 6), wb = Math.exp(-Math.pow((i - p) / 14, 2));
        var ht = hf(d.t) * AH * ease(age / 4) * (0.9 + 0.07 * Math.sin(el * 1.6 - d.doy * 0.09) + 0.12 * wb);
        var px = X(d.doy) + Math.sin(el * 0.7 + d.doy * 0.05) * 4, al = 1 + 0.5 * flare + 0.4 * wb;
        stackCurtain(d, px, hz - ht, hz, cw * (1 + 0.6 * flare), al);
      }
      // Ripples: each new day stirs the water under it by its size, and the stir fades as the year moves on.
      var raw = new Float32Array(ncol), amp = new Float32Array(ncol), pt = lt * SPEED;
      for (i = Math.max(0, Math.floor(p) - 80); i < p; i++) raw[Math.min(ncol - 1, Math.floor(X(days[i].doy) / 8))] += hf(days[i].t) * Math.exp(-(pt - i) / 10);
      for (k = 0; k < ncol; k++) { var e = 0; for (var j = -6; j <= 6; j++) e += (raw[k + j] || 0) * (1 - Math.abs(j) / 7); amp[k] = Math.min(1, e / 6); }
      finish(el, amp);
      // When a month ends, a wave of color pulses down under the water toward the month's name, and its total fades in above the name.
      var LY = h - 8, TY = h - 28, prevR = -1e9;
      MON.forEach(function (q) {
        if (q.born === null) return;
        var age = el - q.born, g = ease(age / 1.2), dim = q.sim ? 0.6 : 1;
        var yc = hz + 10 + (TY - 18 - hz - 10) * g, fade = 1 - Math.max(0, age - 0.55) / 0.4;
        if (fade > 0) {
          x.save(); x.globalCompositeOperation = 'lighter';
          var half = (q.x1 - q.x0) / 2, share = [], run = 0; q.v.forEach(function (v) { share.push(run += v / q.t); });
          for (var kk = 4; kk >= 0; kk--) {
            var row = kk === 0 ? 1 : 0.3 * (1 - kk / 5), r = 9 + kk * 4, al0 = 0.5 * dim * fade * row;
            for (var xx = q.x0; xx <= q.x1; xx += 4) {
              var u = (xx - q.x0) / (q.x1 - q.x0), m = share.findIndex(function (s) { return u <= s + 1e-9; }), taper = Math.pow(Math.sin(Math.PI * u), 0.7);
              var yy = yc - kk * 11 * g + 8 * (1 - Math.pow((xx - q.cx) / half, 2)) + Math.sin(xx * 0.08 + el * 5 + kk) * 3;
              var gr = x.createRadialGradient(xx, yy, 0, xx, yy, r);
              gr.addColorStop(0, rgba(COL[m < 0 ? 0 : m], al0 * taper)); gr.addColorStop(1, rgba(COL[m < 0 ? 0 : m], 0));
              x.fillStyle = gr; x.fillRect(xx - r, yy - r, 2 * r, 2 * r);
            }
          }
          x.restore();
        }
        var t = ease((age - 1.0) / 0.6);
        if (t > 0) {
          x.textAlign = 'center'; x.font = '600 ' + (narrow ? 8 : w < 900 ? 11 : 13) + 'px ' + FONT; x.fillStyle = 'rgba(240,240,250,' + (t * dim) + ')';
          // A total never overlaps the one before it (December is only two days wide).
          // 0M to 999M, then 1.0B to 999.9B.
          var lbl = Math.round(q.t / 1e6) < 1000 ? Math.round(q.t / 1e6) + 'M' : (q.t / 1e9).toFixed(1) + 'B', tw = x.measureText(lbl).width;
          var tx = Math.min(w - 4 - tw / 2, Math.max(q.cx, prevR + 6 + tw / 2)); prevR = tx + tw / 2;
          x.fillText(lbl, tx, TY);
          var fl = Math.max(0, 1 - Math.abs(age - 1.1) / 0.5);
          if (fl > 0) { x.font = '12px ' + FONT; x.fillStyle = 'rgba(255,255,255,' + fl + ')'; x.fillText(q.m, q.cx, LY); }
        }
      });
      var pi = Math.max(0, Math.min(N - 1, Math.round(p) - 1)), hx = X(days[pi].doy);
      if (p < N) { x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(hx, 20, 1, hz - 20); }
      counter(pi);
      NAMES.forEach(function (nm, i) {
        var col = narrow ? i % 3 : i < 4 ? i : i - 4, rw = narrow ? Math.floor(i / 3) : i < 4 ? 0 : 1;
        var cx = 26 + col * (narrow ? (w - 40) / 3 : 124), cy = (narrow ? 100 : 104) + rw * (narrow ? 16 : 19);
        x.fillStyle = COL[i]; x.beginPath(); x.arc(cx + 4, cy - 4, narrow ? 3.5 : 4, 0, 2 * Math.PI); x.fill();
        x.textAlign = 'left'; x.font = (narrow ? '10px ' : '12px ') + FONT; x.fillStyle = '#9a9ab0'; x.fillText(nm, cx + 14, cy);
        x.fillStyle = '#e6e6ee'; x.fillText(fmt(mcum[pi][i]), cx + 14 + x.measureText(nm + ' ').width, cy);
      });
    }

    // People who turned motion off see the finished year, still.
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lastLoop = 0; MON.forEach(function (q) { q.born = 0; }); frame(PLAY + 3);
      return { stop: function () {} };
    }
    var t0 = performance.now(), raf = 0, seen = restartAt;
    var loopFn = function (now) {
      if (restartAt > seen) { seen = restartAt; t0 = now; }
      frame((now - t0) / 1000);
      raf = requestAnimationFrame(loopFn);
    };
    raf = requestAnimationFrame(loopFn);
    return { stop: function () { cancelAnimationFrame(raf); } };
  }

  // Days as [day of year, Opus, Sonnet, Fable, Haiku, Kimi K3, DeepSeek, Gemini, Ollama, Grok, Claude simulated].
  function toRaw(rows) {
    return rows.map(function (r) { return [Math.round((Date.parse(r[0]) - Date.UTC(2026, 0, 1)) / 864e5)].concat(r.slice(1)); });
  }

  var host = document.getElementById('ai-usage-chart');
  if (!host) return;
  var restart = document.querySelector('.au-restart');
  var chart = null, width = 0, RAW = null;
  function mount() {
    var cw = host.clientWidth;
    if (!RAW || cw === width) return;
    width = cw;
    if (chart) chart.stop();
    chart = lakeChart(host, RAW);
  }
  if (restart) restart.addEventListener('click', function () { restartAt = performance.now(); });
  var timer = 0;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(mount, 200); });
  var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('400 44px "Space Grotesk"'), document.fonts.load('600 13px "Space Grotesk"')]).catch(function () {}) : Promise.resolve();
  Promise.all([fetch(host.getAttribute('data-src')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }), fonts])
    .then(function (res) { RAW = toRaw(res[0].days); mount(); })
    .catch(function () { host.textContent = 'The daily numbers failed to load.'; });
})();
