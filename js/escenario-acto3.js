/* ============================================================
 * escenario-acto3.js — los terrenos del Acto III (la Vuelta de Obligado, 20 de noviembre de 1845),
 * con las piezas de js/escenario.js y js/escenario-acto2.js. Mismas reglas (docs/ESTILO.md,
 * «Escenarios de batalla»): es solo dibujo y nada pisa un camino ni un solar.
 *
 * Los cuatro niveles son el mismo recodo del Paraná: arriba la pampa y el monte, abajo la
 * barranca con sus baterías, el río con las cadenas y la isla de enfrente.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, TAU = Math.PI * 2, W = TD.W, H = TD.H;
  var K = TD.Escenario.kit;
  var INK = K.INK, CAL = K.CAL, MADERA = K.MADERA, ADOBE = K.ADOBE, PAJA = K.PAJA, PIEDRA = K.PIEDRA,
    BOLSA = K.BOLSA, HOJA = K.HOJA, NEGRO = K.NEGRO, AGUA = K.AGUA, HUECO = K.HUECO;
  var traza = K.traza, ink = K.ink, fill = K.fill, poli = K.poli, caja = K.caja, raya = K.raya, ovalo = K.ovalo,
    sombra = K.sombra, palo = K.palo, arco = K.arco;

  var BORDE = 394, PIE = 415, ISLA = 590;                 // borde de la barranca, orilla del agua e isla

  /* ---------------- el río ---------------- */
  function onda(x, y, a) { return y + Math.sin(x * 0.045 + a) * 2 + Math.sin(x * 0.013 + a * 3) * 2; }
  function orilla(y, a, desde, hasta) {
    var p = [], x;
    for (x = desde; x <= hasta; x += 20) p.push(x, onda(x, y, a));
    return p;
  }
  function franja(c, arriba, abajo, col) {
    var p = arriba.slice(), i;
    for (i = abajo.length - 2; i >= 0; i -= 2) p.push(abajo[i], abajo[i + 1]);
    poli(c, p, col);
  }
  function parana(E, c) {
    var rnd = E.rnd, x, i, borde = orilla(BORDE, 0, -20, W + 20), pie = orilla(PIE, 2, -20, W + 20);
    c.fillStyle = AGUA[1]; c.fillRect(0, PIE - 6, W, H - PIE + 6);
    franja(c, orilla(PIE + 8, 2, -20, W + 20), orilla(456, 1, -20, W + 20), AGUA[0]);
    franja(c, orilla(522, 4, -20, W + 20), orilla(562, 5, -20, W + 20), AGUA[2]);
    franja(c, orilla(562, 5, -20, W + 20), orilla(H, 0, -20, W + 20), AGUA[3]);
    // la barranca: cara de tierra con vetas, grietas y raíces
    franja(c, borde, pie, '#8c7046');
    franja(c, borde, orilla(BORDE + 7, 1, -20, W + 20), '#a08453');
    franja(c, orilla(PIE - 6, 3, -20, W + 20), pie, '#6f5836');
    for (x = 6; x < W; x += 12 + rnd() * 12) {
      raya(c, [x, onda(x, BORDE, 0) + 3, x - 3 + rnd() * 6, BORDE + 11, x - 4 + rnd() * 8, onda(x, PIE, 2) - 2], 1, 'rgba(50,35,15,0.55)');
    }
    for (x = 40; x < W; x += 90 + rnd() * 80) {
      raya(c, [x, BORDE + 2, x + 4, BORDE + 9, x + 1, BORDE + 15], 1.6, MADERA[2]);
      ovalo(c, x + 16, PIE + 1, 7 + rnd() * 6, 3, '#6f5836', 1);
    }
    traza(c, borde); ink(c, 2);
    traza(c, pie); ink(c, 1.4);
    traza(c, orilla(PIE + 4, 2.4, -20, W + 20)); ink(c, 2, 'rgba(246,242,228,0.7)');
    for (x = 8; x < W; x += 34 + rnd() * 50) K.pasto(c, x, onda(x, BORDE, 0) + 2, '#7d9146');
    // la isla de enfrente
    var isla = orilla(ISLA, 6, -20, W + 20);
    franja(c, orilla(ISLA - 7, 6, -20, W + 20), isla, BOLSA[2]);
    franja(c, isla, orilla(H + 10, 0, -20, W + 20), '#9aa45a');
    franja(c, orilla(ISLA + 16, 7, -20, W + 20), orilla(H + 10, 0, -20, W + 20), '#87924e');
    traza(c, orilla(ISLA - 7, 6, -20, W + 20)); ink(c, 1.4);
    traza(c, isla); ink(c, 1, 'rgba(95,61,29,0.6)');
    for (x = 12; x < W; x += 26 + rnd() * 40) juncos(c, x, onda(x, ISLA - 2, 6) + rnd() * 8, rnd);
    for (i = 0; i < 16; i++) {
      x = 30 + rnd() * (W - 60);
      if (E.g.lvl.chainX && Math.abs(x - E.g.lvl.chainX) < 70) continue;
      (function (x, y, r, k) { E.item(y, function (c) { if (k < 0.45) sauce(c, x, y, r); else K.arbol(c, x, y, r * 0.8, false, TD.rng(k * 999 | 0)); }); })(x, ISLA + 24 + rnd() * 14, 11 + rnd() * 6, rnd());
    }
    E.reservar(0, BORDE - 2, W, H);
    // brillos que bajan con la corriente
    E.vivo(function (ctx, t) {
      var j, wx, wy;
      ctx.lineWidth = 1.5;
      for (j = 0; j < 22; j++) {
        wx = ((j * 131 + t * (10 + j % 4 * 4)) % (W + 60)) - 30; wy = PIE + 18 + (j * 47) % (ISLA - PIE - 34);
        ctx.strokeStyle = 'rgba(246,242,228,' + (0.3 + 0.4 * Math.max(0, Math.sin(t * 1.4 + j * 2.3))) + ')';
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 8, wy - 3, wx + 18, wy); ctx.stroke();
      }
    });
    gaviota(E, 1000, 452, 90, 0.4); gaviota(E, 240, 560, 70, 2.7);
  }
  function juncos(c, x, y, rnd) {
    var i, dx;
    for (i = 0; i < 5; i++) {
      dx = -6 + i * 3;
      c.beginPath(); c.moveTo(x + dx, y + 3); c.quadraticCurveTo(x + dx, y - 6, x + dx * 1.7, y - 9 - rnd() * 7); ink(c, 1.4, i % 2 ? '#7d9146' : '#6d7e3c');
    }
    ovalo(c, x + 3, y - 14, 1.6, 4, MADERA[1], 0.8);
  }
  function gaviota(E, x, y, rx, fase) {
    E.vivo(function (ctx, t) {
      var a = t * 0.3 + fase, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * rx * 0.25, al = Math.sin(t * 5 + fase) * 3;
      ctx.beginPath(); ctx.moveTo(px - 8, py - al); ctx.quadraticCurveTo(px - 3, py - 4, px, py); ctx.quadraticCurveTo(px + 3, py - 4, px + 8, py - al);
      ink(ctx, 3.4); ink(ctx, 1.6, CAL[0]);
    });
  }
  // Las tres cadenas sobre barcazas, de la barranca a la isla (frenan a los barcos en chainX)
  function cadenas(E, c, cx) {
    var s, y, j, x;
    for (s = -1; s <= 1; s++) {
      for (y = BORDE + 6, j = 0; y < ISLA; y += 6, j++) {
        x = cx + s * 15 + Math.sin((y - BORDE) / (ISLA - BORDE) * Math.PI * 4) * 2.5;
        if (j % 2) raya(c, [x, y - 3, x, y + 3], 2.6, '#4a4644');
        else { c.beginPath(); c.ellipse(x, y, 2.4, 3.6, 0, 0, TAU); ink(c, 2.6); ink(c, 1, '#8e877d'); }
      }
    }
    [438, 484, 530, 572].forEach(function (y) {
      ovalo(c, cx + 2, y + 9, 36, 5, 'rgba(30,40,40,0.28)');
      poli(c, [cx - 34, y - 4, cx + 34, y - 4, cx + 25, y + 8, cx - 25, y + 8], MADERA[1], 1.6);
      poli(c, [cx - 34, y - 4, cx + 34, y - 4, cx + 30, y, cx - 30, y], MADERA[0]);
      for (s = -1; s <= 1; s++) { ovalo(c, cx + s * 16, y - 3.4, 4, 2.6, '#4a4644', 1.1); ovalo(c, cx + s * 16, y - 4, 1.4, 1, '#9a9a9e'); }
      raya(c, [cx - 31, y + 12, cx - 12, y + 12], 1.4, CAL[0]);
    });
    E.item(BORDE + 4, function (c) {
      var s;
      for (s = -1; s <= 1; s++) { palo(c, cx + s * 16, BORDE + 6, cx + s * 16, BORDE - 12, 5, MADERA[1]); raya(c, [cx + s * 16 - 3, BORDE - 5, cx + s * 16 + 3, BORDE - 5], 2, '#4a4644'); }
    }, { fijo: true });
  }
  // Bote de remos varado, con la proa levantada
  function bote(c, x, y, cara) {
    c.save(); c.translate(x, y); c.scale(cara, 1);
    raya(c, [-32, 8, 26, 8], 2, 'rgba(246,242,228,0.8)');
    function casco() { c.beginPath(); c.moveTo(-28, -5); c.lineTo(24, -5); c.quadraticCurveTo(30, -7, 33, -12); c.quadraticCurveTo(30, 6, 16, 7); c.lineTo(-20, 7); c.quadraticCurveTo(-28, 4, -28, -5); c.closePath(); }
    casco(); fill(c, MADERA[1], 1.5);
    poli(c, [-27, -4, 25, -4, 23, -1, -26, -1], MADERA[0]);
    raya(c, [-24, 3, 20, 3], 1.2, MADERA[2]);
    ovalo(c, -2, -5.5, 25, 2.4, HUECO, 1.1);
    palo(c, -18, -7, -34, 4, 1.6, MADERA[0]); palo(c, 4, -7, -12, 6, 1.6, MADERA[0]);
    c.restore();
  }
  // La bajada por la que trepan los que desembarcan, con su playa y los botes varados
  function bajada(E, c, x, pabellon) {
    poli(c, [x - 40, BORDE - 3, x + 40, BORDE - 3, x + 62, PIE + 4, x - 62, PIE + 4], ADOBE[1]);
    poli(c, [x - 40, BORDE - 3, x - 28, BORDE - 3, x - 40, PIE + 4, x - 62, PIE + 4], ADOBE[2]);
    poli(c, [x + 28, BORDE - 3, x + 40, BORDE - 3, x + 62, PIE + 4, x + 40, PIE + 4], ADOBE[2]);
    raya(c, [x - 40, BORDE - 3, x - 62, PIE + 2], 1.4); raya(c, [x + 40, BORDE - 3, x + 62, PIE + 2], 1.4);
    // la playa: se derrama desde el pie de la barranca, sin contorno del lado de tierra
    function playa() { c.beginPath(); c.moveTo(x - 118, PIE - 1); c.bezierCurveTo(x - 92, PIE + 22, x - 40, PIE + 30, x, PIE + 27); c.bezierCurveTo(x + 46, PIE + 31, x + 96, PIE + 18, x + 118, PIE - 1); }
    playa(); c.closePath(); fill(c, BOLSA[1]);
    playa(); ink(c, 1.3, 'rgba(95,61,29,0.8)');
    ovalo(c, x, PIE + 6, 60, 9, BOLSA[0]);
    E.item(438, function (c) { bote(c, x - 74, 434, 1); }, { hito: true });
    E.item(438, function (c) { bote(c, x + 76, 436, -1); }, { hito: true });
    K.bandera(E, x - 98, 432, 26, pabellon, 14, 9);
    K.bandera(E, x + 100, 434, 26, pabellon === 'uk' ? 'fr' : 'uk', 14, 9);
  }

  /* ---------------- la tierra ---------------- */
  // El horizonte: isletas de monte azuladas, desparejas, que cierran la pampa
  function monteLejano(E, c) {
    var rnd = E.rnd;
    function isletas(base, cols, chico, grande, hueco) {
      var x = -20, n, i, r, alto;
      while (x < W + 30) {
        n = 2 + ((rnd() * 5) | 0); alto = 0.55 + rnd() * 0.75;
        var lob = [];
        for (i = 0; i < n; i++) {
          r = (chico + rnd() * (grande - chico)) * alto * (i && i < n - 1 ? 1.25 : 0.85);
          x += r * 0.85; lob.push([x, base - r * 0.25, r]);
        }
        lob.forEach(function (l) { ovalo(c, l[0], l[1], l[2], l[2] * 0.82, cols[1], 1.2); });
        lob.forEach(function (l) { ovalo(c, l[0], l[1], l[2] - 1, l[2] * 0.82 - 1, cols[1]); ovalo(c, l[0] - l[2] * 0.3, l[1] - l[2] * 0.3, l[2] * 0.48, l[2] * 0.32, cols[0]); });
        x += rnd() * hueco;
      }
    }
    c.fillStyle = '#b2bd84'; c.fillRect(0, E.z.decorado > 1 ? 0 : 44, W, E.z.decorado > 1 ? 96 : 52);
    function capa(base, cols, chico, grande, hueco) {
      c.save(); c.beginPath(); c.rect(-30, 0, W + 60, base); c.clip();       // las copas, cortadas al ras del suelo
      isletas(base, cols, chico, grande, hueco);
      c.restore();
      raya(c, [-20, base, W + 20, base], 1, 'rgba(42,26,16,0.35)');
    }
    if (E.z.decorado > 1) capa(50, ['#a8b78a', '#9aab7e'], 9, 17, 40);      // en celular se ve un poco más arriba
    capa(72, ['#98ab7c', '#879b6e'], 8, 16, 34);
    capa(95, ['#7f9a5c', '#69844c'], 8, 17, 110);
    var borde = [], x;
    for (x = -20; x <= W + 40; x += 40) borde.push(x, 98 + rnd() * 8);
    franja(c, [-20, 95, W + 40, 95], borde, '#adb46c');
    traza(c, borde); ink(c, 1, 'rgba(42,26,16,0.3)');
    E.reservar(0, 0, W, 108);
  }
  // Ceibo: en noviembre, en flor
  function ceibo(c, x, y, r, rnd) {
    var i, cy = y - r * 1.5;
    K.arbol(c, x, y, r, false, rnd);
    for (i = 0; i < 11; i++) ovalo(c, x - r + rnd() * r * 2, cy - r * 0.8 + rnd() * r * 1.3, 2.2, 1.7, i % 3 ? '#e2604f' : '#c4463a', 0.7);
  }
  function sauce(c, x, y, r) {
    var i, cy = y - r * 1.7;
    sombra(c, x + 4, y + 2, r * 1.2, r * 0.4);
    palo(c, x, y, x - 1, y - r, 3);
    c.beginPath(); c.moveTo(x - r * 1.15, cy + r * 0.8); c.bezierCurveTo(x - r * 1.3, cy - r * 1.15, x + r * 1.3, cy - r * 1.15, x + r * 1.15, cy + r * 0.8);
    c.quadraticCurveTo(x, cy + r * 0.3, x - r * 1.15, cy + r * 0.8); c.closePath(); fill(c, '#86a24e', 1.4);
    ovalo(c, x - r * 0.4, cy - r * 0.3, r * 0.45, r * 0.3, '#a2ba66');
    for (i = -3; i <= 3; i++) {
      c.beginPath(); c.moveTo(x + i * r * 0.3, cy - r * 0.15); c.quadraticCurveTo(x + i * r * 0.38, cy + r * 0.4, x + i * r * 0.34, cy + r * (0.85 - Math.abs(i) * 0.05)); ink(c, 1.2, '#5a7a36');
    }
  }
  function monte(E, n, area) {
    K.sembrar(E, n, [16, 38, 16], function (c, x, y, k, rnd) {
      if (k < 0.14) ceibo(c, x, y, 10 + k * 30, rnd);
      else if (k < 0.3) sauce(c, x, y, 10 + k * 14);
      else K.arbol(c, x, y, 8 + k * 7, false, rnd);
    }, area);
  }
  function campo(E, c) {
    K.suelo(c, E, '#b9be74', '#a3ac60', ['rgba(163,172,96,0.6)', 'rgba(214,188,108,0.4)', 'rgba(95,120,70,0.22)']);
    monteLejano(E, c);
    parana(E, c);
  }
  // Se pone en el primer lugar propuesto que esté libre; si no, en el hueco libre más cercano
  function lugar(E, caja_, lugares, f) {
    function cabe(x, y) { return E.libre(x - caja_[0], y - caja_[1], x + caja_[2], y + caja_[3], 30); }
    var i, x, y, d, mejor = null, md = Infinity, q = lugares[0];
    for (i = 0; i < lugares.length && !mejor; i++) if (cabe(lugares[i][0], lugares[i][1])) mejor = lugares[i];
    if (!mejor) {
      for (y = 110 + caja_[1]; y <= BORDE - 6 - caja_[3]; y += 6) {
        for (x = 6 + caja_[0]; x <= W - 6 - caja_[2]; x += 12) {
          d = Math.hypot(x - q[0], (y - q[1]) * 2);
          if (d < md && cabe(x, y)) { md = d; mejor = [x, y]; }
        }
      }
    }
    if (!mejor) return false;
    E.reservar(mejor[0] - caja_[0], mejor[1] - caja_[1], mejor[0] + caja_[2], mejor[1] + caja_[3]);
    f(mejor[0], mejor[1]);
    return true;
  }
  function letrero(E, texto, lugares) {
    var m = texto.length * 3.6 + 10;
    lugar(E, [m, 11, m, 10], lugares, function (x, y) { K.cartel(E, x, y, texto); });
  }

  /* ---------------- las baterías ---------------- */
  // Parapeto de bolsas en el filo de la barranca, en los huecos que dejan los solares
  function parapetos(E) {
    var x, n = 0;
    for (x = 34; x < W - 20; x += 40) {
      if (!E.libre(x - 19, BORDE - 15, x + 19, BORDE - 4, 30)) continue;
      if (E.g.lvl.chainX && Math.abs(x - E.g.lvl.chainX) < 52) continue;
      if (E.g.paths.some(function (p) { return !p.naval && p.pts[0][1] > 390 && Math.abs(x - p.pts[0][0]) < 82; })) continue;
      (function (x, k) {
        E.item(BORDE, function (c) {
          sombra(c, x + 2, BORDE + 1, 22, 4.5);
          [[-13, -4], [0, -4], [13, -4], [-6.5, -10.5], [6.5, -10.5]].forEach(function (b) {
            ovalo(c, x + b[0], BORDE + b[1], 7.6, 4.2, BOLSA[1], 1.2); ovalo(c, x + b[0] - 2, BORDE + b[1] - 1.2, 3.6, 1.6, BOLSA[0]);
          });
          if (k % 3 === 2) K.barril(c, x + 19, BORDE);
        });
      })(x, n++);
    }
  }
  // Pirámide de balas de cañón
  function balas(c, x, y) {
    sombra(c, x + 2, y + 2, 15, 4.4);
    [[-9, -4], [-3, -4], [3, -4], [9, -4], [-6, -9], [0, -9], [6, -9], [-3, -14], [3, -14], [0, -19]].forEach(function (b) {
      ovalo(c, x + b[0], y + b[1], 3.6, 3.6, NEGRO[1], 1); ovalo(c, x + b[0] - 1.2, y + b[1] - 1.2, 1.1, 1.1, '#9a9a9e');
    });
  }
  function santabarbara(c, x, y) {
    K.barril(c, x - 10, y); K.barril(c, x + 3, y + 2); K.barril(c, x - 3, y - 10);
    balas(c, x + 24, y + 1);
  }
  // Horno de calentar balas: la bala roja prendía fuego a los barcos
  function horno(E, x, y) {
    E.item(y, function (c) {
      sombra(c, x + 5, y + 3, 34, 9);
      caja(c, x - 26, y - 14, 52, 14, ADOBE[2], 1.3);
      c.beginPath(); c.moveTo(x - 24, y - 14); c.bezierCurveTo(x - 24, y - 48, x + 24, y - 48, x + 24, y - 14); c.closePath(); fill(c, ADOBE[1], 1.4);
      c.beginPath(); c.moveTo(x - 19, y - 18); c.bezierCurveTo(x - 18, y - 36, x - 6, y - 40, x + 2, y - 39); c.bezierCurveTo(x - 10, y - 33, x - 11, y - 26, x - 11, y - 18); c.closePath(); fill(c, ADOBE[0]);
      caja(c, x + 8, y - 52, 9, 16, ADOBE[2], 1.2);
      arco(c, x - 2, y, 17, 20); fill(c, HUECO, 1.3);
      balas(c, x + 44, y);
    });
    E.vivo(function (ctx, t) {
      var i, h;
      for (i = 0; i < 3; i++) {
        h = 9 + Math.sin(t * 9 + i * 2) * 3;
        ctx.beginPath(); ctx.moveTo(x - 9 + i * 5, y - 2); ctx.quadraticCurveTo(x - 8 + i * 5, y - h, x - 6 + i * 5 + Math.sin(t * 7 + i), y - h - 2); ctx.quadraticCurveTo(x - 3 + i * 5, y - h * 0.6, x - 3 + i * 5, y - 2); ctx.closePath();
        ctx.fillStyle = i === 1 ? '#ffd76a' : '#ff9b2f'; ctx.fill();
      }
    }, { x: x, y: y - 6 });
    K.humo(E, x + 12, y - 54, 4.6, PIEDRA[1], 0.3);
  }
  function campamento(E, x, y, texto) {
    E.item(y, function (c) { K.carpa(c, x - 28, y); });
    E.item(y - 6, function (c) { K.carpa(c, x + 14, y - 6); });
    E.item(y + 4, function (c) { balas(c, x + 40, y + 2); });
    K.bandera(E, x - 6, y + 2, 44, D.natFlag(), 24, 16);
    if (texto) letrero(E, texto, [[x, y - 58], [x, y + 20]]);
    K.humo(E, x + 42, y - 24, 3.4, PIEDRA[0], 0.5);
  }
  function crater(c, x, y, r) {
    ovalo(c, x, y, r * 1.25, r * 0.55, 'rgba(95,61,29,0.4)');
    ovalo(c, x, y, r, r * 0.42, MADERA[2], 1.2);
    ovalo(c, x + r * 0.15, y + r * 0.08, r * 0.6, r * 0.22, HUECO);
    c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0.15, Math.PI - 0.15); ink(c, 1.6, ADOBE[0]);
    [[-1.4, 0.3], [1.5, -0.2], [0.9, 0.7], [-0.9, -0.6]].forEach(function (p) { ovalo(c, x + p[0] * r, y + p[1] * r * 0.6, 2.6, 1.8, ADOBE[2], 0.8); });
  }
  function tocon(c, x, y) {
    sombra(c, x + 4, y + 2, 16, 4.4);
    poli(c, [x - 6, y + 1, x - 4, y - 14, x - 1, y - 9, x + 1, y - 19, x + 4, y - 11, x + 6, y + 1], MADERA[1], 1.4);
    palo(c, x + 8, y - 1, x + 26, y - 7, 4, MADERA[0]); palo(c, x + 18, y - 5, x + 23, y - 13, 2, MADERA[0]);
  }
  function curenaRota(c, x, y) {
    sombra(c, x + 3, y + 2, 24, 6);
    raya(c, [x - 16, y - 4, x + 16, y - 13], 11); raya(c, [x - 16, y - 4, x + 16, y - 13], 8, '#4a4644'); raya(c, [x - 12, y - 7, x + 12, y - 14], 1.6, '#9a9a9e');
    K.rueda(c, x - 10, y - 1, 8);
    palo(c, x + 8, y + 3, x + 28, y - 2, 3, MADERA[0]); ovalo(c, x + 22, y + 4, 7, 3, null, 2.4);
  }
  function fuego(E, x, y) {
    E.item(y, function (c) { crater(c, x, y, 15); palo(c, x - 9, y - 2, x + 10, y + 2, 3, MADERA[2]); });
    E.vivo(function (ctx, t) {
      var i, h;
      for (i = 0; i < 3; i++) {
        h = 13 + Math.sin(t * 8 + i * 2.1 + x) * 4;
        ctx.beginPath(); ctx.moveTo(x - 10 + i * 7, y); ctx.quadraticCurveTo(x - 9 + i * 7, y - h * 0.8, x - 5 + i * 7 + Math.sin(t * 6 + i) * 2, y - h); ctx.quadraticCurveTo(x - 1 + i * 7, y - h * 0.5, x - 1 + i * 7, y); ctx.closePath();
        fill(ctx, '#ff9b2f', 1);
        ovalo(ctx, x - 5.5 + i * 7, y - 3, 2.2, h * 0.24, '#ffd76a');
      }
    }, { x: x, y: y });
    K.humo(E, x, y - 16, 5.4, '#8e877d', (x % 10) / 10);
  }
  function terminar() {
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 200 }, claro: '#c9a36b' };
  }

  /* ============================================================
   * Las cadenas del Paraná: la mañana, con la defensa armada y el campamento en orden.
   * ============================================================ */
  function cadenasDelParana(E, c) {
    campo(E, c);
    cadenas(E, c, E.g.lvl.chainX);
    lugar(E, [50, 46, 58, 8], [[612, 390], [640, 130], [1120, 330], [420, 140]], function (x, y) { campamento(E, x, y, 'Campamento'); });
    lugar(E, [32, 50, 46, 4], [[110, 134], [96, 320], [1180, 130]], function (x, y) {
      E.item(y, function (c) { K.rancho(c, x - 30, y, 58, { puerta: 0.34, hf: 22 }); });
      K.humo(E, x + 16, y - 48, 3.8, PIEDRA[0], 0.4);
    });
    lugar(E, [90, 78, 60, 8], [[1150, 140], [1180, 330], [400, 140]], function (x, y) { E.item(y, function (c) { K.ombu(c, x, y, TD.rng(31)); }); });
    lugar(E, [30, 50, 48, 6], [[850, 130], [1210, 340], [640, 340]], function (x, y) { E.item(y, function (c) { K.carreta(c, x, y, true); }); });
    lugar(E, [26, 24, 40, 6], [[640, 338], [820, 340], [110, 330]], function (x, y) { K.fogon(E, x, y); });
    lugar(E, [24, 26, 40, 6], [[830, 330], [1000, 330], [450, 130]], function (x, y) { E.item(y, function (c) { santabarbara(c, x, y); }); });
    lugar(E, [48, 40, 48, 6], [[350, 132], [550, 128], [120, 300]], function (x, y) {
      K.caballo(E, x - 24, y - 4, 1, 0, 0.2); K.caballo(E, x + 24, y, -1, 2, 0.7);
    });
    letrero(E, 'Vuelta de Obligado', [[880, 126], [1140, 130], [640, 130], [350, 130]]);
    K.cartel(E, E.g.lvl.chainX + 112, 556, 'Las tres cadenas');
    K.cartel(E, 1180, 556, 'Río Paraná');
    parapetos(E);
    carancho(E);
    monte(E, 130, [20, 112, 1260, 386]);
    K.hierbas(E, c, 340, ['#7d9146', '#8f9a4e', '#b89a4e']);
    return terminar();
  }

  /* ============================================================
   * El desembarco: los botes en la playa, la bajada de la barranca y la caballería lista.
   * ============================================================ */
  function desembarco(E, c) {
    campo(E, c);
    var costera = E.g.paths.filter(function (p) { return !p.naval && p.pts[0][1] > 390; })[0];
    bajada(E, c, costera.pts[0][0], 'uk');
    lugar(E, [50, 46, 58, 8], [[660, 134], [600, 130], [780, 330]], function (x, y) { campamento(E, x, y, 'Puesto de Mansilla'); });
    lugar(E, [76, 66, 76, 8], [[110, 316], [100, 300], [1190, 336], [240, 130]], function (x, y) {
      K.caballo(E, x - 42, y - 10, 1, 1, 0.1); K.caballo(E, x, y + 2, 1, 0, 0.5); K.caballo(E, x + 42, y - 14, -1, 4, 0.8);
      K.cartel(E, x, y - 56, 'Caballería criolla');
    });
    lugar(E, [32, 50, 46, 4], [[1180, 330], [860, 130], [240, 120]], function (x, y) {
      E.item(y, function (c) { K.rancho(c, x - 30, y, 58, { puerta: 0.6, hf: 22 }); });
      K.humo(E, x + 16, y - 48, 3.8, PIEDRA[0], 0.4);
    });
    lugar(E, [26, 24, 40, 6], [[560, 340], [760, 340], [1000, 250]], function (x, y) { K.fogon(E, x, y); });
    lugar(E, [24, 26, 40, 6], [[940, 340], [760, 140], [400, 340]], function (x, y) { E.item(y, function (c) { santabarbara(c, x, y); }); });
    K.cartel(E, 940, 434, 'Batería General Mansilla');
    K.cartel(E, 1180, 556, 'Río Paraná');
    parapetos(E);
    carancho(E);
    monte(E, 150, [20, 112, 1260, 386]);
    K.hierbas(E, c, 340, ['#7d9146', '#8f9a4e', '#b89a4e']);
    return terminar();
  }

  /* ============================================================
   * Las baterías de la barranca: el horno de bala roja, la munición que llega en carretas.
   * ============================================================ */
  function baterias(E, c) {
    campo(E, c);
    lugar(E, [34, 56, 62, 26], [[690, 150], [780, 130], [430, 120], [1180, 340]], function (x, y) {
      horno(E, x, y); K.cartel(E, x + 6, y + 18, 'Horno de bala roja');
    });
    lugar(E, [50, 46, 58, 8], [[1180, 326], [430, 130], [120, 130]], function (x, y) { campamento(E, x, y); });
    [[[400, 130], [800, 340], [1220, 130]], [[120, 130], [440, 330], [1000, 340]], [[900, 120], [600, 340], [240, 130]]].forEach(function (op, i) {
      lugar(E, [30, 50, 84, 8], op, function (x, y) { E.item(y, function (c) { K.carreta(c, x, y, true); balas(c, x + 62, y + 2); }); });
    });
    [[[610, 340], [260, 120]], [[980, 130], [430, 340]], [[800, 130], [90, 340]]].forEach(function (op) {
      lugar(E, [24, 26, 40, 6], op, function (x, y) { E.item(y, function (c) { santabarbara(c, x, y); }); });
    });
    lugar(E, [24, 22, 32, 6], [[250, 340], [620, 130], [960, 340]], function (x, y) { E.item(y, function (c) { curenaRota(c, x, y); }); });
    K.cartel(E, 800, 434, 'Batería Restaurador Rosas');
    K.cartel(E, 260, 434, 'Batería General Brown');
    K.cartel(E, 1180, 556, 'Río Paraná');
    parapetos(E);
    carancho(E);
    monte(E, 130, [20, 112, 1260, 386]);
    K.hierbas(E, c, 320, ['#7d9146', '#8f9a4e', '#b89a4e']);
    return terminar();
  }

  /* ============================================================
   * La flota anglo-francesa: la tarde, con la barranca castigada por horas de cañoneo.
   * ============================================================ */
  function flota(E, c) {
    campo(E, c);
    cadenas(E, c, E.g.lvl.chainX);
    var costera = E.g.paths.filter(function (p) { return !p.naval && p.pts[0][1] > 390; })[0];
    bajada(E, c, costera.pts[0][0], 'fr');
    [[[330, 130], [300, 320]], [[900, 130], [1000, 340]], [[120, 320], [100, 240]]].forEach(function (op) {
      lugar(E, [24, 44, 30, 8], op, function (x, y) { fuego(E, x, y); });
    });
    lugar(E, [50, 46, 58, 8], [[760, 138], [540, 130], [1180, 150]], function (x, y) { campamento(E, x, y); });
    [[[230, 330], [200, 340]], [[980, 330], [1010, 130]], [[470, 130], [430, 340]]].forEach(function (op) {
      lugar(E, [28, 24, 34, 8], op, function (x, y) { E.item(y, function (c) { curenaRota(c, x, y); }); });
    });
    [[240, 338], [420, 140], [600, 330], [860, 140], [1000, 335], [1210, 140], [90, 130], [700, 340]].forEach(function (p) {
      lugar(E, [30, 16, 30, 12], [p], function (x, y) { E.item(y - 12, function (c) { crater(c, x, y, 18); }); });
    });
    [[180, 130], [560, 130], [850, 340], [1130, 140], [70, 340], [1200, 250]].forEach(function (p) {
      lugar(E, [10, 22, 30, 6], [p], function (x, y) { E.item(y, function (c) { tocon(c, x, y); }); });
    });
    K.cartel(E, 960, 434, 'Batería Manuelita');
    letrero(E, 'Vuelta de Obligado', [[1100, 130], [960, 130], [640, 130]]);
    K.cartel(E, 1180, 556, 'Río Paraná');
    parapetos(E);
    carancho(E);
    monte(E, 80, [20, 112, 1260, 386]);
    K.hierbas(E, c, 300, ['#7d9146', '#8f9a4e', '#b89a4e']);
    var r = terminar();
    r.cielo = 'rgba(150,80,30,0.08)';                        // la tarde y el humo de todo el día
    return r;
  }
  function carancho(E) { K.carancho(E, 420, 78, 70, 1); K.carancho(E, 1020, 72, 54, 3); }

  var e = TD.Escenario.escenas;
  e.cadenas = cadenasDelParana; e.desembarco = desembarco; e.baterias = baterias; e.flota = flota;
})();
