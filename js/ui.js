/* ============================================================
 * ui.js — pantallas y HUD, todo dibujado en el canvas:
 * menú, selección de héroe, mapa de campaña, enciclopedia, condecoraciones,
 * HUD de batalla, pausa, victoria, derrota y tutorial.
 * Interfaz en modo inmediato: cada cuadro se dibujan los botones
 * y se registran sus zonas de clic.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, K = TD.Skin;
  var TAU = Math.PI * 2;
  // W y H son el tamaño de la vista: 1280x720 en PC y tablet; en celular (modo compacto, C)
  // 480 de alto y un ancho variable. Se actualizan en cada cuadro (ver syncView).
  var V = TD.View, W = TD.W, H = TD.H, C = false;
  function syncView() { W = V.w; H = V.h; C = V.compact; }

  var UI = {
    screen: 'menu', t: 0, zones: [], mx: -999, my: -999,
    game: null, modal: null, modalT: 0, starSnd: 0, winSnd: false, settings: false, drag: null,
    mapSel: 0, encyTab: 0, encySel: 0, confirmReset: 0,
    tut: null, heroBack: 'menu',
    logTab: 0, logBack: 'menu', logNew: {}, logFocus: null,
    heroSel: -1, logPage: 0, iosHelp: false, creditos: false,     // solo para el diseño compacto / instalación
    buildOpen: false, infoKey: '', infoT: 0
  };
  TD.UI = UI;

  /* ---------------- sistema de botones ---------------- */
  // Transformación en curso (escala + desplazamiento): permite dibujar un bloque achicado
  // o el mundo dentro de un recuadro, con sus botones y zonas de clic en el lugar correcto.
  var TF = { s: 1, x: 0, y: 0 };
  function push(ctx, s, x, y) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); TF.s = s; TF.x = x; TF.y = y; }
  function pop(ctx) { ctx.restore(); TF.s = 1; TF.x = 0; TF.y = 0; }

  UI.zone = function (x, y, w, h, cb) {
    UI.zones.push({ x: x * TF.s + TF.x, y: y * TF.s + TF.y, w: w * TF.s, h: h * TF.s, cb: cb || null });
  };

  UI.hover = function (x, y, w, h) {
    var mx = (UI.mx - TF.x) / TF.s, my = (UI.my - TF.y) / TF.s;
    return mx >= x && mx <= x + w && my >= y && my <= y + h;
  };

  UI.button = function (ctx, x, y, w, h, label, cb, o) {
    o = o || {};
    var hov = !o.disabled && UI.hover(x, y, w, h), size = o.size || 18;
    K.button(ctx, x, y, w, h, hov, o);
    if (label) {
      var light = K.dark(o);
      K.label(ctx, label, x + w / 2, y + h / 2 + size * 0.34 - (h >= 30 ? 1.5 : 0) - (hov ? 1 : 0), w - (K.studs(w, h, o) ? 56 : 14), size,
        o.disabled ? D.INK2 : (o.color || (light ? D.BLANCO : D.INK)), 'center', light);
    }
    UI.zone(x, y, w, h, o.disabled ? null : cb);
    return hov;
  };

  // Texto de una línea que se achica hasta entrar en maxW
  function fit(ctx, s, x, y, maxW, size, color, align, bold, italic) {
    D.font(ctx, size, bold, italic);
    while (size > 9 && ctx.measureText(s).width > maxW) { size -= 1; D.font(ctx, size, bold, italic); }
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color || D.INK;
    ctx.fillText(s, x, y);
  }

  // Cuántos renglones ocupa s con la fuente ya puesta
  function countLines(ctx, s, maxW) {
    var words = String(s).split(' '), line = '', n = 0, i, test;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (line && ctx.measureText(test).width > maxW) { n++; line = words[i]; } else line = test;
    }
    return n + (line ? 1 : 0);
  }

  // Texto con saltos de línea que se achica hasta entrar en maxLines renglones
  function wrapMax(ctx, s, x, y, maxW, lh, size, color, maxLines, align, bold, italic) {
    var k = 1;
    D.font(ctx, size, bold, italic);
    while (size * k > 9.5 && countLines(ctx, s, maxW) > maxLines) { k -= 0.04; D.font(ctx, size * k, bold, italic); }
    return D.wrap(ctx, s, x, y, maxW, lh * k, size * k, color, align, bold, italic);
  }

  function dim(ctx, a) {
    ctx.fillStyle = 'rgba(30,20,10,' + (a == null ? 0.55 : a) + ')';
    ctx.fillRect(0, 0, W, H);
    UI.zones.length = 0;
    UI.zone(0, 0, W, H, null);       // el modal bloquea los clics de abajo
  }

  function heroKey() { return TD.Save.data.hero || 'sanmartin'; }

  /* ---------------- navegación ---------------- */
  // Todo cambio de pantalla pasa por un fundido breve
  UI.go = function (screen) {
    TD.Juice.transition(function () { goNow(screen); });
  };
  function goNow(screen) {
    TD.Logros.flush();                 // contadores de la batalla que se deja
    UI.screen = screen; UI.modal = null; UI.confirmReset = 0; UI.settings = false;
    UI.iosHelp = false; UI.creditos = false; UI.heroSel = -1; UI.logPage = 0; UI.buildOpen = false;
    if (screen !== 'game') UI.game = null;
  }

  // Libro de condecoraciones: se abre en el metal que tenga medallas recién ganadas
  UI.openLogros = function (from) {
    UI.logBack = from;
    TD.Juice.transition(function () {
      var L = TD.Logros, n;
      for (n = 2; n >= 0; n--) if (L.count(n).fresh) UI.logTab = n;
      UI.logNew = L.markSeen();
      UI.logFocus = null;                       // la primera medalla nueva del metal: el libro abre en su página
      for (n = 0; n < L.list.length; n++) if (L.list[n].tier === UI.logTab && UI.logNew[L.list[n].id]) { UI.logFocus = L.list[n].id; break; }
      goNow('logros');
    });
  };

  UI.startLevel = function (idx) {
    TD.Juice.transition(function () { startNow(idx); });
  };
  function startNow(idx) {
    TD.Logros.flush();
    UI.game = new TD.Game(idx, heroKey());
    UI.screen = 'game'; UI.buildOpen = false; UI.infoKey = '';
    UI.modal = 'brief'; UI.modalT = 0;
    UI.tut = (TD.levelDef(idx).tutorial && !TD.Save.data.tutorialDone) ? { step: 0, t: 0 } : null;
  }

  // Cambia la dificultad (también en plena batalla: rige desde ese mismo instante)
  UI.setDiff = function (key) {
    var g = UI.game;
    if (!TD.DIFFS[key] || TD.diffKey() === key) return;
    TD.Save.data.diff = key; TD.Save.save();
    if (UI.screen === 'game' && g) {
      if (g.state !== 'won' && g.state !== 'lost') g.setDiff(key);
      TD.Audio.play('click');
    }
  };

  // Botón con el emblema de la dificultad actual: abre los ajustes
  function diffChip(ctx, x, y, w, h, label, size) {
    var key = TD.diffKey(), hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov);
    D.diffIcon(ctx, key, x + h / 2 + 2, y + h / 2 - 1, (h - 8) / 54, false, hov ? Math.sin(UI.t * 9) * 0.12 : 0);
    K.label(ctx, label + TD.DIFFS[key].name, x + h + 6, y + h / 2 + size * 0.34 - 1, w - h - 14, size, D.INK, 'left');
    UI.zone(x, y, w, h, function () { UI.settings = true; if (UI.screen === 'game') TD.Audio.play('click'); });
  }

  /* ---------------- el mundo dentro de la vista ---------------- */
  // Diseño compacto de batalla: el mapa ocupa toda la pantalla debajo de la barra superior (CT).
  // Lo demás flota encima y solo cuando hace falta: el héroe abajo a la izquierda, el botón
  // «Construir» abajo a la derecha y una bandeja (CSH de alto) con las torres o las mejoras,
  // que se abre al tocar un solar, una torre o ese botón. El mundo de 1280x720 se achica lo
  // justo para que entre lo mismo que dejan ver las barras del diseño clásico.
  var CT = 46, CSH = 100;
  var WT = { f: 1, ox: 0, oy: 0, ax: 0, ay: 0, aw: TD.W, ah: TD.H };
  // Desde qué altura del mundo se muestra: con la lupa las torres crecen hacia arriba, así que la
  // ventana sube todo lo que deje el solar o el camino de más abajo de ese nivel.
  function ventana(g, vis) {
    if (!g) return TD.TOP_H;
    if (g.ventana == null) {
      var y1 = 0, z = TD.LUPA, i, p, q = {}, d;
      g.slots.forEach(function (s) { y1 = Math.max(y1, s.y + TD.corrido(s).y + 17 * z.tropa); });
      for (i = 0; i < g.paths.length; i++) {
        p = g.paths[i];
        for (d = 0; d < p.length; d += 20) { p.at(d, q); if (q.x > 0 && q.x < TD.W) y1 = Math.max(y1, q.y + (p.naval ? 34 : 24 * z.camino)); }
      }
      g.ventana = TD.clamp(y1 + 6 - vis, 14, TD.TOP_H);
    }
    return g.ventana;
  }
  function worldLayout() {
    if (!C) { V.top = TD.TOP_H; WT.f = 1; WT.ox = 0; WT.oy = 0; WT.ax = 0; WT.ay = 0; WT.aw = W; WT.ah = H; return WT; }
    var vis = TD.BAR_Y - 28 - TD.TOP_H;                 // alto del mundo que queda a la vista en el diseño clásico
    var ah = H - CT, f = Math.min(W / TD.W, ah / vis);
    WT.f = f; WT.ay = CT; WT.ah = ah;
    WT.ox = (W - TD.W * f) / 2;
    V.top = ventana(UI.game, vis);
    WT.oy = CT + (ah - vis * f) / 2 - V.top * f;
    // en pantallas muy apaisadas sobran franjas a los costados: el mundo se recorta a su ancho
    WT.ax = Math.max(0, WT.ox); WT.aw = Math.min(W, TD.W * f);
    return WT;
  }

  /* ---------------- bandeja de construcción (solo diseño compacto) ---------------- */
  // Está abierta si hay un solar o una torre elegidos, una torre «armada» o se tocó «Construir».
  function sheetKind(g) {
    if (!g || g.state === 'won' || g.state === 'lost') return null;
    if (g.sel && g.sel.tower) return 'tower';
    if ((g.sel && g.sel.slot) || g.armed || UI.buildOpen) return 'build';
    return null;
  }

  // La bandeja va abajo, salvo que tape justo lo que se eligió: entonces sube bajo la barra.
  function sheetTop(g, wt) {
    var s = g.sel && (g.sel.tower || g.sel.slot);
    return !!s && wt.oy + (s.y + TD.corrido(s).y + 16 * V.zoom) * wt.f + 6 > H - CSH - 8;
  }

  UI.closeSheet = function () {
    var g = UI.game;
    UI.buildOpen = false;
    if (g) { g.armed = null; g.mode = null; if (g.sel && (g.sel.tower || g.sel.slot)) g.sel = null; }
  };

  UI.togglePause = function () {
    var g = UI.game;
    if (!g || g.state === 'won' || g.state === 'lost') return;
    if (UI.modal === 'pause') { UI.modal = null; g.paused = false; TD.Audio.play('resume'); }
    else if (!UI.modal) { UI.modal = 'pause'; UI.modalT = 0; g.paused = true; TD.Audio.play('pause'); }
  };

  /* ---------------- actualización ---------------- */
  // Qué suena: menú y mapa → tema del menú; batalla → tema del acto (calma, oleada o jefe); final → silencio.
  function updateMusic(g) {
    var A = TD.Audio;
    if (UI.screen !== 'game' || !g) { A.setTrack('menu'); A.setMuffle(false); return; }
    var over = g.state === 'won' || g.state === 'lost' || UI.modal === 'end';
    A.setTrack(over ? null : 'battle', g.lvl.act);
    A.setMuffle(UI.modal === 'pause');
    var lvl = 0;
    if (g.boss && !g.boss.dead && !g.boss.gone) lvl = 2;
    else if (g.state === 'running' && (g.enemies.length > 0 || g.spawners.length > 0)) lvl = 1;
    A.setIntensity(lvl);
  }

  /* Final de la batalla: una cosa a la vez, para que cada sonido se escuche.
   *   estrellas, de a una ─► fanfarria ─► condecoraciones, de a una
   * Si se toca un botón antes, las medallas que faltan salen en la pantalla siguiente. */
  var ESTRELLA0 = 0.35, ESTRELLA_CADA = 0.7, FANFARRIA = 3.5, DERROTA = 3.2;
  function estrellaEn(i) { return ESTRELLA0 + i * ESTRELLA_CADA; }
  function finalBatalla(g) {
    if (!g || !g.result) return false;
    if (UI.modal !== 'end') return true;                     // recién terminó: el cartel está por salir
    var res = g.result, A = TD.Audio, t = UI.modalT, fin;
    if (!res.win) return t < (A.on ? DERROTA : 0.4);
    while (UI.starSnd < res.stars && t >= estrellaEn(UI.starSnd)) { A.play('star', UI.starSnd); UI.starSnd++; }
    fin = estrellaEn(res.stars);
    if (t >= fin && !UI.winSnd) { UI.winSnd = true; A.play('win'); }
    return t < fin + (A.on ? FANFARRIA : 0.4);
  }

  UI.update = function (dt) {
    UI.t += dt; UI.modalT += dt;
    syncView();
    TD.Juice.updateFade(dt);
    TD.Logros.espera = finalBatalla(UI.game);
    TD.Logros.update(dt);
    if (UI.confirmReset > 0) UI.confirmReset -= dt;
    var g = UI.game;
    updateMusic(g);
    if (UI.screen !== 'game' || !g) return;
    var wt = worldLayout();
    UI.infoT += dt;
    if (g.sel && !g.sel.slot) UI.buildOpen = false;
    g.mx = (UI.mx - wt.ox) / wt.f; g.my = (UI.my - wt.oy) / wt.f;
    if (!UI.modal) {
      g.update(dt);
      if (g.hero.pendingUps > 0 && g.state === 'running') { UI.modal = 'levelup'; UI.modalT = 0; }
    }
    if ((g.state === 'won' || g.state === 'lost') && UI.modal !== 'end') { UI.modal = 'end'; UI.modalT = 0; UI.starSnd = 0; UI.winSnd = false; }
    if (UI.tut && !UI.modal) updateTutorial(dt, g);
  };

  /* ---------------- tutorial (nivel 1) ---------------- */
  var TUT = [
    'Tocá un solar vacío (los círculos de piedra con banderín) para elegir dónde construir.',
    'Ahora elegí una torre en la barra de abajo. Los Tiradores (tecla 3) son un buen comienzo.',
    'Si te alcanza el oro, construí otra defensa. Después tocá «Llamar oleada» (o Espacio) para empezar.',
    'Cada enemigo abatido da oro: usalo para levantar más defensas. Las mejoras de las torres se habilitan desde la próxima batalla.',
    'Podés adelantar la próxima oleada para ganar oro extra. Tocá a tu héroe y después el mapa para moverlo. P o Esc pausan.'
  ];

  // Mismo recorrido para pantalla táctil chica: sin teclas y con la bandeja de torres
  var TUT_C = [
    'Tocá un solar vacío (los círculos de piedra con banderín) para elegir dónde construir.',
    'Ahora elegí una torre en la bandeja que se abrió. Los Tiradores son un buen comienzo.',
    'Si te alcanza el oro, construí otra defensa. Después tocá «Llamar oleada», arriba, para empezar.',
    'Cada enemigo abatido da oro: usalo para levantar más defensas. Las mejoras de las torres se habilitan desde la próxima batalla.',
    'Podés adelantar la próxima oleada para ganar oro extra. Tocá a tu héroe y después el mapa para moverlo.'
  ];

  function updateTutorial(dt, g) {
    var tu = UI.tut, i, up = false;
    tu.t += dt;
    for (i = 0; i < g.towers.length; i++) if (g.towers[i].level > 0) up = true;
    if (tu.step === 0 && ((g.sel && g.sel.slot) || g.towers.length > 0 || g.armed)) { tu.step = 1; tu.t = 0; }
    if (tu.step === 1 && g.towers.length > 0) { tu.step = 2; tu.t = 0; }
    if (tu.step <= 2 && g.waveIdx >= 1) { tu.step = 3; tu.t = 0; }
    if (tu.step === 3 && (up || g.waveIdx >= 3)) { tu.step = 4; tu.t = 0; }
    if (tu.step === 4 && tu.t > 14) endTutorial();
  }

  function endTutorial() {
    UI.tut = null;
    TD.Save.data.tutorialDone = true;
    TD.Save.save();
  }

  function arrow(ctx, x, y) {
    var b = Math.sin(UI.t * 6) * 5;
    ctx.beginPath();
    ctx.moveTo(x, y + b); ctx.lineTo(x - 15, y - 19 + b); ctx.lineTo(x - 6, y - 19 + b); ctx.lineTo(x - 6, y - 37 + b);
    ctx.lineTo(x + 6, y - 37 + b); ctx.lineTo(x + 6, y - 19 + b); ctx.lineTo(x + 15, y - 19 + b);
    ctx.closePath();
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = D.GOLD; ctx.fill();
    ctx.fillStyle = '#f7dc8a'; ctx.fillRect(x - 4.5, y - 35 + b, 3, 16);
  }

  // Recuadro dorado que late alrededor de un botón (tutorial en diseño compacto)
  function pulseRect(ctx, r) {
    if (!r) return;
    var k = 3 + (Math.sin(UI.t * 6) + 1) * 2.5;
    ctx.strokeStyle = D.GOLD; ctx.lineWidth = 4;
    D.rr(ctx, r.x - k, r.y - k, r.w + k * 2, r.h + k * 2, 8 + k); ctx.stroke();
  }

  function drawTutorial(ctx, g) {
    var tu = UI.tut, x = 300, y = 54, w = 680, h = 62, wt = WT;
    if (C) {
      // arriba, bajo la barra; si la bandeja subió, abajo entre el héroe y «Construir»
      var x0 = CHERO.x + CHERO.w + 8, x1 = W - CBLD - 16;
      w = Math.min(640, x1 - x0); x = (W - w) / 2; y = CT + 6;
      if (sheetKind(g) && sheetTop(g, wt)) { x = (x0 + x1 - w) / 2; y = H - h - 8; }
    }
    K.panel(ctx, x, y, w, h, { alpha: 0.97 });
    D.text(ctx, 'Instrucción ' + (tu.step + 1) + ' de ' + TUT.length, x + 16, y + 20, 12, D.INK2, 'left', true);
    wrapMax(ctx, (C ? TUT_C : TUT)[tu.step], x + 16, y + 38, w - (C ? 76 : 70), 17, 14, D.INK, 2);
    if (C) UI.button(ctx, x + w - 52, y + 8, 44, 40, '×', endTutorial, { size: 22 });
    else UI.button(ctx, x + w - 44, y + 8, 34, 26, '×', endTutorial, { size: 18 });
    // las flechas del mapa se ubican pasando por la transformación del mundo
    var c0 = TD.corrido(tu.step === 3 ? g.towers[0] : g.slots[0]);
    if (tu.step === 0 && g.slots.length) arrow(ctx, wt.ox + (g.slots[0].x + c0.x) * wt.f, wt.oy + (g.slots[0].y + c0.y - 30 * V.zoom) * wt.f);
    else if (tu.step === 1) { if (C) pulseRect(ctx, CR.pick || CR.build); else arrow(ctx, 232 + 2 * 184 + 89, TD.BAR_Y); }
    else if (tu.step === 2) { if (C) pulseRect(ctx, CR.wave); else arrow(ctx, 1126, TD.BAR_Y); }
    else if (tu.step === 3 && g.towers.length) arrow(ctx, wt.ox + (g.towers[0].x + c0.x) * wt.f, wt.oy + (g.towers[0].y + c0.y - 96 * TD.zoomDe(g.towers[0])) * wt.f);
  }

  /* ================================================================
   *                             MENÚ
   * ================================================================ */
  // Los tres héroes ilustrados hacen de portada: saludan cada tanto, al pasar el mouse o al tocarlos
  var CAST = {};
  function castHero(ctx, key, x, gy, s, face, phase) {
    var c = CAST[key] || (CAST[key] = { o: {}, at: -9 }), o = c.o, look = TD.HEROES[key].look, cav = look.kind === 'cav', k;
    for (k in look) if (Object.prototype.hasOwnProperty.call(look, k)) o[k] = look[k];
    var hw = (cav ? 20 : 12) * s, hh = (cav ? 66 : 54) * s, hov = UI.hover(x - hw, gy - hh, hw * 2, hh);
    var cyc = hov ? UI.t % 1.6 : (UI.t - c.at < 1.2 ? UI.t - c.at : (UI.t + phase) % 9);
    o.s = s; o.t = UI.t + phase; o.face = face; o.view = 0; o.walk = false; o.atk = 0;
    o.cheer = cyc < 1.2 ? cyc / 1.2 : -1;
    D.shadow(ctx, x, gy + 1, (cav ? 15 : 10) * s, (cav ? 4.5 : 3) * s);
    D.unit(ctx, x, gy, o);
    UI.zone(x - hw, gy - hh, hw * 2, hh, function () { c.at = UI.t; });
  }

  // Botón de condecoraciones: la medalla a la izquierda y el globito si hay nuevas
  function medalButton(ctx, x, y, w, h, size) {
    var lc = TD.Logros.total();
    UI.button(ctx, x, y, w, h, '', function () { UI.openLogros('menu'); });
    TD.Logros.medal(ctx, x + 32, y + h / 2 + 3, 0.36, 2, 'granada', true);
    K.label(ctx, 'Condecoraciones', x + w / 2 + 14, y + h / 2 + size * 0.34 - 1.5, w - 64, size, D.INK);
    if (lc.fresh) badge(ctx, x + w - 4, y + 4, lc.fresh);
  }

  // Contadores de las esquinas: medallas a la izquierda, estrellas a la derecha
  function menuCounters(ctx, ix, iy, size) {
    var lc = TD.Logros.total(), h = size * 2.1, w = size * 7;
    K.plaque(ctx, ix, iy, w, h, K.T.hoja);
    TD.Logros.medal(ctx, ix + size * 1.3, iy + h / 2 + 3, size / 44, 2, 'granada', true);
    K.label(ctx, lc.got + ' / ' + lc.total, ix + w / 2 + size * 0.7, iy + h / 2 + size * 0.34 - 1, w - size * 3, size, D.INK);
    K.plaque(ctx, W - ix - w, iy, w, h, K.T.hoja);
    K.star(ctx, W - ix - w + size * 1.3, iy + h / 2 - 1, size * 0.66, true);
    K.label(ctx, TD.Save.totalStars() + ' / ' + (TD.LEVELS.length * 3), W - ix - w / 2 + size * 0.7, iy + h / 2 + size * 0.34 - 1, w - size * 3, size, D.INK);
  }

  // Sol, cinta con el nombre del juego y bajada
  function masthead(ctx, mx, sunY, sunR, ribY, size, subY, subSize, maxW) {
    K.sun(ctx, mx, sunY, sunR, UI.t);
    K.title(ctx, 'PATRIA EN ARMAS', mx, ribY, size, K.T.azul, maxW);
    var sub = 'Tower Defense de las Invasiones Inglesas, la Independencia y la Vuelta de Obligado';
    D.font(ctx, subSize, true, true);
    var w = Math.min(maxW, ctx.measureText(sub).width + 34), h = subSize * 1.8;
    K.plaque(ctx, mx - w / 2, subY - h / 2, w, h, K.T.hoja);
    K.label(ctx, sub, mx, subY + subSize * 0.34 - 1, w - 20, subSize, D.INK2, 'center', false, true);
  }

  function play() { if (TD.Save.data.hero) UI.go('map'); else { UI.heroBack = 'menu'; UI.go('hero'); } }
  function resetProgress() {
    if (UI.confirmReset > 0) { TD.Save.reset(); TD.Audio.sync(); TD.Logros.init(); UI.confirmReset = 0; }
    else UI.confirmReset = 4;
  }

  function drawMenu(ctx) {
    var mx = W / 2, gy = 644, bx = mx - 170;
    K.backdrop(ctx, W, H);
    K.field(ctx, W, H, gy);
    K.frame(ctx, W, H, 14);
    masthead(ctx, mx, 104, 38, 228, 64, 306, 18, 900);
    menuCounters(ctx, 34, 32, 19);

    castHero(ctx, 'belgrano', 150, gy + 6, 4.3, 1, 0);
    castHero(ctx, 'sanmartin', 322, gy + 16, 4.6, 1, 3);
    castHero(ctx, 'guemes', 1074, gy + 14, 4.3, -1, 6);

    UI.button(ctx, bx, 346, 340, 62, 'Jugar', play, { primary: true, size: 30 });
    UI.button(ctx, bx, 420, 340, 48, 'Enciclopedia', function () { UI.go('ency'); }, { size: 20 });
    medalButton(ctx, bx, 478, 340, 48, 20);
    if (TD.PWA.canInstall()) {
      UI.button(ctx, bx, 536, 164, 48, 'Ajustes', function () { UI.settings = true; }, { size: 20 });
      UI.button(ctx, bx + 176, 536, 164, 48, 'Instalar', TD.PWA.install, { size: 20, primary: true });
    } else {
      UI.button(ctx, bx, 536, 340, 48, 'Ajustes', function () { UI.settings = true; }, { size: 20 });
    }
    UI.button(ctx, mx - 130, 598, 260, 34, UI.confirmReset > 0 ? '¿Seguro? Tocá de nuevo' : 'Borrar progreso', resetProgress, { size: 14, danger: UI.confirmReset > 0 });

    var hint = 'Mouse o táctil · 1-4 torres · Espacio oleada · P/Esc pausa · F velocidad · Q habilidad de torre · H héroe';
    D.font(ctx, 13, true);
    var hw = ctx.measureText(hint).width + 30;
    K.plaque(ctx, mx - hw / 2, 672, hw, 26);
    K.label(ctx, hint, mx, 689, hw - 20, 13, D.PARCH);
  }

  /* ================================================================
   *                      SELECCIÓN DE HÉROE
   * ================================================================ */
  var HERO_FIG = {};
  function heroFig(key, t, s) {
    var look = TD.HEROES[key].look, k;
    for (k in HERO_FIG) if (Object.prototype.hasOwnProperty.call(HERO_FIG, k)) delete HERO_FIG[k];
    for (k in look) if (Object.prototype.hasOwnProperty.call(look, k)) HERO_FIG[k] = look[k];
    HERO_FIG.s = s; HERO_FIG.t = t; HERO_FIG.face = 1; HERO_FIG.walk = false; HERO_FIG.atk = 0;
    // los ilustrados son más altos: se achican según su hBar (la bandera cuenta) para ocupar lo mismo
    if (TD.Rig.ready(HERO_FIG)) HERO_FIG.s = s * (look.kind === 'cav' ? 0.95 : 0.8) * Math.min(1, 56 / (look.hBar || 56));
    return HERO_FIG;
  }

  // Muestra el sablazo en los menús
  function heroDemo(o, on, t) {
    if (!TD.Rig.ready(o)) { o.atk = on ? (t * 1.2) % 1 : 0; return; }
    var c = t % 1.3;
    o.ready = on; o.wind = on && c < 0.9 ? TD.clamp(1 - (0.9 - c) / 0.3, 0, 1) : 0;
    o.atk = on && c >= 0.9 ? Math.max(0, 1 - (c - 0.9) * 3.5) : 0;
  }

  // Presencia histórica de cada héroe en cada acto (ver epochs en data.js)
  var EPOCH_COL = { yes: K.T.verde, part: K.T.oro, no: K.T.punzo };
  var EPOCH_TAG = ['I', 'II', 'III'];

  // Franja I · II · III: en qué actos estuvo de verdad
  function epochTag(ctx, x, y, ep, i) {
    K.chip(ctx, x, y, 34, 18, EPOCH_COL[ep.s]);
    K.label(ctx, EPOCH_TAG[i], x + 17, y + 13, 28, 13, ep.s === 'part' ? D.INK : D.BLANCO, 'center', ep.s !== 'part');
  }

  function drawHeroSelect(ctx) {
    var t = UI.t;
    K.backdrop(ctx, W, H);
    K.title(ctx, 'Elegí tu héroe', W / 2, 45, 30);
    D.text(ctx, 'Te acompaña en toda la campaña. Podés cambiarlo cuando quieras desde el mapa.', W / 2, 95, 15, D.INK2, 'center', false, true);
    D.text(ctx, 'Esta selección de héroes no representa la realidad: es solamente para fines del juego.', W / 2, 112, 13.5, '#800d20', 'center', false, true);
    TD.HERO_KEYS.forEach(function (key, n) {
      var def = TD.HEROES[key], x = 60 + n * 395, y = 118, w = 370, h = 570;
      var cur = TD.Save.data.hero === key;
      K.panel(ctx, x, y, w, h, { sel: cur });
      // retrato
      K.medallion(ctx, x + w / 2, y + 90, 74, K.T.celeste);
      var o = heroFig(key, t, key === 'guemes' ? 2.4 : 3.0);
      heroDemo(o, UI.hover(x, y, w, h), t);
      D.shadow(ctx, x + w / 2, y + 152, 42, 9);
      D.unit(ctx, x + w / 2 - (key === 'guemes' ? 8 : 0), y + 150, o);
      K.title(ctx, def.name, x + w / 2, y + 188, 26, cur ? K.T.azul : K.T.madera, w - 90);
      D.text(ctx, def.title, x + w / 2, y + 232, 15, D.INK2, 'center', false, true);
      var yy = D.wrap(ctx, def.bio, x + 24, y + 260, w - 48, 20, 15, D.INK, 'left');
      yy += 6;
      D.text(ctx, 'Habilidad: ' + def.ability.name, x + 24, yy, 16, '#1f3a6e', 'left', true);
      yy = D.wrap(ctx, def.ability.desc, x + 24, yy + 22, w - 48, 20, 15, D.INK, 'left');

      // ¿En qué actos estuvo realmente?
      yy += 6;
      ctx.strokeStyle = 'rgba(59,42,26,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 24, yy - 12); ctx.lineTo(x + w - 24, yy - 12); ctx.stroke();
      D.text(ctx, 'En la historia real', x + 24, yy + 4, 14, D.INK, 'left', true);
      def.epochs.forEach(function (ep, i) {
        var ry = yy + 13 + i * 23;
        epochTag(ctx, x + 24, ry, ep, i);
        fit(ctx, ep.t, x + 66, ry + 14, w - 66 - 20, 12.5, D.INK, 'left');
      });

      D.text(ctx, 'Vida ' + def.hp + ' · Daño ' + def.dmg + ' (' + TD.DMG_NAMES[def.type] + ') · Vel. ' + def.spd, x + w / 2, y + h - 64, 13, D.INK2, 'center');
      UI.button(ctx, x + 50, y + h - 54, w - 100, 40, cur ? 'Seguir con ' + def.name : 'Elegir a ' + def.name, function () {
        TD.Save.data.hero = key; TD.Save.save();
        UI.go('map');
      }, { primary: true, size: 17 });
    });

    UI.button(ctx, 40, 34, 120, 38, '← Volver', function () { UI.go(UI.heroBack); }, { size: 16 });
  }

  /* ================================================================
   *                       MAPA DE CAMPAÑA
   * ================================================================ */
  // Texto centrado por su tinta real y no por la línea de base: Georgia usa números de estilo
  // antiguo (el 3, el 5 o el 9 bajan de la línea; el 1 y el 2 no), y así ninguno queda corrido.
  function inkCenter(ctx, s, x, y, size, color) {
    D.font(ctx, size, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    var m = ctx.measureText(s), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
    var l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
    if (!(a >= 0 && d > -size)) { a = size * 0.7; d = 0; }
    if (!(l > -size && r > -size)) { l = 0; r = 0; }
    ctx.fillText(s, x - (r - l) / 2, y + (a - d) / 2);
  }

  // Dónde van las tres estrellitas de cada nodo. Se resuelven todas juntas: abajo si hay lugar
  // y, donde los nodos se apiñan sobre el Paraná, en el lado que no toque otro nodo, ni otras
  // estrellas, ni el caminito. Devuelve [dx, dy] respecto de cada nodo; depende solo del radio.
  var starCache = {};
  function starSpots(r, k) {
    var clave = r + '/' + TD.Mapa.Y;
    if (starCache[clave]) return starCache[clave];
    var LV = TD.LEVELS, hw = 15.5 * k, hh = 5 * k, spots = [], vuelta, n;
    var nodos = LV.map(function (l) { return l.mapPos; }).concat([TD.Endless.LEVEL.mapPos]);
    var lados = [[0, r + 10 * k], [-(r + 19 * k), 0], [r + 19 * k, 0], [0, -(r + 10 * k)],
                 [-(r + 18 * k), r * 0.95], [r + 18 * k, r * 0.95], [-(r + 18 * k), -r * 0.95], [r + 18 * k, -r * 0.95]];
    function nota(n, o, orden) {
      var sx = LV[n].mapPos[0] + o[0], sy = LV[n].mapPos[1] + o[1], v = -orden * 2, m, j;
      for (m = 0; m < nodos.length; m++) {
        var d = Math.hypot(Math.max(0, Math.abs(nodos[m][0] - sx) - hw), Math.max(0, Math.abs(nodos[m][1] - sy) - hh)) - (r + 3 * k);
        if (d < 0) v -= 1000 - d;
        if (m !== n) v += Math.min(d, 12 * k) * 0.2;
      }
      TD.Mapa.ROTULOS.forEach(function (t) {
        var md = TD.Mapa.medidas(t);
        if (t[4] === 'ciudad' && Math.abs(t[1] - sx) < hw + md[0] && Math.abs(t[2] - sy) < hh + md[1]) v -= 500;
      });
      for (m = 0; m < LV.length; m++) {
        if (m !== n && spots[m] && Math.abs(LV[m].mapPos[0] + spots[m][0] - sx) < hw * 2 + k && Math.abs(LV[m].mapPos[1] + spots[m][1] - sy) < hh * 2 + k) v -= 1000;
        if (m === 0) continue;                              // ¿el tramo que llega a m pasa por ahí?
        var p = LV[m - 1].mapPos, q = LV[m].mapPos, dx = q[0] - p[0], dy = q[1] - p[1];
        for (j = -2; j <= 2; j++) {
          var ex = sx + j * hw / 2, u = TD.clamp(((ex - p[0]) * dx + (sy - p[1]) * dy) / (dx * dx + dy * dy), 0, 1);
          if (Math.hypot(ex - p[0] - dx * u, sy - p[1] - dy * u) < hh + 2 * k) { v -= 40; break; }
        }
      }
      return v;
    }
    for (vuelta = 0; vuelta < 4; vuelta++) {                // cada pasada corrige a la anterior
      for (n = 0; n < LV.length; n++) {
        var mejor = null, top = -1e9, i, v;
        for (i = 0; i < lados.length; i++) { v = nota(n, lados[i], i); if (v > top) { top = v; mejor = lados[i]; } }
        spots[n] = mejor;
      }
    }
    starCache[clave] = spots;
    return spots;
  }

  // Ruta y nodos de la campaña.
  //  half: mitad del lado de la zona de toque de cada nodo (en PC).
  //  r: radio del círculo (16 en PC; más grande en celular, donde el mapa se achica).
  //  near: en celular, en vez de un cuadradito por nodo, todo el mapa es zona de toque y se elige
  //        el nodo más cercano al dedo (hasta near unidades del mapa): imposible errarle por poco.
  function drawMapNodes(ctx, half, r, near) {
    var i, S = TD.Save.data, t = UI.t;
    r = r || 16;
    var k = r / 16;
    // caminito: borde de tinta y guiones claros
    var q = Math.sqrt(k);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (i = 0; i < TD.LEVELS.length; i++) {
      var mp = TD.LEVELS[i].mapPos;
      if (i === 0) ctx.moveTo(mp[0], mp[1]); else ctx.lineTo(mp[0], mp[1]);
    }
    ctx.setLineDash([7 * q, 9 * q]);
    ctx.strokeStyle = D.INK; ctx.lineWidth = 6 * q; ctx.stroke();
    ctx.strokeStyle = '#f6f2e4'; ctx.lineWidth = 2.8 * q; ctx.stroke();
    ctx.restore();

    // nodos: medallones con el filo del color del acto
    TD.LEVELS.forEach(function (lvl, n) {
      var x = lvl.mapPos[0], y = lvl.mapPos[1], open = n < S.unlocked, st = S.stars[String(n)] | 0, j;
      if (n === UI.mapSel) selRing(ctx, x, y, r, k, t);
      K.medallion(ctx, x, y, r - 1, open ? K.T.hoja : K.T.off, open ? ACT_TONES[lvl.act] : K.T.acero);
      inkCenter(ctx, String(n + 1), x, y, (n >= 9 ? 14 : 16) * k, open ? D.INK : D.INK2);
      if (open && S.stars[String(n)] != null) {
        var so = starSpots(r, k)[n];
        for (j = 0; j < 3; j++) K.star(ctx, x + so[0] + (j - 1) * 10.5 * k, y + so[1], 5 * k, j < st);
      }
      if (!near) UI.zone(x - half, y - half, half * 2, half * 2 + 6, function () { UI.mapSel = n; TD.Audio.play('click'); });
    });

    endlessNode(ctx, half, r, k, !!near);

    if (near) {
      // la transformación del mapa achicado se guarda ahora: al tocar ya no está puesta
      var fs = TF.s, fx = TF.x, fy = TF.y;
      UI.zone(TD.Mapa.X, TD.Mapa.Y, TD.Mapa.W, TD.Mapa.H, function () {
        var px = (UI.mx - fx) / fs, py = (UI.my - fy) / fs, best = -1, bd = near * near;
        TD.LEVELS.forEach(function (lvl, n) {
          var dx = px - lvl.mapPos[0], dy = py - lvl.mapPos[1] - r * 0.25, d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = n; }
        });
        var ep = TD.Endless.LEVEL.mapPos, ex = px - ep[0], ey = py - ep[1] - r * 0.25;
        if (ex * ex + ey * ey < bd) best = EIDX;
        if (best >= 0) UI.mapSel = best;
      });
    }
  }

  /* ---------------- Resistencia en el mapa ---------------- */
  var EIDX = TD.ENDLESS_IDX;
  var END_COL = '#c8952a', END_INK = '#8a6412';

  // Aro de oro que late alrededor del nodo elegido
  function selRing(ctx, x, y, r, k, t) {
    var rr = r + 7 * k + Math.sin(t * 5) * 1.6 * k;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU);
    ctx.strokeStyle = D.INK; ctx.lineWidth = 5.5 * k; ctx.stroke();
    ctx.strokeStyle = '#f7dc8a'; ctx.lineWidth = 2.8 * k; ctx.stroke();
  }

  // Nodo del fortín: dorado y con «∞»; gris mientras está bloqueado
  function endlessNode(ctx, half, r, k, near) {
    var p = TD.Endless.LEVEL.mapPos, x = p[0], y = p[1], open = TD.Endless.unlocked(), best = TD.Endless.best();
    if (UI.mapSel === EIDX) selRing(ctx, x, y, r, k, UI.t);
    K.medallion(ctx, x, y, r - 1, open ? ['#f6f2e4', '#f7dc8a', '#e0ae32'] : K.T.off, open ? K.T.oro : K.T.acero);
    inkCenter(ctx, '\u221e', x, y, 22 * k, open ? END_INK : D.INK2);
    mapTag(ctx, 'Resistencia', x, y + r + 14 * k, 12.5 * k, true);
    if (open && best > 0) mapTag(ctx, 'Récord: ' + best, x, y + r + 31 * k, 10.5 * k, false);
    if (!near) UI.zone(x - half, y - half, half * 2, half * 2 + 6, function () { UI.mapSel = EIDX; TD.Audio.play('click'); });
  }

  // Rótulo chico sobre pergamino
  function mapTag(ctx, label, x, y, size, bold) {
    D.font(ctx, size, bold);
    var w = ctx.measureText(label).width + size * 0.9;
    K.chip(ctx, x - w / 2, y - size * 0.72, w, size * 1.44, K.T.hoja);
    D.text(ctx, label, x, y + size * 0.34, size, D.INK, 'center', bold);
  }

  function oleadas(n) { return n + (n === 1 ? ' oleada' : ' oleadas'); }

  // Etiqueta del acto encima de la ficha del nivel
  function actChip(ctx, cx, cy, label, t, c) {
    var size = c ? 12.5 : 14, h = c ? 18 : 24;
    D.font(ctx, size, true);
    var w = ctx.measureText(label).width + 22;
    K.chip(ctx, cx - w / 2, cy - h / 2, w, h, t);
    K.label(ctx, label, cx, cy + size * 0.34 - 1, w - 10, size, D.BLANCO, 'center', true);
  }
  var ACT_TONES = [['#e85a4f', '#cf2b2b', '#991c22'], K.T.azul, K.T.punzo];

  // Ficha de la Resistencia en el mapa. c: diseño compacto (letra y renglones más justos)
  function endlessPanel(ctx, px, py, pw, ph, c) {
    var E = TD.Endless, L = E.LEVEL, open = E.unlocked(), best = E.best(), en = TD.Save.data.endless;
    var mx = px + pw / 2, yy, tx = px + (c ? 22 : 28), tw = pw - (c ? 44 : 56);
    actChip(ctx, mx, py + (c ? 20 : 30), 'Modo especial', K.T.oro, c);
    fit(ctx, L.name, mx, py + (c ? 56 : 72), pw - (c ? 120 : 40), c ? 24 : 32, D.INK, 'center', true);
    fit(ctx, L.place + ' · ' + L.year.toLowerCase(), mx, py + (c ? 76 : 96), pw - (c ? 120 : 40), c ? 13 : 15, D.INK2, 'center', false, true);
    // récord personal
    yy = py + (c ? 92 : 112);
    var rh = c ? 40 : 54;
    K.plaque(ctx, tx, yy, tw, rh, K.T.parch);
    TD.Logros.medal(ctx, tx + (c ? 22 : 30), yy + rh / 2, c ? 0.3 : 0.4, 2, 'torre', best > 0);
    if (best > 0) {
      fit(ctx, 'Récord personal: ' + oleadas(best), tx + (c ? 44 : 60), yy + (c ? 18 : 24), tw - (c ? 54 : 70), c ? 15 : 19, D.INK, 'left', true);
      var hn = en.hero && TD.HEROES[en.hero] ? ' · con ' + TD.HEROES[en.hero].name : '';
      fit(ctx, en.kills + ' enemigos abatidos' + hn + ' · ' + en.runs + (en.runs === 1 ? ' partida' : ' partidas'), tx + (c ? 44 : 60), yy + (c ? 33 : 44), tw - (c ? 54 : 70), c ? 11.5 : 13, D.INK2, 'left');
    } else {
      fit(ctx, open ? 'Todavía sin récord: ¡estrenalo!' : 'Récord personal: —', tx + (c ? 44 : 60), yy + rh / 2 + 5, tw - (c ? 54 : 70), c ? 14 : 17, D.INK2, 'left', true);
    }
    yy += rh + (c ? 22 : 30);
    if (!c) yy = wrapMax(ctx, '—' + L.talk, tx, yy - 4, tw, 20, 14.5, D.INK, 3, 'left', false, true) + 14;
    D.text(ctx, 'Cómo funciona', tx, yy, c ? 14 : 16, D.INK, 'left', true);
    yy += c ? 4 : 8;
    (c ? [L.rules[0], L.rules[1], L.rules[3]] : L.rules).forEach(function (line) {      // en celular, sin la de Ajustes
      ctx.fillStyle = END_COL; ctx.beginPath(); ctx.arc(tx + 5, yy + (c ? 11 : 13), 3, 0, TAU); ctx.fill();
      yy = wrapMax(ctx, line, tx + 16, yy + (c ? 15 : 18), tw - 16, c ? 15 : 18, c ? 12.5 : 14, D.INK, 2) - (c ? 4 : 6);
    });
    var by = py + ph - (c ? 100 : 122), bh = c ? 50 : 56;
    if (open) {
      UI.button(ctx, px + (c ? 20 : 50), by, pw - (c ? 40 : 100), bh, '¡A resistir!', function () { UI.startLevel(EIDX); }, { primary: true, size: c ? 23 : 24 });
      fit(ctx, 'Héroe: ' + TD.HEROES[heroKey()].name + ' · ' + L.gold + ' de oro · ' + L.lives + ' vidas', mx, by + bh + (c ? 22 : 28), pw - 40, c ? 12.5 : 14, D.INK2, 'center', false, true);
    } else {
      UI.button(ctx, px + (c ? 20 : 50), by, pw - (c ? 40 : 100), bh, 'Bloqueado', null, { disabled: true, size: c ? 20 : 22 });
      fit(ctx, 'Se desbloquea al ganar ' + TD.LEVELS[E.lastActII()].name + ' (fin del Acto II).', mx, by + bh + (c ? 22 : 28), pw - 40, c ? 12.5 : 14, D.INK2, 'center', false, true);
    }
  }

  function drawMap(ctx) {
    var i, S = TD.Save.data, t = UI.t;
    K.backdrop(ctx, W, H);
    K.title(ctx, 'Campaña', 637, 53, 24, K.T.azul, 118);
    UI.button(ctx, 40, 34, 110, 38, '← Menú', function () { UI.go('menu'); }, { size: 16 });
    UI.button(ctx, 160, 34, 230, 38, 'Héroe: ' + TD.HEROES[heroKey()].name, function () { UI.heroBack = 'map'; UI.go('hero'); }, { size: 16 });
    UI.button(ctx, 400, 34, 150, 38, 'Enciclopedia', function () { UI.go('ency'); }, { size: 16 });
    diffChip(ctx, 724, 34, 208, 38, 'Dificultad: ', 16);
    var lc = TD.Logros.total();
    UI.button(ctx, 940, 34, 104, 38, '', function () { UI.openLogros('map'); });
    TD.Logros.medal(ctx, 960, 59, 0.36, 2, 'granada', true);
    D.text(ctx, lc.got + ' / ' + lc.total, 978, 59, 16, D.INK, 'left', true);
    if (lc.fresh) badge(ctx, 1040, 38, lc.fresh);
    UI.button(ctx, 1052, 34, 94, 38, 'Ajustes', function () { UI.settings = true; }, { size: 16 });
    K.star(ctx, 1166, 53, 13, true);
    D.text(ctx, TD.Save.totalStars() + ' / ' + (TD.LEVELS.length * 3), 1184, 60, 20, D.INK, 'left', true);

    TD.Mapa.encuadre();
    TD.Mapa.draw(ctx);

    drawMapNodes(ctx, 22);

    // panel del nivel elegido
    if (UI.mapSel === EIDX) { K.panel(ctx, 850, 90, 400, 600); endlessPanel(ctx, 850, 90, 400, 600, false); return; }
    var lvl = TD.LEVELS[UI.mapSel], px = 850, py = 90, pw = 400, ph = 600, k2;
    var open = UI.mapSel < S.unlocked;
    K.panel(ctx, px, py, pw, ph);
    actChip(ctx, px + pw / 2, py + 29, TD.ACTS[lvl.act].name, ACT_TONES[lvl.act]);
    fit(ctx, (UI.mapSel + 1) + '. ' + lvl.name, px + pw / 2, py + 72, pw - 40, 30, D.INK, 'center', true);
    D.text(ctx, lvl.year + ' · ' + lvl.place, px + pw / 2, py + 96, 15, D.INK2, 'center', false, true);
    for (k2 = 0; k2 < 3; k2++) K.star(ctx, px + pw / 2 - 34 + k2 * 34, py + 128, 14, k2 < (S.stars[String(UI.mapSel)] | 0));
    ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 30, py + 156); ctx.lineTo(px + pw - 30, py + 156); ctx.stroke();
    D.text(ctx, lvl.speaker + ':', px + 28, py + 184, 15, D.INK, 'left', true);
    var yy = D.wrap(ctx, '—' + lvl.talk, px + 28, py + 206, pw - 56, 21, 15, D.INK, 'left', false, true);
    yy += 14;
    D.text(ctx, 'Objetivos de estrellas', px + 28, yy, 16, D.INK, 'left', true);
    yy += 26;
    lvl.stars.forEach(function (o) {
      K.star(ctx, px + 38, yy - 5, 8, false);
      D.text(ctx, TD.objectiveText(o), px + 56, yy, 15, D.INK, 'left');
      yy += 26;
    });
    yy += 6;
    D.text(ctx, lvl.waves.length + ' oleadas · ' + lvl.gold + ' de oro inicial · ' + lvl.lives + ' vidas', px + 28, yy, 14, D.INK2, 'left');
    var md = TD.Save.medal(UI.mapSel);
    if (md >= 0) {
      D.diffIcon(ctx, TD.DIFF_KEYS[md], px + 40, yy + 24, 0.4);
      var sdN = S.starsD[String(UI.mapSel)] ? TD.Save.starsAt(UI.mapSel, md) : -1;      // -1: victoria anterior al registro por dificultad
      D.text(ctx, 'Mejor victoria: en ' + TD.DIFFS[TD.DIFF_KEYS[md]].name.toLowerCase() +
        (sdN >= 0 ? ', con ' + sdN + (sdN === 1 ? ' estrella' : ' estrellas') : ''), px + 58, yy + 29, 14, D.INK2, 'left');
    }
    if (open) {
      UI.button(ctx, px + 50, py + ph - 140, pw - 100, 56, '¡A la batalla!', function () { UI.startLevel(UI.mapSel); }, { primary: true, size: 24 });
    } else {
      UI.button(ctx, px + 50, py + ph - 140, pw - 100, 56, 'Bloqueado', null, { disabled: true, size: 22 });
      D.text(ctx, 'Ganá la batalla anterior para desbloquearla.', px + pw / 2, py + ph - 62, 14, D.INK2, 'center', false, true);
    }
    UI.button(ctx, px + 50, py + ph - 48, pw - 100, 32, 'Ver ficha histórica', function () { UI.encyTab = 0; UI.encySel = UI.mapSel; UI.go('ency'); }, { size: 14 });
  }

  /* ================================================================
   *                         ENCICLOPEDIA
   * ================================================================ */
  var ENC_FIG = {};
  // Casilla de la tabla de daño: verde si es muy eficaz, punzó si la armadura resiste
  function dmgCell(ctx, x, y, w, h, m, size) {
    var good = m >= 1.25, bad = m <= 0.75;
    K.chip(ctx, x, y, w, h, good ? K.T.verde : (bad ? K.T.punzo : K.T.parch));
    K.label(ctx, '×' + m, x + w / 2, y + h / 2 + size * 0.34 - 1, w - 6, size, good || bad ? D.BLANCO : D.INK, 'center', good || bad);
  }
  function drawEncy(ctx) {
    var i, k;
    K.backdrop(ctx, W, H);
    K.title(ctx, 'Enciclopedia', 610, 53, 30);
    UI.button(ctx, 40, 34, 120, 38, '← Volver', function () { UI.go(TD.Save.data.hero ? 'map' : 'menu'); }, { size: 16 });
    UI.button(ctx, 880, 34, 170, 38, 'Batallas', function () { UI.encyTab = 0; }, { size: 16, active: UI.encyTab === 0 });
    UI.button(ctx, 1060, 34, 180, 38, 'Guía de combate', function () { UI.encyTab = 1; }, { size: 16, active: UI.encyTab !== 0 });

    if (UI.encyTab === 0) {
      K.panel(ctx, 40, 92, 400, 598);
      var y = 108, lastAct = -1;
      TD.LEVELS.forEach(function (lvl, n) {
        if (lvl.act !== lastAct) {
          lastAct = lvl.act;
          D.text(ctx, TD.ACTS[lvl.act].name, 58, y + 18, 14, D.INK2, 'left', true);
          y += 26;
        }
        UI.button(ctx, 56, y, 368, 34, (n + 1) + '. ' + lvl.name + ' (' + lvl.year + ')', function () { UI.encySel = n; }, { size: 15, active: UI.encySel === n });
        y += 39;
      });
      var lv = TD.LEVELS[UI.encySel];
      K.panel(ctx, 460, 92, 780, 598);
      D.text(ctx, TD.ACTS[lv.act].name + ' · ' + TD.ACTS[lv.act].years, 850, 132, 15, D.INK2, 'center', true);
      D.text(ctx, lv.name, 850, 180, 38, D.INK, 'center', true);
      D.text(ctx, lv.year + ' · ' + lv.place, 850, 210, 17, D.INK2, 'center', false, true);
      ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(520, 232); ctx.lineTo(1180, 232); ctx.stroke();
      var yy = 276;
      lv.info.forEach(function (line) {
        K.star(ctx, 512, yy - 6, 6, true);
        yy = D.wrap(ctx, line, 530, yy, 660, 27, 19, D.INK, 'left') + 18;
      });
      D.flagPole(ctx, 1180, 660, 70, TD.flagFor(lv), UI.t, 44, 28, -1);
      D.text(ctx, 'Datos generales de contexto. El terreno y las tropas del juego son aproximados.', 850, 668, 13, D.INK2, 'center', false, true);
    } else {
      // tabla de daño contra armadura
      K.panel(ctx, 40, 92, 560, 250);
      D.text(ctx, 'Daño contra armadura', 320, 126, 20, D.INK, 'center', true);
      var cols = TD.ARMORS, rows = ['cont', 'perf', 'fuego'];
      for (i = 0; i < 3; i++) D.text(ctx, 'Armadura ' + cols[i], 270 + i * 120, 160, 14, D.INK2, 'center', true);
      rows.forEach(function (r, ri) {
        var ry = 196 + ri * 38;
        D.text(ctx, TD.DMG_NAMES[r].charAt(0).toUpperCase() + TD.DMG_NAMES[r].slice(1), 64, ry, 16, D.INK, 'left', true);
        for (k = 0; k < 3; k++) {
          var m = TD.DMG[r][cols[k]];
          dmgCell(ctx, 220 + k * 120, ry - 22, 100, 30, m, 17);
        }
      });
      D.text(ctx, 'Verde: «¡Muy eficaz!» · Rojo: «Resiste». Mirá el texto flotante durante el combate.', 320, 322, 13, D.INK2, 'center', false, true);

      // torres
      K.panel(ctx, 40, 356, 560, 334);
      D.text(ctx, 'Torres', 320, 388, 20, D.INK, 'center', true);
      TD.TOWER_KEYS.forEach(function (key, n) {
        var def = TD.TOWERS[key], ty = 420 + n * 68;
        D.towerPreview(ctx, key, -1, 0, 84, ty + 30, 0.72, UI.t);
        D.text(ctx, TD.towerName(key) + ' — ' + def.cost + ' de oro · daño ' + TD.DMG_NAMES[def.base.type], 130, ty, 15, D.INK, 'left', true);
        fit(ctx, def.branches[0].name + ': ' + def.branches[0].desc, 130, ty + 17, 450, 13, D.INK, 'left');
        fit(ctx, def.branches[1].name + ': ' + def.branches[1].desc, 130, ty + 32, 450, 13, D.INK, 'left');
        fit(ctx, 'Habilidad (rama completa): ' + def.ability.name, 130, ty + 47, 450, 12, '#2f5f8f', 'left', true);
      });

      // enemigos
      K.panel(ctx, 620, 92, 620, 598);
      D.text(ctx, 'Enemigos', 930, 126, 20, D.INK, 'center', true);
      ENC_LIST.forEach(function (id, n) {
        encyEnemy(ctx, id, 640 + (n % 2) * 300, 150 + ((n / 2) | 0) * 72, 220);
      });
      D.text(ctx, 'Jefes: uno por batalla, con tres fases (al 66 % y al 33 % de vida).', 930, 672, 13, D.INK2, 'center', false, true);
    }
  }

  /* ================================================================
   *                        CONDECORACIONES
   * ================================================================ */
  // Globito rojo con la cantidad de medallas sin mirar
  function badge(ctx, x, y, n) { K.badge(ctx, x, y, n); }

  // Los tres tonos del metal de cada medalla
  function metal(T) { return [T.hi, T.mid, T.lo]; }

  function logroCard(ctx, a, x, y, w, h) {
    var L = TD.Logros, T = L.TIERS[a.tier], on = L.has(a.id), p = L.progress(a);
    var s = TD.clamp(h / 92, 0.92, 1.3), x0 = x + 28 + 50 * s, tw = w - (x0 - x) - 16, ty = y + h / 2 - 23, sy = ty + 52;
    if (on) K.panel(ctx, x, y, w, h - 3, { frame: metal(T), f: 4 });
    else K.ghost(ctx, x, y, w, h - 3);
    L.medal(ctx, x + 14 + 25 * s, y + h / 2 + 13 * s - 1, s, a.tier, a.icon, on);
    var nueva = on && UI.logNew[a.id], ancho = nueva ? tw - 66 : tw;   // lugar para el cartelito
    if (on) ty = y + h / 2 - 10;                // sin nada abajo, el texto va centrado
    fit(ctx, a.name, x0, ty, ancho, 17, on ? D.INK : D.INK2, 'left', true);
    D.wrap(ctx, a.desc, x0, ty + 18, ancho, 15, 12.5, D.INK2, 'left');
    if (on) {                                   // que está ganada lo dicen el marco y los colores
      if (nueva) {                              // a la derecha, centrado en el alto de la tarjeta
        var cy = y + (h - 3) / 2;
        K.chip(ctx, x0 + tw - 60, cy - 9, 60, 18, K.T.punzo);
        K.label(ctx, '¡Nueva!', x0 + tw - 30, cy + 4, 52, 11.5, D.BLANCO, 'center', true);
      }
    } else if (p) {
      var bw = tw - 88;
      K.bar(ctx, x0, sy - 9, bw, 9, p[0] / p[1], T.mid, K.T.parch[2]);   // carril claro: en el libro hay muchas en cero
      D.text(ctx, L.fmt(p[0]) + ' / ' + L.fmt(p[1]), x0 + tw, sy, 12.5, D.INK2, 'right', true);
    } else {
      D.text(ctx, 'Pendiente', x0, sy, 12.5, D.INK2, 'left', false, true);
    }
  }

  // Página del libro: la pedida, o (al abrirlo) la de la medalla nueva. Devuelve { pages, pg }.
  function logPaging(items, per) {
    var pages = Math.max(1, Math.ceil(items.length / per)), i;
    if (UI.logFocus) {
      for (i = 0; i < items.length; i++) if (items[i].id === UI.logFocus) { UI.logPage = (i / per) | 0; break; }
      UI.logFocus = null;
    }
    return { pages: pages, pg: UI.logPage = TD.clamp(UI.logPage, 0, pages - 1) };
  }

  function drawLogros(ctx) {
    var L = TD.Logros, tab = UI.logTab, T = L.TIERS[tab], all = L.total(), n, items = [], per = 12;
    K.backdrop(ctx, W, H);
    UI.button(ctx, 40, 34, 120, 38, '← Volver', function () { UI.go(UI.logBack); }, { size: 16 });
    K.title(ctx, 'Condecoraciones', 396, 53, 30);
    // una pestaña por metal: bronce (fáciles), plata (normales) y oro (difíciles)
    L.TIERS.forEach(function (tr, k) {
      var c = L.count(k), x = 632 + k * 206;
      UI.button(ctx, x, 34, 196, 38, '', function () { UI.logTab = k; UI.logPage = 0; }, { active: tab === k });
      L.medal(ctx, x + 22, 59, 0.36, k, 'granada', true);
      fit(ctx, tr.name + ' · ' + c.got + ' / ' + c.total, x + 42, 59, 146, 17, D.INK, 'left', true);
      if (c.fresh) badge(ctx, x + 192, 38, c.fresh);
    });

    K.panel(ctx, 40, 92, 1200, 598);
    D.text(ctx, 'Medallas ' + T.of + ': las ' + T.kind, 60, 120, 16, D.INK, 'left', true);
    D.text(ctx, 'Foja de servicios: ' + all.got + ' de ' + all.total + ' condecoraciones', 1220, 120, 14, D.INK2, 'right', false, true);
    for (n = 0; n < L.list.length; n++) if (L.list[n].tier === tab) items.push(L.list[n]);
    var pp = logPaging(items, per), pg = pp.pg;
    if (pp.pages > 1) {
      UI.button(ctx, 560, 100, 44, 28, '‹', pg > 0 ? function () { UI.logPage = pg - 1; } : null, { size: 22, disabled: pg <= 0 });
      D.text(ctx, 'Página ' + (pg + 1) + ' de ' + pp.pages, 668, 120, 15, D.INK, 'center', true);
      UI.button(ctx, 732, 100, 44, 28, '›', pg < pp.pages - 1 ? function () { UI.logPage = pg + 1; } : null, { size: 22, disabled: pg >= pp.pages - 1 });
    }
    var rows = Math.ceil(Math.min(per, items.length) / 3), gap = 8, y0 = 132, ch = Math.min(124, (546 - (rows - 1) * gap) / rows), cw = 382;
    items.slice(pg * per, pg * per + per).forEach(function (a, i) {
      logroCard(ctx, a, 56 + (i % 3) * (cw + 11), y0 + ((i / 3) | 0) * (ch + gap), cw, ch);
    });
  }

  // Aviso de medalla ganada: en batalla entra por la derecha, bajo la barra; en los menús baja desde arriba
  function drawToast(ctx) {
    var L = TD.Logros, c = L.cur;
    if (!c) return;
    var a = c.a, T = L.TIERS[a.tier], w = 356, h = 76, inGame = UI.screen === 'game';
    var q = Math.min(1, c.t / 0.3), e = 1 - (1 - q) * (1 - q) * (1 - q);
    var x = inGame ? W - w - 12 + (1 - e) * (w + 24) : W / 2 - w / 2;
    var y = inGame ? (UI.tut ? 124 : 52) : 24 - (1 - e) * (h + 34);
    var clip = false;
    if (inGame && C) {
      if (UI.modal === 'end' && UI.game && UI.game.state === 'won') {
        // sobre el panel de victoria: en el hueco entre los objetivos y los botones
        x = W / 2 - w / 2; y = H / 2 + 66 + (1 - e) * 16;
      } else if (UI.modal || UI.settings) {
        x = W / 2 - w / 2; y = 4 - (1 - e) * (h + 14);
      } else {
        // entra por la derecha, justo debajo de la barra superior
        var tg = UI.game, up = !!tg && !!sheetKind(tg) && sheetTop(tg, WT);      // la bandeja está arriba
        x = W - w - 10 + (1 - e) * (w + 20); y = CT + (up ? CSH + 8 : (UI.tut ? 76 : 8));
        clip = true;
        ctx.save(); ctx.beginPath(); ctx.rect(0, CT, W, H - CT); ctx.clip();
      }
    }
    ctx.save();
    ctx.globalAlpha = TD.clamp((L.TOAST - c.t) / 0.4, 0, 1);
    // pliego de pergamino con el marco del metal de la medalla
    K.panel(ctx, x, y, w, h, { frame: metal(T), f: 5 });
    L.medal(ctx, x + 40, y + h / 2 + 11, 0.84 + 0.1 * Math.sin(Math.min(1, c.t / 0.45) * Math.PI), a.tier, a.icon, true);
    var rotulo = 'CONDECORACIÓN ' + T.of.toUpperCase();
    D.font(ctx, 10.5, true);
    K.chip(ctx, x + 74, y + 10, ctx.measureText(rotulo).width + 16, 17, metal(T));
    D.text(ctx, rotulo, x + 82, y + 22.5, 10.5, D.INK, 'left', true);
    fit(ctx, a.name, x + 76, y + 47, w - 90, 19, D.INK, 'left', true);
    fit(ctx, a.desc, x + 76, y + 64, w - 90, 12.5, D.INK2, 'left', false, true);
    ctx.restore();
    if (clip) ctx.restore();
  }

  /* ================================================================
   *                         HUD DE BATALLA
   * ================================================================ */
  // Moneda + precio
  function price(ctx, x, y, n, can, size, r) {
    K.coin(ctx, x, y, r);
    D.text(ctx, String(n), x + r + 5, y + size * 0.34, size, can ? D.INK : '#800d20', 'left', true);
  }

  function towerButton(ctx, g, key, n, x, y, w, h) {
    var def = TD.TOWERS[key], can = g.gold >= def.cost;
    var active = g.armed === key;
    var hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov && can, { disabled: !can, active: active });
    K.medallion(ctx, x + 28, y + h / 2 - 2, 18, can ? K.T.hoja : K.T.off, can ? K.T.oro : K.T.acero);
    K.towerIcon(ctx, key, x + 28, y + h / 2 - 2, 1.2);
    fit(ctx, TD.towerName(key, g.lvl.act), x + 54, y + 25, w - 61, 15, can ? D.INK : D.INK2, 'left', true);
    price(ctx, x + 62, y + 43, def.cost, can, 15, 7);
    K.chip(ctx, x + w - 25, y + 35, 18, 18, K.T.hoja);
    D.text(ctx, String(n + 1), x + w - 16, y + 49, 12.5, D.INK2, 'center', true);
    UI.zone(x, y, w, h, function () { UI.pickTower(key); });
    return hov;
  }

  // Elegir una torre (botón o teclas 1-4)
  UI.pickTower = function (key) {
    var g = UI.game;
    if (!g || UI.modal) return;
    if (g.sel && g.sel.slot && !g.sel.slot.tower) {
      g.build(g.sel.slot, key, false);
    } else {
      g.armed = g.armed === key ? null : key;
      if (g.armed) { g.sel = null; g.mode = null; }
      TD.Audio.play('click');
    }
  };

  // Mejora que existe pero todavía no está habilitada en esta batalla: candado y dónde se consigue
  function lockedUpgrade(ctx, g, tw, b, x, y, w, h) {
    var br = tw.def.branches[b], at = TD.LEVELS[tw.unlockAt()], px = C ? 10 : 12;
    K.button(ctx, x, y, w, h, false, { disabled: true });
    fit(ctx, br.name + ' ' + ['I', 'II', 'III'][tw.level], x + px, y + (C ? 21 : 22), w - 48, C ? 15.5 : 16, D.INK2, 'left', true);
    K.padlock(ctx, x + w - 22, y + 15);
    var msg = 'Se habilita en «' + at.name + '»' + (at.act !== g.lvl.act ? ' (' + TD.ACTS[at.act].name.split(' — ')[0] + ')' : '');
    wrapMax(ctx, msg, x + px, y + (C ? 38 : 40), w - px - 10, C ? 13.5 : 14, 12, D.INK2, Math.max(1, Math.floor((h - 28) / 14)));
    UI.zone(x, y, w, h, function () { lockedMsg(g, tw); });
  }

  function lockedMsg(g, tw) {
    g.addText(tw.x, tw.y - 80, 'Mejora todavía bloqueada', '#ffd76a', 14);
    TD.Audio.play('deny');
  }

  // Cintita «¡Nueva!» sobre una mejora que se estrena en esta batalla
  function newTag(ctx, g, tw, x, y, w) {
    if (g.idx === 0 || TD.UPGRADE_UNLOCK[tw.key][tw.level] !== g.idx) return;
    var tw2 = 50, tx = x + w - tw2 - 10, ty = y - 8;
    K.chip(ctx, tx, ty, tw2, 16, K.T.oro);
    D.text(ctx, '¡Nueva!', tx + tw2 / 2, ty + 12, 11, D.INK, 'center', true);
  }

  function upgradeButton(ctx, g, tw, b, x, y, w, h, keyHint) {
    if (tw.locked()) { lockedUpgrade(ctx, g, tw, b, x, y, w, h); return; }
    var br = tw.def.branches[b], cost = tw.upgradeCost(b), can = g.gold >= cost;
    var hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov && can, { disabled: !can });
    var lvlTxt = ['I', 'II', 'III'][tw.level];
    fit(ctx, br.name + ' ' + lvlTxt + (keyHint ? '  [' + keyHint + ']' : ''), x + 12, y + 22, w - 90, 16, can ? D.INK : D.INK2, 'left', true);
    price(ctx, x + w - 62, y + 17, cost, can, 15, 7);
    D.wrap(ctx, br.desc, x + 12, y + 40, w - 22, 14, 12, D.INK2, 'left');
    newTag(ctx, g, tw, x, y, w);
    UI.zone(x, y, w, h, function () {
      if (!tw.upgrade(b)) { g.addText(tw.x, tw.y - 80, 'Te falta oro', '#ffb0a0', 14); g.goldDeny = 0.4; }
    });
  }

  function cooldownOverlay(ctx, x, y, w, h, frac) {
    if (frac <= 0) return;
    ctx.fillStyle = 'rgba(30,20,10,0.5)';
    D.rr(ctx, x, y, w * Math.min(1, frac), h, Math.min(10, h * 0.28)); ctx.fill();
  }

  /* ---------------- piezas del HUD que comparten los dos diseños ---------------- */
  // Marcadores de entrada: muestran por dónde viene la oleada y sirven para llamarla.
  // mk agranda el dibujo y half es la mitad del lado de la zona de toque (en px del mundo);
  // dodge (opcional) corre el marcador para que no quede tapado por la interfaz.
  function entryMarkers(ctx, g, mk, half, dodge) {
    var i, t = UI.t, next = g.lvl.waves[g.waveIdx], used = {};
    for (i = 0; i < next.groups.length; i++) used[next.groups[i].path] = true;
    g.entries.forEach(function (en) {
      if (!used[en.pi]) return;
      var r = (17 + Math.sin(t * 5) * 2) * mk, m = mk > 1 ? 28 * mk : 0;      // agrandado, no se sale del mundo
      var ex = m ? TD.clamp(en.x, m, TD.W - m) : en.x, ey = dodge ? dodge(en.x, en.y, r + 5 * mk) : en.y;
      K.medallion(ctx, ex, ey, r - 2 * mk, K.T.punzo);
      K.towerIcon(ctx, 'granaderos', ex, ey, 0.9 * mk);
      if (g.state === 'running' && g.nextTimer > 0) {
        ctx.strokeStyle = D.GOLD; ctx.lineWidth = 4 * mk;
        ctx.beginPath(); ctx.arc(ex, ey, r + 5 * mk, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, g.nextTimer / 30)); ctx.stroke();
      }
      UI.zone(ex - half, ey - half, half * 2, half * 2, function () { g.callWave(false); });
    });
  }

  // Vidas, oro y oleada: el extremo izquierdo de la barra superior
  function topStatus(ctx, g) {
    var flash = g.lifeFlash > 0 ? 1 + g.lifeFlash : 1;
    function txt(s, x, y, size, color, maxW) { K.label(ctx, s, x, y, maxW || 200, size, color, 'left', true); }
    K.heart(ctx, 28, 22, 10 * flash);
    txt(String(g.lives), 46, 29, 22, g.lives <= 5 ? '#e85a4f' : D.BLANCO);
    var gp = g.goldPulse > 0 ? g.goldPulse / 0.22 : 0;
    var gdx = g.goldDeny > 0 ? Math.sin(g.goldDeny * 60) * g.goldDeny * 10 : 0;
    K.coin(ctx, 112 + gdx, 22, 11 * (1 + gp * 0.25));
    ctx.save();
    ctx.translate(130 + gdx, 29); ctx.scale(1 + gp * 0.12, 1 + gp * 0.12);
    txt(String(Math.floor(g.gold)), 0, 0, 22, g.goldDeny > 0 ? '#e85a4f' : '#f7dc8a');
    ctx.restore();
    if (g.goldPlusT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, g.goldPlusT / 0.3);
      D.font(ctx, 22, true);
      var gw = ctx.measureText(String(Math.floor(g.gold))).width;
      txt('+' + g.goldPlus, 136 + gw, 27 - (0.9 - g.goldPlusT) * 6, 14, '#f7dc8a');
      ctx.restore();
    }
    if (g.endless) {
      // Resistencia: oleada actual y récord (dorado si se está batiendo ahora)
      txt('Oleada ' + g.waveIdx, 230, 22, 17, D.BLANCO, 130);
      var rb = Math.max(g.record, g.cleared);
      txt(g.newRecord ? '¡Récord! ' + oleadas(rb) : 'Récord: ' + (rb > 0 ? oleadas(rb) : '—'), 230, 37, 11.5, g.newRecord ? '#f7dc8a' : D.PARCH, 130);
      return;
    }
    txt('Oleada ' + g.waveIdx + ' / ' + g.lvl.waves.length, 230, 29, 19, D.BLANCO, 134);
  }

  function bossBar(ctx, g, cx, by, bw) {
    var b = g.boss, bx = cx - bw / 2;
    K.plaque(ctx, bx, by, bw, 36, K.T.cuero, K.T.oro[1]);
    K.label(ctx, b.def.name + ' — fase ' + b.phase + ' de 3', cx, by + 15, bw - 20, 13, D.PARCH, 'center', true);
    K.bar(ctx, bx + 14, by + 20, bw - 28, 10, Math.max(0, b.hp / b.maxHp), b.phase === 3 ? '#e85a4f' : (b.phase === 2 ? '#e0762f' : D.SCARLET));
    ctx.fillStyle = D.PARCH;
    ctx.fillRect(bx + 14 + (bw - 28) * 0.66 - 1, by + 19, 2, 12);
    ctx.fillRect(bx + 14 + (bw - 28) * 0.33 - 1, by + 19, 2, 12);
  }

  function drawBanner(ctx, g, cx, ty, maxW, size) {
    var bn = g.banner, a = Math.min(1, bn.t * 5, (bn.dur - bn.t) * 3);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    D.font(ctx, size, true);
    var tw2 = Math.min(maxW - 70, ctx.measureText(bn.text).width + 60);
    ty -= (1 - Math.min(1, bn.t * 5)) * 10;          // baja deslizándose
    K.ribbon(ctx, cx, ty + 18, tw2, 36, K.T.punzo);
    K.label(ctx, bn.text, cx, ty + 24.5, tw2 - 24, size, D.BLANCO, 'center', true);
    ctx.restore();
  }

  // Renglón de ayuda según lo que esté seleccionado (en compacto, sin atajos de teclado)
  function infoText(g) {
    var sel = g.sel, lvl = g.lvl;
    if (g.mode === 'rally') return 'Tocá dónde querés que formen los granaderos (dentro del alcance del cuartel).';
    if (sel && sel.tower) return sel.tower.title() + '  ·  ' + sel.tower.info();
    if (g.armed) {
      var ad = TD.TOWERS[g.armed], am = TD.DMG[ad.base.type];
      return ad.name + ': ' + ad.desc + '  |  ' + TD.DMG_NAMES[ad.base.type] + ' — ligera ×' + am.ligera + ' · media ×' + am.media + ' · pesada ×' + am.pesada + '  →  tocá un solar';
    }
    if (sel && sel.slot) return C ? 'Elegí qué construir en este solar.' : 'Elegí qué construir en este solar (botones de abajo o teclas 1 a 4).';
    if (sel && sel.hero) return g.hero.def.name + ' — nivel ' + g.hero.level + '. Tocá el mapa para moverlo. Habilidad' + (C ? '' : ' [H]') + ': ' + g.hero.def.ability.desc;
    if (sel && sel.enemy) {
      var se = sel.enemy;
      return se.def.name + ' — ' + se.def.trait + ' · armadura ' + se.def.armor + ' · vida ' + Math.max(0, Math.ceil(se.hp)) + '/' + se.maxHp + ' · velocidad ' + Math.round(se.def.spd * g.dm.spd) + ' · oro ' + TD.diffGold(g.dm, se.def);
    }
    if (g.canCall()) return 'Próxima oleada: ' + TD.waveSummary(lvl.waves[g.waveIdx]);
    if (g.state === 'running') return 'Última oleada en curso: ¡aguantá la línea!';
    return '';
  }

  // Retrato redondo del héroe (r = 32 en el diseño clásico) con su zona de toque
  function heroPortrait(ctx, g, cx, cy, r) {
    var h = g.hero, hsel = g.sel && g.sel.hero, k = r / 32, gu = h.key === 'guemes';
    K.medallion(ctx, cx, cy, r - 1, hsel ? K.T.celeste : K.T.hoja);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r - 2, 0, TAU); ctx.clip();
    var ho = heroFig(h.key, UI.t, (gu ? 1.25 : 1.7) * k);
    if (h.dead) ctx.globalAlpha = 0.35;
    var foot = gu ? 26 : 36;
    if (TD.Rig.ready(ho)) { ho.s = 1.3 * k; foot = gu ? 68 : 50; }            // busto: cara y sombrero enteros
    D.unit(ctx, cx - (gu ? 4 * k : 0), cy + foot * k, ho);
    ctx.restore();
    if (h.dead) D.textO(ctx, h.reviveT > 0 ? String(Math.ceil(h.reviveT)) : 'oro', cx, cy + 8 * k, 22 * k, '#ffd76a');
    UI.zone(cx - r - 2, cy - r - 2, r * 2 + 6, r * 2 + 4, function () {
      if (h.dead) return;
      g.sel = (g.sel && g.sel.hero) ? null : { hero: true };
      g.armed = null; g.mode = null;
      TD.Audio.play('click');
    });
  }

  function heroXp(h) {
    if (h.level >= 6) return 1;
    var prev = h.level > 1 ? TD.HERO_XP[h.level - 2] : 0;
    return TD.clamp((h.xp - prev) / (TD.HERO_XP[h.level - 1] - prev), 0, 1);
  }

  function drawHUD(ctx, g) {
    var lvl = g.lvl, BY = TD.BAR_Y;

    // --- marcadores de entrada (llaman la oleada) ---
    if (g.canCall() && !UI.modal) entryMarkers(ctx, g, 1, 24);

    // --- barra superior ---
    K.woodBar(ctx, 0, 0, W, TD.TOP_H, 1);
    UI.zone(0, 0, W, TD.TOP_H, null);
    topStatus(ctx, g);
    K.label(ctx, lvl.name + ' · ' + lvl.year, W / 2, 27, 420, 20, D.PARCH, 'center', true, true);
    // botones de sistema
    UI.button(ctx, W - 52, 6, 44, 32, '', UI.togglePause);
    K.pauseIcon(ctx, W - 30, 21);
    UI.button(ctx, W - 104, 6, 44, 32, 'x' + g.speed, function () { g.speed = g.speed === 1 ? 2 : 1; TD.Audio.play('click'); }, { size: 17, active: g.speed === 2 });
    UI.button(ctx, W - 156, 6, 44, 32, '', function () { TD.Audio.setOn(!TD.Audio.on); });
    K.soundIcon(ctx, W - 134, 21, TD.Audio.on);
    UI.button(ctx, W - 208, 6, 44, 32, '', function () { TD.Audio.setMusic(!TD.Audio.music); });
    K.musicIcon(ctx, W - 186, 21, TD.Audio.music);
    UI.button(ctx, W - 260, 6, 44, 32, '', function () { if (!UI.modal) UI.togglePause(); UI.settings = true; });
    D.diffIcon(ctx, g.diff, W - 238, 21, 0.54, true);

    // --- barra del jefe ---
    if (g.boss && !g.boss.dead && !g.boss.gone) bossBar(ctx, g, W / 2, 52, 440);

    // --- cartel ---
    if (g.banner && !UI.modal) drawBanner(ctx, g, W / 2, UI.tut ? 124 : (g.boss ? 98 : 62), 900, 22);

    // --- franja de información ---
    var info = infoText(g), sel = g.sel;
    if (info) {
      ctx.fillStyle = 'rgba(42,28,18,0.88)'; ctx.fillRect(0, BY - 28, W, 28);
      ctx.fillStyle = K.T.oro[2]; ctx.fillRect(0, BY - 28, W, 1.5);
      fit(ctx, info, 14, BY - 9, W - 28, 14, D.PARCH, 'left', false);
    }

    // --- barra inferior ---
    K.woodBar(ctx, 0, BY, W, H - BY, -1);
    UI.zone(0, BY - 28, W, H - BY + 28, null);

    // héroe
    var h = g.hero;
    heroPortrait(ctx, g, 46, BY + 40, 32);
    K.label(ctx, h.def.name + ' · Nv ' + h.level, 88, BY + 20, 126, 14, D.BLANCO, 'left', true);
    K.bar(ctx, 88, BY + 24, 126, 10, h.dead ? 0 : h.hp / h.maxHp, D.CELESTE);
    K.bar(ctx, 88, BY + 36, 126, 6, heroXp(h), D.GOLD);
    var hReady = !h.dead && h.abCd <= 0;
    UI.button(ctx, 88, BY + 46, 126, 29, hReady ? h.def.ability.name + ' [H]' : (h.dead ? 'Caído' : Math.ceil(h.abCd) + ' s'), function () { h.useAbility(); }, { size: 12, disabled: !hReady, primary: hReady });
    if (!h.dead && h.abCd > 0) cooldownOverlay(ctx, 88, BY + 46, 126, 29, h.abCd / h.abilityCd());

    // zona de contexto
    var cx = 232, cy = BY + 8, ch = 64;
    if (sel && sel.tower) {
      var tw = sel.tower, x = cx;
      if (tw.level < 3) {
        if (tw.branch < 0) {
          upgradeButton(ctx, g, tw, 0, x, cy, 216, ch, 'Z'); x += 224;
          upgradeButton(ctx, g, tw, 1, x, cy, 216, ch, 'X'); x += 224;
        } else {
          upgradeButton(ctx, g, tw, tw.branch, x, cy, 300, ch, 'Z'); x += 308;
        }
      } else {
        abilityButton(ctx, tw, x, cy, 300, ch);
        x += 308;
      }
      if (tw.key === 'granaderos') {
        UI.button(ctx, x, cy, 108, ch, 'Reunión [R]', function () { g.mode = g.mode === 'rally' ? null : 'rally'; }, { size: 15, active: g.mode === 'rally' });
        x += 114;
      }
      UI.button(ctx, x, cy, 118, ch, 'Vender +' + tw.sellValue(), function () { g.sell(tw); }, { size: 15, danger: true });
      x += 124;
      UI.button(ctx, x, cy, 40, ch, '×', function () { g.sel = null; g.mode = null; }, { size: 20 });
    } else {
      TD.TOWER_KEYS.forEach(function (key, n) { towerButton(ctx, g, key, n, cx + n * 184, cy, 178, ch); });
    }

    // llamar oleada
    waveButton(ctx, g, 980, cy, 292, ch);
  }

  // Habilidad de la torre con la rama completa
  function abilityButton(ctx, tw, x, y, w, h) {
    var ready = tw.abilityReady(), hv = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hv && ready, { disabled: !ready, primary: ready });
    var ink = ready ? D.BLANCO : D.INK2, sub = ready ? D.PARCH : D.INK2;
    var msg = ready ? tw.def.ability.desc : (tw.disT > 0 ? 'Torre fuera de combate' : 'Lista en ' + Math.ceil(tw.abCd) + ' s');
    if (C) {
      fit(ctx, tw.def.ability.name, x + 10, y + 21, w - 20, 15, ink, 'left', true);
      wrapMax(ctx, msg, x + 10, y + 38, w - 18, 14, 12, sub, Math.max(1, Math.floor((h - 30) / 14)));
    } else {
      fit(ctx, tw.def.ability.name + '  [Q]', x + 12, y + 24, w - 24, 17, ink, 'left', true);
      D.wrap(ctx, msg, x + 12, y + 42, w - 20, 14, 12, sub, 'left');
    }
    if (!ready && tw.abCd > 0) cooldownOverlay(ctx, x, y, w, h, tw.abCd / tw.def.ability.cd);
    UI.zone(x, y, w, h, function () { tw.useAbility(); });
  }

  function waveButton(ctx, g, x, y, w, h) {
    if (!g.canCall()) {
      UI.button(ctx, x, y, w, h, C ? 'Última oleada' : 'Última oleada en curso', null, { disabled: true, size: C ? 15 : 17 });
      return;
    }
    var hov = UI.hover(x, y, w, h), mx = x + w / 2, y1 = y + h / 2 - (C ? 3 : 4), y2 = y1 + (C ? 20 : 21);
    K.button(ctx, x, y, w, h, hov, { primary: true });
    var tw = w - (w >= 170 ? 52 : 12);
    if (g.state === 'prep') {
      K.label(ctx, '¡Llamar oleada!', mx, y1, tw, C ? 18 : 21, D.BLANCO, 'center', true);
      fit(ctx, C ? 'empieza el combate' : 'Espacio · empieza el combate', mx, y2, tw, C ? 12.5 : 13, D.PARCH, 'center');
    } else {
      var eb = g.earlyBonus();
      K.label(ctx, 'Llamar oleada ' + (g.waveIdx + 1), mx, y1, tw, C ? 17 : 19, D.BLANCO, 'center', true);
      fit(ctx, (C ? 'en ' : 'llega en ') + Math.max(0, Math.ceil(g.nextTimer)) + ' s' + (eb > 0 ? (C ? ' · +' + eb + ' de oro' : ' · adelantar: +' + eb + ' de oro') : ''), mx, y2, tw, C ? 12.5 : 13, D.PARCH, 'center');
    }
    UI.zone(x, y, w, h, function () { g.callWave(false); });
  }

  /* ---------------- HUD compacto (celular) ---------------- */
  var CHERO = { x: 8, w: 196, h: 68 };     // tarjeta del héroe, abajo a la izquierda
  var CBLD = 62;                           // lado del botón «Construir», abajo a la derecha
  var CR = { wave: null, pick: null, build: null };   // recuadros que señala el tutorial

  function towerButtonC(ctx, g, key, x, y, w, h) {
    var def = TD.TOWERS[key], can = g.gold >= def.cost, hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov && can, { disabled: !can, active: g.armed === key });
    K.medallion(ctx, x + 29, y + h / 2 - 2, 19, can ? K.T.hoja : K.T.off, can ? K.T.oro : K.T.acero);
    K.towerIcon(ctx, key, x + 29, y + h / 2 - 2, 1.25);
    fit(ctx, TD.towerName(key, g.lvl.act), x + 57, y + 25, w - 64, 16, can ? D.INK : D.INK2, 'left', true);
    price(ctx, x + 65, y + 43, def.cost, can, 17, 7.5);
    UI.zone(x, y, w, h, function () { UI.pickTower(key); });
  }

  function upgradeButtonC(ctx, g, tw, b, x, y, w, h) {
    if (tw.locked()) { lockedUpgrade(ctx, g, tw, b, x, y, w, h); return; }
    var br = tw.def.branches[b], cost = tw.upgradeCost(b), can = g.gold >= cost, hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov && can, { disabled: !can });
    fit(ctx, br.name + ' ' + ['I', 'II', 'III'][tw.level], x + 10, y + 21, w - 78, 15.5, can ? D.INK : D.INK2, 'left', true);
    price(ctx, x + w - 55, y + 16, cost, can, 15.5, 7);
    wrapMax(ctx, br.desc, x + 10, y + 38, w - 18, 13.5, 12, D.INK2, Math.max(1, Math.floor((h - 28) / 14)));
    newTag(ctx, g, tw, x, y, w);
    UI.zone(x, y, w, h, function () {
      if (!tw.upgrade(b)) { g.addText(tw.x, tw.y - 80, 'Te falta oro', '#ffb0a0', 14); g.goldDeny = 0.4; }
    });
  }

  // Llamar la oleada desde la barra superior: dos renglones cortos
  function waveButtonC(ctx, g, x, y, w, h) {
    CR.wave = { x: x, y: y, w: w, h: h };
    if (!g.canCall()) {
      UI.button(ctx, x, y, w, h, 'Última oleada en curso', null, { disabled: true, size: 15 });
      return;
    }
    var hov = UI.hover(x, y, w, h), mx = x + w / 2, eb = g.earlyBonus(), prep = g.state === 'prep';
    K.button(ctx, x, y, w, h, hov, { primary: true });
    var tw = w - (w >= 170 ? 52 : 14);
    K.label(ctx, prep ? '¡Llamar oleada!' : 'Llamar oleada ' + (g.waveIdx + 1), mx, y + 17, tw, 16, D.BLANCO, 'center', true);
    fit(ctx, prep ? 'empieza el combate' : 'llega en ' + Math.max(0, Math.ceil(g.nextTimer)) + ' s' + (eb > 0 ? ' · +' + eb + ' de oro' : ''), mx, y + 30, tw, 12, D.PARCH, 'center');
    UI.zone(x, y, w, h, function () { g.callWave(false); });
  }

  // Un marcador de entrada que cae debajo de la bandeja, de la tarjeta del héroe o del botón
  // «Construir» se corre hasta quedar a la vista (devuelve la nueva y, en px del mundo).
  function dodgeY(wt, kind, top, ex, ey, r) {
    var vx = wt.ox + ex * wt.f, vy = wt.oy + ey * wt.f, rr = r * wt.f + 6, lim;
    if (kind && top) {
      lim = CT + CSH + 10;
      if (vy - rr < lim) vy = lim + rr;
    } else if (kind) {
      lim = H - CSH - 12;
      if (vy + rr > lim) vy = lim - rr;
    } else {
      lim = H - CHERO.h - 14;
      if (vy + rr > lim && (vx - rr < CHERO.x + CHERO.w || vx + rr > W - CBLD - 14)) vy = lim - rr;
    }
    return (vy - wt.oy) / wt.f;
  }

  // Renglón de ayuda flotante: lo que se eligió queda fijo; el aviso de la próxima oleada
  // aparece unos segundos cada vez que cambia (o al tocar «Oleada» en la barra).
  function infoPill(ctx, g) {
    var info = infoText(g), fixed = !!(g.sel || g.mode), a = 1;
    if (!info) return;
    if (!fixed) {
      if (info !== UI.infoKey) { UI.infoKey = info; UI.infoT = 0; }
      a = TD.clamp((7 - UI.infoT) / 0.6, 0, 1);
      if (a <= 0) return;
    }
    var x0 = CHERO.x + CHERO.w + 10, x1 = W - CBLD - 18, maxW = x1 - x0 - 24, lines, pw, ph;
    D.font(ctx, 13, false);
    lines = Math.min(2, countLines(ctx, info, maxW));
    pw = lines > 1 ? maxW + 24 : Math.min(maxW, ctx.measureText(info).width) + 24;
    ph = lines > 1 ? 40 : 26;
    ctx.save();
    ctx.globalAlpha = a;
    K.plaque(ctx, (x0 + x1 - pw) / 2, H - ph - 8, pw, ph);
    wrapMax(ctx, info, (x0 + x1) / 2, H - ph + 9.5, maxW, 15, 13, D.PARCH, 2, 'center');
    ctx.restore();
  }

  // Bandeja: un renglón de ayuda y los botones de construir o de la torre elegida
  function drawSheet(ctx, g, kind, top) {
    var x = 6, w = W - 12, h = CSH, y = top ? CT + 4 : H - h - 6, gap = 6;
    K.plaque(ctx, x, y, w, h, K.T.madera, K.T.oro[1]);
    UI.zone(x, y, w, h, null);
    fit(ctx, infoText(g) || 'Elegí una torre y después tocá un solar del mapa.', x + 14, y + 20, w - 28, 13.5, D.PARCH, 'left');

    var by = y + 30, bh = 62, cx = x + 8, cw = w - 16, bw;
    UI.button(ctx, cx + cw - 52, by, 52, bh, '×', UI.closeSheet, { size: 28 });
    cw -= 52 + gap;
    if (kind === 'tower') {
      var tw = g.sel.tower, sx;
      sx = cx + cw - 112;
      UI.button(ctx, sx, by, 112, bh, '', function () { g.sell(tw); }, { danger: true });
      K.label(ctx, 'Vender', sx + 56, by + 25, 100, 16, D.BLANCO, 'center', true);
      K.coin(ctx, sx + 38, by + 41, 7);
      K.label(ctx, '+' + tw.sellValue(), sx + 50, by + 46.5, 56, 15.5, D.BLANCO, 'left', true);
      cw -= 112 + gap;
      if (tw.key === 'granaderos') {
        sx = cx + cw - 112;
        UI.button(ctx, sx, by, 112, bh, '', function () { g.mode = g.mode === 'rally' ? null : 'rally'; }, { active: g.mode === 'rally' });
        D.text(ctx, 'Punto de', sx + 56, by + 26, 15, D.INK, 'center', true);
        D.text(ctx, 'reunión', sx + 56, by + 45, 15, D.INK, 'center', true);
        cw -= 112 + gap;
      }
      if (tw.level < 3) {
        if (tw.branch < 0) {
          bw = (cw - gap) / 2;
          upgradeButtonC(ctx, g, tw, 0, cx, by, bw, bh);
          upgradeButtonC(ctx, g, tw, 1, cx + bw + gap, by, bw, bh);
        } else {
          upgradeButtonC(ctx, g, tw, tw.branch, cx, by, Math.min(cw, 460), bh);
        }
      } else {
        abilityButton(ctx, tw, cx, by, Math.min(cw, 460), bh);
      }
    } else {
      bw = (cw - gap * 3) / 4;
      TD.TOWER_KEYS.forEach(function (key, n) {
        var tx = cx + n * (bw + gap);
        if (key === 'tiradores') CR.pick = { x: tx, y: by, w: bw, h: bh };
        towerButtonC(ctx, g, key, tx, by, bw, bh);
      });
    }
  }

  function drawHUDC(ctx, g, wt) {
    var mid = W / 2, kind = UI.modal ? null : sheetKind(g), top = !!kind && sheetTop(g, wt), low = !!kind && !top;
    CR.wave = CR.pick = CR.build = null;

    // --- marcadores de entrada, sobre el mundo y agrandados para el dedo ---
    if (g.canCall() && !UI.modal) {
      var mk = TD.clamp(0.95 / wt.f, 1, 1.7);
      push(ctx, wt.f, wt.ox, wt.oy);
      entryMarkers(ctx, g, mk, 26 * mk, function (ex, ey, r) { return dodgeY(wt, kind, top, ex, ey, r); });
      pop(ctx);
    }

    // --- barra superior: vidas, oro, oleada · llamar oleada · dificultad, velocidad y pausa ---
    K.woodBar(ctx, 0, 0, W, CT, 1);
    UI.zone(0, 0, W, CT, null);
    topStatus(ctx, g);
    UI.zone(222, 0, 138, CT, function () { UI.infoKey = ''; });      // tocar «Oleada» repite qué viene
    var bw = 54, bh = 38, by = 3, rx = W - 6 - bw;
    UI.button(ctx, rx, by, bw, bh, '', UI.togglePause);
    K.pauseIcon(ctx, rx + bw / 2, by + bh / 2 - 1);
    rx -= bw + 6;
    UI.button(ctx, rx, by, bw, bh, 'x' + g.speed, function () { g.speed = g.speed === 1 ? 2 : 1; TD.Audio.play('click'); }, { size: 19, active: g.speed === 2 });
    rx -= bw + 6;
    UI.button(ctx, rx, by, bw, bh, '', function () { if (!UI.modal) UI.togglePause(); UI.settings = true; });
    D.diffIcon(ctx, g.diff, rx + bw / 2, by + bh / 2 - 1, 0.6, true);
    var wx0 = 366, wx1 = rx - 10, ww = Math.min(300, wx1 - wx0);
    waveButtonC(ctx, g, wx0 + (wx1 - wx0 - ww) / 2, by, ww, bh);

    // --- jefe y cartel, centrados sobre el mapa ---
    var boss = g.boss && !g.boss.dead && !g.boss.gone, ty = CT + 6 + (top ? CSH + 4 : 0);
    if (boss) { bossBar(ctx, g, mid, ty, Math.min(420, W - 24)); ty += 40; }
    if (g.banner && !UI.modal) drawBanner(ctx, g, mid, ty + (UI.tut && !top ? 70 : 2), W - 40, 19);

    if (low) { drawSheet(ctx, g, kind, top); return; }

    // --- héroe: retrato (lo elige), vida, experiencia y habilidad ---
    var h = g.hero, hx = CHERO.x, hy = H - CHERO.h - 8, bx = hx + 70, hw = CHERO.w - 78;
    K.plaque(ctx, hx, hy, CHERO.w, CHERO.h, K.T.madera, K.T.oro[1]);
    UI.zone(hx, hy, CHERO.w, CHERO.h, null);
    heroPortrait(ctx, g, hx + 35, hy + 34, 27);
    K.brass(ctx, hx + 57, hy + 55, 10);
    D.text(ctx, String(h.level), hx + 57, hy + 59.5, 13, D.INK, 'center', true);
    K.bar(ctx, bx, hy + 7, hw, 10, h.dead ? 0 : h.hp / h.maxHp, D.CELESTE);
    K.bar(ctx, bx, hy + 19, hw, 6, heroXp(h), D.GOLD);
    var hReady = !h.dead && h.abCd <= 0;
    UI.button(ctx, bx, hy + 27, hw, 35, hReady ? h.def.ability.name : (h.dead ? 'Caído' : Math.ceil(h.abCd) + ' s'), function () { h.useAbility(); }, { size: 14, disabled: !hReady, primary: hReady });
    if (!h.dead && h.abCd > 0) cooldownOverlay(ctx, bx, hy + 27, hw, 35, h.abCd / h.abilityCd());

    // --- botón «Construir»: abre la bandeja de torres (o la cierra si quedó arriba) ---
    var cbx = W - CBLD - 8, cby = H - CBLD - 8;
    CR.build = { x: cbx, y: cby, w: CBLD, h: CBLD };
    UI.button(ctx, cbx, cby, CBLD, CBLD, '', function () {
      if (sheetKind(g)) UI.closeSheet(); else { UI.buildOpen = true; g.sel = null; g.mode = null; }
      TD.Audio.play('click');
    }, { active: !!kind });
    K.hammerIcon(ctx, cbx + CBLD / 2, cby + 23);
    fit(ctx, kind ? 'Cerrar' : 'Construir', cbx + CBLD / 2, cby + CBLD - 11, CBLD - 8, 12.5, D.INK, 'center', true);

    if (kind) drawSheet(ctx, g, kind, top);
    else if (!UI.tut && !UI.modal) infoPill(ctx, g);
  }

  /* ---------------- modales de batalla ---------------- */
  // Renglón del arsenal de la batalla: qué mejoras se estrenan (o si todavía no hay)
  function arsenalNote(idx) {
    var nu = TD.newUpgradesText(idx);
    if (idx === 0) return { head: 'Arsenal:', text: 'solo torres básicas. Las mejoras llegan en la próxima batalla.' };
    if (!nu) return null;
    if (TD.allUpgrades(idx)) return { head: '¡Arsenal completo!', text: 'Se suma ' + nu + ': todas las mejoras habilitadas.' };
    return { head: 'Nuevas mejoras:', text: nu };
  }

  // El héroe de la batalla, parado al lado del panel (si entra)
  function bystander(ctx, g, px, floor, mood) {
    var key = g.hero.key, cav = key === 'guemes', s = Math.min(C ? 2.3 : 4.4, px / (cav ? 58 : 40));
    if (s < 1.6) return;
    var o = heroFig(key, UI.t, 1), cx = px * 0.56;
    if (mood === 'dizzy') { s *= 0.82; cx = px * 0.66; }      // la bandera se le va para atrás
    o.s = s * (cav ? 0.92 : 1); o.view = 0;
    o.ready = mood === 'guard'; o.dizzy = mood === 'dizzy';
    var c = UI.modalT % 2.2;
    o.cheer = mood === 'cheer' && c < 1.2 ? c / 1.2 : -1;
    o.cast = -1; o.walk = false;
    D.shadow(ctx, cx, floor + 1, (cav ? 15 : 10) * o.s, (cav ? 4.5 : 3) * o.s);
    D.unit(ctx, cx, floor, o);
  }

  function drawBrief(ctx, g) {
    var note = arsenalNote(g.idx);
    var lvl = g.lvl, w = 640, h = 420 + (note ? 36 : 0), x = W / 2 - w / 2, y = H / 2 - h / 2, yy;
    if (g.endless) { drawBriefEndless(ctx, g, w, h, x, y); return; }
    dim(ctx, 0.5);
    K.panel(ctx, x, y, w, h);
    bystander(ctx, g, x, y + h - 6, 'guard');
    actChip(ctx, W / 2 - (C ? 0 : 0), y + 31, TD.ACTS[lvl.act].name, ACT_TONES[lvl.act]);
    K.title(ctx, lvl.name, W / 2, y + 72, 32, K.T.azul, w - 110);
    D.text(ctx, lvl.year + ' · ' + lvl.place, W / 2, y + 127, 17, D.INK2, 'center', false, true);
    ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 50, y + 137); ctx.lineTo(x + w - 50, y + 137); ctx.stroke();
    diffChip(ctx, x + w - 134, y + 16, 118, 34, '', 15);
    D.text(ctx, lvl.speaker + ':', x + 44, y + 162, 16, D.INK, 'left', true);
    yy = D.wrap(ctx, '—' + lvl.talk, x + 44, y + 185, w - 88, 22, 17, D.INK, 'left', false, true);
    yy += 12;
    D.text(ctx, 'Objetivos de estrellas', x + 44, yy, 16, D.INK, 'left', true);
    yy += 26;
    lvl.stars.forEach(function (o) {
      K.star(ctx, x + 54, yy - 5, 8, true);
      D.text(ctx, TD.objectiveText(o), x + 72, yy, 16, D.INK, 'left');
      yy += 25;
    });
    if (note) {
      yy += 8;
      D.font(ctx, 16, true);
      var hw = ctx.measureText(note.head).width;
      D.text(ctx, note.head, x + 44, yy, 16, '#2f5f8f', 'left', true);
      fit(ctx, note.text, x + 52 + hw, yy, w - 96 - hw, 16, D.INK, 'left');
    }
    UI.button(ctx, x + 60, y + h - 70, 200, 46, 'Volver al mapa', function () { UI.go('map'); }, { size: 17 });
    UI.button(ctx, x + w - 320, y + h - 70, 260, 46, '¡A las armas!', function () { UI.modal = null; }, { primary: true, size: 22 });
  }

  function drawBriefEndless(ctx, g, w, h, x, y) {
    var L = g.lvl, best = TD.Endless.best(), yy;
    dim(ctx, 0.5);
    K.panel(ctx, x, y, w, h);
    bystander(ctx, g, x, y + h - 6, 'guard');
    actChip(ctx, W / 2, y + 31, 'Modo especial', K.T.oro);
    K.title(ctx, L.name, W / 2, y + 72, 32, K.T.punzo, w - 110);
    D.text(ctx, L.place + ' · ' + L.year.toLowerCase(), W / 2, y + 127, 17, D.INK2, 'center', false, true);
    ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 50, y + 137); ctx.lineTo(x + w - 50, y + 137); ctx.stroke();
    D.text(ctx, L.speaker + ':', x + 44, y + 160, 16, D.INK, 'left', true);
    yy = wrapMax(ctx, '—' + L.talk, x + 44, y + 184, w - 88, 22, 16.5, D.INK, 3, 'left', false, true);
    yy += 8;
    TD.Logros.medal(ctx, x + 62, yy + 6, 0.4, 2, 'torre', best > 0);
    fit(ctx, best > 0 ? 'Récord personal: ' + oleadas(best) : 'Todavía sin récord: la primera marca la ponés vos.', x + 92, yy + 12, w - 140, 18, D.INK, 'left', true);
    yy += 40;
    fit(ctx, 'Arranca en Fácil, en la oleada 3 es Normal y en la 8, Difícil; después sube de a poco.', x + 44, yy, w - 88, 14.5, D.INK2, 'left', false, true);
    fit(ctx, 'Un jefe cada 5 oleadas (si pasa, 5 vidas menos). La dificultad de Ajustes no cuenta acá.', x + 44, yy + 22, w - 88, 14.5, D.INK2, 'left', false, true);
    UI.button(ctx, x + 60, y + h - 70, 200, 46, 'Volver al mapa', function () { UI.mapSel = EIDX; UI.go('map'); }, { size: 17 });
    UI.button(ctx, x + w - 320, y + h - 70, 260, 46, '¡A resistir!', function () { UI.modal = null; }, { primary: true, size: 22 });
  }

  function drawPause(ctx, g) {
    var w = 420, h = 372, x = W / 2 - w / 2, y = H / 2 - h / 2;
    dim(ctx, 0.55);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, 'Pausa', W / 2, y + 48, 34);
    UI.button(ctx, x + 60, y + 92, w - 120, 50, 'Continuar', UI.togglePause, { primary: true, size: 21 });
    UI.button(ctx, x + 60, y + 154, w - 120, 44, g.endless ? 'Empezar de nuevo' : 'Reiniciar batalla', function () { UI.startLevel(g.idx); }, { size: 18 });
    UI.button(ctx, x + 60, y + 208, w - 120, 44, 'Ajustes', function () { UI.settings = true; }, { size: 18 });
    UI.button(ctx, x + 60, y + 262, w - 120, 44, 'Volver al mapa', function () { if (g.endless) UI.mapSel = EIDX; UI.go('map'); }, { size: 18 });
    if (g.endless) fit(ctx, 'El récord ya está guardado: superaste ' + oleadas(g.cleared) + '.', W / 2, y + h - (C ? 22 : 48), w - 40, 13, D.INK2, 'center', false, true);
    if (!C) D.text(ctx, 'P o Esc para volver al combate', W / 2, y + h - 26, 14, D.INK2, 'center', false, true);
  }

  /* ---------------- ajustes (panel sobre cualquier pantalla) ---------------- */
  function applyDrag(mx) {
    var d = UI.drag;
    if (!d) return;
    d.set(Math.round(TD.clamp((mx - d.x) / d.w, 0, 1) * 20) / 20);      // de a 5 %
  }

  UI.release = function () {
    var d = UI.drag;
    UI.drag = null;
    if (d && d.done) d.done();
  };

  // Control deslizante: pista, perilla (un botón de casaca), botones − / + y porcentaje.
  function slider(ctx, x, cy, w, val, set, done) {
    var kx = x + w * val, h = 14, bx = x - 56, px = x + w + 16;
    UI.button(ctx, bx, cy - 20, 44, 40, '−', function () { set(Math.max(0, Math.round(val * 10 - 1) / 10)); done(); }, { size: 24 });
    UI.button(ctx, px, cy - 20, 44, 40, '+', function () { set(Math.min(1, Math.round(val * 10 + 1) / 10)); done(); }, { size: 22 });
    K.bar(ctx, x, cy - h / 2, w, h, val, K.T.celeste[1]);
    var hot = UI.drag && UI.drag.x === x || UI.hover(x - 10, cy - 18, w + 20, 36);
    K.brass(ctx, kx, cy, hot ? 15 : 13);
    UI.zone(x - 12, cy - 20, w + 24, 40, function () {
      UI.drag = { x: x, w: w, set: set, done: done };
      applyDrag(UI.mx);
    });
    D.text(ctx, val <= 0 ? 'Mudo' : Math.round(val * 100) + ' %', x + w + 120, cy + 8, 20, D.INK, 'right', true);
  }

  // Botón de sí / no, con su lucecita
  function toggle(ctx, x, y, w, h, label, on, cb, size) {
    var hov = UI.button(ctx, x, y, w, h, '', cb);
    K.label(ctx, label + (on ? ': sí' : ': no'), x + w / 2 + 11, y + h / 2 + size * 0.34 - 1.5 - (hov ? 1 : 0), w - 44, size, D.INK);
    K.medallion(ctx, x + 18, y + h / 2 - 2 - (hov ? 1 : 0), 6, on ? K.T.verde : K.T.punzo);
  }

  function diffCard(ctx, key, x, y, w, h) {
    var d = TD.DIFFS[key], cur = TD.diffKey() === key, hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov, { active: cur });
    // el elegido se mece; los otros se agitan al pasar el mouse
    var wob = cur ? Math.sin(UI.t * 3) * 0.07 : (hov ? Math.sin(UI.t * 10) * 0.12 : 0);
    if (!cur && !hov) ctx.globalAlpha *= 0.8;
    D.diffIcon(ctx, key, x + w / 2, y + 46, cur ? 1.3 : 1.18, false, wob);
    if (!cur && !hov) ctx.globalAlpha /= 0.8;
    D.text(ctx, d.name, x + w / 2, y + h - 28, 22, D.INK, 'center', true);
    fit(ctx, '«' + d.motto + '»', x + w / 2, y + h - 11, w - 14, 13, cur ? D.INK : D.INK2, 'center', false, true);
    UI.zone(x, y, w, h, function () { UI.setDiff(key); });
  }

  function fsLabel() { return TD.PWA.isFullscreen() ? 'Salir de pantalla completa' : 'Pantalla completa'; }

  function drawSettings(ctx) {
    if (C) { drawSettingsC(ctx); return; }
    var A = TD.Audio, S = TD.Save, w = 760, h = 650, x = W / 2 - w / 2, y = H / 2 - h / 2, sx = x + 158, sw = 380;
    var g = UI.screen === 'game' ? UI.game : null, live = g && g.state !== 'won' && g.state !== 'lost';
    dim(ctx, 0.55);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, 'Ajustes', W / 2, y + 42, 30);
    if (TD.PWA.canFullscreen()) UI.button(ctx, x + w - 216, y + 24, 192, 36, fsLabel(), TD.PWA.toggleFullscreen, { size: 15 });

    D.text(ctx, 'Dificultad', x + 64, y + 94, 19, D.INK, 'left', true);
    fit(ctx, live && g.endless ? 'En la Resistencia no cuenta: la dificultad la marca la oleada.'
      : live ? 'Rige desde ya. La victoria cuenta con la más baja que usaste.'
      : 'Podés cambiarla cuando quieras, incluso en plena batalla.', x + w - 64, y + 94, 440, 13, D.INK2, 'right', false, true);
    TD.DIFF_KEYS.forEach(function (key, n) { diffCard(ctx, key, x + 64 + n * 216, y + 106, 200, 138); });
    fit(ctx, TD.diffText(TD.diffKey()), W / 2, y + 268, w - 96, 14.5, D.INK, 'center', false, true);

    D.text(ctx, 'Efectos de sonido', sx, y + 302, 19, D.INK, 'left', true);
    slider(ctx, sx, y + 334, sw, A.sfxVol, A.setSfxVol, function () { A.saveVolumes(); A.play('upgrade'); });
    D.text(ctx, 'Música', sx, y + 378, 19, D.INK, 'left', true);
    slider(ctx, sx, y + 410, sw, A.musVol, A.setMusicVol, function () { A.saveVolumes(); });
    toggle(ctx, W / 2 - 216, y + 446, 200, 40, 'Sonido', A.on, function () { A.setOn(!A.on); }, 17);
    toggle(ctx, W / 2 + 16, y + 446, 200, 40, 'Música', A.music, function () { A.setMusic(!A.music); }, 17);
    toggle(ctx, W / 2 - 216, y + 496, 200, 40, 'Sacudida', S.data.shake, function () { S.data.shake = !S.data.shake; S.save(); }, 17);
    toggle(ctx, W / 2 + 16, y + 496, 200, 40, 'Números de daño', S.data.nums, function () { S.data.nums = !S.data.nums; S.save(); }, 16);
    UI.button(ctx, W / 2 - 110, y + h - 68, 220, 48, 'Listo', function () { UI.settings = false; }, { primary: true, size: 21 });
    UI.button(ctx, x + w - 212, y + h - 64, 148, 40, 'Créditos', function () { UI.creditos = true; }, { size: 16 });
  }

  function drawLevelUp(ctx, g) {
    var hr = g.hero, w = 800, h = 340, x = W / 2 - w / 2, y = H / 2 - h / 2;
    dim(ctx, 0.45);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, '¡' + hr.def.name + ' sube al nivel ' + (hr.level - hr.pendingUps + 1) + '!', W / 2, y + 42, 26, K.T.azul, w - 90);
    D.text(ctx, 'Elegí una mejora', W / 2, y + 87, 17, D.INK2, 'center', false, true);
    hr.def.tree.forEach(function (opt, n) {
      var bx = x + 34 + n * 248, by = y + 100, bw = 236, bh = 200, k;
      var maxed = hr.ranks[n] >= 3;
      var hov = !maxed && UI.hover(bx, by, bw, bh);
      K.button(ctx, bx, by, bw, bh, hov, { disabled: maxed, active: hov });
      D.text(ctx, opt.name, bx + bw / 2, by + 44, 24, D.INK, 'center', true);
      D.wrap(ctx, opt.desc, bx + bw / 2, by + 84, bw - 36, 22, 16, D.INK, 'center');
      for (k = 0; k < 3; k++) K.star(ctx, bx + bw / 2 - 28 + k * 28, by + 158, 10, k < hr.ranks[n]);
      D.text(ctx, maxed ? 'Al máximo' : 'Rango ' + hr.ranks[n] + ' de 3', bx + bw / 2, by + 188, 13, D.INK2, 'center');
      UI.zone(bx, by, bw, bh, maxed ? null : function () {
        if (hr.choose(n)) { TD.Audio.play('upgrade'); if (hr.pendingUps <= 0) UI.modal = null; }
      });
    });
  }

  function drawEnd(ctx, g) {
    var res = g.result || { win: false, stars: 0, met: [] }, lvl = g.lvl, i;
    if (res.endless) { drawEndEndless(ctx, g, res); return; }
    dim(ctx, 0.6);
    if (res.win) {
      var w = 620, h = 460, x = W / 2 - w / 2, y = H / 2 - h / 2;
      K.panel(ctx, x, y, w, h);
      bystander(ctx, g, x, y + h - 6, 'cheer');
      K.title(ctx, '¡Victoria!', W / 2, y + 48, 40);
      D.text(ctx, lvl.name + ' · ' + lvl.year, W / 2, y + 105, 17, D.INK2, 'center', false, true);
      var rd = res.diff || g.diff;
      D.diffIcon(ctx, rd, x + w - 62, y + 56, 1);
      D.text(ctx, TD.DIFFS[rd].name, x + w - 62, y + 102, 14, D.INK2, 'center', true);
      for (i = 0; i < 3; i++) {
        var pop = TD.clamp((UI.modalT - estrellaEn(i)) * 4, 0, 1);
        var sc = i < res.stars ? (pop < 1 ? 0.4 + pop * 0.9 : 1) : 1;
        K.star(ctx, W / 2 - 80 + i * 80, y + 152, 30 * sc, i < res.stars && pop > 0);
      }
      lvl.stars.forEach(function (o, n) {
        var yy = y + 222 + n * 30, ok = res.met[n];
        K.star(ctx, x + 96, yy - 6, 9, ok);
        D.text(ctx, TD.objectiveText(o), x + 116, yy, 17, ok ? D.INK : '#8b7a5c', 'left', ok);
        D.text(ctx, ok ? 'cumplido' : 'pendiente', x + w - 80, yy, 14, ok ? D.GREEN : '#a0522d', 'right', true);
      });
      if (g.idx === TD.LEVELS.length - 1) {
        D.text(ctx, '¡Completaste la campaña! La barranca aguantó.', W / 2, y + 330, 18, '#2f5f8f', 'center', true);
      } else {
        D.text(ctx, 'Vidas: ' + g.lives + ' · Enemigos abatidos: ' + g.stats.kills, W / 2, y + 330, 15, D.INK2, 'center');
        var nx = TD.newUpgradesText(g.idx + 1);
        if (nx) fit(ctx, (TD.allUpgrades(g.idx + 1) ? 'Próxima batalla, arsenal completo: ' : 'En la próxima batalla se habilitan: ') + nx, W / 2, y + 358, w - 60, 16, '#2f5f8f', 'center', true);
      }
      var bw = 170, bx = x + 32;
      UI.button(ctx, bx, y + h - 76, bw, 48, 'Mapa', function () { UI.mapSel = Math.min(TD.LEVELS.length - 1, g.idx + 1); UI.go('map'); }, { size: 18 });
      UI.button(ctx, bx + bw + 12, y + h - 76, bw, 48, 'Reintentar', function () { UI.startLevel(g.idx); }, { size: 18 });
      if (g.idx < TD.LEVELS.length - 1) {
        UI.button(ctx, bx + (bw + 12) * 2, y + h - 76, bw + 28, 48, 'Siguiente batalla', function () { UI.mapSel = g.idx + 1; UI.startLevel(g.idx + 1); }, { primary: true, size: 18 });
      } else {
        UI.button(ctx, bx + (bw + 12) * 2, y + h - 76, bw + 28, 48, 'Enciclopedia', function () { UI.encyTab = 0; UI.encySel = g.idx; UI.go('ency'); }, { primary: true, size: 18 });
      }
    } else {
      var w2 = 600, h2 = 310, x2 = W / 2 - w2 / 2, y2 = H / 2 - h2 / 2;
      K.panel(ctx, x2, y2, w2, h2);
      bystander(ctx, g, x2, y2 + h2 - 6, 'dizzy');
      K.title(ctx, 'Derrota', W / 2, y2 + 52, 40, K.T.punzo);
      D.wrap(ctx, g.bossBreach
        ? '¡' + g.bossBreach + ' cruzó la línea! En ' + g.dm.name + ' si un jefe pasa, la batalla está perdida. Frenalo antes: reforzá el tramo final.'
        : 'El enemigo rompió la línea en la oleada ' + g.waveIdx + ' de ' + lvl.waves.length + '. A reorganizarse: probá otra combinación de torres y mirá qué armadura traen.', W / 2, y2 + 124, w2 - 80, 23, 16, D.INK, 'center', false, true);
      UI.button(ctx, x2 + 28, y2 + h2 - 84, 120, 50, 'Mapa', function () { UI.go('map'); }, { size: 19 });
      diffChip(ctx, x2 + 160, y2 + h2 - 84, 240, 50, 'Dificultad: ', 17);
      UI.button(ctx, x2 + 412, y2 + h2 - 84, 160, 50, 'Reintentar', function () { UI.startLevel(g.idx); }, { primary: true, size: 21 });
    }
  }

  // Fin de la Resistencia: siempre termina cayendo; lo que importa es hasta dónde se llegó
  function drawEndEndless(ctx, g, res) {
    var w = 600, h = 340, x = W / 2 - w / 2, y = H / 2 - h / 2, pop = TD.clamp((UI.modalT - 0.25) * 4, 0, 1);
    dim(ctx, 0.6);
    K.panel(ctx, x, y, w, h);
    bystander(ctx, g, x, y + h - 6, res.record ? 'cheer' : 'dizzy');
    K.title(ctx, res.record ? '¡Nuevo récord!' : 'Cayó el fortín', W / 2, y + 50, 36, res.record ? K.T.azul : K.T.punzo);
    if (res.record && UI.starSnd < 1 && pop > 0) { UI.starSnd = 1; TD.Audio.play('star', 2); }
    ctx.save();
    ctx.translate(W / 2, y + 128); ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
    TD.Logros.medal(ctx, -150, -8, 0.5, 2, 'torre', res.waves > 0);
    D.text(ctx, 'Resististe ' + oleadas(res.waves), 20, 4, 30, D.INK, 'center', true);
    ctx.restore();
    var sub = res.record
      ? (res.prev > 0 ? 'Tu marca anterior era de ' + oleadas(res.prev) + '.' : 'Es tu primera marca: ahora a superarla.')
      : 'Récord personal: ' + oleadas(res.best) + (res.best - res.waves > 0 ? ' (te faltaron ' + (res.best - res.waves + 1) + ' para batirlo)' : '') + '.';
    fit(ctx, sub, W / 2, y + 178, w - 60, 17, D.INK2, 'center', false, true);
    fit(ctx, 'Llegaste a la oleada ' + g.waveIdx + ' · ' + g.stats.kills + ' enemigos abatidos · ' + g.towers.length + ' torres en pie', W / 2, y + 206, w - 60, 14.5, D.INK2, 'center');
    UI.button(ctx, x + 40, y + h - 84, 200, 50, 'Mapa', function () { UI.mapSel = EIDX; UI.go('map'); }, { size: 19 });
    UI.button(ctx, x + w - 280, y + h - 84, 240, 50, 'Otra vez', function () { UI.startLevel(g.idx); }, { primary: true, size: 21 });
  }

  /* En pausa el campo está quieto: se dibuja una vez, se le saca una foto y se copia hasta que se
   * retoma. La interfaz sigue viva. Lo que todavía puede cambiar el campo va en la clave: tamaño de
   * la vista, dificultad y números de daño (Ajustes), solar bajo el mouse e imágenes que terminan
   * de cargar. */
  var FOTO = { cv: null, g: null, clave: '' };
  function soltarFoto() {
    if (!FOTO.cv) return;
    FOTO.cv.width = FOTO.cv.height = 0;                       // devuelve la memoria ya, sin esperar al recolector
    FOTO.cv = FOTO.g = null;
  }
  function drawField(ctx, g, dibuja) {
    if (UI.modal !== 'pause') { soltarFoto(); dibuja(); return; }
    var cv = ctx.canvas, sobre = '';
    g.slots.forEach(function (s, i) { var c = TD.corrido(s); if (!s.tower && TD.dist(g.mx, g.my, s.x + c.x, s.y + c.y - 4) < 30 * V.zoom) sobre += i + '.'; });
    if (g.armed) sobre += '/' + g.slots.indexOf(g.slotAt(g.mx, g.my));                    // el alcance de la torre armada
    var clave = [cv.width, cv.height, W, H, g.time, g.diff, TD.Juice.opt('nums'), sobre, TD.Rig.hojas].join();
    ctx.save();
    if (FOTO.cv && FOTO.g === g && FOTO.clave === clave) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(FOTO.cv, 0, 0);
    } else {
      dibuja();
      FOTO.cv = FOTO.cv || document.createElement('canvas');
      FOTO.cv.width = cv.width; FOTO.cv.height = cv.height;                                // de paso, lo limpia
      FOTO.cv.getContext('2d').drawImage(cv, 0, 0);
      FOTO.g = g; FOTO.clave = clave;
    }
    ctx.restore();
  }

  function drawGame(ctx) {
    var g = UI.game;
    if (!g) return;
    var wt = worldLayout(), J = TD.Juice;
    drawField(ctx, g, function () {
      if (!C) { g.render(ctx); return; }
      // el mundo, achicado y recortado a su recuadro; alrededor, la interfaz compacta
      // (si la pantalla es más apaisada que el mapa, sobran franjas de madera a los costados)
      ctx.fillStyle = '#2e2012'; ctx.fillRect(0, 0, W, H);
      if (wt.ax > 1) {
        ctx.fillStyle = 'rgba(224,174,50,0.55)';
        ctx.fillRect(wt.ax - 2, wt.ay, 2, wt.ah); ctx.fillRect(wt.ax + wt.aw, wt.ay, 2, wt.ah);
      }
      ctx.save();
      ctx.beginPath(); ctx.rect(wt.ax, wt.ay, wt.aw, wt.ah); ctx.clip();
      ctx.translate(wt.ox, wt.oy); ctx.scale(wt.f, wt.f);
      g.render(ctx);
      ctx.restore();
    });
    if (C) drawHUDC(ctx, g, wt); else drawHUD(ctx, g);
    // las monedas vuelan (en coordenadas del mundo) hasta el contador de oro de la barra
    J.HUD_COIN.x = (112 - wt.ox) / wt.f; J.HUD_COIN.y = (22 - wt.oy) / wt.f;
    push(ctx, wt.f, wt.ox, wt.oy);
    J.drawOverlay(ctx, g);
    pop(ctx);
    if (UI.tut && !UI.modal) drawTutorial(ctx, g);
    if (UI.modal) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, UI.modalT / 0.16);      // los paneles aparecen con un fundido corto
      if (UI.modal === 'brief') drawBrief(ctx, g);
      else if (UI.modal === 'pause') drawPause(ctx, g);
      else if (UI.modal === 'levelup') drawLevelUp(ctx, g);
      else if (UI.modal === 'end') drawEnd(ctx, g);
      ctx.restore();
    }
  }

  /* ================================================================
   *              PANTALLAS EN DISEÑO COMPACTO (CELULAR)
   * La vista mide W x 480 (W entre 854 y 1280). Mismo contenido que las
   * pantallas clásicas, reacomodado para leerse y tocarse con el dedo:
   * menos cosas a la vez, y fichas o páginas en lugar de columnas largas.
   * ================================================================ */
  function drawMenuC(ctx) {
    var mx = W / 2, gy = 438, sm = Math.max(158, mx - 330), inst = TD.PWA.canInstall();
    K.backdrop(ctx, W, H);
    K.field(ctx, W, H, gy);
    K.frame(ctx, W, H, 9.5);
    masthead(ctx, mx, 46, 19, 116, 42, 170, 13.5, W - 100);
    menuCounters(ctx, 20, 20, 15);

    castHero(ctx, 'belgrano', sm - 94, gy + 2, 2.7, 1, 0);
    castHero(ctx, 'sanmartin', sm, gy + 12, 2.85, 1, 3);
    castHero(ctx, 'guemes', W - Math.max(100, mx - 320), gy + 10, 2.7, -1, 6);

    UI.button(ctx, mx - 150, 194, 300, 54, 'Jugar', play, { primary: true, size: 27 });
    UI.button(ctx, mx - 226, 258, 220, 44, 'Enciclopedia', function () { UI.go('ency'); }, { size: 18 });
    medalButton(ctx, mx + 6, 258, 220, 44, 17);
    UI.button(ctx, mx - 226, 310, 220, 44, 'Ajustes', function () { UI.settings = true; }, { size: 18 });
    var rl = UI.confirmReset > 0 ? '¿Seguro? Tocá de nuevo' : 'Borrar progreso';
    if (inst) {
      UI.button(ctx, mx + 6, 310, 220, 44, 'Instalar el juego', TD.PWA.install, { size: 18, primary: true });
      UI.button(ctx, mx - 110, 364, 220, 34, rl, resetProgress, { size: 14, danger: UI.confirmReset > 0 });
    } else {
      UI.button(ctx, mx + 6, 310, 220, 44, rl, resetProgress, { size: 15, danger: UI.confirmReset > 0 });
    }
  }

  /* ---------------- héroe: lista a la izquierda, ficha a la derecha ---------------- */
  function drawHeroSelectC(ctx) { inFrame(ctx, drawHeroSelectCBody, 12, 8, 466); }

  function drawHeroSelectCBody(ctx) {
    var t = UI.t, keys = TD.HERO_KEYS;
    if (UI.heroSel < 0 || UI.heroSel >= keys.length) UI.heroSel = Math.max(0, keys.indexOf(TD.Save.data.hero));
    UI.button(ctx, 12, 8, 112, 38, '← Volver', function () { UI.go(UI.heroBack); }, { size: 15 });
    K.title(ctx, 'Elegí tu héroe', W / 2, 27, 22);
    fit(ctx, 'Te acompaña en toda la campaña y podés cambiarlo desde el mapa. La selección no representa la realidad: es solo para el juego.', W / 2, 59, W - 60, 12.5, '#8a5a55', 'center', false, true);

    keys.forEach(function (key, n) {
      var def = TD.HEROES[key], x = 12, y = 70 + n * 134, w = 196, h = 128, on = UI.heroSel === n, gu = key === 'guemes';
      var hov = UI.hover(x, y, w, h);
      K.button(ctx, x, y, w, h, hov, { active: on });
      K.medallion(ctx, x + 54, y + 60, 40, on ? K.T.hoja : K.T.celeste);
      var o = heroFig(key, t, gu ? 1.45 : 1.8);
      heroDemo(o, on, t);
      D.shadow(ctx, x + 54, y + 96, 26, 6);
      D.unit(ctx, x + 54 - (gu ? 5 : 0), y + 95, o);
      fit(ctx, def.name, x + 104, y + 56, w - 112, 17, D.INK, 'left', true);
      if (TD.Save.data.hero === key) D.text(ctx, 'Tu héroe', x + 104, y + 76, 12.5, '#2f5f8f', 'left', false, true);
      UI.zone(x, y, w, h, function () { UI.heroSel = n; });
    });

    var key = keys[UI.heroSel], def = TD.HEROES[key], cur = TD.Save.data.hero === key;
    var px = 220, py = 70, pw = W - 232, ph = 396, tx = px + 24, tw = pw - 48, yy;
    K.panel(ctx, px, py, pw, ph);
    D.text(ctx, def.name, tx, py + 40, 27, D.INK, 'left', true);
    D.text(ctx, def.title, tx, py + 60, 14, D.INK2, 'left', false, true);
    D.text(ctx, 'Vida ' + def.hp + ' · Daño ' + def.dmg + ' (' + TD.DMG_NAMES[def.type] + ') · Vel. ' + def.spd, px + pw - 24, py + 38, 13, D.INK2, 'right');
    yy = wrapMax(ctx, def.bio, tx, py + 90, tw, 22, 16, D.INK, 3);
    D.text(ctx, 'Habilidad: ' + def.ability.name, tx, yy + 8, 16, '#2f5f8f', 'left', true);
    yy = wrapMax(ctx, def.ability.desc, tx, yy + 31, tw, 22, 16, D.INK, 2);
    ctx.strokeStyle = 'rgba(59,42,26,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tx, yy - 6); ctx.lineTo(px + pw - 24, yy - 6); ctx.stroke();
    D.text(ctx, 'En la historia real', tx, yy + 12, 14, D.INK, 'left', true);
    def.epochs.forEach(function (ep, i) {
      var ry = yy + 22 + i * 23;
      epochTag(ctx, tx, ry, ep, i);
      fit(ctx, ep.t, tx + 42, ry + 14, tw - 42, 13, D.INK, 'left');
    });
    UI.button(ctx, px + pw / 2 - 160, py + ph - 54, 320, 42, cur ? 'Seguir con ' + def.name : 'Elegir a ' + def.name, function () {
      TD.Save.data.hero = key; TD.Save.save();
      UI.go('map');
    }, { primary: true, size: 18 });
  }

  /* ---------------- campaña: mapa achicado + ficha del nivel ---------------- */
  function drawMapC(ctx) {
    var S = TD.Save.data, lc = TD.Logros.total(), k2;
    K.backdrop(ctx, W, H);
    // Todo va por dentro del marco doble del pergamino (que se estira con la vista): antes la
    // barra arrancaba en y = 7, encima del marco, y en el teléfono parecía salirse de la pantalla.
    var fi = frameInset(), ix = fi.x, iy = fi.y, bh = 36, x = ix;
    UI.button(ctx, x, iy, 88, bh, '← Menú', function () { UI.go('menu'); }, { size: 14 }); x += 94;
    UI.button(ctx, x, iy, 160, bh, 'Héroe: ' + TD.HEROES[heroKey()].name, function () { UI.heroBack = 'map'; UI.go('hero'); }, { size: 14 }); x += 166;
    UI.button(ctx, x, iy, 112, bh, 'Enciclopedia', function () { UI.go('ency'); }, { size: 14 }); x += 118;
    diffChip(ctx, x, iy, 138, bh, '', 14); x += 144;
    UI.button(ctx, x, iy, 90, bh, '', function () { UI.openLogros('map'); });
    TD.Logros.medal(ctx, x + 18, iy + bh / 2 + 6, 0.32, 2, 'granada', true);
    D.text(ctx, lc.got + ' / ' + lc.total, x + 33, iy + bh / 2 + 5, 14, D.INK, 'left', true);
    if (lc.fresh) badge(ctx, x + 86, iy + 4, lc.fresh);
    x += 96;
    UI.button(ctx, x, iy, 80, bh, 'Ajustes', function () { UI.settings = true; }, { size: 14 });
    // estrellas: pegadas al margen derecho del marco, no al borde de la pantalla
    var stTxt = TD.Save.totalStars() + ' / ' + (TD.LEVELS.length * 3);
    D.font(ctx, 16, true);
    var stW = ctx.measureText(stTxt).width;
    D.text(ctx, stTxt, W - ix - 2, iy + bh / 2 + 6, 16, D.INK, 'right', true);
    K.star(ctx, W - ix - 2 - stW - 14, iy + bh / 2, 11, true);

    // el mapa clásico (800x600) entra achicado a la izquierda, con una lupa de 1,1: lo que no
    // entra se recorta de los bordes (arriba y a los costados, donde no hay nodos)
    var top = iy + bh + 7, avH = H - iy - top, lugar = W - 2 * ix - 8 - 330;
    var s0 = Math.min(avH / 600, lugar / 800), sm = s0 * 1.1, mw = Math.min(800 * sm, lugar), mh = Math.min(600 * sm, avH + 4), my0 = top + (avH - mh) / 2;
    var vw = mw / sm, vh = mh / sm, vx = 30 + (800 - vw) * 0.5, vy = 90 + 600 - vh;
    TD.Mapa.encuadre(vx, vy, vw, vh);
    push(ctx, sm, ix - vx * sm, my0 - vy * sm);
    TD.Mapa.draw(ctx);
    // nodos de unas 14 unidades de radio en la vista, sea cual sea la escala (sin pisarse entre sí)
    drawMapNodes(ctx, 0, Math.min(22, 14 / s0), 34 / sm);
    pop(ctx);

    // ficha del nivel elegido
    var n = UI.mapSel, px = ix + mw + 8, py = top, pw = W - px - ix, ph = avH, mx = px + pw / 2, yy;
    // ‹ › recorren las 12 batallas y, al final, la Resistencia
    var last = TD.LEVELS.length - 1;
    if (n === EIDX) {
      K.panel(ctx, px, py, pw, ph);
      UI.button(ctx, px + 10, py + 28, 42, 42, '‹', function () { UI.mapSel = last; }, { size: 26 });
      UI.button(ctx, px + pw - 52, py + 28, 42, 42, '›', null, { size: 26, disabled: true });
      endlessPanel(ctx, px, py, pw, ph, true);
      return;
    }
    var lvl = TD.LEVELS[n], open = n < S.unlocked;
    K.panel(ctx, px, py, pw, ph);
    UI.button(ctx, px + 10, py + 28, 42, 42, '‹', n > 0 ? function () { UI.mapSel = n - 1; } : null, { size: 26, disabled: n <= 0 });
    UI.button(ctx, px + pw - 52, py + 28, 42, 42, '›', function () { UI.mapSel = n < last ? n + 1 : EIDX; }, { size: 26 });
    actChip(ctx, mx, py + 21, TD.ACTS[lvl.act].name, ACT_TONES[lvl.act], true);
    fit(ctx, (n + 1) + '. ' + lvl.name, mx, py + 56, pw - 120, 22, D.INK, 'center', true);
    fit(ctx, lvl.year + ' · ' + lvl.place, mx, py + 76, pw - 120, 13, D.INK2, 'center', false, true);
    for (k2 = 0; k2 < 3; k2++) K.star(ctx, mx - 28 + k2 * 28, py + 102, 11, k2 < (S.stars[String(n)] | 0));
    ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 22, py + 124); ctx.lineTo(px + pw - 22, py + 124); ctx.stroke();
    D.text(ctx, 'Objetivos de estrellas', px + 22, py + 148, 14.5, D.INK, 'left', true);
    yy = py + 172;
    lvl.stars.forEach(function (o) {
      K.star(ctx, px + 30, yy - 5, 7, false);
      fit(ctx, TD.objectiveText(o), px + 46, yy, pw - 66, 14, D.INK, 'left');
      yy += 23;
    });
    fit(ctx, lvl.waves.length + ' oleadas · ' + lvl.gold + ' de oro inicial · ' + lvl.lives + ' vidas', px + 22, yy + 6, pw - 44, 13, D.INK2, 'left');
    var md = TD.Save.medal(n);
    if (md >= 0) {
      D.diffIcon(ctx, TD.DIFF_KEYS[md], px + 33, yy + 27, 0.36);
      var sdN = S.starsD[String(n)] ? TD.Save.starsAt(n, md) : -1;
      fit(ctx, 'Mejor victoria: en ' + TD.DIFFS[TD.DIFF_KEYS[md]].name.toLowerCase() +
        (sdN >= 0 ? ', con ' + sdN + (sdN === 1 ? ' estrella' : ' estrellas') : ''), px + 50, yy + 32, pw - 72, 13, D.INK2, 'left');
    }
    if (open) {
      UI.button(ctx, px + 20, py + ph - 100, pw - 40, 50, '¡A la batalla!', function () { UI.startLevel(UI.mapSel); }, { primary: true, size: 23 });
    } else {
      UI.button(ctx, px + 20, py + ph - 100, pw - 40, 50, 'Bloqueado', null, { disabled: true, size: 20 });
      fit(ctx, 'Ganá la batalla anterior para desbloquearla.', mx, py + ph - 110, pw - 40, 13, D.INK2, 'center', false, true);
    }
    UI.button(ctx, px + 20, py + ph - 42, pw - 40, 32, 'Ver ficha histórica', function () { UI.encyTab = 0; UI.encySel = UI.mapSel; UI.go('ency'); }, { size: 14 });
  }

  /* ---------------- enciclopedia: tres solapas ---------------- */
  var ENC_LIST = ['casaca', 'realista', 'frances', 'explorador', 'caballeria', 'pesado', 'cazador', 'cirujano', 'espia', 'veterano', 'lancha', 'bergantin', 'vapor'];

  function encyEnemy(ctx, id, ex, ey, tw) {
    var def = TD.ENEMIES[id], k;
    for (k in ENC_FIG) if (Object.prototype.hasOwnProperty.call(ENC_FIG, k)) delete ENC_FIG[k];
    for (k in def.look) if (Object.prototype.hasOwnProperty.call(def.look, k)) ENC_FIG[k] = def.look[k];
    ENC_FIG.t = UI.t; ENC_FIG.face = 1; ENC_FIG.walk = false; ENC_FIG.atk = 0;
    if (def.naval) { ENC_FIG.s = 0.55; ENC_FIG.k = 1; ENC_FIG.noWake = true; D.ship(ctx, ex + 34, ey + 44, ENC_FIG); }
    else {
      var rig = ENC_FIG.rig && TD.Rig.ready(ENC_FIG);
      // retrato a tamaño completo (sin el `k` del mapa); la raíz achica la diferencia para que entren
      ENC_FIG.s = rig ? (ENC_FIG.kind === 'cav' ? Math.sqrt(ENC_FIG.s || 1) * 0.82 : Math.min(1.04, Math.sqrt(ENC_FIG.s || 1) * 0.98)) : (ENC_FIG.s || 1) * 1.15;
      ENC_FIG.k = 1; ENC_FIG.lote = false;
      D.unit(ctx, ex + 30, ey + 54, ENC_FIG);
    }
    fit(ctx, def.name, ex + 70, ey + 22, tw, 15, D.INK, 'left', true);
    fit(ctx, def.trait + ' · armadura ' + def.armor, ex + 70, ey + 40, tw, 13, D.INK2, 'left');
    fit(ctx, 'Vida ' + def.hp + ' · vel. ' + def.spd + ' · oro ' + def.gold, ex + 70, ey + 56, tw, 13, D.INK2, 'left');
  }

  // Margen interior del marco doble del pergamino en la vista compacta (el marco se estira con
  // la vista): lo que se dibuje por fuera de esto queda encima del marco y parece salirse.
  function frameInset() {
    return { x: Math.ceil(22 * W / TD.W) + 7, y: Math.ceil(22 * H / TD.H) + 7 };
  }

  // Varias pantallas compactas (enciclopedia, héroe, condecoraciones) están diseñadas pegadas al
  // borde de la vista: de y = top a y = bot y de x = m a W - m, o sea encima del marco. En vez de
  // rehacer cada coordenada, se achican un poco (~6 %) para que entren por dentro, y mientras
  // tanto W pasa a ser el ancho «virtual» que le corresponde a esa escala.
  function inFrame(ctx, body, m, top, bot) {
    var fi = frameInset(), s = (H - 2 * fi.y) / (bot - top), realW = W;
    K.backdrop(ctx, W, H);
    W = (realW - 2 * fi.x) / s + 2 * m;
    push(ctx, s, fi.x - m * s, fi.y - top * s);
    try { body(ctx); } finally { pop(ctx); W = realW; }
  }

  function drawEncyC(ctx) { inFrame(ctx, drawEncyCBody, 10, 7, 472); }

  function drawEncyCBody(ctx) {
    var i, k, tab = UI.encyTab, tabs = ['Batallas', 'Daño y torres', 'Enemigos'], tx = W - 10;
    UI.button(ctx, 10, 7, 108, 38, '← Volver', function () { UI.go(TD.Save.data.hero ? 'map' : 'menu'); }, { size: 15 });
    K.title(ctx, 'Enciclopedia', 222, 26, 20, K.T.azul, 140);
    for (i = 2; i >= 0; i--) {
      var bw = i === 1 ? 150 : 116;
      tx -= bw;
      (function (n) { UI.button(ctx, tx, 7, bw, 38, tabs[n], function () { UI.encyTab = n; }, { size: 15, active: tab === n }); })(i);
      tx -= 6;
    }

    if (tab === 0) {
      // batallas: lista angosta + ficha
      K.panel(ctx, 10, 52, 258, 420);
      var y = 60, lastAct = -1;
      TD.LEVELS.forEach(function (lvl, n) {
        if (lvl.act !== lastAct) {
          lastAct = lvl.act;
          fit(ctx, TD.ACTS[lvl.act].name, 22, y + 14, 234, 12, D.INK2, 'left', true);
          y += 19;
        }
        UI.button(ctx, 20, y, 238, 26, (n + 1) + '. ' + lvl.name, function () { UI.encySel = n; }, { size: 13, active: UI.encySel === n });
        y += 29;
      });
      var lv = TD.LEVELS[UI.encySel], px = 278, pw = W - 288, mx = px + pw / 2, tw = pw - 64, size = 16, total, yy;
      K.panel(ctx, px, 52, pw, 420);
      fit(ctx, TD.ACTS[lv.act].name + ' · ' + TD.ACTS[lv.act].years, mx, 78, pw - 40, 13, D.INK2, 'center', true);
      fit(ctx, lv.name, mx, 112, pw - 110, 29, D.INK, 'center', true);
      D.text(ctx, lv.year + ' · ' + lv.place, mx, 134, 14, D.INK2, 'center', false, true);
      ctx.strokeStyle = 'rgba(59,42,26,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + 30, 146); ctx.lineTo(px + pw - 30, 146); ctx.stroke();
      // la letra se achica lo necesario para que la ficha entre completa
      do {
        D.font(ctx, size, false);
        total = 0;
        for (k = 0; k < lv.info.length; k++) total += countLines(ctx, lv.info[k], tw) * size * 1.36 + size * 0.6;
        if (total <= 286) break;
        size -= 0.5;
      } while (size > 11);
      yy = 156 + size;
      lv.info.forEach(function (line) {
        K.star(ctx, px + 26, yy - size * 0.3, 5.5, true);
        yy = D.wrap(ctx, line, px + 40, yy, tw, size * 1.36, size, D.INK, 'left') + size * 0.6;
      });
      D.flagPole(ctx, px + pw - 34, 124, 56, TD.flagFor(lv), UI.t, 36, 23, -1);
      fit(ctx, 'Datos generales de contexto. El terreno y las tropas del juego son aproximados.', mx, 462, pw - 30, 12, D.INK2, 'center', false, true);
    } else if (tab === 1) {
      // tabla de daño contra armadura
      var cols = TD.ARMORS, rows = ['cont', 'perf', 'fuego'], lw = 300;
      K.panel(ctx, 10, 52, lw, 420);
      D.text(ctx, 'Daño contra armadura', 10 + lw / 2, 84, 18, D.INK, 'center', true);
      D.text(ctx, 'Armadura', 10 + lw / 2 + 48, 108, 12.5, D.INK2, 'center', false, true);
      for (i = 0; i < 3; i++) D.text(ctx, cols[i].charAt(0).toUpperCase() + cols[i].slice(1), 142 + i * 62, 128, 13.5, D.INK2, 'center', true);
      rows.forEach(function (r, ri) {
        var ry = 166 + ri * 44;
        D.text(ctx, TD.DMG_NAMES[r].charAt(0).toUpperCase() + TD.DMG_NAMES[r].slice(1), 24, ry, 14.5, D.INK, 'left', true);
        for (k = 0; k < 3; k++) {
          var m = TD.DMG[r][cols[k]];
          dmgCell(ctx, 114 + k * 62, ry - 23, 56, 34, m, 16);
        }
      });
      D.wrap(ctx, 'Verde: «¡Muy eficaz!». Rojo: «Resiste». Mirá el texto flotante durante el combate.', 24, 312, lw - 28, 18, 13, D.INK2, 'left', false, true);
      D.wrap(ctx, 'Jefes: uno por batalla, con tres fases (al 66 % y al 33 % de vida).', 24, 388, lw - 28, 18, 13, D.INK2, 'left', false, true);

      // torres
      var qx = 20 + lw, qw = W - qx - 10;
      K.panel(ctx, qx, 52, qw, 420);
      D.text(ctx, 'Torres', qx + qw / 2, 82, 18, D.INK, 'center', true);
      TD.TOWER_KEYS.forEach(function (key, n) {
        var def = TD.TOWERS[key], ty = 112 + n * 91, fx = qx + 92, fw = qw - 106;
        D.towerPreview(ctx, key, -1, 0, qx + 48, ty + 34, 0.74, UI.t);
        fit(ctx, TD.towerName(key) + ' — ' + def.cost + ' de oro · daño ' + TD.DMG_NAMES[def.base.type], fx, ty, fw, 15, D.INK, 'left', true);
        fit(ctx, def.branches[0].name + ': ' + def.branches[0].desc, fx, ty + 19, fw, 13, D.INK, 'left');
        fit(ctx, def.branches[1].name + ': ' + def.branches[1].desc, fx, ty + 36, fw, 13, D.INK, 'left');
        fit(ctx, 'Habilidad (rama completa): ' + def.ability.name, fx, ty + 53, fw, 13, '#2f5f8f', 'left', true);
      });
    } else {
      // enemigos, en tres o cuatro columnas según el ancho
      var nc = W >= 1140 ? 4 : 3, cw = (W - 40) / nc, rh = nc === 4 ? 96 : 80;
      K.panel(ctx, 10, 52, W - 20, 420);
      ENC_LIST.forEach(function (id, n) {
        encyEnemy(ctx, id, 20 + (n % nc) * cw, 68 + ((n / nc) | 0) * rh, cw - 78);
      });
    }
  }

  /* ---------------- condecoraciones: de a ocho por página ---------------- */
  function drawLogrosC(ctx) { inFrame(ctx, drawLogrosCBody, 10, 7, 472); }

  function drawLogrosCBody(ctx) {
    var L = TD.Logros, tab = UI.logTab, T = L.TIERS[tab], all = L.total(), n, items = [], per = 8;
    UI.button(ctx, 10, 7, 108, 38, '← Volver', function () { UI.go(UI.logBack); }, { size: 15 });
    if (W >= 900) K.title(ctx, 'Condecoraciones', (118 + W - 520) / 2, 26, 20, K.T.azul, W - 700);
    L.TIERS.forEach(function (tr, k) {
      var c = L.count(k), x = W - 10 - (3 - k) * 172 + 6;
      UI.button(ctx, x, 7, 166, 38, '', function () { UI.logTab = k; UI.logPage = 0; }, { active: tab === k });
      L.medal(ctx, x + 20, 32, 0.34, k, 'granada', true);
      fit(ctx, tr.name + ' · ' + c.got + ' / ' + c.total, x + 38, 32, 120, 15, D.INK, 'left', true);
      if (c.fresh) badge(ctx, x + 162, 11, c.fresh);
    });

    for (n = 0; n < L.list.length; n++) if (L.list[n].tier === tab) items.push(L.list[n]);
    var pp = logPaging(items, per), pages = pp.pages, pg = pp.pg;
    K.panel(ctx, 10, 52, W - 20, 420);
    fit(ctx, 'Medallas ' + T.of + ': las ' + T.kind + ' · ' + all.got + ' de ' + all.total + ' en total', 26, 80, W - 250, 15, D.INK, 'left', true);
    // paginador
    UI.button(ctx, W - 196, 60, 48, 32, '‹', pg > 0 ? function () { UI.logPage = pg - 1; } : null, { size: 24, disabled: pg <= 0 });
    D.text(ctx, (pg + 1) + ' / ' + pages, W - 109, 82, 15, D.INK, 'center', true);
    UI.button(ctx, W - 70, 60, 48, 32, '›', pg < pages - 1 ? function () { UI.logPage = pg + 1; } : null, { size: 24, disabled: pg >= pages - 1 });
    var gap = 6, cw = (W - 20 - 24 - 10) / 2, ch = (420 - 48 - 12 - 3 * gap) / 4;
    items.slice(pg * per, pg * per + per).forEach(function (a, i) {
      logroCard(ctx, a, 22 + (i % 2) * (cw + 10), 100 + ((i / 2) | 0) * (ch + gap), cw, ch);
    });
  }

  /* ---------------- ajustes: dos columnas ---------------- */
  function diffCardC(ctx, key, x, y, w, h) {
    var d = TD.DIFFS[key], cur = TD.diffKey() === key, hov = UI.hover(x, y, w, h);
    K.button(ctx, x, y, w, h, hov, { active: cur });
    if (!cur) ctx.globalAlpha *= 0.8;
    D.diffIcon(ctx, key, x + w / 2, y + 40, cur ? 1.12 : 1, false, cur ? Math.sin(UI.t * 3) * 0.07 : 0);
    if (!cur) ctx.globalAlpha /= 0.8;
    D.text(ctx, d.name, x + w / 2, y + h - 26, 19, D.INK, 'center', true);
    fit(ctx, '«' + d.motto + '»', x + w / 2, y + h - 10, w - 10, 12, cur ? D.INK : D.INK2, 'center', false, true);
    UI.zone(x, y, w, h, function () { UI.setDiff(key); });
  }

  function drawSettingsC(ctx) {
    var A = TD.Audio, S = TD.Save, w = Math.min(W - 20, 900), h = 464, x = W / 2 - w / 2, y = 8;
    var g = UI.screen === 'game' ? UI.game : null, live = g && g.state !== 'won' && g.state !== 'lost';
    var lx = x + 20, lw = 396, rx = lx + lw + 24, rw = x + w - 20 - rx, bw = (rw - 8) / 2;
    dim(ctx, 0.55);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, 'Ajustes', lx + 92, y + 32, 22);
    UI.button(ctx, x + w - 150, y + 12, 130, 40, 'Listo', function () { UI.settings = false; }, { primary: true, size: 19 });

    // dificultad
    D.text(ctx, 'Dificultad', lx, y + 76, 17, D.INK, 'left', true);
    TD.DIFF_KEYS.forEach(function (key, n) { diffCardC(ctx, key, lx + n * 134, y + 86, 128, 126); });
    var yy = wrapMax(ctx, TD.diffText(TD.diffKey()), lx, y + 232, lw, 17, 13.5, D.INK, 3, 'left', false, true);
    wrapMax(ctx, live && g.endless ? 'En la Resistencia no cuenta: la dificultad la marca la oleada.'
      : live ? 'Rige desde ya. La victoria cuenta con la más baja que usaste.'
      : 'Podés cambiarla cuando quieras, incluso en plena batalla.', lx, yy + 3, lw, 16, 12.5, D.INK2, 1, 'left', false, true);
    toggle(ctx, lx, y + 318, 194, 40, 'Sacudida', S.data.shake, function () { S.data.shake = !S.data.shake; S.save(); }, 15);
    toggle(ctx, lx + 202, y + 318, 194, 40, 'Números de daño', S.data.nums, function () { S.data.nums = !S.data.nums; S.save(); }, 14);
    if (TD.PWA.canFullscreen()) UI.button(ctx, lx, y + 366, lw, 40, fsLabel(), TD.PWA.toggleFullscreen, { size: 15 });

    // sonido
    D.text(ctx, 'Efectos de sonido', rx, y + 76, 17, D.INK, 'left', true);
    slider(ctx, rx + 56, y + 110, rw - 176, A.sfxVol, A.setSfxVol, function () { A.saveVolumes(); A.play('upgrade'); });
    D.text(ctx, 'Música', rx, y + 164, 17, D.INK, 'left', true);
    slider(ctx, rx + 56, y + 198, rw - 176, A.musVol, A.setMusicVol, function () { A.saveVolumes(); });
    toggle(ctx, rx, y + 242, bw, 40, 'Sonido', A.on, function () { A.setOn(!A.on); }, 15);
    toggle(ctx, rx + bw + 8, y + 242, bw, 40, 'Música', A.music, function () { A.setMusic(!A.music); }, 15);
    UI.button(ctx, rx, y + 366, rw, 40, 'Créditos', function () { UI.creditos = true; }, { size: 15 });
  }

  /* ---------------- créditos del audio (los exigen las licencias CC BY; el detalle, en audio/CREDITOS.md) ---------------- */
  function drawCreditos(ctx) {
    var w = Math.min(720, W - 40), h = 372, x = W / 2 - w / 2, y = H / 2 - h / 2, tw = w - 72, yy;
    dim(ctx, 0.6);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, 'Créditos del audio', W / 2, y + 40, 22, K.T.azul, w - 90);
    yy = D.wrap(ctx, 'Música original de Patria en Armas, hecha con grabaciones de instrumentos reales.', x + 36, y + 88, tw, 20, 15, D.INK, 'left');
    D.text(ctx, 'Con licencia CC BY 4.0 (creativecommons.org/licenses/by/4.0)', x + 36, yy + 10, 14.5, D.INK, 'left', true);
    yy = D.wrap(ctx, '«Bombo Leguero 122 Bpm.wav», de CarlosCarty: freesound.org/s/451314. Recortado, transportado y mezclado.', x + 36, yy + 32, tw, 19, 14, D.INK, 'left');
    yy = D.wrap(ctx, '«Oculus Audio Pack 01», de Oculus VR, LLC: developers.meta.com/vr/downloads/package/oculus-audio-pack-1. Recortado, filtrado y mezclado.', x + 36, yy + 4, tw, 19, 14, D.INK, 'left');
    D.text(ctx, 'De dominio público (CC0). ¡Gracias!', x + 36, yy + 12, 14.5, D.INK, 'left', true);
    D.wrap(ctx, 'VSCO 2 Community Edition y VCSL, de Versilian Studios (Sam Gossner y Simon Dalzell) · Meta Nylon Guitar · Kenney · Ben Burnes (Abstraction) · rubberduck', x + 36, yy + 34, tw, 19, 14, D.INK, 'left');
    UI.button(ctx, W / 2 - 110, y + h - 62, 220, 44, 'Volver', function () { UI.creditos = false; }, { primary: true, size: 19 });
  }

  /* ---------------- instalar en iPhone / iPad (no hay aviso automático) ---------------- */
  function drawIosHelp(ctx) {
    var w = Math.min(600, W - 40), h = 300, x = W / 2 - w / 2, y = H / 2 - h / 2, yy;
    dim(ctx, 0.6);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, 'Instalar Patria en Armas', W / 2, y + 40, 22, K.T.azul, w - 90);
    yy = D.wrap(ctx, '1. Tocá el botón Compartir del navegador (el cuadrado con una flecha hacia arriba).', x + 36, y + 86, w - 72, 22, 16, D.INK, 'left');
    yy = D.wrap(ctx, '2. Elegí «Agregar a inicio».', x + 36, yy + 6, w - 72, 22, 16, D.INK, 'left');
    D.wrap(ctx, '3. Listo: el juego queda en tu pantalla de inicio, con su ícono y a pantalla completa.', x + 36, yy + 6, w - 72, 22, 16, D.INK, 'left');
    UI.button(ctx, W / 2 - 110, y + h - 62, 220, 44, 'Entendido', function () { UI.iosHelp = false; }, { primary: true, size: 19 });
  }

  /* ---------------- dibujo general ---------------- */
  UI.draw = function (ctx) {
    UI.zones.length = 0;
    syncView();
    TF.s = 1; TF.x = 0; TF.y = 0;
    if (UI.screen !== 'game') soltarFoto();
    switch (UI.screen) {
      case 'menu': if (C) drawMenuC(ctx); else drawMenu(ctx); break;
      case 'hero': if (C) drawHeroSelectC(ctx); else drawHeroSelect(ctx); break;
      case 'map': if (C) drawMapC(ctx); else drawMap(ctx); break;
      case 'ency': if (C) drawEncyC(ctx); else drawEncy(ctx); break;
      case 'logros': if (C) drawLogrosC(ctx); else drawLogros(ctx); break;
      case 'game': drawGame(ctx); break;
    }
    if (UI.settings) drawSettings(ctx);
    if (UI.creditos) drawCreditos(ctx);
    if (UI.iosHelp) drawIosHelp(ctx);
    drawToast(ctx);
    TD.Juice.drawFade(ctx);
  };

  /* ---------------- entrada ---------------- */
  UI.move = function (x, y) {
    UI.mx = x; UI.my = y;
    if (UI.drag && x > -900) applyDrag(x);
  };

  UI.click = function (x, y) {
    var i, z;
    UI.mx = x; UI.my = y;
    syncView();
    TD.Audio.init();
    if (TD.Juice.busy()) return;
    for (i = UI.zones.length - 1; i >= 0; i--) {
      z = UI.zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
        if (z.cb) {
          if (UI.screen !== 'game') TD.Audio.play('click');
          z.cb();
        }
        return;
      }
    }
    if (UI.screen === 'game' && UI.game && !UI.modal && !UI.settings) {
      var wt = worldLayout();
      if (C && (x < wt.ax || x > wt.ax + wt.aw || y < wt.ay || y > wt.ay + wt.ah)) return;
      // con el dedo se perdona la puntería: el radio de toque nunca baja de unos 24 px reales
      var pad = V.touch ? TD.clamp(24 / (V.css * wt.f) - 30, 0, 28) : 0;
      UI.game.click((x - wt.ox) / wt.f, (y - wt.oy) / wt.f, pad);
      if (!UI.game.sel && !UI.game.armed) UI.buildOpen = false;      // tocar el mapa vacío cierra la bandeja
    }
  };

  UI.key = function (key) {
    var g = UI.game, k = key.length === 1 ? key.toLowerCase() : key;
    TD.Audio.init();
    if (TD.Juice.busy()) return;
    if (UI.iosHelp) { if (k === 'Escape' || k === 'Enter') UI.iosHelp = false; return; }
    if (UI.creditos) { if (k === 'Escape' || k === 'Enter') UI.creditos = false; return; }
    if (UI.settings) { if (k === 'Escape' || k === 'Enter') UI.settings = false; return; }
    if (UI.screen !== 'game' || !g) {
      if (k === 'Escape') {
        if (UI.screen === 'hero') UI.go(UI.heroBack);
        else if (UI.screen === 'map') UI.go('menu');
        else if (UI.screen === 'ency') UI.go(TD.Save.data.hero ? 'map' : 'menu');
        else if (UI.screen === 'logros') UI.go(UI.logBack);
      } else if ((k === 'Enter' || k === ' ') && UI.screen === 'map') {
        if (UI.mapSel === EIDX ? TD.Endless.unlocked() : UI.mapSel < TD.Save.data.unlocked) UI.startLevel(UI.mapSel);
      }
      return;
    }
    if (UI.modal === 'brief') { if (k === 'Enter' || k === ' ') UI.modal = null; return; }
    if (UI.modal === 'levelup') {
      if (k === '1' || k === '2' || k === '3') { if (g.hero.choose(+k - 1) && g.hero.pendingUps <= 0) UI.modal = null; }
      return;
    }
    if (UI.modal === 'end') return;
    if (k === 'p' || k === 'Escape') { UI.togglePause(); return; }
    if (UI.modal) return;
    var tw = g.sel && g.sel.tower;
    switch (k) {
      case '1': case '2': case '3': case '4': UI.pickTower(TD.TOWER_KEYS[+k - 1]); break;
      case ' ': g.callWave(false); break;
      case 'f': g.speed = g.speed === 1 ? 2 : 1; break;
      case 'h': g.hero.useAbility(); break;
      case 'q': if (tw) tw.useAbility(); break;
      case 'z': if (tw && tw.locked()) lockedMsg(g, tw); else if (tw && tw.level < 3) tw.upgrade(tw.branch >= 0 ? tw.branch : 0); break;
      case 'x': if (tw && tw.locked()) lockedMsg(g, tw); else if (tw && tw.level < 3 && tw.branch < 0) tw.upgrade(1); break;
      case 'r': if (tw && tw.key === 'granaderos') g.mode = g.mode === 'rally' ? null : 'rally'; break;
      default: break;
    }
  };

  UI.init = function () {
    TD.Save.load();
    TD.Audio.sync();
    TD.Logros.init();
    UI.mapSel = Math.min(TD.LEVELS.length - 1, Math.max(0, TD.Save.data.unlocked - 1));
  };
})();
