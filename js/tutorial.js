/* ============================================================
 * tutorial.js — bienvenida (primera vez que se abre el juego),
 * tutorial guiado del nivel 1 y, al volver al mapa, los avisos de
 * ficha histórica, condecoraciones, dificultad y sonido.
 *
 *   carteles ▣  frenan el juego y esperan un botón
 *   pasos    ▷  un globo arriba y una flecha: el jugador hace la acción
 *
 *   ▣ misión ▣ oro ▣ estrellas ▷ solar ▷ torre ▷ llamar ▷ oleada 1
 *   ▣ respiro ▷ héroe ▷ mover ▣ habilidad ▷ oleada 2 ▷ ¡usala! ▣ listo
 *
 * Mientras g.hold tiene texto no se puede llamar la oleada ni corre su
 * reloj; con tu.freeze el juego queda quieto pero los botones andan.
 * La letra va grande a propósito: en el celular la vista se achica.
 * ui.js pasa en cada cuadro las medidas L: { W, H, C, wt, ct, hero,
 * sheet, sheetTop, r: { pick, wave, portrait, ability } }.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, D = TD.Draw, K = TD.Skin;
  var TAU = Math.PI * 2;

  var T = { top: 0 };                 // cuánto ocupa el globo arriba (para correr los carteles de oleada)
  TD.Tutorial = T;

  var CARDS = { mision: 1, oro: 1, estrellas: 1, respiro: 1, habilidad: 1, listo: 1 };
  var INTRO = ['mision', 'oro', 'estrellas'];
  var WAIT2 = 'Aguantá la oleada 2';
  // a qué distancia tiene que haber enemigos para que la habilidad de cada héroe luzca, y cuántos
  var CERCA = { sanmartin: { r: 120, n: 2 }, belgrano: { r: 220, n: 2 }, guemes: { r: 160, n: 2 } };

  T.create = function () { return { step: 'mision', t: 0, freeze: false, to: null, abCd: 0 }; };

  function go(tu, step) { tu.step = step; tu.t = 0; }
  // Cierra la bandeja de la torre recién hecha: taparía los solares y la entrada de los enemigos
  function clear(tu, step) { TD.UI.closeSheet(); go(tu, step); }

  T.end = function () {
    var UI = TD.UI;
    if (UI.game) UI.game.hold = null;
    UI.tut = null; T.top = 0;
    if (UI.modal === 'tut') UI.modal = null;
    TD.Save.data.tutorialDone = true;
    TD.Save.data.tourPending = true; UI.tour = 0;             // faltan los avisos del mapa
    TD.Save.save();
  };

  // Botón principal del cartel que está en pantalla (también Enter o Espacio)
  T.next = function () {
    var UI = TD.UI, tu = UI.tut, g = UI.game;
    if (!tu || UI.modal !== 'tut') return;
    UI.modal = null;
    switch (tu.step) {
      case 'mision': go(tu, 'oro'); break;
      case 'oro': go(tu, 'estrellas'); break;
      case 'estrellas': go(tu, 'solar'); break;
      case 'respiro': UI.closeSheet(); g.sel = null; go(tu, g.hero.dead ? 'habilidad' : 'heroe'); break;
      case 'habilidad':                              // sale la 2; la 3 espera hasta que termine la lección
        g.hold = null; g.callWave(true); g.hold = WAIT2;
        tu.abCd = g.hero.abCd; go(tu, 'oleada2');
        break;
      default: T.end(); return;
    }
    if (CARDS[tu.step]) card(tu);
  };

  function card(tu) { TD.UI.modal = 'tut'; TD.UI.modalT = 0; tu.shown = tu.step; }

  function enemiesNear(g) {
    var h = g.hero, c = CERCA[h.key], i, e, n = 0, min = g.waveLeft[1] <= 3 ? 1 : c.n;   // si quedan pocos, con uno alcanza
    for (i = 0; i < g.enemies.length; i++) {
      e = g.enemies[i];
      if (!e.dead && !e.gone && TD.dist(h.x, h.y, e.x, e.y) < c.r) n++;
    }
    return n >= min;
  }

  // La habilidad recién usada hace saltar la recarga hacia arriba
  function used(tu, h) {
    var yes = h.abCd > tu.abCd + 1;
    tu.abCd = h.abCd;
    return yes;
  }

  T.update = function (dt, g) {
    var UI = TD.UI, tu = UI.tut, h = g.hero;
    tu.t += dt;
    if (CARDS[tu.step]) {
      g.hold = INTRO.indexOf(tu.step) >= 0 ? 'Primero, una torre' : 'Seguí el tutorial';
      card(tu);
      return;
    }
    switch (tu.step) {
      case 'solar':
        g.hold = 'Primero, una torre';
        if (g.towers.length) clear(tu, 'llamar');
        else if ((g.sel && g.sel.slot) || g.armed) go(tu, 'torre');
        break;
      case 'torre':
        if (g.towers.length) clear(tu, 'llamar');
        else if (!(g.sel && g.sel.slot) && !g.armed) go(tu, 'solar');
        break;
      case 'llamar':
        g.hold = null;
        if (!g.towers.length) go(tu, 'solar');                       // la vendió antes de empezar
        else if (g.waveIdx >= 1) { g.hold = 'Seguí el tutorial'; clear(tu, 'combate'); }
        break;
      case 'combate':
        // la oleada 1 terminó: se deja ver el último golpe antes de frenar todo
        if (g.waveLeft[0] === 0 && !g.enemies.length) {
          if (tu.done == null) tu.done = tu.t;
          else if (tu.t - tu.done > 1.2) go(tu, 'respiro');
        }
        break;
      case 'heroe':
        if (h.dead) go(tu, 'habilidad');
        else if (g.sel && g.sel.hero) { tu.to = { x: h.hx, y: h.hy }; go(tu, 'mover'); }
        break;
      case 'mover':
        if (h.dead) go(tu, 'habilidad');
        else if (h.hx !== tu.to.x || h.hy !== tu.to.y) go(tu, 'camina');
        else if (!(g.sel && g.sel.hero)) go(tu, 'heroe');
        break;
      case 'camina':
        if (tu.t > 1.6) go(tu, 'habilidad');
        break;
      case 'oleada2':
        if (used(tu, h)) { g.hold = null; go(tu, 'efecto'); }
        else if (g.waveLeft[1] === 0) go(tu, 'listo');       // las torres no dejaron llegar a nadie
        else if (tu.t > 2 && !h.dead && h.abCd <= 0 && enemiesNear(g)) {
          UI.closeSheet(); g.sel = null;
          tu.freeze = true; g.hold = 'Seguí el tutorial';
          go(tu, 'usar');
        }
        break;
      case 'usar':
        if (used(tu, h) || h.dead) { tu.freeze = false; g.hold = null; go(tu, 'efecto'); }
        break;
      case 'efecto':
        if (tu.t > 2.5) go(tu, 'listo');
        break;
    }
  };

  /* ---------------- dibujo ---------------- */
  function arrow(ctx, x, y) {
    var b = Math.sin(TD.UI.t * 6) * 6;
    ctx.beginPath();
    ctx.moveTo(x, y + b); ctx.lineTo(x - 19, y - 24 + b); ctx.lineTo(x - 8, y - 24 + b); ctx.lineTo(x - 8, y - 46 + b);
    ctx.lineTo(x + 8, y - 46 + b); ctx.lineTo(x + 8, y - 24 + b); ctx.lineTo(x + 19, y - 24 + b);
    ctx.closePath();
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = D.GOLD; ctx.fill();
    ctx.fillStyle = '#f7dc8a'; ctx.fillRect(x - 6, y - 43 + b, 4, 20);
  }

  // Recuadro dorado que late alrededor de un botón
  function pulse(ctx, r) {
    if (!r) return;
    var k = 3 + (Math.sin(TD.UI.t * 6) + 1) * 3;
    D.rr(ctx, r.x - k, r.y - k, r.w + k * 2, r.h + k * 2, 8 + k);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 8; ctx.stroke();
    ctx.strokeStyle = D.GOLD; ctx.lineWidth = 4.5; ctx.stroke();
  }

  // Flecha sobre un punto del mundo (lift: cuánto por encima)
  function arrowAt(ctx, L, x, y, lift) {
    arrow(ctx, L.wt.ox + x * L.wt.f, L.wt.oy + (y - lift * TD.View.zoom) * L.wt.f);
  }

  // Solar sugerido: uno que el globo no tape, cerca de la primera curva
  function goodSlot(g) {
    var best = g.slots[0], bd = Infinity;
    g.slots.forEach(function (s) {
      var d = TD.dist(s.x, s.y, 390, 340);
      if (!s.tower && d < bd) { bd = d; best = s; }
    });
    return best;
  }

  // Adónde proponer que camine el héroe: un poco más atrás por el camino
  function goodSpot(g) {
    var p = g.paths[0], h = g.hero;
    return p.at(p.nearest(h.x, h.y).d - 240);
  }

  function lines(ctx, s, maxW) {
    var words = String(s).split(' '), line = '', n = 0, i, test;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (line && ctx.measureText(test).width > maxW) { n++; line = words[i]; } else line = test;
    }
    return n + (line ? 1 : 0);
  }

  function text(tu, L, g) {
    var h = g.hero;
    switch (tu.step) {
      case 'solar': return 'Tocá un solar: los círculos de piedra con banderín. Ahí se levantan las torres.';
      case 'torre': return 'Ahora elegí qué construir. Probá con «Tiradores»' + (L.C ? '.' : ' (tecla 3).');
      case 'llamar': return 'Si te alcanza el oro, levantá otra torre. Cuando estés listo, tocá «¡Llamar oleada!».';
      case 'combate': return '¡Ahí vienen! Tus torres disparan solas. Cada enemigo abatido te da oro.';
      case 'heroe': return 'Este es tu héroe, ' + h.def.name + '. Tocalo (a él o a su retrato).';
      case 'oleada2': return 'Todavía no uses la habilidad: cuando los enemigos estén cerca de tu héroe, te aviso.';
      case 'mover': return 'Ahora tocá un punto del camino y va para allá. Pelea con los enemigos que tiene cerca.';
      case 'usar': return '¡Ahora! Tenés enemigos encima: tocá «' + h.def.ability.name + '».';
    }
    return '';
  }

  // Globo de instrucción y las señales del paso actual
  T.draw = function (ctx, g, L) {
    var UI = TD.UI, tu = UI.tut, C = L.C, s, c, p;
    T.top = 0;
    s = text(tu, L, g);
    if ((tu.step === 'combate' && tu.t > 12) || (tu.step === 'oleada2' && tu.t > 9)) s = '';
    if (!s) return;

    var size = C ? 21 : 20, lh = size * 1.28, bw = C ? 104 : 96, w, x, y, h, n, x0, x1;
    w = C ? Math.min(720, L.W - 16) : 860;
    x = (L.W - w) / 2; y = C ? L.ct + 6 : TD.TOP_H + 6;
    D.font(ctx, size, false);
    n = lines(ctx, s, w - bw - 46);
    h = Math.max(C ? 62 : 58, n * lh + 24);
    // abajo si la bandeja subió, o mientras se señala al héroe, que está en la parte alta del mapa
    if (C && ((L.sheet && L.sheetTop) || tu.step === 'heroe' || tu.step === 'mover')) {
      x0 = L.hero.x + L.hero.w + 8; x1 = L.W - 8;
      w = Math.min(w, x1 - x0); x = (x0 + x1 - w) / 2;
      n = lines(ctx, s, w - bw - 46); h = Math.max(62, n * lh + 24);
      y = L.H - h - 8;
    } else T.top = h + 8;
    K.panel(ctx, x, y, w, h, { alpha: 0.97 });
    UI.zone(x, y, w, h, null);                                // tocar el globo no toca lo que hay abajo
    D.wrap(ctx, s, x + 20, y + (h - n * lh) / 2 + size * 0.96, w - bw - 46, lh, size, D.INK, 'left');
    UI.button(ctx, x + w - bw - 12, y + (h - 40) / 2, bw, 40, 'Saltar', T.end, { size: C ? 17 : 16 });

    // señales
    switch (tu.step) {
      case 'solar':
        c = goodSlot(g); p = TD.corrido(c);
        arrowAt(ctx, L, c.x + p.x, c.y + p.y, 30);
        break;
      case 'torre': pulse(ctx, L.r.pick); break;
      case 'llamar': pulse(ctx, L.r.wave); break;
      case 'combate': pulse(ctx, { x: 98, y: 7, w: 84, h: 30 }); break;          // el oro
      case 'heroe':
        pulse(ctx, L.r.portrait);
        arrowAt(ctx, L, g.hero.x, g.hero.y, g.hero.h + 16);
        break;
      case 'mover': p = goodSpot(g); arrowAt(ctx, L, p.x, p.y, 4); break;
      case 'usar':
        pulse(ctx, L.r.ability);
        if (C && L.r.ability) arrow(ctx, L.r.ability.x + L.r.ability.w / 2, L.r.ability.y - 16);
        break;
    }
  };

  /* ---------------- carteles ---------------- */
  // Flechita entre dos figuras de un diagrama
  function link(ctx, x, y) {
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 7); ctx.lineTo(x + 6, y - 7); ctx.lineTo(x + 6, y - 17); ctx.lineTo(x + 26, y);
    ctx.lineTo(x + 6, y + 17); ctx.lineTo(x + 6, y + 7); ctx.lineTo(x - 24, y + 7);
    ctx.closePath();
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = D.GOLD; ctx.fill();
  }

  function caption(ctx, s, x, y) { D.text(ctx, s, x, y, 18, D.INK2, 'center', true); }

  var FIG = {};
  function redcoat(ctx, x, gy, walk) {
    var look = TD.ENEMIES.casaca.look, k;
    for (k in FIG) if (Object.prototype.hasOwnProperty.call(FIG, k)) delete FIG[k];
    for (k in look) if (Object.prototype.hasOwnProperty.call(look, k)) FIG[k] = look[k];
    FIG.t = TD.UI.t; FIG.face = 1; FIG.walk = walk; FIG.atk = 0; FIG.s = 1.5; FIG.k = 1; FIG.lote = false;
    D.shadow(ctx, x, gy + 1, 15, 4.5);
    D.unit(ctx, x, gy, FIG);
  }

  function hero(ctx, key, x, gy) {
    var o = TD.UI.heroFig(key, TD.UI.t, key === 'guemes' ? 1.6 : 2);
    D.shadow(ctx, x, gy + 1, 26, 7);
    D.unit(ctx, x, gy, o);
  }

  // Párrafo centrado; devuelve la y que sigue
  function para(ctx, s, x, y, w, size) {
    return D.wrap(ctx, s, x, y, w, size * 1.32, size, D.INK, 'center');
  }

  var BODY = {
    mision: {
      title: '¿De qué se trata?', ok: 'Siguiente',
      art: function (ctx, g, mx, y) {
        redcoat(ctx, mx - 190, y + 96, true);
        caption(ctx, 'Vienen', mx - 190, y + 124);
        link(ctx, mx - 90, y + 60);
        D.flagPole(ctx, mx - 8, y + 98, 80, D.natFlag(), TD.UI.t, 44, 29, 1);
        caption(ctx, 'La plaza', mx + 6, y + 124);
        link(ctx, mx + 100, y + 60);
        K.heart(ctx, mx + 190, y + 58, 30);
        D.text(ctx, '−1', mx + 190, y + 68, 24, D.BLANCO, 'center', true);
        caption(ctx, 'Perdés vida', mx + 190, y + 124);
      },
      text: function (g) { return 'Los enemigos avanzan por el camino. Cada uno que llega a la plaza te saca vidas: si te quedás sin ninguna, perdés. No dejes que pasen.'; }
    },
    oro: {
      title: 'Oro y torres', ok: 'Siguiente',
      art: function (ctx, g, mx, y) {
        K.coin(ctx, mx - 190, y + 58, 32);
        caption(ctx, g.gold + ' de oro', mx - 190, y + 124);
        link(ctx, mx - 98, y + 60);
        D.towerPreview(ctx, 'tiradores', -1, 0, mx, y + 86, 1.15, TD.UI.t);
        caption(ctx, 'Torres', mx, y + 124);
        link(ctx, mx + 98, y + 60);
        redcoat(ctx, mx + 190, y + 96, false);
        caption(ctx, 'Defensa', mx + 190, y + 124);
      },
      text: function () { return 'Con el oro comprás torres. Las torres te defienden solas de los enemigos, y cada enemigo que abaten te da más oro para seguir construyendo.'; }
    },
    estrellas: {
      title: 'Tu objetivo: las 3 estrellas', ok: '¡A construir!',
      art: function (ctx, g, mx, y) {
        g.lvl.stars.forEach(function (o, i) {
          var x = mx + (i - 1) * 220;
          K.star(ctx, x, y + 46, i === 1 ? 40 : 34, true);
          D.wrap(ctx, TD.objectiveText(o), x, y + 112, 200, 23, 18, D.INK, 'center', true);
        });
      },
      text: function (g) { return 'Ganás la batalla si aguantás las ' + g.lvl.waves.length + ' oleadas. Cada desafío que cumplas al ganar te da una estrella.'; },
      textY: 34
    },
    respiro: {
      title: '¡Primera oleada superada!', ok: 'Conocer a mi héroe',
      art: function (ctx, g, mx, y) { hero(ctx, g.hero.key, mx, y + 122); },
      text: function (g) { return 'Cobraste oro por cada enemigo y un premio de ' + g.lvl.waves[0].bonus + ' por la oleada. Antes de la próxima: tenés un héroe, un soldado especial que podés mover y que tiene una habilidad.'; },
      textY: 22
    },
    habilidad: {
      title: 'La habilidad de tu héroe', ok: '¡Que venga la oleada 2!',
      art: function (ctx, g, mx, y) {
        hero(ctx, g.hero.key, mx - 170, y + 118);
        K.button(ctx, mx - 60, y + 40, 300, 60, false, { primary: true });
        K.label(ctx, g.hero.def.ability.name, mx + 90, y + 78, 250, 22, D.BLANCO, 'center', true);
        caption(ctx, 'abajo, junto a su retrato', mx + 90, y + 126);
      },
      text: function (g) { return g.hero.def.ability.desc + ' Después de usarla tarda ' + Math.round(g.hero.abilityCd()) + ' segundos en recargarse: guardala para cuando tengas enemigos encima.'; }
    },
    listo: {
      title: '¡Ya sabés jugar!', ok: '¡A pelear!',
      art: function (ctx, g, mx, y) { ficha(ctx, mx - 55, y + 2, 110, 124, TD.flagFor(g.lvl)); },
      text: function () { return 'Las próximas oleadas llegan solas; si las llamás antes, ganás oro extra. Ganá, y en el mapa te muestro dónde leer la ficha histórica: la historia real de esta batalla.'; }
    }
  };

  T.drawCard = function (ctx, g, L) {
    var UI = TD.UI, tu = UI.tut, b = BODY[tu.shown], w = 760, h = 452, mx = L.W / 2, x = mx - w / 2, y = L.H / 2 - h / 2, i, n;
    UI.dim(ctx, 0.55);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, b.title, mx, y + 44, 30, K.T.azul, w - 90);
    b.art(ctx, g, mx, y + 84);
    para(ctx, b.text(g), mx, y + 250 + (b.textY || 0), w - 80, 23);
    n = INTRO.indexOf(tu.shown);
    if (n >= 0) for (i = 0; i < INTRO.length; i++) {
      ctx.beginPath(); ctx.arc(mx - 22 + i * 22, y + h - 96, 6, 0, TAU);
      ctx.fillStyle = i === n ? D.INK : 'rgba(59,42,26,0.25)'; ctx.fill();
    }
    if (tu.shown !== 'listo') UI.button(ctx, x + 36, y + h - 74, 200, 52, 'Saltar tutorial', T.end, { size: 18 });
    UI.button(ctx, x + w - 366, y + h - 74, 330, 52, b.ok, T.next, { primary: true, size: 23 });
  };

  /* ---------------- avisos del mapa ---------------- */
  // Cada uno ilumina un botón real (r, lo pasa ui.js). Tocarlo hace lo suyo y el recorrido
  // sigue al volver. `sale`: ese botón cambia de pantalla.
  var TOUR = [
    {
      r: 'ficha', sale: true, title: 'La ficha histórica',
      art: function (ctx, mx, y) { ficha(ctx, mx - 34, y - 36, 68, 76, TD.flagFor(TD.LEVELS[0])); },
      text: function () { return 'Lo más importante del juego: la historia real de cada batalla. Tocá «Ver ficha histórica» para leer la que acabás de pelear.'; }
    },
    {
      r: 'logros', sale: true, title: 'Condecoraciones',
      art: function (ctx, mx, y) {
        for (var i = 0; i < 3; i++) TD.Logros.medal(ctx, mx + (i - 1) * 92, y + 12, 1.1, i, 'granada', true);
      },
      text: function () { return 'Hay ' + TD.Logros.total().total + ' para ganar: de bronce, de plata y de oro. ¡El desafío es conseguirlas todas!'; }
    },
    {
      r: 'diff', title: 'La dificultad',
      art: function (ctx, mx, y) {
        TD.DIFF_KEYS.forEach(function (key, n) {
          var x = mx + (n - 1) * 120;
          D.diffIcon(ctx, key, x, y - 12, 1.1, false);
          D.text(ctx, TD.DIFFS[key].name, x, y + 44, 18, D.INK, 'center', true);
        });
      },
      text: function () { return 'La podés cambiar cuando quieras, incluso en plena batalla. Si un nivel se pone bravo, bajala; si te sobra, subila.'; }
    },
    {
      r: 'ajustes', title: 'Música y sonido',
      art: function (ctx, mx, y) {
        [K.musicIcon, K.soundIcon].forEach(function (icon, n) {
          ctx.save(); ctx.translate(mx + (n ? 60 : -60), y); ctx.scale(3, 3); icon(ctx, 0, 0, true); ctx.restore();
        });
      },
      text: function () { return 'En Ajustes subís, bajás o silenciás la música y los efectos de sonido, cada uno por separado.'; }
    }
  ];

  T.touring = function () { return TD.UI.screen === 'map' && !!TD.Save.data.tourPending; };

  T.tourEnd = function () {
    var UI = TD.UI;
    UI.tour = 0; UI.tourLeft = false;
    TD.Save.data.tourPending = false; TD.Save.save();
    UI.mapSel = Math.min(TD.LEVELS.length - 1, Math.max(0, TD.Save.data.unlocked - 1));
  };

  T.tourNext = function () {
    if (++TD.UI.tour >= TOUR.length) T.tourEnd();
  };

  T.drawTour = function (ctx, L) {
    var UI = TD.UI, step = TOUR[UI.tour], r = L.r[step.r], p = 6, w, h, x, y, mx, i, z, act = null, s;
    if (!r) return;
    for (i = UI.zones.length - 1; i >= 0 && !act; i--) {          // la acción del botón iluminado
      z = UI.zones[i];
      if (Math.abs(z.x - r.x) < 1 && Math.abs(z.y - r.y) < 1) act = z.cb;
    }
    ctx.fillStyle = 'rgba(30,20,10,0.68)';
    ctx.beginPath(); ctx.rect(0, 0, L.W, L.H); ctx.rect(r.x - p, r.y - p, r.w + p * 2, r.h + p * 2);
    ctx.fill('evenodd');
    UI.zones.length = 0;
    UI.zone(0, 0, L.W, L.H, null);
    UI.zone(r.x - p, r.y - p, r.w + p * 2, r.h + p * 2, act && function () {
      if (step.sale) { UI.tourLeft = true; act(); }                // avanza cuando ya se fue del mapa
      else { T.tourNext(); act(); }
    });
    pulse(ctx, r);

    var cx = r.x + r.w / 2, up = r.y < L.H / 2;
    w = up ? 600 : Math.min(600, r.x - 36);
    s = step.text();
    D.font(ctx, 21, false);
    h = 250 + lines(ctx, s, w - 48) * 27;                          // crece con el texto: no pisa los botones
    if (up) {                                                      // botón de arriba: el cartel va debajo
      x = TD.clamp(cx - w / 2, 12, L.W - w - 12); y = r.y + r.h + 52;
      ctx.save(); ctx.translate(cx, r.y + r.h + 10); ctx.scale(1, -1); arrow(ctx, 0, 0); ctx.restore();
    } else {                                                       // botón de la ficha: el cartel va al costado
      x = r.x - 24 - w; y = Math.min(L.H - h - 12, r.y + r.h - h);
      arrow(ctx, cx, r.y - 10);
    }
    mx = x + w / 2;
    K.panel(ctx, x, y, w, h);
    K.title(ctx, step.title, mx, y + 36, 26, K.T.azul, w - 70);
    step.art(ctx, mx, y + 106);
    D.wrap(ctx, s, mx, y + 180, w - 48, 27, 21, D.INK, 'center');
    for (i = 0; i < TOUR.length; i++) {
      ctx.beginPath(); ctx.arc(mx - 33 + i * 22, y + h - 76, 6, 0, TAU);
      ctx.fillStyle = i === UI.tour ? D.INK : 'rgba(59,42,26,0.25)'; ctx.fill();
    }
    UI.button(ctx, x + 22, y + h - 62, 170, 48, 'Saltar avisos', T.tourEnd, { size: 17 });
    UI.button(ctx, x + w - 242, y + h - 62, 220, 48, UI.tour === TOUR.length - 1 ? '¡Entendido!' : 'Siguiente', T.tourNext, { primary: true, size: 22 });
  };

  /* ---------------- bienvenida ---------------- */
  // Dibujo de una ficha histórica: hoja con bandera y renglones
  function ficha(ctx, x, y, w, h, flag) {
    var i;
    K.panel(ctx, x, y, w, h);
    D.flagPole(ctx, x + w * 0.3, y + h * 0.5, h * 0.36, flag, TD.UI.t, w * 0.4, w * 0.26, 1);
    ctx.strokeStyle = 'rgba(59,42,26,0.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.17, y + h * (0.61 + i * 0.085));
      ctx.lineTo(x + w * (i === 3 ? 0.6 : 0.83), y + h * (0.61 + i * 0.085));
      ctx.stroke();
    }
  }

  function seen() { TD.UI.welcome = false; TD.Save.data.welcomeSeen = true; TD.Save.save(); }
  T.closeWelcome = seen;

  T.drawWelcome = function (ctx, L) {
    var UI = TD.UI, w = 800, h = 430, mx = L.W / 2, x = mx - w / 2, y = L.H / 2 - h / 2, tx = x + 260, tw = w - 300, yy;
    UI.dim(ctx, 0.65);
    K.panel(ctx, x, y, w, h);
    K.title(ctx, '¡Te damos la bienvenida!', mx, y + 46, 30, K.T.azul, w - 90);
    ficha(ctx, x + 46, y + 96, 176, 210, TD.flagFor(TD.LEVELS[0]));
    D.text(ctx, 'Ficha histórica', x + 134, y + 335, 20, D.INK, 'center', true);
    yy = D.wrap(ctx, 'Este juego nació para contar nuestra historia.', tx, y + 124, tw, 31, 24, D.INK, 'left', true);
    yy = D.wrap(ctx, 'Cada batalla que vas a jugar pasó de verdad y tiene su ficha histórica: leela y vas a saber qué estás defendiendo. ¡Vale la pena!', tx, yy + 12, tw, 29, 22, D.INK, 'left');
    D.wrap(ctx, 'La encontrás en el mapa, con «Ver ficha histórica», y en la Enciclopedia.', tx, yy + 12, tw, 25, 19, D.INK2, 'left', false, true);
    UI.button(ctx, x + 40, y + h - 72, 340, 52, 'Leer la primera ficha', function () {
      seen(); UI.encyTab = 0; UI.encySel = 0; UI.go('ency');
    }, { primary: true, size: 22 });
    UI.button(ctx, x + w - 380, y + h - 72, 340, 52, '¡A jugar!', function () { seen(); UI.play(); }, { size: 22 });
  };
})();
