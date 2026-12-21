# Guía de estilo y assets — Patria en Armas

Todo asset nuevo o rediseñado sigue esta guía. Estado: **borrador, pendiente de aprobación**.

Ilustración caricaturesca de tower defense: del género de *Kingdom Rush*, con identidad propia.
**No se copia ni se calca** ningún personaje, arma, torre, ícono ni mapa ajeno.

Identidad propia: estampa de época sobre pergamino (tinta sepia, colores planos, banderas y
uniformes reconocibles, humor gestual y sin sangre).

---

## 1. Estilo visual

### Proporción chibi

Unidad de medida `u` = 1 unidad del mundo (1280×720), con `s = 1`.

```
  ▲  sombrero: 4 a 12 u, FUERA de la altura base
  ┬  ╭──────╮
  │  │ ●  ● │  cabeza 16 u (40 %), ancho 15 u
  │  ╰──┬───╯
  │   ┌─┴─┐    torso 13 u (32 %), ancho 11 u
 40u ✊│   │✊━━  manos Ø 5 u · armas ~1,3× su escala real
  │   └┬─┬┘
  ┴    ┘ └     piernas + botas 11 u (28 %)
     ▔▔▔▔▔     sombra ovalada 18 × 7 u (jinete 28 × 11)
       (0,0)   origen = entre los pies
```

| Tipo | Escala `s` |
|---|---|
| Explorador | 0,9 |
| Tropa común | 1,0 |
| Tropa propia mejorada | 1,05 – 1,12 |
| Élites | 1,15 – 1,45 |
| Pesados | 1,3 |
| Héroes | 1,25 – 1,35 |
| Jefes montados | 1,7 |

**La lógica no se toca:** `h`, `r`, `cy()`, `muzzle()`, `s`, `spd` y los rangos quedan como están.
`cy()` y `muzzle()` deciden de dónde sale y adónde llega un proyectil: moverlos cambia el balance.
El arte se acomoda a esos puntos. Si la barra de vida pisa un sombrero, se agrega un campo
solo visual (`hBar`).

### Contorno

| Línea | Color | Grosor (u, a `s = 1`) |
|---|---|---|
| Silueta | `#2a1a10` | 1,6 |
| Separación entre piezas | `#2a1a10` | 1,0 |
| Detalle (correajes, botones, cara) | tono de sombra de la pieza | 0,6 |

Nunca `#000000`. Puntas y uniones redondeadas. El contorno va dentro de cada pieza SVG.

### Luz y sombreado

- Luz desde **arriba a la izquierda** de la pantalla.
- 3 tonos planos: luz, base, sombra. La sombra va abajo y a la derecha, con borde duro.
- Sin degradados fotorrealistas, desenfoques ni texturas fotográficas.
- El perfil se espeja para mirar a la izquierda, y la luz se espejaría con él. Por eso en el
  **perfil la luz es solo cenital** (arriba luz, abajo sombra). Frente y espalda usan la diagonal.

### Cámara

3/4 desde arriba: se ve la tapa del sombrero y los hombros; los pies quedan sobre una sombra
ovalada (`rgba(30,20,10,0.25)`). La sombra la dibuja el motor, no va en el PNG.

### Legibilidad a tamaño real

| Pantalla (CSS px) | px por `u` | Alto de un infante (40 u) |
|---|---|---|
| Escritorio 1280×720 | 1,00 | ~40 px |
| Celular 844×390 apaisado | ~0,62 | ~25 px |
| Celular 667×375 apaisado | ~0,52 | ~21 px |

Prueba obligatoria: la silueta rellena de negro, a 21 px, se tiene que reconocer.
Si dos unidades se confunden, se cambia la forma (sombrero, arma, ancho), no solo el color.

| Unidad | Seña de silueta |
|---|---|
| Casaca roja | shako cilíndrico alto + fusil al hombro |
| Realista | bicornio |
| Francés | shako acampanado con pompón |
| Explorador | gorro caído, encorvado, sable corto |
| Cazador | shako con penacho verde, fusil siempre adelante |
| Pesados | gorro de pelo grande, hombros anchos |
| Cirujano | bicornio + delantal + maletín grande, sin cruz |
| Infiltrado | capa larga y ala ancha |
| Veterano | gorro de pelo con penacho, bigote, cuerpo macizo |
| Patricio | sombrero de copa alta con penacho |
| Granadero | morrión alto + sable curvo |
| Tirador | shako + fusil largo |
| Gaucho a pie | sombrero de ala + poncho triangular + boleadoras |
| Gaucho montado | poncho al viento + lanza |
| San Martín / Belgrano / Güemes | bicornio y sable corvo / banda celeste y bandera / poncho punzó, lanza, barba |
| Jefes | jinete grande, charreteras y penacho propio |

---

## 2. Paleta

Sale de los colores que ya usa el juego (`js/draw.js`, `js/data.js`, `js/art.js`).
No se agregan colores sin sumarlos acá.

### Bandos

| Color | Luz | Base | Sombra |
|---|---|---|---|
| Azul patriota | `#35569b` | `#1f3a6e` | `#152850` |
| Azul claro patriota | `#3d63a8` | `#27457d` | `#1a305a` |
| Celeste | `#9cc6ea` | `#74acdf` | `#5285b8` |
| Rojo británico | `#e85a4f` | `#cf2b2b` | `#991c22` |
| Rojo británico pesado | `#d4453d` | `#b8201f` | `#861618` |
| Punzó (realista y federal) | `#d43a4a` | `#b3142a` | `#800d20` |
| Realista oscuro | `#a32233` | `#7d0e1c` | `#560914` |
| Azul francés | `#4569bd` | `#2b4a9a` | `#1d3370` |
| Azul marina francesa | `#35539c` | `#1f3878` | `#142653` |
| Verde cazador | `#457852` | `#2f5a3a` | `#1f3d28` |
| Gaucho (cuero) | `#a9743d` | `#8a5a2b` | `#5f3d1d` |

### Materiales

| Material | Luz | Base | Sombra |
|---|---|---|---|
| Piel | `#f2cba4` | `#e2b388` | `#b98862` |
| Paño blanco | `#f6f2e4` | `#f1ecdc` | `#cfc6ad` |
| Cuero negro y botas | `#4a3626` | `#2a1c12` | `#1a1008` |
| Madera | `#8a6238` | `#6b4a2b` | `#4a3320` |
| Acero | `#f2f2f6` | `#d9d9de` | `#9a9a9e` |
| Bronce y oro | `#f7dc8a` | `#e0ae32` | `#8a6412` |

### Terreno

| Tema | Suelo | Camino / borde |
|---|---|---|
| Ciudad | `#cdb07a` → `#bd9d66` | `#dcc594` / `#8c7046` |
| Campo y costa | `#b9be74` → `#a3ac60` | `#d2b47c` / `#8c7046` |
| Montaña | `#b9b2a8` → `#9d968c` | `#cfc5b4` / `#6f675e` |
| Río | `#8fb3b4` → `#5d8fa0`, barranca `#a08453` → `#6f5836` | |

Follaje `#4a6e30` `#5f8a3a` · pasto `#7d9146` `#8f9a4e` · piedra `#8e877d` `#4f4a44` · nieve `#f4f4f0`

Los uniformes tienen que contrastar contra el camino: por eso la silueta oscura.

### Interfaz

Tinta `#3b2a1a` · tinta 2 `#6b5236` · pergamino `#ead9ad` `#d8c28c` `#c4a96e` · blanco `#f6f2e4` ·
oro `#e0ae32` · vida `#5cb24a` / `#e0ae32` / `#cf2b2b` · foco `#2f6ea8` · tipografía Georgia.

---

## 3. Direcciones

Se conserva `steer()` (`js/entities.js`): `dirA` (ángulo que gira de a poco), `view`
(0 perfil, 1 frente, −1 espalda), `face` (±1) y `fw` (afinado durante el giro).

```
                  espalda (view -1)
                         ▲
   perfil espejado ◄── unidad ──► perfil (view 0, face 1)
   (face -1)             ▼
                   frente (view 1)
```

- Toda unidad móvil tiene las **3 vistas**, con el mismo origen y los mismos pivotes base.
- Se mantiene la histéresis (entra a frente/espalda con |sen| > 0,8 y sale con < 0,64).
- La media vuelta pasa por el frente.
- Nadie camina de costado ni para atrás. El retroceso al recibir daño es un empujón, no caminata.
- A revisar: los efectos `riders`, `charge` y `ambush` solo usan `face`; los gauchos que giran en
  círculo hoy pueden verse moviéndose de costado. Tienen que usar la vista según su movimiento.

---

## 4. Animaciones

Todas en las 3 vistas. **Regla de oro: el arte sigue a la lógica.** Los tiempos de ataque, daño y
movimiento no cambian.

| Estado | Hoy en el código | Qué falta | Duración / motor |
|---|---|---|---|
| Idle | respiración mínima, parpadeo | mirar alrededor | ciclo 2,7 s |
| Caminar / galopar | sí, fase por tiempo | atar la fase a la distancia recorrida | 1 ciclo = 1 zancada |
| Anticipación | `wind` | — | últimos 0,3 s antes de pegar |
| Golpe y recuperación | `atk` 1→0 | que el primer cuadro sea el de contacto | 0,29 s |
| Disparar | `aimU`, `shot` | retroceso visible | `ph` 0 y 1 |
| Recargar | solo torres | pose de recarga en tiradores a pie (solo visual) | entre tiros |
| Daño | `hurtT`, `hitFlash`, `sq` | — | 0,2 s |
| Aturdido | `dizzy`, estrellas | cara y brazos flojos | mientras dure `stunT` |
| Frenado | anillo celeste | boleadoras enredadas en las piernas | mientras dure `slowT` |
| Quemándose | llamas | gesto y tinte cálido | mientras dure `burnT` |
| Morir | `J.fall` (cae, sombrero vuela), `J.sink` | rig en 3 vistas | 1,5 s (héroe 1,8) |
| Aparecer / revivir | solo una nube al revivir | **propuesto:** `spawnT` | 0,35 s |
| Habilidad especial | efectos, sin pose | **propuesto:** `castT` (héroes, jefes, élites) | 0,6 s |
| Festejo | no existe | **propuesto:** `cheerT` (soldados y héroe, al superar oleada) | 1,2 s |

Los tres estados **propuestos** son temporizadores solo visuales: no frenan, no cambian blancos ni
daño. No se agregan sin OK.

**Sin patinar:** `fase += distancia_recorrida / zancada × 2π`. Así el frenado y la velocidad de la
dificultad salen solos.

**Daño en el cuadro del golpe:** hoy el daño se aplica cuando `atk = 1`, pero el sable se ve pegar
unos 80 ms después. El arco del golpe tiene que completarse al final de la anticipación.

### Torres

| Estado | Hoy | Qué falta |
|---|---|---|
| Construcción | rebote `popT` al mejorar; revisar al construir | andamio y polvo |
| Mejora | `popT`, anillo, chispas | — |
| Idle | banderas, fuego | dotación mira alrededor |
| Apuntar | `aimL`, `aim` | — |
| Atacar | `recoil` | anticipación |
| Habilidad activa | efectos | **propuesto:** pose de la dotación |
| Deshabilitada | transparencia y humo | dotación agachada, daños |
| Venta | desaparece | **propuesto:** efecto que no ocupa el solar |

---

## 5. Técnica

```
art-src/<personaje>.svg ──► scripts/export-art.js (resvg) ──► img/<personaje>.png
   (piezas y pivotes)                                    └──► js/rig-data.js (TD.RIG)
                                                                    │
                                         js/rig.js (pose y dibujo) ◄┘
```

- **SVG:** un grupo por vista (`view-side`, `view-front`, `view-back`) y dentro un grupo por pieza.
  Cada pieza declara su pivote con un círculo `pivot-<pieza>` que no se renderiza.
- **Jerarquía:**

```
root (pies)
├─ pierna atrás ── muslo ─ pantorrilla ─ bota
├─ cadera
│  └─ torso
│     ├─ brazo atrás ─ antebrazo ─ mano
│     ├─ capa / mochila
│     ├─ cabeza ─ cara ─ sombrero (suelto, para que vuele)
│     └─ brazo adelante ─ antebrazo ─ mano ─ arma
└─ pierna adelante
```

- **Orden de dibujo (de atrás hacia adelante):**

| Vista | Orden |
|---|---|
| Perfil | pierna atrás, brazo atrás, capa, pierna adelante, torso, cabeza, sombrero, arma, brazo adelante |
| Frente | capa, piernas, torso, cabeza, sombrero, brazos, arma, manos |
| Espalda | arma, piernas, torso, brazos, mochila o capa, cabeza, sombrero |

- **Solape:** cada pieza se extiende 1,5 u bajo su padre para que no se abran huecos al rotar.
- **Resolución:** 3 px por `u` (incluido su `s`); héroes además un retrato a 6 px por `u`.
- **Datos:** archivos `.js`, nunca JSON con `fetch` (no anda con `file://`). No usar
  `getImageData` sobre lienzos con imágenes locales.
- **Carga:** mientras un PNG no esté listo, se dibuja la versión actual por código. Eso permite
  migrar de a un personaje.
- **Dependencias:** resvg es solo de desarrollo; el juego sigue sin dependencias y sin servidor.
- **Publicación:** sumar `img` a `PUBLICAR` (`scripts/build.js`), listar cada archivo nuevo en
  `sw.js` y subir la versión del caché. `art-src/` y `tools/` no se publican.
- **Preview:** `tools/preview.html` muestra cada personaje × vista × animación, con zoom, tamaño
  real de celular y modo silueta.
- **Generados, no editar a mano:** `img/*.png` y `js/rig-data.js`.

---

## 6. Rigor histórico

Estado: ✅ dato con fuente · ⚠️ fuente parcial, secundaria o conocimiento general · ❓ sin verificar.
**No se dibuja una unidad final con su ficha en ❓.**
No había auditoría histórica en el repo.

| Tema | Regla | Estado |
|---|---|---|
| Acto I, bandera | española (la cruz de Borgoña simplificada que ya dibuja `'es'`) | ⚠️ |
| Acto I, milicias | Patricios; **no** Granaderos | ✅ |
| Patricios 1806-07 | casaca azul, cuello y vivos rojos, pantalón blanco, copa alta con penacho | ⚠️ [1] |
| Británicos 1806-07 | casaca roja y shako; el 95º de rifles va de verde. No dibujar kilt: las fuentes del 71º se contradicen | ⚠️ [3] |
| Granaderos a Caballo | desde 1812; morrión y sable | ✅ fecha · ❓ detalle [4] |
| Realistas 1812-1818 | bicornio o chacó según cuerpo | ❓ |
| Banderas 1812-1817 | celeste y blanca sin sol (`'cb'`) | ⚠️ |
| Bandera desde 1818 | con Sol de Mayo (`'arg'`) | ⚠️ |
| Bandera 1845 | azul oscuro y blanca, sol rojo, gorros frigios | ⚠️ [2] |
| Francés 1845 | **shako, no kepi**; casaca azul, pantalón gris azulado o blanco | ⚠️ [5] |
| Desembarco en Obligado | tenue de marinos y fusileros | ❓ |
| Federales 1845 | punzó, cintillo | ❓ |
| Cirujano | **sin cruz roja** (símbolo posterior a 1863) | ⚠️ |
| Unión británica | desde 1801 lleva también el aspa roja | ⚠️ |

### Diferencias con el juego actual

1. El francés usa `kepi`.
2. El cirujano tiene `cross: true` (cruz roja en pecho y maletín).
3. Las batallas de 1845 usan la bandera celeste con sol.
4. En el Acto I el cuartel saca soldados con morrión de granadero.
5. En el Acto I hay celeste y blanco (banderines, escudo, tiradores) antes de tiempo.
6. La bandera británica no tiene el aspa roja.
7. Infantería pesada, veterano y guardia llevan coraza: la infantería no la usaba. Propuesta:
   correajes cruzados y más volumen, con la misma `armor` en la lógica.

### Fuentes consultadas (secundarias)

1. [Regiment of Patricians](https://en.wikipedia.com/wiki/Regiment_of_Patricians) ·
   [Presidencia de la Nación](https://www.casarosada.gob.ar/international/latest-news/51069-219-years-since-the-creation-of-the-1st-patricios-infantry-regiment-an-emblematic-unit-in-our-national-history)
2. [Billiken, bandera capturada en Obligado según el Museo Histórico Nacional](https://billiken.lat/mi-pais/confederacion-argentina-asi-era-la-bandera-antes-de-la-creacion-de-la-republica/)
3. [95th Rifles en Buenos Aires](https://95thrifles.com/95th-rifles-buenos-aires) ·
   [71º de línea](https://blundersonthedanube.blogspot.com/2014/11/british-71st-regiment-highland-light.html)
4. [Granaderos a Caballo](https://www.wikipedia.org/wiki/Granaderos_a_caballo)
5. [Troupes de marine](https://tdm.vo.qc.ca/histoire/hist003.htm)

Pendiente de conseguir: Luqui Lagleyze y Manzano Lahoz, *Los Realistas (1810-1826)*.

---

## 7. Chequeo obligatorio antes de decir «listo»

- [ ] `node scripts/build.js` sin errores.
- [ ] Simuladores de `tools/balance` corren y el balance es igual al de antes (misma semilla).
- [ ] Juego abierto en navegador, consola sin errores, por `file://` **y** por servidor.
- [ ] Capturas de cada personaje × vista × animación, **miradas**: sin piezas sueltas, pivotes
      corridos ni partes tapadas.
- [ ] Rendimiento en la oleada más grande (más unidades): tiempo de cuadro medio y p95, contra
      la medición hecha **antes** del cambio.
- [ ] Informe: qué se probó, qué no se pudo y qué probar a mano.

## 8. Git

Rama nueva, commit y push. **Sin pull request ni merge**: eso lo hace el autor del repo.
