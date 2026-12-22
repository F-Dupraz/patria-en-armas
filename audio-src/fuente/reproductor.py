"""Arma reproductor.html en un solo archivo (sirve con doble clic). Uso: reproductor.py"""
import base64, glob, json, os, sys

aca = os.path.dirname(os.path.abspath(__file__)); src = os.path.dirname(aca); raiz = os.path.dirname(src)
D = json.load(open(src + '/manifiesto.json'))
D['gananciaMusica'] = -6      # nivel propuesto de la música respecto de los efectos (dB)
D['difBatalla'] = 7.5           # el motor actual, música y efectos juntos, llevado a la sonoridad del nuevo
# lufs: lo medido del tema actual que ocupa ese lugar
D['temas'] = [
    dict(nombre='1 · Menú y mapa: zamba', nota='6/8 en La menor. Criolla, flauta, violín y bombo.', capas=['menu'], viejo='menu', nivel=0, lufs=-27.8),
    dict(nombre='2 · Acto I (1806-1807): marcha', nota='Pífanos y tambores, en Re mayor. Con la oleada entran metales y redoblantes.', capas=['acto1-calma', 'acto1-oleada'], viejo='battle', lufs=-30.5),
    dict(nombre='3 · Acto II (1812-1818): épica criolla', nota='Aire de chacarera en Mi menor. Con la oleada, cornos y trompetas.', capas=['acto2-calma', 'acto2-oleada'], viejo='battle', lufs=-30.5),
    dict(nombre='4 · Acto III (1845): milonga oscura', nota='Re menor, bombo adelante y un yunque que hace de cadenas.', capas=['acto3-calma', 'acto3-oleada'], viejo='battle', lufs=-30.5),
    dict(nombre='5 · Jefe: malambo', nota='Do menor a contrarreloj, con duelo de bombos.', capas=['jefe'], viejo='battle', nivel=2, lufs=-30.5)]
D['orden'] = [l.split('|') for l in '''shot|disparo de fusil
cannon|cañonazo
boom|explosión o bala que pica
slash|sablazo
hit|bala que pega
die|cae un enemigo
coin|oro por enemigo
bola|boleadoras
splash|bala al agua, salpicadura
click|botones
pause|pausa
resume|seguir
build|construir torre
upgrade|mejorar torre
sell|vender torre
deny|no alcanza el oro
ready|habilidad lista
ability|habilidad del héroe o la torre
horn|carga, llamada
levelup|sube de nivel el héroe
life|se pierde una vida
alarm|se pierde una vida y quedan 5 o menos
disabled|torre fuera de combate
langostas|manga de langostas
wave|empieza la oleada
wavefinal|última oleada
waveclear|oleada superada
boss|llega el jefe
medal|medalla nueva
star|estrellas del resultado (1, 2 y 3)
win|victoria
lose|derrota'''.split('\n')]
assert sorted(o[0] for o in D['orden']) == sorted(D['efectos'])
b64 = ',\n'.join('%s:"%s"' % (json.dumps('/'.join(f.split('/')[-2:])), base64.b64encode(open(f, 'rb').read()).decode()) for f in sorted(glob.glob(raiz + '/audio/*/*.m4a') + glob.glob(src + '/comparacion/*.m4a')))
h = open(aca + '/reproductor.html').read()
motor = open(raiz + '/js/audio.js').read(); assert '</script' not in motor
h = h.replace('/*MOTOR*/', motor).replace('/*DATOS*/', json.dumps(D, ensure_ascii=False)).replace('/*AUDIO*/', b64)
open(src + '/reproductor.html', 'w').write(h); print('reproductor.html: %.1f MB' % (len(h.encode()) / 1e6))
