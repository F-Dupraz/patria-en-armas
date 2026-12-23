/* ============================================================
 * escenario.js — el terreno de las batallas en el estilo ilustrado (docs/ESTILO.md,
 * sección 2, «Escenarios de batalla»). Cada nivel con `escena` en js/levels.js se compone
 * acá a mano: geografía del lugar, hitos y ambiente. Los demás siguen en art.js.
 *
 * Es solo dibujo. Los caminos y los solares salen de la partida y se respetan: ningún
 * edificio pisa un camino ni un solar (ver `libre`).
 *
 * Lo quieto se pinta una vez, a la resolución de la pantalla; en cada cuadro solo se
 * trazan los detalles vivos (banderas, humo, agua, hacienda, vecinos).
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, TAU = Math.PI * 2;
  var W = TD.W, H = TD.H;

  /* ---------- paleta (docs/ESTILO.md): [luz, base, sombra] ---------- */
  var INK = '#2a1a10';
  var CAL = ['#f6f2e4', '#f1ecdc', '#cfc6ad'], TEJA = ['#c4654a', '#a8513a', '#7f3a28'],
    MADERA = ['#8a6238', '#6b4a2b', '#4a3320'], ADOBE = ['#dcb47c', '#c9a36b', '#9c7b4c'],
    PAJA = ['#d6bc6c', '#b89a4e', '#8a7a3e'], PIEDRA = ['#cfc5b4', '#b9b2a8', '#8e877d'],
    BOLSA = ['#e2d2a6', '#cdb98a', '#a08453'], PERG = ['#ead9ad', '#d8c28c', '#c4a96e'],
    AZUL = ['#35569b', '#1f3a6e', '#152850'], PUNZO = ['#d43a4a', '#b3142a', '#800d20'],
    HOJA = ['#5f8a3a', '#4a6e30', '#2f5a3a'], CUERO = ['#a9743d', '#8a5a2b', '#5f3d1d'],
    NEGRO = ['#4a3626', '#2a1c12', '#1a1008'];
  var LISO = { tropa: 1, camino: 1, decorado: 1 };
  var AGUA = ['#8fb3b4', '#7fa7ad', '#6d9ca8', '#5d8fa0'], HUECO = '#2a1c12';

  /* ---------- trazos básicos ---------- */
  function traza(c, p) {
    var i;
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  }
  function ink(c, w, col) { c.strokeStyle = col || INK; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  function fill(c, col, w) { c.fillStyle = col; c.fill(); if (w) ink(c, w); }
  function poli(c, p, col, w) { traza(c, p); c.closePath(); if (col) fill(c, col, w); else ink(c, w); }
  function caja(c, x, y, w, h, col, lw) { poli(c, [x, y, x + w, y, x + w, y + h, x, y + h], col, lw); }
  function raya(c, p, w, col) { traza(c, p); ink(c, w, col); }
  function ovalo(c, x, y, rx, ry, col, w) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (col) fill(c, col, w); else ink(c, w); }
  function sombra(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = 'rgba(30,20,10,0.22)'; c.fill(); }
  // Palo con contorno: tinta por fuera y madera por dentro
  function palo(c, x0, y0, x1, y1, w, col) { raya(c, [x0, y0, x1, y1], w + 1.8); raya(c, [x0, y0, x1, y1], w, col || MADERA[1]); }

  /* ============================================================
   * La escena: reservas de lugar, capas y detalles vivos
   * ============================================================ */
  function Escena(g) {
    this.g = g;
    this.z = TD.View.compact ? TD.LUPA : LISO;               // en celular, todo más grande (ver TD.LUPA)
    this.rnd = TD.rng(1806 + g.idx * 101);
    this.items = [];          // lo que tiene altura: { y, f(c) }, se pinta de atrás hacia adelante
    this.vivos = [];          // lo que se mueve: f(ctx, t)
    this.reservas = [];       // [x0, y0, x1, y1] ya ocupados
    this.limpias = [];        // paños de cultivo: nada les crece encima
  }
  // o (opcional), para la recomposición del celular: `fijo` no crece ni se saca (cercos, empalizadas);
  // `listo` ya viene agrandado; `suelto` es relleno: si no entra bien grande, se saca; `cartel`
  Escena.prototype.item = function (y, f, o) { var it = { y: y, f: f, o: o || {} }; this.items.push(it); return it; };
  // de: la pieza a la que pertenece (o {x, y}: la que haya en ese punto), para agrandarse con ella
  Escena.prototype.vivo = function (f, de) { this.vivos.push({ f: f, de: de }); };
  Escena.prototype.reservar = function (x0, y0, x1, y1) {
    var k = this.z.decorado - 1, w;                               // en celular, lo que va ahí será más grande
    if (x1 - x0 > 400 || y1 - y0 > 250) k = 0;                    // salvo el río y el horizonte, que no crecen
    w = (x1 - x0) * k / 2;
    this.reservas.push([x0 - w, y0 - (y1 - y0) * k, x1 + w, y1]);
  };

  // Dónde se ve un solar (en celular puede estar corrido, ver TD.apartar)
  Escena.prototype.solar = function (s) { var c = TD.corrido(s); return { x: s.x + c.x, y: s.y + c.y }; };
  // ¿Se puede poner algo que ocupa este rectángulo? Ni caminos, ni solares, ni otra cosa
  Escena.prototype.libre = function (x0, y0, x1, y1, aire) {
    var g = this.g, i, j, r, x, y, z = this.z.tropa;
    for (i = 0; i < this.reservas.length; i++) {
      r = this.reservas[i];
      if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false;
    }
    for (i = 0; i < g.slots.length; i++) {
      r = this.solar(g.slots[i]);
      if (x0 < r.x + 46 * z && x1 > r.x - 46 * z && y0 < r.y + 24 * z && y1 > r.y - 46 * z) return false;      // aire para la torre
    }
    var m = (aire == null ? 29 : aire) + 24 * (this.z.camino - 1), nx = Math.ceil((x1 - x0) / 9), ny = Math.ceil((y1 - y0) / 9);
    for (j = 0; j <= ny; j++) {
      y = y0 + (y1 - y0) * j / ny;
      for (i = 0; i <= nx; i++) {
        x = x0 + (x1 - x0) * i / nx;
        if (this.lejosDelCamino(x, y) < m) return false;
      }
    }
    return true;
  };
  Escena.prototype.lejosDelCamino = function (x, y) {
    var p = this.g.paths, best = Infinity, i;
    for (i = 0; i < p.length; i++) if (!p[i].naval) best = Math.min(best, p[i].nearest(x, y).dist);
    return best;
  };

  /* ============================================================
   * El decorado en celular: las mismas escenas con piezas más grandes y menos cantidad.
   *
   *  medir cada pieza ─► en el orden en que se compuso (primero los hitos, al final el relleno):
   *  agrandarla sobre su base ─► ¿pisa camino, solar, paño u otra pieza? ─► achicar un poco
   *  ─► ¿ni así? ─► el relleno se saca y los carteles se corren
   * ============================================================ */
  var GRANDE = 1;                          // cuánto se agranda lo que se traza directo en el suelo (pastos, juncos)

  // Un lienzo que no pinta: anota hasta dónde llega el dibujo
  function Regla() {
    var r = { lineWidth: 1, globalAlpha: 1, font: '' }, m = [1, 0, 0, 1, 0, 0], pila = [], tapa = 0, b = [Infinity, Infinity, -Infinity, -Infinity], p, lapiz = document.createElement('canvas').getContext('2d');
    function nada() {}
    function pto(x, y) {
      var X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5];
      if (X < p[0]) p[0] = X; if (Y < p[1]) p[1] = Y; if (X > p[2]) p[2] = X; if (Y > p[3]) p[3] = Y;
    }
    function suma(e) {
      if (tapa || p[0] > p[2]) return;
      b[0] = Math.min(b[0], p[0] - e); b[1] = Math.min(b[1], p[1] - e); b[2] = Math.max(b[2], p[2] + e); b[3] = Math.max(b[3], p[3] + e);
    }
    r.beginPath = function () { p = [Infinity, Infinity, -Infinity, -Infinity]; };
    r.beginPath();
    r.save = function () { pila.push([m.slice(), tapa]); };
    r.restore = function () { var u = pila.pop(); m = u[0]; tapa = u[1]; };
    r.translate = function (x, y) { m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; };
    r.scale = function (x, y) { m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; };
    r.rotate = function (a) { var c = Math.cos(a), s = Math.sin(a), q = m.slice(); m[0] = q[0] * c + q[2] * s; m[1] = q[1] * c + q[3] * s; m[2] = q[2] * c - q[0] * s; m[3] = q[3] * c - q[1] * s; };
    r.moveTo = r.lineTo = pto;
    r.quadraticCurveTo = function (a, c, x, y) { pto(a, c); pto(x, y); };
    r.bezierCurveTo = function (a, c, d, e, x, y) { pto(a, c); pto(d, e); pto(x, y); };
    r.arcTo = function (a, c, x, y) { pto(a, c); pto(x, y); };
    r.rect = function (x, y, w, h) { pto(x, y); pto(x + w, y + h); pto(x + w, y); pto(x, y + h); };
    r.ellipse = function (x, y, a, c) { r.rect(x - a, y - c, a * 2, c * 2); };
    r.arc = function (x, y, a) { r.ellipse(x, y, a, a); };
    r.closePath = r.setLineDash = r.strokeText = nada;
    r.fill = function () { suma(0); };
    r.stroke = function () { suma(r.lineWidth / 2 * Math.hypot(m[0], m[1])); };
    r.clip = function () { suma(0); tapa = 1; };                          // lo recortado no se sale de su molde
    r.fillRect = r.strokeRect = function (x, y, w, h) { r.beginPath(); r.rect(x, y, w, h); suma(0); };
    r.measureText = function (s) { lapiz.font = r.font; return lapiz.measureText(s); };
    r.fillText = function (s, x, y) { r.fillRect(x - r.measureText(s).width / 2, y - 10, r.measureText(s).width, 13); };
    r.createLinearGradient = r.createRadialGradient = function () { return { addColorStop: nada }; };
    r.caja = function () { return b; };
    return r;
  }
  function pisa(a, b) { return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; }

  function recomponer(E) {
    var z = E.z, puestas = [], KS = [z.decorado, z.decorado * 0.93, z.decorado * 0.87];
    E.items.forEach(function (it) {
      var r = Regla();
      it.f(r); it.b0 = it.b = r.caja(); it.k = 1; it.dx = it.dy = 0;
      it.ax = (it.b[0] + it.b[2]) / 2; it.ay = it.o.cartel ? (it.b[1] + it.b[3]) / 2 : TD.clamp(it.y, it.b[3] - 12, it.b[3]);
    });
    function caja(it, k, dy) {
      return [it.ax + (it.b0[0] - it.ax) * k, it.ay + (it.b0[1] - it.ay) * k + dy, it.ax + (it.b0[2] - it.ax) * k, it.ay + (it.b0[3] - it.ay) * k + dy];
    }
    // ¿Se puede así? Lo que ya se tocaba en la composición original (el barril junto al rancho) no cuenta
    function cabe(it, b) {
      var i, j, s, nx, ny, zt = z.tropa;
      for (i = 0; i < puestas.length; i++) if (pisa(b, puestas[i].b) && !pisa(it.b0, puestas[i].b0)) return false;
      for (i = 0; i < E.limpias.length; i++) if (pisa(b, E.limpias[i]) && !pisa(it.b0, E.limpias[i])) return false;
      for (i = 0; i < E.g.slots.length; i++) {
        s = E.solar(E.g.slots[i]);
        if (pisa(b, [s.x - 40 * zt, s.y - 34 * zt, s.x + 40 * zt, s.y + 20 * zt])) return false;
      }
      nx = Math.ceil((b[2] - b[0]) / 12); ny = Math.ceil((b[3] - b[1]) / 12);
      for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) if (E.lejosDelCamino(b[0] + (b[2] - b[0]) * i / nx, b[1] + (b[3] - b[1]) * j / ny) < 25.5 * z.camino) return false;
      return true;
    }
    E.items = E.items.filter(function (it) {
      if (it.o.sobre) return true;                                        // va arriba de otra: se resuelve al final
      if (!it.o.fijo && !it.o.listo) {
        var ks = it.o.suelto ? KS.slice(0, 2) : KS.concat([1.05, 1]), i, j, b, ok = false, lados = it.o.cartel ? [0, 5, -5, 10, -10, 16, -16, 24, -24, 32, -32, 42, -42] : [0];
        for (i = 0; i < ks.length && !ok; i++) {
          for (j = 0; j < lados.length && !ok; j++) {
            b = caja(it, ks[i], lados[j]);
            if (cabe(it, b)) { ok = true; it.k = ks[i]; it.dy = lados[j]; it.b = b; }
          }
        }
        if (!ok && !it.o.hito && !it.o.cartel) return false;
      }
      if (!it.o.fijo) puestas.push(it);
      return true;
    });
    // lo que va arriba de otra pieza (banderas, humo, gente en las azoteas) se agranda con ella
    E.items = E.items.filter(function (it) { return !it.o.sobre || E.acompanar(it, it.o.sobre); });
    E.vivos = E.vivos.filter(function (v) {
      if (!v.de) return true;
      if (v.de.f) { v.k = v.de.k; v.ax = v.de.ax; v.ay = v.de.ay; v.dy = v.de.dy; return E.items.indexOf(v.de) >= 0; }
      return E.acompanar(v, v.de);
    });
  }
  // Busca la pieza más chica que había en ese punto y copia su transformación; si se sacó, avisa con false
  Escena.prototype.acompanar = function (v, p) {
    var mejor = null, ma = Infinity, i, b, a;
    for (i = 0; i < this.todas.length; i++) {
      b = this.todas[i].b0; a = (b[2] - b[0]) * (b[3] - b[1]);
      if (this.todas[i].o.sobre || this.todas[i].o.cartel || this.todas[i].o.fijo) continue;
      if (p.x > b[0] - 3 && p.x < b[2] + 3 && p.y > b[1] - 6 && p.y < b[3] + 3 && a < ma) { ma = a; mejor = this.todas[i]; }
    }
    if (mejor && !p.solo) { v.k = mejor.k; v.ax = mejor.ax; v.ay = mejor.ay; v.dy = mejor.dy; return this.items.indexOf(mejor) >= 0; }
    v.k = this.z.decorado; v.ax = p.x; v.ay = p.y; v.dy = 0;
    return true;
  };
  function lupa(c, it) { if (it.dy) c.translate(0, it.dy); if (it.k) TD.lupa(c, it.ax, it.ay, it.k); }

  /* ============================================================
   * Suelo y calles
   * ============================================================ */
  function suelo(c, E, arriba, abajo, manchas) {
    var gr = c.createLinearGradient(0, 0, 0, H), rnd = E.rnd, i, j, x, y;
    gr.addColorStop(0, arriba); gr.addColorStop(1, abajo);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // manchas planas de contorno irregular, como las aguadas de una estampa
    for (i = 0; i < 70; i++) {
      x = rnd() * W; y = rnd() * H;
      var rx = 30 + rnd() * 70, ry = rx * (0.35 + rnd() * 0.2);
      c.beginPath();
      for (j = 0; j <= 9; j++) {
        var a = j / 9 * TAU, k = 0.75 + rnd() * 0.35;
        c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
      }
      c.closePath(); c.fillStyle = manchas[i % manchas.length]; c.fill();
    }
    // punteado de grabado
    for (i = 0; i < 900; i++) {
      x = rnd() * W; y = rnd() * H;
      c.fillStyle = i % 3 ? 'rgba(90,60,25,0.22)' : 'rgba(255,245,210,0.35)';
      c.fillRect(x, y, 2, 1.4);
    }
  }

  function recorrer(c, path) {
    var i, p = path.pts;
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
  }
  // El camino del enemigo: mismo ancho de siempre, con filo de tinta, huellas de carreta y piedras
  function calles(c, E, o) {
    var paths = E.g.paths.filter(function (p) { return !p.naval; }), rnd = E.rnd, tmp = {}, z = E.z.camino;
    function pasada(w, col) { paths.forEach(function (p) { recorrer(c, p); ink(c, w, col); }); }
    pasada(48.5 * z + 3.5, 'rgba(42,26,16,0.55)');
    pasada(48.5 * z, o.borde);
    pasada(42 * z, o.relleno);
    paths.forEach(function (path) {
      var d, p, i, k, s;
      // dos huellas de rueda
      for (s = -1; s <= 1; s += 2) {
        c.beginPath();
        for (d = 0, k = 0; d <= path.length; d += 7, k++) {
          p = path.at(d, tmp);
          var off = s * 9 * z + Math.sin(d * 0.05) * 1.2;
          c[k % 9 < 6 && k % 9 > 0 ? 'lineTo' : 'moveTo'](p.x - Math.sin(p.ang) * off, p.y + Math.cos(p.ang) * off);
        }
        ink(c, 1.6, 'rgba(140,112,70,0.5)');
      }
      // empedrado suelto, por tramos
      for (d = 30; d < path.length; d += o.piedra || 95) {
        for (i = 0; i < 7; i++) {
          p = path.at(d + rnd() * 26, tmp);
          var q = (rnd() - 0.5) * 34 * z;
          ovalo(c, p.x - Math.sin(p.ang) * q, p.y + Math.cos(p.ang) * q, (2.4 + rnd() * 2) * z, (1.6 + rnd()) * z, rnd() < 0.5 ? PIEDRA[1] : PIEDRA[0]);
          ink(c, 0.7, 'rgba(79,74,68,0.55)');
        }
      }
    });
  }
  // Charcos sobre la calle: [distancia relativa, lado]
  function charcos(c, E, lista) {
    var tmp = {};
    lista.forEach(function (l) {
      var path = E.g.paths[l[0]], p = path.at(path.length * l[1], tmp), x = p.x - Math.sin(p.ang) * l[2], y = p.y + Math.cos(p.ang) * l[2];
      ovalo(c, x, y, 13, 6.5, AGUA[0]); ink(c, 1, 'rgba(95,61,29,0.7)');
      ovalo(c, x + 2, y + 1.2, 8, 3.6, AGUA[1]);
      raya(c, [x - 7, y - 1.6, x - 1, y - 3], 1.4, CAL[0]);
    });
  }

  /* ============================================================
   * Piezas de la ciudad
   * ============================================================ */
  function reja(c, x, y, postigo) {
    if (postigo) { caja(c, x - 7.2, y - 0.5, 3, 11, postigo, 0.9); caja(c, x + 4.2, y - 0.5, 3, 11, postigo, 0.9); }
    caja(c, x - 3.8, y, 7.6, 10, HUECO, 1);
    raya(c, [x - 1.3, y + 1, x - 1.3, y + 9], 0.7, '#9a9a9e'); raya(c, [x + 1.3, y + 1, x + 1.3, y + 9], 0.7, '#9a9a9e');
    raya(c, [x - 3, y + 5, x + 3, y + 5], 0.7, '#9a9a9e');
    caja(c, x - 4.8, y + 10, 9.6, 2, MADERA[1], 0.8);
  }
  function puerta(c, x, yb, h) {
    c.beginPath(); c.moveTo(x - 5.5, yb); c.lineTo(x - 5.5, yb - h + 5.5); c.arc(x, yb - h + 5.5, 5.5, Math.PI, 0); c.lineTo(x + 5.5, yb); c.closePath();
    fill(c, MADERA[1], 1.1);
    c.fillStyle = MADERA[0]; c.fillRect(x - 4.7, yb - h + 5, 2.4, h - 5.6);
    raya(c, [x, yb - h + 1, x, yb], 0.8);
    ovalo(c, x + 2, yb - h * 0.42, 0.9, 0.9, '#e0ae32');
  }
  /* Casa colonial vista en 3/4: fachada encalada abajo y, arriba, la azotea con pretil o el
   * tejado. o: { hf (alto de fachada), d (fondo del techo), teja, muro [3 tonos], danio } */
  function casa(c, x, yb, w, o, rnd) {
    var hf = o.hf, d = o.d, m = o.muro, yt = yb - hf, top = yt - d;
    poli(c, [x + w, top + 5, x + w + 8, top + 11, x + w + 8, yb + 4, x + 7, yb + 4, x, yb, x + w, yb], 'rgba(30,20,10,0.22)');
    // fachada
    caja(c, x, yt, w, hf, m[1]);
    c.fillStyle = m[0]; c.fillRect(x, yt, 3.4, hf);
    c.fillStyle = m[2]; c.fillRect(x + w - Math.min(11, w * 0.18), yt, Math.min(11, w * 0.18), hf); c.fillRect(x, yb - 3.6, w, 3.6);
    caja(c, x, yt, w, hf, null, 1.3);
    var n = Math.max(2, Math.round(w / 19)), pi = (rnd() * n) | 0, i, cw = w / n,
      postigo = rnd() < 0.3 ? (rnd() < 0.5 ? AZUL[1] : MADERA[0]) : null;
    for (i = 0; i < n; i++) {
      var cx = x + cw * (i + 0.5);
      if (i === pi) puerta(c, cx, yb, Math.min(19, hf - 6));
      else reja(c, cx, yt + 7, cw > 17 ? postigo : null);
    }
    if (o.teja) {
      var mid = top + d * 0.45;
      poli(c, [x + 2, top, x + w - 2, top, x + w + 2, mid, x - 2, mid], TEJA[0]);
      poli(c, [x - 2, mid, x + w + 2, mid, x + w + 3, yt + 2, x - 3, yt + 2], TEJA[1]);
      poli(c, [x + w - 8, top, x + w - 2, top, x + w + 3, yt + 2, x + w - 7, yt + 2], TEJA[2]);
      for (i = x + 4; i < x + w - 3; i += 6) raya(c, [i, top + 2, i - 0.5, yt + 0.5], 0.8, TEJA[2]);
      raya(c, [x - 1.5, mid, x + w + 1.5, mid], 1.3);
      poli(c, [x + 2, top, x + w - 2, top, x + w + 3, yt + 2, x - 3, yt + 2], null, 1.3);
    } else {
      // azotea: pretil claro y piso de ladrillo, con la sombra del pretil a la izquierda y arriba
      caja(c, x - 1, top, w + 2, d + 1, m[0], 1.3);
      var ix = x + 2.6, iy = top + 3.4, iw = w - 5.2, ih = d - 6;
      caja(c, ix, iy, iw, ih, ADOBE[0]);
      c.fillStyle = ADOBE[2]; c.fillRect(ix, iy, iw, 2.6); c.fillRect(ix, iy, 2.6, ih);
      for (i = iy + 7; i < iy + ih - 2; i += 6) raya(c, [ix + 3, i, ix + iw - 1, i], 0.6, ADOBE[1]);
      caja(c, ix, iy, iw, ih, null, 0.9);
      caja(c, x - 2, yt - 2.4, w + 4, 4, m[0], 1.1);
      if (rnd() < 0.4 && d > 16) {                        // tinaja o chimenea en la azotea
        var tx = ix + 6 + rnd() * (iw - 12);
        if (rnd() < 0.5) { ovalo(c, tx, iy + ih - 5, 4, 4.6, CUERO[1], 1); ovalo(c, tx, iy + ih - 9, 2.6, 1.2, CUERO[2], 0.8); }
        else { caja(c, tx - 4, iy - 3, 8, 11, m[1], 1); caja(c, tx - 5, iy - 5, 10, 3, TEJA[1], 0.9); }
      }
    }
    if (o.danio) {                                        // rajaduras, boquete y escombros
      raya(c, [x + w * 0.62, yt + 1, x + w * 0.56, yt + 8, x + w * 0.63, yt + 12, x + w * 0.57, yb - 6], 1.1);
      poli(c, [x + w * 0.2, top + 3, x + w * 0.34, top + 1, x + w * 0.44, top + 8, x + w * 0.36, top + 13, x + w * 0.24, top + 10], HUECO, 1.1);
      for (i = 0; i < 4; i++) poli(c, [x + 4 + i * 8, yb + 5, x + 7 + i * 8, yb - (i % 2) * 2, x + 12 + i * 8, yb + 4], i % 2 ? m[2] : ADOBE[1], 0.9);
    }
  }
  var MUROS = [CAL, CAL, CAL, BOLSA, PERG, ADOBE];

  function arbol(c, x, y, r, frutas, rnd) {
    sombra(c, x + 4, y + 2, r * 1.05, r * 0.42);
    palo(c, x, y, x, y - r, 3.2);
    var cy = y - r * 1.45, lobulos = [[0, -r * 0.3, r * 0.82], [-r * 0.6, r * 0.14, r * 0.62], [r * 0.6, r * 0.08, r * 0.66], [0, r * 0.24, r * 0.7]];
    function p(l, k) { c.beginPath(); c.arc(x + l[0], cy + l[1], l[2] * k, 0, TAU); }
    lobulos.forEach(function (l) { p(l, 1); ink(c, 2.6); });
    lobulos.forEach(function (l) { p(l, 1); fill(c, HOJA[1]); });
    c.beginPath(); c.arc(x + r * 0.3, cy + r * 0.32, r * 0.55, 0, TAU); fill(c, HOJA[2]);
    c.beginPath(); c.arc(x - r * 0.3, cy - r * 0.38, r * 0.45, 0, TAU); fill(c, HOJA[0]);
    if (frutas) for (var i = 0; i < 6; i++) ovalo(c, x - r * 0.8 + rnd() * r * 1.6, cy - r * 0.6 + rnd() * r, 2, 2, '#ff9b2f', 0.7);
  }
  function aljibe(c, x, y) {
    sombra(c, x + 3, y + 2, 11, 4.6);
    caja(c, x - 9, y - 9, 18, 9, CAL[1], 1.1); c.fillStyle = CAL[2]; c.fillRect(x + 3, y - 8, 5.4, 7.4);
    ovalo(c, x, y - 9, 9.5, 3.6, CAL[0], 1.1); ovalo(c, x, y - 9, 5.4, 2, HUECO);
    raya(c, [x - 8, y - 9, x - 8, y - 17, x, y - 23, x + 8, y - 17, x + 8, y - 9], 1.6, NEGRO[0]);
    raya(c, [x, y - 23, x, y - 15], 0.8); caja(c, x - 2.2, y - 16, 4.4, 4, MADERA[1], 0.9);
  }
  // Manzana: el piso del patio con su vereda de ladrillo
  function manzana(c, x, y, w, h) {
    D.rr(c, x - 4, y - 4, w + 8, h + 8, 6); fill(c, ADOBE[1]); ink(c, 1.1, 'rgba(95,61,29,0.55)');
    D.rr(c, x + 1, y + 1, w - 2, h - 2, 3); fill(c, PERG[2]);
    c.save(); D.rr(c, x + 1, y + 1, w - 2, h - 2, 3); c.clip();
    var i;
    for (i = x + 12; i < x + w; i += 16) raya(c, [i, y, i, y + h], 0.7, 'rgba(120,90,50,0.13)');
    for (i = y + 12; i < y + h; i += 12) raya(c, [x, i, x + w, i], 0.7, 'rgba(120,90,50,0.13)');
    c.restore();
  }
  // Una cuadra: casas separadas por un pasillo, sorteando caminos y solares. Cada tanto, en
  // vez de casa queda un huerto con un frutal o el aljibe (nunca encima de una fachada)
  function cuadra(E, x0, x1, yb, o) {
    var rnd = E.rnd, x = x0, tries = 0, k = E.z.decorado;       // k: en celular, menos casas y más grandes
    while (x <= x1 - 30 * k && tries++ < 60) {
      if (o.huerta && rnd() < 0.2 && x + 30 * k <= x1) {
        if (E.libre(x + 2, yb - 30 * k, x + 28 * k, yb + 1, 30)) { huerto(E, x + 15 * k, yb - 2); x += 36 * k; }
        else x += 8;
        continue;
      }
      var w = Math.min((x1 - x) / k, 40 + Math.floor(rnd() * 22)), hf = 22 + Math.floor(rnd() * 5), d = 14 + Math.floor(rnd() * 6);
      var puesta = null, anchos = [w, 38, 30], fondos = [d, 11], i, j;
      for (i = 0; i < anchos.length && !puesta; i++) {
        for (j = 0; j < fondos.length && !puesta; j++) {
          var aw = Math.min(anchos[i], (x1 - x) / k);
          if (aw >= 30 && E.libre(x, yb - (hf + fondos[j]) * k, x + aw * k, yb)) puesta = { w: aw, d: fondos[j] };
        }
      }
      if (!puesta) { x += 8; continue; }
      (function (x, w, opts, seed) {
        E.item(yb, function (c) { c.save(); TD.lupa(c, x, yb, k); casa(c, x, yb, w, opts, TD.rng(seed)); c.restore(); }, { listo: true });
      })(x, puesta.w, {
        hf: hf, d: puesta.d, teja: rnd() < (o.teja || 0.3), muro: MUROS[(rnd() * MUROS.length) | 0], danio: rnd() < (o.danio || 0)
      }, 7 + ((rnd() * 1e6) | 0));
      E.reservar(x, yb - (hf + puesta.d) * k - 3, x + puesta.w * k + 6, yb + 5);
      if (o.casas) o.casas.push({ x: x, w: puesta.w * k, yb: yb, hf: hf * k, d: puesta.d * k });
      x += puesta.w * k + 9 + Math.floor(rnd() * 6);
    }
  }
  function huerto(E, x, y) {
    var azar = E.rnd(), seed = 3 + ((E.rnd() * 1e6) | 0);
    var k = E.z.decorado;
    E.item(y, function (c) {
      c.save(); TD.lupa(c, x, y, k);
      if (azar < 0.2) aljibe(c, x, y);
      else arbol(c, x, y, 9 + azar * 2.5, azar < 0.6, TD.rng(seed));
      c.restore();
    }, { listo: true });
    E.reservar(x - 13 * k, y - 28 * k, x + 13 * k, y + 3);
  }
  /* El damero: manzanas con dos hileras de casas y el patio libre en el medio. Las calles
   * laterales son el suelo pelado, sin filo de tinta, para no confundirlas con el camino enemigo. */
  function damero(E, c, o) {
    var xs = [-34, 164, 362, 560, 758, 956, 1154], ys = [52, 186, 320, 454, 588], i, j;
    var BW = 176, BH = 114;
    o.huerta = true;
    for (j = 0; j < ys.length; j++) {
      for (i = 0; i < xs.length; i++) {
        var x = xs[i], y = ys[j];
        if (o.fuera && o.fuera(x + BW / 2, y + BH / 2)) continue;
        manzana(c, x, y, BW, BH);
        cuadra(E, x, x + BW, y + 44, o);
        cuadra(E, x, x + BW, y + BH, o);
      }
    }
  }

  /* ---------------- hitos de Buenos Aires ---------------- */
  function arco(c, x, yb, w, h) {
    c.beginPath(); c.moveTo(x - w / 2, yb); c.lineTo(x - w / 2, yb - h + w / 2); c.arc(x, yb - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, yb); c.closePath();
  }
  // La Recova: la galería de arcos que partía la plaza (1803), con el arco central más alto
  function recova(c, x, yb, w) {
    var h = 26, cx = x + w / 2, i;
    poli(c, [x + w, yb - h - 6, x + w + 8, yb - h, x + w + 8, yb + 4, x + 7, yb + 4, x, yb, x + w, yb], 'rgba(30,20,10,0.22)');
    caja(c, x, yb - h, w, h, CAL[1]); c.fillStyle = CAL[2]; c.fillRect(x, yb - 3, w, 3);
    var n = Math.floor((w - 40) / 2 / 16);
    for (i = 0; i < n; i++) {
      [x + 10 + i * 16, x + w - 10 - i * 16].forEach(function (ax) {
        arco(c, ax, yb, 11, 18); fill(c, HUECO, 1.1);
        arco(c, ax - 1.6, yb, 7, 15); fill(c, NEGRO[0]);
      });
    }
    caja(c, x, yb - h, w, h, null, 1.3);
    caja(c, x - 2, yb - h - 8, w + 4, 9, CAL[0], 1.2);
    for (i = x + 4; i < x + w - 2; i += 7) raya(c, [i, yb - h - 6, i, yb - h - 1], 1.2, CAL[2]);
    // arco central
    caja(c, cx - 17, yb - h - 18, 34, h + 18, CAL[1], 1.3); c.fillStyle = CAL[2]; c.fillRect(cx + 9, yb - h - 17, 7.4, h + 16);
    arco(c, cx, yb, 18, 30); fill(c, HUECO, 1.2); arco(c, cx - 2.4, yb, 12, 27); fill(c, NEGRO[0]);
    poli(c, [cx - 20, yb - h - 18, cx, yb - h - 28, cx + 20, yb - h - 18], CAL[0], 1.3);
    ovalo(c, cx, yb - h - 21, 2.6, 2.6, '#e0ae32', 0.9);
  }
  // El Cabildo: dos plantas de arcos, tejas y la torre del reloj
  function cabildo(c, x, yb) {
    var w = 140, cx = x + w / 2, i;
    poli(c, [x + w, yb - 70, x + w + 11, yb - 60, x + w + 11, yb + 5, x + 9, yb + 5, x, yb, x + w, yb], 'rgba(30,20,10,0.22)');
    caja(c, x, yb - 58, w, 58, CAL[1]);
    c.fillStyle = CAL[0]; c.fillRect(x, yb - 58, 5, 58);
    c.fillStyle = CAL[2]; c.fillRect(x + w - 14, yb - 58, 14, 58); c.fillRect(x, yb - 3.6, w, 3.6);
    for (i = 0; i < 7; i++) {
      var ax = x + 13 + i * 19;
      arco(c, ax, yb - 3, 12, 22); fill(c, HUECO, 1.1); arco(c, ax - 1.7, yb - 3, 8, 19); fill(c, NEGRO[0]);
      arco(c, ax, yb - 33, 9, 18); fill(c, HUECO, 1.1);
      raya(c, [ax, yb - 49, ax, yb - 33], 0.8, MADERA[0]);
    }
    caja(c, x - 3, yb - 33, w + 6, 4, CAL[0], 1.1);                              // balcón corrido
    raya(c, [x - 2, yb - 40, x + w + 2, yb - 40], 1.4, NEGRO[1]);
    for (i = x; i <= x + w; i += 5) raya(c, [i, yb - 40, i, yb - 33], 0.8, NEGRO[1]);
    caja(c, x, yb - 58, w, 58, null, 1.4);
    // tejado
    poli(c, [x + 4, yb - 74, x + w - 4, yb - 74, x + w + 4, yb - 57, x - 4, yb - 57], TEJA[1]);
    poli(c, [x + 4, yb - 74, x + w - 4, yb - 74, x + w, yb - 67, x, yb - 67], TEJA[0]);
    for (i = x + 6; i < x + w - 4; i += 6.5) raya(c, [i, yb - 73, i, yb - 58], 0.8, TEJA[2]);
    poli(c, [x + 4, yb - 74, x + w - 4, yb - 74, x + w + 4, yb - 57, x - 4, yb - 57], null, 1.4);
    // torre
    caja(c, cx - 19, yb - 104, 38, 47, CAL[1], 1.4);
    c.fillStyle = CAL[0]; c.fillRect(cx - 18, yb - 103, 3.4, 45); c.fillStyle = CAL[2]; c.fillRect(cx + 9, yb - 103, 9, 45);
    ovalo(c, cx, yb - 92, 7, 7, CAL[0], 1.3); raya(c, [cx, yb - 96.6, cx, yb - 92, cx + 3.4, yb - 90], 1);
    arco(c, cx, yb - 63, 11, 17); fill(c, HUECO, 1.1);
    ovalo(c, cx - 0.2, yb - 71, 3, 3.6, '#e0ae32', 0.9);                        // la campana
    caja(c, cx - 22, yb - 108, 44, 5, CAL[0], 1.2);
    c.beginPath(); c.moveTo(cx - 17, yb - 108); c.quadraticCurveTo(cx - 16, yb - 128, cx, yb - 130); c.quadraticCurveTo(cx + 16, yb - 128, cx + 17, yb - 108); c.closePath(); fill(c, TEJA[1], 1.4);
    c.beginPath(); c.moveTo(cx - 13, yb - 110); c.quadraticCurveTo(cx - 12, yb - 124, cx - 3, yb - 127); c.quadraticCurveTo(cx - 6, yb - 118, cx - 5, yb - 110); c.closePath(); fill(c, TEJA[0]);
    palo(c, cx, yb - 130, cx, yb - 143, 1.6, '#e0ae32');
  }
  // El Fuerte, sobre la barranca del río: cortinas de piedra, cuatro baluartes y cañones
  function fuerte(c, x, y, w, h) {
    var i;
    poli(c, [x + w, y, x + w + 12, y + 10, x + w + 12, y + h + 24, x + 10, y + h + 24, x, y + h + 12, x + w, y + h], 'rgba(30,20,10,0.22)');
    caja(c, x, y, w, h, PIEDRA[0], 1.4);                            // adarve
    caja(c, x + 11, y + 10, w - 22, h - 20, BOLSA[1], 1.1);         // patio de armas
    casa(c, x + 22, y + h - 15, w - 44, { hf: 18, d: 18, teja: true, muro: CAL }, TD.rng(5));
    caja(c, x, y + h, w, 15, PIEDRA[1], 1.4);                       // cortina del frente
    c.fillStyle = PIEDRA[2]; c.fillRect(x + w * 0.62, y + h + 1, w * 0.38 - 1, 13);
    for (i = x + 9; i < x + w; i += 12) raya(c, [i, y + h + 1, i, y + h + 7], 0.8, PIEDRA[2]);
    raya(c, [x, y + h + 7, x + w, y + h + 7], 0.8, PIEDRA[2]);
    arco(c, x + w / 2, y + h + 15, 14, 14); fill(c, MADERA[2], 1.3); raya(c, [x + w / 2, y + h + 3, x + w / 2, y + h + 15], 0.9);
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (b) {
      var bx = b[0], by = b[1];
      poli(c, [bx - 14, by, bx, by - 10, bx + 14, by, bx, by + 10], PIEDRA[0], 1.4);
      poli(c, [bx - 14, by, bx, by + 10, bx, by + 21, bx - 14, by + 11], PIEDRA[1], 1.3);
      poli(c, [bx + 14, by, bx, by + 10, bx, by + 21, bx + 14, by + 11], PIEDRA[2], 1.3);
      ovalo(c, bx, by, 4, 2.6, PIEDRA[1], 0.9);
    });
    [y + h * 0.33, y + h * 0.7].forEach(function (cy) {             // cañones que miran al río
      ovalo(c, x + w - 8, cy + 2, 4, 3, MADERA[1], 1);
      palo(c, x + w - 8, cy - 1, x + w + 7, cy - 1, 4.4, '#46464c');
    });
  }
  // Santo Domingo: nave con tejas y la torre que quedó marcada por los cañonazos
  function santoDomingo(c, x, yb) {
    var i;
    poli(c, [x + 138, yb - 76, x + 152, yb - 64, x + 152, yb + 6, x + 10, yb + 6, x, yb, x + 138, yb], 'rgba(30,20,10,0.22)');
    // nave: tejado y frontis
    poli(c, [x + 8, yb - 92, x + 80, yb - 92, x + 88, yb - 48, x, yb - 48], TEJA[1]);
    poli(c, [x + 8, yb - 92, x + 44, yb - 92, x + 44, yb - 48, x, yb - 48], TEJA[0]);
    for (i = x + 12; i < x + 80; i += 6.5) raya(c, [i, yb - 90, i, yb - 49], 0.8, TEJA[2]);
    poli(c, [x + 8, yb - 92, x + 80, yb - 92, x + 88, yb - 48, x, yb - 48], null, 1.4);
    caja(c, x, yb - 48, 88, 48, CAL[1], 1.4);
    c.fillStyle = CAL[0]; c.fillRect(x + 1, yb - 47, 4, 46); c.fillStyle = CAL[2]; c.fillRect(x + 73, yb - 47, 14, 46); c.fillRect(x + 1, yb - 4, 86, 3);
    poli(c, [x - 3, yb - 48, x + 44, yb - 70, x + 91, yb - 48], CAL[0], 1.4);
    poli(c, [x + 10, yb - 50, x + 44, yb - 66, x + 78, yb - 50], CAL[1], 1);
    ovalo(c, x + 44, yb - 56, 5.6, 5.6, HUECO, 1.3); raya(c, [x + 44, yb - 61, x + 44, yb - 51], 0.8, CAL[2]); raya(c, [x + 39, yb - 56, x + 49, yb - 56], 0.8, CAL[2]);
    [x + 16, x + 72].forEach(function (px) { caja(c, px - 4, yb - 46, 8, 46, CAL[0], 1.1); });
    arco(c, x + 44, yb, 26, 36); fill(c, CAL[2], 1.3); arco(c, x + 44, yb, 19, 32); fill(c, MADERA[1], 1.2);
    raya(c, [x + 44, yb - 32, x + 44, yb], 1); c.fillStyle = MADERA[0]; c.fillRect(x + 35.5, yb - 22, 4, 21);
    palo(c, x + 44, yb - 70, x + 44, yb - 84, 1.6, NEGRO[0]); palo(c, x + 39, yb - 79, x + 49, yb - 79, 1.6, NEGRO[0]);
    // torre
    var tx = x + 96;
    caja(c, tx, yb - 108, 42, 108, CAL[1], 1.4);
    c.fillStyle = CAL[0]; c.fillRect(tx + 1, yb - 107, 4, 106); c.fillStyle = CAL[2]; c.fillRect(tx + 29, yb - 107, 12, 106); c.fillRect(tx + 1, yb - 4, 40, 3);
    caja(c, tx - 3, yb - 70, 48, 5, CAL[0], 1.2);
    arco(c, tx + 21, yb - 80, 14, 22); fill(c, HUECO, 1.3); ovalo(c, tx + 21, yb - 89, 3.6, 4.4, '#e0ae32', 0.9);
    arco(c, tx + 21, yb - 2, 12, 22); fill(c, MADERA[2], 1.2);
    [[10, -58], [24, -50], [15, -38], [31, -60], [28, -33], [9, -44], [20, -62]].forEach(function (b) {     // las balas en la torre
      ovalo(c, tx + b[0], yb + b[1], 2.6, 2.6, '#46464c', 0.9); ovalo(c, tx + b[0] - 0.8, yb + b[1] - 0.8, 0.8, 0.8, '#9a9a9e');
    });
    caja(c, tx - 4, yb - 113, 50, 6, CAL[0], 1.3);
    c.beginPath(); c.moveTo(tx + 2, yb - 113); c.quadraticCurveTo(tx + 3, yb - 134, tx + 21, yb - 136); c.quadraticCurveTo(tx + 39, yb - 134, tx + 40, yb - 113); c.closePath(); fill(c, AZUL[1], 1.4);
    c.beginPath(); c.moveTo(tx + 7, yb - 115); c.quadraticCurveTo(tx + 8, yb - 130, tx + 18, yb - 133); c.quadraticCurveTo(tx + 14, yb - 124, tx + 14, yb - 115); c.closePath(); fill(c, AZUL[0]);
    palo(c, tx + 21, yb - 136, tx + 21, yb - 148, 1.6, '#e0ae32'); palo(c, tx + 16, yb - 143, tx + 26, yb - 143, 1.6, '#e0ae32');
  }

  /* ---------------- el Río de la Plata ---------------- */
  // Costa de arriba hacia abajo: [x, y, …]. El agua queda a la derecha.
  function rio(E, c, costa, velero) {
    var i, rnd = E.rnd, n = costa.length;
    function agua() { traza(c, costa); c.lineTo(W + 40, costa[n - 1]); c.lineTo(W + 40, costa[1]); c.closePath(); }
    // la barranca: una franja de tierra hacia adentro de la costa
    traza(c, costa); ink(c, 26, BOLSA[2]); traza(c, costa); ink(c, 17, MADERA[0]);
    for (i = 0; i < n - 2; i += 2) {
      for (var k = 0; k < 1; k += 0.09) {
        var x = costa[i] + (costa[i + 2] - costa[i]) * k, y = costa[i + 1] + (costa[i + 3] - costa[i + 1]) * k;
        raya(c, [x - 3, y, x - 11 - rnd() * 3, y + 3], 1, MADERA[2]);
      }
    }
    agua(); fill(c, AGUA[0]);
    c.save(); agua(); c.clip();
    // líneas de costa concéntricas, como en el mapa de campaña
    [[40, AGUA[1]], [25, AGUA[2]], [12, AGUA[3]]].forEach(function (a) {
      traza(c, costa); ink(c, a[0], a[1]); traza(c, costa); ink(c, a[0] - 3, AGUA[0]);
    });
    c.restore();
    traza(c, costa); ink(c, 2);
    E.reservar(Math.min.apply(null, costa.filter(function (v, i) { return !(i % 2); })) - 14, costa[1] - 40, W + 40, costa[n - 1]);
    // vivo: rizos, el velero de la escuadra y las gaviotas
    E.vivo(function (ctx, t) {
      var j;
      ctx.lineCap = 'round';
      for (j = 0; j < 7; j++) {
        var wx = 1242 + (j * 29) % 30 + Math.sin(t * 0.9 + j) * 3, wy = 70 + j * 52;
        if (wy > costa[n - 1] - 20) break;
        ctx.strokeStyle = 'rgba(246,242,228,' + (0.35 + 0.4 * Math.max(0, Math.sin(t * 1.6 + j * 2.1))) + ')';
        ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 6, wy - 3, wx + 13, wy); ctx.stroke();
      }
    });
    if (velero) E.vivo(function (ctx, t) { TD.Mapa.velero(ctx, velero[0], velero[1] + Math.sin(t * 1.3) * 1.6, 0.85); });
    E.vivo(function (ctx, t) {
      var j;
      for (j = 0; j < 3; j++) {
        var gx = 1190 + Math.cos(t * 0.33 + j * 2.2) * (34 + j * 9), gy = 90 + j * 46 + Math.sin(t * 0.47 + j * 1.7) * 18,
          al = Math.sin(t * 5 + j) * 3;
        ctx.beginPath(); ctx.moveTo(gx - 8, gy - al); ctx.quadraticCurveTo(gx - 4, gy - 4, gx, gy); ctx.quadraticCurveTo(gx + 4, gy - 4, gx + 8, gy - al);
        ink(ctx, 3); ink(ctx, 1.4, CAL[0]);
      }
    });
  }

  /* ---------------- detalles vivos ---------------- */
  function bandera(E, x, y, alto, kind, w, h) {
    E.vivo(function (ctx, t) { D.flagPole(ctx, x, y, alto, kind, t, w, h, 1); }, { x: x, y: y });
  }
  // Humo en bocanadas planas
  function humo(E, x, y, tam, col, fase) {
    E.vivo(function (ctx, t) {
      var i;
      for (i = 0; i < 4; i++) {
        var k = ((t * 0.22 + i / 4 + fase) % 1), r = tam * (0.45 + k);
        ctx.globalAlpha = Math.min(1, k * 5) * (1 - k) * 0.85;
        ovalo(ctx, x + k * k * 26 + Math.sin(t + i * 2) * 2, y - k * tam * 7, r, r * 0.8, col);
        ink(ctx, 1, 'rgba(42,26,16,0.5)');
      }
      ctx.globalAlpha = 1;
    }, { x: x, y: y });
  }
  // Vecino en una azotea: medio cuerpo tras el pretil, con sombrero. `alza`: 0 quieto, 1 brazo arriba
  function figuraVecino(ctx, x, yy, tipo, alza) {
    var ropa = [AZUL, CUERO, CAL, HOJA, MADERA][tipo % 5];     // nada de rojo: se confundiría con un casaca roja
    poli(ctx, [x - 5.5, yy, x - 4.2, yy - 9, x + 4.2, yy - 9, x + 5.5, yy], ropa[1], 1.2);
    palo(ctx, x + 3.6, yy - 7, x + 8 + alza, yy - 5 - alza * 8, 2.2, ropa[0]);
    if (tipo % 3 === 0) ovalo(ctx, x + 8.6 + alza, yy - 6.4 - alza * 8, 2.8, 2.8, PIEDRA[2], 1);             // piedra
    ovalo(ctx, x, yy - 12.4, 3.9, 3.9, '#e2b388', 1.2);
    ctx.fillStyle = INK; ctx.fillRect(x + 0.6, yy - 13.2, 1.3, 1.6);
    if (tipo % 2) {                                                                                  // galera
      caja(ctx, x - 3.2, yy - 21, 6.4, 6.4, NEGRO[1], 1.1); raya(ctx, [x - 5.4, yy - 15, x + 5.4, yy - 15], 2.2);
    } else {                                                                                         // pañuelo
      ctx.beginPath(); ctx.arc(x, yy - 13.6, 4.2, Math.PI, 0); ctx.closePath(); fill(ctx, tipo % 4 ? CAL[0] : AZUL[0], 1.1);
    }
  }
  // Los que se mueven alzan el brazo cada tanto; el resto se pinta una sola vez (son muchos)
  function vecino(E, x, y, tipo, fase, mueve) {
    function pinta(ctx, t) {
      figuraVecino(ctx, x, y + Math.sin(t * 2.6 + fase * 7) * 0.6, tipo, Math.max(0, Math.sin(t * 2.1 + fase * 9) - 0.55) * 2.2);
    }
    if (mueve) E.vivo(pinta, { x: x, y: y, solo: true });
    else E.item(1000, function (c) { pinta(c, fase * 20); }, { sobre: { x: x, y: y, solo: true } });
  }
  /* La azotea armada (La Defensa): casa baja junto a la calle, con su colgadura, el montón de
   * piedras y la olla al fuego. Los vecinos y lo que tiran los dibuja js/clima.js. (x, y) es
   * el piso de la azotea donde se paran */
  function azoteaArmada(E, x, y) {
    E.reservar(x - 34, y - 22, x + 40, y + 35);
    E.item(y + 29, function (c) {
      casa(c, x - 32, y + 29, 64, { hf: 24, d: 20, teja: false, muro: CAL }, function () { return 0.9; });
      poli(c, [x - 13, y + 5, x + 9, y + 5, x + 9, y + 15, x - 2, y + 12, x - 13, y + 15], AZUL[1], 1.1);
      raya(c, [x - 12, y + 9, x + 8, y + 9], 2.6, CAL[0]);
      [[21, -3], [27, -3], [24, -7]].forEach(function (p) { ovalo(c, x + p[0], y + p[1], 3.6, 3, PIEDRA[1], 1); });
      ovalo(c, x - 24, y - 1, 7, 2.6, '#e8702a', 0.9);                                  // brasas
      ovalo(c, x - 24, y - 6, 6, 5, NEGRO[1], 1.2); ovalo(c, x - 24, y - 10, 5.4, 2, '#6d9ca8', 1);
    }, { hito: true });
  }
  // Fogón apagado: el cerco de piedras con los leños. De noche lo enciende js/clima.js
  function fogon(E, x, y) {
    E.reservar(x - 16, y - 16, x + 16, y + 10);
    E.item(y, function (c) {
      sombra(c, x + 2, y + 2, 14, 6);
      ovalo(c, x, y, 12, 5.4, MADERA[2], 1.2);
      palo(c, x - 8, y + 1, x + 7, y - 4, 2.6, MADERA[1]); palo(c, x + 8, y + 1, x - 7, y - 4, 2.6, MADERA[0]);
      for (var i = 0; i < 7; i++) { var a = i / 7 * TAU + 0.2; ovalo(c, x + Math.cos(a) * 11.5, y + Math.sin(a) * 5.4, 2.8, 2.1, PIEDRA[1], 1); }
    }, { hito: true });
  }

  // Cartel de pergamino con el nombre del lugar, como los del mapa de campaña
  function cartel(E, x, y, texto) {
    E.item(2000, function (c) {
      D.font(c, 13, true, false);
      var w = c.measureText(texto).width + 16;
      D.rr(c, x - w / 2 + 2, y - 8, w, 19, 4); c.fillStyle = 'rgba(30,20,10,0.25)'; c.fill();
      D.rr(c, x - w / 2, y - 10, w, 19, 4); fill(c, PERG[0], 1.4);
      D.text(c, texto, x, y + 4.5, 13, D.INK, 'center', true);
    }, { cartel: true });
    E.reservar(x - 56, y - 12, x + 56, y + 11);
  }

  /* ---------------- pertrechos ---------------- */
  function barril(c, x, y) {
    function p() { c.beginPath(); c.moveTo(x - 5, y - 12); c.quadraticCurveTo(x - 8, y - 6, x - 5, y); c.lineTo(x + 5, y); c.quadraticCurveTo(x + 8, y - 6, x + 5, y - 12); c.closePath(); }
    p(); fill(c, MADERA[1]); c.fillStyle = MADERA[0]; c.fillRect(x - 5, y - 11, 2.6, 10);
    raya(c, [x - 6.4, y - 9, x + 6.4, y - 9], 1.2, '#9a9a9e'); raya(c, [x - 6.4, y - 3, x + 6.4, y - 3], 1.2, '#9a9a9e');
    p(); ink(c, 1.3); ovalo(c, x, y - 12, 5, 1.8, MADERA[2], 1);
  }
  function rueda(c, x, y, r) {
    var i;
    ovalo(c, x, y, r, r, null, 4.6);
    c.beginPath(); c.arc(x, y, r, 0, TAU); ink(c, 2.4, MADERA[1]);
    for (i = 0; i < 4; i++) { var a = i * Math.PI / 4 + 0.3; palo(c, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4, MADERA[0]); }
    ovalo(c, x, y, 2.6, 2.6, MADERA[2], 1);
  }
  // Carreta de campo: ruedas altas y toldo de cuero
  function carreta(c, x, y, toldo) {
    sombra(c, x + 4, y + 2, 34, 8);
    palo(c, x + 20, y - 13, x + 44, y - 3, 3);
    if (toldo) {
      c.beginPath(); c.moveTo(x - 25, y - 18); c.quadraticCurveTo(x - 26, y - 48, x, y - 46); c.quadraticCurveTo(x + 24, y - 48, x + 24, y - 18); c.closePath(); fill(c, CUERO[1], 1.4);
      c.beginPath(); c.moveTo(x - 20, y - 24); c.quadraticCurveTo(x - 20, y - 43, x - 3, y - 43); c.quadraticCurveTo(x - 13, y - 34, x - 13, y - 22); c.closePath(); fill(c, CUERO[0]);
      raya(c, [x - 8, y - 44, x - 8, y - 20], 1, CUERO[2]); raya(c, [x + 9, y - 44, x + 9, y - 20], 1, CUERO[2]);
    }
    caja(c, x - 26, y - 21, 51, 9, MADERA[1], 1.3); c.fillStyle = MADERA[0]; c.fillRect(x - 25, y - 20, 49, 2.6);
    rueda(c, x - 5, y - 11, 12);
  }
  // Barricada: el piso de un carro volcado, bolsas de arena delante y las bayonetas asomando
  function barricada(c, x, y) {
    var i;
    sombra(c, x + 3, y + 3, 32, 7);
    [[-18, -30], [-2, -34], [15, -31]].forEach(function (f) {
      palo(c, x + f[0] + 5, y - 10, x + f[0], y + f[1], 1.6, MADERA[0]);
      raya(c, [x + f[0], y + f[1], x + f[0] - 2.4, y + f[1] - 8], 2.6); raya(c, [x + f[0], y + f[1], x + f[0] - 2.4, y + f[1] - 8], 1, '#d9d9de');
    });
    poli(c, [x - 24, y - 4, x - 20, y - 23, x + 17, y - 20, x + 20, y - 2], MADERA[1], 1.4);
    poli(c, [x - 24, y - 4, x - 20, y - 23, x - 11, y - 22, x - 14, y - 4], MADERA[0]);
    [-11, 1, 11].forEach(function (dx) { raya(c, [x + dx + 1.5, y - 21.5, x + dx, y - 4], 0.9, MADERA[2]); });
    poli(c, [x - 24, y - 4, x - 20, y - 23, x + 17, y - 20, x + 20, y - 2], null, 1.4);
    rueda(c, x - 24, y - 9, 9);
    barril(c, x + 23, y);
    function bolsa(bx, by) {
      ovalo(c, bx, by, 6.4, 3.9, BOLSA[1], 1.2); ovalo(c, bx - 1.8, by - 1.3, 3, 1.4, BOLSA[0]);
      raya(c, [bx + 3, by - 2.4, bx + 3.4, by + 2.4], 0.7, BOLSA[2]);
    }
    for (i = 0; i < 4; i++) bolsa(x - 14 + i * 10, y - 2);
    for (i = 0; i < 3; i++) bolsa(x - 9 + i * 10, y - 8);
  }

  /* ---------------- el campo de las afueras ---------------- */
  function pasto(c, x, y, col) {
    var k = GRANDE;
    raya(c, [x - 3 * k, y - 5 * k, x - 1.6 * k, y, x, y - 8 * k, x + 1.6 * k, y, x + 3 * k, y - 5 * k], 1.3 * k, col || '#7d9146');
  }
  function tuna(c, x, y, s) {
    sombra(c, x + 3, y + 1, 9 * s, 3 * s);
    [[0, -7, 4.6, 7, 0], [-5.5, -13, 3.8, 6, -0.6], [5, -14.5, 3.8, 6.2, 0.5], [1, -20, 3, 4.6, 0.1]].forEach(function (p) {
      c.beginPath(); c.ellipse(x + p[0] * s, y + p[1] * s, p[2] * s, p[3] * s, p[4], 0, TAU); fill(c, HOJA[0], 1.2);
      ovalo(c, x + p[0] * s + 1, y + p[1] * s + 1, 0.7, 0.7, HOJA[2]);
    });
    ovalo(c, x + 2 * s, y - 24 * s, 1.6, 2, PUNZO[0], 0.8);
  }
  function ombu(c, x, y, rnd) {
    sombra(c, x + 10, y + 4, 56, 18);
    poli(c, [x - 30, y + 3, x - 10, y - 6, x - 9, y - 34, x + 9, y - 34, x + 11, y - 7, x + 32, y + 2, x + 14, y + 1, x + 4, y + 7, x - 6, y], MADERA[1], 1.5);
    poli(c, [x - 7, y - 32, x - 3, y - 32, x - 6, y - 4, x - 22, y + 1, x - 9, y - 6], MADERA[0]);
    var lob = [[-34, -46, 21], [-12, -62, 27], [18, -60, 26], [38, -44, 20], [2, -42, 26], [-20, -38, 19], [22, -36, 18]];
    lob.forEach(function (l) { c.beginPath(); c.arc(x + l[0], y + l[1], l[2], 0, TAU); ink(c, 2.8); });
    lob.forEach(function (l) { c.beginPath(); c.arc(x + l[0], y + l[1], l[2], 0, TAU); fill(c, HOJA[1]); });
    [[30, -40, 16], [8, -34, 16]].forEach(function (l) { c.beginPath(); c.arc(x + l[0], y + l[1], l[2], 0, TAU); fill(c, HOJA[2]); });
    [[-20, -66, 13], [6, -70, 11], [-38, -50, 9]].forEach(function (l) { c.beginPath(); c.arc(x + l[0], y + l[1], l[2], 0, TAU); fill(c, HOJA[0]); });
    for (var i = 0; i < 26; i++) { var px = x - 44 + rnd() * 88, py = y - 74 + rnd() * 40; raya(c, [px, py, px + 3, py - 2], 1.1, HOJA[0]); }
  }
  function rancho(c, x, yb, w, o) {
    var hf = o.hf || 24, yt = yb - hf, i;
    sombra(c, x + w / 2 + 8, yb + 1, w / 2 + 10, 8);
    caja(c, x, yt, w, hf, ADOBE[1]); c.fillStyle = ADOBE[0]; c.fillRect(x, yt, 4, hf); c.fillStyle = ADOBE[2]; c.fillRect(x + w * 0.76, yt, w * 0.24, hf);
    caja(c, x, yt, w, hf, null, 1.3);
    puerta(c, x + w * (o.puerta || 0.3), yb, hf - 5);
    if (o.mostrador) {                                     // la reja de la pulpería, por donde se despacha
      var mx = x + w * 0.68;
      caja(c, mx - 13, yt + 5, 26, 13, HUECO, 1.2);
      for (i = -9; i <= 9; i += 4.5) raya(c, [mx + i, yt + 6, mx + i, yt + 17], 1, '#9a9a9e');
      caja(c, mx - 15, yt + 18, 30, 3, MADERA[1], 1);
    } else reja(c, x + w * 0.7, yt + 7);
    // techo de paja a dos aguas
    var top = yt - 26;
    poli(c, [x - 6, yt + 3, x + 8, top, x + w - 8, top, x + w + 6, yt + 3], PAJA[1]);
    poli(c, [x - 6, yt + 3, x + 8, top, x + w * 0.42, top, x + w * 0.34, yt + 3], PAJA[0]);
    poli(c, [x + w - 8, top, x + w + 6, yt + 3, x + w - 12, yt + 3, x + w - 17, top], PAJA[2]);
    for (i = x + 2; i < x + w; i += 6) raya(c, [i + 5, top + 4, i, yt - 2], 0.9, PAJA[2]);
    for (i = x - 4; i < x + w + 4; i += 5) raya(c, [i, yt + 1, i - 1, yt + 6], 1.4, PAJA[2]);
    poli(c, [x - 6, yt + 3, x + 8, top, x + w - 8, top, x + w + 6, yt + 3], null, 1.5);
    palo(c, x + 7, top, x + w - 7, top, 2.6, MADERA[2]);
  }
  function vaca(E, x, y, cara, pelo, fase) {
    var cuerpo = E.item(y, function (c) {
      var t = [[CUERO, null], [NEGRO, CAL[0]], [CAL, CUERO[1]], [MADERA, null]][pelo % 4];
      c.save(); c.translate(x, y); c.scale(cara, 1);
      sombra(c, 2, 1, 18, 5);
      [-10, -5, 6, 11].forEach(function (dx, i) { palo(c, dx, -10, dx + (i % 2), 0, 2.6, t[0][2]); });
      ovalo(c, 0, -15, 15, 9, t[0][1], 1.3);
      c.save(); c.beginPath(); c.ellipse(0, -15, 14.4, 8.4, 0, 0, TAU); c.clip();
      ovalo(c, -3, -19, 11, 4, t[0][0]); if (t[1]) { ovalo(c, 5, -13, 6, 5, t[1]); ovalo(c, -10, -17, 4, 3.4, t[1]); }
      c.restore();
      raya(c, [-14, -18, -18, -12, -17, -7], 1.8, t[0][2]);
      c.restore();
    });
    // la cabeza va en la capa viva: la hacienda pasta y levanta la cabeza
    E.vivo(function (ctx, t) {
      var p = [[CUERO, null], [NEGRO, CAL[0]], [CAL, CUERO[1]], [MADERA, null]][pelo % 4][0];
      var baja = Math.max(0, Math.sin(t * 0.55 + fase * 6)) * 7;
      var hx = x + cara * 17, hy = y - 20 + baja;
      palo(ctx, x + cara * 9, y - 18, hx - cara * 2, hy, 6, p[1]);
      ovalo(ctx, hx + cara * 1.5, hy + 1, 6, 5, p[1], 1.3);
      ovalo(ctx, hx + cara * 5.4, hy + 3, 3.4, 2.8, ADOBE[0], 1);
      raya(ctx, [hx - 4, hy - 7, hx - 2, hy - 3, hx + 2, hy - 3, hx + 4, hy - 7], 2.8);
      raya(ctx, [hx - 4, hy - 7, hx - 2, hy - 3, hx + 2, hy - 3, hx + 4, hy - 7], 1.2, CAL[1]);
      ctx.fillStyle = INK; ctx.fillRect(hx + cara * 2 - 0.7, hy - 1.4, 1.5, 1.8);
    }, cuerpo);
  }
  // Corral de palo a pique: postes juntos, atados arriba. `puerta`: tramo abierto en el frente
  function corral(E, x0, y0, x1, y1, puerta) {
    var rnd = E.rnd;
    E.item(y0 - 30, function (c) {                                       // el piso pisoteado
      D.rr(c, x0, y0, x1 - x0, y1 - y0, 16); fill(c, BOLSA[2]); ink(c, 1.2, 'rgba(95,61,29,0.6)');
      var r = TD.rng(31), i;
      for (i = 0; i < 70; i++) { var px = x0 + 10 + r() * (x1 - x0 - 20), py = y0 + 8 + r() * (y1 - y0 - 16); ovalo(c, px, py, 3 + r() * 4, 1.4, i % 2 ? MADERA[0] : BOLSA[1]); }
    }, { fijo: true });
    function poste(x, y, alto) {
      E.item(y, function (c) { sombra(c, x + 3, y, 5, 2); palo(c, x, y, x, y - alto, 4.2, MADERA[1]); raya(c, [x - 1.1, y - 2, x - 1.1, y - alto + 1], 1.1, MADERA[0]); }, { fijo: true });
    }
    function tramo(ax, ay, bx, by) {
      var n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 10)), i;
      for (i = 0; i <= n; i++) poste(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 17 + rnd() * 5);
      E.item(Math.max(ay, by) + 0.5, function (c) { raya(c, [ax, ay - 11, bx, by - 11], 2.6); raya(c, [ax, ay - 11, bx, by - 11], 1.1, CUERO[0]); }, { fijo: true });
    }
    tramo(x0, y0, x1, y0); tramo(x0, y0 + 10, x0, y1); tramo(x1, y0 + 10, x1, y1);
    if (puerta) { tramo(x0 + 10, y1, puerta[0], y1); tramo(puerta[1], y1, x1 - 10, y1); }
    else tramo(x0 + 10, y1, x1 - 10, y1);
    E.reservar(x0 - 6, y0 - 24, x1 + 6, y1 + 6);
  }

  /* ============================================================
   * Las escenas
   * ============================================================ */

  /* 1806 — La Reconquista. Invierno en Buenos Aires, con las calles embarradas: el damero, la
   * Plaza Mayor con la Recova y el Cabildo, y el Fuerte sobre la barranca. El río, al este. */
  function reconquista(E, c) {
    suelo(c, E, '#cdb07a', '#bd9d66', ['rgba(189,157,102,0.55)', 'rgba(220,197,148,0.4)', 'rgba(156,123,76,0.16)']);
    var enPlaza = function (x, y) { return x > 1010 && y < 490; };
    // la Plaza Mayor: tierra apisonada
    D.rr(c, 1014, 196, 196, 272, 10); fill(c, BOLSA[0]); ink(c, 1.2, 'rgba(95,61,29,0.6)');
    for (var i = 0; i < 130; i++) ovalo(c, 1022 + E.rnd() * 180, 204 + E.rnd() * 256, 2.2, 1.2, i % 2 ? BOLSA[2] : BOLSA[1]);
    rio(E, c, [1222, -20, 1232, 90, 1220, 190, 1236, 300, 1232, 400, 1262, 452, 1330, 470], [1262, 330]);
    E.reservar(1012, 40, 1214, 470);
    E.item(166, function (c) { fuerte(c, 1062, 76, 118, 62); }, { hito: true });
    E.item(306, function (c) { cabildo(c, 1042, 306); }, { hito: true });
    E.item(420, function (c) { recova(c, 1026, 420, 172); }, { hito: true });
    E.item(448, function (c) { barril(c, 1036, 448); barril(c, 1050, 452); carreta(c, 1160, 456, true); });
    var gr = E.z.decorado > 1;
    bandera(E, gr ? 1160 : 1121, 108, gr ? 34 : 40, 'es', 24, 15);
    cartel(E, 1112, 325, 'Plaza Mayor');
    cartel(E, gr ? 1100 : 1122, 58, 'El Fuerte');
    damero(E, c, { fuera: enPlaza, teja: 0.34 });
    humo(E, 118, 70, 5, PIEDRA[0], 0.1); humo(E, 812, 70, 4.5, PIEDRA[0], 0.6); humo(E, 520, 470, 4.5, PIEDRA[0], 0.35);
    return {
      calle: { borde: '#8c7046', relleno: '#dcc594' }, claro: '#cdb98a',
      cielo: 'rgba(40,56,86,0.17)',                        // encapotado: la sudestada (js/clima.js)
      despues: function (c) { charcos(c, E, [[0, 0.1, 8], [0, 0.29, -9], [0, 0.47, 7], [0, 0.73, -8], [0, 0.9, 9]]); }
    };
  }

  /* 1807 — Los Corrales de Miserere. Las afueras, al oeste de la ciudad: los corrales del
   * abasto, quintas con cercos de tunas, la pulpería y, al este, las primeras torres. */
  function miserere(E, c) {
    var rnd = E.rnd, i, x, y;
    suelo(c, E, '#b9be74', '#a3ac60', ['rgba(163,172,96,0.6)', 'rgba(205,176,122,0.4)', 'rgba(125,145,70,0.22)']);
    // la quinta: canteros arados y frutales en hileras, con su cerco de tunas
    D.rr(c, 446, 56, 290, 160, 8); fill(c, ADOBE[1]); ink(c, 1.2, 'rgba(95,61,29,0.6)');
    for (y = 66; y < 214; y += 12) raya(c, [454, y, 728, y], 3, ADOBE[2]);
    E.item(132, function (c) { rancho(c, 640, 132, 70, { puerta: 0.34 }); });
    E.reservar(630, 74, 722, 138);
    humo(E, 694, 72, 4.5, PIEDRA[0], 0.2);
    for (y = 100; y <= 210; y += 36) {
      for (x = 470; x <= 720; x += 38) {
        if (!E.libre(x - 13, y - 30, x + 13, y + 3, 30)) continue;
        (function (x, y, seed) { E.item(y, function (c) { arbol(c, x, y, 11, seed % 3 === 0, TD.rng(seed)); }); })(x, y, 1 + ((rnd() * 999) | 0));
      }
    }
    for (x = 448; x <= 740; x += 20) if (E.libre(x - 9, 204, x + 9, 230, 30)) (function (x) { E.item(230, function (c) { tuna(c, x, 228, 1); }); })(x);
    cartel(E, 590, 62, 'Quintas');
    E.reservar(446, 56, 738, 234);

    // los corrales del abasto, con la hacienda
    corral(E, 44, 292, 316, 424, [180, 222]);
    corral(E, 58, 480, 336, 604);
    [[92, 344, 1, 0], [150, 372, -1, 1], [236, 336, 1, 3], [268, 398, -1, 0], [112, 406, 1, 2], [200, 404, 1, 0],
      [104, 530, 1, 1], [176, 572, -1, 0], [262, 526, -1, 2], [290, 582, 1, 3], [208, 514, 1, 0]].forEach(function (v, k) { vaca(E, v[0], v[1], v[2], v[3], k / 11); });
    cartel(E, 180, 447, 'Corrales de Miserere');

    // la pulpería, con su palenque y la banderola que avisa que hay despacho
    E.item(548, function (c) { rancho(c, 524, 548, 108, { mostrador: true, puerta: 0.24, hf: 28 }); });
    E.item(566, function (c) { barril(c, 644, 556); barril(c, 656, 564); palo(c, 538, 562, 538, 548, 3); palo(c, 592, 562, 592, 548, 3); palo(c, 535, 550, 595, 550, 3); });
    E.reservar(508, 466, 668, 570);
    E.vivo(function (ctx, t) {
      palo(ctx, 640, 524, 640, 470, 2);
      var o = Math.sin(t * 3) * 2;
      poli(ctx, [640, 471, 668, 475 + o, 658, 480 + o * 0.6, 668, 486 + o, 640, 487], PUNZO[1], 1.2);
      raya(ctx, [641, 479, 660, 480 + o * 0.7], 2, CAL[0]);
    }, { x: 640, y: 524, solo: true });
    humo(E, 552, 492, 4.5, PIEDRA[0], 0.7);
    cartel(E, 578, 588, 'Pulpería');
    E.item(586, function (c) { carreta(c, 418, 586, true); });
    E.reservar(382, 536, 470, 592);
    E.item(470, function (c) { carreta(c, 620, 460, false); });
    E.reservar(590, 434, 670, 464);
    E.item(336, function (c) { ombu(c, 910, 334, rnd); });
    E.reservar(848, 250, 972, 344);

    // los fogones, apagados hasta que cae la tarde
    (E.g.lvl.fogones || []).forEach(function (p) { fogon(E, p[0], p[1]); });

    // al este, la ciudad: las primeras casas y las torres a lo lejos
    E.item(250, function (c) {
      var k;
      caja(c, 1218, 214, 40, 38, CAL[1], 1.2); c.fillStyle = CAL[2]; c.fillRect(1248, 215, 9, 36);
      poli(c, [1214, 215, 1238, 196, 1262, 215], TEJA[1], 1.3); poli(c, [1214, 215, 1238, 196, 1234, 215], TEJA[0]);
      arco(c, 1238, 252, 11, 19); fill(c, MADERA[2], 1.1);
      for (k = 0; k < 2; k++) {
        var tx = 1208 + k * 36, ty = 252 - k * 22;
        caja(c, tx, ty - 58, 20, 58, CAL[1], 1.2); c.fillStyle = CAL[2]; c.fillRect(tx + 13, ty - 57, 6, 56);
        arco(c, tx + 10, ty - 40, 8, 13); fill(c, HUECO, 1);
        c.beginPath(); c.moveTo(tx + 1, ty - 58); c.quadraticCurveTo(tx + 3, ty - 74, tx + 10, ty - 75); c.quadraticCurveTo(tx + 17, ty - 74, tx + 19, ty - 58); c.closePath(); fill(c, k ? TEJA[1] : AZUL[1], 1.2);
        palo(c, tx + 10, ty - 75, tx + 10, ty - 85, 1.2, '#e0ae32'); palo(c, tx + 6, ty - 82, tx + 14, ty - 82, 1.2, '#e0ae32');
      }
    });
    E.reservar(1196, 140, 1278, 254);
    [[1112, 252, 1196], [1180, 312, 1290], [1096, 372, 1180], [1186, 372, 1290], [1014, 432, 1100], [1112, 438, 1290], [1192, 500, 1290]].forEach(function (f) {
      cuadra(E, f[0], f[2], f[1], { teja: 0.4 });
    });
    cartel(E, 1196, 592, 'A la ciudad →');

    // el resto del campo: ombúes chicos, tunas y pastizales
    [[742, 596], [952, 608], [1150, 196], [1214, 104], [96, 96], [330, 88], [868, 590], [352, 260], [890, 420], [976, 262], [150, 262], [1232, 600]].forEach(function (p, k) {
      var r = 12 + (k % 3) * 3;
      if (E.libre(p[0] - r, p[1] - r * 2.6, p[0] + r, p[1] + 3, 30)) {
        (function (p) { E.item(p[1], function (c) { arbol(c, p[0], p[1], r, false, rnd); }); })(p);
        E.reservar(p[0] - r, p[1] - r * 2.4, p[0] + r, p[1] + 3);
      }
    });
    for (i = 0; i < 46; i++) {
      x = rnd() * W; y = 70 + rnd() * 560;
      if (!E.libre(x - 10, y - 24, x + 10, y + 2, 31)) continue;
      (function (x, y, s) { E.item(y, function (c) { tuna(c, x, y, s); }); })(x, y, 0.75 + rnd() * 0.35);
      E.reservar(x - 10, y - 22, x + 10, y + 2);
    }
    for (i = 0; i < 420; i++) {
      x = rnd() * W; y = 56 + rnd() * 580;
      if (i % 3 && GRANDE > 1) continue;                    // en celular, menos y más grandes
      if (E.libre(x - 4, y - 8, x + 4, y + 1, 30)) pasto(c, x, y, i % 2 ? '#7d9146' : '#8f9a4e');
    }
    return { calle: { borde: '#8c7046', relleno: '#d2b47c', piedra: 240 }, claro: '#c9a36b' };
  }

  /* 1807 — La Defensa. La misma ciudad, en guerra: vecinos en las azoteas, barricadas en las
   * bocacalles, casas rotas y humo. Santo Domingo al sur, el Cabildo en la plaza. */
  function defensa(E, c) {
    suelo(c, E, '#cdb07a', '#bd9d66', ['rgba(189,157,102,0.55)', 'rgba(156,123,76,0.2)', 'rgba(142,135,125,0.18)']);
    D.rr(c, 1014, 52, 200, 202, 10); fill(c, BOLSA[0]); ink(c, 1.2, 'rgba(95,61,29,0.6)');
    D.rr(c, 946, 462, 182, 150, 10); fill(c, PIEDRA[0]); ink(c, 1.2, 'rgba(79,74,68,0.6)');          // atrio
    for (var i = 0; i < 120; i++) ovalo(c, 1022 + E.rnd() * 184, 60 + E.rnd() * 184, 2.2, 1.2, i % 2 ? BOLSA[2] : BOLSA[1]);
    for (i = 954; i < 1124; i += 20) raya(c, [i, 466, i, 608], 0.8, 'rgba(79,74,68,0.3)');
    for (i = 478; i < 610; i += 16) raya(c, [950, i, 1124, i], 0.8, 'rgba(79,74,68,0.3)');
    rio(E, c, [1224, -20, 1236, 90, 1226, 170, 1262, 222, 1330, 236], null);
    E.reservar(1010, 40, 1216, 256);
    E.reservar(944, 450, 1130, 614);
    E.item(188, function (c) { cabildo(c, 1036, 188); }, { hito: true });
    E.item(251, function (c) { recova(c, 1030, 251, 164); }, { hito: true });
    bandera(E, 1026, 150, 40, 'es', 22, 14);
    E.item(606, function (c) { santoDomingo(c, 964, 606); }, { hito: true });
    bandera(E, 956, 560, 52, 'es', 20, 13);
    cartel(E, 1170, 66, 'Plaza Mayor');
    cartel(E, 884, 592, 'Santo Domingo');
    (E.g.lvl.azoteas || []).forEach(function (p) { azoteaArmada(E, p[0], p[1]); });
    // barricadas en las bocacalles: antes que las casas, así les guardan el lugar
    [[150, 392], [360, 392], [530, 262], [680, 424], [826, 110], [560, 426], [1180, 500], [152, 92], [334, 108]].forEach(function (p) {
      if (!E.libre(p[0] - 33, p[1] - 28, p[0] + 30, p[1] + 5, 28)) return;
      E.item(p[1], function (c) { barricada(c, p[0], p[1]); });
      E.reservar(p[0] - 33, p[1] - 28, p[0] + 30, p[1] + 5);
    });
    var casas = [];
    damero(E, c, { fuera: function (x, y) { return (x > 1000 && y < 260) || (x > 940 && x < 1140 && y > 460); }, teja: 0.2, danio: 0.16, casas: casas });
    // vecinos y milicianos en una de cada tantas azoteas
    var k = 0, n = 0;
    casas.forEach(function (h) {
      if (h.d < 14 || k++ % 3) return;
      var y = h.yb - h.hf - 4;
      vecino(E, h.x + 10 + E.rnd() * Math.max(1, h.w - 24), y, n, E.rnd(), n % 4 === 0); n++;
      if (h.w > 56) { vecino(E, h.x + h.w - 14, y, n, E.rnd(), n % 4 === 0); n++; }
    });
    humo(E, 116, 372, 8, PIEDRA[1], 0); humo(E, 742, 96, 7, PIEDRA[2], 0.4); humo(E, 484, 96, 6, PIEDRA[1], 0.75); humo(E, 790, 560, 7, PIEDRA[1], 0.2);
    return { calle: { borde: '#8c7046', relleno: '#dcc594', piedra: 80 }, claro: '#cdb98a' };
  }

  var ESCENAS = { reconquista: reconquista, miserere: miserere, defensa: defensa };

  /* ============================================================
   * El pliego: se pinta una vez por resolución de pantalla
   * ============================================================ */
  function pintar(E, c, escena) {
    var capa = document.createElement('canvas'), s = c.canvas.width / W;
    c.lineCap = 'round'; c.lineJoin = 'round';
    GRANDE = E.z.decorado;
    var r = escena(E, c);
    GRANDE = 1;
    E.todas = E.items;
    if (E.z !== LISO) recomponer(E);
    E.g.slots.map(function (sl) { return E.solar(sl); }).forEach(function (sl) {                    // el descampado donde se levanta la torre
      // el mismo centro que el cerco de piedras, y angosto para que la calle no lo muerda
      var z = E.z.tropa, ry = 22 * z;
      if (z > 1 && E.g.waterY != null) ry = Math.min(ry, D.CLIFF_Y - 2 - sl.y);         // sin pisar la barranca
      ovalo(c, sl.x, sl.y, 40 * z, ry, r.claro); ink(c, 1, 'rgba(95,61,29,0.45)');
      ovalo(c, sl.x, sl.y, 33 * z, ry * 17.5 / 22, 'rgba(255,245,210,0.18)');
    });
    calles(c, E, r.calle);
    if (r.despues) r.despues(c);
    // lo que tiene altura va en su propia capa, para apagarlo un poco: así resaltan tropas y torres
    capa.width = c.canvas.width; capa.height = c.canvas.height;
    var x = capa.getContext('2d');
    x.setTransform(s, 0, 0, s, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round';
    E.items.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { x.save(); lupa(x, o); o.f(x); x.restore(); });
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = r.velo || 'rgba(189,157,102,0.24)'; x.fillRect(0, 0, W, H);
    c.drawImage(capa, 0, 0, W, H);
    capa.width = capa.height = 0;                    // libera memoria ya (en iOS es escasa)
    if (r.cielo) { c.fillStyle = r.cielo; c.fillRect(0, 0, W, H); }
    // viñeta de pergamino
    var gr = c.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H);
    gr.addColorStop(0, 'rgba(60,40,15,0)'); gr.addColorStop(1, 'rgba(60,40,15,0.24)');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
  }

  TD.Escenario = {
    // las piezas, para las escenas de los otros actos (js/escenario-acto2.js), que se anotan en `escenas`
    escenas: ESCENAS,
    kit: {
      INK: INK, CAL: CAL, TEJA: TEJA, MADERA: MADERA, ADOBE: ADOBE, PAJA: PAJA, PIEDRA: PIEDRA, BOLSA: BOLSA,
      AZUL: AZUL, PUNZO: PUNZO, HOJA: HOJA, CUERO: CUERO, NEGRO: NEGRO, AGUA: AGUA, HUECO: HUECO,
      traza: traza, ink: ink, fill: fill, poli: poli, caja: caja, raya: raya, ovalo: ovalo, sombra: sombra, palo: palo,
      suelo: suelo, casa: casa, cuadra: cuadra, arbol: arbol, aljibe: aljibe, arco: arco, reja: reja, puerta: puerta,
      cartel: cartel, bandera: bandera, humo: humo, barril: barril, rueda: rueda, carreta: carreta, fogon: fogon,
      pasto: pasto, tuna: tuna, ombu: ombu, rancho: rancho, vaca: vaca, corral: corral
    },
    figuraVecino: figuraVecino,
    // Devuelve el fondo de la batalla, o null si el nivel no tiene escena propia
    crear: function (g) {
      var escena = ESCENAS[g.lvl.escena];
      if (!escena) return null;
      var lienzo = null, escala = 0, chico = null, hecha = null, vivos = [];
      return {
        draw: function (ctx, t) {
          var m = ctx.getTransform(), s = TD.clamp(Math.abs(m.a) || 1, 0.5, 2), i;
          if (!lienzo || Math.abs(s - escala) > 0.001 || chico !== TD.View.compact) {
            escala = s; chico = TD.View.compact;
            lienzo = lienzo || document.createElement('canvas');
            lienzo.width = Math.round(W * s); lienzo.height = Math.round(H * s);
            var c = lienzo.getContext('2d');
            c.setTransform(lienzo.width / W, 0, 0, lienzo.height / H, 0, 0);
            var E = new Escena(g);                       // la misma semilla: siempre sale igual
            pintar(E, c, escena);
            vivos = E.vivos; hecha = E;
          }
          // píxel a píxel: re-escalar una imagen de este tamaño en cada cuadro cuesta caro
          if (Math.abs(m.a - escala) < 0.001) {
            ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.drawImage(lienzo, Math.round(m.e), Math.round(m.f));
            ctx.restore();
          } else ctx.drawImage(lienzo, 0, 0, W, H);
          ctx.save();
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          for (i = 0; i < vivos.length; i++) {
            if (vivos[i].k > 1 || vivos[i].dy) { ctx.save(); lupa(ctx, vivos[i]); vivos[i].f(ctx, t); ctx.restore(); }
            else vivos[i].f(ctx, t);
          }
          ctx.restore();
        },
        // Para lo que js/clima.js dibuja sobre una pieza de la escena (vecinos, fogones): la agranda igual
        acompanar: function (ctx, x, y) {
          var v = {};
          if (!hecha || hecha.z === LISO) return true;
          if (!hecha.acompanar(v, { x: x, y: y })) return false;
          lupa(ctx, v);
          return true;
        }
      };
    }
  };
})();
