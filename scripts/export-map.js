/* Genera js/mapa-data.js (TD.MAPA_GEO): la geografía real que usa el mapa de campaña,
 * recortada a la zona de las batallas y simplificada.
 *
 * Los datos son de Natural Earth (dominio público), empaquetados en sane-topojson (MIT).
 * Es una herramienta de desarrollo: el juego no la necesita.
 *   npm install --no-save sane-topojson@4.0.0 && node scripts/export-map.js
 * (TOPO=/ruta/a/south-america_50m.json si está en otra carpeta). */
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const ORIGEN = process.env.TOPO || path.join(RAIZ, 'node_modules/sane-topojson/dist/south-america_50m.json');
if (!fs.existsSync(ORIGEN)) {
  console.error('ERROR: faltan los datos. Instalalos con: npm install --no-save sane-topojson@4.0.0');
  process.exit(1);
}
const topo = JSON.parse(fs.readFileSync(ORIGEN, 'utf8'));

const CAJA = { o: -80, e: -48, s: -43, n: -18 };      // lon/lat que alcanza a verse, con aire
const TOL = 0.025;                                    // simplificación, en grados

const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
const ARCOS = topo.arcs.map(a => { let x = 0, y = 0; return a.map(d => { x += d[0]; y += d[1]; return [x * sx + tx, y * sy + ty]; }); });
const linea = ids => ids.reduce((out, i) => { const p = i >= 0 ? ARCOS[i] : ARCOS[~i].slice().reverse(); return out.concat(out.length ? p.slice(1) : p); }, []);
function formas(capa) {
  return topo.objects[capa].geometries.map(g => {
    const a = g.arcs;
    let partes = [];
    if (g.type === 'Polygon' || g.type === 'MultiLineString') partes = a.map(linea);
    else if (g.type === 'MultiPolygon') partes = a.reduce((o, p) => o.concat(p.map(linea)), []);
    else if (g.type === 'LineString') partes = [linea(a)];
    return { g, partes };
  });
}

// Recorte de un polígono contra la caja (Sutherland–Hodgman)
function recortar(pol) {
  const lados = [[0, CAJA.o, 1], [0, CAJA.e, -1], [1, CAJA.s, 1], [1, CAJA.n, -1]];
  return lados.reduce((p, [eje, lim, signo]) => {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const da = (a[eje] - lim) * signo, db = (b[eje] - lim) * signo;
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }, pol);
}
const dentro = p => p[0] >= CAJA.o && p[0] <= CAJA.e && p[1] >= CAJA.s && p[1] <= CAJA.n;
// Trozos de una línea que caen dentro de la caja
function tramos(l) {
  const out = []; let t = [];
  l.forEach(p => { if (dentro(p)) t.push(p); else { if (t.length > 1) out.push(t); t = []; } });
  if (t.length > 1) out.push(t);
  return out;
}
// Douglas–Peucker
function simplificar(p, tol) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  let max = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = L ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / L : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > max) { max = d; k = i; }
  }
  if (max <= tol) return [a, b];
  return simplificar(p.slice(0, k + 1), tol).slice(0, -1).concat(simplificar(p.slice(k), tol));
}
const plano = l => [].concat(...l.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]));

const tierra = [];
formas('land').forEach(f => f.partes.forEach(r => {
  const c = recortar(r);
  if (c.length < 3) return;
  const s = simplificar(c.concat([c[0]]), TOL);
  if (s.length > 4) tierra.push(plano(s));
}));
const rios = [];
formas('rivers').forEach(f => f.partes.forEach(l => tramos(l).forEach(t => rios.push(plano(simplificar(t, TOL))))));
const lagos = [];
formas('lakes').forEach(f => f.partes.forEach(r => { if (r.every(dentro)) lagos.push(plano(simplificar(r, TOL))); }));

// La cresta de los Andes es el límite entre Argentina y sus vecinos del oeste: los arcos que
// comparten los dos países.
const arcosDe = id => {
  const usados = new Set();
  const g = topo.objects.countries.geometries.find(x => x.id === id);
  JSON.stringify(g.arcs).match(/-?\d+/g).forEach(n => usados.add(+n < 0 ? ~+n : +n));
  return usados;
};
const arg = arcosDe('ARG'), andes = [];
['CHL', 'BOL'].forEach(id => arcosDe(id).forEach(i => {
  if (!arg.has(i)) return;
  tramos(ARCOS[i]).forEach(t => andes.push(plano(simplificar(t, 0.12))));
}));

const salida = '/* Generado por scripts/export-map.js: no editar a mano.\n' +
  ' * Natural Earth (dominio público) vía sane-topojson. Listas de [lon, lat, lon, lat, …]. */\n' +
  'window.TD = window.TD || {};\n' +
  'window.TD.MAPA_GEO = ' + JSON.stringify({ tierra, rios, lagos, andes }) + ';\n';
fs.writeFileSync(path.join(RAIZ, 'js/mapa-data.js'), salida);
console.log('js/mapa-data.js: ' + (salida.length / 1024).toFixed(1) + ' KB · tierra ' + tierra.length + ' · ríos ' + rios.length + ' · lagos ' + lagos.length + ' · andes ' + andes.length);
