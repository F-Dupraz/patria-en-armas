/* ============================================================
 * skin.js — el aspecto de los menús y del HUD (docs/ESTILO.md, sección 2, «Botones y paneles»).
 * Mismo idioma que los personajes ilustrados: contorno de tinta, tres tonos planos (luz, base,
 * sombra) con la luz arriba a la izquierda, sin degradados, y detalles de uniforme (galón y
 * botones de bronce). Todo por código: se ve nítido a cualquier tamaño.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, S = {};
  TD.Skin = S;
  var TAU = Math.PI * 2;

  var INK = '#2a1a10', SOMBRA = 'rgba(30,20,10,0.3)';
  // [luz, base, sombra]
  var T = S.T = {
    parch: ['#f6f2e4', '#ead9ad', '#c4a96e'],
    hoja: ['#f6f2e4', '#ead9ad', '#d8c28c'],
    off: ['#d8c28c', '#d8c28c', '#c4a96e'],
    azul: ['#35569b', '#1f3a6e', '#152850'],
    azulHov: ['#3d63a8', '#35569b', '#1a305a'],
    celeste: ['#9cc6ea', '#74acdf', '#5285b8'],
    punzo: ['#d43a4a', '#b3142a', '#800d20'],
    punzoHov: ['#e85a4f', '#d43a4a', '#800d20'],
    madera: ['#8a6238', '#6b4a2b', '#4a3320'],
    cuero: ['#4a3626', '#2a1c12', '#1a1008'],
    oro: ['#f7dc8a', '#e0ae32', '#8a6412'],
    acero: ['#f2f2f6', '#d9d9de', '#9a9a9e'],
    verde: ['#457852', '#2f5a3a', '#1f3d28']
  };

  function disc(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ink(ctx, w, color) { ctx.strokeStyle = color || INK; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function fill(ctx, color) { ctx.fillStyle = color; ctx.fill(); }
  function poly(ctx, p) {
    var i;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
  }

  // Cara de tres tonos: filo de luz arriba a la izquierda, canto de sombra abajo a la derecha
  function face(ctx, x, y, w, h, r, t, lip) {
    D.rr(ctx, x, y, w, h, r); fill(ctx, t[2]);
    D.rr(ctx, x, y, w - 2, h - lip, r); fill(ctx, t[0]);
    D.rr(ctx, x + 2, y + 2.5, w - 4, h - lip - 2.5, Math.max(1, r - 2)); fill(ctx, t[1]);
  }

  // Botón de bronce, como los de una casaca (también son los remaches de los marcos)
  S.brass = function (ctx, x, y, r) {
    disc(ctx, x, y, r); fill(ctx, T.oro[2]);
    disc(ctx, x - r * 0.18, y - r * 0.18, r * 0.76); fill(ctx, T.oro[1]);
    disc(ctx, x - r * 0.32, y - r * 0.32, r * 0.3); fill(ctx, T.oro[0]);
    disc(ctx, x, y, r); ink(ctx, Math.max(1, r * 0.3));
  };

  /* ---------------- botones ---------------- */
  // o: primary (casaca azul), danger (punzó), disabled, active (elegido: celeste con filo de oro)
  function tones(hov, o) {
    if (o.disabled) return T.off;
    if (o.active) return T.celeste;
    if (o.primary) return hov ? T.azulHov : T.azul;
    if (o.danger) return hov ? T.punzoHov : T.punzo;
    return hov ? [T.parch[0], T.parch[0], T.parch[2]] : T.parch;
  }
  // ¿El botón es oscuro? Entonces lo que va encima se escribe en blanco con contorno
  S.dark = function (o) { return !!o && !o.disabled && !o.active && !!(o.primary || o.danger); };
  // Los botones anchos de casaca llevan un botón de bronce en cada punta
  S.studs = function (w, h, o) { return S.dark(o) && w >= 170 && h >= 34; };

  S.button = function (ctx, x, y, w, h, hov, o) {
    o = o || {};
    var r = Math.min(10, h * 0.28), lip = TD.clamp(h * 0.12, 3, 6), dy = hov && !o.disabled ? -1 : 0;
    D.rr(ctx, x + 2, y + 4, w, h, r); fill(ctx, SOMBRA);
    y += dy;
    face(ctx, x, y, w, h, r, tones(hov, o), lip);
    D.rr(ctx, x, y, w, h, r); ink(ctx, o.disabled ? 1.8 : 2.4, o.disabled ? D.INK2 : INK);
    if (S.dark(o) && h >= 44 && w >= 60) {                   // galón
      D.rr(ctx, x + 4.5, y + 4.5, w - 10, h - lip - 8, Math.max(2, r - 3)); ink(ctx, 1.2, T.oro[1]);
    }
    if (o.active) { D.rr(ctx, x - 2.5, y - 2.5, w + 5, h + 5, r + 2.5); ink(ctx, 4.5); ink(ctx, 2, T.oro[1]); }
    if (S.studs(w, h, o)) { S.brass(ctx, x + 16, y + (h - lip) / 2, 4.5); S.brass(ctx, x + w - 16, y + (h - lip) / 2, 4.5); }
  };

  /* ---------------- texto ---------------- */
  // Una línea que se achica hasta entrar en maxW. light: blanco con contorno de tinta
  S.label = function (ctx, s, x, y, maxW, size, color, align, light, italic) {
    D.font(ctx, size, true, italic);
    while (size > 9 && ctx.measureText(s).width > maxW) { size -= 1; D.font(ctx, size, true, italic); }
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic';
    if (light) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2.6, size * 0.2); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); }
    ctx.fillStyle = light ? (color || D.BLANCO) : (color || D.INK);
    ctx.fillText(s, x, y);
  };

  /* ---------------- paneles ---------------- */
  // Pliego de pergamino en marco de madera. o: sel (marco de oro), frame (marco de otro tono),
  // f (ancho del marco), alpha
  S.panel = function (ctx, x, y, w, h, o) {
    o = o || {};
    var f = o.f || (Math.min(w, h) < 90 ? 4 : 7);
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    D.rr(ctx, x + 3, y + 5, w, h, 12); fill(ctx, 'rgba(30,20,10,0.35)');
    face(ctx, x, y, w, h, 12, o.frame || (o.sel ? T.oro : T.madera), 3);
    D.rr(ctx, x, y, w, h, 12); ink(ctx, 2.6);
    face(ctx, x + f, y + f, w - f * 2, h - f * 2, 7, T.hoja, 3);
    D.rr(ctx, x + f, y + f, w - f * 2, h - f * 2, 7); ink(ctx, 1.6);
    if (f >= 7) [[x + 6.5, y + 6.5], [x + w - 6.5, y + 6.5], [x + 6.5, y + h - 6.5], [x + w - 6.5, y + h - 6.5]].forEach(function (p) { S.brass(ctx, p[0], p[1], 3.6); });
    ctx.restore();
  };

  // Tarjeta apagada: plana, sin marco ni sombra (lo que todavía no se ganó)
  S.ghost = function (ctx, x, y, w, h) {
    face(ctx, x, y, w, h, 10, T.off, 2);
    D.rr(ctx, x, y, w, h, 10); ink(ctx, 1.6, D.INK2);
  };

  // Globito punzó con la cantidad de cosas sin mirar
  S.badge = function (ctx, x, y, n) {
    disc(ctx, x + 1, y + 2, 11); fill(ctx, SOMBRA);
    disc(ctx, x, y, 11); fill(ctx, T.punzo[2]);
    disc(ctx, x - 0.9, y - 1, 9.4); fill(ctx, T.punzo[1]);
    ctx.beginPath(); ctx.arc(x, y, 7.8, 3.4, 4.9); ink(ctx, 1.8, T.punzo[0]);
    disc(ctx, x, y, 11); ink(ctx, 2);
    S.label(ctx, String(n), x, y + 4.5, 18, 12, D.BLANCO, 'center', true);
  };

  // Placa oscura para lo que flota sobre el mapa (tarjeta del héroe, jefe, ayudas)
  S.plaque = function (ctx, x, y, w, h, t, rim) {
    var r = Math.min(10, h * 0.3);
    D.rr(ctx, x + 2, y + 4, w, h, r); fill(ctx, SOMBRA);
    face(ctx, x, y, w, h, r, t || T.cuero, 3);
    D.rr(ctx, x, y, w, h, r); ink(ctx, 2.4);
    D.rr(ctx, x + 3.5, y + 3.5, w - 8, h - 9, Math.max(2, r - 3)); ink(ctx, 1, rim || T.oro[2]);
  };

  // Barra de madera del HUD; edge: -1 el filo de bronce arriba, 1 abajo
  S.woodBar = function (ctx, x, y, w, h, edge) {
    var i, n = Math.max(1, Math.round(h / 34)), ph = h / n;
    ctx.fillStyle = T.madera[2]; ctx.fillRect(x, y, w, h);
    for (i = 0; i < n; i++) {                                // tablones
      ctx.fillStyle = T.madera[1]; ctx.fillRect(x, y + i * ph + 2, w, ph - 5);
      ctx.fillStyle = T.madera[0]; ctx.fillRect(x, y + i * ph + 2, w, 1.5);
      ctx.fillStyle = INK; ctx.fillRect(x, y + (i + 1) * ph - 1.2, w, 1.2);
    }
    if (!edge) return;
    var ey = edge > 0 ? y + h - 5 : y;
    ctx.fillStyle = INK; ctx.fillRect(x, ey, w, 5);
    ctx.fillStyle = T.oro[1]; ctx.fillRect(x, ey + 1.5, w, 2);
    ctx.fillStyle = T.oro[0]; ctx.fillRect(x, ey + 1.5, w, 0.8);
  };

  // Barra de vida / experiencia
  S.bar = function (ctx, x, y, w, h, frac, color, track) {
    var r = h / 2;
    D.rr(ctx, x, y, w, h, r); fill(ctx, track || T.cuero[2]);
    frac = TD.clamp(frac, 0, 1);
    if (frac > 0) {
      D.rr(ctx, x, y, Math.max(h, w * frac), h, r); fill(ctx, color);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + r, y + 1.5, Math.max(0, w * frac - h), Math.max(1, h * 0.22));
    }
    D.rr(ctx, x, y, w, h, r); ink(ctx, 1.6);
  };

  // Etiqueta chica de color (actos, teclas, «¡Nueva!»)
  S.chip = function (ctx, x, y, w, h, t) {
    face(ctx, x, y, w, h, Math.min(6, h / 3), t, 2);
    D.rr(ctx, x, y, w, h, Math.min(6, h / 3)); ink(ctx, 1.4);
  };

  /* ---------------- cintas y títulos ---------------- */
  // Cinta centrada en (cx, cy): puntas en cola de golondrina por detrás y galón de oro
  S.ribbon = function (ctx, cx, cy, w, h, t) {
    t = t || T.azul;
    var x = cx - w / 2, y = cy - h / 2, tail = Math.min(34, h * 0.75), drop = h * 0.24, fold = h * 0.45, sg;
    D.rr(ctx, x + 2, y + 5, w, h, 5); fill(ctx, SOMBRA);
    for (sg = -1; sg <= 1; sg += 2) {
      var ex = cx + sg * (w / 2), ix = ex - sg * fold, ox = ex + sg * tail;
      poly(ctx, [ix, y + drop, ox, y + drop, ox - sg * tail * 0.45, y + drop + h / 2, ox, y + drop + h, ix, y + drop + h]);
      fill(ctx, t[2]); ink(ctx, 2);
      poly(ctx, [ix, y + h, ex, y + h, ix, y + drop + h]);       // el pliegue
      fill(ctx, INK);
    }
    face(ctx, x, y, w, h, 5, t, 4);
    D.rr(ctx, x, y, w, h, 5); ink(ctx, 2.4);
    ctx.fillStyle = T.oro[1]; ctx.fillRect(x + 4, y + 3.5, w - 8, 1.6);
    if (h >= 56) ctx.fillRect(x + 4, y + h - 8.5, w - 8, 1.4);      // en las chicas parecería un subrayado
  };

  // Título sobre cinta. Devuelve el ancho de la cinta (sin las puntas)
  S.title = function (ctx, s, cx, cy, size, t, maxW, color) {
    D.font(ctx, size, true);
    var w = Math.min(maxW || 1e4, ctx.measureText(s).width + size * 1.7);
    S.ribbon(ctx, cx, cy, w, size * 1.6, t);
    S.label(ctx, s, cx, cy + size * 0.32, w - size * 0.8, size, color, 'center', true);
    return w;
  };

  /* ---------------- insignias ---------------- */
  S.star = function (ctx, x, y, r, filled) {
    var i, p = [];
    for (i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.5;
      p.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    poly(ctx, p); ink(ctx, Math.max(2, r * 0.3));
    fill(ctx, filled ? T.oro[1] : '#c4a96e');
    ctx.save(); ctx.clip();
    ctx.fillStyle = filled ? T.oro[2] : '#d8c28c';
    poly(ctx, [x + r, y - r * 0.5, x + r, y + r, x - r * 0.8, y + r]); ctx.fill();
    if (filled) { ctx.fillStyle = T.oro[0]; disc(ctx, x - r * 0.18, y - r * 0.24, r * 0.24); ctx.fill(); }
    ctx.restore();
  };

  S.coin = function (ctx, x, y, r) {
    disc(ctx, x, y, r); fill(ctx, T.oro[2]);
    disc(ctx, x - r * 0.14, y - r * 0.14, r * 0.82); fill(ctx, T.oro[1]);
    disc(ctx, x, y, r * 0.5); ink(ctx, Math.max(1, r / 6), T.oro[2]);
    ctx.beginPath(); ctx.arc(x, y, r * 0.66, 3.4, 4.6); ink(ctx, Math.max(1, r / 5), T.oro[0]);
    disc(ctx, x, y, r); ink(ctx, Math.max(1.2, r / 5));
  };

  S.heart = function (ctx, x, y, s) {
    function path(k, dx, dy) {
      var u = s * k, a = x + dx, b = y + dy;
      ctx.beginPath();
      ctx.moveTo(a, b + u * 0.9);
      ctx.bezierCurveTo(a - u * 1.3, b - u * 0.1, a - u * 0.6, b - u * 1.1, a, b - u * 0.35);
      ctx.bezierCurveTo(a + u * 0.6, b - u * 1.1, a + u * 1.3, b - u * 0.1, a, b + u * 0.9);
      ctx.closePath();
    }
    path(1, 0, 0); ink(ctx, Math.max(2.4, s * 0.3)); fill(ctx, T.punzo[2]);
    path(0.8, -s * 0.08, -s * 0.08); fill(ctx, T.punzo[1]);
    disc(ctx, x - s * 0.45, y - s * 0.3, s * 0.18); fill(ctx, T.punzo[0]);
  };

  // Disco con aro (retratos y marcadores)
  S.medallion = function (ctx, x, y, r, t, rim) {
    disc(ctx, x + 2, y + 3, r + 3); fill(ctx, SOMBRA);
    disc(ctx, x, y, r + 3); fill(ctx, (rim || T.oro)[2]);
    disc(ctx, x - 0.8, y - 0.8, r + 1.6); fill(ctx, (rim || T.oro)[1]);
    disc(ctx, x, y, r + 3); ink(ctx, 2.2);
    disc(ctx, x, y, r - 1); fill(ctx, t[1]);
    ctx.beginPath(); ctx.arc(x, y, r - 3, 2.7, 5.2); ink(ctx, 2.5, t[0]);
    disc(ctx, x, y, r - 1); ink(ctx, 1.4);
  };

  // Sol de Mayo, sin cara (ningún objeto lleva). t: segundos (los rayos giran despacio)
  S.sun = function (ctx, x, y, r, t) {
    var i;
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate((t || 0) * 0.08);
    for (i = 0; i < 16; i++) {
      ctx.rotate(TAU / 16);
      ctx.beginPath();
      if (i % 2 === 0) { ctx.moveTo(-r * 0.2, -r * 0.9); ctx.lineTo(0, -r * 1.75); ctx.lineTo(r * 0.2, -r * 0.9); }
      else {
        ctx.moveTo(-r * 0.16, -r * 0.9);
        ctx.quadraticCurveTo(r * 0.3, -r * 1.2, -r * 0.05, -r * 1.42);
        ctx.quadraticCurveTo(r * 0.45, -r * 1.3, r * 0.16, -r * 0.9);
      }
      ctx.closePath(); fill(ctx, i % 2 === 0 ? T.oro[1] : T.oro[0]); ink(ctx, Math.max(1.2, r / 16));
    }
    ctx.restore();
    disc(ctx, 0, 0, r); fill(ctx, T.oro[2]);
    disc(ctx, -r * 0.08, -r * 0.08, r * 0.88); fill(ctx, T.oro[1]);
    disc(ctx, -r * 0.34, -r * 0.4, r * 0.24); fill(ctx, T.oro[0]);
    disc(ctx, 0, 0, r); ink(ctx, Math.max(1.6, r / 12));
    ctx.restore();
  };

  /* Sable corvo de pie, punta arriba, centrado en el cruce (unas 46 u de alto). El mismo trazo
     que el ícono de la aplicación (scripts/export-icons.js): si cambia uno, cambia el otro. */
  S.corvo = function (ctx) {
    function hoja() { ctx.beginPath(); ctx.moveTo(-2.8, 6); ctx.quadraticCurveTo(-6.5, -11, 6, -25); ctx.quadraticCurveTo(2.4, -10, 2.8, 6); ctx.closePath(); }
    hoja(); fill(ctx, T.acero[1]);
    ctx.beginPath(); ctx.moveTo(2.8, 6); ctx.quadraticCurveTo(2.4, -10, 6, -25); ctx.quadraticCurveTo(0, -10, 0.4, 6); ctx.closePath(); fill(ctx, T.acero[2]);
    ctx.beginPath(); ctx.moveTo(-1.4, 3); ctx.quadraticCurveTo(-3.4, -10, 2.4, -19); ink(ctx, 1.2, T.acero[0]);
    hoja(); ink(ctx, 1.6);
    D.rr(ctx, -2.2, 7, 4.4, 10, 1.5); fill(ctx, T.madera[1]);
    ctx.fillStyle = T.madera[0]; ctx.fillRect(-1.6, 8, 1.3, 8);
    D.rr(ctx, -2.2, 7, 4.4, 10, 1.5); ink(ctx, 1.4);
    ctx.beginPath(); ctx.moveTo(-5.5, 8); ctx.quadraticCurveTo(-10, 16, -1.5, 18.6); ink(ctx, 4.6); ink(ctx, 2.2, T.oro[1]);
    D.rr(ctx, -7, 5, 14, 3.6, 1.6); fill(ctx, T.oro[1]); ink(ctx, 1.3);
    disc(ctx, 0, 19, 2.8); fill(ctx, T.oro[1]); ink(ctx, 1.3);
    disc(ctx, -0.8, 18.2, 1); fill(ctx, T.oro[0]);
  };

  /* ---------------- íconos (grilla de 24 × 24, centrados) ---------------- */
  function at(ctx, x, y, s, draw) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); draw(); ctx.restore(); }

  function sabre(ctx) {                                       // punta arriba a la derecha
    ctx.beginPath(); ctx.moveTo(-8, 7); ctx.quadraticCurveTo(3, 3, 9, -11); ctx.quadraticCurveTo(7.5, 3, -5.5, 10); ctx.closePath();
    ink(ctx, 2); fill(ctx, T.acero[1]);
    ctx.beginPath(); ctx.moveTo(-5.5, 7); ctx.quadraticCurveTo(3, 3, 7.5, -7); ink(ctx, 0.9, T.acero[0]);
    ctx.beginPath(); ctx.moveTo(-9.5, 4.5); ctx.lineTo(-4, 11); ink(ctx, 4); ink(ctx, 2, T.oro[1]);
    ctx.beginPath(); ctx.moveTo(-7, 8.5); ctx.lineTo(-10, 11); ink(ctx, 4.4); ink(ctx, 2.4, T.madera[0]);
    disc(ctx, -10.5, 11.5, 1.8); fill(ctx, T.oro[1]); ink(ctx, 1);
  }

  var TOWER = {
    granaderos: function (ctx) { sabre(ctx); ctx.scale(-1, 1); sabre(ctx); },
    artilleria: function (ctx) {
      poly(ctx, [-9, -1.5, 8.5, -10, 11.5, -4, -4, 4.5]); ink(ctx, 2.6); fill(ctx, T.oro[2]);
      poly(ctx, [-8, -1.6, 8.6, -9.4, 9.8, -7, -7, 1.2]); fill(ctx, T.oro[1]);
      poly(ctx, [7.5, -11, 10.5, -12.3, 14, -5, 11, -3.6]); ink(ctx, 2.2); fill(ctx, T.oro[1]);
      disc(ctx, -2.5, 5, 7); ink(ctx, 2); fill(ctx, T.madera[1]);
      disc(ctx, -2.5, 5, 4.6); fill(ctx, T.cuero[1]);
      var i;
      for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-2.5, 5); ctx.lineTo(-2.5 + Math.cos(i * TAU / 6) * 5.4, 5 + Math.sin(i * TAU / 6) * 5.4); ink(ctx, 1.6, T.madera[0]); }
      disc(ctx, -2.5, 5, 2); fill(ctx, T.oro[1]); ink(ctx, 1);
    },
    tiradores: function (ctx) {
      ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(13, -11.5); ink(ctx, 3.4); ink(ctx, 1.4, T.acero[0]);       // bayoneta
      ctx.beginPath(); ctx.moveTo(-3, 0.5); ctx.lineTo(8.5, -8); ink(ctx, 4.6); ink(ctx, 2.4, T.acero[2]);       // cañón
      poly(ctx, [-12.5, 6.5, -5, 0, 3, -4.5, 4.5, -2.5, -3, 3.5, -7, 11]); ink(ctx, 2.4); fill(ctx, T.madera[1]);
      ctx.beginPath(); ctx.moveTo(-10, 6.5); ctx.lineTo(-4.5, 1.8); ink(ctx, 1.4, T.madera[0]);
      disc(ctx, -1.5, -0.5, 1.6); fill(ctx, T.oro[1]); ink(ctx, 0.9);
    },
    gauchos: function (ctx) {
      var balls = [[-8.5, -7], [9.5, -4.5], [-0.5, 9.5]];
      balls.forEach(function (b) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(b[0] * 0.2 - b[1] * 0.3, b[1] * 0.2 + b[0] * 0.3, b[0], b[1]); ink(ctx, 3); ink(ctx, 1.2, '#a9743d'); });
      balls.forEach(function (b) {
        disc(ctx, b[0], b[1], 4); ink(ctx, 2); fill(ctx, '#5f3d1d');
        disc(ctx, b[0] - 0.6, b[1] - 0.6, 3); fill(ctx, '#8a5a2b');
        disc(ctx, b[0] - 1.4, b[1] - 1.4, 1.1); fill(ctx, '#a9743d');
      });
      disc(ctx, 0, 0, 2); fill(ctx, '#a9743d'); ink(ctx, 1.2);
    }
  };
  S.towerIcon = function (ctx, key, x, y, s) { at(ctx, x, y, s, function () { (TOWER[key] || TOWER.gauchos)(ctx); }); };

  S.pauseIcon = function (ctx, x, y) {
    [-6.5, 1.5].forEach(function (dx) {
      D.rr(ctx, x + dx, y - 8, 5, 16, 1.5); fill(ctx, T.azul[1]); ink(ctx, 1.8);
      ctx.fillStyle = T.azul[0]; ctx.fillRect(x + dx + 1, y - 7, 1.4, 13);
    });
  };

  function cross(ctx, x, y, r) {                              // «apagado»
    ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ink(ctx, 4.4); ink(ctx, 2.2, T.punzo[0]);
  }

  S.soundIcon = function (ctx, x, y, on) {
    poly(ctx, [x - 10, y - 3.5, x - 6, y - 3.5, x - 0.5, y - 9, x - 0.5, y + 9, x - 6, y + 3.5, x - 10, y + 3.5]);
    ink(ctx, 2.2); fill(ctx, T.oro[1]);
    if (!on) { cross(ctx, x + 7, y, 3.6); return; }
    ctx.beginPath(); ctx.arc(x + 1, y, 4.5, -0.85, 0.85); ink(ctx, 2);
    ctx.beginPath(); ctx.arc(x + 1, y, 9, -0.85, 0.85); ink(ctx, 2);
  };

  S.musicIcon = function (ctx, x, y, on) {
    ctx.beginPath(); ctx.moveTo(x - 0.5, y + 5); ctx.lineTo(x - 0.5, y - 8.5); ctx.quadraticCurveTo(x + 8, y - 7, x + 7, y - 0.5);
    ink(ctx, 2.6);
    ctx.beginPath(); ctx.ellipse(x - 4.5, y + 6, 5, 3.8, -0.4, 0, TAU); ink(ctx, 2); fill(ctx, T.oro[1]);
    if (!on) cross(ctx, x + 6, y + 6, 3.4);
  };

  S.hammerIcon = function (ctx, x, y) {
    at(ctx, x, y, 1, function () {
      ctx.rotate(-0.62);
      D.rr(ctx, -3, -5, 6, 24, 2.5); ink(ctx, 2.4); fill(ctx, T.madera[1]);
      ctx.fillStyle = T.madera[0]; ctx.fillRect(-2, -3, 1.8, 20);
      D.rr(ctx, -13, -14, 26, 11, 3); ink(ctx, 2.4); fill(ctx, T.acero[2]);
      D.rr(ctx, -12, -13, 23, 6, 2); fill(ctx, T.acero[1]);
      ctx.fillStyle = T.acero[0]; ctx.fillRect(-10, -12, 14, 1.8);
    });
  };

  S.padlock = function (ctx, x, y) {
    ctx.beginPath(); ctx.moveTo(x - 4.5, y + 1); ctx.lineTo(x - 4.5, y - 3); ctx.arc(x, y - 3, 4.5, Math.PI, 0); ctx.lineTo(x + 4.5, y + 1);
    ink(ctx, 4); ink(ctx, 2, T.acero[2]);
    D.rr(ctx, x - 7.5, y, 15, 11, 2.5); fill(ctx, T.oro[2]);
    D.rr(ctx, x - 7, y + 0.5, 12, 8, 2); fill(ctx, T.oro[1]);
    D.rr(ctx, x - 7.5, y, 15, 11, 2.5); ink(ctx, 1.6);
    disc(ctx, x, y + 4.6, 1.8); fill(ctx, INK);
    ctx.fillRect(x - 0.8, y + 5, 1.6, 3.5);
  };

  /* ---------------- fondos ---------------- */
  // Fondo de las pantallas: pergamino plano, rayos de sol y marco de madera con remaches.
  // El marco entra en el margen que ui.js deja libre (ver frameInset).
  S.backdrop = function (ctx, w, h) {
    var i, cx = w / 2, cy = -h * 0.1, R = w + h, k = h / 720, m = 14 * k;
    ctx.fillStyle = '#ead9ad'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(216,194,140,0.45)';
    ctx.beginPath();
    for (i = 0; i < 9; i++) {
      var a = 0.12 + i * 0.34;
      ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.lineTo(cx + Math.cos(a + 0.17) * R, cy + Math.sin(a + 0.17) * R);
    }
    ctx.fill();
    S.frame(ctx, w, h, m);
  };

  S.frame = function (ctx, w, h, m) {
    ctx.fillStyle = T.madera[1];
    ctx.fillRect(0, 0, w, m); ctx.fillRect(0, h - m, w, m); ctx.fillRect(0, 0, m, h); ctx.fillRect(w - m, 0, m, h);
    ctx.fillStyle = T.madera[0]; ctx.fillRect(0, 0, w, m * 0.25); ctx.fillRect(0, 0, m * 0.25, h);
    ctx.fillStyle = T.madera[2]; ctx.fillRect(0, h - m * 0.3, w, m * 0.3); ctx.fillRect(w - m * 0.3, 0, m * 0.3, h);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(m, m, w - m * 2, h - m * 2);
    ctx.strokeStyle = 'rgba(138,100,18,0.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(m + 5, m + 5, w - m * 2 - 10, h - m * 2 - 10);
    [[m / 2, m / 2], [w - m / 2, m / 2], [m / 2, h - m / 2], [w - m / 2, h - m / 2]].forEach(function (p) { S.brass(ctx, p[0], p[1], m * 0.34); });
  };

  // Paisaje de la pantalla de inicio: lomas, campo y camino. gy: la línea donde se paran
  S.field = function (ctx, w, h, gy) {
    var k = h / 720;
    function hill(color, base, amp, n, phase) {
      var i, step = w / n;
      ctx.beginPath(); ctx.moveTo(0, h);
      ctx.lineTo(0, base);
      for (i = 0; i < n; i++) ctx.quadraticCurveTo(step * (i + 0.5), base - amp * (0.6 + 0.4 * Math.sin(i * 2.3 + phase)) * 2, step * (i + 1), base);
      ctx.lineTo(w, h); ctx.closePath();
      fill(ctx, color); ink(ctx, 2);
    }
    hill('#5f8a3a', gy - 46 * k, 26 * k, 4, 1);
    hill('#7d9146', gy - 22 * k, 17 * k, 6, 3);
    ctx.fillStyle = '#b9be74'; ctx.fillRect(0, gy - 16 * k, w, h - gy + 16 * k);
    ctx.fillStyle = INK; ctx.fillRect(0, gy - 16 * k - 1, w, 2);
    ctx.fillStyle = '#d2b47c'; ctx.fillRect(0, gy + 14 * k, w, 30 * k);
    ctx.fillStyle = '#8c7046'; ctx.fillRect(0, gy + 14 * k, w, 3); ctx.fillRect(0, gy + 44 * k - 3, w, 3);
    ctx.fillStyle = '#a3ac60'; ctx.fillRect(0, gy + 44 * k, w, h - gy - 44 * k);
    var i, rnd = TD.rng(21);
    ctx.beginPath();
    for (i = 0; i < 46; i++) {                              // matas de pasto
      var x = rnd() * w, y = gy - 8 * k + rnd() * (h - gy);
      if (y > gy + 8 * k && y < gy + 50 * k) continue;
      ctx.moveTo(x - 4, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + 1, y - 7); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 4);
    }
    ink(ctx, 1.6, '#4a6e30');
  };

  /* ---------------- piezas fijas ----------------
   * Un botón o una placa son decenas de trazos que casi nunca cambian. Cada pieza se pinta una vez
   * a la resolución de la pantalla y se copia píxel a píxel; la clave lleva también la fracción de
   * píxel donde cae, así la copia es igual al trazo. Se guarda recién la segunda vez que se pide
   * igual: lo que se mueve, late o se desvanece se sigue trazando y no llena la memoria.
   *   caja: [x, y, ancho, alto] que ocupa, relativa a (x, y) · temblor: durante la sacudida sirve la
   *   copia de cualquier fracción (a menos de un píxel) */
  var PIEZAS = new Map(), VISTAS = new Set(), pxPiezas = 0, TOPE_PIEZAS = 3e6;       // ~12 MB
  S.pieza = function (ctx, clave, x, y, caja, pinta, temblor) {
    var m = ctx.getTransform && ctx.globalAlpha === 1 ? ctx.getTransform() : null;
    if (!m || m.b || m.c || m.a !== m.d || !(m.a > 0)) { pinta(ctx); return; }
    var a = m.a, dx = m.e + x * a, dy = m.f + y * a, fx = Math.floor(dx), fy = Math.floor(dy);
    var base = clave + '|' + a.toFixed(4), k = base + '|' + (dx - fx).toFixed(2) + '|' + (dy - fy).toFixed(2), p = PIEZAS.get(k);
    if (!p && temblor) { p = PIEZAS.get(base); fx = Math.round(dx - (p ? p.fx : 0)); fy = Math.round(dy - (p ? p.fy : 0)); }
    if (!p) {
      if (temblor || !VISTAS.has(k)) {
        if (VISTAS.size > 400) VISTAS.clear();
        if (!temblor) VISTAS.add(k);
        pinta(ctx);
        return;
      }
      var cv = document.createElement('canvas'), ox = Math.floor(dx + caja[0] * a) - 1, oy = Math.floor(dy + caja[1] * a) - 1, c;
      cv.width = Math.ceil(caja[2] * a) + 3; cv.height = Math.ceil(caja[3] * a) + 3;
      c = cv.getContext('2d');
      c.setTransform(a, 0, 0, a, m.e - ox, m.f - oy);
      pinta(c);
      p = { cv: cv, ox: ox - fx, oy: oy - fy, fx: dx - fx, fy: dy - fy };
      if (pxPiezas > TOPE_PIEZAS) { PIEZAS.clear(); pxPiezas = 0; }
      pxPiezas += cv.width * cv.height;
      PIEZAS.set(k, p); PIEZAS.set(base, p);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(p.cv, fx + p.ox, fy + p.oy);
    ctx.setTransform(a, 0, 0, a, m.e, m.f);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';                 // como los deja ink()
  };
  // Envuelve una pieza de S: `def` devuelve [clave, x, y, caja] a partir de sus mismos argumentos
  function fija(nombre, def) {
    var traza = S[nombre];
    S[nombre] = function (ctx) {
      var arg = arguments, d = def.apply(null, arg);
      S.pieza(ctx, nombre + d[0], d[1], d[2], d[3], function (c) {
        var b = Array.prototype.slice.call(arg);
        b[0] = c;
        traza.apply(S, b);
      });
    };
  }
  function ico(r) { return function (ctx, x, y, on) { return [on ? 1 : 0, x, y, [-r, -r, r * 2, r * 2]]; }; }
  fija('button', function (ctx, x, y, w, h, hov, o) {
    o = o || {};
    return [[w, h, hov ? 1 : 0, o.disabled ? 1 : 0, o.active ? 1 : 0, o.primary ? 1 : 0, o.danger ? 1 : 0].join(), x, y, [-6, -7, w + 12, h + 14]];
  });
  fija('plaque', function (ctx, x, y, w, h, t, rim) { return [[w, h, t, rim].join(), x, y, [-3, -3, w + 8, h + 10]]; });
  fija('woodBar', function (ctx, x, y, w, h, edge) { return [[w, h, edge].join(), x, y, [0, 0, w, h]]; });
  fija('chip', function (ctx, x, y, w, h, t) { return [[w, h, t].join(), x, y, [-2, -2, w + 4, h + 4]]; });
  fija('medallion', function (ctx, x, y, r, t, rim) { return [[r, t, rim].join(), x, y, [-r - 6, -r - 6, r * 2 + 13, r * 2 + 14]]; });
  fija('brass', function (ctx, x, y, r) { return [r, x, y, [-r - 3, -r - 3, r * 2 + 6, r * 2 + 6]]; });
  fija('coin', function (ctx, x, y, r) { return [r, x, y, [-r - 4, -r - 4, r * 2 + 8, r * 2 + 8]]; });
  fija('heart', function (ctx, x, y, s) { return [s, x, y, [-s * 1.5 - 2, -s * 1.5 - 2, s * 3 + 4, s * 3 + 4]]; });
  fija('towerIcon', function (ctx, key, x, y, s) { return [key + s, x, y, [-20 * s, -20 * s, 40 * s, 40 * s]]; });
  fija('pauseIcon', ico(14)); fija('soundIcon', ico(17)); fija('musicIcon', ico(16));
  fija('hammerIcon', ico(28)); fija('padlock', ico(15));
})();
