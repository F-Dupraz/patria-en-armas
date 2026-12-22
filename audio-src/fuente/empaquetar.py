"""WAV máster -> M4A (AAC) + manifiesto. Uso: empaquetar.py CARPETA CARPETA_ACTUAL

Escribe audio/musica y audio/efectos (lo que se publica), js/audio-datos.js (lo que lee el juego) y
audio-src/manifiesto.json (medidas). CARPETA_ACTUAL: el sonido sintetizado, renderizado a .f32 mono.

Música: el M4A lleva 0,25 s del final del loop antes, y 0,25 s del principio después. El tramo
[loopStart, loopEnd] es exacto, y como el contenido es periódico da igual cuánto retardo agregue
el decodificador AAC de cada navegador: la unión siempre cae sobre material idéntico.

El AAC deja un ruido distinto en cada copia, así que `union` busca dentro de ese colchón el instante en
que las dos copias coinciden mejor. Calma y oleada comparten punto: si no, se desfasan.
Sin PNS: con él cada decodificador inventa su propio ruido y los picos dejan de ser previsibles.
Efectos: el AAC también mueve los picos; la ganancia se corrige hasta que el M4A ya decodificado dé -3.
"""
import glob, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import soundfile as sf
from motor import *
from efectos import E as EFECTOS, nombres
from scipy.signal import lfilter

COLA = 0.25
dest, act = sys.argv[1:3]
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sal = RAIZ + '/audio'
for d in ('musica', 'efectos'): os.makedirs(os.path.join(sal, d), exist_ok=True)


def fuerza(x):
    """Sonoridad de un efecto: el máximo RMS ponderado K en ventanas de 100 ms (dB)."""
    if x.ndim == 1: x = x[:, None]
    m = pyln.Meter(SR); y = np.pad(x, ((0, 4800), (0, 0))).astype('float64')
    for f in m._filters.values(): y = lfilter(f.b, f.a, y, axis=0)
    e = np.convolve((y ** 2).mean(1), np.ones(4800) / 4800); return 10 * np.log10(e.max() + 1e-12)


def codificar(x, fn, kb):
    p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'aac', '-aac_pns', '0', '-b:a', kb, '-movflags', '+faststart', '-map_metadata', '-1', fn],
                       input=x.astype('<f4').tobytes(), capture_output=True)
    if p.returncode: sys.exit(p.stderr.decode())


def decodificar(fn):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', fn, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True)
    return np.frombuffer(p.stdout, '<f4').reshape(-1, 2).astype('float64')


def union(xs, n):
    """Muestra t (dentro del colchón) donde x[t] y x[t+n] más se parecen, en valor y pendiente, para todas las capas."""
    a, b = int(.02 * SR), int(2 * COLA * SR - .02 * SR); c = 0
    for x in xs: c = np.maximum(c, np.abs(x[a:b] - x[a + n:b + n]).max(1))
    return a + 4 + int(np.argmin(np.convolve(c, np.ones(8), 'valid')))


def musica(f):
    x, r = sf.read(f, dtype='float64'); n = os.path.basename(f)[:-4]; k = int(COLA * SR)
    codificar(np.concatenate([x[-k:], x, x[:k]]), '%s/musica/%s.m4a' % (sal, n), '128k')
    return n, dict(archivo='musica/%s.m4a' % n, loopStart=COLA, loopEnd=COLA + len(x) / SR, duracion=len(x) / SR)


def efec(a):
    nom, fn = a; x, r = sf.read('%s/wav/efectos/%s.wav' % (dest, fn), dtype='float64')
    m = '%s/efectos/%s.m4a' % (sal, fn)

    def prueba(g):
        codificar(x * g, m, '160k'); y = decodificar(m); return abs(pico_real(y) + 3), g, pico_real(y), y
    mejor = prueba(1.0)
    for k in range(14):                     # con ruido corto (slash) el pico salta: se guarda el mejor intento
        if mejor[0] < .2: break
        mejor = min(mejor, prueba(mejor[1] * 10 ** ((-3 - mejor[2]) / 20 * (.9 if k < 4 else .15 * (k - 3)))), key=lambda q: q[0])
    y = prueba(mejor[1])[3]
    return nom, fn, fuerza(y)


with ThreadPoolExecutor(4) as ex:
    M = dict(ex.map(musica, sorted(glob.glob(dest + '/wav/*.wav'))))
    F = list(ex.map(efec, [(n, fn) for n in EFECTOS for fn, _ in nombres(n)]))
for g in [[n for n in M if n.startswith(a)] for a in ('menu', 'acto1', 'acto2', 'acto3', 'jefe')]:
    n = round(M[g[0]]['duracion'] * SR); t = union([decodificar('%s/%s' % (sal, M[k]['archivo'])) for k in g], n)
    for k in g: M[k].update(loopStart=t / SR, loopEnd=(t + n) / SR)
ef = {}
for n in EFECTOS:
    a = fuerza(np.fromfile('%s/%s.f32' % (act, n), '<f4').astype('float64')); v = [q for m, _, q in F if m == n]
    ef[n] = dict(archivos=['efectos/%s.m4a' % fn for m, fn, _ in F if m == n], actual=round(a, 1), nuevo=round(float(np.mean(v)), 1))
# volumen sugerido por rol (sonoridad buscada, dB): lo que se repite va abajo, lo que avisa va arriba
META = dict(click=-30, pause=-26, resume=-26, build=-22, upgrade=-19, sell=-22, coin=-31, deny=-22, ready=-23,
            shot=-24, cannon=-16.5, boom=-19.5, bola=-26, hit=-29, slash=-24, die=-25, splash=-21, disabled=-18, langostas=-25,
            horn=-18, ability=-18, life=-18, alarm=-17, levelup=-17, medal=-17, wave=-17, wavefinal=-15.5, waveclear=-18,
            boss=-14.5, win=-15.5, lose=-17, star=-19)
for n, e in ef.items(): e['volumen'] = round(min(1, 10 ** ((META[n] - e['nuevo']) / 20)), 3)
json.dump(dict(musica=M, efectos=ef), open(RAIZ + '/audio-src/manifiesto.json', 'w'), indent=1, ensure_ascii=False)
import datos; datos.escribir(RAIZ)
tot = sum(os.path.getsize(f) for f in glob.glob(sal + '/*/*.m4a'))
print('M4A: %d archivos, %.2f MB' % (len(glob.glob(sal + '/*/*.m4a')), tot / 1e6))
for n, e in ef.items(): print('%-10s actual %6.1f  nuevo %6.1f  volumen %.2f' % (n, e['actual'], e['nuevo'], e['volumen']))
