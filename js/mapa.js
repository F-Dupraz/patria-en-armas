/* ============================================================
 * mapa.js — el fondo geográfico del mapa de campaña (docs/ESTILO.md, sección 2, «Mapa»).
 * La costa, los ríos, los lagos y la cresta de los Andes son reales (js/mapa-data.js); el
 * relieve, la vegetación y los rótulos se dibujan acá con los tonos planos de la paleta.
 * Todo es fijo: se pinta una vez en un lienzo aparte, a la resolución de la pantalla.
 * El caminito y los nodos los dibuja ui.js encima.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, K = TD.Skin, GEO = TD.MAPA_GEO, M = {};
  TD.Mapa = M;
  var TAU = Math.PI * 2, INK = '#2a1a10';

  // El recuadro del mapa en las coordenadas de la pantalla
  var X = M.X = 30, Y = M.Y = 90, W = M.W = 800, H = M.H = 600;
  var FIJO = [30, 90, 800, 600];

  /* ---------------- proyección ---------------- */
  // No es una proyección de manual: el Litoral y el Plata, donde se pelea casi todo, están
  // agrandados para que entren los nodos. La curva es suave y creciente, así que las formas y
  // el orden de los lugares se conservan.
  var EJE_LON = [[-80, -175], [-73, 40], [-70.7, 135], [-68.85, 248], [-65.2, 392], [-61, 535], [-58.4, 688], [-56.7, 748], [-54, 822], [-48, 960]];
  var EJE_LAT = [[-18, -110], [-23.5, 62], [-26.8, 172], [-31.5, 318], [-32.75, 382], [-34.6, 548], [-36.5, 634], [-39, 704], [-43, 800]];

  // Interpolación cúbica monótona (Fritsch–Carlson)
  function curva(nudos) {
    var n = nudos.length, i, d = [], m = [];
    var sube = nudos[1][0] > nudos[0][0] ? nudos : nudos.slice().reverse();
    for (i = 0; i < n - 1; i++) d.push((sube[i + 1][1] - sube[i][1]) / (sube[i + 1][0] - sube[i][0]));
    m.push(d[0]);
    for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    m.push(d[n - 2]);
    return function (v) {
      var k = 0;
      while (k < n - 2 && v > sube[k + 1][0]) k++;
      var h = sube[k + 1][0] - sube[k][0], t = TD.clamp((v - sube[k][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * sube[k][1] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * sube[k + 1][1] + (t3 - t2) * h * m[k + 1];
    };
  }
  var ejeX = curva(EJE_LON), ejeY = curva(EJE_LAT);
  M.proj = function (lon, lat) { return [ejeX(lon), ejeY(lat)]; };

  // Una lista [lon, lat, …] pasada a puntos de pantalla, partiendo los tramos largos para que
  // la curva de la proyección no se note como quiebres
  function puntos(l) {
    var out = [], i, j;
    for (i = 0; i < l.length - 2; i += 2) {
      var n = Math.max(1, Math.ceil(Math.max(Math.abs(l[i + 2] - l[i]), Math.abs(l[i + 3] - l[i + 1])) / 0.3));
      for (j = 0; j < n; j++) out.push(M.proj(l[i] + (l[i + 2] - l[i]) * j / n, l[i + 1] + (l[i + 3] - l[i + 1]) * j / n));
    }
    out.push(M.proj(l[l.length - 2], l[l.length - 1]));
    return out;
  }

  var TIERRA = GEO.tierra.map(puntos), RIOS = GEO.rios.map(puntos), LAGOS = GEO.lagos.map(puntos);
  var ANDES = GEO.andes.map(puntos);
  M.TIERRA = TIERRA;

  function adentro(p, x, y) {
    var i, j, c = false;
    for (i = 0, j = p.length - 1; i < p.length; j = i++) {
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    }
    return c;
  }
  function distSeg(x, y, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? TD.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L, 0, 1) : 0;
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
  }
  function lejos(lineas, x, y, d) {
    for (var i = 0; i < lineas.length; i++) {
      var l = lineas[i];
      for (var j = 1; j < l.length; j++) if (distSeg(x, y, l[j - 1], l[j]) < d) return false;
    }
    return true;
  }
  M.enTierra = function (x, y) { return TIERRA.some(function (p) { return adentro(p, x, y); }) && !LAGOS.some(function (p) { return adentro(p, x, y); }); };

  /* ---------------- rótulos ---------------- */
  // [texto, x, y, tamaño, clase, giro]. Las clases: ciudad, rio, mar, region, sierra
  var ROTULOS = M.ROTULOS = [
    ['Tucumán', 292, 140, 15, 'ciudad'],
    ['San\nLorenzo', 616, 368, 13, 'ciudad'],
    ['Vuelta de\nObligado', 594, 514, 13, 'ciudad'],
    ['Buenos Aires', 507, 592, 15, 'ciudad'],
    ['Mendoza', 292, 418, 13, 'ciudad'],
    ['Santiago', 86, 464, 13, 'ciudad'],
    ['Río Paraná', 588, 262, 13, 'rio', -1.13],
    ['Río Uruguay', 740, 338, 12, 'rio', -1.2],
    ['Río de la Plata', 748, 578, 12, 'mar', 0.5],
    ['Océano', 772, 650, 14, 'mar'],
    ['Atlántico', 772, 668, 14, 'mar'],
    ['Océano', 72, 600, 14, 'mar'],
    ['Pacífico', 72, 618, 14, 'mar'],
    ['CHILE', 112, 268, 15, 'region', -1.5],
    ['GRAN CHACO', 524, 196, 16, 'region'],
    ['CUYO', 310, 356, 16, 'region'],
    ['LAS PAMPAS', 388, 560, 18, 'region'],
    ['Cordillera de los Andes', 258, 258, 13, 'sierra', -1.32]
  ];
  // Medio ancho y medio alto aproximados de un cartel (para acomodar estrellas y adornos)
  M.medidas = function (r) {
    var lin = r[0].split('\n'), n = Math.max.apply(null, lin.map(function (s) { return s.length; }));
    return [n * r[3] * 0.28 + 6, r[3] * (lin.length + 0.44) / 2];
  };
  M.CARTEL = { x: 736, y: 128, w: 164, h: 54 };
  M.ROSA = { x: 70, y: 150, r: 22 };

  /* Encuadre: qué parte del mapa se ve. En celular se muestra más grande y se recortan los bordes;
   * el título, la rosa y los océanos van pegados al recuadro y se corren con él. Sin argumentos,
   * vuelve al mapa entero. Los nodos y la geografía no se mueven. */
  M.encuadre = function (x, y, w, h) {
    if (x == null) { x = FIJO[0]; y = FIJO[1]; w = FIJO[2]; h = FIJO[3]; }
    if (x === X && y === Y && w === W && h === H) return;
    X = M.X = x; Y = M.Y = y; W = M.W = w; H = M.H = h;
    M.CARTEL.x = X + W - 94; M.CARTEL.y = Y + 38; M.ROSA.x = X + 40; M.ROSA.y = Y + 60;
    ROTULOS.forEach(function (r) {
      if (r[0] === 'Tucumán') { r[2] = Math.max(140, Y + 22); r[1] = Y > 100 ? 285 : 292; }
      else if (r[0] === 'Santiago') r[1] = Math.max(86, X + 40);
      else if (r[0] === 'Atlántico') r[1] = X + W - 58;
      else if (r[0] === 'Pacífico') r[1] = X + 42;
      else if (r[0] === 'Océano') r[1] = r[2] > 620 ? X + W - 58 : X + 42;
    });
    escala = 0;                                            // hay que volver a pintarlo
  };

  function escribir(c, r) {
    var t = r[0], size = r[3], clase = r[4];
    c.save();
    c.translate(r[1], r[2]);
    if (r[5]) c.rotate(r[5]);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (clase === 'ciudad') {
      D.font(c, size, true);
      var lin = t.split('\n'), w = Math.max.apply(null, lin.map(function (s) { return c.measureText(s).width; })) + 12, h = size * (lin.length + 0.44);
      D.rr(c, -w / 2, -h / 2, w, h, 4);
      c.fillStyle = '#ead9ad'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = D.INK;
      lin.forEach(function (s, i) { c.fillText(s, 0, (i - (lin.length - 1) / 2) * size + 1); });
    } else {
      var agua = clase === 'rio' || clase === 'mar';
      D.font(c, size, clase === 'region', clase !== 'region');
      if (clase === 'region' && 'letterSpacing' in c) c.letterSpacing = '2px';
      c.strokeStyle = agua ? '#f6f2e4' : '#ead9ad'; c.lineWidth = clase === 'region' ? 3 : 3.5;
      c.globalAlpha = clase === 'region' ? 0.8 : 1;
      c.strokeText(t, 0, 0);
      c.fillStyle = agua ? '#152850' : D.INK;
      c.fillText(t, 0, 0);
    }
    c.restore();
  }

  /* ---------------- piezas del paisaje ---------------- */
  function camino(c, p, cerrar) {
    var i;
    c.moveTo(p[0][0], p[0][1]);
    for (i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
    if (cerrar) c.closePath();
  }
  function trazo(c, p, color, w) { c.beginPath(); camino(c, p); c.strokeStyle = color; c.lineWidth = w; c.stroke(); }
  function pol(c, a, color, borde) {
    var i;
    c.beginPath(); c.moveTo(a[0], a[1]);
    for (i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
    c.closePath(); c.fillStyle = color; c.fill();
    if (borde) { c.strokeStyle = INK; c.lineWidth = borde; c.stroke(); }
  }

  // Cerro: luz a la izquierda, sombra a la derecha y, si es alto, nieve
  function cerro(c, x, y, w, h, tonos, nieve) {
    var px = x - w * 0.04;
    c.beginPath(); c.ellipse(x + 3, y + 1, w * 0.55, h * 0.14, 0, 0, TAU); c.fillStyle = 'rgba(30,20,10,0.18)'; c.fill();
    pol(c, [x - w / 2, y, px, y - h, x + w / 2, y], tonos[0]);
    pol(c, [px, y - h, x + w / 2, y, x + w * 0.08, y, x + w * 0.02, y - h * 0.45], tonos[1]);
    if (nieve) pol(c, [px, y - h, px + w * 0.2, y - h * 0.6, px + w * 0.06, y - h * 0.66, px - w * 0.03, y - h * 0.54, px - w * 0.2, y - h * 0.62], '#f4f4f0');
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(px, y - h); c.lineTo(x + w / 2, y); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
  }
  var ROCA = ['#b9b2a8', '#8e877d'], SIERRA = ['#a9743d', '#8a5a2b'];

  function arbol(c, x, y, r) {
    c.fillStyle = 'rgba(30,20,10,0.22)'; c.beginPath(); c.ellipse(x + 2, y + 1, r, r * 0.4, 0, 0, TAU); c.fill();
    c.fillStyle = '#6b4a2b'; c.fillRect(x - 1, y - r * 0.7, 2, r * 0.8);
    c.beginPath(); c.arc(x, y - r * 1.3, r, 0, TAU); c.fillStyle = '#4a6e30'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
    c.beginPath(); c.arc(x - r * 0.22, y - r * 1.52, r * 0.62, 0, TAU); c.fillStyle = '#5f8a3a'; c.fill();
  }
  function mata(c, x, y) {
    c.strokeStyle = '#7d9146'; c.lineWidth = 1.3; c.beginPath();
    c.moveTo(x - 2, y); c.lineTo(x - 4, y - 5); c.moveTo(x, y); c.lineTo(x, y - 7); c.moveTo(x + 2, y); c.lineTo(x + 4, y - 5); c.stroke();
  }
  function cardon(c, x, y) {
    function brazos() {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 12); c.moveTo(x, y - 5); c.lineTo(x - 4, y - 6); c.lineTo(x - 4, y - 10);
      c.moveTo(x, y - 7); c.lineTo(x + 4, y - 8); c.lineTo(x + 4, y - 12); c.stroke();
    }
    c.strokeStyle = INK; c.lineWidth = 4.4; brazos();
    c.strokeStyle = '#5f8a3a'; c.lineWidth = 2.4; brazos();
  }
  function piedra(c, x, y) {
    c.beginPath(); c.ellipse(x, y, 3.4, 2.2, 0, 0, TAU); c.fillStyle = '#8e877d'; c.fill();
    c.strokeStyle = '#4f4a44'; c.lineWidth = 1; c.stroke();
  }

  // Velero de época, de perfil
  function velero(c, x, y, s) {
    var i;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = '#f6f2e4'; c.lineWidth = 1.4;
    for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-22 + i * 6, 6 + i * 4); c.quadraticCurveTo(-8 + i * 6, 3 + i * 4, 6 + i * 6, 6 + i * 4); c.stroke(); }
    pol(c, [-18, -5, 17, -5, 11, 4, -13, 4], '#6b4a2b', 1.4);
    c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-6, -5); c.lineTo(-6, -31); c.moveTo(8, -5); c.lineTo(8, -27); c.stroke();
    [[-6, -27, 15, 9], [-6, -16, 17, 9], [8, -23, 12, 8], [8, -13, 13, 7]].forEach(function (v) {
      c.beginPath(); c.moveTo(v[0] - v[2] / 2, v[1]); c.lineTo(v[0] + v[2] / 2, v[1]);
      c.quadraticCurveTo(v[0] + v[2] / 2 + 3, v[1] + v[3] / 2, v[0] + v[2] / 2, v[1] + v[3]); c.lineTo(v[0] - v[2] / 2, v[1] + v[3]);
      c.quadraticCurveTo(v[0] - v[2] / 2 + 3, v[1] + v[3] / 2, v[0] - v[2] / 2, v[1]);
      c.fillStyle = '#f1ecdc'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
    });
    pol(c, [-6, -31, 3, -34, -6, -37], '#cf2b2b', 1);
    c.restore();
  }

  M.velero = velero;                              // también navega en los escenarios (escenario.js)

  function rosa(c) {
    var R = M.ROSA, i;
    c.save(); c.translate(R.x, R.y);
    c.beginPath(); c.arc(0, 0, R.r, 0, TAU); c.fillStyle = '#ead9ad'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(0, 0, R.r - 4, 0, TAU); c.lineWidth = 0.8; c.stroke();
    for (i = 0; i < 4; i++) {                                     // puntas intermedias
      c.save(); c.rotate(Math.PI / 4 + i * Math.PI / 2);
      pol(c, [0, -R.r + 2, 3.5, -3.5, -3.5, -3.5], '#c4a96e', 1);
      c.restore();
    }
    for (i = 0; i < 4; i++) {
      c.save(); c.rotate(i * Math.PI / 2);
      pol(c, [0, -R.r - 9, 0, 0, -6, -6], i ? '#f7dc8a' : '#e85a4f');
      pol(c, [0, -R.r - 9, 6, -6, 0, 0], i ? '#e0ae32' : '#b3142a');
      pol(c, [0, -R.r - 9, 6, -6, 0, 0, -6, -6], 'rgba(0,0,0,0)', 1.2);
      c.restore();
    }
    K.brass(c, 0, 0, 3.6);
    c.restore();
    D.text(c, 'N', R.x, R.y - R.r - 13, 13, D.INK, 'center', true);
  }

  function cartel(c) {
    var k = M.CARTEL, x = k.x - k.w / 2, y = k.y - k.h / 2;
    K.panel(c, x, y, k.w, k.h);
    K.sun(c, x + 25, k.y, 8, 0);
    D.text(c, 'ARGENTINA', k.x + 19, k.y - 1, 16, D.INK, 'center', true);
    D.text(c, '1806 – 1845', k.x + 19, k.y + 16, 12, D.INK2, 'center', false, true);
  }

  /* ---------------- relieve y vegetación ---------------- */
  // Zonas de color, en [lon, lat]. El fondo de todo es el verde de la pampa
  var ZONAS = [
    ['#cdb07a', [-80, -18, -66.6, -18, -67.4, -27, -65.8, -31.5, -64.6, -35, -62.4, -38.6, -62, -43, -80, -43]],       // oeste seco
    ['#a3ac60', [-64.6, -18, -48, -18, -48, -34.5, -57.6, -33.4, -59.2, -31.2, -61.4, -30.2, -63.8, -27.5]],           // Chaco y Litoral
    ['#bd9d66', [-70.5, -18, -64.8, -18, -65.4, -23.5, -66, -27, -68.2, -28.5, -70.5, -27]]                              // puna
  ];
  var SIERRAS = [[-64.75, -31.0], [-64.95, -31.6], [-64.8, -32.2], [-66.0, -27.0], [-66.2, -27.6], [-59.1, -37.4], [-59.7, -37.6], [-62.0, -38.1], [-66.2, -32.9]];

  function zonaEn(x, y) {
    var i, k = -1;
    for (i = 0; i < ZONAS.length; i++) if (adentro(puntos(ZONAS[i][1]), x, y)) k = i;
    return k;
  }

  // ¿Hay lugar para un adorno en (x, y)? Ni nodos, ni rótulos, ni agua, ni ríos
  function libre(x, y, sitios, cresta, aire) {
    var i;
    for (i = 0; i < sitios.length; i++) if (Math.hypot(x - sitios[i][0], y - sitios[i][1] - 6) < (aire || 38)) return false;
    for (i = 0; i < ROTULOS.length; i++) {
      var r = ROTULOS[i], largo = M.medidas(r)[0] * 1.2, giro = r[5] || 0, ux = Math.cos(giro), uy = Math.sin(giro);
      if (distSeg(x, y - 5, [r[1] - ux * largo, r[2] - uy * largo], [r[1] + ux * largo, r[2] + uy * largo]) < M.medidas(r)[1] + 6) return false;
    }
    var k = M.CARTEL;
    if (Math.abs(x - k.x) < k.w / 2 + 10 && Math.abs(y - k.y) < k.h / 2 + 20) return false;
    if (Math.hypot(x - M.ROSA.x, y - M.ROSA.y) < 48) return false;
    if (!M.enTierra(x, y) || !M.enTierra(x - 8, y) || !M.enTierra(x + 8, y) || !M.enTierra(x, y + 5) || !M.enTierra(x, y - 12)) return false;
    return lejos(RIOS, x, y - 5, 9) && lejos(cresta, x, y, 30);
  }

  function paisaje(c) {
    var rnd = TD.rng(1810), i, x, y, cosas = [];
    var sitios = TD.LEVELS.map(function (l) { return l.mapPos; }).concat([TD.Endless.LEVEL.mapPos]);

    // cordillera: una fila sobre la cresta y otra más baja a cada lado
    ANDES.forEach(function (l) {
      var resto = 0, j;
      for (j = 1; j < l.length; j++) {
        var a = l[j - 1], b = l[j], largo = Math.hypot(b[0] - a[0], b[1] - a[1]), d;
        for (d = resto; d < largo; d += 11) {
          var t = d / largo, cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t;
          cosas.push({ y: cy + 8, f: cerro, a: [cx + (rnd() - 0.5) * 8, cy + 8, 24 + rnd() * 10, 20 + rnd() * 11, ROCA, true] });
          if (rnd() < 0.55) cosas.push({ y: cy + 14, f: cerro, a: [cx + 17 + rnd() * 6, cy + 14, 16 + rnd() * 7, 11 + rnd() * 6, ROCA, false] });
          if (rnd() < 0.4) cosas.push({ y: cy + 4, f: cerro, a: [cx - 17 - rnd() * 6, cy + 4, 15 + rnd() * 6, 10 + rnd() * 5, ROCA, false] });
        }
        resto = d - largo;
      }
    });
    cosas = cosas.filter(function (o) {
      return sitios.every(function (s) { return Math.hypot(o.a[0] - s[0], o.a[1] - o.a[3] * 0.4 - s[1]) > 24; });
    });

    SIERRAS.forEach(function (s) {
      var p = M.proj(s[0], s[1]);
      [[0, 0, 22, 14], [-12, 5, 15, 9], [12, 6, 16, 10]].forEach(function (o) {
        if (libre(p[0] + o[0], p[1] + o[1], sitios, [], 62)) cosas.push({ y: p[1] + o[1], f: cerro, a: [p[0] + o[0], p[1] + o[1], o[2], o[3], SIERRA, false] });
      });
    });

    // vegetación: según la zona, sobre una grilla corrida al azar
    for (y = Y + 16; y < Y + H - 4; y += 23) {
      for (x = X + 8; x < X + W - 6; x += 25) {
        var px = x + (rnd() - 0.5) * 18, py = y + (rnd() - 0.5) * 16, azar = rnd(), tam = rnd();
        if (!libre(px, py, sitios, ANDES)) continue;
        var z = zonaEn(px, py);
        if (z === 1) {
          if (azar < 0.62) cosas.push({ y: py, f: arbol, a: [px, py, 4.5 + tam * 2.5] });
          else if (azar < 0.8) cosas.push({ y: py, f: mata, a: [px, py] });
        } else if (z === 0 || z === 2) {
          if (py < 340 && azar < 0.2) cosas.push({ y: py, f: cardon, a: [px, py] });
          else if (azar < 0.42) cosas.push({ y: py, f: piedra, a: [px, py] });
          else if (azar < 0.56) cosas.push({ y: py, f: mata, a: [px, py] });
        } else {
          if (azar < 0.06) cosas.push({ y: py, f: arbol, a: [px, py, 6 + tam * 2] });   // un ombú suelto
          else if (azar < 0.6) cosas.push({ y: py, f: mata, a: [px, py] });
        }
      }
    }

    cosas.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.f.apply(null, [c].concat(o.a)); });
  }

  /* ---------------- el pliego entero ---------------- */
  function pintar(c) {
    var i;
    c.save();
    D.rr(c, X, Y, W, H, 12); c.clip();
    c.lineJoin = 'round'; c.lineCap = 'round';

    // mar, con las líneas de costa concéntricas de los mapas grabados
    c.fillStyle = '#8fb3b4'; c.fillRect(X, Y, W, H);
    [[26, '#7fa7ad'], [17, '#6d9ca8'], [9, '#5d8fa0']].forEach(function (a) {
      TIERRA.forEach(function (p) {
        c.beginPath(); camino(c, p, true);
        c.strokeStyle = a[1]; c.lineWidth = a[0]; c.stroke();
        c.strokeStyle = '#8fb3b4'; c.lineWidth = a[0] - 2.4; c.stroke();
      });
    });

    // tierra y zonas
    c.save();
    c.beginPath(); TIERRA.forEach(function (p) { camino(c, p, true); }); c.clip();
    c.fillStyle = '#b9be74'; c.fillRect(X, Y, W, H);
    ZONAS.forEach(function (z) { c.beginPath(); camino(c, puntos(z[1]), true); c.fillStyle = z[0]; c.fill(); });
    ANDES.forEach(function (l) { trazo(c, l, '#bd9d66', 58); });
    ANDES.forEach(function (l) { trazo(c, l, '#9d968c', 30); });
    c.restore();

    TIERRA.forEach(function (p) { c.beginPath(); camino(c, p, true); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); });
    LAGOS.forEach(function (p) { c.beginPath(); camino(c, p, true); c.fillStyle = '#8fb3b4'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke(); });

    // ríos: primero todos los bordes y después el agua, así las juntas quedan limpias.
    // El Paraná y el Uruguay son los anchos
    var ancho = RIOS.map(function (r) {
      var a = r[0], b = r[r.length - 1], x = (a[0] + b[0]) / 2;
      return x > 520 && Math.max(a[1], b[1]) < 600 ? 4.6 : 2.4;
    });
    for (i = 0; i < RIOS.length; i++) trazo(c, RIOS[i], INK, ancho[i] + 2);
    for (i = 0; i < RIOS.length; i++) trazo(c, RIOS[i], '#74acdf', ancho[i]);

    paisaje(c);

    ROTULOS.forEach(function (r) { escribir(c, r); });
    velero(c, X + W - 32, 624, 0.9);
    rosa(c);
    c.restore();

    // marco de madera con remaches
    D.rr(c, X, Y, W, H, 12); c.strokeStyle = INK; c.lineWidth = 9; c.stroke();
    c.strokeStyle = '#6b4a2b'; c.lineWidth = 5; c.stroke();
    D.rr(c, X - 0.8, Y - 0.8, W, H, 12); c.strokeStyle = '#8a6238'; c.lineWidth = 1.6; c.stroke();
    [[X + 4, Y + 4], [X + W - 4, Y + 4], [X + 4, Y + H - 4], [X + W - 4, Y + H - 4]].forEach(function (p) { K.brass(c, p[0], p[1], 4.5); });

    cartel(c);
  }

  // El lienzo se pinta a la escala exacta de la pantalla y se pega píxel a píxel: re-escalar una
  // imagen de este tamaño en cada cuadro cuesta varios milisegundos en el celular.
  var MARGEN = 8, lienzo = null, escala = 0;
  M.draw = function (ctx) {
    var t = ctx.getTransform(), s = t.a || 1;
    if (!lienzo || Math.abs(s - escala) > 0.001) {
      escala = s;
      lienzo = lienzo || document.createElement('canvas');
      lienzo.width = Math.ceil((W + MARGEN * 2) * s); lienzo.height = Math.ceil((H + MARGEN * 2) * s);
      var c = lienzo.getContext('2d');
      c.setTransform(s, 0, 0, s, (MARGEN - X) * s, (MARGEN - Y) * s);
      pintar(c);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lienzo, Math.round(t.e + (X - MARGEN) * s), Math.round(t.f + (Y - MARGEN) * s));
    ctx.restore();
  };
})();
