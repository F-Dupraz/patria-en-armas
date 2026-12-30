# Guía de estilo y assets — Patria en Armas

Todo asset nuevo o rediseñado sigue esta guía. Estado: **aprobada**.

Ilustración caricaturesca de tower defense: del género de *Kingdom Rush*, con identidad propia.
**No se copia ni se calca** ningún personaje, arma, torre, ícono ni mapa ajeno.

Identidad propia: estampa de época sobre pergamino (tinta sepia, colores planos, banderas y
uniformes reconocibles, humor gestual y sin sangre).

**Ningún objeto lleva cara**, ni siquiera el sol: el humor lo ponen los personajes.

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

### Escala en el mapa

Las figuras se dibujan con las proporciones de arriba y en el mapa se achican con `look.k`
(`TD.ESCALA` en `js/data.js`):

| Figura | `k` | Alto en el mapa (u) | Celular 667×375, con la lupa |
|---|---|---|---|
| Tropa (propia y enemiga) | **0,80** | ~47 (infante con sombrero) | ~34 px |
| Héroes | **0,85** | ~64 | ~46 px |
| Barcos | **1,5** | 48 a 86 (lancha a insignia) | ~29 a 52 px |

- Solo afecta el dibujo en el mapa; menús y retratos van a tamaño completo (la Enciclopedia dibuja
  los barcos con `k` 1).
- Los barcos se **agrandan** para que la tripulación quede del tamaño de la tropa. El punto de donde
  sale su bala es lógica (`enemyShootTower`) y no se escala: cambiaría el tiempo de vuelo.
- Todo rig nuevo que camine por el mapa **tiene que llevar `k`** (también los enemigos).
- No bajar de 0,80 en tropa: en celular, que es donde más se juega, se pierde la lectura.

#### La lupa del celular

El celular es donde más se juega. Ahí (`TD.View.compact`) todo lo que está en el mapa se dibuja más
grande, **cada cosa alrededor de su punto de apoyo**, y el decorado lleva menos piezas. Es solo
dibujo: posiciones, alcances, tiempos y balance son los de PC. Los números están en `TD.LUPA`
(`js/util.js`).

```
              tropa, héroes, torres, solares   camino   decorado   barcos   carteles
 PC y tablet                1                     1         1         1         1
 celular                   1,4                  1,25       1,3       1,15      1,3
```

- **Torres pegadas al borde de arriba:** crecen lo que entre sin quedar bajo la barra (`TD.zoomDe`), y
  la ventana del mundo sube en los niveles que lo permiten (`ventana`, en `js/ui.js`).
- **Solares junto al camino:** agrandados lo pisarían, así que se dibujan corridos hacia afuera, con su
  torre (`TD.apartar`, en `js/util.js`). La partida usa la posición de siempre: todo lo que se dibuje o
  se toque en un solar o una torre suma `TD.corrido(o)`, o usa `TD.lupaDe`.
- **Efectos:** el que sale de alguien (fogonazo, humo, sombrero, chispas, cartel) va con
  `TD.ancla(efecto, dueño)`, y el proyectil, con `de` (quién tira) y `a` (la torre a la que va). Sin
  eso, en celular aparece despegado del arma. Lo que muestra un alcance real (anillos, explosiones,
  círculo de la torre) no se agranda.
- **Filas:** la tropa se abre en la misma proporción (`abrir`, en `js/game.js`).
- **Decorado:** `recomponer` (`js/escenario.js`) mide cada pieza, la agranda sobre su base y, si pisa
  un camino, un solar, un paño u otra pieza, la achica o la saca. Opciones de `E.item(y, f, o)`:

| Opción | Qué hace |
|---|---|
| `hito` | nunca se saca (Cabildo, azoteas armadas, fogones) |
| `suelto` | relleno: si no entra grande, se saca |
| `fijo` | no crece (cercos y empalizadas, hechos de muchos postes) |
| `cartel` | se corre hasta encontrar lugar |
| `sobre: {x, y}` | va apoyado en otra pieza y se agranda con ella |

  Lo vivo que pertenece a una pieza va con `E.vivo(f, pieza)` o `E.vivo(f, {x, y})`.

**La lógica no se toca:** `h`, `r`, `cy()`, `muzzle()`, `s`, `spd` y los rangos quedan como están.
`cy()` y `muzzle()` deciden de dónde sale y adónde llega un proyectil: moverlos cambia el balance.
El arte se acomoda a esos puntos. Si la barra de vida pisa un sombrero, se agrega un campo
solo visual (`hBar`).

### Cambios respecto del dibujo actual

Se aplican al rehacer cada personaje. Son solo visuales.

| Hoy | Al rehacerlo |
|---|---|
| Francés con `kepi` | shako |
| Cirujano con `cross` (cruz roja) | delantal y maletín, sin cruz |
| Coraza en pesados, veterano y guardia | correajes cruzados y más volumen (`armor` no cambia) |
| Morrión de granadero en el Acto I | Patricios: casaca azul, vivos rojos, copa alta con penacho |
| Celeste y blanco en el Acto I (banderines, escudo, tiradores) | azul, rojo y blanco |
| Bandera británica sin aspa roja | sumar el aspa roja |

### Contorno

| Línea | Color | Grosor (u, a `s = 1`) |
|---|---|---|
| Silueta | `#2a1a10` | 1,6 |
| Brazos, piernas y manos (silueta y separación a la vez) | `#2a1a10` | 1,25 |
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

Medidas tal como se ven en el mapa, con la escala ya aplicada y el sombrero incluido:

| Pantalla (CSS px) | px por `u` | Tropa (~47 u) | Héroe (~64 u) |
|---|---|---|---|
| Escritorio 1280×720 | 1,00 | ~47 px | ~64 px |
| Celular 844×390 apaisado | ~0,62 (0,87 con la lupa) | ~41 px | ~56 px |
| Celular 667×375 apaisado | ~0,52 (0,73 con la lupa) | ~34 px | ~46 px |

Prueba obligatoria: la silueta rellena de negro, a 25 px de alto (más exigente que el mapa, así sobra margen), se tiene que
reconocer. En `tools/preview.html` es el botón «Celular 667» con «silueta».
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
| Artillero | gorro de manga caído + herramienta en la mano |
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
| Pardo (explorador) | `#96845a` | `#7a6a45` | `#574b30` |
| Violeta oscuro (infiltrado) | `#53495a` | `#3b3340` | `#2a2230` |

### Materiales

| Material | Luz | Base | Sombra |
|---|---|---|---|
| Piel | `#f2cba4` | `#e2b388` | `#b98862` |
| Paño blanco | `#f6f2e4` | `#f1ecdc` | `#cfc6ad` |
| Cuero negro y botas | `#4a3626` | `#2a1c12` | `#1a1008` |
| Madera | `#8a6238` | `#6b4a2b` | `#4a3320` |
| Acero | `#f2f2f6` | `#d9d9de` | `#9a9a9e` |
| Bronce y oro | `#f7dc8a` | `#e0ae32` | `#8a6412` |
| Teja | `#c4654a` | `#a8513a` | `#7f3a28` |
| Paja (techo de mangrullo, andamio) | `#d6bc6c` | `#b89a4e` | `#8a7a3e` |
| Bolsa de arena | `#e2d2a6` | `#cdb98a` | `#a08453` |
| Adobe (rancho y tapera) | `#dcb47c` | `#c9a36b` | `#9c7b4c` |
| Hierro de cañón y balas | `#6a6a70` | `#46464c` | `#2a2a30` |
| Bronce de cañón | `#f0c08a` | `#b87a3d` | `#74461b` |
| Fuego (llamas y bala roja) | `#fff2b0` | `#ff9b2f` | `#d4452a` |

### Terreno

| Tema | Suelo | Camino / borde |
|---|---|---|
| Ciudad | `#cdb07a` → `#bd9d66` | `#dcc594` / `#8c7046` |
| Campo y costa | `#b9be74` → `#a3ac60` | `#d2b47c` / `#8c7046` |
| Montaña | `#b9b2a8` → `#9d968c` | `#cfc5b4` / `#6f675e` |
| Río | `#8fb3b4` → `#5d8fa0`, barranca `#a08453` → `#6f5836` | |

Follaje `#4a6e30` `#5f8a3a` (sombra de las copas: `#2f5a3a`) · pasto `#7d9146` `#8f9a4e` · piedra `#8e877d` `#4f4a44` · nieve `#f4f4f0`

Los uniformes tienen que contrastar contra el camino: por eso la silueta oscura.

### Interfaz

Tinta `#3b2a1a` · tinta 2 `#6b5236` · pergamino `#ead9ad` `#d8c28c` `#c4a96e` · blanco `#f6f2e4` ·
oro `#e0ae32` · vida `#5cb24a` / `#e0ae32` / `#cf2b2b` · foco `#2f6ea8` · tipografía Georgia.

### Botones y paneles

Los menús y el HUD hablan el mismo idioma que los héroes: contorno `#2a1a10`, 3 tonos planos,
luz desde arriba a la izquierda, borde de sombra duro y esquinas redondeadas. Las piezas se
dibujan por código en `js/skin.js` (`TD.Skin`); `js/ui.js` solo las usa.

```
 botón ─┬─ pergamino          común
        ├─ azul casaca        principal (con galón de oro; tachas si entra y el rótulo va centrado)
        ├─ punzó              peligro (vender, confirmar borrado)
        ├─ celeste + filo oro elegido
        └─ pergamino apagado  deshabilitado (plano, sin brillo)

 panel  pergamino en marco de madera con remaches de bronce
 título cinta de dos puntas (azul; punzó para derrota y Resistencia)
```

- Los dibujos que acompañan (héroe en la portada y junto a los carteles) son los rigs, no una
  versión aparte.
- El libro de condecoraciones y el aviso de medalla nueva usan las mismas piezas: la tarjeta
  ganada va enmarcada en su metal (sin rótulo «Obtenida»: se entiende solo), la pendiente va plana y apagada (`TD.Skin.ghost`).

### Logo e íconos

Una sola idea en todos: **bandera celeste y blanca, dos sables corvos cruzados y el Sol de Mayo**.
Contorno de tinta, tres tonos planos, sin degradados y sin cara.

```
scripts/export-icons.js ──► icons/  icon.svg · 192 · 512        con marco de madera y remaches
                                    maskable · apple-touch      sin marco (el sistema los recorta)
```

- Exportar: `npm install --no-save @resvg/resvg-js@2.6.2 && node scripts/export-icons.js`.
- El sable es `TD.Skin.corvo` y el sol `TD.Skin.sun` (`js/skin.js`). El script repite el trazo:
  si cambia uno, cambia el otro.
- El emblema de dificultad (`D.diffIcon`) usa el mismo sable: uno, dos o tres.

### Medallas

Se dibujan por código en `TD.Logros.medal` (`js/logros.js`). El metal se reconoce por la
**forma** además del color, y el emblema va en tinta con un filo de luz (grabado).

```
 cinta celeste y blanca ─ anilla ─ disco ─┬─ bronce: redonda
                                          ├─ plata:  canto dentado
                                          └─ oro:    rayos de sol
```

| Metal | Luz | Base | Sombra |
|---|---|---|---|
| Bronce | `#f0c08a` | `#b87a3d` | `#74461b` |
| Plata | `#f8fafc` | `#bfc5cd` | `#6f7682` |
| Oro | `#fff0a6` | `#e0ae32` | `#8a6412` |
| Sin ganar | `#d8c28c` | `#c4a96e` | `#a9946a` (contorno `#6b5236`) |

### Mapa de campaña

Mapa **geográfico**, no político: sin límites entre países. Encuadra solo la zona de las batallas.

```
sane-topojson ──► scripts/export-map.js ──► js/mapa-data.js   costa, ríos, lagos, cresta andina
                                                  │
                                            js/mapa.js        proyección, relieve, vegetación,
                                                  │           rótulos (se pinta una vez)
                                            js/ui.js          caminito, nodos y estrellas
```

- La proyección agranda el Litoral y el Plata (curvas monótonas `EJE_LON` / `EJE_LAT`): las
  formas y el orden de los lugares se conservan, y los nodos entran sin pisarse.
- Mar `#8fb3b4` con líneas de costa concéntricas (`#7fa7ad` `#6d9ca8` `#5d8fa0`), ríos celeste
  con borde de tinta, zonas de color planas con la paleta de terreno.
- En celular el mapa se muestra 1,1 veces más grande y se recortan los bordes (`M.encuadre`): el título,
  la rosa y los océanos van pegados al recuadro.
- Al mover un nodo o un rótulo: ni nodos, ni estrellas, ni carteles se tocan, el caminito no
  pasa por un nodo ajeno y ningún nodo queda en el agua. Revisarlo también en celular, donde
  los nodos se dibujan más grandes.
- Datos (Natural Earth, dominio público):
  `npm install --no-save sane-topojson@4.0.0 && node scripts/export-map.js`.

### Escenarios de batalla

El terreno de cada batalla se compone a mano en `js/escenario.js` (el motor, las piezas y el Acto I),
`js/escenario-acto2.js`, `js/escenario-acto3.js` y `js/escenario-resistencia.js`, con el `escena`
del nivel en `js/levels.js` (el de la Resistencia, en `js/endless.js`). Cuenta **dónde** se pelea: geografía, hitos y ambiente. Todos los niveles tienen escena;
`D.background` (`js/art.js`) queda solo de respaldo para uno que todavía no la tenga.

```
 suelo y aguadas ─► descampado de cada solar ─► camino enemigo ─► edificios, apagados ─► lo vivo
 └──────────────── se pinta una vez, a la resolución de la pantalla ──────────────────┘  cada cuadro
```

| Nivel | `escena` | Qué se ve | Vivo |
|---|---|---|---|
| La Reconquista | `reconquista` | damero colonial, charcos, Plaza Mayor (Recova y Cabildo), el Fuerte, el río al este | banderas, agua, velero, gaviotas, humo |
| Los Corrales de Miserere | `miserere` | campo, corrales con hacienda, quintas con cerco de tunas, pulpería, la ciudad al este | la hacienda pasta, banderola, humo |
| La Defensa | `defensa` | ciudad en guerra: barricadas, casas rotas, vecinos en azoteas, Santo Domingo, Cabildo | vecinos, banderas, agua, humo |
| Tucumán | `tucuman` | Aconquija, San Miguel, ranchos con tropilla, lapachos en flor, el manantial | caballos, carancho, banderas, agua, humo |
| San Lorenzo | `sanlorenzo` | barranca del Paraná, lanchas realistas, convento de San Carlos, el pino, caballos escondidos | veleros, agua, caranchos, caballos, bandera |
| El Cruce de los Andes | `andes` | cordillera y Aconcagua, campamento con mulas y cañón en zorra, casucha, arroyo, neveros | cóndores, mulas, arroyo, humo |
| Chacabuco | `chacabuco` | lomas de la cuesta, espinos y quiscos, las casas de Chacabuco | caranchos, bandera, humo |
| Maipú | `maipu` | cordillera, Cerrillos, chacras, acequia, álamos, viña, Lo Espejo | caballos, caranchos, agua, bandera, humo |
| Las cadenas del Paraná | `cadenas` | tres cadenas sobre barcazas, campamento, ombú, parapetos en la barranca, isla de enfrente | agua, gaviotas, caranchos, bandera, humo |
| El desembarco | `desembarco` | bajada con playa y botes, puesto de Mansilla, caballería criolla | banderas, agua, humo |
| Las baterías de la barranca | `baterias` | horno de bala roja, carretas de munición, pirámides de balas, baterías rotuladas | fuego del horno, humo, agua |
| La flota anglo-francesa | `flota` | la tarde del cañoneo: cráteres, tocones, cureñas rotas, fuegos, las cadenas | fuegos, humo, banderas, agua |
| Resistencia | `fortin` | pampa rasa, fortín con foso y mangrullo, corral, laguna, ombú, tapera, ñandúes | hacienda, ñandúes, flamencos, caballos, humo, bandera |

Cada nivel del Acto I suma además su temática (`clima`, en `js/clima.js`):

| `clima` | Nivel | Qué hace | ¿Cambia la partida? |
|---|---|---|---|
| `sudestada` | La Reconquista | cielo encapotado, lluvia que arrecia por oleadas y salpicaduras | no |
| `anochecer` | Miserere | cae la tarde, se prenden fogones (`fogones`) y ventanas (`luces`) | no |
| `azoteas` | La Defensa | los vecinos tiran piedras y agua hirviendo desde `azoteas` | **sí**: daño extra, sin recalibrar |

La lluvia va en sprites copiados a píxeles enteros y el cielo encapotado, horneado en el fondo
(`cielo`): trazar cientos de líneas o teñir toda la pantalla en cada cuadro cuesta caro.

Reglas:

- **La lógica manda:** caminos y solares salen de la partida. Nada se dibuja encima de un camino ni
  de un solar (`libre`), y el camino conserva su ancho (en celular, el de la lupa).
- El camino enemigo lleva **filo de tinta**; las calles laterales del damero, no: así no se confunden.
- El fondo va un escalón atrás de las figuras: contorno de 1,1 a 1,4 (contra 1,6 de la tropa) y un
  velo `rgba(189,157,102,0.24)` sobre todo lo que tiene altura.
- Cada solar tiene su descampado, **con el mismo centro que el cerco de piedras**, para que la
  torre no se pierda entre las casas.
- **Las casas no se enciman:** pasillo entre una y otra, y los árboles solo en lotes vacíos
  (`huerto`), nunca sobre una fachada.
- En las azoteas, **nada de rojo**: se confundiría con un casaca roja.
- En los niveles con escena el solar es un cerco de piedras (`solar`, en `js/art.js`) con banderín
  azul y rojo en el Acto I, celeste y blanco en el Acto II, azul oscuro y blanco en el III.
- En el río, los barcos son del enemigo: el fondo no lleva nada que parezca un barco navegando
  (solo botes varados). La barranca (y 394–415) y la orilla del agua no se mueven: de ahí sale la
  lógica (`CLIFF_Y`, `WATER_Y`), y las cadenas van en `chainX`.
- Los paños de cultivo quedan limpios: ni árboles sueltos ni banderas encima (solo su propio
  cultivo, como la viña).
- Un arroyo que viene del horizonte arranca en punta y se ensancha (`nace`, en `arroyo`).
- Las montañas van en el borde de arriba, fuera del área de juego, con su piedemonte (`pie`) para
  que no queden como calcomanías. En el río, ahí va la arboleda (`monteLejano`).
- Carteles de pergamino como los del mapa de campaña, pocos y lejos de los solares.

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

- Toda unidad móvil de tierra tiene las **3 vistas**, con el mismo origen y los mismos pivotes base.
- **Excepción, los barcos:** solo perfil (espejado), porque sus caminos son casi horizontales.
- Se mantiene la histéresis (entra a frente/espalda con |sen| > 0,8 y sale con < 0,64).
- La media vuelta pasa por el frente.
- Nadie camina de costado ni para atrás. El retroceso al recibir daño es un empujón, no caminata.
- Los efectos `riders` y `ambush` ya usan la vista según su movimiento (`gauchoFx` en `js/draw.js`).
- A revisar: el efecto `charge` solo usa `face` (va en horizontal, así que no se nota).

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
| Recargar | pose con baqueta en Tiradores (`reload`) | tiradores a pie enemigos (solo visual) | entre tiros |
| Daño | `hurtT`, `hitFlash`, `sq` | — | 0,2 s |
| Aturdido | `dizzy`, estrellas | cara y brazos flojos | mientras dure `stunT` |
| Frenado | anillo celeste | boleadoras enredadas en las piernas | mientras dure `slowT` |
| Quemándose | llamas | gesto y tinte cálido | mientras dure `burnT` |
| Morir | `J.fall` (cae, sombrero vuela), `J.sink` | rig en 3 vistas | 1,5 s (héroe 1,8) |
| Aparecer / revivir | solo una nube al revivir | **nuevo:** `spawnT` | 0,35 s |
| Habilidad especial | efectos, sin pose | **nuevo:** `castT` (héroes, jefes, élites) | 0,6 s |
| Festejo | no existe | **nuevo:** `cheerT` (soldados y héroe, al superar oleada) | 1,2 s |

Los tres estados **nuevos** son temporizadores solo visuales: no frenan, no cambian blancos ni
daño.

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
| Habilidad activa | efectos | **nuevo:** pose de la dotación |
| Deshabilitada | transparencia y humo | dotación agachada, daños |
| Venta | desaparece | **nuevo:** efecto que no ocupa el solar |

Tiradores, Gauchos y Artillería ya tienen todos estos estados; el Cuartel, todavía no.

### Salva de artillería (Belgrano)

Habilidad del héroe: tres andanadas sobre el grupo enemigo más apretado. El daño cae cuando las
balas tocan el piso. Todo por código, con efectos de `js/draw.js`:

```
 bateria ×2 (cañones de campaña detrás de Belgrano) ── salva (balas en comba, sombra y estela)
                                                              │
 zona (círculo a rayas: el radio real) ◄──────────────────────┘  boom · polvo · cráter por bala
```

- El cañón es el de bronce de la Artillería (`D.fieldCannon`, en `js/art.js`). Sin dotación.
- `zona` muestra un alcance real: no se agranda con la lupa. Los cañones y las balas, sí.

### Cuartel (Patricios y Granaderos)

Edificio por código (`towerGranaderos` en `js/art.js`): casa colonial encalada, contorno de tinta
y 3 tonos. La rama se lee por la **forma del techo** y el nivel por lo que se suma.

Se dibuja a 1,15 (`CUARTEL_K`) para quedar a la par de las otras torres. Es solo visual; si cambia,
se ajusta también el alto del cuartel en `D.towerTop`.

```
              I                      II                     III
 Guardia   zócalo y almenas       + torreón y escudo     + 2.º torreón, escudo de oro, puerta herrada
 Asalto    tejado y colgadura     + sables y tambor      + galpón (armería / caballeriza) y bandera punzó
```

| Soldado | I | II | III |
|---|---|---|---|
| Guardia | correajes dobles y chapa | charreteras (rojas / oro) | galón de oro y penacho blanco |
| Asalto | faja punzó | galones y bigote | penacho punzó y arma embanderada |

El Acto I son Patricios (fusil con bayoneta, cargan a pie); desde el II, Granaderos (sable,
cargan a caballo). La elección de rig y piezas está en `TD.barracksLook` (`js/data.js`).

### Tiradores (mangrullo)

Torre por código (`towerTiradores` en `js/art.js`): mangrullo de madera con la dotación arriba.
Lo quieto se pinta una vez, en dos capas (detrás y delante de la dotación). La rama se lee por la
**silueta** (alta y techada contra ancha y llena de gente) y el nivel por lo que se suma.

```
               I                          II                            III
 Precisión   techo de paja,             + base de piedra, franja      + teja, troneras, cornisa y
 (1 tirador, parapeto alto              de color y blanco de tiro     escudo de oro, haz de fusiles,
  más alta)                                                           bandera en el techo
 Cadencia    2 tiradores, estacada,     + bolsas de arena y barril    + 3.er tirador, pendón punzó,
 (abierta,   cajón de cartuchos                                       armero y bandera grande
  más ancha)
```

| Tirador | I | II | III |
|---|---|---|---|
| Precisión | capa corta de cuero | penacho blanco, bigote y catalejo | capa larga y galón de oro, charreteras, doble penacho, fusil con bronce |
| Cadencia | mangas arremangadas, pañuelo punzó y canana | segundo fusil a la espalda y bigote | tercer fusil (en cruz), penacho punzó y cartucho entre los dientes |

- El rig es `tirador`. En el Acto I es `tiradorAzul`: el mismo SVG con la casaca repintada al
  exportar (`de` + `tinte` en `scripts/export-art.js`). La elección está en `TD.riflemanLook`.
- La dotación va al 82 % (`TD.ESCALA.torre`). Ese número y `gun` de `js/rig-chars.js` hacen que la
  boca del fusil caiga en `muzzle()` (`js/towers.js`): no se cambia uno sin los otros.
- El escudo, la franja y los banderines van en azul y rojo en el Acto I, celeste y blanco después.
- Estados solo visuales: `buildT` (andamio y la dotación que aparece), `castT`, `cheerT`; sin
  blancos hace rato, se dan vuelta a mirar el campo; fuera de combate, agachados; al venderla,
  las tablas vuelan y se desvanecen (efecto `desarme` en `js/draw.js`).

### Gauchos (puesto)

Torre por código (`towerGauchos` en `js/art.js`). Lo quieto se pinta una vez (`puestoQuieto`); en
cada cuadro, la dotación, los paños, el fuego y el pajonal. La rama se lee por la **silueta**
(alta y redonda contra baja y brava) y el nivel por lo que se suma.

```
              I                        II                        III
 Base        rancho de adobe, palenque y fogón con pava
 Boleadoras  rancho + enramada con     + ombú y cuero            + rancho encalado con franja, cráneo
 (alta y     boleadoras colgadas         estaqueado                de vaca, bandera en el ombú y un
  redonda)                                                         segundo gaucho
 Emboscada   tapera, palo a pique      + lanzas clavadas y un    el agazapado ya está a caballo,
 (baja y     y cortaderas                gaucho agazapado en       + espinillo y estandarte punzó
  brava)                                 el pajonal
```

| Gaucho | I | II | III |
|---|---|---|---|
| Boleadoras | poncho celeste y blanco (azul y rojo en el Acto I) y cinta en el sombrero | barba, rastra de plata y boleadoras cruzadas y al cinto | poncho largo con flecos, ala levantada con escarapela, penacho de ñandú, espuelas |
| Emboscada | poncho punzó, cinta y banderola en la lanza | barba, serenero punzó y facón | poncho largo punzó, penacho punzó y banderola más grande |

- Rigs: `gaucho` (boleadoras), `gauchoLanza` (a pie con lanza) y `gauchoCab` (a caballo), y los
  mismos con sufijo `Azul` para el Acto I (`gauchoAzul.png`, `de` + `tinte` al exportar). La
  elección está en `TD.gauchoLook(acto, rama, nivel, montado)`.
- Los montados son los de la **montonera**, los de la **emboscada**, el que espera en Emboscada III
  y los del «¡Guerra gaucha!» de Güemes.
- El de guardia va en (25, 6): de ahí salen las boleadoras (`throwBolas` en `js/towers.js`).
- El revoleo sale de `wind` y la mano queda vacía justo después del tiro, así coincide con el
  proyectil. En la emboscada, el jinete pega en `at`, cuando la lógica aplica el daño.
- Estados solo visuales: `buildT` (andamio), `castT` (montonera), `cheerT`; sin blancos hace rato,
  se dan vuelta a mirar; fuera de combate, agachados y con escombros; al venderla, vuelan tablas y
  sombreros.

### Artillería criolla (batería)

Torre por código (`towerArtilleria` en `js/art.js`): explanada a ras del suelo, cañón que gira en
3/4 y la dotación al lado. Es la torre **baja y ancha**. La rama se lee por el **material**
(piedra y bronce contra ladrillo, hierro negro y fuego) y el nivel por lo que se suma.

```
              I                        II                          III
 Alcance   parapeto de piedra,    + almenas, segunda pila,      + garita con bandera, escudo
 (baluarte) cañón de bronce         tercer artillero (bala)       de remate, filos y cureña de color
 Fuego     ladrillo, bolsas,      + horno de bala roja,         + chimenea alta con llama, barril,
 (horno)    brasero, balas rojas    tercer artillero (tenaza)     pendón, cureña punzó
```

La base es de tablas y gaviones, con cañón de hierro, balde y dos artilleros.

| Artillero | I | II | III |
|---|---|---|---|
| Alcance (de soldado a oficial) | segundo correaje, chapa y bigote | bicornio y puños de oro | penacho, galón, charreteras y faja de oro |
| Fuego (hombre de horno) | delantal de cuero y mangas arremangadas | pañuelo punzó, guanteletes y tizne | capucha de cuero con penacho de llama, barba y esclavina |

- El rig es `artillero` (en el Acto I, `artilleroRojo`: vivos y pompón rojos). Los puestos son
  looks del mismo dibujo: botafuego (el que apunta), `Atacador`, `Bala` y `Tenaza`. La elección
  está en `TD.artilleryLook` (`js/data.js`).
- **El cañón** se dibuja por código (`cannon`): las ruedas y la cureña siguen la puntería y la luz
  queda arriba aunque se espeje. La boca cae en `muzzle()` (24 u desde el pivote): no se cambia
  uno sin el otro.
- **La dotación** cambia de lado según adónde apunta. Al recargar, el del atacador se corre hacia
  afuera, caminando, y baquetea. Baquetear existe **solo de perfil**: siempre está de costado
  respecto del cañón.
- Los galones de nivel van más arriba que en las otras torres, porque la explanada es baja.
- El banderín de la rama Fuego es punzó liso: con franja de oro se lee como bandera española.
- Estados solo visuales: `buildT`, `castT` (metralla), `cheerT`; sin blancos, miran el campo;
  fuera de combate, agachados, rueda caída y caño vencido; al venderla, `desarme`.

---

## 5. Técnica

```
art-src/<personaje>.svg ──► scripts/export-art.js (resvg) ──► img/<personaje>.png
   (piezas y pivotes)                                    └──► js/rig-data.js (TD.RIG)
                                                                    │
                                         js/rig.js (pose y dibujo) ◄┘
                                              ▲
                              js/rig-chars.js (arma y poses, a mano)
```

- **SVG:** un grupo por vista (`view-side`, `view-front`, `view-back`) y dentro un grupo por pieza.
  Cada pieza se llama `<vista>-<pieza>` (`side-`, `front-`, `back-`) y declara su pivote con un
  círculo `pivot-<vista>-<pieza>` que no se renderiza. Los gestos (ojos, boca) llevan la clase
  `alt`: no se ven en el SVG pero se exportan. Brazos, piernas y arma se dibujan hacia abajo.
- **Exportar:** `npm install --no-save @resvg/resvg-js@2.6.2 && node scripts/export-art.js`.
- **Activar un personaje:** ver «Sumar un personaje», más abajo.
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
| Perfil | pierna atrás, brazo atrás, capa, pierna adelante, torso, cabeza, sombrero, arma, brazo adelante (con `hombro`, el arma al hombro va antes de la cabeza) |
| Frente | capa, piernas, torso, cabeza, sombrero, brazos, arma, manos |
| Espalda | arma, piernas, torso, brazos, mochila o capa, cabeza, sombrero |

- **Solape:** cada pieza se extiende 1,5 u bajo su padre para que no se abran huecos al rotar.
- **Resolución:** 3 px por `u` (incluido su `s`); héroes además un retrato a 6 px por `u`.
- **Tropa en masa (`lote: true` en el `look`):** la pose se redondea a cuadros fijos, cada cuadro
  se arma una vez y queda en caché (`frame()` en `rig.js`). Es obligatorio para todo lo que
  aparezca de a decenas: pieza por pieza son ~25 imágenes por soldado. Héroes y caídos no usan
  caché; los jinetes, solo si su rig declara `box` (gauchos y caballería). El dibujo tiene que entrar
  en `BOX`; si no entra (lanza, caballo), el rig declara su propia `box`. La caja es el límite, no
  lo que ocupa: cada cuadro se guarda recortado a su dibujo. Lo mide `REGLA` (`rig.js`), que
  entiende solo las llamadas de lienzo que hoy usan los rigs: si una pieza usa otra
  (`bezierCurveTo`, `rect`, `clip`), hay que sumarla ahí. El caché tiene un tope de píxeles y, al
  llenarse, se van los cuadros menos usados.
  Lo mismo con edificios: lo quieto se pinta una vez (`cuartelQuieto` en `art.js`) y en cada
  cuadro solo lo que se mueve.
- **Piezas fijas de la interfaz:** botones, placas, barras de madera, medallones e íconos de
  `skin.js` se pintan una vez y se copian (`S.pieza`, `fija`). Una pieza nueva que se repite se
  suma con `fija`: la clave lleva todo lo que cambia su aspecto y la caja, hasta donde llegan
  sombra y contorno. Lo que late o se mueve va aparte, trazado en cada cuadro (el banderín del solar).
- **Pausa:** el campo se copia de una foto (`drawField` en `ui.js`). Si algo puede cambiarlo con
  el juego en pausa, va en su clave.
- **Datos:** archivos `.js`, nunca JSON con `fetch` (no anda con `file://`). No usar
  `getImageData` sobre lienzos con imágenes locales.
- **Carga:** mientras un PNG no esté listo, se dibuja la versión actual por código. Eso permite
  migrar de a un personaje.
- **Dependencias:** resvg es solo de desarrollo; el juego sigue sin dependencias y sin servidor.
- **Audio:** grabaciones en `audio/`, con el sintetizador de `js/audio.js` como respaldo. Cómo funciona y qué
  tocar al cambiar un sonido: [BITACORA.md](BITACORA.md).
- **Publicación:** sumar `img` a `PUBLICAR` (`scripts/build.js`), listar cada archivo nuevo en
  `sw.js` y subir la versión del caché. `art-src/` y `tools/` no se publican.
- **Preview:** `tools/preview.html` muestra cada personaje × vista × animación, con zoom, tamaño
  real de celular y modo silueta.
- **Generados, no editar a mano:** `img/*.png`, `js/rig-data.js` y `js/mapa-data.js`.
- **Personajes ya migrados:** San Martín, Belgrano, Güemes, Patricios, Granaderos (a pie y montados),
  Tiradores, Gauchos (a pie y montados), Artilleros, las diez tropas enemigas de tierra, los nueve
  jefes montados y los cuatro barcos (lancha, bergantín, vapor y buque insignia).

### Lámina de referencia: San Martín

Cada columna es una animación en un instante; cada fila, una vista. En movimiento se ven en
`tools/preview.html`. La imagen es una captura de esa página (`?zoom=1.5&t=0.82`): si cambia el
dibujo, hay que volver a sacarla.

![San Martín: vistas y animaciones](img/sanmartin.png)

### Lámina de referencia: Belgrano

`tools/preview.html?rig=belgrano&zoom=1.5&t=0.82`

![Belgrano: vistas y animaciones](img/belgrano.png)

### Lámina de referencia: Güemes (jinete)

`tools/preview.html?rig=guemes&zoom=1.5&t=0.82`

![Güemes: vistas y animaciones](img/guemes.png)

### Lámina de referencia: Patricios y Granaderos

`tools/preview.html?rig=patricio&zoom=1.5&t=0.82` y `?rig=granadero`. Las mejoras son los looks
`patricio-guardia1` … `granadero-asalto3`; el jinete, `granaderoCab`.

![Patricios: vistas y animaciones](img/patricio.png)

![Granaderos: vistas y animaciones](img/granadero.png)

### Lámina de referencia: Tiradores

`tools/preview.html?rig=tirador&zoom=1.5&t=0.82`. Las mejoras son los looks `tirador-precision1` …
`tirador-cadencia3` (y los mismos con `tiradorAzul`). Las tres últimas columnas, apuntar, disparo
y recarga, solo aparecen en rigs con `gun`.

![Tiradores: vistas y animaciones](img/tirador.png)

### Lámina de referencia: Gauchos

`tools/preview.html?rig=gaucho&zoom=1.5&t=0.82` y `?rig=gaucho-montado`. Las mejoras son los looks
`gaucho-boleadoras1` … `gaucho-emboscada3` (cada uno también `-montado`, y lo mismo con
`gauchoAzul`).

![Gauchos: vistas y animaciones](img/gaucho.png)

![Gauchos montados: vistas y animaciones](img/gaucho-montado.png)

### Lámina de referencia: Artilleros

`tools/preview.html?rig=artillero&zoom=1.5&t=0.82`. Las mejoras son los looks `artillero-alcance1` …
`artillero-fuego3`; los demás puestos, `artilleroAtacador`, `artilleroBala` y `artilleroTenaza`
(y todos con `Rojo`). La columna «baquetear» solo aparece en rigs con `ram`.

![Artilleros: vistas y animaciones](img/artillero.png)

### Tropa enemiga

Diez rigs de a pie o a caballo, hechos con las mismas piezas y pivotes que Patricios, Tiradores y
Granaderos: cambian paleta, sombrero, torso, arma y accesorios. Todos van con `k` y `lote`
(`js/data.js` los pone a todo enemigo con `rig`).

| Enemigo | Rig | Qué lo distingue |
|---|---|---|
| Casaca roja | `casaca` | shako cilíndrico, fusil al hombro (`hombro`) |
| Infante realista | `realista` | bicornio con divisa punzó, coleta |
| Soldado francés | `frances` | shako acampanado, charreteras rojas, bigote |
| Explorador | `explorador` | gorro caído, encorvado (`hunch`), sable corto |
| Caballería ligera | `caballeria` | jinete: shako con penacho dorado, sable |
| Infantería pesada | `pesado`, `pesadoBrit`, `pesadoFr` | gorro de pelo, torso ancho; las otras naciones son `tinte` |
| Cazador | `cazador` | penacho verde, fusil largo (`gun`): apunta, patea y recarga |
| Cirujano | `cirujano` | anteojos, delantal y maletín (pega a maletinazos) |
| Infiltrado | `infiltrado` | capa larga (pieza `capa`), ala ancha, daga |
| Veterano | `veterano` | gorro de pelo con penacho, bigote cano, galones y medallas |

- La capa es una pieza del SVG (`side-`, `front-`, `back-capa`, pivote en los hombros): se mece
  con el paso y de perfil queda detrás de la pierna de adelante.
- El `gun` del cazador hace que la boca del fusil caiga en `muzzle()` con la escala de tropa.
- Estados solo visuales en `Enemy`: `spawnT` (aparece), `castT` (cirujano, infiltrado, veterano),
  `reloadT` (cazador), `burn` (gesto y tinte cálido). Frenado: boleadoras en las piernas.
- En el perfil la paleta y el contorno son los de la sección 1; el mismo dibujo sirve para la
  Enciclopedia, a tamaño completo.

Lámina (columnas: quieto, caminar y guardia de perfil, frente y espalda; capturas con
`tools/preview.html`, que también muestra cada uno por separado):

![Enemigos de tierra](img/enemigos.png)

### Jefes montados

Un solo dibujo (`art-src/jefe.svg`, sobre el caballo y los pivotes de la caballería) para los nueve.
El uniforme, el penacho y el pelaje salen de `tinte` al exportar (`jefe1.png` … `jefe10.png`). Van a
`s` 1,7 con `k` de tropa y **sin** `lote`: hay uno por batalla y se arma pieza por pieza.

```
 todos     bicornio grande con penacho · charreteras · medallas · bigote · arreos galoneados
 mayores   + capa galoneada · penachos en las puntas del bicornio      (jefe3 y jefe8: capa `_m`)
```

| Jefe | Casaca | Vivos | Penacho | Caballo |
|---|---|---|---|---|
| `jefe1` Capitán británico | rojo británico | blanco | blanco | zaino |
| `jefe2` Mayor británico | rojo británico | oro | blanco | zaino |
| `jefe3` Brigadier británico | rojo británico | oro | blanco | tordo |
| `jefe4` Coronel realista | punzó | oro | oro | zaino |
| `jefe5` Capitán de desembarco | punzó | blanco | oro | moro |
| `jefe6` Jefe de avanzada | realista oscuro | oro | blanco | pardo |
| `jefe7` Brigadier realista | punzó | oro | blanco | zaino |
| `jefe8` General realista | punzó | oro | blanco | tordo |
| `jefe10` Coronel de desembarco | azul francés | oro | rojo | zaino |

Pelajes: zaino = madera y cuero (`#6b4a2b` `#4a3320` `#2a1c12`), tordo = paño blanco, moro =
cuero negro, pardo = pardo.

- Pelean a sablazos; en la última fase tiran a las torres con pistola de arzón (`pistol`), solo de
  perfil, y la boca cae en `muzzle()` (`js/entities.js`).
- Al cambiar de fase encabritan el caballo (`castT`).

Lámina (perfil quieto, al galope y en guardia; frente y espalda). `tools/preview.html?rig=jefe3`
muestra además la columna «pistola».

![Jefes montados](img/jefes.png)

### Barcos

Por código (`barco()` en `js/draw.js`), solo de perfil: tinta, 3 tonos planos y luz cenital.
Arboladura, casco, rueda (6 posiciones) y cañón se pintan una vez por nación y tamaño (`sprite()`);
por cuadro solo se trazan la bandera, los remos y la espuma. Los cañones retroceden y hacen cabecear
el casco al tirar. No redibujar por cuadro piezas de 3 tonos: cada una lleva un `clip`, y es caro.

| Barco | Silueta | Vivo |
|---|---|---|
| Lancha cañonera | baja, dos remeros, una vela y cañón a proa | nación |
| Bergantín | dos palos con velas cuadradas, foque, casco a cuadros | nación |
| Vapor de guerra | chimenea, rueda de paletas con tambor, velas aferradas | nación |
| Buque insignia (jefes navales 11 y 12) | tres palos, dos cubiertas de cañones, rueda y chimenea, popa con ventanas y farol, águila de proa, almirante | nación |

El jefe tiene que leerse sin barra de vida: más palos, oro (solo él lo lleva), almirante con
bicornio y un cabeceo más lento que el de los barcos chicos.

En el mapa van a `TD.ESCALA.barco`; la barra de vida, el humo, el destello y el hundimiento usan el
mismo `k`. La nación sale de la bandera del `look` (`uk` roja, `fr` azul).

![Barcos](img/barcos.png)

### Qué va en cada archivo

| Archivo | Contiene | ¿Se edita? |
|---|---|---|
| `art-src/<personaje>.svg` | dibujo de las piezas y pivotes | a mano |
| `js/rig-chars.js` | arma, agarre y puntos clave de las poses | a mano |
| `js/escenario.js`, `js/escenario-acto2.js`, `js/escenario-acto3.js`, `js/escenario-resistencia.js` | el terreno ilustrado de cada batalla | a mano |
| `js/rig.js` | caminata, golpe, gestos y orden de dibujo, comunes a todos | solo para cambiar todos |
| `js/rig-data.js`, `img/*.png` | recortes, pivotes y hojas | no, se generan |

Las animaciones no son cuadros dibujados: `rig.js` mueve las piezas alrededor de sus pivotes.
Los largos de brazos y piernas salen de la distancia entre pivotes del perfil.

### Piezas

`-a` es el brazo del arma y la pierna de adelante; `-b`, el otro lado.

| Grupo | Piezas | Vistas |
|---|---|---|
| Piernas | `muslo-`, `pantorrilla-`, `bota-` (`a` y `b`) | las 3 |
| Brazos | `brazo-`, `antebrazo-`, `mano-` (`a` y `b`) | las 3 |
| Cuerpo | `torso`, `cabeza`, `sombrero` | las 3 |
| Cara | `cara`, `ojos`, `boca`, `boca-grito`, `ojos-cerrados`, `ojos-dolor`, `ojos-mareo` | perfil y frente |
| Arma | la que diga `weapon.piece` | perfil (sirve para las 3) |
| Ojos al apuntar | `ojos-apunta` (solo rigs con `gun`) | perfil y frente |
| Herramientas | `side-botafuego`, `side-atacador`, `side-bala`, `side-tenaza` (artillero) | perfil (sirve para las 3) |
| Opcionales | `faldon`, `vaina`, `capa`, `charretera` (perfil), `charretera-a` y `-b` | según el uniforme |
| Mano libre | la que diga `off.piece` (el asta) | perfil (sirve para las 3) |

### Poses (`keys`)

Cada punto es `[puño x, puño y, ángulo del arma, puño libre x, y]`, para perfil (`side`) y para
frente y espalda (`front`). `x` positivo va hacia adelante (o el lado del arma), `y` negativo
hacia arriba desde los pies; ángulo 0 adelante, -90 arriba, 90 abajo.

| Pose | Cuándo se usa |
|---|---|
| `idle` | quieto |
| `walk` | caminando |
| `guard` | en guardia |
| `raise` | anticipación del golpe |
| `hit` | cuadro del daño |
| `follow` | recuperación |
| `up` | habilidad y festejo, arma en alto |
| `point` | segunda parte de la habilidad, señalando |
| `cheerB` | puño libre en el festejo (solo `[x, y]`) |
| `limp` | aturdido |
| `down` | caído |

### Algo en la mano libre (`off`)

Para banderas y estandartes. El asta es una pieza del SVG, con el pivote en el puño y dibujada
hacia abajo, como las armas. El paño **no** se dibuja en el SVG: `rig.js` lo arma por código para
que flamee (más al caminar, y cuelga un poco al estar quieto).

| Campo | Qué es |
|---|---|
| `piece` | nombre de la pieza del asta |
| `top` | u desde el puño hasta donde empieza el paño |
| `cloth` | `[ancho, alto]` del paño, en u |
| `colors` | tres franjas, de arriba hacia abajo, de la paleta |

Con `off`, cada pose suma un 6.º valor (el ángulo del asta; -90 es vertical), el brazo casi no
se mece al caminar y la bandera se dibuja detrás del cuerpo. La de Belgrano es celeste y blanca
sin sol en todos los actos: es la de 1812.

### Jinetes (`horse`)

El jinete usa las mismas piezas y poses que un soldado de a pie, achicado y sentado en la montura.
El caballo son piezas aparte en el mismo SVG, con el prefijo `h-` y el origen en el suelo, debajo
de su centro:

| Vista | Piezas del caballo |
|---|---|
| perfil | `h-cuerpo`, `h-cuello`, `h-cabeza`, `h-cola`, `h-montura`, `h-pata-` y `h-cana-` (`del`, `tras`, y sus `-b` del lado lejano) |
| frente y espalda | `h-cuerpo`, `h-cabeza`, `h-montura`, `h-pata`, `h-pata-b` (y `h-cola` de espaldas) |

Además: `poncho` (también se dibuja en los de a pie que la traen) y `poncho-vuelo` de perfil, que
se levanta al galopar.

| Campo de `horse` | Qué es |
|---|---|
| `stride` | u que avanza en un ciclo de galope (así las patas no patinan) |
| `seat` | altura de la montura (negativa) |
| `rider` | escala del jinete |

- La habilidad y el festejo encabritan el caballo; no hace falta nada en `keys`.
- Las riendas van de la mano al freno y siguen a la cabeza (`bocado`, en `rig.js`).
- Al caer, el jinete va al piso y el caballo se va al trote. `juice.js` le pasa `fallT`.
- `weapon.flag` pone una banderola en la lanza (mismos campos que `off`, más `point`). Si el `look`
  trae `flag`, manda ese: sirve para que cambie con la rama, a pie o montado.
- Un arma con `trail: null` pincha: dibuja rayas de estocada en vez de medialuna.
- `granadero.svg` trae sus piezas `h-*`: `granaderoCab` es el mismo dibujo, montado
  (`sheet: 'granadero'`). La caballería realista es otro SVG con las mismas piezas.

### Equipo por mejora (`gear`)

Una mejora no redibuja al soldado: apoya piezas encima.

```
 <vista>-<pieza>          base
 <vista>-<pieza>_<clave>  capa que se dibuja arriba, con el mismo pivote de la base
 look: { gear: ['g1', 'g2'] }   qué claves se prenden, de abajo hacia arriba
```

Claves de hoy: `g1`–`g3` (Guardia), `a1`–`a3` (Asalto), `p1`–`p3` (Precisión), `c1`–`c3`
(Cadencia), `b1`–`b3` (Boleadoras), `e1`–`e3` (Emboscada), `r1`–`r3` (Alcance) y `f1`–`f3`
(Fuego). Cada nivel suma sobre el anterior. Si una capa reemplaza algo (un penacho por otro), tiene
que taparlo entero. Cuando no puede taparlo (un pañuelo es más chico que el gorro de manga),
`swap: { sombrero: ['f2'] }` hace que la capa **reemplace** a la base.

### Otros campos de `rig-chars.js`

| Campo | Qué es |
|---|---|
| `sheet` | usa el dibujo de otro personaje (mismo SVG, distintas poses o caballo) |
| `twoHand` | arma a dos manos: el brazo libre casi no se mece |
| `overHand` | la mano libre se redibuja encima de lo que sostiene |
| `hombro` | de perfil, el arma que apunta hacia atrás pasa por detrás de la cabeza |
| `hunch` | cuánto va encorvado (radianes de inclinación del torso) |
| `box` | caja del cuadro cacheado, medida sobre todas las poses (los enemigos: `CAJAS`) |
| `swap` | piezas que una clave de `gear` reemplaza en vez de tapar |
| `ram` | `{ x, y, push }`: baquetear. El `look` pasa `ram` (0–1, o -1) y `ramA` (ángulo) |
| `weapon.trail: false` | lo que se empuña no es un arma: sin rayas de golpe |
| `weapon.reach` | u desde el puño hasta la punta, para las rayas de estocada |
| `weapon.bolas` | boleadoras: las dibuja `rig.js` (cuelgan, revolean con `wind` y `cast`, y salen con el golpe) |
| `gun` | arma de fuego: activa apuntar, retroceso y recarga (ver abajo) |
| `pistol` | `{ piece, x, y, reach, len }`: pistola de jinete. Hombro, largo hasta la boca y del puño a la boca, en u del jinete |
| `oficial` | el jinete lleva `charretera` y, si la mejora la trae, `capa` (también montado) |

`gun` es `{ x, y, len, grip, fore, load }`: pivote del hombro (`x`, `y`), largo hasta la boca,
distancia de cada mano sobre el fusil (`grip`, `fore`) y dónde se sostiene al recargar
(`load.side`, `load.front`). Quien dibuja pasa en el `look` `aimUp` (0–1, cuánto está apuntando),
`aimA` (ángulo), `kick` (retroceso), `antic` (anticipación) y `reload` (0–1, o -1).

### Sumar un personaje

1. `art-src/<personaje>.svg`: copiar `sanmartin.svg` y redibujar, respetando los nombres.
2. `scripts/export-art.js`: sumarlo a `PERSONAJES` y correrlo.
3. `js/rig-chars.js`: sumar su entrada (`weapon`, `grip`, `keys`).
4. `js/data.js`: `rig: '<personaje>'`, `hBar` y `k` (escala en el mapa) en su `look`.
5. `sw.js`: listar sus PNG y subir la versión del caché.
6. `tools/preview.html`: revisar todo, y después la sección 6.

**Lo que `rig.js` todavía no resuelve:** barcos (van por código, ver arriba).
Fuera de los rigs con `gun`, la mano libre tampoco sigue al arma cuadro a cuadro (va por las
`keys`). El primer personaje que necesite alguno de esos tiene que sumarlo al motor.

---

## 6. Chequeo obligatorio antes de decir «listo»

- [ ] `node scripts/build.js` sin errores.
- [ ] Simuladores de `tools/balance` corren y el balance es igual al de antes (misma semilla).
- [ ] Juego abierto en navegador, consola sin errores, por `file://` **y** por servidor.
- [ ] Capturas de cada personaje × vista × animación, **miradas**: sin piezas sueltas, pivotes
      corridos ni partes tapadas.
- [ ] Rendimiento en la oleada más grande (más unidades): tiempo de cuadro medio y p95, contra
      la medición hecha **antes** del cambio.
- [ ] Informe: qué se probó, qué no se pudo y qué probar a mano.

## 7. Git

Rama nueva, commit y push. **Sin pull request ni merge**: eso lo hace el autor del repo.
