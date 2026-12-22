/* ============================================================
 * art.js — aspecto de las torres (cambia con cada rama y nivel)
 * y fondos de cada temática, pre-renderizados una sola vez.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw;
  var TAU = Math.PI * 2;

  /* ---------------- Solar vacío ---------------- */
  D.slot = function (ctx, x, y, hov, t, armed) {
    // En celular el mapa se ve más chico: el solar lleva un halo que late y un banderín
    // más grande, para que se distinga dónde se puede construir sin tener que adivinar.
    var big = TD.View.compact, fk = big ? 1.6 : 1;
    if (big) {
      var pu = 0.5 + 0.5 * Math.sin(t * 3 + x * 0.05);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.16 + 0.12 * pu) + ')';
      ctx.beginPath(); ctx.ellipse(x, y, 33 + pu * 3, 17 + pu * 1.5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 + 0.35 * pu) + ')'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, 30 + pu * 3, 15.5 + pu * 1.5, 0, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30,20,10,0.22)';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 26, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = hov ? '#d9cdb0' : '#bfb49a';
    ctx.beginPath(); ctx.ellipse(x, y, 24, 12, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = D.INK2; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(107,82,54,0.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x, y, 17, 8, 0, 0, TAU); ctx.stroke();
    // estaca con banderín
    ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 2 * fk;
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 20 * fk); ctx.stroke();
    ctx.fillStyle = armed ? D.GOLD : D.CELESTE;
    var w = Math.sin(t * 4 + x) * 1.5;
    ctx.beginPath(); ctx.moveTo(x, y - 20 * fk); ctx.lineTo(x + 12 * fk, y - 16 * fk + w); ctx.lineTo(x, y - 12 * fk); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,25,12,0.6)'; ctx.lineWidth = 0.8 * fk; ctx.stroke();
    if (hov || armed) {
      ctx.strokeStyle = armed ? 'rgba(224,174,50,0.9)' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 27 + Math.sin(t * 6) * 1.5, 14 + Math.sin(t * 6), 0, 0, TAU); ctx.stroke();
    }
  };

  /* ---------------- Torres ---------------- */
  var FIG = {};   // objeto reutilizable para dibujar figuras sobre las torres

  function setFig(look, face, t, atk, s) {
    var k;
    for (k in FIG) if (Object.prototype.hasOwnProperty.call(FIG, k)) delete FIG[k];
    for (k in look) if (Object.prototype.hasOwnProperty.call(look, k)) FIG[k] = look[k];
    FIG.face = face; FIG.t = t; FIG.atk = atk; FIG.s = s; FIG.walk = false;
    return FIG;
  }

  function towerArtilleria(ctx, tw, b, L, t) {
    var i;
    var stone = b === 0 && L >= 2;
    var burnt = b === 1 && L >= 2;
    // artillero detrás del parapeto: atacador para recargar, botafuego para disparar
    var ca = tw.aim, cside = Math.cos(ca) >= 0 ? 1 : -1;
    var co = setFig(TD.LOOKS.artillero, cside, t, tw.recoil, 0.82);
    var rel = tw.reload != null && tw.reload >= 0;
    co.weapon = rel ? 'rammer' : 'linstock';
    co.reload = rel ? tw.reload : -1;
    co.aimA = Math.atan2(Math.sin(ca), Math.abs(Math.cos(ca)));
    co.hurt = tw.recoil > 0.5 ? (tw.recoil - 0.5) * 1.6 : 0;      // se aparta del estampido
    co.ready = !rel;
    if (b === 0 && L >= 2) co.coat = '#27457d';
    D.figure(ctx, -cside * 15, -6, co);
    // parapeto
    ctx.fillStyle = stone ? '#a09a8e' : (burnt ? '#5a4a3c' : '#9a7a4c');
    ctx.beginPath();
    ctx.moveTo(-25, 7); ctx.quadraticCurveTo(-28, -13, -13, -15); ctx.lineTo(13, -15); ctx.quadraticCurveTo(28, -13, 25, 7); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = stone ? '#5a554c' : '#4a3320'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (stone) {
      ctx.moveTo(-25, -3); ctx.lineTo(25, -3); ctx.moveTo(-12, 7); ctx.lineTo(-12, -3); ctx.moveTo(4, 7); ctx.lineTo(4, -3); ctx.moveTo(-4, -3); ctx.lineTo(-4, -15); ctx.moveTo(14, -3); ctx.lineTo(13, -14);
    } else {
      for (i = -20; i <= 20; i += 8) { ctx.moveTo(i, 6); ctx.lineTo(i * 0.82, -13); }   // gaviones de mimbre
    }
    ctx.stroke();
    // brasero (rama Fuego)
    if (b === 1 && L >= 1) {
      ctx.fillStyle = '#2e2a28';
      ctx.beginPath(); ctx.moveTo(-27, -6); ctx.lineTo(-15, -6); ctx.lineTo(-17, 3); ctx.lineTo(-25, 3); ctx.closePath(); ctx.fill();
      var fl = 4 + L * 2.5;
      ctx.fillStyle = '#ff9b2f';
      ctx.beginPath(); ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-22 + Math.sin(t * 9) * 2, -6 - fl * 2, -21, -6 - fl * 2.4 - Math.sin(t * 13) * 2); ctx.quadraticCurveTo(-18, -6 - fl, -16, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff2b0';
      ctx.beginPath(); ctx.moveTo(-24, -6); ctx.quadraticCurveTo(-21, -6 - fl * 1.2, -20.5, -6 - fl * 1.4); ctx.quadraticCurveTo(-19, -6 - fl * 0.6, -18, -6); ctx.closePath(); ctx.fill();
    }
    // pila de balas
    if (L >= 1) {
      ctx.fillStyle = b === 1 ? '#c0392b' : '#2e2e33';
      for (i = 0; i < Math.min(3, L) + 1; i++) { ctx.beginPath(); ctx.arc(17 + (i % 2) * 5 - (i > 1 ? 2.5 : 0), 3 - (i > 1 ? 4.5 : 0), 2.8, 0, TAU); ctx.fill(); }
    }
    // cañón
    var len = 21 + (b === 0 ? L * 5 : L * 1.5);
    var th = 7 + (b === 0 ? L * 0.7 : L * 1.1);
    ctx.save();
    ctx.translate(0, -19);
    var a = tw.aim;
    // el cañón no apunta hacia abajo dentro del parapeto: se limita visualmente
    ctx.rotate(a);
    ctx.translate(-tw.recoil * 6, 0);
    ctx.fillStyle = b === 1 ? '#2a2422' : '#3a3a3e';
    D.rr(ctx, -9, -th / 2, len + 9, th, 3); ctx.fill();
    ctx.strokeStyle = '#141416'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillRect(len - 3, -th / 2 - 1.2, 3.5, th + 2.4);
    ctx.fillStyle = '#141416'; ctx.beginPath(); ctx.arc(-9, 0, th * 0.42, 0, TAU); ctx.fill();
    if (b === 1) {
      ctx.fillStyle = '#c0392b';
      for (i = 0; i < L; i++) ctx.fillRect(1 + i * 6, -th / 2, 2.5, th);
    } else if (b === 0) {
      ctx.fillStyle = D.GOLD;
      for (i = 0; i < L; i++) ctx.fillRect(2 + i * 9, -th / 2, 1.8, th);
    }
    ctx.restore();
    // rueda
    ctx.fillStyle = '#7d5a36'; ctx.strokeStyle = '#3d2a1c'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -10, 8.5, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (i = 0; i < 4; i++) { var ra = i * Math.PI / 4; ctx.moveTo(Math.cos(ra) * 8, -10 + Math.sin(ra) * 8); ctx.lineTo(-Math.cos(ra) * 8, -10 - Math.sin(ra) * 8); }
    ctx.stroke();
    ctx.fillStyle = '#3d2a1c'; ctx.beginPath(); ctx.arc(0, -10, 2.2, 0, TAU); ctx.fill();
    // banderas
    if (L >= 3) D.flagPole(ctx, 22, 2, 38, b === 1 ? 'punzo' : D.natFlag(), t, 16, 10, 1);
    else if (b < 0) { ctx.fillStyle = D.CELESTE; ctx.fillRect(-24, -17, 6, 3); }
  }

  /* ---------- Cuartel (docs/ESTILO.md): contorno de tinta, tres tonos planos [luz, base,
   * sombra] con la luz arriba a la izquierda. Acto I, Patricios (azul, rojo y blanco); después,
   * Granaderos (celeste y blanco). La rama cambia la forma: Guardia es piedra y torreones,
   * Asalto es tejado, armas y banderas punzó. ---------- */
  var INK = '#2a1a10';
  var CAL = ['#f6f2e4', '#f1ecdc', '#cfc6ad'], PIEDRA = ['#cfc5b4', '#b9b2a8', '#8e877d'], TEJA = ['#c4654a', '#a8513a', '#7f3a28'],
    MADERA = ['#8a6238', '#6b4a2b', '#4a3320'], AZUL = ['#35569b', '#1f3a6e', '#152850'], PUNZO = ['#d43a4a', '#b3142a', '#800d20'],
    ORO = ['#f7dc8a', '#e0ae32', '#8a6412'];

  function path(ctx, p) {
    var i;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
  }
  function ink(ctx, w, c) { ctx.strokeStyle = c || INK; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function paint(ctx, c, w) { ctx.fillStyle = c; ctx.fill(); if (w) ink(ctx, w); }
  function shape(ctx, p, c, w) { path(ctx, p); paint(ctx, c, w); }
  function box(ctx, x, y, w, h, c, lw) { shape(ctx, [x, y, x + w, y, x + w, y + h, x, y + h], c, lw); }
  function line(ctx, p, w, c) {
    var i;
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ink(ctx, w, c);
  }
  // Pared: luz en el canto izquierdo y arriba, sombra ancha a la derecha y abajo
  function wall(ctx, x, y, w, h, t) {
    box(ctx, x, y, w, h, t[1]);
    ctx.fillStyle = t[0]; ctx.fillRect(x, y, w * 0.16, h);
    ctx.fillStyle = t[2]; ctx.fillRect(x + w * 0.74, y, w * 0.26, h); ctx.fillRect(x, y + h - 3, w, 3);
    path(ctx, [x, y, x + w, y, x + w, y + h, x, y + h]); ink(ctx, 1.6);
  }
  function merlons(ctx, x, y, w, n, t) {
    var i, mw = w / (n * 2 - 1);
    for (i = 0; i < n; i++) { box(ctx, x + i * mw * 2, y - 5, mw, 5, i === 0 ? t[0] : t[1], 1.2); }
  }
  function cornice(ctx, x, y, w, t) { box(ctx, x - 2, y - 3, w + 4, 4, t[0], 1.3); ctx.fillStyle = t[2]; ctx.fillRect(x - 1, y - 0.6, w + 2, 1); }
  // Ventana colonial con reja
  function reja(ctx, x, y) {
    box(ctx, x - 3.5, y, 7, 9, '#2a1c12', 1.2);
    line(ctx, [x - 1.2, y + 0.8, x - 1.2, y + 8.2], 0.7, '#9a9a9e'); line(ctx, [x + 1.2, y + 0.8, x + 1.2, y + 8.2], 0.7, '#9a9a9e');
    line(ctx, [x - 3, y + 4.5, x + 3, y + 4.5], 0.7, '#9a9a9e');
    box(ctx, x - 4.5, y + 9, 9, 2, MADERA[1], 0.9);
  }
  function door(ctx, studs) {
    ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(-7, -8); ctx.arc(0, -8, 7, Math.PI, 0); ctx.lineTo(7, 5); ctx.closePath(); paint(ctx, CAL[2], 1.3);
    ctx.beginPath(); ctx.moveTo(-5, 5); ctx.lineTo(-5, -8); ctx.arc(0, -8, 5, Math.PI, 0); ctx.lineTo(5, 5); ctx.closePath(); paint(ctx, MADERA[1], 1.2);
    ctx.fillStyle = MADERA[0]; ctx.fillRect(-4.4, -8, 2.4, 12.4);
    line(ctx, [0, -12.6, 0, 5], 0.9); line(ctx, [-4.6, -5, 4.6, -5], 0.7, MADERA[2]); line(ctx, [-4.6, 0, 4.6, 0], 0.7, MADERA[2]);
    ctx.fillStyle = ORO[1];
    if (studs) [[-2.8, -7.5], [2.8, -7.5], [-2.8, -2.5], [2.8, -2.5], [-2.8, 2.5], [2.8, 2.5]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 0.8, 0, TAU); ctx.fill(); });
    else { ctx.beginPath(); ctx.arc(1.8, -1, 1, 0, TAU); ctx.fill(); }
  }
  // Escudo del regimiento sobre la puerta
  function escudo(ctx, y, pat, gold) {
    function p() { ctx.beginPath(); ctx.moveTo(-6, y); ctx.lineTo(6, y); ctx.lineTo(6, y + 6); ctx.quadraticCurveTo(5.4, y + 10.5, 0, y + 12.5); ctx.quadraticCurveTo(-5.4, y + 10.5, -6, y + 6); ctx.closePath(); }
    p(); ctx.fillStyle = pat ? AZUL[1] : '#74acdf'; ctx.fill();
    if (pat) { ctx.fillStyle = PUNZO[1]; ctx.fillRect(-6, y + 3.6, 12, 3.6); ctx.fillStyle = CAL[0]; ctx.fillRect(-6, y + 5, 12, 0.9); }
    else { ctx.fillStyle = CAL[0]; ctx.fillRect(-6, y + 3.6, 12, 3.8); ctx.beginPath(); ctx.arc(0, y + 5.5, 1.7, 0, TAU); ctx.fillStyle = ORO[1]; ctx.fill(); }
    p(); ink(ctx, gold ? 3 : 1.4);
    if (gold) { p(); ink(ctx, 1.4, ORO[1]); }
  }
  // Banderín de dos puntas; los colores salen del regimiento
  function pennant(ctx, x, y, t, cols) {
    var w = Math.sin(t * 4 + x) * 1.4;
    shape(ctx, [x, y, x + 12, y + 1.5 + w, x + 8, y + 4 + w * 0.6, x + 12, y + 7 + w, x, y + 7], cols[0], 0);
    shape(ctx, [x, y + 2.4, x + 9.4, y + 3.3 + w * 0.7, x + 9.4, y + 4.9 + w * 0.7, x, y + 4.8], cols[1], 0);
    path(ctx, [x, y, x + 12, y + 1.5 + w, x + 8, y + 4 + w * 0.6, x + 12, y + 7 + w, x, y + 7]); ink(ctx, 1.1);
  }
  // Fusiles en pabellón (Patricios) o sables en su armero (Granaderos)
  function rack(ctx, x, pat) {
    var i;
    if (pat) {
      [[-5, 3.6], [5, -3.6], [0.4, -0.4]].forEach(function (g) {
        line(ctx, [x + g[0], 6, x + g[1] * 0.4, -13], 3.4); line(ctx, [x + g[0], 6, x + g[1] * 0.4, -13], 1.7, MADERA[0]);
        line(ctx, [x + g[1] * 0.4, -13, x + g[1] * 0.75, -19], 2.6); line(ctx, [x + g[1] * 0.4, -13, x + g[1] * 0.75, -19], 0.9, '#d9d9de');
      });
      box(ctx, x - 2, -12, 4, 2.4, ORO[1], 0.9);
    } else {
      line(ctx, [x - 6, 6, x - 6, -6], 2.8, INK); line(ctx, [x + 6, 6, x + 6, -6], 2.8, INK);
      line(ctx, [x - 7, -4, x + 7, -4], 3.4); line(ctx, [x - 7, -4, x + 7, -4], 1.6, MADERA[0]);
      for (i = -1; i <= 1; i++) {
        var sx = x + i * 4;
        ctx.beginPath(); ctx.moveTo(sx, -7); ctx.quadraticCurveTo(sx - 1, 1, sx + 3, 6); ink(ctx, 3.2); ink(ctx, 1.4, '#d9d9de');
        line(ctx, [sx - 2, -7, sx + 2, -7], 2.8); line(ctx, [sx - 2, -7, sx + 2, -7], 1.2, ORO[1]);
        line(ctx, [sx, -7, sx, -11], 2.6); line(ctx, [sx, -7, sx, -11], 1, MADERA[0]);
      }
    }
  }
  function drum(ctx, x, y, pat) {
    var c = pat ? PUNZO : AZUL;
    box(ctx, x - 6, y - 8, 12, 9, c[1], 0);
    ctx.fillStyle = c[0]; ctx.fillRect(x - 6, y - 8, 3, 9); ctx.fillStyle = c[2]; ctx.fillRect(x + 2.5, y - 8, 3.5, 9);
    line(ctx, [x - 6, y - 6.5, x - 3, y - 0.5, x, y - 6.5, x + 3, y - 0.5, x + 6, y - 6.5], 0.8, ORO[1]);
    path(ctx, [x - 6, y - 8, x + 6, y - 8, x + 6, y + 1, x - 6, y + 1]); ink(ctx, 1.4);
    ctx.beginPath(); ctx.ellipse(x, y - 8, 6, 2.4, 0, 0, TAU); paint(ctx, CAL[0], 1.2);
  }
  function torreon(ctx, x, Ht) {
    wall(ctx, x, -Ht - 12, 14, Ht + 18, PIEDRA);
    line(ctx, [x, -Ht + 2, x + 14, -Ht + 2], 0.8, PIEDRA[2]); line(ctx, [x, -Ht + 14, x + 14, -Ht + 14], 0.8, PIEDRA[2]);
    box(ctx, x + 5.5, -Ht - 7, 3, 7, '#2a1c12', 0.8);
    cornice(ctx, x, -Ht - 12, 14, PIEDRA);
    merlons(ctx, x - 2, -Ht - 15, 18, 3, PIEDRA);
  }

  function cuartelQuieto(ctx, pat, b, L, W, Ht, dis) {
    var i;
    // Asalto III: galpón al costado (caballeriza o armería)
    if (b === 1 && L >= 3) {
      wall(ctx, W - 2, -17, 17, 23, CAL);
      shape(ctx, [W - 3, -16, W + 17, -16, W + 14, -24, W - 3, -25], TEJA[1], 1.5);
      line(ctx, [W - 1, -20, W + 15, -20], 0.8, TEJA[2]);
      ctx.beginPath(); ctx.moveTo(W + 1, 6); ctx.lineTo(W + 1, -7); ctx.arc(W + 7, -7, 6, Math.PI, 0); ctx.lineTo(W + 13, 6); ctx.closePath(); paint(ctx, '#2a1c12', 1.3);
      if (pat) { line(ctx, [W + 5, 5, W + 9, -10], 1.6, MADERA[0]); line(ctx, [W + 9, -10, W + 10, -13], 1, '#d9d9de'); box(ctx, W + 7, 0, 7, 6, MADERA[1], 1.1); line(ctx, [W + 7, 3, W + 14, 3], 0.7, MADERA[2]); }
    }

    // cuerpo del cuartel
    wall(ctx, -W, -Ht, W * 2, Ht + 6, CAL);
    reja(ctx, -W + 8, -Ht + 7); reja(ctx, W - 8, -Ht + 7);

    if (b === 1 && L >= 1) {
      // tejado a dos aguas
      shape(ctx, [-W - 4, -Ht + 1, 0, -Ht - 12 - L, W + 4, -Ht + 1], TEJA[1], 0);
      shape(ctx, [-W - 4, -Ht + 1, 0, -Ht - 12 - L, 0, -Ht - 8 - L, -W + 3, -Ht + 1], TEJA[0], 0);
      shape(ctx, [W + 4, -Ht + 1, 0, -Ht - 12 - L, 0, -Ht - 8 - L, W - 3, -Ht + 1], TEJA[2], 0);
      for (i = -W + 6; i < W - 3; i += 7) line(ctx, [i, -Ht + 0.5, i * 0.55, -Ht + 0.5 - (12 + L) * 0.42], 0.8, TEJA[2]);
      path(ctx, [-W - 4, -Ht + 1, 0, -Ht - 12 - L, W + 4, -Ht + 1]); ink(ctx, 1.8);
      box(ctx, -W - 4, -Ht + 0.5, W * 2 + 8, 2.6, TEJA[2], 1.2);
    } else {
      cornice(ctx, -W, -Ht, W * 2, CAL);
    }

    if (b === 0 && L >= 1) {
      // zócalo de piedra y almenas
      wall(ctx, -W - 2, -4, W * 2 + 4, 10, PIEDRA);
      for (i = -W + 6; i < W; i += 9) line(ctx, [i, -4, i, 1], 0.8, PIEDRA[2]);
      line(ctx, [-W - 2, 1, W + 2, 1], 0.8, PIEDRA[2]);
      merlons(ctx, -W, -Ht - 3, W * 2, 5, PIEDRA);
    }
    door(ctx, b === 0 && L >= 3);

    if (b === 0 && L >= 2) torreon(ctx, W - 7, Ht);
    if (b === 0 && L >= 3) torreon(ctx, -W - 7, Ht);
    if (b === 0 && L >= 2) escudo(ctx, -Ht + 1, pat, L >= 3);
    if (b === 0 && L >= 3) { line(ctx, [W, -Ht - 20, W, -Ht - 36], 2.4); line(ctx, [W, -Ht - 20, W, -Ht - 36], 0.9, MADERA[0]); }

    if (b === 1 && L >= 1) {
      // colgadura punzó sobre la puerta
      shape(ctx, [-8, -Ht + 3, 8, -Ht + 3, 8, -Ht + 9, 4, -Ht + 7, 0, -Ht + 10, -4, -Ht + 7, -8, -Ht + 9], PUNZO[1], 1.2);
      line(ctx, [-7, -Ht + 4.6, 7, -Ht + 4.6], 0.9, ORO[1]);
    }
    if (b === 1 && L >= 2) {
      // en el frontis, las armas cruzadas
      var gy = -Ht - 4 - L * 0.5;
      ctx.beginPath(); ctx.arc(0, gy, 5.6, 0, TAU); paint(ctx, pat ? AZUL[1] : '#74acdf', 1.4);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 4, gy + 4); ctx.quadraticCurveTo(-s * 1, gy + 1, -s * 4.5, gy - 4.5); ink(ctx, 2.6); ink(ctx, 1.1, '#f2f2f6');
        line(ctx, [s * 2.2, gy + 4.6, s * 5, gy + 2], 2.2); line(ctx, [s * 2.2, gy + 4.6, s * 5, gy + 2], 0.9, ORO[1]);
      });
    }

    // armas y tambor junto a la puerta
    if (b < 0) rack(ctx, W - 1, pat);
    else if (b === 1) {
      rack(ctx, -W + 1, pat);
      if (L >= 2) drum(ctx, W - 5, 7, pat);
    }
    // mástil del banderín del regimiento
    if (b < 0) { line(ctx, [W - 4, -Ht - 2, W - 4, -Ht - 17], 2.4); line(ctx, [W - 4, -Ht - 2, W - 4, -Ht - 17], 0.9, MADERA[0]); }

    if (dis) {                                           // fuera de combate: rajaduras y escombros
      line(ctx, [-W + 9, -Ht, -W + 13, -Ht + 8, -W + 10, -Ht + 13, -W + 15, -Ht + 20], 1.3);
      line(ctx, [W - 6, -6, W - 11, -11, W - 9, -16], 1.1);
      for (i = 0; i < 5; i++) shape(ctx, [-20 + i * 9, 8, -17 + i * 9, 3 + (i % 2) * 2, -13 + i * 9, 8], i % 2 ? PIEDRA[1] : CAL[2], 1);
    }
  }

  /* Lo quieto del cuartel se pinta una sola vez por variante (son muchos paths); en cada cuadro
   * solo se dibuja lo que se mueve: la bandera (detrás), los banderines y el caballo. */
  var CUARTELES = {};
  var CBOX = { x: -46, y: -72, w: 92, h: 88 };              // entra el mástil del III
  function towerGranaderos(ctx, tw, b, L, t) {
    var pat = !(tw.g && tw.g.lvl.act > 0);                       // sin partida (menús): Patricios
    var cols = pat ? [AZUL[1], PUNZO[1]] : ['#74acdf', CAL[0]];
    var W = b === 0 ? 23 + L : 22, Ht = b === 0 ? 25 + L * 2 : (b === 1 ? 24 + L : 24);
    var tejado = b === 1 && L >= 1, top = tejado ? -Ht - 12 - L : -Ht, dis = tw.disT > 0;
    var m = ctx.getTransform(), res = Math.ceil(Math.sqrt(m.a * m.a + m.b * m.b) * 4) / 4;

    // bandera detrás del tejado (Asalto) o sobre la azotea
    D.flagPole(ctx, tejado ? 0 : -W + 5, top - (tejado ? -1 : 2), 18 + L * 3, b === 1 && L >= 3 ? 'punzo' : D.natFlag(), t, 14 + L, 9 + L * 0.5, 1);

    var key = [pat, b, L, dis, res].join(), cv = CUARTELES[key];
    if (!cv) {
      cv = CUARTELES[key] = document.createElement('canvas');
      cv.width = Math.ceil(CBOX.w * res); cv.height = Math.ceil(CBOX.h * res);
      var x = cv.getContext('2d');
      x.setTransform(res, 0, 0, res, -CBOX.x * res, -CBOX.y * res);
      x.lineCap = 'round'; x.lineJoin = 'round';
      cuartelQuieto(x, pat, b, L, W, Ht, dis);
    }
    ctx.drawImage(cv, CBOX.x, CBOX.y, CBOX.w, CBOX.h);

    if (b === 0 && L >= 3) pennant(ctx, W, -Ht - 36, t, cols);
    if (b < 0) pennant(ctx, W - 4, -Ht - 17, t, cols);
    if (b === 1 && L >= 3 && !pat) {                             // un caballo asoma la cabeza
      var nod = Math.sin(t * 1.7) * 1.2;
      shape(ctx, [W + 3, 3, W + 5, -8 + nod, W + 6, -12 + nod, W + 8, -9 + nod, W + 11, -8 + nod, W + 15, -1 + nod, W + 12, 1 + nod, W + 10, -2 + nod, W + 10, 3], '#8a5a2b', 1.3);
      ctx.beginPath(); ctx.arc(W + 8.5, -5.5 + nod, 0.9, 0, TAU); paint(ctx, '#1a1008');
      line(ctx, [W + 5, -9 + nod, W + 3.5, 0], 2, '#2a1c12');
      box(ctx, W, 1, 15, 5, MADERA[1], 1.2);
    }
  }

  function towerGauchos(ctx, tw, b, L, t) {
    var i;
    // ombú (rama Boleadoras 2+), detrás del rancho
    if (b === 0 && L >= 2) {
      ctx.fillStyle = '#5a3b22';
      ctx.beginPath(); ctx.moveTo(-26, 2); ctx.quadraticCurveTo(-22, -20, -24, -34); ctx.lineTo(-15, -34); ctx.quadraticCurveTo(-15, -18, -10, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4f7a34';
      ctx.beginPath(); ctx.arc(-20, -44, 17 + L * 2, 0, TAU); ctx.arc(-6, -50, 12 + L * 2, 0, TAU); ctx.arc(-32, -38, 11 + L, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,220,0.14)';
      ctx.beginPath(); ctx.arc(-24, -50, 9 + L, 0, TAU); ctx.fill();
    }
    // lanzas apiladas (Emboscada 2+)
    if (b === 1 && L >= 2) {
      ctx.lineCap = 'round';
      for (i = 0; i < (L >= 3 ? 4 : 2); i++) {
        ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-22 + i * 3, 4); ctx.lineTo(-26 + i * 5, -46 - (i % 2) * 5); ctx.stroke();
        ctx.fillStyle = D.PUNZO;
        ctx.beginPath(); ctx.moveTo(-26 + i * 5, -44 - (i % 2) * 5); ctx.lineTo(-17 + i * 5, -41 - (i % 2) * 5 + Math.sin(t * 5 + i) * 1.5); ctx.lineTo(-25.5 + i * 5, -37 - (i % 2) * 5); ctx.closePath(); ctx.fill();
      }
    }
    // rancho de adobe
    ctx.fillStyle = b === 1 && L >= 3 ? '#a8845a' : '#c9a36b';
    ctx.fillRect(-16, -18, 32, 23);
    ctx.strokeStyle = '#5a3b22'; ctx.lineWidth = 1.3; ctx.strokeRect(-16, -18, 32, 23);
    ctx.fillStyle = '#3d2a1c'; ctx.fillRect(-4, -9, 8, 14);
    ctx.fillRect(7, -12, 5, 5);
    // techo de paja
    ctx.fillStyle = b === 1 && L >= 3 ? '#8a7a3e' : '#b89a4e';
    ctx.beginPath(); ctx.moveTo(-21, -17); ctx.lineTo(0, -36); ctx.lineTo(21, -17); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b5a22'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.lineWidth = 0.8;
    ctx.beginPath(); for (i = -16; i <= 16; i += 5) { ctx.moveTo(i, -17); ctx.lineTo(i * 0.4, -29); } ctx.stroke();
    // palenque
    ctx.strokeStyle = '#5a3b22'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(19, 6); ctx.lineTo(19, -7); ctx.moveTo(30, 6); ctx.lineTo(30, -7); ctx.moveTo(17, -5); ctx.lineTo(32, -5); ctx.stroke();
    if (b === 0 && L >= 1) {
      // boleadoras colgadas
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.9;
      for (i = 0; i < L; i++) {
        var bx = 21 + i * 4.5;
        ctx.beginPath(); ctx.moveTo(bx, -5); ctx.lineTo(bx - 1.5, 2); ctx.moveTo(bx, -5); ctx.lineTo(bx + 1.5, 3); ctx.stroke();
        ctx.fillStyle = '#cfc8b8';
        ctx.beginPath(); ctx.arc(bx - 1.5, 2.5, 1.8, 0, TAU); ctx.arc(bx + 1.5, 3.5, 1.8, 0, TAU); ctx.fill();
      }
    }
    if (b === 0 && L >= 3) {
      // cráneo de vaca sobre la puerta y banderín celeste
      ctx.fillStyle = D.BLANCO; ctx.beginPath(); ctx.ellipse(0, -14, 3, 3.6, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = D.BLANCO; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-3, -15); ctx.quadraticCurveTo(-8, -16, -8, -20); ctx.moveTo(3, -15); ctx.quadraticCurveTo(8, -16, 8, -20); ctx.stroke();
      D.flagPole(ctx, 0, -35, 14, D.natFlag(), t, 13, 8, 1);
    }
    if (b === 1) {
      // pajonal para esconderse
      ctx.lineCap = 'round';
      for (i = 0; i < 6 + L * 4; i++) {
        var gx = -30 + (i * 53 % 62), gh = 9 + (i * 17 % 9) + L * 2;
        ctx.strokeStyle = i % 2 ? '#8a9a45' : '#b3a84f'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(gx, 8); ctx.quadraticCurveTo(gx + Math.sin(t * 2 + i) * 2, 8 - gh * 0.6, gx + Math.sin(t * 2 + i) * 4, 8 - gh); ctx.stroke();
      }
    }
    // gaucho de guardia
    var look = TD.LOOKS.gauchoPie;
    var o = setFig(look, tw.face, t, tw.recoil, 0.95);
    // revolea las boleadoras justo antes de tirarlas
    o.wind = tw.tgt && tw.cd != null && tw.cd < 0.55 && tw.disT <= 0 ? 1 - Math.max(0, tw.cd) / 0.55 : 0;
    if (b === 1) { o.weapon = 'lanza'; o.poncho = '#7a1f1f'; o.ready = !!tw.tgt; }
    if (b === 0 && L >= 2) o.poncho = D.CELESTE;
    D.figure(ctx, 25, 9, o);
  }

  /* ---------- Mangrullo de Tiradores (docs/ESTILO.md). La rama cambia la forma: Precisión es una
   * torre alta y angosta, con techo y zócalo de piedra; Cadencia, un reducto ancho y bajo, con
   * estacas, bolsas de arena y fusiles de repuesto. La dotación son los rigs `tirador*`.
   * La altura H y el lugar de cada tirador salen de la lógica (towers.js, muzzle): no tocar. ---- */
  var PAJA = ['#d6bc6c', '#b89a4e', '#8a7a3e'], BOLSA = ['#e2d2a6', '#cdb98a', '#a08453'];
  function towerDims(b, L) {
    var H = 44 + (b === 0 ? L * 3 : 0);
    return { H: H, F: -H - 3, Wd: 15 + (b === 1 ? L * 2.5 : 0), n: b === 1 ? (L >= 3 ? 3 : (L >= 1 ? 2 : 1)) : 1 };
  }
  // Alto ocupado sobre el solar: para la barra de vida y el aviso de habilidad
  D.towerTop = function (tw) {
    if (tw.key !== 'tiradores') return 70;
    var d = towerDims(tw.branch, tw.level);
    return d.H + (tw.branch === 0 && tw.level >= 1 ? 62 : 56);
  };
  function pole(ctx, p, w, t) { line(ctx, p, w + 2.2); line(ctx, p, w, t[1]); line(ctx, [p[0] - w * 0.22, p[1], p[2] - w * 0.22, p[3]], w * 0.28, t[0]); }
  function sillares(ctx, x0, x1, y0, y1, xa, xb) {
    // zócalo en talud: abajo de x0 a x1, arriba de xa a xb
    shape(ctx, [x0, y0, x1, y0, xb, y1, xa, y1], PIEDRA[1], 0);
    shape(ctx, [x0, y0, x0 + (x1 - x0) * 0.18, y0, xa + (xb - xa) * 0.2, y1, xa, y1], PIEDRA[0], 0);
    shape(ctx, [x1 - (x1 - x0) * 0.24, y0, x1, y0, xb, y1, xb - (xb - xa) * 0.22, y1], PIEDRA[2], 0);
    var y, i = 0;
    for (y = y0 - 6; y > y1 + 2; y -= 6, i++) {
      var k = (y0 - y) / (y0 - y1), l = x0 + (xa - x0) * k, r = x1 + (xb - x1) * k, x;
      line(ctx, [l, y, r, y], 0.8, PIEDRA[2]);
      for (x = l + (i % 2 ? 9 : 5); x < r - 3; x += 9) line(ctx, [x, y, x, y + 6], 0.8, PIEDRA[2]);
    }
    path(ctx, [x0, y0, x1, y0, xb, y1, xa, y1]); ink(ctx, 1.6);
  }
  function roof(ctx, W, y, top, c, teja) {
    shape(ctx, [-W, y, 0, top, W, y, W - 4, y + 2.5, -W + 4, y + 2.5], c[1], 0);
    shape(ctx, [-W, y, 0, top, -W * 0.22, y + 2.5, -W + 4, y + 2.5], c[0], 0);
    shape(ctx, [W, y, 0, top, W * 0.45, y + 2.5, W - 4, y + 2.5], c[2], 0);
    var i;
    for (i = -W + 6; i < W - 3; i += 5.5) line(ctx, [i, y + 1.5, i * 0.5, y - (y - top) * 0.45], teja ? 0.9 : 0.7, c[2]);
    if (teja) { line(ctx, [-W * 0.64, y - (y - top) * 0.34, W * 0.64, y - (y - top) * 0.34], 0.8, c[2]); ctx.beginPath(); ctx.arc(0, top - 1, 2.2, 0, TAU); paint(ctx, ORO[1], 1.1); }
    else { line(ctx, [-2.5, top + 1.5, 2.5, top + 1.5], 1.6, c[2]); line(ctx, [0, top, -1.5, top - 3.5], 1.1, c[2]); line(ctx, [0, top, 2, top - 3], 1.1, c[2]); }
    path(ctx, [-W, y, 0, top, W, y, W - 4, y + 2.5, -W + 4, y + 2.5]); ink(ctx, 1.6);
  }
  // Blanco de tiro: el orgullo de los de Precisión
  function target(ctx, x, y, hits) {
    line(ctx, [x - 3, y + 8, x, y], 2.6); line(ctx, [x + 3, y + 8, x, y], 2.6);
    line(ctx, [x - 3, y + 8, x, y], 1, MADERA[0]); line(ctx, [x + 3, y + 8, x, y], 1, MADERA[0]);
    ctx.beginPath(); ctx.arc(x, y - 2, 7.5, 0, TAU); paint(ctx, CAL[1], 1.4);
    ctx.beginPath(); ctx.arc(x, y - 2, 4.8, 0, TAU); paint(ctx, PUNZO[1]);
    ctx.beginPath(); ctx.arc(x, y - 2, 2.4, 0, TAU); paint(ctx, CAL[0]);
    var i, h = [[0.4, -2.3], [-1.3, -1.2], [1.4, -3.2], [-0.4, -3.4]];
    for (i = 0; i < hits; i++) { ctx.beginPath(); ctx.arc(x + h[i][0], y + h[i][1], 0.75, 0, TAU); paint(ctx, '#1a1008'); }
  }
  function crate(ctx, x, y) {
    box(ctx, x - 7, y - 8, 14, 9, MADERA[1], 1.4);
    ctx.fillStyle = MADERA[0]; ctx.fillRect(x - 6.2, y - 7.3, 3, 7.6);
    var i;
    for (i = 0; i < 4; i++) box(ctx, x - 5.4 + i * 3, y - 11.5, 2, 3.5, CAL[0], 0.8);
    line(ctx, [x - 7, y - 3.5, x + 7, y - 3.5], 0.8, MADERA[2]);
  }
  function barrel(ctx, x, y) {
    function p() { ctx.beginPath(); ctx.moveTo(x - 5, y - 11); ctx.quadraticCurveTo(x - 7.6, y - 5, x - 5, y + 1); ctx.lineTo(x + 5, y + 1); ctx.quadraticCurveTo(x + 7.6, y - 5, x + 5, y - 11); ctx.closePath(); }
    p(); paint(ctx, MADERA[1]);
    ctx.fillStyle = MADERA[0]; ctx.fillRect(x - 5, y - 10, 2.6, 10);
    line(ctx, [x - 6.2, y - 8, x + 6.2, y - 8], 1.2, '#9a9a9e'); line(ctx, [x - 6.2, y - 2, x + 6.2, y - 2], 1.2, '#9a9a9e');
    p(); ink(ctx, 1.4);
    ctx.beginPath(); ctx.ellipse(x, y - 11, 5, 1.8, 0, 0, TAU); paint(ctx, MADERA[2], 1.1);
  }
  // Fusiles de repuesto, cargados y apoyados en su caballete
  function muskets(ctx, x, y) {
    var i;
    line(ctx, [x - 8, y + 1, x - 8, y - 10], 2.8); line(ctx, [x + 8, y + 1, x + 8, y - 10], 2.8);
    line(ctx, [x - 9, y - 9, x + 9, y - 9], 3.4); line(ctx, [x - 9, y - 9, x + 9, y - 9], 1.6, MADERA[0]);
    for (i = -1; i <= 1; i++) {
      var sx = x + i * 5;
      line(ctx, [sx - 1, y + 1, sx + 0.5, y - 6], 4.2); line(ctx, [sx - 1, y + 1, sx + 0.5, y - 6], 2.4, MADERA[0]);
      line(ctx, [sx + 0.5, y - 6, sx + 2.5, y - 20], 3); line(ctx, [sx + 0.5, y - 6, sx + 2.5, y - 20], 1.3, '#d9d9de');
    }
  }
  function sandbag(ctx, x, y) {
    ctx.beginPath(); ctx.ellipse(x, y, 5.4, 3.3, 0, 0, TAU); paint(ctx, BOLSA[1]);
    ctx.fillStyle = BOLSA[0]; ctx.beginPath(); ctx.ellipse(x - 1.4, y - 1.1, 2.8, 1.3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, 5.4, 3.3, 0, 0, TAU); ink(ctx, 1.2);
    line(ctx, [x + 2.6, y - 2.2, x + 3, y + 2.2], 0.7, BOLSA[2]);
  }

  // Detrás de la dotación: patas, escalera, zócalo, techo y baranda trasera
  function mangrulloFondo(ctx, pat, b, L, d) {
    var H = d.H, F = d.F, Wd = d.Wd, i, s;
    for (s = -1; s <= 1; s += 2) pole(ctx, [s * (Wd - 6), 1, s * (Wd - 8), -H + 4], 2.2, [MADERA[1], MADERA[2], MADERA[2]]);
    line(ctx, [-Wd + 3, -5, Wd - 7, -H + 8], 3.6); line(ctx, [-Wd + 3, -5, Wd - 7, -H + 8], 1.6, MADERA[1]);
    line(ctx, [Wd - 3, -5, -Wd + 7, -H + 8], 3.6); line(ctx, [Wd - 3, -5, -Wd + 7, -H + 8], 1.6, MADERA[1]);
    for (s = -1; s <= 1; s += 2) pole(ctx, [s * (Wd - 0.5), 6, s * (Wd - 4.5), -H + 3], 3.4, MADERA);
    if (b === 0 && L >= 2) sillares(ctx, -Wd - 4, Wd + 4, 7, L >= 3 ? -H * 0.56 : -H * 0.38, -Wd - 0.5, Wd + 0.5);
    // escalera
    pole(ctx, [-4, 6, -4, -H + 3], 1.2, MADERA); pole(ctx, [4, 6, 4, -H + 3], 1.2, MADERA);
    for (i = 0; i < 6; i++) { s = -1 - i * (H - 6) / 6; line(ctx, [-4, s, 4, s], 2.4); line(ctx, [-4, s, 4, s], 0.9, MADERA[0]); }
    if (b === 0 && L >= 3) {                                    // tronera en la piedra
      for (s = -1; s <= 1; s += 2) box(ctx, s * (Wd - 4) - 1.2, -H * 0.42, 2.4, 8, '#2a1c12', 1);
    }
    if (b === 0 && L >= 1) {
      // techo a cuatro aguas sobre dos horcones: paja y, en el III, teja
      for (s = -1; s <= 1; s += 2) pole(ctx, [s * (Wd - 1.5), F, s * (Wd - 1.5), F - 39], 2.2, MADERA);
      roof(ctx, Wd + 8, F - 39, F - 53, L >= 3 ? TEJA : PAJA, L >= 3);
    } else {
      // baranda de atrás
      for (s = -1; s <= 1; s += 2) pole(ctx, [s * (Wd - 1.5), F, s * (Wd - 1.5), F - 13], 2, MADERA);
      line(ctx, [-Wd + 1.5, F - 11, Wd - 1.5, F - 11], 3.4); line(ctx, [-Wd + 1.5, F - 11, Wd - 1.5, F - 11], 1.5, MADERA[1]);
    }
  }

  // Delante de la dotación: tablado, parapeto y lo que hay al pie
  function mangrulloFrente(ctx, pat, b, L, d, dis) {
    var H = d.H, F = d.F, Wd = d.Wd, i, x, s;
    var casaca = pat ? AZUL : ['#9cc6ea', '#74acdf', '#5285b8'], vivo = pat ? PUNZO[1] : CAL[0];
    if (b === 1 && L >= 3) {                                    // colgadura punzó con fusiles cruzados
      shape(ctx, [-14, F + 5, 14, F + 5, 14, F + 19, 7, F + 16, 0, F + 21, -7, F + 16, -14, F + 19], PUNZO[1], 1.4);
      ctx.fillStyle = PUNZO[2]; ctx.fillRect(7, F + 6, 6.2, 9.4);
      line(ctx, [-12.5, F + 7.6, 12.5, F + 7.6], 1, ORO[1]);
      for (s = -1; s <= 1; s += 2) { line(ctx, [-s * 6, F + 16, s * 6, F + 9.5], 2.8); line(ctx, [-s * 6, F + 16, s * 6, F + 9.5], 1.3, ORO[1]); }
    }
    // tablado: canto de la viga y tablas
    box(ctx, -Wd - 1, F, Wd * 2 + 2, 6, MADERA[1], 0);
    ctx.fillStyle = MADERA[0]; ctx.fillRect(-Wd - 1, F, Wd * 2 + 2, 1.8);
    ctx.fillStyle = MADERA[2]; ctx.fillRect(-Wd - 1, F + 4, Wd * 2 + 2, 2);
    for (x = -Wd + 5; x < Wd - 2; x += 7) line(ctx, [x, F + 1.8, x, F + 6], 0.8, MADERA[2]);
    path(ctx, [-Wd - 1, F, Wd + 1, F, Wd + 1, F + 6, -Wd - 1, F + 6]); ink(ctx, 1.6);

    if (b < 0) {
      for (s = -1; s <= 1; s += 2) pole(ctx, [s * Wd, F, s * Wd, F - 7], 2.4, MADERA);
      line(ctx, [-Wd, F - 5.5, Wd, F - 5.5], 3.4); line(ctx, [-Wd, F - 5.5, Wd, F - 5.5], 1.5, MADERA[0]);
    } else if (b === 0) {
      // Precisión: antepecho de tablas, después pintado con los colores del regimiento
      var h = 5.5;
      box(ctx, -Wd, F - h, Wd * 2, h, MADERA[1], 0);
      ctx.fillStyle = MADERA[0]; ctx.fillRect(-Wd, F - h, Wd * 0.34, h);
      ctx.fillStyle = MADERA[2]; ctx.fillRect(Wd * 0.5, F - h, Wd * 0.5, h);
      for (x = -Wd + 6; x < Wd - 2; x += 6) line(ctx, [x, F - h + 1, x, F - 0.5], 0.8, MADERA[2]);
      if (L >= 2) { ctx.fillStyle = casaca[1]; ctx.fillRect(-Wd, F - 4.4, Wd * 2, 3.2); ctx.fillStyle = vivo; ctx.fillRect(-Wd, F - 3.3, Wd * 2, 1.1); }
      path(ctx, [-Wd, F - h, Wd, F - h, Wd, F, -Wd, F]); ink(ctx, 1.6);
      box(ctx, -Wd - 1.5, F - h - 2, Wd * 2 + 3, 2.6, L >= 3 ? ORO[1] : MADERA[0], 1.2);
      if (L >= 3) {
        escudo(ctx, F - 2, pat, true);
        for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.arc(s * (Wd - 3), F - 2.8, 1.4, 0, TAU); paint(ctx, ORO[0], 0.9); }
      }
    } else {
      // Cadencia: estacas en punta; desde el II, bolsas de arena encima
      var n = Math.round(Wd * 2 / 5.6), w = Wd * 2 / n;
      for (i = 0; i < n; i++) {
        x = -Wd + i * w;
        shape(ctx, [x, F, x, F - 5, x + w / 2, F - 8, x + w, F - 5, x + w, F], i < 2 ? MADERA[0] : (i > n - 3 ? MADERA[2] : MADERA[1]), 1.2);
      }
      line(ctx, [-Wd, F - 2.4, Wd, F - 2.4], 2.4); line(ctx, [-Wd, F - 2.4, Wd, F - 2.4], 0.9, CAL[2]);
      if (L >= 2) {
        var m = Math.floor(Wd * 2 / 9.4);
        for (i = 0; i < m; i++) sandbag(ctx, -Wd + 4 + i * (Wd * 2 - 8) / (m - 1), F - 2.2);
        // dos bolsas más en las puntas, sin tapar a la dotación
        sandbag(ctx, -Wd + 2, F - 6.6); sandbag(ctx, Wd - 2, F - 6.6);
      }
    }

    // al pie de la torre
    if (b === 0 && L >= 2) target(ctx, -Wd - 6, -1, L >= 3 ? 4 : 2);
    if (b === 0 && L >= 3) rack(ctx, Wd + 7, true);
    if (b === 1 && L >= 1) crate(ctx, -Wd - 3, 7);
    if (b === 1 && L >= 2) barrel(ctx, Wd + 4, 6);
    if (b === 1 && L >= 3) muskets(ctx, -1, 7);
    if (b < 0) crate(ctx, Wd + 2, 7);

    if (dis) {                                           // fuera de combate: tablas rotas y escombros
      line(ctx, [-Wd + 4, F, -Wd + 7, F + 3, -Wd + 5, F + 6], 1.3);
      line(ctx, [Wd - 9, F - 8, Wd - 6, F - 3, Wd - 8, F + 2], 1.3);
      line(ctx, [Wd - 2, F + 6, Wd + 6, F + 22], 4.6); line(ctx, [Wd - 2, F + 6, Wd + 6, F + 22], 2.6, MADERA[1]);
      for (i = 0; i < 4; i++) shape(ctx, [-18 + i * 11, 9, -15 + i * 11, 4 + (i % 2) * 2, -10 + i * 11, 9], i % 2 ? MADERA[1] : PIEDRA[1], 1);
    }
  }

  var MANGRULLOS = {};
  var MBOX = { x: -48, y: -118, w: 96, h: 132 };
  function mangrullo(ctx, key, res, paintIt) {
    var cv = MANGRULLOS[key];
    if (!cv) {
      cv = MANGRULLOS[key] = document.createElement('canvas');
      cv.width = Math.ceil(MBOX.w * res); cv.height = Math.ceil(MBOX.h * res);
      var x = cv.getContext('2d');
      x.setTransform(res, 0, 0, res, -MBOX.x * res, -MBOX.y * res);
      x.lineCap = 'round'; x.lineJoin = 'round';
      paintIt(x);
    }
    ctx.drawImage(cv, MBOX.x, MBOX.y, MBOX.w, MBOX.h);
  }

  /* Dotación: cada tirador guarda su `o` (rig.js suaviza ahí el paso entre poses). Todo lo que
   * se ve sale del estado de la torre; acá no se decide nada. */
  function crew(ctx, tw, b, L, t, d) {
    var act = tw.g ? tw.g.lvl.act : 0, key = act + '.' + b + '.' + L, i;
    if (tw.crewKey !== key) {
      var look = TD.riflemanLook(act, b, L);
      tw.crewKey = key; tw.crew = [];
      for (i = 0; i < d.n; i++) { var c = {}, k; for (k in look) c[k] = look[k]; tw.crew.push(c); }
    }
    var dis = tw.disT > 0, built = tw.buildT > 0 ? (0.35 - tw.buildT) / 0.35 : 1;
    if (built < 0) return;                                       // todavía están subiendo
    var cheer = !dis && tw.cheerT > 0 && !(tw.since < 0.4) ? 1 - tw.cheerT / 1.2 : -1;
    var cast = !dis && tw.castT > 0 && tw.castT < 0.4 ? 1 - tw.castT / 0.4 : -1;
    var busy = cheer >= 0 || cast >= 0;
    for (i = 0; i < d.n; i++) {
      var o = tw.crew[i];
      o.t = t + i * 0.7; o.face = tw.face; o.walk = false; o.fw = 1;
      o.spawn = built < 1 ? built : -1; o.cast = cast; o.cheer = cheer; o.dizzy = dis;
      o.aimUp = dis || busy ? 0 : (tw.aimU != null ? tw.aimU : 1);
      o.aimA = tw.aimL != null ? tw.aimL : 0.15;
      o.kick = busy ? 0 : tw.recoil;
      o.antic = o.aimUp > 0.5 && tw.tgt && tw.cd < 0.3 ? 1 - Math.max(0, tw.cd) / 0.3 : 0;   // contiene el aire
      o.reload = !dis && !busy && tw.reload != null && tw.reload >= 0 ? (tw.reload + i * 0.17) % 1 : -1;
      // sin blancos hace rato, cada uno se da vuelta a mirar el campo
      var q = ((t + i * 2.3) / 8) % 1;
      o.view = !dis && !busy && tw.g && !tw.tgt && tw.since > 3 && o.reload < 0 && q > 0.62 && q < 0.86 ? 1 : 0;
      D.unit(ctx, (i - (d.n - 1) / 2) * 11, d.F + (dis ? 17 : 0), o);
    }
  }
  /* Apuntando hacia abajo el parapeto taparía el caño (y el fogonazo saldría de la nada): se vuelve
   * a dibujar, por delante, solo la franja que queda adelante de cada tirador. */
  function crewBarrels(ctx, tw, d) {
    var i;
    if (!tw.crew || tw.disT > 0 || tw.buildT > 0) return;
    for (i = 0; i < tw.crew.length; i++) {
      var o = tw.crew[i], sx = (i - (d.n - 1) / 2) * 11;
      if (!(o.aimUp > 0.5 && o.aimA > 0.2 && o.reload < 0)) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(o.face < 0 ? sx - 26 : sx + 7, d.F - 17, 19, 30); ctx.clip();
      D.unit(ctx, sx, d.F, o);
      ctx.restore();
    }
  }

  // Andamio que se ve mientras se levanta la torre
  function andamio(ctx, d, a) {
    var W = d.Wd + 7, top = d.F - 16, s;
    ctx.save(); ctx.globalAlpha *= a;
    for (s = -1; s <= 1; s += 2) pole(ctx, [s * W, 8, s * W, top], 1.8, PAJA);
    [-14, d.F + 12].forEach(function (y) { line(ctx, [-W - 3, y, W + 3, y], 4.4); line(ctx, [-W - 3, y, W + 3, y], 2.4, PAJA[1]); });
    line(ctx, [-W, 4, W, d.F + 12], 2.4); line(ctx, [-W, 4, W, d.F + 12], 0.9, PAJA[0]);
    ctx.restore();
  }

  function towerTiradores(ctx, tw, b, L, t) {
    var pat = !(tw.g && tw.g.lvl.act > 0);                       // sin partida (menús): Acto I
    var cols = pat ? [AZUL[1], PUNZO[1]] : ['#74acdf', CAL[0]];
    var d = towerDims(b, L), H = d.H, F = d.F, Wd = d.Wd, dis = tw.disT > 0;
    var m = ctx.getTransform(), res = Math.ceil(Math.sqrt(m.a * m.a + m.b * m.b) * 4) / 4;
    var key = [pat, b, L, dis, res].join();
    mangrullo(ctx, key + 'f', res, function (x) { mangrulloFondo(x, pat, b, L, d); });
    if (b === 0 && L >= 3) D.flagPole(ctx, Wd - 1.5, F - 39, 15, D.natFlag(), t, 15, 9, 1);
    if (b === 1 && L >= 3) D.flagPole(ctx, Wd - 1, F - 6, 42, D.natFlag(), t, 14, 9, 1);
    if (dis) {                                                   // agachados detrás del parapeto
      ctx.save(); ctx.beginPath(); ctx.rect(-60, -200, 120, 200 + F); ctx.clip();
      crew(ctx, tw, b, L, t, d);
      ctx.restore();
    } else crew(ctx, tw, b, L, t, d);
    mangrullo(ctx, key + 'd', res, function (x) { mangrulloFrente(x, pat, b, L, d, dis); });
    crewBarrels(ctx, tw, d);

    if (b < 0) { line(ctx, [-Wd, F - 9, -Wd, F - 22], 2.4); line(ctx, [-Wd, F - 9, -Wd, F - 22], 0.9, MADERA[0]); pennant(ctx, -Wd, F - 22, t, cols); }
    if (b === 1 && L >= 1 && L < 3) { line(ctx, [-Wd, F - 8, -Wd, F - 22 - L * 4], 2.4); line(ctx, [-Wd, F - 8, -Wd, F - 22 - L * 4], 0.9, MADERA[0]); pennant(ctx, -Wd, F - 22 - L * 4, t, cols); }
    if (tw.buildT > 0) andamio(ctx, d, Math.min(1, tw.buildT / 0.2));
  }

  D.tower = function (ctx, tw) {
    var x = tw.x, y = tw.y;
    D.shadow(ctx, x, y + 5, 30, 10);
    ctx.save();
    ctx.translate(x, y);
    // aparece con un rebote al construirse o mejorarse; tiembla un poco si la golpean
    if (tw.popT > 0) {
      var q = 1 - tw.popT / 0.4, c = 1.7, qq = q - 1;
      var sy = 0.55 + 0.45 * (1 + qq * qq * ((c + 1) * qq + c));
      ctx.scale(1 + (1 - sy) * 0.5, sy);
    }
    if (tw.hurtT > 0) ctx.translate(Math.sin(tw.hurtT * 80) * tw.hurtT * 6, 0);
    if (tw.disT > 0) ctx.globalAlpha = 0.75;
    switch (tw.key) {
      case 'tiradores': towerTiradores(ctx, tw, tw.branch, tw.level, tw.anim); break;
      case 'artilleria': towerArtilleria(ctx, tw, tw.branch, tw.level, tw.anim); break;
      case 'granaderos': towerGranaderos(ctx, tw, tw.branch, tw.level, tw.anim); break;
      default: towerGauchos(ctx, tw, tw.branch, tw.level, tw.anim); break;
    }
    ctx.restore();
    // galones de nivel
    if (tw.level > 0) {
      var i;
      for (i = 0; i < tw.level; i++) {
        ctx.fillStyle = D.GOLD; ctx.strokeStyle = D.INK; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x - 8 + i * 8 - 3.5, y + 13); ctx.lineTo(x - 8 + i * 8, y + 9.5); ctx.lineTo(x - 8 + i * 8 + 3.5, y + 13); ctx.lineTo(x - 8 + i * 8, y + 11.5); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }
    if (tw.buffT > 0) {
      ctx.strokeStyle = 'rgba(116,172,223,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 30 + Math.sin(tw.anim * 6) * 2, 12, 0, 0, TAU); ctx.stroke();
    }
    if (tw.disT > 0) {
      var top = Math.max(y - D.towerTop(tw), 30);
      D.hpBar(ctx, x, top, 34, 1 - tw.disT / 5, '#9a9a9a');
      D.textO(ctx, 'fuera de combate', x, top - 6, 11, '#f0d8c8');
    } else if (tw.hp < tw.maxHp - 1) {
      D.hpBar(ctx, x, Math.max(y - D.towerTop(tw), 30), 34, tw.hp / tw.maxHp, D.CELESTE);
    }
  };

  // Vista previa de torre (para la enciclopedia o botones)
  D.towerPreview = function (ctx, key, branch, level, x, y, s, t) {
    var fake = { x: 0, y: 0, key: key, branch: branch, level: level, anim: t || 0, aim: -0.4, face: 1, recoil: 0, shots: 0, disT: 0, buffT: 0, hp: 1, maxHp: 1 };
    if (key === 'tiradores') s *= 0.9;          // con el penacho, a tamaño pleno se metería en el renglón de arriba
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    D.tower(ctx, fake);
    ctx.restore();
  };

  /* ---------------- Fondos ---------------- */
  function distPaths(paths, x, y, navalToo) {
    var best = Infinity, i;
    for (i = 0; i < paths.length; i++) {
      if (paths[i].naval && !navalToo) continue;
      var d = paths[i].nearest(x, y).dist;
      if (d < best) best = d;
    }
    return best;
  }
  function distSlots(slots, x, y) {
    var best = Infinity, i;
    for (i = 0; i < slots.length; i++) {
      var d = TD.dist(x, y, slots[i].x, slots[i].y);
      if (d < best) best = d;
    }
    return best;
  }

  function strokePath(ctx, path, width, color) {
    var i, pts = path.pts;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  function tree(ctx, x, y, r, rnd, dark) {
    ctx.fillStyle = 'rgba(30,20,10,0.22)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 3, r * 0.9, r * 0.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a3b22'; ctx.fillRect(x - 2, y - r * 0.6, 4, r * 0.7);
    ctx.fillStyle = dark ? '#4a6e30' : '#5f8a3a';
    ctx.beginPath(); ctx.arc(x, y - r, r, 0, TAU); ctx.arc(x - r * 0.6, y - r * 0.6, r * 0.7, 0, TAU); ctx.arc(x + r * 0.6, y - r * 0.7, r * 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,210,0.16)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 1.25, r * 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,20,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y - r, r, 0.2, Math.PI - 0.2); ctx.stroke();
  }

  function house(ctx, x, y, w, h, rnd) {
    var walls = ['#efe6cf', '#e9dcc0', '#f3ead6', '#e3d2b0', '#ead8b8'];
    var tile = rnd() < 0.4;
    ctx.fillStyle = 'rgba(30,20,10,0.25)'; ctx.fillRect(x - w / 2 + 4, y - h / 2 + 5, w, h);
    // techo (vista superior)
    ctx.fillStyle = tile ? (rnd() < 0.5 ? '#a8513a' : '#b55f42') : '#d6c8a4';
    ctx.fillRect(x - w / 2, y - h / 2, w, h * 0.6);
    ctx.strokeStyle = D.INK2; ctx.lineWidth = 1.2; ctx.strokeRect(x - w / 2, y - h / 2, w, h * 0.6);
    var i;
    if (tile) {
      ctx.strokeStyle = 'rgba(90,36,24,0.6)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); for (i = 1; i < 4; i++) { ctx.moveTo(x - w / 2, y - h / 2 + i * h * 0.15); ctx.lineTo(x + w / 2, y - h / 2 + i * h * 0.15); } ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(107,82,54,0.5)'; ctx.lineWidth = 1;
      ctx.strokeRect(x - w / 2 + 3, y - h / 2 + 3, w - 6, h * 0.6 - 6);       // azotea con pretil
    }
    // frente
    ctx.fillStyle = walls[(rnd() * walls.length) | 0];
    ctx.fillRect(x - w / 2, y - h / 2 + h * 0.6, w, h * 0.4);
    ctx.strokeStyle = D.INK2; ctx.lineWidth = 1.2; ctx.strokeRect(x - w / 2, y - h / 2 + h * 0.6, w, h * 0.4);
    ctx.fillStyle = '#5a3b22';
    var dx = x - w / 2 + 6 + rnd() * (w - 18);
    ctx.fillRect(dx, y + h / 2 - h * 0.28, 6, h * 0.28);
    ctx.fillStyle = '#3d2a1c';
    for (i = 0; i < 3; i++) {
      var wx = x - w / 2 + 5 + i * (w - 14) / 2;
      if (Math.abs(wx - dx) > 7) ctx.fillRect(wx, y + h / 2 - h * 0.27, 4, h * 0.14);
    }
  }

  function rock(ctx, x, y, r, rnd) {
    ctx.fillStyle = 'rgba(30,20,10,0.2)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 2, r, r * 0.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rnd() < 0.5 ? '#8e877d' : '#7f786f';
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x - r * 0.6, y - r * 0.8); ctx.lineTo(x + r * 0.1, y - r * 1.1); ctx.lineTo(x + r * 0.8, y - r * 0.6); ctx.lineTo(x + r, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4f4a44'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.8); ctx.lineTo(x + r * 0.1, y - r * 1.1); ctx.lineTo(x - r * 0.1, y - r * 0.4); ctx.closePath(); ctx.fill();
  }

  function peak(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(30,20,10,0.2)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + 2, w * 0.55, h * 0.12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#857d74';
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6f675f';
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w * 0.1, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f4f0';
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - w * 0.17, y - h * 0.62); ctx.lineTo(x - w * 0.06, y - h * 0.7); ctx.lineTo(x + w * 0.03, y - h * 0.58); ctx.lineTo(x + w * 0.1, y - h * 0.7); ctx.lineTo(x + w * 0.18, y - h * 0.62);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4f4a44'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.stroke();
  }

  function grassTuft(ctx, x, y, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 5, y - 6); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.moveTo(x + 3, y); ctx.lineTo(x + 5, y - 6); ctx.stroke();
  }

  D.WATER_Y = 414;      // comienzo del agua en los niveles de río
  D.CLIFF_Y = 392;      // borde de la barranca

  D.background = function (g) {
    var c = document.createElement('canvas');
    c.width = TD.W; c.height = TD.H;
    var ctx = c.getContext('2d');
    var lvl = g.lvl, th = lvl.theme, paths = g.paths, slots = g.slots;
    var rnd = TD.rng(4242 + g.idx * 977);
    var i, x, y, gr;
    var W = TD.W, H = TD.H;

    // --- suelo ---
    gr = ctx.createLinearGradient(0, 0, 0, H);
    if (th === 'ciudad') { gr.addColorStop(0, '#cdb07a'); gr.addColorStop(1, '#bd9d66'); }
    else if (th === 'montana') { gr.addColorStop(0, '#b9b2a8'); gr.addColorStop(1, '#9d968c'); }
    else { gr.addColorStop(0, '#b9be74'); gr.addColorStop(1, '#a3ac60'); }
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    // manchas para dar textura de acuarela
    for (i = 0; i < 170; i++) {
      x = rnd() * W; y = rnd() * H;
      ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,245,200,0.07)' : 'rgba(60,40,10,0.06)';
      ctx.beginPath(); ctx.ellipse(x, y, 20 + rnd() * 60, 10 + rnd() * 30, rnd() * 3, 0, TAU); ctx.fill();
    }

    // --- agua ---
    if (th === 'rio') {
      gr = ctx.createLinearGradient(0, D.WATER_Y, 0, H);
      gr.addColorStop(0, '#8fb3b4'); gr.addColorStop(1, '#5d8fa0');
      ctx.fillStyle = gr; ctx.fillRect(0, D.WATER_Y, W, H - D.WATER_Y);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (i = 0; i < 90; i++) {
        x = rnd() * W; y = D.WATER_Y + 14 + rnd() * (H - D.WATER_Y - 20);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 3, x + 22, y); ctx.stroke();
      }
      // barranca
      gr = ctx.createLinearGradient(0, D.CLIFF_Y, 0, D.WATER_Y + 6);
      gr.addColorStop(0, '#a08453'); gr.addColorStop(1, '#6f5836');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, D.CLIFF_Y);
      for (x = 0; x <= W; x += 40) ctx.lineTo(x, D.CLIFF_Y + Math.sin(x * 0.03) * 3);
      ctx.lineTo(W, D.WATER_Y + 4);
      for (x = W; x >= 0; x -= 40) ctx.lineTo(x, D.WATER_Y + 4 + Math.sin(x * 0.05) * 3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(50,35,15,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); for (x = 6; x < W; x += 13) { ctx.moveTo(x, D.CLIFF_Y + 3); ctx.lineTo(x - 3 + rnd() * 6, D.WATER_Y + 2); } ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, D.WATER_Y + 6); for (x = 0; x <= W; x += 20) ctx.lineTo(x, D.WATER_Y + 6 + Math.sin(x * 0.08) * 2); ctx.stroke();
      // cadenas sobre barcazas
      if (lvl.chainX) {
        var cx = lvl.chainX;
        ctx.strokeStyle = '#2e2a28'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx, D.WATER_Y - 6);
        for (y = D.WATER_Y + 26; y < H + 30; y += 46) ctx.quadraticCurveTo(cx - 9, y - 23, cx, y);
        ctx.stroke();
        ctx.setLineDash([3, 3]); ctx.strokeStyle = '#6a625c'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(cx, D.WATER_Y - 6);
        for (y = D.WATER_Y + 26; y < H + 30; y += 46) ctx.quadraticCurveTo(cx - 9, y - 23, cx, y);
        ctx.stroke(); ctx.setLineDash([]);
        for (y = D.WATER_Y + 26; y < H; y += 46) {
          ctx.fillStyle = '#4a3320';
          ctx.beginPath(); ctx.moveTo(cx - 20, y - 4); ctx.lineTo(cx + 20, y - 4); ctx.lineTo(cx + 15, y + 5); ctx.lineTo(cx - 15, y + 5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1; ctx.stroke();
          ctx.strokeStyle = '#3d2a1c'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(cx, y - 4); ctx.lineTo(cx, y - 15); ctx.stroke();
        }
        // poste de amarre en la costa
        ctx.fillStyle = '#3d2a1c'; ctx.fillRect(cx - 3, D.CLIFF_Y - 12, 6, 14);
      }
    }
    if (th === 'costa') {
      gr = ctx.createLinearGradient(0, 0, 80, 0);
      gr.addColorStop(0, '#5d8fa0'); gr.addColorStop(1, '#8fb3b4');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(0, 0);
      for (y = 0; y <= H; y += 30) ctx.lineTo(58 + Math.sin(y * 0.02) * 14, y);
      ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d9cfa0'; ctx.lineWidth = 6;
      ctx.beginPath(); for (y = 0; y <= H; y += 30) { if (y === 0) ctx.moveTo(58, 0); else ctx.lineTo(58 + Math.sin(y * 0.02) * 14, y); } ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5;
      for (i = 0; i < 26; i++) { x = rnd() * 40; y = rnd() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 3, x + 14, y); ctx.stroke(); }
    }

    // --- caminos de tierra ---
    var edge = th === 'montana' ? '#6f675e' : '#8c7046';
    var fill = th === 'montana' ? '#cfc5b4' : (th === 'ciudad' ? '#dcc594' : '#d2b47c');
    for (i = 0; i < paths.length; i++) if (!paths[i].naval) strokePath(ctx, paths[i], 48, edge);
    for (i = 0; i < paths.length; i++) if (!paths[i].naval) strokePath(ctx, paths[i], 42, fill);
    // huellas / adoquines
    for (i = 0; i < paths.length; i++) {
      if (paths[i].naval) continue;
      var d, tmp = {};
      for (d = 6; d < paths[i].length; d += 9) {
        var p = paths[i].at(d, tmp);
        var off = (rnd() - 0.5) * 34;
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(90,60,25,0.16)' : 'rgba(255,245,210,0.2)';
        ctx.beginPath(); ctx.ellipse(p.x - Math.sin(p.ang) * off, p.y + Math.cos(p.ang) * off, 2 + rnd() * 3, 1.5 + rnd() * 1.5, p.ang, 0, TAU); ctx.fill();
      }
    }

    // --- decorados ---
    if (th === 'ciudad') {
      var gx, gy;
      for (gy = 76; gy < 640; gy += 54) {
        for (gx = 30 + ((gy / 54) | 0) % 2 * 14; gx < W; gx += 66) {
          x = gx + (rnd() - 0.5) * 8; y = gy + (rnd() - 0.5) * 6;
          if (distPaths(paths, x, y) < 60 || distSlots(slots, x, y) < 52) { rnd(); continue; }
          if (rnd() < 0.12) tree(ctx, x, y + 12, 11 + rnd() * 4, rnd, true);
          else house(ctx, x, y, 50 + rnd() * 10, 38 + rnd() * 8, rnd);
        }
      }
    } else if (th === 'montana') {
      for (i = 0; i < 26; i++) {
        x = rnd() * W; y = 90 + rnd() * 540;
        if (distPaths(paths, x, y - 20) < 95 || distPaths(paths, x, y) < 70 || distSlots(slots, x, y - 20) < 85) continue;
        peak(ctx, x, y, 90 + rnd() * 70, 70 + rnd() * 60);
      }
      for (i = 0; i < 90; i++) {
        x = rnd() * W; y = 60 + rnd() * 580;
        if (distPaths(paths, x, y) < 38 || distSlots(slots, x, y) < 40) continue;
        rock(ctx, x, y, 6 + rnd() * 9, rnd);
      }
      for (i = 0; i < 40; i++) {
        x = rnd() * W; y = 60 + rnd() * 580;
        if (distPaths(paths, x, y) < 40) continue;
        ctx.fillStyle = 'rgba(250,250,246,0.55)';
        ctx.beginPath(); ctx.ellipse(x, y, 14 + rnd() * 20, 5 + rnd() * 7, rnd(), 0, TAU); ctx.fill();
      }
    } else {
      var maxY = th === 'rio' ? D.CLIFF_Y - 10 : 640;
      var minX = th === 'costa' ? 90 : 0;
      for (i = 0; i < 260; i++) {
        x = minX + rnd() * (W - minX); y = 56 + rnd() * (maxY - 56);
        if (distPaths(paths, x, y) < 30) continue;
        grassTuft(ctx, x, y, rnd() < 0.5 ? '#7d9146' : '#8f9a4e');
      }
      for (i = 0; i < (th === 'rio' ? 44 : 70); i++) {
        x = minX + rnd() * (W - minX); y = 70 + rnd() * (maxY - 70);
        if (distPaths(paths, x, y) < 52 || distPaths(paths, x, y - 16) < 46 || distSlots(slots, x, y - 8) < 56) continue;
        tree(ctx, x, y, 10 + rnd() * 9, rnd, rnd() < 0.5);
      }
      if (th === 'costa') {
        // convento junto a la salida
        var vx = 0, vy = 0, cand = [[1150, 150], [1140, 590], [900, 110], [640, 100], [880, 600], [400, 100]], ci;
        for (ci = 0; ci < cand.length; ci++) {
          var qx = cand[ci][0], qy = cand[ci][1];
          if (distPaths(paths, qx, qy) > 80 && distPaths(paths, qx - 50, qy + 20) > 60 && distPaths(paths, qx + 50, qy + 20) > 60 &&
              distSlots(slots, qx, qy + 10) > 100 && distSlots(slots, qx - 50, qy + 20) > 60 && distSlots(slots, qx + 50, qy + 20) > 60) { vx = qx; vy = qy; break; }
        }
        if (vx) {
          ctx.fillStyle = 'rgba(30,20,10,0.25)'; ctx.fillRect(vx - 56, vy - 26, 120, 64);
          ctx.fillStyle = '#efe6cf'; ctx.fillRect(vx - 60, vy - 30, 120, 60);
          ctx.strokeStyle = D.INK2; ctx.lineWidth = 1.5; ctx.strokeRect(vx - 60, vy - 30, 120, 60);
          ctx.fillStyle = '#a8513a'; ctx.fillRect(vx - 62, vy - 34, 124, 12); ctx.strokeRect(vx - 62, vy - 34, 124, 12);
          ctx.fillStyle = '#efe6cf'; ctx.fillRect(vx + 30, vy - 74, 26, 44); ctx.strokeRect(vx + 30, vy - 74, 26, 44);
          ctx.fillStyle = '#a8513a'; ctx.beginPath(); ctx.moveTo(vx + 27, vy - 74); ctx.lineTo(vx + 43, vy - 92); ctx.lineTo(vx + 59, vy - 74); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#3d2a1c'; ctx.beginPath(); ctx.arc(vx + 43, vy - 58, 5, Math.PI, TAU); ctx.fillRect(vx + 38, vy - 58, 10, 9); ctx.fill();
          for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(vx - 46 + i * 17, vy + 8, 5, Math.PI, TAU); ctx.fill(); ctx.fillRect(vx - 51 + i * 17, vy + 8, 10, 12); }
          ctx.strokeStyle = D.INK; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(vx + 43, vy - 92); ctx.lineTo(vx + 43, vy - 104); ctx.moveTo(vx + 39, vy - 100); ctx.lineTo(vx + 47, vy - 100); ctx.stroke();
        }
        // botes varados en la costa
        for (i = 0; i < paths.length; i++) {
          var sp = paths[i].pts[0];
          ctx.fillStyle = '#4a3320';
          ctx.beginPath(); ctx.moveTo(sp[0] - 34, sp[1] + 14); ctx.lineTo(sp[0] + 6, sp[1] + 14); ctx.lineTo(sp[0] + 1, sp[1] + 24); ctx.lineTo(sp[0] - 30, sp[1] + 24); ctx.closePath(); ctx.fill();
        }
      }
      if (th === 'rio') {
        // botes de desembarco al pie de los caminos que nacen en la costa
        for (i = 0; i < paths.length; i++) {
          if (paths[i].naval) continue;
          var s0 = paths[i].pts[0];
          if (s0[1] > D.CLIFF_Y) {
            ctx.fillStyle = '#4a3320';
            ctx.beginPath(); ctx.moveTo(s0[0] - 22, s0[1] + 12); ctx.lineTo(s0[0] + 22, s0[1] + 12); ctx.lineTo(s0[0] + 16, s0[1] + 22); ctx.lineTo(s0[0] - 16, s0[1] + 22); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1; ctx.stroke();
          }
        }
      }
    }

    // viñeta de pergamino
    gr = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
    gr.addColorStop(0, 'rgba(60,40,15,0)'); gr.addColorStop(1, 'rgba(60,40,15,0.28)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    return c;
  };

})();
