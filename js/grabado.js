/* ============================================================
 * grabado.js — música y efectos grabados (audio/*.m4a)
 *
 * audio.js manda (qué suena, volúmenes, pausa) y este módulo reproduce.
 * Si acá no hay grabación lista, audio.js usa su sintetizador: abriendo
 * index.html con doble clic (file:// no deja leer archivos) o si una
 * descarga falla. Sin conexión suenan las grabaciones: sw.js las guarda todas.
 *
 *   efectos ─► R.sfx ──────────────┐
 *   música  ─► R.mus ─► R.filtro ──┴► limitador ─► salida
 *
 * Carga por acto: el tema del menú y los efectos al abrir el juego; cada
 * acto y el jefe, recién al entrar a una batalla. En memoria queda solo lo
 * que hace falta en esa pantalla. Los datos salen de audio-datos.js.
 * ============================================================ */
(function () {
  'use strict';
  var TD = window.TD, DATOS = TD.SONIDOS;
  var MUSICA = 0.5;           // la música, 6 dB debajo de los efectos
  var COLCHON = 0.5;          // s que cada tema trae de más, repartidos en las dos puntas (ver `union`)
  var ESPERA = 20000;         // ms de silencio que se toleran antes de arrancar con el sintetizador
  var REINTENTO = 30000;      // ms hasta volver a probar una descarga que falló

  var R = { on: false, ctx: null, sfx: null, mus: null, filtro: null, avisar: null };
  TD.Grabado = R;
  // Con doble clic (file://) el navegador no deja leer los M4A
  R.posible = !!DATOS && typeof window.fetch === 'function' && /^https?:$/.test(window.location.protocol);

  var crudos = {};            // archivo -> promesa con los bytes, hasta que se decodifican
  var efectos = {};           // nombre -> [AudioBuffer por variante]
  var temas = {};             // id -> { bufs, ini, lista, falla, tarde }
  var ultima = {};            // última variante de cada efecto
  var pedidos = false;        // ¿ya se mandaron a decodificar los efectos?
  var cur = null;             // tema que suena: { id, g, capas, fuentes, jefe }
  var pedido = null;          // id del tema que tendría que sonar
  var nivel = 0;              // 0 calma, 1 oleada, 2 jefe

  /* ---------- carga ---------- */
  function bajar(f) {
    if (!crudos[f]) {
      crudos[f] = window.fetch('audio/' + f + '.m4a', { priority: 'low' }).then(function (r) {
        if (!r.ok) throw new Error(f + ': ' + r.status);
        return r.arrayBuffer();
      });
      crudos[f].catch(function () { delete crudos[f]; });
    }
    return crudos[f];
  }

  function decodificar(f) {
    return bajar(f).then(function (b) {
      delete crudos[f];                                         // decodificar vacía el búfer: ya no sirve
      return new Promise(function (ok, mal) { R.ctx.decodeAudioData(b, ok, mal); });
    });
  }

  function archivos(n) {
    var e = DATOS.efectos[n], out = [], i;
    if (!e.n) return ['efectos/' + n];
    for (i = 1; i <= e.n; i++) out.push('efectos/' + n + '-' + i);
    return out;
  }

  // Al abrir el juego: baja los bytes, sin esperar el primer toque. Lo apagado no se descarga.
  R.precargar = function (conEfectos, conMusica) {
    if (!R.posible) return;
    if (conEfectos && conMusica) DATOS.musica.menu.capas.forEach(function (c) { bajar('musica/' + c); });
    if (conEfectos) Object.keys(DATOS.efectos).forEach(function (n) { archivos(n).forEach(bajar); });
  };

  R.cargarEfectos = function () {
    if (!R.on || pedidos) return;
    pedidos = true;
    Object.keys(DATOS.efectos).forEach(function (n) {
      Promise.all(archivos(n).map(decodificar)).then(function (bs) { efectos[n] = bs; }, function () { /* queda el sintetizador */ });
    });
  };

  // Punto de unión del loop. El M4A trae el final repetido antes y el principio repetido después: se
  // busca ahí el instante en que las dos copias coinciden mejor, y el salto no se oye. Se hace en cada
  // navegador porque cada decodificador corre el audio un poco distinto. Las capas comparten el punto.
  function union(bufs, dur) {
    var sr = bufs[0].sampleRate, n = Math.round(dur * sr), a = Math.round(0.02 * sr), z = Math.round((COLCHON - 0.02) * sr);
    var c = new Float32Array(z - a), i, k, s, mejor = Infinity, t = 0;
    bufs.forEach(function (b) {
      for (k = 0; k < b.numberOfChannels; k++) {
        var x = b.getChannelData(k);
        for (i = a; i < z; i++) c[i - a] = Math.max(c[i - a], Math.abs(x[i] - x[i + n]));
      }
    });
    for (i = 0; i < c.length - 8; i++) {
      s = 0;
      for (k = 0; k < 8; k++) s += c[i + k];
      if (s < mejor) { mejor = s; t = i; }
    }
    return (a + t + 4) / sr;
  }

  function cargarTema(id) {
    var t = temas[id];
    if (t && (t.lista || !t.falla || Date.now() - t.falla < REINTENTO)) return;
    // en un reintento sigue el sintetizador hasta que la grabación esté lista
    t = temas[id] = { bufs: null, ini: 0, lista: false, falla: 0, tarde: !!t };
    var reloj = window.setTimeout(function () { if (temas[id] === t && !t.lista) { t.tarde = true; R.avisar(); } }, ESPERA);
    Promise.all(DATOS.musica[id].capas.map(function (c) { return decodificar('musica/' + c); })).then(function (bs) {
      window.clearTimeout(reloj);
      if (temas[id] !== t) return;                              // se descartó mientras bajaba
      t.bufs = bs; t.ini = union(bs, DATOS.musica[id].dur); t.lista = true; t.tarde = false;
      R.avisar();
    }).catch(function () {
      window.clearTimeout(reloj);
      if (temas[id] !== t) return;
      t.falla = Date.now(); R.avisar();
      window.setTimeout(function () { if (temas[id] === t) R.avisar(); }, REINTENTO + 100);
    });
  }

  /* ---------- salida ---------- */
  function ganancia(v, destino) {
    var g = R.ctx.createGain();
    g.gain.value = v; g.connect(destino);
    return g;
  }

  R.build = function (ctx) {
    if (!R.posible) return;
    R.ctx = ctx;
    var lim = ctx.createDynamicsCompressor();                   // solo ataja picos: los M4A ya vienen nivelados
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    lim.connect(ganancia(0.82, ctx.destination));               // descuenta lo que el compresor sube por su cuenta
    R.sfx = ganancia(1, lim);
    R.filtro = ctx.createBiquadFilter(); R.filtro.type = 'lowpass'; R.filtro.frequency.value = 20000; R.filtro.connect(lim);
    R.mus = ganancia(MUSICA, R.filtro);
    R.on = true;
  };

  R.volumenes = function (ef, mus, apagado, suave) {
    if (!R.on) return;
    var t = R.ctx.currentTime;
    R.sfx.gain.setTargetAtTime(ef * ef, t, 0.02);
    R.mus.gain.setTargetAtTime(MUSICA * mus * mus * (apagado ? 0.6 : 1), t, suave || 0.03);
    R.filtro.frequency.setTargetAtTime(apagado ? 650 : 20000, t, 0.08);
  };

  /* ---------- efectos ---------- */
  // Devuelve false si no hay grabación lista, para que suene el sintetizador.
  R.play = function (n, arg) {
    var bs = R.on && efectos[n], i = 0, v = 1, f;
    if (!bs) return false;
    if (n === 'star') i = Math.min(bs.length - 1, arg || 0);    // 1.ª, 2.ª y 3.ª estrella
    else if (bs.length > 1) {                                   // al azar, sin repetir la anterior
      i = Math.floor(Math.random() * (bs.length - 1));
      if (i >= ultima[n]) i++;
      ultima[n] = i;
    }
    if (n === 'langostas' && arg != null) v = arg;
    f = R.ctx.createBufferSource(); f.buffer = bs[i];
    f.connect(ganancia(DATOS.efectos[n].vol * v, R.sfx));
    f.start();
    return true;
  };

  /* ---------- música ---------- */
  function fuente(buf, ini, dur, cuando, destino) {
    var f = R.ctx.createBufferSource();
    f.buffer = buf; f.loop = true; f.loopStart = ini; f.loopEnd = ini + dur;
    f.connect(destino); f.start(cuando, ini);
    return f;
  }

  function apagar(g, fuentes, seg) {
    var t = R.ctx.currentTime;
    g.gain.setTargetAtTime(0, t, seg / 4);
    fuentes.forEach(function (f) { try { f.stop(t + seg * 1.5); } catch (e) { /* ignorado */ } });
    window.setTimeout(function () { try { g.disconnect(); } catch (e) { /* ignorado */ } }, seg * 1500 + 300);
  }

  function arrancar(id) {
    var t = temas[id], dur = DATOS.musica[id].dur, cuando = R.ctx.currentTime + 0.06;
    var g = ganancia(0, R.mus);
    g.gain.setTargetAtTime(1, cuando, 0.12);
    cur = { id: id, g: g, capas: [], fuentes: [], jefe: null };
    t.bufs.forEach(function (b, i) {
      var c = ganancia(i ? 0 : 1, g);
      cur.capas.push(c); cur.fuentes.push(fuente(b, t.ini, dur, cuando, c));
    });
    mezclar(0.02);
  }

  // Reparte calma, oleada y jefe. Las capas del acto nunca se frenan: al morir el jefe vuelven en su lugar.
  function mezclar(seg) {
    if (!cur || cur.capas.length < 2) return;
    var t = R.ctx.currentTime, j = temas.jefe, hayJefe = nivel >= 2 && j && j.lista;
    if (hayJefe && !cur.jefe) {
      cur.jefe = { g: ganancia(0, cur.g) };
      cur.jefe.f = fuente(j.bufs[0], j.ini, DATOS.musica.jefe.dur, t + 0.03, cur.jefe.g);
      cur.jefe.g.gain.setTargetAtTime(1, t, 0.08);
    } else if (!hayJefe && cur.jefe) {
      apagar(cur.jefe.g, [cur.jefe.f], 1.6);
      cur.jefe = null;
    }
    cur.capas[0].gain.setTargetAtTime(nivel === 0 ? 1 : 0, t, seg || 0.4);
    cur.capas[1].gain.setTargetAtTime(nivel > 0 && !hayJefe ? 1 : 0, t, seg || (hayJefe ? 0.2 : 0.4));
  }

  function idTema(nombre, acto) {
    if (nombre !== 'battle') return nombre;
    return DATOS.musica['acto' + ((acto || 0) + 1)] ? 'acto' + ((acto || 0) + 1) : 'acto1';
  }

  // ¿Se encarga este módulo de esa pista? No, si la descarga falló o viene lenta: ahí suena el sintetizador.
  R.puede = function (nombre, acto) {
    var id = idTema(nombre, acto), t;
    if (!R.on || !DATOS.musica[id]) return false;
    cargarTema(id);
    t = temas[id];
    return !t.falla && !t.tarde;
  };

  // Pista que tiene que sonar (null: ninguna) y en cuánto se va la anterior.
  R.pista = function (nombre, acto, seg) {
    var id = nombre ? idTema(nombre, acto) : null, k;
    if (!R.on) return;
    pedido = id;
    if (cur && cur.id !== id) {
      if (cur.jefe) cur.fuentes.push(cur.jefe.f);
      apagar(cur.g, cur.fuentes, seg);
      cur = null;
    }
    if (!id || cur || !temas[id] || !temas[id].lista) return;
    for (k in temas) if (k !== id && !(k === 'jefe' && id !== 'menu')) delete temas[k];      // libera la memoria de las otras pantallas
    arrancar(id);
    if (id !== 'menu') cargarTema('jefe');
  };

  R.intensidad = function (v) {
    if (!R.on) return;
    var falta = v >= 2 && cur && cur.id !== 'menu' && !cur.jefe;       // el jefe ya está y su tema todavía no suena
    if (falta) cargarTema('jefe');
    if (v === nivel && !(falta && temas.jefe.lista)) return;
    nivel = v;
    mezclar();
  };

  // Para las pruebas
  R.estado = function () {
    return {
      pedido: pedido, suena: cur && cur.id, jefe: !!(cur && cur.jefe), nivel: nivel, temas: Object.keys(temas),
      capas: cur ? cur.capas.map(function (c) { return c.gain.value; }) : [], efectos: Object.keys(efectos).length
    };
  };
})();
