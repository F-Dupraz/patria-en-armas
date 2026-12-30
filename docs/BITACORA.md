# Bitácora

Decisiones que no se ven leyendo el código. Lo más nuevo, arriba.

---

## 2026-12-30 · Belgrano pasa a atacar

«Jurar la bandera» (apurar torres y curar) se usaba poco: con las mismas estrategias, el bot con
Belgrano quedaba muy atrás de San Martín y Güemes. Ahora es la **Salva de artillería**.

- **Números:** 3 andanadas de 42 (perforante), radio 100, apunta hasta 260 u, recarga 23 s. Sin aturdir
  ni frenar: por eso pega más por enemigo que las otras dos.
- **Sin nadie a tiro no se gasta.**
- **Medición** (Normal, 8 plantillas × 25 semillas, victorias en niveles 3 y 4): San Martín 41 y 27 %,
  Güemes 28 y 34 %, Belgrano 36 y 29 % (antes 7 y 0 %). En Resistencia los tres llegan a unas 45 a 55 oleadas.

## 2026-12-24 · Tutorial guiado y bienvenida

Quienes probaron el juego no sabían jugar: el género no es conocido por todos.

- **Bienvenida** (solo la primera vez, a quien no tiene progreso): presenta la ficha histórica, el motivo
  del juego. Guardado: `welcomeSeen`.
- **Tutorial del nivel 1** (`js/tutorial.js`): carteles que frenan el juego (misión, oro, estrellas,
  habilidad) y pasos con flecha donde el jugador hace la acción (construir, llamar, mover al héroe, usar
  la habilidad). Las mejoras de torres no se explican, a propósito.
- **Victoria del tutorial:** el único botón es «Volver al mapa», y ahí salen cuatro avisos (ficha histórica,
  condecoraciones, dificultad y sonido) iluminando cada botón. Guardado: `tourPending`. Mientras duran,
  las medallas esperan.
- **Oleadas retenidas:** mientras `g.hold` tiene texto no corre el reloj ni se puede llamar. La 2 sale al
  terminar la lección del héroe y la 3, al usar la habilidad. Solo pasa con el tutorial: el balance no cambia.
- **Letra:** 20 a 23 unidades (antes 14), para que se lea en el celular.

Para volver a verlo: menú → «Borrar progreso» y recargar.

## 2026-12-22 · Música y efectos grabados

El juego pasa del sonido sintetizado a grabaciones: 5 temas originales y los 32 efectos (56 archivos con
sus variantes). El sintetizador **no se borró**: es el respaldo.

```
 https ───► js/grabado.js ───► audio/*.m4a ──► suena la grabación
                 │ falla la descarga o tarda más de 20 s
                 ▼
 file:// ─► js/audio.js ─────► sintetizador
```

| Audio | ¿Reemplaza o se agrega? |
|---|---|
| 32 efectos | reemplazan, con el mismo nombre. `shot` `hit` `slash` `die` traen 4 variantes; `cannon` `boom` `coin` `bola` `splash`, 3 |
| `star` | reemplaza; sus 3 archivos son la 1.ª, 2.ª y 3.ª estrella, no variantes |
| Menú y mapa | reemplaza |
| Actos I, II y III (calma y oleada) | se agregan: antes había una sola marcha para todas las batallas |
| Jefe | se agrega: antes era la misma marcha con más capas |

La Resistencia usa el tema del Acto II, que es el acto de su nivel (`act: 1`).

### Cómo suena cada momento

| Momento | Qué pasa |
|---|---|
| Calma ↔ oleada | cruce entre dos mezclas completas del mismo largo, sincronizadas a la muestra |
| Entra el jefe | su tema arranca encima; las capas del acto siguen corriendo en silencio |
| Muere el jefe | a los 4 s vuelve la oleada, en el lugar por donde iba |
| Victoria | la música se va; estrellas de a una → fanfarria → condecoraciones de a una (`finalBatalla`, en `js/ui.js`) |
| Derrota | la música se va, suena la derrota y después las condecoraciones |
| Pausa | más baja y opaca, como antes |

### Decisiones

- **Loop sin corte:** cada M4A trae 0,25 s de más en cada punta. `union()` busca ahí el mejor punto de
  salto en cada navegador, porque cada decodificador AAC corre el audio un poco distinto. No recortar
  los archivos.
- **Sin conexión, todo:** al abrir el juego por primera vez se descargan todos los sonidos (unos 11 MB), se
  hayan escuchado o no. Primero el juego y los efectos; después la música, de a un tema (`TEMAS`, en
  `sw.js`). Si se corta, sigue desde donde quedó al reabrir o al volver la conexión. La música tiene su
  propio caché (`MUSICA`), que no se borra con cada versión.
- **Memoria por acto:** descargado está todo, pero decodificado queda solo lo de la pantalla actual.
- **Volumen:** el juego suena más fuerte que antes. Los volúmenes por efecto están en `js/audio-datos.js`.
- **Sin AAC o con doble clic:** todo cae al sintetizador, sin avisos ni errores.

### Archivos

| Dónde | Qué | ¿Se publica? |
|---|---|---|
| `audio/` | M4A y `CREDITOS.md` | sí |
| `js/grabado.js` | reproduce las grabaciones | sí |
| `js/audio-datos.js` | generado: duraciones, variantes y volúmenes | sí |
| `js/audio.js` | decide qué suena, y es el sintetizador | sí |
| `audio-src/` | composición y mezcla en Python, medidas y el reproductor de comparación | no |

Los másters WAV y los samples crudos **no van al repo**, que es público.

### Al cambiar un sonido

1. Regenerar con `audio-src/fuente/` (`render.py` o `efectos.py`, `creditos.py` y `empaquetar.py`).
2. Subir `CACHE` en `sw.js`; si cambió un tema, también `MUSICA`.
3. Un archivo nuevo se suma a `ARCHIVOS` (efectos) o a `TEMAS` (música).
4. `node scripts/build.js` avisa si falta alguno.

Dos fuentes son CC BY 4.0 y **obligan a mostrar el crédito**: está en Ajustes → Créditos. No sacarlo mientras
se usen el bombo (`freesound.org/s/451314`) o los efectos `slash` y `die`.
