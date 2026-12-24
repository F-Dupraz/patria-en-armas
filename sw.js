/* ============================================================
 * sw.js — service worker de Patria en Armas.
 * Hace que el juego se pueda instalar y jugar sin conexión.
 *
 * Estrategia «primero la red»: con conexión siempre se baja la versión
 * nueva (y se guarda una copia); sin conexión se usa la copia guardada.
 * Así no hay que tocar ningún número de versión al publicar cambios.
 *
 * Si agregás un archivo al juego, sumalo también a ARCHIVOS.
 * ============================================================ */
'use strict';

var CACHE = 'patria-en-armas-v35';

// La música va aparte para no volver a bajarla con cada versión. Se descarga TODA al abrir el juego
// por primera vez, se haya escuchado o no: tiene que sonar sin conexión. Si cambia un tema sin cambiar
// de nombre, subí este número.
var MUSICA = 'patria-en-armas-musica-v1';

var TEMAS = [
  'audio/musica/menu.m4a',
  'audio/musica/acto1-calma.m4a',
  'audio/musica/acto1-oleada.m4a',
  'audio/musica/jefe.m4a',
  'audio/musica/acto2-calma.m4a',
  'audio/musica/acto2-oleada.m4a',
  'audio/musica/acto3-calma.m4a',
  'audio/musica/acto3-oleada.m4a'
];

var ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/util.js',
  'js/pwa.js',
  'js/audio-datos.js',
  'js/grabado.js',
  'js/audio.js',
  'js/data.js',
  'js/levels.js',
  'js/endless.js',
  'js/draw.js',
  'js/skin.js',
  'js/mapa-data.js',
  'js/mapa.js',
  'js/rig-data.js',
  'js/rig-chars.js',
  'js/rig.js',
  'js/art.js',
  'js/juice.js',
  'js/logros.js',
  'js/entities.js',
  'js/towers.js',
  'js/escenario.js',
  'js/escenario-acto2.js',
  'js/escenario-acto3.js',
  'js/escenario-resistencia.js',
  'js/clima.js',
  'js/game.js',
  'js/ui.js',
  'js/tutorial.js',
  'js/main.js',
  'img/sanmartin.png',
  'img/sanmartin-retrato.png',
  'img/belgrano.png',
  'img/belgrano-retrato.png',
  'img/guemes.png',
  'img/guemes-retrato.png',
  'img/patricio.png',
  'img/granadero.png',
  'img/tirador.png',
  'img/tiradorAzul.png',
  'img/gaucho.png',
  'img/gauchoAzul.png',
  'img/artillero.png',
  'img/artilleroRojo.png',
  'img/casaca.png',
  'img/realista.png',
  'img/frances.png',
  'img/explorador.png',
  'img/caballeria.png',
  'img/pesado.png',
  'img/pesadoBrit.png',
  'img/pesadoFr.png',
  'img/cazador.png',
  'img/cirujano.png',
  'img/infiltrado.png',
  'img/veterano.png',
  'img/jefe1.png',
  'img/jefe2.png',
  'img/jefe3.png',
  'img/jefe4.png',
  'img/jefe5.png',
  'img/jefe6.png',
  'img/jefe7.png',
  'img/jefe8.png',
  'img/jefe10.png',
  'audio/efectos/ability.m4a',
  'audio/efectos/alarm.m4a',
  'audio/efectos/bola-1.m4a',
  'audio/efectos/bola-2.m4a',
  'audio/efectos/bola-3.m4a',
  'audio/efectos/boom-1.m4a',
  'audio/efectos/boom-2.m4a',
  'audio/efectos/boom-3.m4a',
  'audio/efectos/boss.m4a',
  'audio/efectos/build.m4a',
  'audio/efectos/cannon-1.m4a',
  'audio/efectos/cannon-2.m4a',
  'audio/efectos/cannon-3.m4a',
  'audio/efectos/click.m4a',
  'audio/efectos/coin-1.m4a',
  'audio/efectos/coin-2.m4a',
  'audio/efectos/coin-3.m4a',
  'audio/efectos/deny.m4a',
  'audio/efectos/die-1.m4a',
  'audio/efectos/die-2.m4a',
  'audio/efectos/die-3.m4a',
  'audio/efectos/die-4.m4a',
  'audio/efectos/disabled.m4a',
  'audio/efectos/hit-1.m4a',
  'audio/efectos/hit-2.m4a',
  'audio/efectos/hit-3.m4a',
  'audio/efectos/hit-4.m4a',
  'audio/efectos/horn.m4a',
  'audio/efectos/langostas.m4a',
  'audio/efectos/levelup.m4a',
  'audio/efectos/life.m4a',
  'audio/efectos/lose.m4a',
  'audio/efectos/medal.m4a',
  'audio/efectos/pause.m4a',
  'audio/efectos/ready.m4a',
  'audio/efectos/resume.m4a',
  'audio/efectos/sell.m4a',
  'audio/efectos/shot-1.m4a',
  'audio/efectos/shot-2.m4a',
  'audio/efectos/shot-3.m4a',
  'audio/efectos/shot-4.m4a',
  'audio/efectos/slash-1.m4a',
  'audio/efectos/slash-2.m4a',
  'audio/efectos/slash-3.m4a',
  'audio/efectos/slash-4.m4a',
  'audio/efectos/splash-1.m4a',
  'audio/efectos/splash-2.m4a',
  'audio/efectos/splash-3.m4a',
  'audio/efectos/star-1.m4a',
  'audio/efectos/star-2.m4a',
  'audio/efectos/star-3.m4a',
  'audio/efectos/upgrade.m4a',
  'audio/efectos/wave.m4a',
  'audio/efectos/waveclear.m4a',
  'audio/efectos/wavefinal.m4a',
  'audio/efectos/win.m4a',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

// Al instalarse guarda todo el juego: desde ese momento funciona sin conexión.
self.addEventListener('install', function (ev) {
  ev.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ARCHIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

// Al activarse borra copias de versiones viejas del caché.
self.addEventListener('activate', function (ev) {
  ev.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) { return k !== CACHE && k !== MUSICA ? caches.delete(k) : null; }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// Baja los temas que falten, de a uno. No va en la instalación para no demorarla ni hacerla fallar por
// un corte: la página lo pide cada vez que se abre o vuelve la conexión, y sigue desde donde quedó.
var bajando = null;
function completar() {
  if (!bajando) {
    bajando = caches.open(MUSICA).then(function (c) {
      return TEMAS.reduce(function (antes, f) {
        return antes.then(function () { return c.match(f); }).then(function (hit) { return hit || c.add(f); });
      }, Promise.resolve());
    }).catch(function () { /* se reintenta la próxima vez */ }).then(function () { bajando = null; });
  }
  return bajando;
}

self.addEventListener('message', function (ev) {
  if (ev.data === 'completar-musica') ev.waitUntil(completar());
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.url.indexOf('/audio/musica/') >= 0) {                 // música: primero la copia guardada
    ev.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          ev.waitUntil(caches.open(MUSICA).then(function (c) { return c.put(req, copia); }).catch(function () { /* sin lugar: no se guarda */ }));
        }
        return res;
      });
    }));
    return;
  }
  ev.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copia); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          // una navegación sin copia propia cae en la página del juego
          return hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error());
        });
      })
  );
});
