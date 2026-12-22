'use strict';

const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const SALIDA = path.join(RAIZ, 'dist');

// Lista blanca: archivos y carpetas que viajan a producción.
const PUBLICAR = [
    'index.html',
'manifest.webmanifest',
'sw.js',
'css',
'js',
'icons',
'img',
'audio'
];

// 1) dist limpio
fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });

// 2) copiar la lista blanca
for (const item of PUBLICAR) {
    const origen = path.join(RAIZ, item);
    if (!fs.existsSync(origen)) {
        console.error('ERROR: falta ' + item + ' en el repo.');
        process.exit(1);
    }
    fs.cpSync(origen, path.join(SALIDA, item), { recursive: true });
}

// 3) verificación: todo lo que el service worker precachea tiene que existir en dist
const sw = fs.readFileSync(path.join(RAIZ, 'sw.js'), 'utf8');
const bloque = sw.match(/var ARCHIVOS = \[([\s\S]*?)\];/);
let faltan = [];
if (bloque) {
    const rutas = [...bloque[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
    faltan = rutas.filter(r => r !== './' && !fs.existsSync(path.join(SALIDA, r)));
}
if (faltan.length) {
    console.error('ERROR: el sw.js lista archivos que no están en dist/: ' + faltan.join(', '));
    process.exit(1);
}

// 4) verificación: cada sonido que pide el juego tiene que existir, y no puede haber másters WAV
const td = {};
new Function('window', fs.readFileSync(path.join(RAIZ, 'js/audio-datos.js'), 'utf8'))({ TD: td });
const sonidos = Object.values(td.SONIDOS.musica).flatMap(m => m.capas.map(c => 'musica/' + c));
for (const [n, e] of Object.entries(td.SONIDOS.efectos)) {
    if (e.n) for (let i = 1; i <= e.n; i++) sonidos.push('efectos/' + n + '-' + i);
    else sonidos.push('efectos/' + n);
}
faltan = sonidos.filter(s => !fs.existsSync(path.join(SALIDA, 'audio', s + '.m4a')));
// …y toda la música tiene que estar en TEMAS (sw.js), o no sonaría sin conexión
const temas = (sw.match(/var TEMAS = \[([\s\S]*?)\];/) || ['', ''])[1];
const sinGuardar = sonidos.filter(s => s.startsWith('musica/') ? !temas.includes("'audio/" + s + ".m4a'") : !bloque[1].includes("'audio/" + s + ".m4a'"));
if (sinGuardar.length) {
    console.error('ERROR: el sw.js no guarda para jugar sin conexión: ' + sinGuardar.join(', '));
    process.exit(1);
}
const wav = fs.readdirSync(path.join(SALIDA, 'audio'), { recursive: true }).filter(f => /\.wav$/i.test(f));
if (faltan.length || wav.length) {
    console.error('ERROR en audio/. Faltan: ' + (faltan.join(', ') || 'ninguno') + '. WAV de más: ' + (wav.join(', ') || 'ninguno'));
    process.exit(1);
}

// 5) verificación: que no se haya colado nada de tools/ ni de audio-src/
for (const d of ['tools', 'audio-src']) {
    if (fs.existsSync(path.join(SALIDA, d))) {
        console.error('ERROR: ' + d + '/ apareció en dist/.');
        process.exit(1);
    }
}

console.log('OK: dist/ listo. Se publican: ' + PUBLICAR.join(', '));
