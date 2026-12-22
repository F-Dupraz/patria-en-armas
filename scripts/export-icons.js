/* Arma los íconos de la aplicación (docs/ESTILO.md, «Logo e íconos»). Una sola idea, la bandera,
 * dos sables corvos cruzados y el Sol de Mayo, y de ahí salen todos:
 *
 *   icons/icon.svg                pestaña del navegador (con marco)
 *   icons/icon-192.png, -512.png  instalación (con marco)
 *   icons/icon-maskable-512.png   Android lo recorta: sin marco y con el emblema en la zona segura
 *   icons/apple-touch-icon.png    iOS redondea solo: sin marco, 180 px
 *
 * Herramienta de desarrollo, como export-art.js:
 *   npm install --no-save @resvg/resvg-js@2.6.2 && node scripts/export-icons.js */
'use strict';
const fs = require('fs');
const path = require('path');

let Resvg;
try { Resvg = require(process.env.RESVG || '@resvg/resvg-js').Resvg; }
catch (e) {
  console.error('ERROR: falta resvg. Instalalo con: npm install --no-save @resvg/resvg-js@2.6.2');
  process.exit(1);
}

const SALIDA = path.resolve(__dirname, '..', 'icons');

// Paleta de la guía: [luz, base, sombra]
const INK = '#2a1a10';
const CELESTE = ['#9cc6ea', '#74acdf', '#5285b8'];
const PANO = ['#f6f2e4', '#f1ecdc', '#cfc6ad'];
const ACERO = ['#f2f2f6', '#d9d9de', '#9a9a9e'];
const ORO = ['#f7dc8a', '#e0ae32', '#8a6412'];
const MADERA = ['#8a6238', '#6b4a2b', '#4a3320'];

const n = v => +v.toFixed(2);
const trazo = (w, color) => `fill="none" stroke="${color || INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const lleno = (color, w) => `fill="${color}"` + (w ? ` stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : '');

// Bandera: tres franjas ondeadas, con un pliegue de luz y otro de sombra de borde duro
function bandera() {
  const onda = (y) => `C 90 ${y - 14} 170 ${y - 14} 256 ${y} S 422 ${y + 14} 512 ${y}`;
  const franja = (y0, y1, color) => `<path d="M0 ${y0} ${onda(y0)} L512 ${y1} C422 ${y1 + 14} 342 ${y1 + 14} 256 ${y1} S90 ${y1 - 14} 0 ${y1} Z" fill="${color}"/>`;
  const filo = (y) => `<path d="M0 ${y} ${onda(y)}" ${trazo(7)}/>`;
  const zonas = [[-30, 164, CELESTE], [164, 348, PANO], [348, 542, CELESTE]];
  return zonas.map(([a, b, t], i) =>
    `<clipPath id="f${i}">${franja(a, b, '#fff')}</clipPath>${franja(a, b, t[1])}` +
    `<g clip-path="url(#f${i})"><path d="M0 0 H150 C118 170 170 340 112 512 H0 Z" fill="${t[0]}"/>` +
    `<path d="M430 0 C398 170 452 340 396 512 H512 V0 Z" fill="${t[2]}"/></g>`
  ).join('') + filo(164) + filo(348);
}

// El mismo sable corvo de TD.Skin.corvo (js/skin.js), en sus unidades
function sable() {
  const hoja = 'M-2.8 6 Q-6.5 -11 6 -25 Q2.4 -10 2.8 6 Z';
  return `<path d="${hoja}" ${lleno(ACERO[1])}/>` +
    `<path d="M2.8 6 Q2.4 -10 6 -25 Q0 -10 0.4 6 Z" ${lleno(ACERO[2])}/>` +
    `<path d="M-1.4 3 Q-3.4 -10 2.4 -19" ${trazo(0.9, ACERO[0])}/>` +
    `<path d="${hoja}" ${trazo(1.1)}/>` +
    `<rect x="-2.2" y="7" width="4.4" height="10" rx="1.5" ${lleno(MADERA[1])}/>` +
    `<rect x="-1.6" y="8" width="1.3" height="8" ${lleno(MADERA[0])}/>` +
    `<rect x="-2.2" y="7" width="4.4" height="10" rx="1.5" ${trazo(1)}/>` +
    `<path d="M-5.5 8 Q-10 16 -1.5 18.6" ${trazo(3.8)}/><path d="M-5.5 8 Q-10 16 -1.5 18.6" ${trazo(1.8, ORO[1])}/>` +
    `<rect x="-7" y="5" width="14" height="3.6" rx="1.6" ${lleno(ORO[1], 1)}/>` +
    `<circle cx="0" cy="19" r="2.8" ${lleno(ORO[1], 1)}/><circle cx="-0.8" cy="18.2" r="1" ${lleno(ORO[0])}/>`;
}

// Sol de Mayo como TD.Skin.sun: ocho rayos rectos y ocho flamígeros, disco en tres tonos, sin cara
function sol(r) {
  let rayos = '';
  for (let i = 0; i < 16; i++) {
    const d = i % 2 === 0
      ? `M${n(-r * 0.2)} ${n(-r * 0.9)} L0 ${n(-r * 1.75)} L${n(r * 0.2)} ${n(-r * 0.9)} Z`
      : `M${n(-r * 0.16)} ${n(-r * 0.9)} Q${n(r * 0.3)} ${n(-r * 1.2)} ${n(-r * 0.05)} ${n(-r * 1.42)} Q${n(r * 0.45)} ${n(-r * 1.3)} ${n(r * 0.16)} ${n(-r * 0.9)} Z`;
    rayos += `<path transform="rotate(${(i + 1) * 22.5})" d="${d}" ${lleno(i % 2 === 0 ? ORO[1] : ORO[0], 6)}/>`;
  }
  return rayos +
    `<circle r="${r}" ${lleno(ORO[2])}/>` +
    `<circle cx="${n(-r * 0.08)}" cy="${n(-r * 0.08)}" r="${n(r * 0.88)}" ${lleno(ORO[1])}/>` +
    `<circle cx="${n(-r * 0.34)}" cy="${n(-r * 0.4)}" r="${n(r * 0.24)}" ${lleno(ORO[0])}/>` +
    `<circle r="${r}" ${trazo(8)}/>`;
}

// Sables cruzados y sol, centrados en (0, 0)
function emblema() {
  const cruzado = (ang, espejo) => `<g transform="rotate(${ang})${espejo ? ' scale(-1 1)' : ''} scale(9) translate(0 3)">${sable()}</g>`;
  return cruzado(-45, true) + cruzado(45, false) + sol(70);
}

// Marco de madera con remaches de bronce, como los paneles del juego
function marco() {
  const remache = (x, y) => `<circle cx="${x}" cy="${y}" r="13" ${lleno(ORO[2])}/><circle cx="${x - 2.3}" cy="${y - 2.3}" r="10" ${lleno(ORO[1])}/>` +
    `<circle cx="${x - 4}" cy="${y - 4}" r="4" ${lleno(ORO[0])}/><circle cx="${x}" cy="${y}" r="13" ${trazo(4)}/>`;
  const aro = (m, w, color) => `<rect x="${m}" y="${m}" width="${512 - 2 * m}" height="${512 - 2 * m}" rx="${112 - m}" ${trazo(w, color)}/>`;
  return `<clipPath id="arriba"><path d="M0 0 H512 L0 512 Z"/></clipPath><clipPath id="abajo"><path d="M512 0 V512 H0 Z"/></clipPath>` +
    aro(22, 36, MADERA[1]) +
    `<g clip-path="url(#arriba)">${aro(13, 14, MADERA[0])}</g><g clip-path="url(#abajo)">${aro(30, 16, MADERA[2])}</g>` +
    aro(5, 10) + aro(41, 8) +
    remache(54, 54) + remache(458, 54) + remache(54, 458) + remache(458, 458);
}

// conMarco: esquinas redondeadas y marco. escala: tamaño del emblema respecto del lienzo
function svg(conMarco, escala) {
  const dentro = bandera() + `<g transform="translate(256 256) scale(${escala})">${emblema()}</g>`;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n' +
    '<!-- Generado por scripts/export-icons.js: no editar a mano -->\n<title>Patria en Armas</title>\n' +
    (conMarco ? `<clipPath id="recorte"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#recorte)">${dentro}</g>${marco()}` : dentro) +
    '\n</svg>\n';
}

function png(nombre, fuente, lado) {
  fs.writeFileSync(path.join(SALIDA, nombre), new Resvg(fuente, { fitTo: { mode: 'width', value: lado } }).render().asPng());
}

const conMarco = svg(true, 1);
const sinMarco = svg(false, 1);
fs.writeFileSync(path.join(SALIDA, 'icon.svg'), conMarco);
png('icon-192.png', conMarco, 192);
png('icon-512.png', conMarco, 512);
// zona segura de Android: un círculo del 80 % del lienzo
png('icon-maskable-512.png', svg(false, 0.86), 512);
png('apple-touch-icon.png', sinMarco, 180);
console.log('OK: íconos en icons/');
