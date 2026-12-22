"""Renderiza los temas: MIDI -> WAV máster (24 bits, 48 kHz). Uso: render.py CARPETA [nombre...]"""
import json, os, sys, time
from concurrent.futures import ProcessPoolExecutor
import soundfile as sf
from motor import *
import temas

P, S_, H = PeakFilter, LowShelfFilter, HighShelfFilter
# por instrumento: paneo, envío a sala (dB), pasaaltos, ecualización
BASE = {
    'criolla': dict(pan=-.28, sala=-13, hp=75, eq=[P(220, -2, .9), H(5000, 2)]),
    'flauta': dict(pan=.12, sala=-8, hp=200), 'flauta_e': dict(pan=.12, sala=-8, hp=200, eq=[P(2500, 1.5, .8)]),
    'piccolo': dict(pan=-.1, sala=-8, hp=350, eq=[P(3500, -2.5, .8), H(7000, -2)]), 'fagot': dict(pan=.2, sala=-9, hp=70, eq=[P(900, 2, .8)]),
    'violin': dict(pan=-.22, sala=-8, hp=180, eq=[P(3000, -1.5, 1)]), 'violines': dict(pan=-.35, sala=-9, hp=170), 'violines_s': dict(pan=-.35, sala=-11, hp=170),
    'violines_t': dict(pan=-.3, sala=-9, hp=170), 'violas': dict(pan=.2, sala=-9, hp=120), 'violas_s': dict(pan=.22, sala=-11, hp=120),
    'chelos': dict(pan=.32, sala=-10, hp=60), 'chelos_s': dict(pan=.3, sala=-12, hp=60, eq=[P(250, -2, 1), P(2200, 2, .8)]), 'chelos_t': dict(pan=.3, sala=-10, hp=60),
    'contra': dict(pan=.12, sala=-15, hp=35), 'contra_p': dict(pan=.06, sala=-17, hp=35, eq=[P(800, 2, .8)]), 'contra_s': dict(pan=.1, sala=-15, hp=35),
    'corno': dict(pan=-.24, sala=-7, hp=90, eq=[P(1500, 2, .8)]), 'corno_s': dict(pan=-.24, sala=-8, hp=90),
    'trompeta': dict(pan=.24, sala=-9, hp=170, eq=[H(6000, -1)]), 'trompeta_s': dict(pan=.24, sala=-9, hp=170),
    'trombon': dict(pan=.34, sala=-9, hp=60), 'trombon_s': dict(pan=.34, sala=-10, hp=60), 'tuba': dict(pan=.1, sala=-12, hp=35), 'tuba_s': dict(pan=.1, sala=-12, hp=35),
    'timbal': dict(pan=-.05, sala=-10, hp=45),
    'bombo': dict(pan=0, sala=-13, hp=38, eq=[P(2500, 2, .8)]), 'aro': dict(pan=.14, sala=-7, hp=220, humano=3, eq=[P(3500, -4, .7), H(6000, -6)]),
    'caja': dict(pan=-.14, sala=-12, hp=130, eq=[P(400, -2, 1), H(5000, 3)]), 'cuerda': dict(pan=-.1, sala=-13, hp=110, eq=[P(3500, 4, .7)]),
    'tambor': dict(pan=.18, sala=-13, hp=60, eq=[P(2500, 3, .8)]), 'marcha': dict(pan=.03, sala=-13, hp=38, eq=[P(2000, 3, .8)]),
    'gran': dict(pan=0, sala=-12, hp=30), 'tom': dict(pan=.2, sala=-12, hp=60), 'platos': dict(pan=.05, sala=-10, hp=250),
    'crece2': dict(pan=.05, sala=-10, hp=300), 'gong': dict(pan=-.1, sala=-10, hp=40), 'yunque': dict(pan=-.3, sala=-8, hp=300, eq=[H(6000, -4)]), 'shaker': dict(pan=.3, sala=-14, hp=800),
}
# rol de cada pista: sonoridad relativa a la melodía (dB)
NIVEL = {
    'menu': {'criolla.punteo': 0, 'criolla.acomp': -4.5, 'flauta_e': 0, 'violin': -.5, 'violines': -2, 'flauta': -7, 'violas': -7, 'violas.col': -12, 'chelos': -10, 'contra_p': -6, 'bombo': -5, 'aro': -20},
    'acto1-calma': {'piccolo': -2, 'flauta': 0, 'violas': -8, 'violas.col': -12, 'chelos': -11, 'contra_p': -5, 'criolla': -6, 'caja': -10, 'marcha': -7},
    'acto1-oleada': {'piccolo': -.5, 'piccolo.2': -5, 'trompeta': -2, 'trompeta.2': -6, 'corno': -1, 'violines': -4, 'caja': -4, 'cuerda': -4, 'marcha': -3, 'tambor': -7, 'platos': -10,
                     'tuba_s': -5, 'chelos_s': -9, 'trombon_s': -9, 'corno_s': -9, 'violas': -12, 'chelos': -12},
    'acto2-calma': {'flauta_e': 0, 'violin': -5, 'violines': 0, 'violas': -7, 'chelos.mel': -1, 'criolla': -4.5, 'bombo': -5, 'aro': -23, 'contra_p': -6, 'violas.col': -11, 'chelos': -10, 'contra': -11},
    'acto2-oleada': {'corno': 0, 'violas': -5, 'trompeta': 0, 'trompeta.2': -5, 'violines': -1, 'flauta': -5, 'trombon': -4, 'piccolo': -8, 'criolla': -7, 'bombo': -2, 'aro': -17, 'caja': -9,
                     'violas_s': -10, 'chelos_s': -7, 'contra_s': -7, 'platos': -9, 'timbal': -7, 'crece2': -10, 'tuba': -7, 'violas.col': -12, 'chelos': -11, 'tambor': -6},
    'acto3-calma': {'fagot': 0, 'violin': 0, 'chelos.mel': 0, 'flauta': -7, 'criolla': -4, 'contra_p': -5, 'bombo': -2.5, 'aro': -25, 'yunque': -16, 'violas.col': -10, 'chelos': -9, 'chelos_t': -9, 'contra': -9},
    'acto3-oleada': {'corno': 0, 'violas': -5, 'violines': -1, 'trompeta': -5, 'trombon': -3, 'bombo': -.5, 'aro': -20, 'gran': -6, 'tambor': -7, 'caja': -9, 'yunque': -10, 'platos': -10, 'crece2': -10,
                     'chelos_s': -5, 'contra_s': -6, 'violas_s': -10, 'tuba': -6, 'timbal': -7, 'violas.col': -11, 'violines.col': -11, 'violines_t': -7, 'chelos_t': -7},
    'jefe': {'trombon': 1.5, 'corno': 1.5, 'trompeta': 2.5, 'trompeta.2': -5, 'violines': 2.5, 'violines.8': -2, 'piccolo': -6, 'bombo': -.5, 'aro': -15, 'gran': -6, 'tom': -1, 'tambor': -2, 'caja': -8, 'platos': -9,
             'crece2': -9, 'gong': -9, 'chelos_s': -4, 'contra_s': -6, 'violas_s': -9, 'violines_s': -10, 'tuba': -6, 'trombon_s': -3, 'corno_s': -5, 'trompeta_s': -4, 'timbal': -5,
             'violines_t': -8, 'chelos_t': -8, 'violas': -11, 'chelos': -10},
}
# sonoridad final y sala por pieza. La calma va 1 dB debajo de la oleada: subir de capa tiene que sentirse.
FINAL = {'menu': (-18, 1.7, 2), 'acto1-calma': (-18.7, 1.4, 2.5), 'acto1-oleada': (-17.7, 1.3, 2), 'acto2-calma': (-18.7, 1.9, 4), 'acto2-oleada': (-17.7, 1.8, 2.5),
         'acto3-calma': (-18.7, 2.3, 3.5), 'acto3-oleada': (-17.7, 2.0, 2.5), 'jefe': (-17.5, 1.7, 2.5)}


def uno(arg):
    dest, nom, seg = arg; t0 = time.time()
    m = {p: dict(BASE[p.split('.')[0]], nivel=n) for p, n in NIVEL[nom].items()}
    L = int(round(seg * SR)); obj, rt, br = FINAL[nom]; det = {}
    x = mezclar(os.path.join(dest, 'midi', nom + '.mid'), m, L, obj, rt, brillo=br, detalle=det)
    sf.write(os.path.join(dest, 'wav', nom + '.wav'), x, SR, subtype='PCM_24')
    if os.environ.get('PISTAS'):
        os.makedirs(os.environ['PISTAS'], exist_ok=True)
        np.savez_compressed(os.path.join(os.environ['PISTAS'], nom + '.npz'), **det)
    return nom, L, lufs(x), pico_real(x), time.time() - t0


if __name__ == '__main__':
    dest = sys.argv[1]; pedido = sys.argv[2:]
    for d in ('midi', 'wav'): os.makedirs(os.path.join(dest, d), exist_ok=True)
    tr = []
    for f in temas.TODOS:
        for c in f():
            c.guardar(os.path.join(dest, 'midi'), 240 if c.c == 6 else 120)
            if not pedido or c.nombre in pedido: tr.append((dest, c.nombre, c.seg))
    indice()
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(uno, tr): print('%-13s %8d muestras  %6.2f LUFS  %5.2f dBTP  (%.0f s de render)' % r, flush=True)
