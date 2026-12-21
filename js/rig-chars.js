/* ============================================================
 * rig-chars.js — lo propio de cada personaje ilustrado (docs/ESTILO.md, sección 5).
 * Se edita a mano. El motor que lo usa es rig.js; los recortes y pivotes salen de
 * rig-data.js (generado): los largos de brazos y piernas se miden de esos pivotes.
 *
 *   arma   piece: nombre de la pieza (vista side) · trail: radios de la estela del golpe
 *   off    opcional, lo que lleva la mano libre: piece (asta, vista side), top (u del puño a la
 *          punta), cloth [ancho, alto] y colors (3 franjas). Las poses suman un 6.º valor:
 *          el ángulo del asta
 *   grip   u desde la muñeca (pivote de la mano) hasta el centro del puño
 *   keys   puntos clave de las poses: [puño x, puño y, ángulo del arma, puño libre x, y]
 *          x + hacia adelante (o el lado del arma), y negativa hacia arriba, desde los pies.
 *          Ángulo en grados: 0 adelante, -90 arriba, 90 abajo.
 * ============================================================ */
(function () {
  'use strict';
  window.TD.RIG_CHARS = {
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
})();
