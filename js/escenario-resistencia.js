/* ============================================================
 * escenario-resistencia.js — el terreno de la Resistencia (un fortín de la frontera), con las
 * piezas de los otros escenarios. Mismas reglas (docs/ESTILO.md, «Escenarios de batalla»):
 * es solo dibujo y nada pisa un camino ni un solar.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, TAU = Math.PI * 2, W = TD.W;
  var K = TD.Escenario.kit;
  var INK = K.INK, CAL = K.CAL, MADERA = K.MADERA, PAJA = K.PAJA, BOLSA = K.BOLSA, HOJA = K.HOJA, CUERO = K.CUERO,
    NEGRO = K.NEGRO, AGUA = K.AGUA, PIEDRA = K.PIEDRA;
  var traza = K.traza, ink = K.ink, fill = K.fill, poli = K.poli, caja = K.caja, raya = K.raya, ovalo = K.ovalo,
    sombra = K.sombra, palo = K.palo;

  /* ---------------- la pampa ---------------- */
  // Horizonte raso: una franja velada y, muy lejos, alguna isleta de monte
  function horizonte(E, c) {
    var rnd = E.rnd, x, i, n, r, borde = [], arriba = [];
    c.fillStyle = '#b5bd8c'; c.fillRect(0, E.z.decorado > 1 ? 0 : 44, W, E.z.decorado > 1 ? 100 : 56);
    for (x = -20; x < W + 20; x += 120 + rnd() * 190) {
      n = 3 + ((rnd() * 5) | 0);
      c.save(); c.beginPath(); c.rect(0, 0, W, 90); c.clip();
      for (i = 0; i < n; i++) { r = 7 + rnd() * 9; ovalo(c, x + i * 13, 90 - r * 0.2, r, r * 0.8, '#8ea077', 1); }
      for (i = 0; i < n; i++) ovalo(c, x + i * 13 - 3, 85, 5, 3, '#a2b189');
      c.restore();
    }
    raya(c, [-20, 90, W + 20, 90], 1, 'rgba(42,26,16,0.35)');
    for (x = -20; x <= W + 40; x += 44) { borde.push(x, 100 + rnd() * 8); arriba.unshift(x, 90); }
    poli(c, borde.concat(arriba), '#b6b672');
    traza(c, borde); ink(c, 1, 'rgba(42,26,16,0.3)');
    E.reservar(0, 0, W, 108);
  }
  function cortadera(c, x, y, k) {
    var i, dx, h = 17 + k * 9;
    sombra(c, x + 2, y + 1, 13, 3.4);
    for (i = -4; i <= 4; i++) {
      c.beginPath(); c.moveTo(x + i, y); c.quadraticCurveTo(x + i * 2, y - h * 0.8, x + i * 3.6, y - h * (0.55 - Math.abs(i) * 0.05)); ink(c, 1.4, i % 2 ? '#7d9146' : '#8a7a3e');
    }
    [[-4, -h - 7], [3, -h - 12], [8, -h - 3]].forEach(function (p) {
      raya(c, [x, y - 4, x + p[0] * 0.6, y + p[1] + 8], 1.1, PAJA[2]);
      c.beginPath(); c.ellipse(x + p[0], y + p[1], 3, 7.5, p[0] * 0.06, 0, TAU); fill(c, BOLSA[0], 1);
    });
  }
  function cardo(c, x, y) {
    sombra(c, x + 2, y + 1, 8, 2.6);
    [[-6, -15], [1, -22], [7, -13]].forEach(function (p) {
      raya(c, [x, y, x + p[0], y + p[1]], 2.6); raya(c, [x, y, x + p[0], y + p[1]], 1.2, HOJA[0]);
      raya(c, [x + p[0] * 0.5, y + p[1] * 0.5, x + p[0] * 0.5 + 5, y + p[1] * 0.5 - 2], 1.3, HOJA[0]);
      ovalo(c, x + p[0], y + p[1] - 2.6, 3.2, 3, '#8a68a8', 1);
    });
  }
  function calavera(c, x, y) {
    sombra(c, x + 2, y + 2, 11, 3);
    raya(c, [x - 10, y - 9, x - 7, y - 3, x, y - 4, x + 7, y - 3, x + 10, y - 9], 3.4); raya(c, [x - 10, y - 9, x - 7, y - 3, x, y - 4, x + 7, y - 3, x + 10, y - 9], 1.6, CAL[2]);
    poli(c, [x - 5, y - 6, x + 5, y - 6, x + 2, y + 3, x - 2, y + 3], CAL[1], 1.2);
    ovalo(c, x - 2.2, y - 2.5, 1.1, 1.4, INK); ovalo(c, x + 2.2, y - 2.5, 1.1, 1.4, INK);
  }
  // Laguna con juncos y flamencos
  function laguna(E, c, x, y, rx, ry) {
    var rnd = E.rnd, i, a;
    function orilla(k) {
      var j, b, r = TD.rng(77);
      c.beginPath();
      for (j = 0; j <= 14; j++) {
        b = j / 14 * TAU; var q = (j % 14 ? 0.86 + r() * 0.26 : 1) * k;
        c[j ? 'lineTo' : 'moveTo'](x + Math.cos(b) * rx * q, y + Math.sin(b) * ry * q);
      }
      c.closePath();
    }
    orilla(1.16); fill(c, BOLSA[2], 1.2); orilla(1); fill(c, AGUA[0], 1.4); orilla(0.66); fill(c, AGUA[2]);
    for (i = 0; i < 14; i++) {
      a = 2.4 + rnd() * 3.4;
      var jx = x + Math.cos(a) * rx * 1.02, jy = y + Math.sin(a) * ry * 1.02;
      raya(c, [jx, jy + 2, jx + 1, jy - 9 - rnd() * 6], 1.4, '#6d7e3c'); raya(c, [jx + 4, jy + 2, jx + 7, jy - 7], 1.2, '#7d9146');
    }
    E.reservar(x - rx * 1.2, y - ry * 1.3, x + rx * 1.2, y + ry * 1.2);
    E.vivo(function (ctx, t) {
      var j, wx;
      ctx.lineWidth = 1.4;
      for (j = 0; j < 4; j++) {
        wx = x - rx * 0.6 + j * rx * 0.34;
        ctx.strokeStyle = 'rgba(246,242,228,' + (0.25 + 0.5 * Math.max(0, Math.sin(t * 1.5 + j * 2))) + ')';
        ctx.beginPath(); ctx.moveTo(wx, y - 4 + (j % 2) * 9); ctx.lineTo(wx + 11, y - 4 + (j % 2) * 9); ctx.stroke();
      }
    });
    flamenco(E, x - rx * 0.34, y + 2, 1, 0.1); flamenco(E, x + rx * 0.16, y + 8, -1, 0.55); flamenco(E, x + rx * 0.46, y - 2, -1, 0.8);
  }
  function flamenco(E, x, y, cara, fase) {
    var ROSA = '#eeb2c6';
    var cuerpo = E.item(y, function (c) {
      raya(c, [x - 1, y - 12, x - 1, y], 1.6, '#a94f78'); raya(c, [x + 3, y - 12, x + 5, y - 7, x + 2, y - 5], 1.4, '#a94f78');
      ovalo(c, x, y - 15, 8, 5, ROSA, 1.2); ovalo(c, x - cara * 3, y - 14, 5, 2.6, '#d97fa2');
    });
    E.vivo(function (ctx, t) {                               // baja el cuello a filtrar el agua
      var baja = Math.max(0, Math.sin(t * 0.8 + fase * 7)) * 17;
      var hx = x + cara * (10 + baja * 0.15), hy = y - 27 + baja;
      ctx.beginPath(); ctx.moveTo(x + cara * 6, y - 16); ctx.quadraticCurveTo(x + cara * 13, y - 19 + baja * 0.3, hx, hy); ink(ctx, 3.8); ink(ctx, 2, ROSA);
      ovalo(ctx, hx, hy, 2.8, 2.4, ROSA, 1);
      raya(ctx, [hx + cara * 2, hy, hx + cara * 6, hy + 2.6], 2, NEGRO[1]);
    }, cuerpo);
  }
  function nandu(E, x, y, cara, fase) {
    var PLUMA = ['#a89a86', '#8a7c6a', '#6a5e50'];
    var cuerpo = E.item(y, function (c) {
      sombra(c, x + 2, y + 1, 14, 4);
      raya(c, [x - 3, y - 13, x - 6, y - 6, x - 3, y], 3.4); raya(c, [x - 3, y - 13, x - 6, y - 6, x - 3, y], 1.8, '#cdb98a');
      raya(c, [x + 4, y - 13, x + 2, y - 6, x + 6, y], 3.4); raya(c, [x + 4, y - 13, x + 2, y - 6, x + 6, y], 1.8, '#cdb98a');
      ovalo(c, x, y - 18, 13, 8.6, PLUMA[1], 1.3);
      ovalo(c, x - cara * 5, y - 17, 8, 5.4, PLUMA[2]); ovalo(c, x + cara * 3, y - 21, 7, 3.4, PLUMA[0]);
    });
    E.vivo(function (ctx, t) {
      var baja = Math.max(0, Math.sin(t * 0.7 + fase * 8)) * 16;
      var hx = x + cara * (14 + baja * 0.3), hy = y - 37 + baja * 1.5;
      ctx.beginPath(); ctx.moveTo(x + cara * 9, y - 20); ctx.quadraticCurveTo(x + cara * 17, y - 23 + baja * 0.4, hx, hy); ink(ctx, 5); ink(ctx, 3, PLUMA[0]);
      ovalo(ctx, hx + cara, hy, 3.6, 3, PLUMA[0], 1.1);
      raya(ctx, [hx + cara * 4, hy + 0.5, hx + cara * 8, hy + 1.6], 2, CUERO[2]);
      ctx.fillStyle = INK; ctx.fillRect(hx + cara * 1.6, hy - 1.4, 1.4, 1.4);
    }, cuerpo);
  }
  // Tapera: lo que queda de un rancho después de un malón de invierno
  function tapera(c, x, y) {
    sombra(c, x + 6, y + 3, 40, 9);
    poli(c, [x - 30, y, x - 30, y - 24, x - 22, y - 29, x - 17, y - 18, x - 10, y - 21, x - 9, y], K.ADOBE[1], 1.3);
    poli(c, [x - 30, y, x - 30, y - 24, x - 25, y - 27, x - 24, y], K.ADOBE[0]);
    poli(c, [x + 8, y, x + 8, y - 13, x + 15, y - 17, x + 19, y - 30, x + 28, y - 27, x + 28, y], K.ADOBE[2], 1.3);
    palo(c, x - 12, y - 3, x + 20, y - 16, 3.4, MADERA[0]); palo(c, x - 4, y + 3, x + 6, y - 9, 2.6, MADERA[2]);
    [[-4, 2], [4, 4], [0, -2], [14, 3]].forEach(function (p) { ovalo(c, x + p[0], y + p[1], 5, 2.6, K.ADOBE[0], 1); });
  }

  /* ---------------- el fortín ---------------- */
  function poste(c, x, y, alto) {
    poli(c, [x - 3.4, y, x - 3.4, y - alto, x, y - alto - 6, x + 3.4, y - alto, x + 3.4, y], MADERA[1], 1.2);
    c.fillStyle = MADERA[0]; c.fillRect(x - 2.6, y - alto + 1, 1.8, alto - 2);
  }
  function lienzoDePostes(c, x0, x1, y, alto) {
    var x;
    for (x = x0; x <= x1 + 0.5; x += 7.2) poste(c, x, y, alto + ((x * 7) | 0) % 4);
    raya(c, [x0 - 2, y - alto * 0.62, x1 + 2, y - alto * 0.62], 2.8); raya(c, [x0 - 2, y - alto * 0.62, x1 + 2, y - alto * 0.62], 1.2, CUERO[0]);
  }
  // El mangrullo: la torre de vigía del fortín, con su centinela
  function mangrullo(c, x, y) {
    sombra(c, x + 6, y + 2, 20, 6);
    palo(c, x - 13, y, x - 9, y - 52, 3.2, MADERA[1]); palo(c, x + 13, y, x + 9, y - 52, 3.2, MADERA[1]);
    palo(c, x - 12, y - 12, x + 10, y - 40, 1.6, MADERA[0]); palo(c, x + 12, y - 12, x - 10, y - 40, 1.6, MADERA[0]);
    caja(c, x - 14, y - 56, 28, 5, MADERA[0], 1.2);
    TD.Escenario.figuraVecino(c, x + 1, y - 57, 0, 0);
    [-12, 12].forEach(function (d) { palo(c, x + d, y - 56, x + d, y - 76, 2, MADERA[1]); });
    raya(c, [x - 13, y - 63, x + 13, y - 63], 1.4, MADERA[2]);
    poli(c, [x - 18, y - 74, x, y - 88, x + 18, y - 74], PAJA[1], 1.4);
    poli(c, [x - 18, y - 74, x, y - 88, x - 5, y - 74], PAJA[0], 1.1);
  }
  function fortin(E, c, x0, y0, x1, y1) {
    var mx = (x0 + x1) / 2;
    // el foso, con la tierra amontonada, y el piso apisonado
    D.rr(c, x0 - 11, y0 - 8, x1 - x0 + 22, y1 - y0 + 17, 18); fill(c, MADERA[0], 1.4);
    D.rr(c, x0 - 7, y0 - 5, x1 - x0 + 14, y1 - y0 + 10, 14); fill(c, MADERA[2]);
    D.rr(c, x0, y0, x1 - x0, y1 - y0, 8); fill(c, BOLSA[2], 1.2);
    for (var i = 0; i < 60; i++) ovalo(c, x0 + 8 + E.rnd() * (x1 - x0 - 16), y0 + 6 + E.rnd() * (y1 - y0 - 12), 3 + E.rnd() * 4, 1.3, i % 2 ? BOLSA[1] : MADERA[0]);
    caja(c, mx - 16, y0 - 10, 32, 14, MADERA[1], 1.3);                       // el puente sobre el foso
    for (i = mx - 11; i < mx + 16; i += 6) raya(c, [i, y0 - 9, i, y0 + 3], 0.8, MADERA[2]);
    // la empalizada de palo a pique, abierta en la puerta
    E.item(y0 + 1, function (c) { lienzoDePostes(c, x0 + 2, mx - 20, y0 + 1, 20); lienzoDePostes(c, mx + 20, x1 - 2, y0 + 1, 20); }, { fijo: true });
    [x0 + 1, x1 - 1].forEach(function (x) {
      var y;
      for (y = y0 + 10; y < y1; y += 9) (function (y) { E.item(y, function (c) { poste(c, x, y, 19); }, { fijo: true }); })(y);
    });
    E.item(y1 + 1, function (c) { lienzoDePostes(c, x0 + 2, x1 - 2, y1, 15); }, { fijo: true });
    E.item(y0 + 58, function (c) { mangrullo(c, x0 + 30, y0 + 58); });
    E.item(y0 + 66, function (c) { K.rancho(c, x0 + 62, y0 + 66, 54, { puerta: 0.34, hf: 18 }); });
    E.item(y0 + 82, function (c) { K.barril(c, x0 + 140, y0 + 82); K.barril(c, x0 + 152, y0 + 85); });
    K.bandera(E, x1 - 56, y0 + 80, 68, D.natFlag(), 30, 20);
    K.fogon(E, x0 + 170, y0 + 66);
    K.humo(E, x0 + 170, y0 + 54, 4, PIEDRA[0], 0.2);
    E.reservar(x0 - 16, y0 - 30, x1 + 16, y1 + 14);
  }

  function fortinDeFrontera(E, c) {
    K.suelo(c, E, '#bfbd74', '#a8a860', ['rgba(168,168,96,0.6)', 'rgba(214,188,108,0.45)', 'rgba(125,135,70,0.22)']);
    horizonte(E, c);
    fortin(E, c, 1050, 506, 1262, 598);
    K.cartel(E, 1160, 468, 'Fortín de la frontera');
    K.corral(E, 1148, 138, 1264, 236);
    K.vaca(E, 1178, 180, 1, 0, 0.2); K.vaca(E, 1232, 204, -1, 2, 0.6); K.vaca(E, 1196, 226, 1, 1, 0.9);
    laguna(E, c, 392, 412, 62, 24);
    E.item(398, function (c) { K.ombu(c, 628, 398, TD.rng(12)); });
    E.reservar(566, 306, 700, 412);
    E.item(352, function (c) { tapera(c, 906, 352); });
    E.reservar(870, 316, 940, 362);
    nandu(E, 74, 352, 1, 0.1); nandu(E, 132, 392, -1, 0.5); nandu(E, 164, 320, -1, 0.85);
    E.reservar(50, 282, 188, 398);
    E.item(140, function (c) { K.carreta(c, 400, 140, true); });
    E.reservar(370, 92, 446, 146);
    K.fogon(E, 694, 424);
    K.humo(E, 694, 412, 3.8, PIEDRA[0], 0.7);
    K.caballo(E, 736, 420, -1, 1, 0.3); K.caballo(E, 660, 438, 1, 4, 0.75);
    E.reservar(636, 400, 762, 446);
    E.item(360, function (c) { calavera(c, 1010, 356); });
    E.reservar(996, 340, 1026, 362);
    K.carancho(E, 300, 80, 60, 0); K.carancho(E, 860, 74, 80, 2.2);
    K.sembrar(E, 6, [50, 70, 50], function (c, x, y, k, rnd) { K.ombu(c, x, y, rnd); });
    K.sembrar(E, 130, [15, 34, 15], function (c, x, y, k, rnd) { K.arbol(c, x, y, 9 + k * 7, false, rnd); });
    K.sembrar(E, 260, [17, 34, 17], function (c, x, y, k) { cortadera(c, x, y, k); });
    K.sembrar(E, 110, [11, 26, 11], function (c, x, y) { cardo(c, x, y); });
    K.hierbas(E, c, 560, ['#7d9146', '#8f9a4e', '#b89a4e', '#8a7a3e']);
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 230 }, claro: '#c9a36b' };
  }

  TD.Escenario.escenas.fortin = fortinDeFrontera;
})();
