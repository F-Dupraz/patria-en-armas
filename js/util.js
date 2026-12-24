/* ============================================================
 * util.js — espacio de nombres, matemática, caminos y guardado
 * ============================================================ */
(function () {
  'use strict';

  var TD = {};
  window.TD = TD;

  // Resolución virtual: todo el juego se dibuja en 1280x720 y se escala a la ventana.
  TD.W = 1280;
  TD.H = 720;
  TD.TOP_H = 44;     // alto de la barra superior del HUD
  TD.BAR_Y = 640;    // comienzo de la barra inferior del HUD

  // Vista: el lienzo de la interfaz. En PC y tablet coincide con el mundo (1280x720).
  // En pantallas chicas (celulares) pasa a modo compacto: 480 unidades de alto y un ancho
  // que acompaña la proporción de la pantalla, así los textos y botones se ven un 50 % más
  // grandes. main.js la recalcula en cada cambio de tamaño; ui.js elige el diseño según `compact`.
  //   css: píxeles CSS por unidad · touch: el último toque fue con el dedo
  //   zoom / zoomNaval: la lupa del celular (ver TD.LUPA) · top: lo más alto del mundo que se ve
  TD.View = { w: TD.W, h: TD.H, compact: false, css: 1, touch: false, zoom: 1, zoomNaval: 1, top: TD.TOP_H };
  TD.CH = 480;            // alto de la vista compacta
  TD.CW_MIN = 854;        // ancho mínimo (16:9) y máximo (bien apaisada) de la vista compacta
  TD.CW_MAX = 1280;

  /* La lupa (docs/ESTILO.md, «Escala en el mapa»): en celular todo lo que está parado en el mapa
   * se dibuja más grande, cada cosa alrededor de su punto de apoyo. Es solo dibujo: posiciones,
   * alcances, tiempos y balance son los mismos que en PC.
   *   tropa: soldados, héroes, torres y solares · barco · camino: ancho · decorado: casas, árboles…
   *   texto: los carteles que flotan sobre las unidades */
  TD.LUPA = { tropa: 1.4, barco: 1.15, camino: 1.25, decorado: 1.3, texto: 1.3 };

  // Cuánto se agranda algo: las torres pegadas al borde de arriba, lo que entre sin que las corte la barra
  TD.zoomDe = function (o) {
    var V = TD.View, z = V.zoom;
    if (z === 1 || !o) return z;
    if (o.def && o.def.naval) return V.zoomNaval;
    if (o.slot) return TD.clamp((o.y + TD.corrido(o).y - V.top - 3) / TD.Draw.towerTop(o), 1, z);
    return z;
  };
  /* Con la lupa, un solar pegado al camino lo pisaría: se dibuja corrido hacia afuera, él y su torre
   * (`corr`, lo calcula TD.apartar). La posición de la partida es la de siempre. */
  var QUIETO = { x: 0, y: 0 };
  TD.corrido = function (o) {
    if (TD.View.zoom === 1 || !o) return QUIETO;
    return (o.slot ? o.slot.corr : o.corr) || QUIETO;
  };
  // Busca para cada solar el lugar más cercano donde su base no toque el camino ni otro solar
  TD.apartar = function (g) {
    var RX = 52, RY = 25, LEJOS = 60, borde = 24 * TD.LUPA.camino + 3, pasos = [], i, x, y, vuelta;
    for (y = -LEJOS; y <= LEJOS; y += 3) for (x = -LEJOS; x <= LEJOS; x += 3) if (x * x + y * y <= LEJOS * LEJOS) pasos.push([x, y, Math.sqrt(x * x + y * y)]);
    pasos.sort(function (a, b) { return a[2] - b[2]; });
    var pts = [], q = {}, d;
    g.paths.forEach(function (p) { if (!p.naval) for (d = 0; d <= p.length; d += 6) { p.at(d, q); pts.push([q.x, q.y]); } });
    // cuánto se mete la base (una elipse) en el camino, en u
    function pisa(cx, cy, cerca) {
      var peor = 0, j, k, a, m, dx, dy;
      for (j = 0; j < 20; j++) {
        a = j / 20 * Math.PI * 2; x = cx + Math.cos(a) * RX; y = cy + Math.sin(a) * RY; m = Infinity;
        for (k = 0; k < cerca.length; k++) { dx = cerca[k][0] - x; dy = cerca[k][1] - y; m = Math.min(m, dx * dx + dy * dy); }
        peor = Math.max(peor, borde - Math.sqrt(m));
      }
      return peor;
    }
    function encima(s, cx, cy) {                                       // cuánto se monta sobre otro solar
      var peor = 0;
      g.slots.forEach(function (o) {
        if (o === s) return;
        var ex = (cx - o.x - o.corr.x) / (RX * 2), ey = (cy - o.y - o.corr.y) / (RY * 2);
        peor = Math.max(peor, 1 - Math.sqrt(ex * ex + ey * ey));
      });
      return peor * 50;
    }
    g.slots.forEach(function (s) { s.corr = { x: 0, y: 0 }; });
    for (vuelta = 0; vuelta < 2; vuelta++) g.slots.forEach(function (s) {
      var cerca = pts.filter(function (p) { return Math.abs(p[0] - s.x) < 160 && Math.abs(p[1] - s.y) < 130; }), mejor = null, mn = Infinity;
      for (i = 0; i < pasos.length; i++) {
        var p = pasos[i], cx = s.x + p[0], cy = s.y + p[1], nota;
        if (p[2] * 0.12 >= mn) break;                                // más lejos ya no puede mejorar
        if (p[0] && (cx < 54 || cx > TD.W - 54) && Math.abs(cx - TD.W / 2) > Math.abs(s.x - TD.W / 2)) continue;
        if (p[1] > 0 && cy > (g.waterY != null ? 372 : 584)) continue;
        if (p[1] < 0 && cy < 118) continue;
        nota = p[2] * 0.12 + encima(s, cx, cy) * 2;
        if (nota < mn) nota += pisa(cx, cy, cerca) * 2;
        if (nota < mn) { mn = nota; mejor = p; }
      }
      if (mejor) s.corr = { x: mejor[0], y: mejor[1] };
    });
  };
  // Lleva el lienzo a donde se dibuja el dueño `o` de lo que hay en (x, y): corrido y agrandado
  TD.lupaDe = function (ctx, x, y, o) {
    var c = TD.corrido(o);
    if (c.x || c.y) ctx.translate(c.x, c.y);
    TD.lupa(ctx, x, y, TD.zoomDe(o));
  };
  // Escala el lienzo alrededor de (x, y)
  TD.lupa = function (ctx, x, y, z) {
    if (z === 1) return;
    ctx.translate(x, y); ctx.scale(z, z); ctx.translate(-x, -y);
  };
  // Anota de quién sale un efecto (el fogonazo del fusil, el sombrero que vuela…): al agrandarse
  // el dueño, el efecto se corre con él. No lo usa la lógica.
  TD.ancla = function (f, o) { f.ax = o.x; f.ay = o.y; f.de = o; return f; };

  TD.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  TD.lerp = function (a, b, t) { return a + (b - a) * t; };
  TD.dist = function (ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  };
  TD.rand = function (a, b) { return a + Math.random() * (b - a); };
  TD.pick = function (arr) { return arr[(Math.random() * arr.length) | 0]; };

  // Generador pseudoaleatorio con semilla (para decorados siempre iguales).
  TD.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  TD.merge = function (a, b) {
    var o = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) o[k] = a[k];
    if (b) for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k];
    return o;
  };

  /* ---------- Suavizado Catmull-Rom de una lista de waypoints ---------- */
  TD.smooth = function (pts, seg) {
    seg = seg || 12;
    var out = [], i, j;
    function cr(a, b, c, d, t) {
      var t2 = t * t, t3 = t2 * t;
      return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
    }
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      for (j = 0; j < seg; j++) {
        var t = j / seg;
        out.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]);
      }
    }
    out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    return out;
  };

  /* ---------- Camino: polilínea con distancia acumulada ---------- */
  function Path(pts, naval) {
    this.pts = pts;
    this.naval = !!naval;
    this.cum = [0];
    var L = 0, i;
    for (i = 1; i < pts.length; i++) {
      L += TD.dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      this.cum.push(L);
    }
    this.length = L;
  }

  // Posición y ángulo a una distancia d del inicio.
  Path.prototype.at = function (d, out) {
    out = out || {};
    var pts = this.pts, cum = this.cum, n = pts.length;
    if (d <= 0) d = 0;
    if (d >= this.length) d = this.length;
    var lo = 0, hi = n - 1, m;
    while (hi - lo > 1) {
      m = (lo + hi) >> 1;
      if (cum[m] <= d) lo = m; else hi = m;
    }
    var segLen = cum[hi] - cum[lo];
    var t = segLen > 0 ? (d - cum[lo]) / segLen : 0;
    var ax = pts[lo][0], ay = pts[lo][1], bx = pts[hi][0], by = pts[hi][1];
    out.x = ax + (bx - ax) * t;
    out.y = ay + (by - ay) * t;
    out.ang = Math.atan2(by - ay, bx - ax);
    return out;
  };

  // Punto del camino más cercano a (x, y).
  Path.prototype.nearest = function (x, y) {
    var pts = this.pts, cum = this.cum, best = { d: 0, x: pts[0][0], y: pts[0][1], dist: Infinity }, i;
    for (i = 0; i < pts.length - 1; i++) {
      var ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      var t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      var px = ax + dx * t, py = ay + dy * t;
      var dd = TD.dist(x, y, px, py);
      if (dd < best.dist) {
        best.dist = dd; best.x = px; best.y = py;
        best.d = cum[i] + Math.sqrt(l2) * t;
      }
    }
    return best;
  };

  TD.Path = Path;

  /* ---------- Guardado en localStorage (siempre con try/catch) ---------- */
  var KEY = 'patria_en_armas_v1';

  function defaults() {
    return { unlocked: 1, stars: {}, hero: null, sound: true, music: true, sfxVol: 1, musicVol: 1, tutorialDone: false, welcomeSeen: false, tourPending: false, shake: true, nums: true, diff: 'normal', medals: {}, starsD: {}, ach: {}, stat: {}, endless: { best: 0, kills: 0, hero: null, runs: 0 } };
  }

  TD.Save = {
    data: defaults(),
    load: function () {
      try {
        var raw = window.localStorage.getItem(KEY);
        if (!raw) return;
        var o = JSON.parse(raw);
        if (!o || typeof o !== 'object') return;
        var d = defaults();
        if (typeof o.unlocked === 'number' && o.unlocked >= 1) d.unlocked = Math.floor(o.unlocked);
        if (o.stars && typeof o.stars === 'object') d.stars = o.stars;
        if (typeof o.hero === 'string') d.hero = o.hero;
        if (typeof o.sound === 'boolean') d.sound = o.sound;
        if (typeof o.music === 'boolean') d.music = o.music;
        if (typeof o.sfxVol === 'number' && o.sfxVol >= 0 && o.sfxVol <= 1) d.sfxVol = o.sfxVol;
        if (typeof o.musicVol === 'number' && o.musicVol >= 0 && o.musicVol <= 1) d.musicVol = o.musicVol;
        if (typeof o.tutorialDone === 'boolean') d.tutorialDone = o.tutorialDone;
        if (typeof o.welcomeSeen === 'boolean') d.welcomeSeen = o.welcomeSeen;
        if (typeof o.tourPending === 'boolean') d.tourPending = o.tourPending;
        if (typeof o.shake === 'boolean') d.shake = o.shake;
        if (typeof o.nums === 'boolean') d.nums = o.nums;
        if (o.diff === 'facil' || o.diff === 'normal' || o.diff === 'dificil') d.diff = o.diff;
        if (o.medals && typeof o.medals === 'object') d.medals = o.medals;
        if (o.starsD && typeof o.starsD === 'object') d.starsD = o.starsD;
        if (o.ach && typeof o.ach === 'object') d.ach = o.ach;       // condecoraciones ganadas (ver logros.js)
        if (o.stat && typeof o.stat === 'object') d.stat = o.stat;   // contadores acumulados entre batallas
        if (o.endless && typeof o.endless === 'object') {              // récord del modo Resistencia
          var en = o.endless;
          if (typeof en.best === 'number' && en.best > 0) d.endless.best = Math.floor(en.best);
          if (typeof en.kills === 'number' && en.kills > 0) d.endless.kills = Math.floor(en.kills);
          if (typeof en.runs === 'number' && en.runs > 0) d.endless.runs = Math.floor(en.runs);
          if (typeof en.hero === 'string') d.endless.hero = en.hero;
        }
        this.data = d;
      } catch (e) { /* sin almacenamiento: se juega igual, sin guardar */ }
    },
    save: function () {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (e) { /* ignorado */ }
    },
    reset: function () {
      this.data = defaults();
      try { window.localStorage.removeItem(KEY); } catch (e) { /* ignorado */ }
    },
    // Mayor dificultad con la que se ganó un nivel (0 fácil, 1 normal, 2 difícil; -1 sin ganar).
    // Las victorias anteriores al selector de dificultad cuentan como «fácil».
    medal: function (idx) {
      var k = String(idx), m = this.data.medals[k];
      if (typeof m === 'number' && m >= 0 && m <= 2) return m | 0;
      return this.data.stars[k] != null ? 0 : -1;
    },
    // Mejor cantidad de estrellas de un nivel ganándolo en la dificultad d o en una mayor.
    // Las estrellas anteriores a este registro cuentan solo para «fácil».
    starsAt: function (idx, d) {
      var k = String(idx), a = this.data.starsD[k], n = 0, i;
      if (a && typeof a === 'object') for (i = d; i < 3; i++) if (a[i] > n && a[i] <= 3) n = a[i] | 0;
      if (d <= 0) n = Math.max(n, this.data.stars[k] | 0);
      return n;
    },
    totalStars: function () {
      var n = 0, k;
      for (k in this.data.stars) if (Object.prototype.hasOwnProperty.call(this.data.stars, k)) n += this.data.stars[k] | 0;
      return n;
    }
  };
})();
