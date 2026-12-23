/* ============================================================
 * clima.js — temáticas de algunos niveles (lvl.clima).
 *
 *  'sudestada' (La Reconquista): lluvia y cielo cerrado. Sólo visual.
 *  'anochecer' (Miserere): cae la tarde y se encienden los fogones. Sólo visual.
 *  'azoteas'   (La Defensa): los vecinos atacan desde arriba. Cambia la partida.
 *  'niebla' (El Cruce de los Andes): niebla de montaña que se espesa
 *  con cada oleada y va tapando el sendero. Las torres, los solares y
 *  el héroe abren claros a su alrededor, así nunca se pierden de vista.
 *  Es sólo visual: las torres siguen disparando a lo que no se ve.
 *
 * Cómo se dibuja: un lienzo chico (1/6 del mundo) donde cada píxel toma
 * su opacidad de un ruido que deriva con el viento; se umbraliza según
 * la "cobertura" de la oleada, se recortan los claros y se estira sobre
 * el mapa con suavizado, que es lo que le da el aspecto algodonoso.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, TAU = Math.PI * 2;

  var SC = 6;                                  // píxeles del mundo por píxel de niebla
  var FW = Math.ceil(TD.W / SC), FH = Math.ceil(TD.H / SC);
  var NT = 256, TEX_PX = 4;                    // textura de ruido periódica: 256² texeles de 4 px del mundo
  var noise = null;

  /* Ruido de valor periódico (3 octavas), ecualizado para que sus valores
   * queden repartidos de forma pareja en [0, 1): así "cobertura 0.4"
   * tapa más o menos el 40 % del mapa.                                  */
  function buildNoise() {
    var rnd = TD.rng(1817), out = new Float32Array(NT * NT);
    var oct = [[4, 0.55], [8, 0.3], [16, 0.15]], o, f, w, g, x, y, i;
    function sm(t) { return t * t * (3 - 2 * t); }
    for (o = 0; o < oct.length; o++) {
      f = oct[o][0]; w = oct[o][1];
      g = new Float32Array(f * f);
      for (i = 0; i < g.length; i++) g[i] = rnd();
      for (y = 0; y < NT; y++) {
        var v = y / NT * f, y0 = v | 0, ty = sm(v - y0), y1 = (y0 + 1) % f;
        for (x = 0; x < NT; x++) {
          var u = x / NT * f, x0 = u | 0, tx = sm(u - x0), x1 = (x0 + 1) % f;
          var a = g[y0 * f + x0] + (g[y0 * f + x1] - g[y0 * f + x0]) * tx;
          var b = g[y1 * f + x0] + (g[y1 * f + x1] - g[y1 * f + x0]) * tx;
          out[y * NT + x] += (a + (b - a) * ty) * w;
        }
      }
    }
    // ecualización por rango
    var idx = new Uint32Array(NT * NT);
    for (i = 0; i < idx.length; i++) idx[i] = i;
    idx.sort(function (p, q) { return out[p] - out[q]; });
    var eq = new Float32Array(NT * NT);
    for (i = 0; i < idx.length; i++) eq[idx[i]] = i / idx.length;
    return eq;
  }

  // muestra bilineal y periódica de la textura (coordenadas en texeles)
  function sample(u, v) {
    u = ((u % NT) + NT) % NT; v = ((v % NT) + NT) % NT;
    var x0 = u | 0, y0 = v | 0, tx = u - x0, ty = v - y0;
    var x1 = (x0 + 1) & (NT - 1), y1 = (y0 + 1) & (NT - 1);
    var r0 = y0 * NT, r1 = y1 * NT;
    var a = noise[r0 + x0] + (noise[r0 + x1] - noise[r0 + x0]) * tx;
    var b = noise[r1 + x0] + (noise[r1 + x1] - noise[r1 + x0]) * tx;
    return a + (b - a) * ty;
  }

  /* ---------------- niebla ---------------- */
  function Niebla(g) {
    if (!noise) noise = buildNoise();
    this.g = g;
    this.cv = document.createElement('canvas');
    this.cv.width = FW; this.cv.height = FH;
    this.cx = this.cv.getContext('2d');
    this.img = this.cx.createImageData(FW, FH);
    this.cov = this.target();                 // cobertura actual (se acerca de a poco a la meta)
    this.acc = 1;                             // fuerza el primer redibujado
    this.lastWave = 0;
  }

  // Cobertura meta según la oleada: casi nada en la preparación (para planear
  // con el mapa a la vista) y bien cerrada al final.
  Niebla.prototype.target = function () {
    var g = this.g, n = g.lvl.waves.length, k = g.waveIdx;
    if (k <= 0) return 0.06;
    return 0.16 + 0.7 * Math.pow((k - 1) / Math.max(1, n - 1), 0.9);
  };

  Niebla.prototype.update = function (dt) {
    var g = this.g, tg = this.target();
    this.cov += (tg - this.cov) * Math.min(1, dt * 0.35);     // se cierra en unos segundos, no de golpe
    this.acc += dt;
    if (g.waveIdx !== this.lastWave) {
      this.lastWave = g.waveIdx;
      var n = g.lvl.waves.length;
      if (g.waveIdx === Math.round(n * 0.4) || g.waveIdx === Math.round(n * 0.75)) {
        g.addText(TD.W / 2, TD.TOP_H + 70, 'La niebla se cierra sobre el sendero…', '#eef2f4', 17);
      }
    }
  };

  Niebla.prototype.paint = function () {
    var g = this.g, d = this.img.data, t = g.time, c = this.cov;
    var thr = 1 - c, soft = 0.13, haze = 0.08 + 0.12 * c, AMAX = 0.93;
    // dos capas que derivan con distinto viento; su promedio se vuelve a llevar a [0, 1)
    var ax = t * 1.6, ay = t * 0.35, bx = -t * 1.1 + 97, by = t * 0.5 + 53;
    var i, j, p = 0, u, v, s, n, a, e, sh, z = TD.View.zoom;            // la lupa: lo propio se ve más grande, y sus claros también
    for (j = 0; j < FH; j++) {
      v = j * SC / TEX_PX;
      for (i = 0; i < FW; i++, p += 4) {
        u = i * SC / TEX_PX;
        s = (sample(u + ax, v + ay) + sample(u * 0.7 + bx, v * 0.7 + by)) * 0.5;
        n = s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) * (1 - s);           // triangular → uniforme
        e = (n - thr) / soft;
        e = e <= 0 ? 0 : (e >= 1 ? 1 : e * e * (3 - 2 * e));
        a = AMAX * (haze + (1 - haze) * e);
        sh = 222 + 26 * n;                                              // volumen: el corazón de la nube, más blanco
        d[p] = sh - 8; d[p + 1] = sh - 4; d[p + 2] = sh; d[p + 3] = a * 255;
      }
    }
    var cx = this.cx;
    cx.globalCompositeOperation = 'source-over';
    cx.putImageData(this.img, 0, 0);
    // claros alrededor de lo propio
    cx.globalCompositeOperation = 'destination-out';
    for (i = 0; i < g.slots.length; i++) {
      var sl = visto(g.slots[i]);
      if (sl.tower) hole(cx, sl.x, sl.y - 30 * z, 74 * z);
      else hole(cx, sl.x, sl.y - 4, 44 * z);
    }
    var h = g.hero;
    if (h && !h.dead) hole(cx, h.x, h.y - 14 * z, 50 * z);
    cx.globalCompositeOperation = 'source-over';
  };

  // Un solar donde se lo ve (en celular puede estar corrido, ver TD.apartar)
  function visto(s) { var c = TD.corrido(s); return { x: s.x + c.x, y: s.y + c.y, tower: s.tower }; }
  function hole(cx, x, y, r, k) {
    x /= SC; y /= SC; r /= SC;
    var gr = cx.createRadialGradient(x, y, r * 0.45, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,' + (k == null ? 1 : k) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr;
    cx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  Niebla.prototype.draw = function (ctx) {
    // a ~30 cuadros por segundo alcanza: la niebla se mueve lento
    var nt = this.g.towers.length;
    if (this.acc >= 1 / 30 || nt !== this.nt) { this.acc = 0; this.nt = nt; this.paint(); }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.cv, 0, 0, FW, FH, 0, 0, FW * SC, FH * SC);
    ctx.restore();
  };

  /* ---------------- amanecer (San Lorenzo) ----------------
   * Penumbra suave de antes del alba: nunca tapa nada del todo, apenas
   * oscurece y enfría el mapa. Las torres y el héroe dan una luz tibia.
   * Con cada oleada aclara, el río se enciende de naranja y hacia la
   * quinta oleada ya es de día.                                        */
  var DAWN_MAX = 0.46, DAWN_WAVES = 5;

  function Amanecer(g) {
    this.g = g;
    this.cv = document.createElement('canvas');
    this.cv.width = FW; this.cv.height = FH;
    this.cx = this.cv.getContext('2d');
    this.dark = this.target();
    this.acc = 1; this.day = false;
  }
  Amanecer.prototype.target = function () {
    return DAWN_MAX * Math.max(0, 1 - this.g.waveIdx / DAWN_WAVES);
  };
  Amanecer.prototype.update = function (dt) {
    this.dark += (this.target() - this.dark) * Math.min(1, dt * 0.2);     // aclara lento, como de verdad
    if (this.dark < 0.004) this.dark = 0;
    this.acc += dt;
    if (!this.day && this.dark < 0.03 && this.g.waveIdx >= DAWN_WAVES) {
      this.day = true;
      this.g.addText(TD.W / 2, TD.TOP_H + 70, 'Amanece sobre el Paraná', '#ffe2b0', 17);
    }
  };
  Amanecer.prototype.paint = function () {
    var g = this.g, cx = this.cx, i, sl, h = g.hero;
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, FW, FH);
    cx.fillStyle = 'rgba(16,24,56,' + this.dark + ')';
    cx.fillRect(0, 0, FW, FH);
    // claros tibios: no se borra toda la sombra, sólo la mayor parte
    cx.globalCompositeOperation = 'destination-out';
    for (i = 0; i < g.slots.length; i++) {
      sl = visto(g.slots[i]);
      if (sl.tower) hole(cx, sl.x, sl.y - 26, 100, 0.8);
      else hole(cx, sl.x, sl.y - 4, 46, 0.6);
    }
    if (h && !h.dead) hole(cx, h.x, h.y - 14, 70, 0.75);
    cx.globalCompositeOperation = 'source-over';
  };
  Amanecer.prototype.draw = function (ctx) {
    if (this.dark <= 0) return;
    var nt = this.g.towers.length;
    if (this.acc >= 1 / 20 || nt !== this.nt) { this.acc = 0; this.nt = nt; this.paint(); }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.cv, 0, 0, FW, FH, 0, 0, FW * SC, FH * SC);
    // el cielo se enciende desde el río (a la izquierda): más fuerte a mitad del alba
    var k = this.dark / DAWN_MAX, glow = 0.26 * Math.sin(Math.PI * Math.min(1, (1 - k) * 0.85 + 0.15));
    var gr = ctx.createLinearGradient(0, 0, TD.W * 0.6, 0);
    gr.addColorStop(0, 'rgba(255,150,70,' + glow + ')');
    gr.addColorStop(0.45, 'rgba(255,190,120,' + glow * 0.35 + ')');
    gr.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, TD.W * 0.6, TD.H);
    ctx.restore();
  };

  /* ---------------- langostas (Tucumán) ----------------
   * Desde la tercera oleada, cada tanto una manga de langostas cruza el
   * campo con el viento. A los realistas que agarra los frena (como una
   * ralentización de las de siempre; a los jefes, la mitad). A los
   * nuestros no les hace nada.                                         */
  var SW_N = 200, SW_RX = 135, SW_RY = 92, SW_SPD = 82, SW_SLOW = 0.35;

  function Langostas(g) {
    this.g = g;
    this.swarms = [];
    this.timer = -1;           // < 0: todavía no empezó la temporada de langostas
    this.first = true;
  }
  Langostas.prototype.spawn = function () {
    var g = this.g, land = [], i, p, tmp = {};
    for (i = 0; i < g.paths.length; i++) if (!g.paths[i].naval) land.push(g.paths[i]);
    var path = land[(Math.random() * land.length) | 0];
    // apunta a un tramo del camino y cruza el mapa de punta a punta con el viento
    p = path.at(path.length * TD.rand(0.25, 0.8), tmp);
    var ang = (Math.random() < 0.5 ? 0 : Math.PI) + TD.rand(-0.45, 0.45);
    var dx = Math.cos(ang), dy = Math.sin(ang), L = 950;
    var bugs = [];
    for (i = 0; i < SW_N; i++) {
      var r = Math.sqrt(Math.random()), a = Math.random() * TAU;
      bugs.push({ ox: Math.cos(a) * r, oy: Math.sin(a) * r, ph: Math.random() * TAU, w: TD.rand(1.5, 3.5), s: TD.rand(0.8, 1.25) });
    }
    this.swarms.push({ x: p.x - dx * L, y: p.y - dy * L, dx: dx, dy: dy, d: 0, len: L * 2, bugs: bugs, buzz: 0 });
    if (this.first) {
      this.first = false;
      g.setBanner('¡Una manga de langostas cae sobre los realistas!');
    } else {
      g.addText(TD.W / 2, TD.TOP_H + 70, '¡Langostas!', '#e6d27a', 17);
    }
    TD.Audio.play('langostas');
  };
  Langostas.prototype.update = function (dt) {
    var g = this.g, i, j, s, e, nx, ny;
    if (this.timer < 0) {
      if (g.waveIdx >= 3) this.timer = 7;          // la primera, unos segundos después de la tercera oleada
    } else if (g.state === 'running') {
      this.timer -= dt;
      if (this.timer <= 0) { this.spawn(); this.timer = TD.rand(34, 44); }
    }
    for (i = this.swarms.length - 1; i >= 0; i--) {
      s = this.swarms[i];
      s.d += SW_SPD * dt;
      s.x += s.dx * SW_SPD * dt; s.y += s.dy * SW_SPD * dt;
      if (s.d > s.len) { this.swarms.splice(i, 1); continue; }
      for (j = 0; j < g.enemies.length; j++) {
        e = g.enemies[j];
        if (e.dead || e.gone || e.def.naval) continue;
        nx = (e.x - s.x) / SW_RX; ny = (e.y - s.y) / SW_RY;
        if (nx * nx + ny * ny < 1) e.slow(SW_SLOW, 0.35);
      }
      s.buzz -= dt;
      if (s.buzz <= 0 && s.x > -60 && s.x < TD.W + 60) { s.buzz = 2.2; TD.Audio.play('langostas', 0.5); }
    }
  };
  // sombra de la manga sobre el campo (debajo de las tropas)
  Langostas.prototype.drawBelow = function (ctx) {
    var i, s;
    for (i = 0; i < this.swarms.length; i++) {
      s = this.swarms[i];
      ctx.fillStyle = 'rgba(40,34,10,0.2)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 18, SW_RX * 0.95, SW_RY * 0.55, 0, 0, TAU); ctx.fill();
    }
  };
  Langostas.prototype.draw = function (ctx) {
    var t = this.g.time, i, j, s, b, x, y, f, wing, hd;
    for (i = 0; i < this.swarms.length; i++) {
      s = this.swarms[i];
      hd = s.dx >= 0 ? 1 : -1;
      // polvareda amarillenta que envuelve a la manga
      var hz = ctx.createRadialGradient(s.x, s.y - 26, 10, s.x, s.y - 26, SW_RX * 1.1);
      hz.addColorStop(0, 'rgba(190,170,90,0.22)');
      hz.addColorStop(1, 'rgba(190,170,90,0)');
      ctx.fillStyle = hz;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 26, SW_RX * 1.1, SW_RY * 1.05, 0, 0, TAU); ctx.fill();
      for (j = 0; j < s.bugs.length; j++) {
        b = s.bugs[j];
        x = s.x + b.ox * SW_RX + Math.sin(t * b.w + b.ph) * 16;
        y = s.y + b.oy * SW_RY - 26 + Math.cos(t * b.w * 1.3 + b.ph) * 10;
        f = b.s;
        // cuerpo
        ctx.fillStyle = j % 3 ? '#6e6020' : '#8a7a2c';
        ctx.beginPath(); ctx.ellipse(x, y, 4.2 * f, 1.7 * f, 0, 0, TAU); ctx.fill();
        // alas que aletean
        wing = Math.sin(t * 38 + b.ph);
        ctx.fillStyle = 'rgba(240,232,190,' + (0.35 + 0.3 * wing) + ')';
        ctx.beginPath(); ctx.ellipse(x - hd * f, y - 2.2 * f * (0.5 + wing * 0.5), 3.8 * f, 1.4 * f, -hd * 0.4, 0, TAU); ctx.fill();
      }
    }
  };

  /* ---------------- sudestada (La Reconquista) ----------------
   * Cielo encapotado y lluvia que viene del sudeste (cae hacia la izquierda).
   * Arranca como llovizna para planear tranquilo y arrecia con las oleadas,
   * en rachas. Es sólo estética: no frena a nadie. Usa su propio azar para
   * no correr la suerte de la partida.                                    */
  var GOTAS = 260, ONDAS = 40;

  function Sudestada(g) {
    this.g = g;
    this.k = this.target();
    var rnd = TD.rng(1806), i;
    this.gotas = [];
    for (i = 0; i < GOTAS; i++) this.gotas.push({ x: rnd() * (TD.W + 220), y: rnd() * (TD.H + 60), v: 520 + rnd() * 200, l: 12 + rnd() * 12 });
    this.said = false;
  }
  Sudestada.prototype.target = function () {
    var g = this.g, n = g.lvl.waves.length;
    return g.waveIdx <= 0 ? 0.3 : 0.6 + 0.4 * (g.waveIdx - 1) / Math.max(1, n - 1);
  };
  Sudestada.prototype.update = function (dt) {
    this.k += (this.target() - this.k) * Math.min(1, dt * 0.4);
    if (!this.said && this.g.waveIdx >= 1) {
      this.said = true;
      this.g.addText(TD.W / 2, TD.TOP_H + 70, 'Se larga la sudestada…', '#dfe8f2', 17);
    }
  };
  // salpicaduras en el barro, debajo de las tropas
  Sudestada.prototype.drawBelow = function (ctx) {
    var t = this.g.time, n = Math.round(ONDAS * this.k), i;
    ctx.save();
    ctx.strokeStyle = '#eef4f8'; ctx.lineWidth = 1.2;
    for (i = 0; i < n; i++) {
      var f = t * 1.5 + i * 0.618, ciclo = Math.floor(f), p = f - ciclo;
      // posición seudoazarosa que cambia en cada salpicadura
      var h = Math.sin(ciclo * 12.9898 + i * 78.233) * 43758.5453, u = h - Math.floor(h), w = (u * 97.31) % 1;
      ctx.globalAlpha = 0.6 * (1 - p);
      ctx.beginPath(); ctx.ellipse(u * TD.W, 50 + w * 580, 1 + p * 7, 0.5 + p * 3, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  };
  // Tres largos de gota pintados a la resolución de la pantalla: copiarlos a píxeles enteros
  // cuesta una fracción de trazar cientos de líneas en cada cuadro
  function gotaSprites(sc) {
    return [13, 18, 23].map(function (l) {
      var cv = document.createElement('canvas');
      cv.width = Math.ceil((l * 0.36 + 2) * sc); cv.height = Math.ceil((l + 2) * sc);
      var c = cv.getContext('2d');
      c.scale(sc, sc);
      c.strokeStyle = 'rgba(232,240,250,0.45)'; c.lineWidth = 1.3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(1, l + 1); c.lineTo(l * 0.36 + 1, 1); c.stroke();
      return cv;
    });
  }
  // el cielo encapotado va horneado en el fondo (js/escenario.js): acá solo caen las gotas
  Sudestada.prototype.draw = function (ctx) {
    var t = this.g.time, k = this.k * (0.88 + 0.12 * Math.sin(t * 0.8) * Math.sin(t * 0.33 + 1));
    var n = Math.round(GOTAS * Math.min(1, k)), i, d, x, y, W2 = TD.W + 220, H2 = TD.H + 60;
    var m = ctx.getTransform(), sc = TD.clamp(Math.abs(m.a) || 1, 0.5, 2);
    if (sc !== this.sc) { this.sc = sc; this.sprites = gotaSprites(sc); }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (i = 0; i < n; i++) {
      d = this.gotas[i];
      y = (d.y + t * d.v) % H2 - 30;
      x = ((d.x - t * d.v * 0.36) % W2 + W2) % W2 - 60;
      ctx.drawImage(this.sprites[i % 3], Math.round(m.e + x * m.a), Math.round(m.f + (y - 20) * m.d));
    }
    ctx.restore();
  };

  /* ---------------- anochecer (Miserere) ----------------
   * El espejo del amanecer de San Lorenzo: la batalla empieza de día y desde
   * la segunda oleada cae la tarde. El sol se esconde por el oeste (a la
   * izquierda), se prenden los fogones y las ventanas. Sólo visual.        */
  var DUSK_MAX = 0.46;

  function glowSprite() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,190,80,0.55)'); gr.addColorStop(0.5, 'rgba(255,140,50,0.2)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    return cv;
  }

  function Anochecer(g) {
    this.g = g;
    this.cv = document.createElement('canvas');
    this.cv.width = FW; this.cv.height = FH;
    this.cx = this.cv.getContext('2d');
    this.glow = glowSprite();
    this.dark = this.target();
    this.acc = 1; this.said = 0;
  }
  Anochecer.prototype.target = function () {
    var g = this.g, n = g.lvl.waves.length;
    return DUSK_MAX * TD.clamp((g.waveIdx - 1) / Math.max(1, n - 2), 0, 1);
  };
  Anochecer.prototype.update = function (dt) {
    this.dark += (this.target() - this.dark) * Math.min(1, dt * 0.2);
    this.acc += dt;
    if (this.said === 0 && this.dark > 0.1) {
      this.said = 1;
      this.g.addText(TD.W / 2, TD.TOP_H + 70, 'Cae la tarde sobre los corrales', '#ffd9a0', 17);
    } else if (this.said === 1 && this.dark > 0.3) {
      this.said = 2;
      this.g.addText(TD.W / 2, TD.TOP_H + 70, 'Se encienden los fogones', '#ffd9a0', 17);
    }
  };
  Anochecer.prototype.paint = function () {
    var g = this.g, cx = this.cx, lvl = g.lvl, h = g.hero, i, p;
    cx.globalCompositeOperation = 'source-over';
    cx.clearRect(0, 0, FW, FH);
    cx.fillStyle = 'rgba(18,20,58,' + this.dark + ')';
    cx.fillRect(0, 0, FW, FH);
    cx.globalCompositeOperation = 'destination-out';
    for (i = 0; i < g.slots.length; i++) {
      p = visto(g.slots[i]);
      if (p.tower) hole(cx, p.x, p.y - 26, 100, 0.8);
      else hole(cx, p.x, p.y - 4, 46, 0.6);
    }
    if (h && !h.dead) hole(cx, h.x, h.y - 14, 70, 0.75);
    for (i = 0; i < (lvl.fogones || []).length; i++) hole(cx, lvl.fogones[i][0], lvl.fogones[i][1] - 6, 86, 0.85);
    for (i = 0; i < (lvl.luces || []).length; i++) hole(cx, lvl.luces[i][0], lvl.luces[i][1], lvl.luces[i][2], 0.75);
    cx.globalCompositeOperation = 'source-over';
    // el cielo naranja del poniente (más fuerte a mitad de la tarde) y los halos: todo en el
    // lienzo chico, así a la pantalla va una sola copia
    var k = this.dark / DUSK_MAX, sol = 0.3 * Math.sin(Math.PI * Math.min(1, k * 0.85));
    var gr = cx.createLinearGradient(0, 0, TD.W * 0.65 / SC, 0), s;
    gr.addColorStop(0, 'rgba(255,120,50,' + sol + ')');
    gr.addColorStop(0.45, 'rgba(230,110,90,' + sol * 0.35 + ')');
    gr.addColorStop(1, 'rgba(230,110,90,0)');
    cx.fillStyle = gr;
    cx.fillRect(0, 0, TD.W * 0.65 / SC, FH);
    cx.globalAlpha = Math.min(1, this.dark / 0.22);          // cuánto prendieron los fuegos
    for (i = 0; i < (lvl.luces || []).length; i++) {
      p = lvl.luces[i]; s = p[2] * 0.9;
      cx.drawImage(this.glow, (p[0] - s / 2) / SC, (p[1] - s / 2) / SC, s / SC, s / SC);
    }
    for (i = 0; i < (lvl.fogones || []).length; i++) {
      p = lvl.fogones[i]; s = 92 + Math.sin(g.time * 7 + i * 2) * 6;
      cx.drawImage(this.glow, (p[0] - s / 2) / SC, (p[1] - 6 - s / 2) / SC, s / SC, s / SC);
    }
    cx.globalAlpha = 1;
  };
  function llama(ctx, x, y, w, h, sway, col, lw) {
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 1.1, y - h * 0.5, x + sway, y - h);
    ctx.quadraticCurveTo(x + w * 1.1, y - h * 0.5, x + w, y);
    ctx.quadraticCurveTo(x, y + w * 0.5, x - w, y);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    if (lw) { ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  Anochecer.prototype.draw = function (ctx) {
    var g = this.g, t = g.time, lvl = g.lvl, i, p;
    if (this.dark <= 0.004) return;
    var nt = g.towers.length;
    if (this.acc >= 1 / 20 || nt !== this.nt) { this.acc = 0; this.nt = nt; this.paint(); }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.cv, 0, 0, FW, FH, 0, 0, FW * SC, FH * SC);
    ctx.globalAlpha = Math.min(1, this.dark / 0.22);
    for (i = 0; i < (lvl.fogones || []).length; i++) {
      p = lvl.fogones[i];
      var a = Math.sin(t * 9 + i * 3) * 2.2, b = Math.sin(t * 13 + i) * 1.6, x = p[0], y = p[1] - 1;
      ctx.save();
      if (!this.g.escenario.acompanar(ctx, p[0], p[1])) { ctx.restore(); continue; }
      llama(ctx, x, y, 7, 17 + a, b, '#e8702a', 1.3);
      llama(ctx, x - 0.5, y, 4.4, 11 + b, -a * 0.6, '#e0ae32');
      llama(ctx, x, y, 2.2, 6.5 + a * 0.4, b * 0.5, '#f7dc8a');
      ctx.restore();
    }
    ctx.restore();
  };

  /* ---------------- azoteas (La Defensa) ----------------
   * Los vecinos atacan desde las azoteas del nivel (lvl.azoteas): alternan
   * una piedra (golpea a uno) y un balde de agua hirviendo (salpica a los
   * que estén juntos). No cuestan oro ni se mejoran: es un empujón que hace
   * el nivel algo más fácil, sin recalibrar el resto.                     */
  var AZ_ALCANCE = 90, AZ_CADA = 5.5, AZ_VUELO = 0.5, AZ_PIEDRA = 18, AZ_AGUA = 10, AZ_SALPICA = 30;

  function Azoteas(g) {
    this.g = g;
    this.casas = (g.lvl.azoteas || []).map(function (p, i) { return { x: p[0], y: p[1], cd: 1 + i * 0.7, n: i, alza: 0, quien: 0 }; });
    this.tiros = [];
    this.first = true;
  }
  Azoteas.prototype.update = function (dt) {
    var g = this.g, i, j, a, e, best, s;
    for (i = 0; i < this.casas.length; i++) {
      a = this.casas[i];
      a.alza = Math.max(0, a.alza - dt * 2.5);
      if (a.cd > 0) a.cd -= dt;
      if (a.cd > 0) continue;
      best = null;
      for (j = 0; j < g.enemies.length; j++) {
        e = g.enemies[j];
        if (e.dead || e.gone || e.def.naval || e.x < 0 || e.x > TD.W) continue;
        if (TD.dist(a.x, a.y, e.x, e.y) <= AZ_ALCANCE && (!best || e.d > best.d)) best = e;
      }
      if (!best) continue;
      a.n++; a.quien = a.n % 2; a.alza = 1; a.cd = AZ_CADA;
      this.tiros.push({ x: a.x + (a.quien ? 10 : -11), y: a.y - 16, tx: best.x, ty: best.y, e: best, t: 0, agua: a.quien === 1 });
      if (this.first) { this.first = false; g.setBanner('¡Los vecinos pelean desde las azoteas!'); }
    }
    for (i = this.tiros.length - 1; i >= 0; i--) {
      s = this.tiros[i];
      s.t += dt;
      if (!s.e.dead && !s.e.gone) { s.tx = s.e.x; s.ty = s.e.y; }
      if (s.t < AZ_VUELO) continue;
      this.tiros.splice(i, 1);
      if (s.agua) {
        for (j = 0; j < g.enemies.length; j++) {
          e = g.enemies[j];
          if (!e.dead && !e.gone && !e.def.naval && TD.dist(s.tx, s.ty, e.x, e.y) <= AZ_SALPICA) e.damage(AZ_AGUA, 'fuego', { aoe: true });
        }
        g.addFx({ k: 'splash', x: s.tx, y: s.ty - 4, r: AZ_SALPICA, dur: 0.6 });
        g.addFx({ k: 'smoke', x: s.tx, y: s.ty - 10, dur: 0.9, r: 6, grow: 12, rise: 22, color: '#f1ecdc' });
        TD.Audio.play('splash');
      } else if (!s.e.dead && !s.e.gone) {
        g.addFx(TD.ancla({ k: 'dust', x: s.tx, y: s.ty - 14, r: 16, dur: 0.4, seed: s.tx }, s.e));
        s.e.damage(AZ_PIEDRA, 'cont');
        TD.Audio.play('hit');
      }
    }
  };
  // los vecinos y el vapor de las ollas (por debajo de las tropas: están sobre la casa)
  Azoteas.prototype.drawBelow = function (ctx) {
    var t = this.g.time, i, j, a, V = TD.Escenario.figuraVecino;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (i = 0; i < this.casas.length; i++) {
      a = this.casas[i];
      ctx.save();
      this.g.escenario.acompanar(ctx, a.x, a.y);              // en celular, la casa está agrandada
      for (j = 0; j < 2; j++) {
        V(ctx, a.x + (j ? 10 : -11), a.y + 1 + Math.sin(t * 2.6 + i * 2 + j * 3) * 0.6, i * 2 + j + 1, a.quien === j ? a.alza * 1.3 : 0);
      }
      ctx.fillStyle = '#f1ecdc';
      for (j = 0; j < 3; j++) {
        var k = (t * 0.6 + j / 3 + i * 0.17) % 1;
        ctx.globalAlpha = (1 - k) * 0.65 * Math.min(1, k * 5);
        ctx.beginPath(); ctx.arc(a.x - 24 + Math.sin(t * 2 + j) * 2, a.y - 12 - k * 16, 2 + k * 3.5, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  };
  // lo que va por el aire
  Azoteas.prototype.draw = function (ctx) {
    var i, j, s, p, x, y;
    ctx.save();
    ctx.strokeStyle = '#2a1a10';
    for (i = 0; i < this.tiros.length; i++) {
      s = this.tiros[i];
      for (j = 0; j < (s.agua ? 5 : 1); j++) {
        p = Math.max(0, s.t / AZ_VUELO - j * 0.07);
        x = s.x + (s.tx - s.x) * p;
        y = s.y + (s.ty - 14 - s.y) * p - Math.sin(Math.PI * p) * 26;
        ctx.beginPath();
        if (s.agua) { ctx.arc(x + (j % 2 ? 2.5 : -2), y + (j % 3) * 1.5, 3.6 - j * 0.45, 0, TAU); ctx.fillStyle = j % 2 ? '#dbeaf0' : '#8fb3b4'; ctx.lineWidth = 1; }
        else { ctx.arc(x, y, 4.4, 0, TAU); ctx.fillStyle = '#b9b2a8'; ctx.lineWidth = 1.6; }
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  };

  TD.Clima = {
    create: function (g) {
      switch (g.lvl.clima) {
        case 'sudestada': return new Sudestada(g);
        case 'anochecer': return new Anochecer(g);
        case 'azoteas': return new Azoteas(g);
        case 'niebla': return new Niebla(g);
        case 'amanecer': return new Amanecer(g);
        case 'langostas': return new Langostas(g);
      }
      return null;
    }
  };
})();
