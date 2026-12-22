/* ============================================================
 * rig-chars.js — lo propio de cada personaje ilustrado (docs/ESTILO.md, sección 5).
 * Se edita a mano. El motor que lo usa es rig.js; los recortes y pivotes salen de
 * rig-data.js (generado): los largos de brazos y piernas se miden de esos pivotes.
 *
 *   arma   piece: nombre de la pieza (vista side) · trail: radios de la estela del golpe
 *   off    opcional, lo que lleva la mano libre: piece (asta, vista side), top (u del puño a la
 *          punta), cloth [ancho, alto] y colors (3 franjas). Las poses suman un 6.º valor:
 *          el ángulo del asta
 *   horse  solo jinetes: stride (u por ciclo de galope), seat (altura de la montura, negativa)
 *          y rider (escala del jinete). weapon.flag = banderola, como `off`; sin trail, estocada
 *   sheet  opcional: usa las piezas de otro personaje
 *   swap   opcional: { pieza: [mejoras] } que reemplazan la pieza base en vez de apoyarse encima
 *   ram    opcional, baquetear: x, y (puño) y push (u de vaivén). weapon.trail: false = sin estela
 *   twoHand  la otra mano también agarra el arma (fusil): casi no se mece al caminar
 *   gun    arma de fuego que apunta (solo de perfil): x, y (culata al hombro, eje del giro), len
 *          (u del eje a la boca), grip y fore (u del eje a cada mano) y load (puño que sostiene el
 *          fusil al recargar, por vista). x+len debe coincidir con muzzle() de towers.js
 *   weapon.reach  hasta dónde llegan las rayas de estocada (u desde el puño)
 *   box       caja del cuadro en caché (`lote`), en u, si no alcanza la común (rig.js)
 *   grip   u desde la muñeca (pivote de la mano) hasta el centro del puño
 *   keys   puntos clave de las poses: [puño x, puño y, ángulo del arma, puño libre x, y]
 *          x + hacia adelante (o el lado del arma), y negativa hacia arriba, desde los pies.
 *          Ángulo en grados: 0 adelante, -90 arriba, 90 abajo.
 * ============================================================ */
(function () {
  'use strict';
  window.TD.RIG_CHARS = {
    guemes: {
      weapon: { piece: 'lanza', trail: null, flag: { top: 29, cloth: [15, 9], colors: ['#f6f2e4', '#d43a4a', '#b3142a'], point: true } },
      horse: { stride: 34, seat: -27, rider: 0.9 },
      grip: 2.2,
      keys: {
        side: {
          idle: [7.5, -16, -76, 8, -14], walk: [8.5, -16.5, -58, 8.5, -14], guard: [8, -16.5, -16, 8, -14],
          raise: [-4, -20, -9, 8.5, -15], hit: [11, -19, 2, 8, -14], follow: [10, -17.5, 7, 8, -14],
          up: [3, -32.5, -84, 8, -14], point: [11, -22, -12, 8, -14], cheerB: [8, -15], limp: [5, -12.5, 24, 6, -12],
          down: [9, -27, -40, 9, -25]
        },
        front: {
          idle: [11.5, -16, -87, 5, -13], walk: [11.5, -16.5, -80, 5, -13], guard: [12, -17, -64, 5, -13],
          raise: [11, -24, -72, 5, -13], hit: [12, -14, 55, 5, -13], follow: [12, -13, 62, 5, -13],
          up: [10, -33, -88, 5, -13], point: [12, -28, -58, 5, -13], cheerB: [5, -14], limp: [9.5, -11, 40, 5, -12],
          down: [13, -27, -40, 13, -25]
        }
      }
    },
    belgrano: {
      weapon: { piece: 'sable', trail: [23, 14] },
      off: { piece: 'asta', top: 47, cloth: [20, 14], colors: ['#74acdf', '#f6f2e4', '#74acdf'] },
      grip: 2.2,
      keys: {
        side: {
          idle: [8, -14.2, -56, -8, -15, -96], walk: [7.6, -14.8, -50, -8, -16, -104], guard: [8.4, -16.6, -42, -9, -16, -100],
          raise: [-3.6, -32.6, -152, -7.5, -18, -88], hit: [10.2, -18, 6, -10, -17, -110], follow: [8.4, -12.6, 40, -9.5, -16, -108],
          up: [-5, -32.6, -88, -8, -27, -92], point: [10.8, -21.5, -4, -7.5, -29, -84], cheerB: [-8, -28, -90], limp: [3.2, -10.6, 22, -7, -11, -126],
          down: [-5.5, -32, -150, 9, -25, -55]
        },
        front: {
          idle: [9.2, -13, -58, 12.5, -15, -90], walk: [9.2, -13.8, -56, 12.5, -15.5, -90], guard: [10, -15.8, -50, 13, -16, -88],
          raise: [8.6, -32.6, -112, 12.5, -16, -90], hit: [11, -13.4, 28, 13, -17, -84], follow: [4.4, -11.2, 98, 13, -16, -84],
          up: [9.4, -32.8, -84, 13, -26, -90], point: [12.4, -30, -62, 13.5, -29, -86], cheerB: [13, -28, -90], limp: [7.4, -9.8, 38, 11, -10.5, -68],
          down: [14, -28, -20, 13, -26, -55]
        }
      }
    },
    // Patricios (Acto I): fusil con bayoneta a dos manos
    patricio: {
      weapon: { piece: 'fusil', trail: null, reach: 27 },
      twoHand: true,
      grip: 2.2,
      keys: {
        side: {
          idle: [9.6, -15.5, -87, -1.5, -11], walk: [7.5, -15, -52, 12, -19], guard: [4.5, -16, -10, 12.5, -18],
          raise: [-4, -18.5, -5, 6, -19], hit: [11, -18, 0, 13.5, -19.5], follow: [9, -16.5, 8, 13, -18],
          up: [4, -33, -82, -5, -27], point: [10, -23, -16, 12.5, -24], cheerB: [-7, -28], limp: [5, -12, 36, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11, -15, -90, 8, -10.6], walk: [11, -15.5, -94, 8, -11], guard: [9.5, -12.5, -148, -3, -18],
          raise: [11, -17, -122, 0, -23], hit: [7, -15, 108, 2, -18], follow: [8, -14, 102, 1, -17],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 2, -24], cheerB: [10, -30], limp: [8, -10, 46, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    // Granaderos a pie: sable corvo (las poses de San Martín)
    granadero: {
      weapon: { piece: 'sable', trail: [23, 14] },
      grip: 2.2,
      keys: {
        side: {
          idle: [8, -14.2, -56, 2.2, -10.4], walk: [7.6, -14.8, -50, 3, -11.5], guard: [8.4, -16.6, -42, -5.5, -14.5],
          raise: [-3.6, -32.6, -152, 9, -16.5], hit: [10.2, -18, 6, -5.5, -17], follow: [8.4, -12.6, 40, -7, -15],
          up: [-5, -32.6, -88, 6.5, -15], point: [10.8, -21.5, -4, -6, -15.5], cheerB: [8.5, -29.5], limp: [3.2, -10.6, 22, 4.6, -10.8],
          down: [-5.5, -32, -150, 11, -28]
        },
        front: {
          idle: [9.2, -13, -58, 7.6, -10.4], walk: [9.2, -13.8, -56, 7.8, -11.2], guard: [10, -15.8, -50, 11.2, -14],
          raise: [8.6, -32.6, -112, 11, -13], hit: [11, -13.4, 28, 12, -16.5], follow: [4.4, -11.2, 98, 12.4, -17],
          up: [9.4, -32.8, -84, 11.4, -14.5], point: [12.4, -30, -62, 12, -15], cheerB: [10.6, -31.6], limp: [7.4, -9.8, 38, 7.2, -9.8],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    // Granadero a caballo: solo para la carga. Usa la hoja del de a pie
    granaderoCab: {
      sheet: 'granadero',
      weapon: { piece: 'sable', trail: [23, 14] },
      horse: { stride: 34, seat: -27, rider: 0.9 },
      grip: 2.2,
      keys: {
        side: {
          idle: [7.5, -16, -70, 8, -14], walk: [9, -24, -30, 8.5, -14], guard: [9, -24, -20, 8, -14],
          raise: [-3, -31, -140, 8.5, -15], hit: [11, -18, 10, 8, -14], follow: [9, -14, 45, 8, -14],
          up: [3, -32.5, -84, 8, -14], point: [11, -23, -8, 8, -14], cheerB: [8, -15], limp: [5, -12.5, 30, 6, -12],
          down: [9, -27, -40, 9, -25]
        },
        front: {
          idle: [11.5, -16, -80, 5, -13], walk: [11.5, -24, -70, 5, -13], guard: [12, -22, -60, 5, -13],
          raise: [11, -31, -100, 5, -13], hit: [12, -14, 55, 5, -13], follow: [12, -13, 70, 5, -13],
          up: [10, -33, -88, 5, -13], point: [12, -28, -58, 5, -13], cheerB: [5, -14], limp: [9.5, -11, 40, 5, -12],
          down: [13, -27, -40, 13, -25]
        }
      }
    },
    // Gauchos de la torre de boleadoras: las boleadoras las dibuja rig.js (revolean)
    gaucho: {
      weapon: { bolas: true, trail: null },
      grip: 2.2,
      keys: {
        side: {
          idle: [9, -14, 0, -2, -11], walk: [8, -15, 0, 9, -16], guard: [9.5, -17, 0, 9, -15],
          raise: [10, -31, 0, 10, -18], hit: [9, -31, 0, -4, -16], follow: [11, -17, 0, -6, -15],
          up: [10, -31, 0, -5, -20], point: [10.8, -23, 0, -6, -15], cheerB: [-7, -28], limp: [5, -10.6, 0, 4.6, -10.8],
          down: [-5.5, -30, 0, 11, -28]
        },
        front: {
          idle: [10, -14, 0, 8, -10.6], walk: [10, -14.5, 0, 8, -11], guard: [11, -17, 0, 9, -15],
          raise: [13.5, -29, 0, 11, -15], hit: [9, -30, 0, 11, -17], follow: [11, -18, 0, 11, -16],
          up: [13.5, -30, 0, 11, -15], point: [12, -28, 0, 12, -15], cheerB: [13, -29], limp: [8, -10, 0, 7, -10],
          down: [14, -28, 0, 14, -27]
        }
      }
    },
    // Gaucho de a pie con lanza de tacuara (torre de emboscada). Usa la hoja del gaucho
    gauchoLanza: {
      sheet: 'gaucho',
      weapon: { piece: 'lanza', trail: null, reach: 38 },
      box: { x: -53, y: -82, w: 112, h: 114 },                     // la estocada llega lejos y abajo
      twoHand: true,
      grip: 2.2,
      keys: {
        side: {
          idle: [10, -15, -86, -2, -11], walk: [8, -15, -62, 11, -18], guard: [5, -16, -14, 12.5, -18],
          raise: [-5, -18.5, -8, 6, -19], hit: [12, -18, 2, 14, -19], follow: [10, -17, 6, 13, -18],
          up: [4, -33, -80, -5, -27], point: [10, -23, -14, 12.5, -24], cheerB: [-7, -28], limp: [5, -12, 36, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11.5, -15, -90, 8, -10.6], walk: [11.5, -15.5, -94, 8, -11], guard: [11, -15, -70, -3, -18],
          raise: [11, -22, -74, 0, -23], hit: [7, -15, 100, 2, -18], follow: [8, -14, 98, 1, -17],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 2, -24], cheerB: [10, -30], limp: [8, -10, 46, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    // Montonera y emboscada: gaucho a caballo con lanza. Las poses de Güemes
    gauchoCab: {
      sheet: 'gaucho',
      weapon: { piece: 'lanza', trail: null, reach: 38 },
      horse: { stride: 34, seat: -27, rider: 0.9 },
      box: { x: -50, y: -92, w: 100, h: 98 },                      // con `box`, el jinete también va en caché
      grip: 2.2,
      keys: null
    },
    // Tiradores de la torre: fusil largo. Apuntan, retroceden y recargan (rig.js)
    tirador: {
      weapon: { piece: 'fusil', trail: null, reach: 27 },
      gun: { x: -1.8, y: -18.6, len: 21, grip: 3, fore: 11.5, load: { side: [5.5, -10], front: [8.5, -9.6] } },
      twoHand: true,
      grip: 2.2,
      keys: {
        side: {
          idle: [11, -12, -70, -1.5, -11], walk: [7.5, -15, -52, 12, -19], guard: [4.5, -16, -10, 12.5, -18],
          raise: [-4, -18.5, -5, 6, -19], hit: [11, -18, 0, 13.5, -19.5], follow: [9, -16.5, 8, 13, -18],
          up: [4, -33, -82, -5, -27], point: [10, -23, -16, 12.5, -24], cheerB: [-7, -28], limp: [5, -12, 36, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11, -10.8, -90, 8, -10.6], walk: [11, -15.5, -94, 8, -11], guard: [9.5, -12.5, -148, -3, -18],
          raise: [11, -17, -122, 0, -23], hit: [7, -15, 108, 2, -18], follow: [8, -14, 102, 1, -17],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 2, -24], cheerB: [10, -30], limp: [8, -10, 46, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    sanmartin: {
      weapon: { piece: 'sable', trail: [23, 14] },
      grip: 2.2,
      keys: {
      side: {
        idle: [8, -14.2, -56, 2.2, -10.4], walk: [7.6, -14.8, -50, 3, -11.5], guard: [8.4, -16.6, -42, -5.5, -14.5],
        raise: [-3.6, -32.6, -152, 9, -16.5], hit: [10.2, -18, 6, -5.5, -17], follow: [8.4, -12.6, 40, -7, -15],
        up: [-5, -32.6, -88, 6.5, -15], point: [10.8, -21.5, -4, -6, -15.5], cheerB: [8.5, -29.5], limp: [3.2, -10.6, 22, 4.6, -10.8],
        down: [-5.5, -32, -150, 11, -28]
      },
      front: {
        idle: [9.2, -13, -58, 7.6, -10.4], walk: [9.2, -13.8, -56, 7.8, -11.2], guard: [10, -15.8, -50, 11.2, -14],
        raise: [8.6, -32.6, -112, 11, -13], hit: [11, -13.4, 28, 12, -16.5], follow: [4.4, -11.2, 98, 12.4, -17],
        up: [9.4, -32.8, -84, 11.4, -14.5], point: [12.4, -30, -62, 12, -15], cheerB: [10.6, -31.6], limp: [7.4, -9.8, 38, 7.2, -9.8],
        down: [14, -28, -20, 14, -27]
      }
      }
    }
  };

  /* ---------------- enemigos ----------------
   * `hunch` encorva el torso siempre (rad). `box` es la caja del cuadro en caché, medida: los
   * enemigos aparecen de a decenas y cuanto más ajustada, más cuadros entran. */
  var E = window.TD.RIG_CHARS;
  function copia(base, cambios) {
    var c = {}, k;
    for (k in base) c[k] = base[k];
    for (k in cambios) c[k] = cambios[k];
    return c;
  }
  // Fusileros que cargan a la bayoneta: las poses de los Patricios
  var FUSILERO = { weapon: { piece: 'fusil', trail: null, reach: 27 }, twoHand: true, grip: 2.2, keys: E.patricio.keys };
  function llevando(base, side, front) {                        // misma pelea, otra forma de marchar
    var k = { side: copia(base.side, side), front: copia(base.front, front || {}) };
    return k;
  }

  // Casaca roja: fusil al hombro y el otro brazo braceando, bien de desfile
  E.casaca = copia(FUSILERO, { twoHand: false, hombro: true, keys: llevando(E.patricio.keys,
    { idle: [8.4, -14, -132, -1.5, -11], walk: [8, -15, -137, 8, -14] },
    { idle: [10.6, -14, -92, 8, -10.6], walk: [10.6, -15.5, -96, 8, -11] }) });
  E.realista = copia(FUSILERO, {});                             // en porte, cruzado adelante
  E.frances = copia(FUSILERO, { keys: llevando(E.patricio.keys,
    { idle: [9.6, -15.5, -88, -1.5, -11], walk: [9, -16, -80, 10, -17] }) });
  E.pesado = copia(FUSILERO, {});
  E.pesadoBrit = E.pesado;
  E.pesadoFr = E.pesado;
  E.veterano = copia(FUSILERO, {});

  // Cazador: fusil largo, siempre adelante. x + len·cos cae en muzzle() (entities.js) una vez
  // achicado al 80 %: -2,25 · 0,8 = -1,8 y 26,25 · 0,8 = 21
  E.cazador = {
    weapon: { piece: 'fusil', trail: null, reach: 30 },
    gun: { x: -2.25, y: -23.25, len: 26.25, grip: 3.75, fore: 14.4, load: { side: [3.6, -10.5], front: [8.5, -10.5] } },
    twoHand: true, grip: 2.2,
    keys: llevando(E.tirador.keys,
      { idle: [3.5, -15.5, -20, 11, -18.5], walk: [3.5, -16, -16, 11, -18.5], guard: [4, -16, -8, 12.5, -18] },
      { idle: [9.5, -12.5, -146, -3, -18], walk: [9.5, -13, -146, -3, -18.5] })
  };

  // Explorador: agazapado, con el sable corto bajo
  E.explorador = {
    weapon: { piece: 'sable-corto', trail: [17, 10] }, hunch: 0.2, grip: 2.2,
    keys: llevando(E.sanmartin.keys,
      { idle: [8.6, -13, -12, 1, -11], walk: [9, -13.5, 4, 2, -12], guard: [9.6, -15, -20, -4, -13] },
      { idle: [10, -12, -30, 8, -11], walk: [10, -12.5, -24, 8, -11.5] })
  };

  // Infiltrado: la daga baja y por delante
  E.infiltrado = {
    weapon: { piece: 'daga', trail: [16, 9] }, hunch: 0.08, grip: 2.2,
    keys: llevando(E.sanmartin.keys,
      { idle: [8, -13.5, 18, -3, -12], walk: [8.6, -14, 30, -2, -12.5], guard: [9, -16, -8, -5, -13] },
      { idle: [10, -12.5, 60, 9, -11], walk: [10, -13, 66, 9, -11.5] })
  };

  // Cirujano: pega a maletinazos (ángulo 90 = colgando de la manija)
  E.cirujano = {
    weapon: { piece: 'maletin', trail: false }, grip: 2.2,
    keys: {
      side: {
        idle: [7, -13.5, 90, -1.5, -11], walk: [7, -14, 82, 3, -11.5], guard: [9, -16, 66, -4, -14],
        raise: [-3, -30, -105, 8, -17], hit: [11, -18, -4, -4, -16], follow: [9, -14, 56, -6, -15],
        up: [4, -32, -90, -5, -27], point: [11, -23, -6, -6, -15], cheerB: [-7, -28], limp: [5, -12, 90, -5, -11],
        down: [-7, -27, -150, 10, -25]
      },
      front: {
        idle: [11, -13, 90, -8, -10.6], walk: [11, -13.5, 90, -8, -11], guard: [11.5, -16, 70, -9, -14],
        raise: [10, -31, -96, 9, -14], hit: [8, -15, 20, 9, -15], follow: [9, -13, 70, 9, -14],
        up: [10, -32, -90, 10, -27], point: [11, -27, -50, 10, -14], cheerB: [10, -30], limp: [9, -11, 90, 7, -10],
        down: [14, -27, -30, 14, -27]
      }
    }
  };
  // sin "-" en los puños libres de frente: ya se espejan solos
  ['idle', 'walk', 'guard'].forEach(function (n) { E.cirujano.keys.front[n][3] = Math.abs(E.cirujano.keys.front[n][3]); });

  // Caballería ligera: las poses del granadero montado
  E.caballeria = {
    weapon: { piece: 'sable', trail: [23, 14] },
    horse: { stride: 34, seat: -27, rider: 0.9 },
    grip: 2.2,
    keys: E.granaderoCab.keys
  };

  /* Jefes montados: el mismo dibujo (jefe.svg) teñido por jefe. `oficial` suma charreteras y la
   * capa de los mayores también a caballo. `pistol`: con la que tiran a las torres en la última
   * fase. x, y = hombro y `reach` = hasta la boca, en u del jinete ya puesto en la montura: la
   * boca cae en muzzle() (entities.js). `len` = del puño a la boca. */
  ['jefe1', 'jefe2', 'jefe3', 'jefe4', 'jefe5', 'jefe6', 'jefe7', 'jefe8', 'jefe10'].forEach(function (id) {
    E[id] = {
      weapon: { piece: 'sable', trail: [23, 14] },
      horse: { stride: 34, seat: -27, rider: 0.9 },
      pistol: { piece: 'pistola', x: 2.2, y: -26.5, reach: 20.8, len: 13 },
      oficial: true, grip: 2.2,
      keys: E.granaderoCab.keys
    };
  });

  // Caja del cuadro de cada uno (u): medida sobre todas las poses y vistas, con 5 u de aire. La usa
  // el caché de la tropa en masa (rig.js) como límite: lo que se pasa, se corta. El aire no cuesta
  // memoria (cada cuadro se guarda recortado); si cambia un arma o una pose, hay que volver a medir.
  var CAJAS = {
    casaca: [-50, -79, 106, 108], realista: [-44, -73, 94, 96], frances: [-44, -73, 94, 96],
    explorador: [-40, -61, 83, 80], caballeria: [-47, -85, 95, 93], pesado: [-44, -73, 94, 96],
    cazador: [-47, -76, 98, 100], cirujano: [-41, -60, 79, 72], infiltrado: [-37, -61, 77, 77],
    veterano: [-44, -77, 94, 100]
  };
  Object.keys(CAJAS).forEach(function (n) { var c = CAJAS[n]; E[n].box = { x: c[0], y: c[1], w: c[2], h: c[3] }; });

  window.TD.RIG_CHARS.tiradorAzul = window.TD.RIG_CHARS.tirador;      // Acto I: mismo tirador, otra casaca
  var C = window.TD.RIG_CHARS;
  C.gauchoCab.keys = C.guemes.keys;
  // Acto I: los mismos gauchos con otra hoja (azul y rojo en vez de celeste y blanco)
  ['gaucho', 'gauchoLanza', 'gauchoCab'].forEach(function (n) {
    var a = {}, k;
    for (k in C[n]) a[k] = C[n][k];
    a.sheet = 'gauchoAzul';
    C[n + 'Azul'] = a;
  });

  /* Artilleros de la torre: un mismo dibujo y cuatro puestos, según la herramienta. `Rojo` es el
   * del Acto I. El bicornio, el pañuelo y la capucha reemplazan al gorro. */
  var SWAP = { sombrero: ['r2', 'f2'] };                              // f3 se apoya sobre el pañuelo
  var PUESTOS = {
    // botafuego: en `raise` lo levanta y en `hit` arrima la mecha al fogón del cañón
    '': {
      weapon: { piece: 'botafuego', trail: false },
      keys: {
        side: {
          idle: [9.6, -15, -84, -1.5, -11], walk: [8, -15, -70, 6, -18], guard: [8, -18, -38, -3, -13],
          raise: [1, -27, -62, -4, -14], hit: [9, -22, 6, -5, -14], follow: [5, -24, -40, -6, -17],
          up: [4, -33, -82, -5, -27], point: [10, -23, -12, -4, -14], cheerB: [-7, -28], limp: [5, -12, 30, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11, -15, -88, 8, -10.6], walk: [11, -15.5, -90, 8, -11], guard: [11, -18, -70, 8, -11],
          raise: [10, -28, -88, 8, -12], hit: [9, -18, 60, 8, -12], follow: [11, -22, -60, 9, -13],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 8, -12], cheerB: [10, -30], limp: [8, -10, 46, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    Atacador: {
      weapon: { piece: 'atacador', trail: false },
      ram: { x: 6, y: -20, push: 3.6 },
      keys: {
        side: {
          idle: [9.6, -16, -90, -1.5, -11], walk: [8, -16, -76, 6, -18], guard: [8, -18, -40, 1, -17],
          raise: [6, -20, -55, 0, -18], hit: [6, -20, -55, 0, -18], follow: [6, -20, -62, 0, -17],
          up: [3, -33, -86, -5, -27], point: [10, -23, -14, 2, -18], cheerB: [-7, -28], limp: [5, -12, 40, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11, -16, -90, 8, -10.6], walk: [11, -16.5, -92, 8, -11], guard: [11, -18, -76, 2, -17],
          raise: [11, -20, -80, 2, -18], hit: [11, -20, -80, 2, -18], follow: [11, -19, -84, 2, -18],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 2, -20], cheerB: [10, -30], limp: [8, -10, 46, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    },
    // bala abrazada contra la panza
    Bala: {
      weapon: { piece: 'bala', trail: false }, twoHand: true, overHand: true,
      ram: { x: 8, y: -17, push: 2.2, level: true },
      keys: {
        side: {
          idle: [8, -15.5, 90, 4.5, -13], walk: [8, -15.5, 90, 4.5, -13], guard: [8.5, -17, 90, 5, -14.5],
          raise: [8.5, -18, 90, 5, -15.5], hit: [9, -18, 90, 5.5, -15.5], follow: [9, -17, 90, 5.5, -14.5],
          up: [4, -33, 90, -1, -31], point: [10, -23, 90, 6, -20], cheerB: [-7, -28], limp: [6, -11, 90, -2, -10],
          down: [-7, -28, 90, 10, -25]
        },
        front: {
          idle: [3, -13.5, 90, 2.5, -12.5], walk: [3, -14, 90, 2.5, -13], guard: [3, -15, 90, 2.5, -14],
          raise: [3, -16, 90, 2.5, -15], hit: [3, -16, 90, 2.5, -15], follow: [3, -15, 90, 2.5, -14],
          up: [6, -33, 90, 4, -31], point: [8, -24, 90, 2, -20], cheerB: [10, -30], limp: [6, -10, 90, 5, -10],
          down: [14, -28, 90, 14, -27]
        }
      }
    },
    // tenaza con la bala al rojo, lejos del cuerpo
    Tenaza: {
      weapon: { piece: 'tenaza', trail: false },
      ram: { x: 8, y: -18, push: 2.4, level: true, down: 0.5 },
      keys: {
        side: {
          idle: [10, -18, 40, -1.5, -11], walk: [10, -18, 40, 6, -18], guard: [10, -19, 30, 3, -15],
          raise: [8, -21, 10, 2, -16], hit: [11, -18, 40, 3, -15], follow: [10, -19, 35, 3, -15],
          up: [4, -33, -82, -5, -27], point: [11, -23, -8, 2, -18], cheerB: [-7, -28], limp: [5, -12, 70, -5, -11],
          down: [-7, -28, -150, 10, -25]
        },
        front: {
          idle: [11, -17, 82, 8, -10.6], walk: [11, -17.5, 82, 8, -11], guard: [11, -19, 70, 8, -11],
          raise: [11, -22, 50, 8, -12], hit: [11, -18, 80, 8, -12], follow: [11, -19, 76, 8, -12],
          up: [9, -33, -88, 10, -28], point: [10, -27, -66, 8, -12], cheerB: [10, -30], limp: [8, -10, 80, 7, -10],
          down: [14, -28, -20, 14, -27]
        }
      }
    }
  };
  Object.keys(PUESTOS).forEach(function (rol) {
    ['', 'Rojo'].forEach(function (acto) {
      var c = { sheet: 'artillero' + acto, swap: SWAP, grip: 2.2 }, k;
      for (k in PUESTOS[rol]) c[k] = PUESTOS[rol][k];
      window.TD.RIG_CHARS['artillero' + rol + acto] = c;
    });
  });
})();
