/* ============================================================
 * rig.js — personajes con piezas ilustradas (docs/ESTILO.md, sección 5).
 * Arma cada pose con las piezas de img/, los pivotes de rig-data.js (generado) y las
 * poses y el arma de cada personaje de rig-chars.js. Acá va solo lo común a todos.
 *
 * Recibe el mismo objeto `o` que D.figure, más:
 *   rig    nombre del personaje en TD.RIG
 *   dist   distancia recorrida (u del mundo): marca el paso, así no patina
 *   cast   0→1 grito de la habilidad · cheer 0→1 festejo · spawn 0→1 aparición (<0 = no)
 *   down   caído · burn se está quemando (gesto y tinte)
 *   gear   mejoras que se ven: por cada una se dibuja encima la pieza <pieza>_<mejora>
 * Los que tienen arma de fuego (CH.gun) además usan:
 *   aimUp 0→1 fusil al hombro · aimA elevación en rad (+ hacia abajo) · kick 1→0 retroceso
 *   antic 0→1 justo antes de tirar · reload fase 0→1 de la baqueta (<0 = no)
 * Los que baquetean o alcanzan la bala (CH.ram): ram fase 0→1 (<0 = no) · ramA elevación en rad
 * Todo es visual: nada de acá toca tiempos, daño ni posiciones.
 * Los jinetes (CH.horse en rig-chars.js) suman las piezas h-* del caballo y `fallT`, los
 * segundos desde que cayeron. CH.sheet permite usar la hoja de otro personaje (el granadero
 * montado usa la de a pie).
 * Mientras la imagen no cargó (o si falla) dibuja la versión por código de draw.js.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, R = {};
  TD.Rig = R;
  var TAU = Math.PI * 2, HALF = Math.PI / 2, DEG = Math.PI / 180;
  var SHEETS = {};
  R.hojas = 0;                           // cuántas imágenes ya cargaron

  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { return k <= 0 ? 0 : (k >= 1 ? 1 : k * k * (3 - 2 * k)); }
  function ramp(v, a, b) { return ease((v - a) / (b - a)); }

  /* ---------------- hojas de piezas ----------------
   * De cada PNG se guardan versiones a la mitad y a la cuarta parte: achicar mucho de una
   * sola vez deja los contornos serruchados. Se dibuja siempre con la más cercana. */
  function addSheet(list, img, def) {
    var ppu = img.width / def.w, src = img, k, c, x;
    list.push({ img: img, ppu: ppu });
    for (k = 0; k < 2; k++) {
      ppu /= 2;
      c = document.createElement('canvas');
      c.width = Math.ceil(def.w * ppu); c.height = Math.ceil(def.h * ppu);
      x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, src.width / 2, src.height / 2);
      list.push({ img: c, ppu: ppu });
      src = c;
    }
    list.sort(function (a, b) { return a.ppu - b.ppu; });
  }
  function load(name) {
    var def = TD.RIG[name], list = SHEETS[name] = [];
    [def.img, def.retrato].forEach(function (url) {
      if (!url) return;
      var im = new Image();
      im.onload = function () { addSheet(list, im, def); R.hojas++; };
      im.src = url;
    });
  }
  for (var n in TD.RIG) if (Object.prototype.hasOwnProperty.call(TD.RIG, n)) load(n);

  function sheetName(rig) { var c = TD.RIG_CHARS[rig]; return (c && c.sheet) || rig; }
  R.ready = function (o) { var l = o.rig && SHEETS[sheetName(o.rig)]; return !!(l && l.length); };
  function sheetFor(name, ppu) {
    var l = SHEETS[name], i;
    for (i = 0; i < l.length; i++) if (l[i].ppu >= ppu * 0.95) return l[i];
    return l[l.length - 1];
  }

  /* ---------------- piezas ---------------- */
  var ctx, SH, VW, CH, GEAR;             // lienzo, hoja, vista, personaje y mejoras en curso
  function blit(p) { var q = SH.ppu; ctx.drawImage(SH.img, p[0] * q, p[1] * q, p[2] * q, p[3] * q, p[4], p[5], p[2], p[3]); }
  // La pieza, o la primera mejora que la trae (hay piezas que solo existen como mejora)
  function pieceDef(k) {
    var p = VW[k], i;
    for (i = 0; !p && GEAR && i < GEAR.length; i++) p = VW[k + '_' + GEAR[i]];
    return p;
  }
  function piece(k, x, y, ang, sx, sy) {
    var p = VW[k], i;
    if (!p && !pieceDef(k)) return;
    ctx.save();
    ctx.translate(x, y);
    if (ang) ctx.rotate(ang);
    if (sx != null) ctx.scale(sx, sy == null ? 1 : sy);
    if (p && !swapped(k)) blit(p);
    for (i = 0; GEAR && i < GEAR.length; i++) if (VW[k + '_' + GEAR[i]]) blit(VW[k + '_' + GEAR[i]]);
    ctx.restore();
  }
  // ¿Alguna mejora puesta reemplaza esta pieza en vez de ir encima?
  function swapped(k) {
    var l = CH.swap && CH.swap[k], i;
    for (i = 0; l && GEAR && i < l.length; i++) if (GEAR.indexOf(l[i]) >= 0) return true;
    return false;
  }
  // Pieza en su lugar de reposo (con giro opcional)
  function rest(k, ang, dx, dy) { var p = pieceDef(k); if (p) piece(k, p[6] + (dx || 0), p[7] + (dy || 0), ang || 0); }

  // Dos segmentos de (sx,sy) a (hx,hy). Deja en IK el codo/rodilla y los ángulos (0 = hacia abajo).
  var IK = { ex: 0, ey: 0, hx: 0, hy: 0, a1: 0, a2: 0 };
  function ik(sx, sy, hx, hy, l1, l2, bend) {
    var dx = hx - sx, dy = hy - sy, d = Math.sqrt(dx * dx + dy * dy) || 0.001, L = (l1 + l2) * 0.998, m = Math.abs(l1 - l2) + 0.05;
    var ux = dx / d, uy = dy / d;
    if (d > L) d = L; else if (d < m) d = m;
    var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * bend;
    IK.hx = sx + ux * d; IK.hy = sy + uy * d;
    IK.ex = sx + ux * a - uy * h; IK.ey = sy + uy * a + ux * h;
    IK.a1 = Math.atan2(-(IK.ex - sx), IK.ey - sy);
    IK.a2 = Math.atan2(-(IK.hx - IK.ex), IK.hy - IK.ey);
  }

  var ARM1, ARM2, WRIST;                 // hombro-codo, codo-puño, codo-muñeca
  var LEG1, LEG2;                        // cadera-rodilla, rodilla-tobillo
  // Largos de los miembros: la distancia vertical entre los pivotes del perfil
  function measure() {
    var s = R.cur.side;
    function len(a, b) { return s[b][7] - s[a][7]; }
    ARM1 = len('brazo-a', 'antebrazo-a'); WRIST = len('antebrazo-a', 'mano-a'); ARM2 = WRIST + CH.grip;
    LEG1 = len('muslo-a', 'pantorrilla-a'); LEG2 = len('pantorrilla-a', 'bota-a');
  }
  // Pivote de una pieza de la vista en curso
  function px(k) { return VW[k][6]; }
  function py(k) { return VW[k][7]; }
  // Brazo: (hx,hy) = centro del puño
  function arm(suf, sx, sy, hx, hy, bend) {
    ik(sx, sy, hx, hy, ARM1, ARM2, bend);
    piece('brazo-' + suf, sx, sy, IK.a1);
    piece('mano-' + suf, IK.ex - Math.sin(IK.a2) * WRIST, IK.ey + Math.cos(IK.a2) * WRIST, IK.a2);
    piece('antebrazo-' + suf, IK.ex, IK.ey, IK.a2);
  }

  /* ---------------- paso ----------------
   * Cada pie apoya durante STANCE del ciclo y en ese rato retrocede a la misma velocidad a la
   * que avanza el cuerpo: por eso la zancada sale de la amplitud y no al revés. */
  var AMP = 5, STANCE = 0.42;
  R.STRIDE = 2 * AMP / STANCE;           // u (con s = 1) por ciclo
  var FT = { x: 0, y: 0, a: 0 };
  function foot(c) {
    c -= Math.floor(c);
    if (c < STANCE) { FT.x = AMP * (1 - 2 * c / STANCE); FT.y = 0; FT.a = 0; return; }
    var q = (c - STANCE) / (1 - STANCE);
    FT.x = -AMP + 2 * AMP * ease(q); FT.y = -Math.sin(q * Math.PI) * 3.4;
    FT.a = lerp(0.75, -0.3, ease(q)) * Math.sin(Math.min(1, q * 4) * HALF) * (q > 0.85 ? (1 - q) / 0.15 : 1);
  }

  /* ---------------- pose de la parte de arriba ----------------
   * Puño del sable (fx,fy), dirección de la hoja (fa, grados: 0 adelante, -90 arriba) y puño
   * libre (bx,by). Se escribe para el lado del arma = +x; la vista de frente la espeja. */
  var P = { fx: 0, fy: 0, fa: 0, bx: 0, by: 0, ba: -90, lean: 0, dx: 0, dy: 0, head: 0, step: 0, trail: 0, eyes: '', shout: false, crouch: 0,
    pist: false, rod: false, free: false, gx: 0, gy: 0, ga: 0, mx: 0, my: 0, aiming: 0, both: false };       // baqueta, fusil suelto y dos manos
  function mix(k, fx, fy, fa, bx, by, ba) {
    if (k <= 0) return;
    P.ba = lerp(P.ba, ba == null ? -90 : ba, k);
    P.fx = lerp(P.fx, fx, k); P.fy = lerp(P.fy, fy, k); P.fa = lerp(P.fa, fa, k);
    P.bx = lerp(P.bx, bx, k); P.by = lerp(P.by, by, k);
  }
  var K;                                 // puntos clave de la vista en curso
  function key(k, name) { var q = K[name]; mix(k, q[0], q[1], q[2], q[3], q[4], q[5]); }

  /* Arma de fuego. Al apuntar, las dos manos siguen al fusil y la boca queda donde la lógica
   * hace salir la bala. Al recargar, lo sostiene la mano libre y la otra mete la baqueta.
   * De frente y de espaldas no se dispara: el fusil queda cruzado. */
  function gun(o, side) {
    var G = CH.gun, up = o.aimUp || 0, k = o.kick || 0, r = o.reload != null && o.reload >= 0 ? o.reload : -1;
    if (r >= 0) {
      // de perfil lo sostiene la derecha, inclinado hacia adelante, y la izquierda mete la baqueta
      // en la boca (lejos de la cara); de frente es al revés
      var at = G.load[side ? 'side' : 'front'], a = (side ? -57 : -90) * DEG, baja = Math.abs(Math.sin(r * TAU)) * 4;
      var mx = at[0] + Math.cos(a) * (G.len - G.grip), my = at[1] + Math.sin(a) * (G.len - G.grip);
      P.mx = mx; P.my = my; P.rod = true;
      if (side) { P.fx = at[0]; P.fy = at[1]; P.fa = a / DEG; P.bx = mx + 1.4; P.by = my - 4 + baja; }
      else { P.free = true; P.gx = at[0]; P.gy = at[1]; P.ga = a / DEG; P.fx = mx + 0.3; P.fy = my - 5 + baja; P.bx = -at[0]; P.by = at[1]; }
      P.lean += 0.05; P.head += 0.06; P.dy = 0;
    } else if (up > 0) {
      if (!side) { key(up, 'guard'); return; }
      var an = o.antic || 0, b = (o.aimA || 0) - k * 0.12, c = Math.cos(b), s = Math.sin(b), x = G.x - c * 2.4 * k, y = G.y - s * 2.4 * k;
      mix(up, x + c * G.grip, y + s * G.grip, b / DEG, x + c * G.fore - s * 1.2, y + s * G.fore + c * 1.2);
      P.lean = lerp(P.lean, 0.06 * an - 0.13 * k, up); P.dx = lerp(P.dx, -1.6 * k, up); P.dy = lerp(P.dy, 0.5 * an, up);
      P.head = lerp(P.head, 0.05 + 0.03 * an - 0.14 * k, up);
      P.aiming = up;
      if (up > 0.6 && k < 0.3) P.eyes = '-apunta';
    }
  }

  /* Pistola de los jefes (solo de perfil): la mano va a donde la boca queda en muzzle(). El
   * sable queda guardado mientras tanto. */
  function pistol(o) {
    var G = CH.pistol, up = o.pistol, k = o.kick || 0, b = (o.aimA || 0) - k * 0.35, d = G.reach - G.len - k * 1.8;
    mix(up, G.x + Math.cos(b) * d, G.y + Math.sin(b) * d, b / DEG, P.bx, P.by);
    P.lean = lerp(P.lean, -0.1 * k, up); P.dx = lerp(P.dx, 0, up); P.head = lerp(P.head, -0.12 * k, up);
    P.pist = up > 0.5;
  }

  function solve(o, m, side) {
    OB = o;
    var t = o.t || 0, br = Math.sin(t * TAU / 2.7), idle = (1 - m.walk) * (1 - m.ready), q, k;
    var wind = o.wind || 0, atk = o.atk || 0, hurt = o.hurt || 0;
    K = side ? CH.keys.side : CH.keys.front;
    P.fx = K.idle[0]; P.fy = K.idle[1] + br * 0.25; P.fa = K.idle[2] + br * 2; P.bx = K.idle[3]; P.by = K.idle[4] + br * 0.2; P.ba = K.idle[5] == null ? -90 : K.idle[5];
    P.lean = 0; P.dx = 0; P.dy = br * 0.22 * idle; P.head = 0; P.step = 0; P.trail = 0; P.eyes = ''; P.shout = false; P.crouch = 0;
    P.rod = false; P.free = false; P.aiming = 0; P.both = false; P.pist = false;
    if (CH.hunch) { P.lean += CH.hunch; P.head -= CH.hunch * 0.6; }      // encorvado de fábrica
    if (CH.ram && o.ram >= 0) idle = 0;
    if (CH.gun && (o.aimUp > 0 || o.reload >= 0)) idle = 0;

    // caminar: el brazo libre va con la pierna contraria
    if (m.walk > 0) {
      var sw = Math.sin((m.cyc + 0.04) * TAU);
      key(m.walk, 'walk');
      P.fa += sw * 4 * m.walk; P.fy += Math.cos(m.cyc * 2 * TAU) * 0.5 * m.walk;
      // con algo en la mano libre el brazo casi no se mece
      var free = CH.horse ? 0 : CH.off || CH.twoHand ? 0.22 : 1;   // a caballo esa mano tiene las riendas
      if (side) { P.bx += sw * 5.4 * free * m.walk; P.by -= Math.abs(sw) * 1.2 * free * m.walk; }
      else P.by += sw * 1.7 * free * m.walk;
      P.dy += (0.85 + Math.cos((m.cyc - STANCE / 2) * 2 * TAU) * 0.85) * m.walk;
      P.lean += 0.12 * m.walk; P.head -= 0.05 * m.walk;
    }
    // en guardia
    if (m.ready > 0) {
      key(m.ready, 'guard');
      P.fa += Math.sin(t * 5) * 2.5 * m.ready; P.crouch = m.ready; P.lean += 0.06 * m.ready; P.step = m.ready;
    }
    // golpe: levanta (0-0,62), baja (0,62-1) y toca justo cuando la lógica aplica el daño
    if (wind > 0) {
      k = ramp(wind, 0, 0.55);
      key(k, 'raise');
      P.lean -= 0.2 * k; P.dx -= 1.6 * k; P.head += 0.1 * k;
      q = (wind - 0.62) / 0.38;
      if (q > 0) {
        q = q * q;
        key(q, 'hit');
        P.lean += 0.42 * q; P.dx += 4.6 * q; P.head -= 0.16 * q; P.trail = q; P.shout = true;
      }
    } else if (atk > 0) {
      q = 1 - atk;
      key(1, 'hit'); key(ramp(q, 0, 0.22), 'follow'); k = ramp(q, 0.3, 1);
      key(k, 'guard');
      P.lean += 0.22 * (1 - k); P.dx += 3 * (1 - k); P.head -= 0.06 * (1 - k);
      P.trail = 1 - q / 0.2; P.shout = q < 0.35;
    }
    if (CH.gun && !o.down) gun(o, side);
    if (CH.pistol && side && !o.down && o.pistol > 0) pistol(o);
    // a dos manos sobre la herramienta del cañón: va y viene (solo de perfil)
    if (CH.ram && side && !o.down && o.ram >= 0) {
      var R2 = CH.ram, ra = (R2.level ? (R2.down || 0) : (o.ramA || 0)), va = Math.sin(o.ram * TAU), rc = Math.cos(ra), rs = Math.sin(ra);
      P.fx = R2.x + rc * va * R2.push; P.fy = R2.y + rs * va * R2.push; if (!R2.level) P.fa = ra / DEG;
      P.bx = P.fx - rc * 5.5; P.by = P.fy - rs * 5.5 + (R2.level ? 3 : 0);
      P.lean += 0.1 + va * 0.09; P.dx += va * 1.2; P.dy = 0; P.both = true;
    }
    // festejo: dos saltitos con el sable en alto
    if (m.cheer > 0) {
      q = o.cheer >= 0 ? o.cheer : 1;
      mix(m.cheer, K.up[0], K.up[1], K.up[2] + Math.sin(t * 14) * 9, K.cheerB[0], K.cheerB[1], K.cheerB[2]);
      P.dy -= Math.abs(Math.sin(q * TAU)) * 5 * m.cheer; P.head -= 0.08 * m.cheer; P.shout = true;
    }
    // habilidad: sable al cielo y orden de carga
    if (m.cast > 0) {
      q = o.cast >= 0 ? o.cast : 1;
      key(m.cast, 'up'); k = ramp(q, 0.42, 0.62) * m.cast; key(k, 'point');
      P.lean += (-0.08 + 0.26 * k) * m.cast; P.dx += 2.4 * k; P.dy -= Math.sin(Math.min(1, q / 0.4) * Math.PI) * 2.2 * m.cast;
      P.crouch = Math.max(P.crouch, k); P.step = Math.max(P.step, k); P.shout = true;
    }
    if (hurt > 0) {
      P.lean -= 0.34 * hurt; P.dx -= 2.4 * hurt; P.head -= 0.16 * hurt; P.fy -= 1.5 * hurt; P.by -= 3 * hurt; P.bx += 2 * hurt;
      P.eyes = '-dolor'; P.shout = false;
    }
    if (o.burn && !o.down) { P.eyes = '-dolor'; P.shout = true; }        // se está quemando
    if (m.dizzy > 0) {
      key(m.dizzy, 'limp');
      P.lean += (0.1 + Math.sin(t * 5) * 0.1) * m.dizzy; P.head += Math.sin(t * 5 + 1) * 0.16 * m.dizzy; P.crouch = Math.max(P.crouch, m.dizzy * 0.8);
      P.eyes = '-mareo'; P.shout = false;
    }
    if (o.down) { key(1, 'down'); P.eyes = '-cerrados'; P.shout = false; P.head = -0.12; P.lean = 0; P.crouch = 0; P.step = 0.5; P.dx = 0; P.dy = 0; }
    if (!P.eyes && (o.blink != null ? o.blink : blinks(t))) P.eyes = '-cerrados';       // parpadeo
    // mirar alrededor (solo quieto)
    P.look = (o.look != null ? o.look : glance(t)) * idle * (o.down || m.dizzy > 0 ? 0 : 1);
  }
  function blinks(t) { return ((t * 0.37 + 0.6) % 1.35) < 0.05; }
  function glance(t) { var q = (t / 9) % 1; return ramp(q, 0.3, 0.34) - ramp(q, 0.45, 0.49) - ramp(q, 0.62, 0.66) + ramp(q, 0.78, 0.82); }

  /* ---------------- dibujo ---------------- */
  function weaponAt(x, y, dir) {
    if (CH.weapon.bolas) { bolas(x, y); return; }
    // en reposo el arma apunta hacia abajo
    var v = VW; VW = R.cur.side;
    piece(CH.weapon.piece, x, y, dir * DEG - HALF);
    VW = v;
  }

  /* Boleadoras: se dibujan acá porque revolean. La fase sale de `wind` (o de `cast`), así el
   * tiro suelta justo cuando la lógica crea el proyectil y el cuadro se puede cachear. */
  var OB;                                // el `o` que se está dibujando
  function cord(x0, y0, x1, y1) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2.1; ctx.stroke();
    ctx.strokeStyle = '#a9743d'; ctx.lineWidth = 0.9; ctx.stroke();
  }
  function ball(x, y) {
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, TAU);
    ctx.fillStyle = '#e2d2a6'; ctx.fill(); ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - 0.7, y - 0.7, 0.8, 0, TAU); ctx.fillStyle = '#f6f2e4'; ctx.fill();
  }
  function bolas(x, y) {
    var wind = OB.wind || 0, atk = OB.atk || 0, cast = OB.cast >= 0 && OB.cast < 0.9 ? OB.cast : -1, i, a, bx, by;
    if (atk > 0.3 && !wind) return;                            // ya las soltó
    ctx.save();
    ctx.lineCap = 'round';
    if (wind >= 0.8) {                                         // salen de la mano hacia adelante
      for (i = -1; i <= 1; i++) { bx = x + 13 - Math.abs(i) * 3; by = y + i * 5 - 1; cord(x, y, bx, by); ball(bx, by); }
    } else if (wind > 0 || cast >= 0) {                        // revoleo sobre la cabeza
      var th = (cast >= 0 ? cast * 3 : wind * 2.6) * TAU, up = ramp(cast >= 0 ? cast : wind, 0, 0.18);
      var cx = lerp(x, x * 0.3, up), cy = lerp(y, Math.min(y - 17, -50), up), r = 13;
      ctx.strokeStyle = 'rgba(246,242,228,0.55)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, r + 1, (r + 1) * 0.36, 0, th - 2.4, th); ctx.stroke();
      for (i = 0; i < 3; i++) {
        a = th + i * TAU / 3; bx = cx + Math.cos(a) * r; by = cy + Math.sin(a) * r * 0.36;
        cord(x, y, bx, by); ball(bx, by);
      }
    } else {                                                   // en reposo: dos cuelgan y una va en el puño
      var sw = Math.sin((OB.t || 0) * TAU / 2.7) * 0.8;
      for (i = -1; i <= 1; i += 2) { bx = x + i * 3 + sw; by = y + 9 + i; cord(x, y, bx, by); ball(bx, by); }
      ball(x, y);
    }
    ctx.restore();
  }
  /* Lo que lleva en la mano libre (CH.off): el asta es una pieza y el paño se dibuja acá para
   * que flamee. (x, y) = puño, ang en grados, dir = hacia qué lado vuela el paño. */
  function banner(x, y, ang, dir, o, m) {
    var f = CH.off, v = VW; VW = R.cur.side;
    piece(f.piece, x, y, ang * DEG - HALF);
    VW = v;
    cloth(x, y, ang, dir, f, o, m);
  }
  // Paño que flamea desde un asta. spec: {top, cloth, colors, point (banderola en punta)}
  function cloth(x, y, ang, dir, spec, o, m) {
    var f = spec.flag || spec;
    var ux = Math.cos(ang * DEG), uy = Math.sin(ang * DEG), ox = -uy * dir, oy = ux * dir;
    var tx = x + ux * f.top, ty = y + uy * f.top, w = f.cloth[0], h = f.cloth[1], t = o.t || 0, w8 = m.walk;
    var amp = 1.1 + w8 * 1.3, drape = o.down ? 0 : lerp(4.5, 1.2, w8), i, j;
    // punto del paño: u a lo largo (0 asta), v hacia abajo (0 borde de arriba, en u del mundo)
    function pt(u, v2, first) {
      var k = Math.sin(t * (4 + w8 * 5) - u * 4.2) * amp * u, d = (f.point ? v2 * (1 - u * 0.85) + u * h * 0.42 : v2) + k + u * u * drape;
      var px2 = tx + ox * u * w - ux * d, py2 = ty + oy * u * w - uy * d;
      if (first) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    function band(v0, v1, color) {
      ctx.fillStyle = color; ctx.beginPath();
      for (i = 0; i <= 8; i++) pt(i / 8, v0, !i);
      for (j = 8; j >= 0; j--) pt(j / 8, v1);
      ctx.closePath(); ctx.fill();
    }
    band(0, h / 3, f.colors[0]); band(h / 3, h * 2 / 3, f.colors[1]); band(h * 2 / 3, h, f.colors[2]);
    band(h - 1.6, h, 'rgba(42,26,16,0.18)');
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (i = 0; i <= 8; i++) pt(i / 8, 0, !i);
    for (j = 8; j >= 0; j--) pt(j / 8, h);
    ctx.closePath(); ctx.stroke();
  }

  // Estela del tajo: una medialuna detrás de la hoja
  function trail(x, y, dir, k) {
    if (k <= 0 || CH.weapon.bolas) return;
    if (k > 1) k = 1;
    var a1 = dir * DEG, c1 = Math.cos(a1), s1 = Math.sin(a1);
    if (CH.weapon.trail === false) return;                  // herramientas: no dejan estela
    if (!CH.weapon.trail) {          // arma de punta: rayas de estocada en vez de medialuna
      ctx.save(); ctx.globalAlpha *= 0.65 * k; ctx.strokeStyle = '#f6f2e4'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (var i = -1; i <= 1; i++) {
        var ox = -s1 * i * 4.5, oy = c1 * i * 4.5, r = CH.weapon.reach || 34;       // hasta la punta del arma
        ctx.beginPath(); ctx.moveTo(x + c1 * r + ox, y + s1 * r + oy); ctx.lineTo(x + c1 * (r - 17 * k) + ox, y + s1 * (r - 17 * k) + oy); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    var a0 = a1 - 1.9 * k, r1 = CH.weapon.trail[0], r2 = CH.weapon.trail[1];
    ctx.save();
    ctx.globalAlpha *= 0.6 * k;
    ctx.fillStyle = '#f6f2e4';
    ctx.beginPath();
    ctx.arc(x, y, r1, a0, a1);
    ctx.arc(x + Math.cos(a1) * 4, y + Math.sin(a1) * 4, r2, a1, a0, true);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function headPieces(o, side) {
    var lk = P.look, fx = side ? (lk > 0 ? lk * 0.4 : lk * 1.3) : lk * 1.5, hatUp = -(o.hurt || 0) * 2;
    ctx.save();
    var neck = py('cabeza');
    ctx.translate(0, neck); ctx.rotate(P.head + (side ? 0 : lk * 0.05)); ctx.translate(0, -neck);
    rest('cabeza');
    if (VW.cara) {
      rest('ojos' + P.eyes, 0, fx); rest('cara', 0, fx, P.eyes === '-dolor' ? 0.5 : 0); rest(P.shout ? 'boca-grito' : 'boca', 0, fx);
    }
    if (!o.noHat) rest('sombrero', -P.head * 0.35, 0, hatUp);
    ctx.restore();
  }

  function drawSide(o, m) {
    var w = m.walk, still = 1 - w, hip0 = py('muslo-a'), waist = py('torso'), hipY = hip0 + P.dy + P.crouch * 1.5 + w * 0.6, dx = P.dx;
    var fl = 0.1 + w * (0.34 + Math.sin(m.cyc * 2 * TAU) * 0.12) + P.lean * 0.5;
    function leg(suf, off) {
      var a = suf === 'a', hx = px('muslo-' + suf), ankle = py('bota-' + suf), tx, ty, ta;
      foot(m.cyc + off);
      // quieto: pies apenas separados; en guardia: piernas abiertas y la de adelante avanza en el golpe
      var sx = hx + P.step * (a ? -4.2 : 3.4 + Math.max(0, dx) * 0.8);
      tx = lerp(sx, FT.x, w); ty = lerp(0, FT.y, w); ta = FT.a * w;
      if (P.dy < -1 && w < 0.5) { ty += P.dy + 1; ta += 0.35; }              // en el aire
      var hipX = hx + dx * 0.55;
      ik(hipX, hipY, tx, ankle + ty, LEG1, LEG2, -1);
      piece('muslo-' + suf, hipX, hipY, IK.a1);
      piece('bota-' + suf, IK.hx, IK.hy, ta + IK.a2 * 0.25 * still);
      piece('pantorrilla-' + suf, IK.ex, IK.ey, IK.a2);
    }
    function upper() { ctx.translate(dx, hipY - hip0); ctx.translate(0, waist); ctx.rotate(P.lean); ctx.translate(0, -waist); }
    function armAt(suf, x, y) { arm(suf, px('brazo-' + suf), py('brazo-' + suf), x, y, 1); }

    if (CH.off) { ctx.save(); upper(); banner(P.bx, P.by, P.ba, -1, o, m); ctx.restore(); }
    leg('b', 0.5);
    ctx.save(); upper();
    rest('vaina', fl * 0.35);
    armAt('b', P.bx, P.by);
    rest('faldon', fl);
    rest('capa', fl * 0.9 - 0.06);
    ctx.restore();
    leg('a', 0);
    ctx.save(); upper();
    rest('torso');
    poncho(w);
    // fusil al hombro (CH.hombro): cuando apunta hacia atrás pasa por detrás de la cabeza
    var alHombro = CH.hombro && P.fa < -100 && P.fa > -160;
    if (alHombro) weaponAt(P.fx, P.fy, P.fa);
    headPieces(o, true);
    trail(P.fx, P.fy, P.fa, P.trail);
    if (!alHombro) weaponAt(P.fx, P.fy, P.fa);
    if (o.flag) cloth(P.fx, P.fy, P.fa, 1, o.flag, o, m);
    if (P.rod) ramrod(P.bx, P.by);
    armAt('a', P.fx, P.fy);
    // la mano izquierda (en el caño o en la baqueta) va por delante del fusil
    if (P.rod || P.aiming > 0.5 || P.both || CH.overHand) hand('b', P.bx, P.by, 1);
    rest('charretera', P.fy < -24 ? -0.3 : 0);
    ctx.restore();
  }
  function hand(suf, hx, hy, bend) {
    ik(px('brazo-' + suf), py('brazo-' + suf), hx, hy, ARM1, ARM2, bend);
    piece('mano-' + suf, IK.ex - Math.sin(IK.a2) * WRIST, IK.ey + Math.cos(IK.a2) * WRIST, IK.a2);
  }
  // Baqueta: del puño a la boca del fusil
  function ramrod(x, y) {
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(P.mx, P.my);
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#d9d9de'; ctx.lineWidth = 0.8; ctx.stroke();
  }

  function drawFront(o, m, v) {
    var w = m.walk, ws = v > 0 ? -1 : 1, hip0 = py('muslo-a'), waist = py('torso'), hipY = hip0 + P.dy + P.crouch * 1.2, dx = 0;
    // de frente el envión se ve hacia la cámara (abajo) y de espaldas hacia el fondo
    var push = P.dx * 0.45 * v, tilt = -P.lean * 0.25 * ws;
    if (o.down) tilt = 0;
    function leg(suf, off) {
      var hx = px('muslo-' + suf), sg = hx < 0 ? -1 : 1, tx = hx + sg * P.step * 1.6, ty;
      foot(m.cyc + off);
      ty = (FT.x * v - 1) * w + FT.y * w + P.step * (suf === 'a' ? 1 : -1) * v * 0.9;
      if (P.dy < -1 && w < 0.5) ty += P.dy + 1;
      var ax = tx, ay = py('bota-' + suf) + ty, d = Math.sqrt((ax - hx) * (ax - hx) + (ay - hipY) * (ay - hipY)), k = d / (LEG1 + LEG2), a = Math.atan2(-(ax - hx), ay - hipY);
      k = Math.max(0.35, k);
      piece('muslo-' + suf, hx, hipY, a, 1, k);
      if (v < 0) piece('bota-' + suf, ax, ay, 0);
      piece('pantorrilla-' + suf, lerp(hx, ax, LEG1 / (LEG1 + LEG2)), lerp(hipY, ay, LEG1 / (LEG1 + LEG2)), a, 1, k);
      if (v > 0) piece('bota-' + suf, ax, ay, 0);
    }
    function legs() {
      // el pie más lejano va primero
      foot(m.cyc);
      if (FT.x * v > 0) { leg('b', 0.5); leg('a', 0); } else { leg('a', 0); leg('b', 0.5); }
    }
    function upper() { ctx.translate(dx, hipY - hip0 + push); ctx.translate(0, waist); ctx.rotate(tilt); ctx.translate(0, -waist); }
    function weapon() {
      ctx.save(); ctx.scale(ws, 1);
      trail(P.fx, P.fy, P.fa, P.trail);
      if (P.free) { weaponAt(P.gx, P.gy, P.ga); ramrod(P.fx, P.fy); }
      else weaponAt(P.fx, P.fy, P.fa);
      if (o.flag) cloth(P.fx, P.fy, P.fa, 1, o.flag, o, m);
      ctx.restore();
    }
    function arms() {
      arm('b', px('brazo-b'), py('brazo-b'), -ws * P.bx, P.by, P.by < -24 ? -ws : ws);
      arm('a', px('brazo-a'), py('brazo-a'), ws * P.fx, P.fy, P.fy < -24 ? ws : -ws);
      rest('charretera-a', P.fy < -24 ? -ws * 0.35 : 0); rest('charretera-b', P.by < -24 ? ws * 0.35 : 0);
    }
    var sway = Math.sin(m.cyc * TAU) * 0.09 * w;
    // la bandera va detrás de todo, del lado opuesto al arma
    if (CH.off) { ctx.save(); upper(); ctx.scale(-ws, 1); banner(P.bx, P.by, P.ba, 1, o, m); ctx.restore(); }
    if (v > 0) {
      ctx.save(); upper(); rest('capa', sway * 0.7); rest('faldon', sway); rest('vaina', sway - 0.1 * w); ctx.restore();
      legs();
      ctx.save(); upper();
      rest('torso'); poncho(0); headPieces(o, false);
      // el sable pasa entre el brazo y el puño
      weapon(); arms();
      ctx.restore();
    } else {
      ctx.save(); upper(); weapon(); ctx.restore();
      legs();
      ctx.save(); upper();
      rest('vaina', sway + 0.1 * w); rest('torso'); rest('faldon', sway); arms(); poncho(0); rest('capa', sway * 0.7);
      headPieces(o, false);
      ctx.restore();
    }
  }

  /* ---------------- jinetes (CH.horse) ----------------
   * El caballo son las piezas h-*. El jinete usa las mismas piezas y poses que un soldado de a
   * pie, achicado (horse.rider) y con la cadera apoyada en la montura (horse.seat). */
  var GSTANCE = 0.35, HF = { x: 0, y: 0 };
  var FRENO = { x: 0, y: 0 };                          // la boca del caballo, vista desde el jinete: ahí terminan las riendas
  // Pata en el galope: igual que foot(), apoya sin patinar y en el aire se recoge
  function hoof(c, amp) {
    c -= Math.floor(c);
    if (c < GSTANCE) { HF.x = amp * (1 - 2 * c / GSTANCE); HF.y = 0; return; }
    var q = (c - GSTANCE) / (1 - GSTANCE);
    HF.x = -amp + 2 * amp * ease(q); HF.y = -Math.sin(q * Math.PI) * 6.5;
  }
  // Encabritada: en la habilidad y en el festejo
  function rearing(o, m) {
    var a = o.cast >= 0 ? m.cast * Math.sin(Math.min(1, o.cast / 0.85) * Math.PI) : 0;
    var b = o.cheer >= 0 ? m.cheer * Math.sin(Math.min(1, o.cheer / 0.75) * Math.PI) : 0;
    return Math.max(a, b);
  }
  // Coloca el sistema de coordenadas del jinete: su cadera en (x, y), girado `ang`
  function seat(x, y, ang) {
    var k = CH.horse.rider;
    ctx.translate(x, y); ctx.rotate(ang); ctx.scale(k, k); ctx.translate(0, -py('muslo-a'));
  }
  function ridingLeg(suf, tx, ty) {
    var hx = 0, hy = py('muslo-a');
    ik(hx, hy, tx, ty, LEG1, LEG2, -1);
    piece('muslo-' + suf, hx, hy, IK.a1);
    piece('bota-' + suf, IK.hx, IK.hy, 0);
    piece('pantorrilla-' + suf, IK.ex, IK.ey, IK.a2);
  }
  function poncho(k) {
    var p = VW.poncho;
    if (p) piece('poncho', p[6], p[7], 0, 1 + k * 0.04, 1);
  }
  function lanceAndArm(o, m, x, y, ang, dir) {
    if (P.pist) {
      var v = VW; VW = R.cur.side;
      piece(CH.pistol.piece, x, y, ang * DEG - HALF);
      VW = v;
      return;
    }
    trail(x, y, ang, P.trail);
    weaponAt(x, y, ang);
    if (o.flag || CH.weapon.flag) cloth(x, y, ang, dir, o.flag || CH.weapon, o, m);
  }

  // Jinete de perfil, ya en sus coordenadas. `mounted` es falso cuando cayó.
  function riderSide(o, m, mounted) {
    var w = m.walk, hip = py('muslo-a'), fl = w * (0.42 + Math.sin(m.cyc * TAU) * 0.16) + Math.sin((o.t || 0) * 2) * 0.03;
    rest('poncho-vuelo', fl);
    if (CH.oficial) rest('capa', fl * 0.9 - 0.06);
    arm('b', px('brazo-b'), py('brazo-b'), P.bx, P.by, 1);
    if (!mounted) { rest('muslo-b', -0.25); rest('pantorrilla-b', -0.25); rest('bota-b'); rest('muslo-a'); rest('pantorrilla-a'); rest('bota-a'); }
    rest('torso');
    poncho(w);
    if (mounted) {
      ridingLeg('a', 5, hip + 9.6);       // la pierna va por delante del poncho y del caballo
      // riendas: de la mano al freno, colgando un poco. Siguen a la cabeza (ver bocado)
      ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(P.bx, P.by); ctx.quadraticCurveTo(lerp(P.bx, FRENO.x, 0.32), lerp(P.by, FRENO.y, 0.32) + 3.2, FRENO.x, FRENO.y); ctx.stroke();
    }
    headPieces(o, true);
    lanceAndArm(o, m, P.fx, P.fy, P.fa, -1);
    arm('a', px('brazo-a'), py('brazo-a'), P.fx, P.fy, 1);
    if (CH.oficial) rest('charretera', P.fy < -24 ? -0.3 : 0);
  }

  function mountSide(o, m) {
    var H = CH.horse, w = m.walk, t = o.t || 0, hurt = o.hurt || 0, rr = rearing(o, m), ph = m.cyc * TAU;
    var bob = -Math.abs(Math.sin(ph)) * 2.4 * w + Math.sin(t * TAU / 2.7) * 0.3 * (1 - w);
    var pitch = Math.sin(ph + 0.5) * 0.065 * w - rr * 0.55, amp = H.stride * GSTANCE / 2;
    var fallK = 0, away = 0;
    if (o.down) {
      var ft = o.fallT != null ? o.fallT : 1;
      fallK = Math.min(1, ft / 0.34); fallK *= fallK;
      away = Math.max(0, ft - 0.25);                  // el caballo sigue solo, al trote
      if (away > 0) { w = 1; m.cyc = away * 2.6; ph = m.cyc * TAU; bob = -Math.abs(Math.sin(ph)) * 2.4; pitch = Math.sin(ph + 0.5) * 0.065; }
    }
    var cos = Math.cos(pitch), sin = Math.sin(pitch), ox = -10, oy = -16;    // gira sobre las ancas
    function body() { ctx.translate(ox, oy + bob); ctx.rotate(pitch); ctx.translate(-ox, -oy); }
    function leg(k, off, fore) {
      var p = VW['h-pata-' + k], c = VW['h-cana-' + k];
      if (!p || !c) return;
      var dx = p[6] - ox, dy = p[7] - oy, hx = ox + dx * cos - dy * sin, hy = oy + bob + dx * sin + dy * cos;
      hoof(m.cyc + off, amp);
      var tx = p[6] + HF.x * w, ty = HF.y * w;
      if (!fore) ty = Math.min(ty, 0);
      else if (rr > 0) { tx = lerp(tx, hx + 6 + Math.sin(t * 14 + off * 9) * 2, rr); ty = lerp(ty, hy + 9, rr); }
      ik(hx, hy, tx, ty, c[7] - p[7], -c[7], fore ? -1 : 1);
      piece('h-pata-' + k, hx, hy, IK.a1);
      piece('h-cana-' + k, IK.ex, IK.ey, IK.a2);
    }
    function cabeceo() { return Math.sin(ph - 0.6) * 0.1 * w + Math.sin(t * 1.3) * 0.035 * (1 - w) - hurt * 0.22 + m.dizzy * 0.3 + rr * 0.25; }
    function horse() {
      leg('tras-b', 0, false); leg('del-b', 0.45, true);
      ctx.save(); body();
      rest('h-cola', w * (0.75 + Math.sin(ph) * 0.15) + Math.sin(t * 2.1) * 0.1);
      var nod = cabeceo(), n = VW['h-cuello'];
      ctx.save();
      ctx.translate(n[6] + 2.5, n[7] + 2); ctx.rotate(nod); ctx.translate(-n[6], -n[7]);     // adelantado: no tapar la cara
      rest('h-cuello'); rest('h-cabeza', nod * 0.4);
      ctx.restore();
      rest('h-cuerpo');
      ctx.restore();
      leg('tras', 0.12, false); leg('del', 0.57, true);
      ctx.save(); body(); rest('h-montura'); ctx.restore();
    }
    // Dónde quedó el freno: el mismo camino que hace la cabeza (cabeceo, cuello y encabritada),
    // pasado a las coordenadas del jinete, que va sentado en (sx, sy) y girado `sa`
    function bocado(sx, sy, sa) {
      var n = VW['h-cuello'], h = VW['h-cabeza'], nod = cabeceo(), x = 25.5, y = -31, k = H.rider;
      function gira(cx, cy, a, tx, ty) {
        var c = Math.cos(a), s = Math.sin(a), u = x - cx, v = y - cy;
        x = tx + u * c - v * s; y = ty + u * s + v * c;
      }
      gira(h[6], h[7], nod * 0.4, h[6], h[7]);
      gira(n[6], n[7], nod, n[6] + 2.5, n[7] + 2);
      gira(ox, oy, pitch, ox - P.dx * 0.15, oy + bob);
      gira(sx, sy, -sa, 0, 0);
      FRENO.x = x / k; FRENO.y = y / k + py('muslo-a');
    }
    ctx.save();
    ctx.translate(away * 42 - P.dx * 0.15, 0);
    horse();
    ctx.restore();
    ctx.save();
    if (o.down) seat(lerp(-1, -9, fallK), lerp(H.seat, -6, fallK), -1.45 * fallK);
    else {
      var dx = -4 - ox, dy = H.seat - oy, sx = ox + dx * cos - dy * sin + P.dx * 0.5, sy = oy + bob + dx * sin + dy * cos, sa = P.lean + w * 0.1 + pitch * 0.35;
      bocado(sx, sy, sa);
      seat(sx, sy, sa);
    }
    riderSide(o, m, !o.down);
    ctx.restore();
  }

  function mountFront(o, m, v) {
    var H = CH.horse, w = m.walk, t = o.t || 0, ws = v > 0 ? -1 : 1, rr = rearing(o, m), ph = m.cyc * TAU;
    var bob = -Math.abs(Math.sin(ph)) * 2.4 * w + Math.sin(t * TAU / 2.7) * 0.3 * (1 - w);
    var fallK = 0, away = 0;
    if (o.down) {
      var ft = o.fallT != null ? o.fallT : 1;
      fallK = Math.min(1, ft / 0.34); fallK *= fallK;
      away = Math.max(0, ft - 0.25);
      if (away > 0) { w = 1; m.cyc = away * 2.6; ph = m.cyc * TAU; bob = -Math.abs(Math.sin(ph)) * 2.4; }
    }
    function legs(k, off, up) {
      for (var sg = -1; sg <= 1; sg += 2) {
        hoof(m.cyc + off + (sg > 0 ? 0.12 : 0), 1);
        ctx.save(); ctx.scale(sg, 1);
        piece(k, VW[k][6], VW[k][7] + bob * 0.4 + HF.y * 0.7 * w - up * (sg > 0 ? 9 : 7), 0, 1, 1 - up * 0.2);
        ctx.restore();
      }
    }
    function horseHead() {
      var nod = Math.sin(ph - 0.6) * 1.4 * w + Math.sin(t * 1.3) * 0.5 * (1 - w) + m.dizzy * 3;
      rest('h-cabeza', m.dizzy * Math.sin(t * 5) * 0.12, 0, bob + nod + (v > 0 ? 7 : 0) - rr * 7);   // de frente va baja
    }
    function horseBody() { rest('h-cuerpo', 0, 0, bob - rr * 3); rest('h-montura', 0, 0, bob - rr * 3); }
    function riderFront() {
      var hip = py('muslo-a'), i;
      if (!o.down) for (i = 0; i < 2; i++) {
        var suf = i ? 'b' : 'a', hx = px('muslo-' + suf), sg = hx < 0 ? -1 : 1;
        var x0 = sg * 4, ax = sg * 12.5, ay = hip + 8, dx = ax - x0, dy = ay - hip, k = Math.sqrt(dx * dx + dy * dy) / (LEG1 + LEG2), a = Math.atan2(-dx, dy), f = LEG1 / (LEG1 + LEG2);
        piece('muslo-' + suf, x0, hip, a, 1, k);
        piece('pantorrilla-' + suf, x0 + dx * f, hip + dy * f, a, 1, k);
        piece('bota-' + suf, ax, ay, 0);
      }
      else { rest('muslo-a'); rest('pantorrilla-a'); rest('bota-a'); rest('muslo-b'); rest('pantorrilla-b'); rest('bota-b'); }
      function weapon() {
        ctx.save(); ctx.scale(ws, 1);
        // de espaldas el lanzazo va hacia el fondo, no hacia la cámara
        lanceAndArm(o, m, P.fx, P.fy, v < 0 && P.fa > 0 ? -P.fa : P.fa, -1);
        ctx.restore();
      }
      if (v < 0) weapon();
      else if (CH.oficial) rest('capa', Math.sin(ph) * 0.09 * w);
      rest('torso'); poncho(w);
      if (v > 0) { headPieces(o, false); weapon(); }
      arm('b', px('brazo-b'), py('brazo-b'), -ws * P.bx, P.by, P.by < -24 ? -ws : ws);
      arm('a', px('brazo-a'), py('brazo-a'), ws * P.fx, P.fy, P.fy < -24 ? ws : -ws);
      if (CH.oficial) {
        if (v < 0) rest('capa', Math.sin(ph) * 0.09 * w);
        rest('charretera-a', P.fy < -24 ? -ws * 0.35 : 0); rest('charretera-b', P.by < -24 ? ws * 0.35 : 0);
      }
      if (v < 0) headPieces(o, false);
    }
    ctx.save();
    ctx.translate(0, away * 30 * v);
    if (v < 0) { horseHead(); legs('h-pata-b', 0.45, rr); horseBody(); legs('h-pata', 0, 0); rest('h-cola', Math.sin(t * (w ? 9 : 2.4)) * (0.1 + w * 0.15), 0, bob - rr * 3); }
    else { legs('h-pata-b', 0, 0); horseBody(); legs('h-pata', 0.45, rr); }
    ctx.restore();
    ctx.save();
    if (o.down) seat(ws * 13 * fallK, lerp(H.seat, -7, fallK), ws * 1.4 * fallK);
    else seat(0, H.seat + bob - rr * 6, -P.lean * 0.2 * ws);
    riderFront();
    ctx.restore();
    if (v > 0) { ctx.save(); ctx.translate(0, away * 30); horseHead(); ctx.restore(); }
  }

  // Pesos que suavizan el paso de una pose a otra. Viven en el `o` de cada unidad.
  function memo(o) {
    var t = o.t || 0, tw = o.walk ? 1 : 0, tr = o.ready ? 1 : 0, tc = o.cast >= 0 ? 1 : 0, th = o.cheer >= 0 && !o.ready && !o.walk ? 1 : 0, td = o.dizzy ? 1 : 0;
    var m = o.rs;
    if (!m) m = o.rs = { t: t, walk: tw, ready: tr, cast: tc, cheer: th, dizzy: td, cyc: 0 };
    var dt = TD.clamp(t - m.t, 0, 0.1), k = Math.min(1, dt * 14), kc = Math.min(1, dt * 24);
    m.t = t;
    m.walk = near(m.walk, tw, k); m.ready = near(m.ready, tr, k); m.cheer = near(m.cheer, th, k); m.dizzy = near(m.dizzy, td, k);
    m.cast = near(m.cast, tc, tc ? kc : k);
    var s = (o.s || 1) * (o.k || 1);                      // la zancada se achica con la figura: no patina
    m.cyc = (o.dist != null ? o.dist : t * 60 * s) / ((CH.horse ? CH.horse.stride : R.STRIDE) * s);
    return m;
  }
  function near(a, b, k) { a += (b - a) * k; return Math.abs(a - b) < 0.01 ? b : a; }

  function begin(c, o, s) {
    var m = c.getTransform ? c.getTransform() : null, q = m ? Math.sqrt(m.a * m.a + m.b * m.b) : 1;
    var sheet = sheetName(o.rig);
    ctx = c; R.cur = TD.RIG[sheet]; CH = TD.RIG_CHARS[o.rig]; SH = sheetFor(sheet, q * s); GEAR = o.gear || null;
    measure();
  }

  /* ---------------- tropa en masa (o.lote) ----------------
   * Armar un soldado cuesta unas 25 imágenes rotadas; con 50 en pantalla se nota. Con `lote` la
   * pose se redondea a cuadros fijos, cada cuadro se arma una sola vez y después es un único
   * drawImage. Héroes y caídos se dibujan siempre pieza por pieza, y los jinetes también salvo
   * que su rig declare `box` (la caja del cuadro, en u). */
  var CUADROS = new Map(), pixeles = 0, TOPE = 16e6;              // ~64 MB, se van los menos usados
  var BOX = { x: -48, y: -80, w: 96, h: 102 };                    // u: entra el arma en alto, al frente y abajo
  var QO = {}, QM = {};
  /* La caja entra cualquier pose, así que en cada una sobra casi todo, y los píxeles transparentes
   * también ocupan lugar. Antes de crear el cuadro se hace una pasada en seco: REGLA recibe las
   * mismas llamadas que un lienzo, no pinta y anota hasta dónde llega el dibujo. (Leer los píxeles
   * no se puede: abriendo el juego con doble clic, el navegador lo bloquea.) */
  var REGLA = (function () {
    var r = { lineWidth: 1, globalAlpha: 1 }, m, pila, x0, y0, x1, y1, tx0, ty0, tx1, ty1;
    function pto(x, y) {
      var X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5];
      if (X < tx0) tx0 = X; if (X > tx1) tx1 = X; if (Y < ty0) ty0 = Y; if (Y > ty1) ty1 = Y;
    }
    function suma(e) {
      if (tx0 - e < x0) x0 = tx0 - e; if (tx1 + e > x1) x1 = tx1 + e; if (ty0 - e < y0) y0 = ty0 - e; if (ty1 + e > y1) y1 = ty1 + e;
    }
    function nada() {}
    r.nueva = function () { m = [1, 0, 0, 1, 0, 0]; pila = []; x0 = y0 = Infinity; x1 = y1 = -Infinity; r.beginPath(); };
    r.caja = function () { return [x0, y0, x1, y1]; };
    r.save = function () { pila.push(m.slice()); };
    r.restore = function () { m = pila.pop(); };
    r.translate = function (x, y) { m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; };
    r.scale = function (x, y) { m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; };
    r.rotate = function (a) {
      var c = Math.cos(a), s = Math.sin(a), p = m[0], q = m[1];
      m[0] = p * c + m[2] * s; m[1] = q * c + m[3] * s; m[2] = m[2] * c - p * s; m[3] = m[3] * c - q * s;
    };
    r.beginPath = function () { tx0 = ty0 = Infinity; tx1 = ty1 = -Infinity; };
    r.moveTo = r.lineTo = pto;
    r.quadraticCurveTo = function (a, b, x, y) { pto(a, b); pto(x, y); };
    r.ellipse = function (x, y, a, b) { pto(x - a, y - b); pto(x + a, y - b); pto(x - a, y + b); pto(x + a, y + b); };
    r.arc = function (x, y, a) { r.ellipse(x, y, a, a); };
    r.closePath = nada;
    r.fill = function () { suma(0); };
    // medio grosor, con la escala más grande (hay piezas achicadas y espejadas)
    r.stroke = function () { suma(r.lineWidth / 2 * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3]))); };
    r.drawImage = function (i, sx, sy, sw, sh, x, y, w, h) { r.beginPath(); pto(x, y); pto(x + w, y); pto(x, y + h); pto(x + w, y + h); suma(0); };
    return r;
  })();
  function posar(o, m, v) {
    if (CH.horse) { if (v) mountFront(o, m, v); else mountSide(o, m); }
    else if (v) drawFront(o, m, v); else drawSide(o, m);
  }
  function step(v, n) { return Math.round(v * n) / n; }
  function up(v, n) { return Math.ceil(v * n) / n; }              // lo que empezó no vuelve a cero
  function frame(o, m, v, res, gear) {
    var t = o.t || 0, per, pasos = 6, B = CH.box || BOX, pano = o.flag;
    QM.walk = step(m.walk, 2); QM.ready = step(m.ready, 2); QM.cheer = step(m.cheer, 2); QM.dizzy = step(m.dizzy, 2); QM.cast = step(m.cast, 2);
    QM.cyc = QM.walk ? Math.floor((m.cyc - Math.floor(m.cyc)) * 12) / 12 : 0;
    QO.wind = up(o.wind || 0, 12); QO.atk = up(o.atk || 0, 8); QO.hurt = up(o.hurt || 0, 3);
    QO.cast = o.cast >= 0 ? step(o.cast, 10) : -1; QO.cheer = QM.cheer && o.cheer >= 0 ? step(o.cheer, 10) : -1;
    QO.aimUp = step(o.aimUp || 0, 4); QO.aimA = QO.aimUp ? step(o.aimA || 0, 20) : 0; QO.kick = up(o.kick || 0, 4);
    QO.antic = step(o.antic || 0, 2); QO.reload = o.reload >= 0 ? Math.floor((o.reload % 1) * 10) / 10 : -1;
    QO.ram = o.ram >= 0 ? Math.floor((o.ram % 1) * 8) / 8 : -1; QO.ramA = QO.ram >= 0 ? step(o.ramA || 0, 4) : 0;   // pocos cuadros: menos caché
    var quieto = !(QM.walk || QM.ready || QM.cheer || QM.dizzy || QM.cast || QO.wind || QO.atk || QO.hurt || QO.aimUp || QO.reload >= 0 || QO.ram >= 0);
    // el tiempo solo mueve la respiración (quieto) y el tambaleo (aturdido)
    per = QM.dizzy ? TAU / 5 : quieto ? 2.7 : 0;
    // con paño, el ciclo es el del flameo; al galope, una onda por zancada
    if (pano && quieto) { per = TAU / 4; pasos = 8; }
    QO.t = per ? Math.floor((t % per) / per * pasos) * per / pasos : pano ? QM.cyc * TAU / (4 + QM.walk * 5) : 0;
    QO.blink = QO.ram < 0 && blinks(t); QO.look = quieto ? Math.round(glance(t)) : 0;
    QO.burn = !!o.burn;
    QO.noHat = !!o.noHat; QO.down = false; QO.flag = o.flag || null;
    var key = [o.rig, gear ? gear.join('') : '', pano ? pano.colors[0] + pano.cloth[0] : '', v, res, QO.noHat, QM.walk, QM.cyc, QM.ready, QM.cheer, QO.cheer, QM.dizzy, QM.cast, QO.cast,
      QO.wind, QO.atk, QO.hurt, QO.t, QO.blink, QO.look, QO.aimUp, QO.aimA, QO.kick, QO.antic, QO.reload, QO.ram, QO.ramA, QO.burn].join();
    var q = CUADROS.get(key);
    if (q) {
      // con el caché cargado se van los que hace más que no se usan, no los más viejos
      if (pixeles > TOPE / 2) { CUADROS.delete(key); CUADROS.set(key, q); }
      return q;
    }
    var fuera = ctx, W = Math.ceil(B.w * res), H = Math.ceil(B.h * res), c, x, x0, y0, x1, y1;
    solve(QO, QM, !v);
    ctx = REGLA; REGLA.nueva();
    posar(QO, QM, v);
    c = REGLA.caja();
    // en píxeles de la caja entera, con dos de aire para el suavizado
    x0 = TD.clamp(Math.floor((c[0] - B.x) * res) - 2, 0, W - 1); y0 = TD.clamp(Math.floor((c[1] - B.y) * res) - 2, 0, H - 1);
    x1 = TD.clamp(Math.ceil((c[2] - B.x) * res) + 2, x0 + 1, W); y1 = TD.clamp(Math.ceil((c[3] - B.y) * res) + 2, y0 + 1, H);
    var cv = document.createElement('canvas');
    cv.width = x1 - x0; cv.height = y1 - y0;
    x = cv.getContext('2d');
    x.setTransform(res, 0, 0, res, -B.x * res - x0, -B.y * res - y0);
    ctx = x;
    posar(QO, QM, v);
    if (QO.burn) {                                              // tinte cálido, horneado en el cuadro
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = 'rgba(255,110,20,0.3)';
      x.fillRect(0, 0, cv.width, cv.height);
    }
    ctx = fuera;
    // dónde va el recorte, en u
    q = { cv: cv, x: B.x + x0 * B.w / W, y: B.y + y0 * B.h / H, w: cv.width * B.w / W, h: cv.height * B.h / H };
    CUADROS.set(key, q);
    pixeles += cv.width * cv.height;
    if (pixeles > TOPE) {
      var it = CUADROS.keys(), k;
      while (pixeles > TOPE * 0.75) { k = it.next().value; var c0 = CUADROS.get(k).cv; pixeles -= c0.width * c0.height; CUADROS.delete(k); }
    }
    return q;
  }

  // Dibuja la unidad con los pies en (x, y). Devuelve false si todavía no hay imagen.
  R.draw = function (c, x, y, o) {
    if (!R.ready(o)) return false;
    var s = (o.s || 1) * (o.k || 1), v = o.view || 0, f = o.face < 0 ? -1 : 1, sq = o.sq || 0, fw = o.fw == null ? 1 : o.fw;   // k: tamaño en el mapa
    begin(c, o, s);
    var m = memo(o);
    VW = v ? (v > 0 ? R.cur.front : R.cur.back) : R.cur.side;
    var cuadro = null;
    if (o.lote && !o.down && (!CH.horse || CH.box) && c.getTransform) {
      var mt = c.getTransform(), res = Math.ceil(Math.sqrt(mt.a * mt.a + mt.b * mt.b) * s * 20) / 20;      // casi 1:1, sin borronear
      cuadro = frame(o, m, v, res, GEAR);
    } else solve(o, m, !v);
    c.save();
    c.translate(x, y);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    var kx = 1 + sq * 0.6, ky = 1 - sq;
    if (o.spawn >= 0) {
      // aparece de golpe, se estira y se asienta
      var p = o.spawn, g = p < 0.45 ? lerp(0.35, 1.12, ease(p / 0.45)) : lerp(1.12, 1, ease((p - 0.45) / 0.55));
      kx *= lerp(g, 1, 0.5) * (2 - g); ky *= g;
    }
    c.scale((v ? 1 : f) * s * fw * kx, s * ky);
    if (cuadro) c.drawImage(cuadro.cv, cuadro.x, cuadro.y, cuadro.w, cuadro.h);
    else posar(o, m, v);
    c.restore();
    return true;
  };

  // Solo el sombrero, centrado en (x, y): para cuando sale volando
  R.hat = function (c, x, y, o, rot, s) {
    if (!R.ready(o)) return false;
    s = (s || 1) * (o.k || 1);
    begin(c, o, s);
    VW = R.cur.side;
    c.save();
    c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    piece('sombrero', 0, 5, 0);                          // 5 = centro de la copa respecto del pivote
    c.restore();
    return true;
  };
})();
