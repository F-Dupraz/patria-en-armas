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

var CACHE = 'patria-en-armas-v27';

var ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/util.js',
  'js/pwa.js',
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
        return Promise.all(keys.map(function (k) { return k !== CACHE ? caches.delete(k) : null; }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (ev) {
  var req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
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
