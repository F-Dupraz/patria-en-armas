/* ============================================================
 * escenario-acto2.js — los terrenos del Acto II (la Independencia), con las piezas de
 * js/escenario.js. Mismas reglas (docs/ESTILO.md, «Escenarios de batalla»): es solo dibujo
 * y nada pisa un camino ni un solar.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, TAU = Math.PI * 2, W = TD.W, H = TD.H;
  var K = TD.Escenario.kit;
  var INK = K.INK, CAL = K.CAL, TEJA = K.TEJA, MADERA = K.MADERA, ADOBE = K.ADOBE, PAJA = K.PAJA, PIEDRA = K.PIEDRA,
    BOLSA = K.BOLSA, HOJA = K.HOJA, CUERO = K.CUERO, NEGRO = K.NEGRO, AGUA = K.AGUA, HUECO = K.HUECO;
  var traza = K.traza, ink = K.ink, fill = K.fill, poli = K.poli, caja = K.caja, raya = K.raya, ovalo = K.ovalo,
    sombra = K.sombra, palo = K.palo, arco = K.arco;

  /* ---------------- relieve ---------------- */
  var LEJOS = ['#b4c4c6', '#97aab0', '#7d929c'], CERRO = ['#a99d8c', '#8e8272', '#6f6456'],
    SIERRA = ['#8fa891', '#728e7c', '#587264'], NIEVE = ['#fbfaf4', '#dbe2e6'];
  // Un monte facetado: cara iluminada a la izquierda, sombra a la derecha y, si toca, nieve
  function monte(c, x, base, w, h, cols, nieve) {
    var sil = [x - w, base, x - w * 0.55, base - h * 0.55, x - w * 0.34, base - h * 0.52, x, base - h,
      x + w * 0.24, base - h * 0.7, x + w * 0.42, base - h * 0.74, x + w * 0.66, base - h * 0.36, x + w, base];
    poli(c, sil, cols[1]);
    poli(c, [x - w, base, x - w * 0.55, base - h * 0.55, x - w * 0.34, base - h * 0.52, x, base - h, x - w * 0.12, base - h * 0.42, x - w * 0.5, base], cols[0]);
    poli(c, [x, base - h, x + w * 0.24, base - h * 0.7, x + w * 0.42, base - h * 0.74, x + w * 0.66, base - h * 0.36, x + w, base, x + w * 0.34, base, x + w * 0.14, base - h * 0.5], cols[2]);
    if (nieve) {
      c.save(); traza(c, sil); c.closePath(); c.clip();
      poli(c, sil, cols[1]);
      poli(c, [x - w * 0.5, base, x - w * 0.12, base - h * 0.42, x, base - h, x - w * 0.34, base - h * 0.52, x - w * 0.55, base - h * 0.55, x - w, base], cols[0]);
      poli(c, [x, base - h, x + w * 0.14, base - h * 0.5, x + w * 0.34, base, x + w, base, x + w * 0.66, base - h * 0.36, x + w * 0.42, base - h * 0.74, x + w * 0.24, base - h * 0.7], cols[2]);
      poli(c, [x - w, base - h, x - w, base - h * 0.62, x - w * 0.34, base - h * 0.6, x - w * 0.24, base - h * 0.48, x - w * 0.12, base - h * 0.66, x, base - h * 0.54, x, base - h - 2], NIEVE[0]);
      poli(c, [x, base - h - 2, x, base - h * 0.54, x + w * 0.14, base - h * 0.68, x + w * 0.26, base - h * 0.52, x + w * 0.36, base - h * 0.7, x + w * 0.5, base - h * 0.6, x + w, base - h * 0.66, x + w, base - h - 2], NIEVE[1]);
      c.restore();
    }
    poli(c, sil, null, 1.3);
  }
  // Una cadena de montes de lado a lado, los altos atrás
  function cordillera(c, E, base, alto, ancho, cols, nieve, desde, hasta) {
    var rnd = E.rnd, x = desde == null ? -30 : desde, lista = [];
    while (x < (hasta == null ? W + 40 : hasta)) { lista.push([x, ancho * (0.8 + rnd() * 0.5), alto * (0.6 + rnd() * 0.45)]); x += ancho * (0.75 + rnd() * 0.5); }
    lista.sort(function (a, b) { return b[2] - a[2]; }).forEach(function (m) { monte(c, m[0], base + (alto - m[2]) * 0.12, m[1], m[2], cols, nieve); });
  }
  // Piedemonte: una franja ondulada que asienta los montes en el suelo
  function pie(c, E, y, col) {
    var rnd = E.rnd, arriba = [], abajo = [], x;
    for (x = -20; x <= W + 40; x += 46) {
      arriba.push(x, y - 9 + rnd() * 7);
      abajo.unshift(x, y + 4 + rnd() * 8);
    }
    poli(c, arriba.concat(abajo), col);
    raya(c, arriba, 1.1, 'rgba(42,26,16,0.55)');
  }
  // Loma redondeada, con la luz desde arriba a la izquierda
  function loma(c, x, y, rx, h, cols) {
    function p() {
      c.beginPath(); c.moveTo(x - rx, y); c.bezierCurveTo(x - rx * 0.55, y - h * 1.25, x + rx * 0.35, y - h * 1.3, x + rx, y);
      c.quadraticCurveTo(x, y + h * 0.22, x - rx, y); c.closePath();
    }
    p(); fill(c, cols[1]);
    c.save(); p(); c.clip();
    ovalo(c, x - rx * 0.34, y - h * 0.72, rx * 0.5, h * 0.4, cols[0]);
    ovalo(c, x + rx * 0.72, y - h * 0.1, rx * 0.55, h * 0.85, cols[2]);
    // quebradas y matorral, para que no quede pelada
    [[-0.45, 0.62], [-0.08, 0.86], [0.32, 0.7]].forEach(function (q) {
      var qx = x + rx * q[0], qy = y - h * q[1];
      c.beginPath(); c.moveTo(qx, qy); c.quadraticCurveTo(qx + 7, qy + h * 0.3, qx + 4, qy + h * 0.62); ink(c, 1.3, cols[2]);
    });
    [[-0.62, 0.22], [-0.26, 0.4], [0.12, 0.3], [0.48, 0.44], [-0.02, 0.6], [0.66, 0.16]].forEach(function (m) {
      ovalo(c, x + rx * m[0], y - h * m[1], 4.2, 2.6, '#6d7e3c'); ovalo(c, x + rx * m[0] - 1.2, y - h * m[1] - 0.8, 2, 1.2, '#8a9a52');
    });
    c.restore();
    p(); ink(c, 1.2);
  }
  function roca(c, x, y, r, rnd) {
    var a = x - r, b = x + r;
    sombra(c, x + r * 0.35, y + 1, r * 1.15, r * 0.34);
    var sil = [a, y, a + r * 0.2, y - r * (0.6 + rnd() * 0.3), x - r * 0.1, y - r * (0.9 + rnd() * 0.3), x + r * 0.55, y - r * (0.7 + rnd() * 0.2), b, y];
    poli(c, sil, PIEDRA[1]);
    poli(c, [a, y, sil[2], sil[3], sil[4], sil[5], x - r * 0.25, y - r * 0.25], PIEDRA[0]);
    poli(c, [sil[4], sil[5], sil[6], sil[7], b, y, x + r * 0.2, y], PIEDRA[2]);
    poli(c, sil, null, 1.2);
  }
  function nevero(c, x, y, r, rnd) {
    var p = [], q = [], i, a, k;
    for (i = 0; i < 11; i++) {
      a = i / 11 * TAU; k = 0.55 + rnd() * 0.6;
      p.push(x + Math.cos(a) * r * k * 1.3, y + Math.sin(a) * r * k * 0.42);
      q.push(x - r * 0.12 + Math.cos(a) * r * k * 0.9, y - r * 0.06 + Math.sin(a) * r * k * 0.26);
    }
    poli(c, p, NIEVE[1]); ink(c, 0.9, 'rgba(90,100,110,0.45)');
    poli(c, q, NIEVE[0]);
  }
  // Arroyo o acequia: orillas con filo, agua y un brillo que corre
  // `nace`: viene del horizonte, así que arranca en punta y se ensancha al acercarse
  function arroyo(E, c, pts, w, nace) {
    var lisos = TD.smooth(pts, 10), plano = [];
    lisos.forEach(function (p) { plano.push(p[0], p[1]); });
    if (nace) lejano(c, lisos, w);
    else { raya(c, plano, w + 5, MADERA[2]); raya(c, plano, w + 2.6, BOLSA[2]); raya(c, plano, w, AGUA[0]); raya(c, plano, w * 0.45, AGUA[1]); }
    var path = new TD.Path(lisos, true), tmp = {};
    pts.forEach(function (p) { E.reservar(p[0] - w, p[1] - w, p[0] + w, p[1] + w); });
    E.vivo(function (ctx, t) {
      var i, p;
      ctx.strokeStyle = 'rgba(246,242,228,0.8)'; ctx.lineWidth = 1.5;
      for (i = 0; i < 6; i++) {
        p = path.at((t * 26 + i * path.length / 6) % path.length, tmp);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.ang) * 9, p.y + Math.sin(p.ang) * 9); ctx.stroke();
      }
    });
  }
  // El mismo arroyo en perspectiva: cada capa es una cinta que crece desde un hilo
  function lejano(c, pts, w) {
    var largo = [0], i;
    for (i = 1; i < pts.length; i++) largo.push(largo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    function cinta(ancho, col) {
      var izq = [], der = [], i, a, b, ang, r;
      for (i = 0; i < pts.length; i++) {
        a = pts[Math.max(0, i - 1)]; b = pts[Math.min(pts.length - 1, i + 1)];
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        r = ancho / 2 * Math.min(1, 0.08 + largo[i] / 150);
        izq.push(pts[i][0] - Math.sin(ang) * r, pts[i][1] + Math.cos(ang) * r);
        der.unshift(pts[i][0] + Math.sin(ang) * r, pts[i][1] - Math.cos(ang) * r);
      }
      poli(c, izq.concat(der), col);
    }
    cinta(w + 5, MADERA[2]); cinta(w + 2.6, BOLSA[2]); cinta(w, AGUA[0]); cinta(w * 0.45, AGUA[1]);
  }
  // Sembradío: un paño de tierra con sus surcos
  function sembradio(c, x, y, w, h, tono) {
    var cols = [['#c9b86a', '#a89a50'], ['#a8b466', '#86944a'], ['#c9a36b', '#9c7b4c']][tono % 3], i;
    D.rr(c, x, y, w, h, 7); fill(c, cols[0]); ink(c, 1.1, 'rgba(95,61,29,0.55)');
    for (i = y + 7; i < y + h - 2; i += 8) raya(c, [x + 6, i, x + w - 6, i], 1.6, cols[1]);
  }

  /* ---------------- vegetación ---------------- */
  function copa(c, x, cy, lobulos, cols) {
    function p(l) { c.beginPath(); c.ellipse(x + l[0], cy + l[1], l[2], l[2] * (l[3] || 1), 0, 0, TAU); }
    lobulos.forEach(function (l) { p(l); ink(c, 2.6); });
    lobulos.forEach(function (l) { p(l); fill(c, cols[1]); });
    var u = lobulos[0];
    ovalo(c, x + u[2] * 0.4, cy + u[2] * 0.3, u[2] * 0.6, u[2] * 0.6 * (u[3] || 1), cols[2]);
    ovalo(c, x - u[2] * 0.42, cy - u[2] * 0.4 * (u[3] || 1), u[2] * 0.5, u[2] * 0.5 * (u[3] || 1), cols[0]);
  }
  var ROSA = ['#eeb2c6', '#d97fa2', '#a94f78'];
  // Lapacho en flor (septiembre, en Tucumán) y sus pétalos en el suelo
  function lapacho(c, x, y, r, rnd) {
    var i;
    sombra(c, x + 4, y + 2, r * 1.1, r * 0.42);
    for (i = 0; i < 9; i++) ovalo(c, x - r * 1.4 + rnd() * r * 2.8, y - 2 + rnd() * 9, 1.8, 1.2, ROSA[i % 2]);
    palo(c, x, y, x, y - r * 1.1, 3.2);
    copa(c, x, y - r * 1.65, [[0, -r * 0.2, r * 0.85], [-r * 0.68, r * 0.2, r * 0.6], [r * 0.68, r * 0.12, r * 0.64], [r * 0.1, r * 0.35, r * 0.66]], ROSA);
  }
  // Espino: el árbol del valle chileno, de copa chata y tronco torcido
  function espino(c, x, y, r) {
    sombra(c, x + 4, y + 2, r * 1.3, r * 0.35);
    palo(c, x, y, x - 2, y - r * 0.7, 3); palo(c, x - 2, y - r * 0.6, x - r * 0.6, y - r * 1.2, 2); palo(c, x - 2, y - r * 0.6, x + r * 0.6, y - r * 1.15, 2);
    copa(c, x, y - r * 1.35, [[0, 0, r * 0.9, 0.5], [-r * 0.75, r * 0.08, r * 0.62, 0.52], [r * 0.75, r * 0.02, r * 0.68, 0.5]], ['#8a9a52', '#6d7e3c', '#4f5f2e']);
  }
  function alamo(c, x, y, h) {
    var rx = h * 0.17;
    sombra(c, x + 5, y + 1, rx * 1.6, 3.4);
    palo(c, x, y, x, y - h * 0.3, 2.4);
    ovalo(c, x, y - h * 0.6, rx, h * 0.42, HOJA[1]); ink(c, 1.3);
    ovalo(c, x + rx * 0.3, y - h * 0.55, rx * 0.55, h * 0.33, HOJA[2]); ovalo(c, x - rx * 0.4, y - h * 0.68, rx * 0.4, h * 0.22, HOJA[0]);
  }
  // Pino de copa en sombrilla: el de San Lorenzo, junto al convento
  function pino(c, x, y) {
    sombra(c, x + 14, y + 3, 42, 11);
    poli(c, [x - 6, y + 2, x - 3, y - 46, x - 12, y - 58, x - 6, y - 58, x, y - 50, x + 9, y - 62, x + 13, y - 58, x + 4, y - 44, x + 7, y + 2], MADERA[1], 1.4);
    copa(c, x, y - 66, [[0, -4, 34, 0.46], [-28, 5, 20, 0.5], [28, 2, 22, 0.5], [6, -14, 20, 0.5]], ['#5a7f48', '#3f6238', '#2c4a2c']);
  }
  function quisco(c, x, y, s) {
    sombra(c, x + 4, y + 1, 9 * s, 3 * s);
    function tallo(p, w) { raya(c, p, w + 2.4); raya(c, p, w, '#5f8a3a'); raya(c, [p[p.length - 4] - 1, p[p.length - 3], p[p.length - 2] - 1, p[p.length - 1] + 2], 1, '#86a85a'); }
    tallo([x, y - 16 * s, x - 9 * s, y - 16 * s, x - 9 * s, y - 27 * s], 4.6 * s);
    tallo([x, y - 11 * s, x + 9 * s, y - 11 * s, x + 9 * s, y - 24 * s], 4.6 * s);
    tallo([x, y, x, y - 35 * s], 6 * s);
    ovalo(c, x, y - 39 * s, 2 * s, 1.7 * s, CAL[0], 0.8);
  }
  function mata(c, x, y, col) { K.pasto(c, x, y, col); K.pasto(c, x + 5, y + 2, col); }
  // Desparrama algo donde haya lugar: caja = [izq, arriba, der] respecto del pie
  function sembrar(E, n, caja_, f, area) {
    var rnd = E.rnd, i, x, y, a = area || [0, 70, W, 600];
    if (E.z.decorado > 1) n *= 2;                           // cuesta más encontrar lugar: se prueba más veces
    for (i = 0; i < n; i++) {
      x = a[0] + rnd() * (a[2] - a[0]); y = a[1] + rnd() * (a[3] - a[1]);
      if (!E.libre(x - caja_[0], y - caja_[1], x + caja_[2], y + 2, 30)) continue;
      (function (x, y, k, seed) { E.item(y, function (c) { f(c, x, y, k, TD.rng(seed)); }, { suelto: true }); })(x, y, rnd(), 5 + ((rnd() * 1e6) | 0));
      E.reservar(x - caja_[0], y - caja_[1], x + caja_[2], y + 2);
    }
  }
  function hierbas(E, c, n, cols) {
    var rnd = E.rnd, i, x, y;
    if (E.z.decorado > 1) n *= 0.45;                        // en celular, menos y más grandes
    for (i = 0; i < n; i++) {
      x = rnd() * W; y = 60 + rnd() * 560;
      if (E.libre(x - 4, y - 8, x + 4, y + 1, 30)) K.pasto(c, x, y, cols[i % cols.length]);
    }
  }

  /* ---------------- animales ---------------- */
  var PELAJES = [[CUERO[1], CUERO[2], NEGRO[1]], [MADERA[1], MADERA[2], NEGRO[1]], [NEGRO[0], NEGRO[1], NEGRO[2]], [CAL[1], CAL[2], PIEDRA[2]], [ADOBE[1], ADOBE[2], MADERA[2]]];
  // Caballo o mula (`mula`: orejas largas y carga). La cabeza baja a pastar: va en la capa viva
  function caballo(E, x, y, cara, pelo, fase, mula) {
    var col = PELAJES[pelo % PELAJES.length];
    var cuerpo = E.item(y, function (c) {
      c.save(); c.translate(x, y); c.scale(cara, 1);
      sombra(c, 2, 1, 17, 4.6);
      [[-10, 0], [-6, 1], [7, 0], [11, 1]].forEach(function (p) { palo(c, p[0], -12, p[0] + p[1], 0, 2.4, col[1]); });
      raya(c, [-12, -18, -18, -14, -18, -5], 3.4, col[2]);
      ovalo(c, 0, -16, 13, 7.6, col[0], 1.3);
      ovalo(c, 3, -13.6, 8, 3.6, col[1]);
      if (mula) {                                          // la carga: fardos cinchados
        caja(c, -9, -28, 13, 9, BOLSA[1], 1.2); caja(c, -6, -33, 9, 6, CUERO[1], 1.1);
        raya(c, [-3, -28, -3, -9], 1.4, MADERA[2]);
      }
      c.restore();
    });
    E.vivo(function (ctx, t) {
      var baja = Math.max(0, Math.sin(t * 0.6 + fase * 6)) * 11;
      var hx = x + cara * 19, hy = y - 29 + baja;
      raya(ctx, [x + cara * 9, y - 18, hx - cara * 3, hy + 1], 7.4); raya(ctx, [x + cara * 9, y - 18, hx - cara * 3, hy + 1], 5, col[0]);
      raya(ctx, [x + cara * 8, y - 23, hx - cara * 4, hy - 3], 2.2, col[2]);
      ovalo(ctx, hx + cara * 1.6, hy + 1.6, 6.2, 3.8, col[0], 1.3);
      var o = mula ? 8 : 4.6;
      raya(ctx, [hx - cara * 2, hy - 1.6, hx - cara * 4, hy - o], 3); raya(ctx, [hx - cara * 2, hy - 1.6, hx - cara * 4, hy - o], 1.4, col[0]);
      raya(ctx, [hx + cara, hy - 2, hx, hy - o - 0.6], 3); raya(ctx, [hx + cara, hy - 2, hx, hy - o - 0.6], 1.4, col[0]);
      ctx.fillStyle = INK; ctx.fillRect(hx + cara * 2 - 0.7, hy - 0.4, 1.4, 1.6);
    }, cuerpo);
  }
  // El cóndor planea en círculos, con su cuello blanco
  function condor(E, x, y, rx, fase) {
    E.vivo(function (ctx, t) {
      var a = t * 0.22 + fase, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * rx * 0.3, al = Math.sin(t * 1.3 + fase) * 2;
      ctx.beginPath();
      ctx.moveTo(px - 22, py - 5 - al); ctx.quadraticCurveTo(px - 9, py - 5, px, py - 1); ctx.quadraticCurveTo(px + 9, py - 5, px + 22, py - 5 - al);
      ctx.lineTo(px + 16, py - 0.5); ctx.quadraticCurveTo(px + 7, py + 1, px, py + 4); ctx.quadraticCurveTo(px - 7, py + 1, px - 16, py - 0.5);
      ctx.closePath(); fill(ctx, NEGRO[1], 1.2);
      ovalo(ctx, px, py - 1.6, 2.4, 2, CAL[0], 0.9);
    });
  }
  function carancho(E, x, y, rx, fase) {
    E.vivo(function (ctx, t) {
      var a = t * 0.34 + fase, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * rx * 0.34, al = Math.sin(t * 4 + fase) * 2.6;
      ctx.beginPath(); ctx.moveTo(px - 9, py - al); ctx.quadraticCurveTo(px - 4, py - 4, px, py); ctx.quadraticCurveTo(px + 4, py - 4, px + 9, py - al);
      ink(ctx, 2.2, NEGRO[1]);
    });
  }

  /* ---------------- edificios ---------------- */
  // Iglesia colonial: nave con frontis y torre campanario con cúpula
  function iglesia(c, x, yb, cupula) {
    sombra(c, x + 46, yb + 2, 56, 8);
    poli(c, [x + 4, yb - 62, x + 40, yb - 62, x + 44, yb - 34, x, yb - 34], TEJA[1], 1.3);
    poli(c, [x + 4, yb - 62, x + 22, yb - 62, x + 22, yb - 34, x, yb - 34], TEJA[0], 1.1);
    caja(c, x, yb - 34, 44, 34, CAL[1], 1.3); c.fillStyle = CAL[2]; c.fillRect(x + 34, yb - 33, 9, 32);
    poli(c, [x - 2, yb - 34, x + 22, yb - 48, x + 46, yb - 34], CAL[0], 1.3);
    ovalo(c, x + 22, yb - 37, 3.4, 3.4, HUECO, 1);
    arco(c, x + 22, yb, 13, 21); fill(c, MADERA[1], 1.2); raya(c, [x + 22, yb - 19, x + 22, yb], 0.8);
    palo(c, x + 22, yb - 48, x + 22, yb - 58, 1.2, NEGRO[0]); palo(c, x + 18, yb - 55, x + 26, yb - 55, 1.2, NEGRO[0]);
    var tx = x + 50;
    caja(c, tx, yb - 68, 24, 68, CAL[1], 1.3); c.fillStyle = CAL[0]; c.fillRect(tx + 1, yb - 67, 3, 66); c.fillStyle = CAL[2]; c.fillRect(tx + 16, yb - 67, 7, 66);
    arco(c, tx + 12, yb - 46, 9, 15); fill(c, HUECO, 1.1); ovalo(c, tx + 12, yb - 52, 2.4, 3, '#e0ae32', 0.8);
    caja(c, tx - 2, yb - 72, 28, 5, CAL[0], 1.1);
    c.beginPath(); c.moveTo(tx + 1, yb - 72); c.quadraticCurveTo(tx + 3, yb - 88, tx + 12, yb - 89); c.quadraticCurveTo(tx + 21, yb - 88, tx + 23, yb - 72); c.closePath(); fill(c, cupula, 1.3);
    palo(c, tx + 12, yb - 89, tx + 12, yb - 100, 1.2, '#e0ae32'); palo(c, tx + 8, yb - 96, tx + 16, yb - 96, 1.2, '#e0ae32');
  }
  // Casco de hacienda: cuerpo largo de adobe o cal, galería de pilares y tejado
  function hacienda(c, x, yb, w, muro) {
    var i, top = yb - 58;
    sombra(c, x + w / 2 + 10, yb + 3, w / 2 + 12, 9);
    caja(c, x, yb - 30, w, 30, muro[1], 1.3);
    c.fillStyle = muro[2]; c.fillRect(x + 1, yb - 29, w - 2, 9);
    for (i = x + 14; i < x + w - 8; i += 22) { caja(c, i - 4, yb - 19, 8, 19, MADERA[1], 1); }
    for (i = x + 3; i <= x + w - 3; i += (w - 6) / Math.round(w / 24)) palo(c, i, yb, i, yb - 25, 2.6, CAL[0]);
    poli(c, [x + 8, top, x + w - 8, top, x + w + 6, yb - 25, x - 6, yb - 25], TEJA[1]);
    poli(c, [x + 8, top, x + w * 0.45, top, x + w * 0.4, yb - 25, x - 6, yb - 25], TEJA[0]);
    for (i = x + 4; i < x + w; i += 7) raya(c, [i + 3, top + 2, i, yb - 27], 0.8, TEJA[2]);
    poli(c, [x + 8, top, x + w - 8, top, x + w + 6, yb - 25, x - 6, yb - 25], null, 1.4);
    palo(c, x + 9, top, x + w - 9, top, 2.4, TEJA[2]);
  }
  // Ala de claustro: muro encalado con su arquería y tejado corrido
  function claustro(c, x, yb, w) {
    var i, n = Math.floor((w - 8) / 17), paso = (w - 8) / n;
    sombra(c, x + w / 2 + 8, yb + 2, w / 2 + 8, 7);
    caja(c, x, yb - 28, w, 28, CAL[1], 1.3); c.fillStyle = CAL[2]; c.fillRect(x + 1, yb - 4, w - 2, 3);
    for (i = 0; i < n; i++) { arco(c, x + 4 + paso * (i + 0.5), yb - 1, paso - 6, 19); fill(c, HUECO, 1.1); }
    poli(c, [x + 2, yb - 44, x + w - 2, yb - 44, x + w + 4, yb - 27, x - 4, yb - 27], TEJA[1]);
    poli(c, [x + 2, yb - 44, x + w - 2, yb - 44, x + w, yb - 37, x, yb - 37], TEJA[0]);
    for (i = x + 5; i < x + w - 2; i += 6.5) raya(c, [i, yb - 43, i, yb - 28], 0.8, TEJA[2]);
    poli(c, [x + 2, yb - 44, x + w - 2, yb - 44, x + w + 4, yb - 27, x - 4, yb - 27], null, 1.4);
  }
  function tapia(c, x0, y, x1) {
    var i;
    caja(c, x0, y - 10, x1 - x0, 10, ADOBE[1], 1.2); c.fillStyle = ADOBE[0]; c.fillRect(x0 + 1, y - 9, x1 - x0 - 2, 3);
    for (i = x0 + 12; i < x1 - 4; i += 14) raya(c, [i, y - 6, i, y - 1], 0.8, ADOBE[2]);
  }
  function carpa(c, x, y) {
    sombra(c, x + 5, y + 1, 24, 6);
    poli(c, [x - 20, y, x, y - 28, x + 20, y], CAL[1], 1.4);
    poli(c, [x, y - 28, x + 20, y, x + 7, y], CAL[2], 1.1);
    poli(c, [x - 6, y, x, y - 17, x + 6, y], HUECO, 1.1);
    palo(c, x, y - 28, x, y - 33, 1.4);
  }
  // Lancha de desembarco, varada con la proa en la costa
  function lancha(c, x, y) {
    raya(c, [x - 30, y + 9, x + 8, y + 9], 1.4, CAL[0]);
    poli(c, [x - 24, y - 4, x + 18, y - 4, x + 10, y + 7, x - 18, y + 7], MADERA[1], 1.4);
    poli(c, [x - 24, y - 4, x + 18, y - 4, x + 16, y - 1, x - 22, y - 1], MADERA[0]);
    palo(c, x - 14, y - 4, x - 27, y + 8, 1.4, MADERA[0]); palo(c, x + 2, y - 4, x - 10, y + 10, 1.4, MADERA[0]);
  }

  /* ============================================================
   * 1812 — Tucumán. El campo de las Carreras, en septiembre: los lapachos en flor, los ranchos
   * de los gauchos, la ciudad de San Miguel y la sierra del Aconquija al fondo.
   * ============================================================ */
  function tucuman(E, c) {
    K.suelo(c, E, '#b9be74', '#a3ac60', ['rgba(163,172,96,0.6)', 'rgba(214,188,108,0.4)', 'rgba(125,145,70,0.22)']);
    cordillera(c, E, 112, 62, 120, LEJOS, true);
    cordillera(c, E, 122, 46, 96, SIERRA, false);
    pie(c, E, 124, '#9fac66');
    E.reservar(0, 0, W, 134);
    // manantial al sudeste
    arroyo(E, c, [[1300, 452], [1226, 470], [1196, 532], [1140, 566], [1130, 640]], 13);
    // la ciudad de San Miguel
    E.item(236, function (c) { K.casa(c, 876, 236, 50, { hf: 24, d: 16, muro: CAL }, TD.rng(3)); });
    E.item(216, function (c) { iglesia(c, 940, 216, TEJA[1]); });
    E.item(238, function (c) { hacienda(c, 1042, 238, 92, CAL); });
    E.item(206, function (c) { iglesia(c, 1154, 206, '#1f3a6e'); });
    E.item(252, function (c) { K.casa(c, 1186, 252, 46, { hf: 24, d: 16, teja: true, muro: BOLSA }, TD.rng(8)); });
    E.reservar(866, 130, 1244, 256);
    K.bandera(E, 1036, 214, 46, D.natFlag(), 22, 14);
    K.cartel(E, 1060, 262, 'San Miguel de Tucumán');
    K.humo(E, 896, 190, 4, PIEDRA[0], 0.3);
    // los ranchos de los gauchos, con palenque y tropilla
    E.item(420, function (c) { K.rancho(c, 262, 420, 66, { puerta: 0.3 }); });
    E.reservar(250, 366, 340, 424);
    K.humo(E, 312, 372, 4, PIEDRA[0], 0.6);
    E.item(452, function (c) { palo(c, 352, 452, 352, 434, 3); palo(c, 440, 452, 440, 434, 3); palo(c, 348, 437, 444, 437, 3); });
    caballo(E, 372, 446, 1, 0, 0.1); caballo(E, 424, 450, -1, 2, 0.6);
    E.reservar(346, 408, 452, 458);
    E.item(442, function (c) { K.rancho(c, 140, 442, 56, { puerta: 0.6, hf: 20 }); });
    E.reservar(130, 392, 204, 446);
    K.fogon(E, 232, 492);
    caballo(E, 286, 528, 1, 1, 0.3); caballo(E, 180, 540, -1, 4, 0.8);
    E.reservar(160, 496, 312, 544);
    K.cartel(E, 318, 572, 'Campo de las Carreras');
    E.item(470, function (c) { K.carreta(c, 890, 420, true); });
    E.reservar(858, 372, 938, 424);
    carancho(E, 420, 100, 60, 0); carancho(E, 760, 94, 46, 2.4);
    // lapachos, naranjos, talas y pajonales
    sembrar(E, 130, [16, 40, 16], function (c, x, y, k, rnd) {
      if (k < 0.3) lapacho(c, x, y, 12 + k * 14, rnd);
      else K.arbol(c, x, y, 10 + k * 5, k < 0.6, rnd);
    });
    sembrar(E, 40, [8, 12, 12], function (c, x, y) { mata(c, x, y, '#b89a4e'); });
    hierbas(E, c, 420, ['#7d9146', '#8f9a4e', '#b89a4e']);
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 210 }, claro: '#c9a36b' };
  }

  /* ============================================================
   * 1813 — San Lorenzo. Al oeste del convento de San Carlos, la barranca del Paraná donde
   * desembarcan las dos columnas. El pino, la huerta y los caballos de los granaderos.
   * ============================================================ */
  function sanlorenzo(E, c) {
    K.suelo(c, E, '#b9be74', '#a3ac60', ['rgba(163,172,96,0.6)', 'rgba(205,176,122,0.4)', 'rgba(95,120,70,0.24)']);
    // el río, a la izquierda, con su barranca
    var costa = [], y, i;
    for (y = -20; y <= H + 20; y += 30) costa.push(60 + Math.sin(y * 0.02) * 10 + Math.sin(y * 0.057) * 4, y);
    function agua() { traza(c, costa); c.lineTo(-30, costa[costa.length - 1]); c.lineTo(-30, -20); c.closePath(); }
    traza(c, costa); ink(c, 28, BOLSA[2]); traza(c, costa); ink(c, 18, MADERA[0]);
    for (i = 0; i < costa.length - 2; i += 2) {
      for (var k = 0; k < 1; k += 0.2) {
        var px = costa[i] + (costa[i + 2] - costa[i]) * k, py = costa[i + 1] + 30 * k;
        raya(c, [px + 3, py, px + 11 + E.rnd() * 3, py + 3], 1, MADERA[2]);
      }
    }
    agua(); fill(c, AGUA[0]);
    c.save(); agua(); c.clip();
    [[34, AGUA[1]], [20, AGUA[2]], [9, AGUA[3]]].forEach(function (a) { traza(c, costa); ink(c, a[0], a[1]); traza(c, costa); ink(c, a[0] - 3, AGUA[0]); });
    c.restore();
    traza(c, costa); ink(c, 2);
    E.reservar(0, 0, 92, H);
    // las lanchas al pie de cada columna y la escuadrilla fondeada
    E.g.paths.forEach(function (p) {
      var s = p.pts[0];
      E.item(s[1] + 34, function (c) { lancha(c, 42, s[1] + 30); lancha(c, 36, s[1] - 34); });
    });
    E.vivo(function (ctx, t) {
      [[30, 104], [28, 362], [32, 446]].forEach(function (v, j) { TD.Mapa.velero(ctx, v[0], v[1] + Math.sin(t * 1.2 + j * 2) * 1.6, 0.72); });
      var j;
      for (j = 0; j < 9; j++) {
        var wx = 8 + (j * 17) % 30 + Math.sin(t * 0.9 + j) * 3, wy = 70 + j * 62;
        ctx.strokeStyle = 'rgba(246,242,228,' + (0.3 + 0.4 * Math.max(0, Math.sin(t * 1.6 + j * 2.1))) + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 6, wy - 3, wx + 13, wy); ctx.stroke();
      }
    });
    K.cartel(E, 142, 590, 'Río Paraná');

    // el convento de San Carlos: claustro encalado, iglesia y campanario, con la huerta al lado
    D.rr(c, 1046, 446, 232, 168, 8); fill(c, BOLSA[0]); ink(c, 1.2, 'rgba(95,61,29,0.6)');
    E.item(520, function (c) { claustro(c, 1064, 520, 120); }, { hito: true });
    E.item(586, function (c) { iglesia(c, 1186, 586, TEJA[1]); });
    E.item(590, function (c) { claustro(c, 1062, 590, 112); });
    E.item(548, function (c) { K.arbol(c, 1084, 550, 9, true, TD.rng(11)); K.aljibe(c, 1124, 550); K.arbol(c, 1162, 550, 9, true, TD.rng(12)); });
    E.reservar(1040, 440, 1280, 614);
    K.bandera(E, 1052, 586, 58, D.natFlag(), 24, 15);
    K.cartel(E, 1150, 446, 'Convento de San Carlos');
    E.item(592, function (c) { pino(c, 978, 590); }, { hito: true });
    E.reservar(930, 500, 1036, 600);
    K.cartel(E, 898, 590, 'El pino');
    // los caballos de los granaderos, escondidos atrás del convento
    caballo(E, 1190, 414, -1, 1, 0.2); caballo(E, 1228, 424, -1, 2, 0.7); caballo(E, 1250, 406, -1, 0, 0.45);
    E.reservar(1172, 372, 1270, 430);
    // ranchos de pescadores y el resto del monte de la costa
    E.item(360, function (c) { K.rancho(c, 224, 360, 52, { puerta: 0.34, hf: 20 }); });
    E.reservar(214, 312, 284, 364);
    K.humo(E, 262, 316, 3.6, PIEDRA[0], 0.4);
    E.item(120, function (c) { K.ombu(c, 836, 122, TD.rng(21)); });
    E.reservar(780, 40, 900, 132);
    carancho(E, 150, 130, 50, 1); carancho(E, 140, 330, 40, 3.6);
    sembrar(E, 120, [15, 34, 15], function (c, x, y, k, rnd) { K.arbol(c, x, y, 9 + k * 6, k < 0.15, rnd); }, [100, 70, 1270, 600]);
    sembrar(E, 30, [9, 22, 9], function (c, x, y, k) { K.tuna(c, x, y, 0.75 + k * 0.3); }, [100, 70, 1270, 600]);
    hierbas(E, c, 440, ['#7d9146', '#8f9a4e', '#6a8248']);
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 220 }, claro: '#c9a36b' };
  }

  /* ============================================================
   * 1817 — El Cruce de los Andes. La cordillera nevada, el sendero entre los riscos, el
   * campamento con sus mulas y cañones desarmados, la casucha de piedra y los cóndores.
   * ============================================================ */
  function andes(E, c) {
    K.suelo(c, E, '#bdb3a2', '#a1988a', ['rgba(143,132,116,0.4)', 'rgba(214,205,188,0.45)', 'rgba(122,110,94,0.2)']);
    cordillera(c, E, 122, 74, 128, LEJOS, true);
    cordillera(c, E, 134, 40, 84, CERRO, false, -20, 560);
    monte(c, 850, 140, 120, 94, CERRO, true);
    cordillera(c, E, 134, 36, 84, CERRO, false, 960, 1060);
    pie(c, E, 138, '#b4ab9a');
    E.reservar(0, 0, W, 144);
    // nace al pie de la cordillera, justo en la línea del horizonte
    arroyo(E, c, [[124, 131], [112, 152], [92, 190], [108, 262], [70, 330], [76, 400], [30, 440], [-20, 448]], 11, true);
    // peñascos a los costados del sendero
    [[80, 262, 34], [560, 190, 38], [884, 212, 44], [1222, 330, 52], [1180, 592, 60], [520, 596, 40], [262, 292, 26], [1010, 600, 30]].forEach(function (m, i) {
      var x = m[0], y = m[1], r = m[2];
      if (!E.libre(x - r, y - r, x + r, y + 4, 30)) return;
      E.item(y, function (c) {
        var rnd = TD.rng(60 + i);
        roca(c, x - r * 0.4, y - r * 0.2, r * 0.62, rnd); roca(c, x + r * 0.5, y - r * 0.05, r * 0.46, rnd); roca(c, x, y + 2, r * 0.56, rnd);
      });
      E.reservar(x - r, y - r, x + r, y + 4);
    });
    // el campamento: carpas, fogón, cañón desarmado sobre su zorra y las mulas
    E.item(384, function (c) { carpa(c, 540, 384); }, { hito: true });
    E.item(372, function (c) { carpa(c, 592, 374); });
    E.reservar(516, 340, 616, 388);
    K.fogon(E, 566, 420);
    K.humo(E, 566, 408, 4.5, PIEDRA[0], 0.5);
    E.item(462, function (c) {
      sombra(c, 572, 463, 30, 6);
      caja(c, 548, 452, 46, 7, MADERA[1], 1.3); K.rueda(c, 556, 460, 5); K.rueda(c, 586, 460, 5);
      raya(c, [552, 448, 596, 444], 11); raya(c, [552, 448, 596, 444], 8.4, '#b87a3d'); raya(c, [556, 446, 592, 443], 2, '#f0c08a');
      K.barril(c, 530, 462); K.barril(c, 518, 456);
    });
    E.reservar(508, 430, 600, 468);
    caballo(E, 500, 384, 1, 1, 0.1, true); caballo(E, 620, 450, -1, 4, 0.55, true); caballo(E, 476, 428, 1, 0, 0.85, true);
    E.reservar(455, 350, 645, 456);
    if (E.z.decorado > 1) K.bandera(E, 588, 392, 40, D.natFlag(), 22, 14); else K.bandera(E, 520, 342, 40, D.natFlag(), 22, 14);
    K.cartel(E, 560, 328, 'Campamento');
    // la casucha del correo, de piedra, con su cruz
    E.item(348, function (c) {
      var x = 876, yb = 348, i;
      sombra(c, x + 34, yb + 2, 38, 8);
      caja(c, x, yb - 28, 58, 28, PIEDRA[1], 1.3); c.fillStyle = PIEDRA[2]; c.fillRect(x + 44, yb - 27, 13, 26);
      for (i = 0; i < 16; i++) raya(c, [x + 4 + (i * 17) % 48, yb - 24 + (i % 4) * 6.4, x + 11 + (i * 17) % 48, yb - 24 + (i % 4) * 6.4], 1, PIEDRA[2]);
      arco(c, x + 20, yb, 13, 19); fill(c, HUECO, 1.2);
      c.beginPath(); c.moveTo(x - 4, yb - 26); c.quadraticCurveTo(x + 29, yb - 62, x + 62, yb - 26); c.closePath(); fill(c, ADOBE[1], 1.4);
      c.beginPath(); c.moveTo(x + 2, yb - 30); c.quadraticCurveTo(x + 18, yb - 48, x + 30, yb - 45); c.quadraticCurveTo(x + 14, yb - 40, x + 10, yb - 30); c.closePath(); fill(c, ADOBE[0]);
      palo(c, x + 29, yb - 44, x + 29, yb - 60, 1.6); palo(c, x + 23, yb - 55, x + 35, yb - 55, 1.6);
    });
    E.reservar(866, 288, 946, 354);
    K.cartel(E, 908, 372, 'Casucha');
    caballo(E, 920, 432, -1, 1, 0.35, true); caballo(E, 872, 446, 1, 2, 0.7, true);
    E.reservar(850, 396, 946, 452);
    K.cartel(E, 420, 138, 'Paso de Los Patos');
    K.cartel(E, 850, 156, 'Aconcagua');
    condor(E, 300, 118, 90, 0); condor(E, 700, 104, 66, 2.1); condor(E, 990, 250, 40, 4);
    sembrar(E, 190, [12, 16, 12], function (c, x, y, k, rnd) { roca(c, x, y, 5 + k * 8, rnd); });
    // neveros y matas de coirón
    var i2, x, y2;
    for (i2 = 0; i2 < 46; i2++) {
      x = E.rnd() * W; y2 = 150 + E.rnd() * 450;
      if (!E.libre(x - 22, y2 - 8, x + 22, y2 + 8, 32)) continue;
      nevero(c, x, y2, 14 + E.rnd() * 14, E.rnd);
    }
    hierbas(E, c, 150, ['#b89a4e', '#8a7a3e']);
    return { calle: { borde: '#6f675e', relleno: '#cfc5b4', piedra: 70 }, claro: '#c9bfac', velo: 'rgba(160,150,135,0.14)' };
  }

  /* ============================================================
   * 1817 — Chacabuco. Verano seco en Chile: la cuesta entre lomas, espinos y quiscos, y al pie
   * las casas de Chacabuco, hacia donde convergen las dos columnas.
   * ============================================================ */
  function chacabuco(E, c) {
    K.suelo(c, E, '#c7b878', '#b0a064', ['rgba(176,160,100,0.55)', 'rgba(214,188,108,0.4)', 'rgba(140,110,60,0.2)']);
    cordillera(c, E, 108, 58, 130, LEJOS, true);
    pie(c, E, 112, '#b6a86c');
    var LOMA = ['#c4ae70', '#a8925a', '#84704a'], LOMAV = ['#a9a864', '#8f8f50', '#6f7040'];
    [[180, 140, 190, 40, LOMAV], [520, 134, 220, 52, LOMA], [900, 142, 250, 66, LOMA], [1200, 136, 200, 50, LOMAV], [720, 150, 130, 30, LOMAV]].forEach(function (l) { loma(c, l[0], l[1], l[2], l[3], l[4]); });
    E.reservar(0, 0, W, 134);
    // las lomas de la cuesta, entre una columna y otra
    [[500, 410, 62, 30], [760, 478, 56, 26], [948, 420, 74, 34], [1150, 372, 88, 40], [150, 556, 100, 34]].forEach(function (l) {
      if (!E.libre(l[0] - l[2], l[1] - l[3], l[0] + l[2], l[1] + 4, 30)) return;
      E.item(l[1] - 8, function (c) {
        var rnd = TD.rng(l[0]);
        sombra(c, l[0] + 10, l[1] + 3, l[2], 8); loma(c, l[0], l[1], l[2], l[3], LOMA);
        roca(c, l[0] - l[2] * 0.72, l[1] + 3, 9, rnd); roca(c, l[0] + l[2] * 0.5, l[1] + 4, 7, rnd); roca(c, l[0] - l[2] * 0.5, l[1] + 5, 5, rnd);
        mata(c, l[0] + l[2] * 0.78, l[1] + 2, '#8a7a3e');
      });
      E.reservar(l[0] - l[2], l[1] - l[3], l[0] + l[2], l[1] + 4);
    });
    // las casas de Chacabuco: casco, capilla, tapia y la viña
    E.item(176, function (c) { hacienda(c, 30, 176, 96, BOLSA); });
    E.item(182, function (c) { iglesia(c, 68 + 70, 182, TEJA[1]); });
    E.item(196, function (c) { tapia(c, 20, 196, 132); });
    E.reservar(14, 82, 216, 200);
    K.bandera(E, 24, 170, 46, 'es', 20, 13);
    K.cartel(E, 116, 214, 'Casas de Chacabuco');
    K.humo(E, 56, 122, 4, PIEDRA[0], 0.2);
    K.cartel(E, 812, 142, 'Cuesta de Chacabuco');
    carancho(E, 420, 100, 70, 1); carancho(E, 1040, 92, 54, 3);
    sembrar(E, 90, [22, 34, 22], function (c, x, y, k) { espino(c, x, y, 11 + k * 7); });
    sembrar(E, 70, [14, 42, 14], function (c, x, y, k) { quisco(c, x, y, 0.75 + k * 0.35); });
    sembrar(E, 110, [10, 14, 10], function (c, x, y, k, rnd) { roca(c, x, y, 4 + k * 7, rnd); });
    hierbas(E, c, 460, ['#a89440', '#b89a4e', '#8a7a3e']);
    return { calle: { borde: '#8c7046', relleno: '#dcc08c', piedra: 150 }, claro: '#c9a36b' };
  }

  /* ============================================================
   * 1818 — Maipú. Los llanos del Maipo, con sus chacras, acequias, álamos y viñas; la
   * hacienda de Lo Espejo, los Cerrillos y la cordillera al fondo.
   * ============================================================ */
  function maipu(E, c) {
    K.suelo(c, E, '#bfc076', '#a8a862', ['rgba(168,168,98,0.55)', 'rgba(214,188,108,0.42)', 'rgba(125,145,70,0.22)']);
    cordillera(c, E, 112, 70, 134, LEJOS, true);
    pie(c, E, 115, '#aeb06c');
    var LOMA = ['#cfc295', '#b5a677', '#94865c'], LOMAV = ['#a9b06a', '#8d9654', '#6d7640'];
    [[120, 134, 160, 24, LOMAV], [530, 138, 170, 40, LOMA], [770, 140, 120, 30, LOMA], [950, 132, 150, 20, LOMAV]].forEach(function (l) { loma(c, l[0], l[1], l[2], l[3], l[4]); });
    E.reservar(0, 0, W, 130);
    // chacras y viñas: los paños de cultivo del llano
    var panos = [[16, 250, 150, 92, 0], [16, 356, 150, 84, 2], [356, 148, 170, 74, 1], [850, 150, 150, 90, 2], [380, 506, 200, 90, 1], [600, 524, 180, 80, 0], [1150, 260, 128, 66, 1]];
    panos.forEach(function (p) {
      E.limpias.push([p[0], p[1], p[0] + p[2], p[1] + p[3]]);
      sembradio(c, p[0], p[1], p[2], p[3], p[4]);
    });
    arroyo(E, c, [[175, 244], [174, 330], [176, 444], [120, 462], [-20, 470]], 8);
    // la viña
    var vx, vy;
    for (vy = 522; vy < 596; vy += 24) {
      for (vx = 394; vx < 572; vx += 22) {
        if (!E.libre(vx - 8, vy - 16, vx + 8, vy + 2, 30)) continue;
        (function (x, y) { E.item(y, function (c) { palo(c, x, y, x, y - 9, 1.6); copa(c, x, y - 11, [[0, 0, 6, 0.8], [-4, 1, 4, 0.8], [4, 1, 4, 0.8]], HOJA); ovalo(c, x + 2, y - 8, 1.6, 2, '#53495a'); }); })(vx, vy);
      }
    }
    E.reservar(384, 500, 580, 600);
    // la hacienda de Lo Espejo
    E.item(208, function (c) { hacienda(c, 1078, 208, 134, CAL); });
    E.item(236, function (c) { tapia(c, 1064, 236, 1128); tapia(c, 1154, 236, 1188); });
    E.item(262, function (c) { iglesia(c, 1192, 262, TEJA[1]); });
    E.reservar(1056, 134, 1280, 266);
    K.cartel(E, 1110, 252, 'Lo Espejo');
    K.humo(E, 1110, 152, 4, PIEDRA[0], 0.4);
    K.cartel(E, 530, 148, 'Los Cerrillos');
    K.cartel(E, 1192, 600, 'A Santiago →');
    // las hileras de álamos, a lo largo de las acequias y los linderos
    [[132, 248, 4, 17, 0], [360, 144, 8, 22, 0], [848, 148, 7, 24, 0], [612, 516, 8, 22, 0], [1152, 372, 5, 24, 0]].forEach(function (f) {
      for (var i = 0; i < f[2]; i++) {
        var x = f[0] + i * f[3], y = f[1];
        if (!E.libre(x - 6, y - 40, x + 6, y + 1, 30)) continue;
        (function (x, y, h) { E.item(y, function (c) { alamo(c, x, y, h); }); })(x, y, 34 + E.rnd() * 10);
        E.reservar(x - 6, y - 40, x + 6, y + 1);
      }
    });
    E.item(236, function (c) { K.rancho(c, 56, 236, 58, { puerta: 0.34, hf: 22 }); });
    E.reservar(46, 184, 122, 240);
    caballo(E, 220, 372, 1, 0, 0.2); caballo(E, 960, 210, -1, 1, 0.65);
    E.reservar(198, 334, 248, 376); E.reservar(936, 172, 988, 214);
    carancho(E, 300, 92, 60, 0.5); carancho(E, 880, 96, 70, 2.8);
    // los paños quedan limpios: ni árboles sueltos encima (los álamos son el lindero)
    panos.forEach(function (p) { E.reservar(p[0], p[1], p[0] + p[2], p[1] + p[3]); });
    sembrar(E, 70, [15, 34, 15], function (c, x, y, k, rnd) { if (k < 0.45) espino(c, x, y, 9 + k * 9); else K.arbol(c, x, y, 9 + k * 5, false, rnd); });
    hierbas(E, c, 430, ['#7d9146', '#8f9a4e', '#b89a4e']);
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 200 }, claro: '#c9a36b' };
  }

  // piezas que también usa el Acto III
  K.copa = copa; K.roca = roca; K.caballo = caballo; K.carancho = carancho; K.carpa = carpa; K.lancha = lancha;
  K.sembrar = sembrar; K.hierbas = hierbas;

  var e = TD.Escenario.escenas;
  e.tucuman = tucuman; e.sanlorenzo = sanlorenzo; e.andes = andes; e.chacabuco = chacabuco; e.maipu = maipu;
})();
