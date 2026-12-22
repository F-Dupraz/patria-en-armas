/* Convierte art-src/<personaje>.svg en lo que usa el juego (ver docs/ESTILO.md, sección 5):
 *
 *   img/<personaje>.png           hoja de piezas para la batalla
 *   img/<personaje>-retrato.png   la misma hoja, más grande, para menús (solo héroes)
 *   js/rig-data.js                recortes y pivotes (TD.RIG)
 *
 * Es una herramienta de desarrollo: el juego no la necesita. Usa resvg, que no se guarda en
 * el repo:  npm install --no-save @resvg/resvg-js@2.6.2 && node scripts/export-art.js
 * (RESVG=/ruta/al/paquete si está instalado en otra carpeta). */
'use strict';
const fs = require('fs');
const path = require('path');

let Resvg;
try { Resvg = require(process.env.RESVG || '@resvg/resvg-js').Resvg; }
catch (e) {
  console.error('ERROR: falta resvg. Instalalo con: npm install --no-save @resvg/resvg-js@2.6.2');
  process.exit(1);
}

const RAIZ = path.resolve(__dirname, '..');
const FUENTES = path.join(RAIZ, 'art-src'), IMG = path.join(RAIZ, 'img');

// Píxeles por unidad de cada hoja (3 × la escala `s` del personaje; el retrato, 6).
const PERSONAJES = {
  sanmartin: { ppu: 4.05, retrato: 6 },
  belgrano: { ppu: 3.9, retrato: 6 },
  guemes: { ppu: 3.75, retrato: 6 },
  patricio: { ppu: 3.36 },
  granadero: { ppu: 3.36 },
  tirador: { ppu: 3.36 },
  // el mismo dibujo con la casaca del Acto I: azul con vivos rojos y pompón rojo
  tiradorAzul: {
    ppu: 3.36, de: 'tirador',
    tinte: '.cas1{fill:#35569b}.cas2{fill:#1f3a6e}.cas3{fill:#152850}.viv1{fill:#e85a4f}.viv2{fill:#cf2b2b}.viv3{fill:#991c22}' +
      '.sviv{stroke:#cf2b2b}.scas{stroke:#152850}.pom1{fill:#e85a4f}.pom2{fill:#cf2b2b}'
  },
  gaucho: { ppu: 3.36 },
  // los mismos gauchos con los colores del Acto I: azul con vivo rojo en vez de celeste y blanco
  gauchoAzul: {
    ppu: 3.36, de: 'gaucho',
    tinte: '.pa1{fill:#35569b}.pa2{fill:#1f3a6e}.pa3{fill:#152850}.vi1{fill:#e85a4f}.vi2{fill:#cf2b2b}.vi3{fill:#991c22}' +
      '.svi{stroke:#cf2b2b}'
  },
  artillero: { ppu: 3.36 },
  // Acto I: vivos, borla y escarapela en rojo
  artilleroRojo: {
    ppu: 3.36, de: 'artillero',
    tinte: '.viv1{fill:#e85a4f}.viv2{fill:#cf2b2b}.viv3{fill:#991c22}.sviv{stroke:#cf2b2b}.pom1{fill:#e85a4f}.pom2{fill:#cf2b2b}.spom{stroke:#cf2b2b}'
  },
  // enemigos: 3 px por u de su escala `s`
  casaca: { ppu: 3 },
  realista: { ppu: 3 },
  frances: { ppu: 3 },
  explorador: { ppu: 2.7 },
  caballeria: { ppu: 3 },
  pesado: { ppu: 3.9 },
  // los mismos pesados con las casacas británica (vivos blancos) y de la marina francesa (vivos rojos)
  pesadoBrit: {
    ppu: 3.9, de: 'pesado',
    tinte: '.c1{fill:#d4453d}.c2{fill:#b8201f}.c3{fill:#861618}.v1{fill:#f6f2e4}.v2{fill:#f1ecdc}.v3{fill:#cfc6ad}' +
      '.p1{fill:#f6f2e4}.p2{fill:#f1ecdc}.p3{fill:#cfc6ad}.e1{fill:#f6f2e4}.e2{fill:#f1ecdc}.e3{fill:#cfc6ad}' +
      '.sv{stroke:#f1ecdc}.sc{stroke:#861618}.se{stroke:#f1ecdc}'
  },
  pesadoFr: {
    ppu: 3.9, de: 'pesado',
    tinte: '.c1{fill:#35539c}.c2{fill:#1f3878}.c3{fill:#142653}.v1{fill:#e85a4f}.v2{fill:#cf2b2b}.v3{fill:#991c22}' +
      '.p1{fill:#f6f2e4}.p2{fill:#f1ecdc}.p3{fill:#cfc6ad}.sv{stroke:#cf2b2b}.sc{stroke:#142653}'
  },
  cazador: { ppu: 3 },
  cirujano: { ppu: 3.6 },
  infiltrado: { ppu: 3.45 },
  veterano: { ppu: 4.35 }
};
// Jefes montados (s 1,7): un solo dibujo (jefe.svg) con uniforme, penacho y pelaje propios
const tonos = (c, t) => t.map((col, i) => '.' + c + (i + 1) + '{fill:' + col + '}').join('');
const ROJO = ['#e85a4f', '#cf2b2b', '#991c22'], PUNZO = ['#d43a4a', '#b3142a', '#800d20'],
  OSCURO = ['#a32233', '#7d0e1c', '#560914'], FRANCES = ['#4569bd', '#2b4a9a', '#1d3370'];
const ORO = ['#f7dc8a', '#e0ae32', '#8a6412'], BLANCO = ['#f6f2e4', '#f1ecdc', '#cfc6ad'];
const ZAINO = ['#6b4a2b', '#4a3320', '#2a1c12'], TORDO = ['#f6f2e4', '#f1ecdc', '#cfc6ad'],
  MORO = ['#4a3626', '#2a1c12', '#1a1008'], PARDO = ['#96845a', '#7a6a45', '#574b30'];
function jefe(casaca, vivos, penacho, caballo) {
  return {
    ppu: 5.1, de: 'jefe',
    tinte: tonos('c', casaca) + tonos('v', vivos) + tonos('e', vivos) + tonos('pl', penacho) + tonos('h', caballo) +
      '.sv,.se,.st{stroke:' + vivos[1] + '}.sc{stroke:' + casaca[2] + '}'
  };
}
Object.assign(PERSONAJES, {
  jefe1: jefe(ROJO, BLANCO, BLANCO, ZAINO),
  jefe2: jefe(ROJO, ORO, BLANCO, ZAINO),
  jefe3: jefe(ROJO, ORO, BLANCO, TORDO),
  jefe4: jefe(PUNZO, ORO, ORO, ZAINO),
  jefe5: jefe(PUNZO, BLANCO, ORO, MORO),
  jefe6: jefe(OSCURO, ORO, BLANCO, PARDO),
  jefe7: jefe(PUNZO, ORO, BLANCO, ZAINO),
  jefe8: jefe(PUNZO, ORO, BLANCO, TORDO),
  jefe10: jefe(FRANCES, ORO, ROJO, ZAINO)
});
const VISTAS = ['side', 'front', 'back'];
const ANCHO = 104;        // ancho de la hoja, en u
const AIRE = 0.5;         // margen de cada recorte, en u

// Devuelve el texto completo del <g id="..."> pedido (cuenta los <g> anidados).
function grupo(svg, desde) {
  const re = /<g\b[^>]*?(\/?)>|<\/g>/g;
  re.lastIndex = desde;
  let n = 0, m;
  while ((m = re.exec(svg))) {
    if (m[0] === '</g>') n--; else if (m[1] !== '/') n++;
    if (n === 0) return svg.slice(desde, re.lastIndex);
  }
  throw new Error('grupo sin cerrar');
}

function piezas(svg, nombre) {
  const out = [];
  for (const v of VISTAS) {
    const re = new RegExp('<g id="' + v + '-([\\w-]+)"[^>]*>', 'g');
    let m;
    while ((m = re.exec(svg))) {
      const id = v + '-' + m[1], g = grupo(svg, m.index);
      const c = g.match(new RegExp('<circle id="pivot-' + id + '"[^>]*?cx="([-.\\d]+)" cy="([-.\\d]+)"'));
      if (!c) throw new Error(nombre + ': la pieza ' + id + ' no declara su pivote (pivot-' + id + ')');
      out.push({ v: v, k: m[1], g: g, px: +c[1], py: +c[2] });
    }
  }
  if (!out.length) throw new Error(nombre + ': no hay piezas');
  return out;
}

function exportar(nombre, cfg) {
  const svg = fs.readFileSync(path.join(FUENTES, (cfg.de || nombre) + '.svg'), 'utf8');
  // `tinte`: reglas que pisan las del SVG (otro uniforme con las mismas piezas)
  const estilo = svg.match(/<style>[\s\S]*?<\/style>/)[0].replace('.alt{display:none}', '').replace('</style>', (cfg.tinte || '') + '</style>');
  const NS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
  const ps = piezas(svg, nombre);
  // <use> apunta a otras piezas: se dejan todas a mano, con otro id para no repetirlos
  const defs = '<defs>' + ps.map(p => p.g.replace(/id="(?!pivot-)([\w-]+)"/, 'id="d-$1"').replace(/<circle id="pivot-[^>]*>/g, '')).join('') + '</defs>';
  ps.forEach(p => {
    p.g = p.g.replace(/xlink:href="#/g, 'xlink:href="#d-');
    const solo = '<svg ' + NS + ' viewBox="-60 -80 120 140" width="1200" height="1400">' + estilo + defs + p.g + '</svg>';
    const im = new Resvg(solo).render(), px = im.pixels, w = im.width, h = im.height;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error(nombre + ': pieza vacía ' + p.v + '-' + p.k);
    if (!x0 || !y0 || x1 === w - 1 || y1 === h - 1) throw new Error(nombre + ': la pieza ' + p.v + '-' + p.k + ' no entra en el lienzo de medición');
    p.x = x0 / 10 - 60 - AIRE; p.y = y0 / 10 - 80 - AIRE;
    p.w = (x1 - x0 + 1) / 10 + AIRE * 2; p.h = (y1 - y0 + 1) / 10 + AIRE * 2;
  });
  // acomodo en filas, de la más alta a la más baja
  let cx = 0, cy = 0, fila = 0;
  ps.slice().sort((a, b) => b.h - a.h).forEach(p => {
    if (cx + p.w > ANCHO) { cx = 0; cy += fila; fila = 0; }
    p.ax = cx; p.ay = cy; cx += p.w; fila = Math.max(fila, p.h);
  });
  const alto = Math.ceil(cy + fila);
  const hoja = '<svg ' + NS + ' viewBox="0 0 ' + ANCHO + ' ' + alto + '" width="' + ANCHO + '" height="' + alto + '">' + estilo + defs +
    ps.map(p => '<g transform="translate(' + (p.ax - p.x) + ',' + (p.ay - p.y) + ')">' + p.g + '</g>').join('') + '</svg>';
  const salida = (suf, ppu) => {
    const png = new Resvg(hoja, { fitTo: { mode: 'width', value: Math.round(ANCHO * ppu) } }).render().asPng();
    fs.writeFileSync(path.join(IMG, nombre + suf + '.png'), png);
    console.log('img/' + nombre + suf + '.png  ' + Math.round(ANCHO * ppu) + ' px de ancho, ' + (png.length / 1024).toFixed(0) + ' KB');
  };
  salida('', cfg.ppu);
  if (cfg.retrato) salida('-retrato', cfg.retrato);

  const r = n => Math.round(n * 100) / 100, data = { w: ANCHO, h: alto, img: 'img/' + nombre + '.png', retrato: cfg.retrato ? 'img/' + nombre + '-retrato.png' : null };
  VISTAS.forEach(v => {
    data[v] = {};
    // [x, y, ancho, alto] en la hoja y [dx, dy] de la esquina respecto del pivote; [px, py] pivote. Todo en u.
    ps.filter(p => p.v === v).forEach(p => { data[v][p.k] = [r(p.ax), r(p.ay), r(p.w), r(p.h), r(p.x - p.px), r(p.y - p.py), p.px, p.py]; });
  });
  return data;
}

fs.mkdirSync(IMG, { recursive: true });
// cada hoja en su proceso: resvg deja memoria nativa que Node recién suelta al salir
if (process.argv[2]) {
  fs.writeFileSync(process.argv[3], JSON.stringify(exportar(process.argv[2], PERSONAJES[process.argv[2]])));
  process.exit(0);
}
const rig = {}, tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'arte-'));
for (const n of Object.keys(PERSONAJES)) {
  const json = path.join(tmp, n + '.json');
  const r = require('child_process').spawnSync(process.execPath, [__filename, n, json], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ERROR: falló la hoja ' + n); process.exit(1); }
  rig[n] = JSON.parse(fs.readFileSync(json, 'utf8'));
}
fs.rmSync(tmp, { recursive: true, force: true });
const cuerpo = Object.keys(rig).map(n => {
  const d = rig[n];
  return '  ' + n + ': {\n    w: ' + d.w + ', h: ' + d.h + ', img: \'' + d.img + '\', retrato: ' + (d.retrato ? '\'' + d.retrato + '\'' : 'null') + ',\n' +
    VISTAS.map(v => '    ' + v + ': {\n' + Object.keys(d[v]).map(k => '      \'' + k + '\': [' + d[v][k].join(', ') + ']').join(',\n') + '\n    }').join(',\n') + '\n  }';
}).join(',\n');
fs.writeFileSync(path.join(RAIZ, 'js', 'rig-data.js'),
  '/* Generado por scripts/export-art.js a partir de art-src/. No editar a mano. */\nwindow.TD.RIG = {\n' + cuerpo + '\n};\n');
console.log('js/rig-data.js listo');
