"""Banco de samples: qué archivos usa cada instrumento, con afinación medida (no la del nombre).

Los samples NO están en el repo. BANCO apunta a la carpeta que contiene los clones de:
  sgossner/vsco-2-ce, sgossner/vcsl, facebookincubator/meta-open-sound,
  lavenderdotpet/cc0-public-domain-sounds
y freesound/451314_197130.ogg (bombo legüero, ver bombo.py)
"""
import glob, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf, soxr

SR = 48000
BANCO = os.environ.get('BANCO', '/home/user')
CACHE = os.environ.get('CACHE', '/tmp/audio-cache')
VS = 'sgossner/vsco-2-ce/'
VC = 'sgossner/vcsl/'
MN = 'facebookincubator/meta-open-sound/systems/instruments/meta-nylon-guitar/ogg/'
STR = VC + 'Membranophones/Struck Membranophones/'
IDI = VC + 'Idiophones/Struck Idiophones/'

# afinados: nombre -> (patrón, tipo)   tipo: sus (se sostiene) | cor (corto) | pul (pulsado, cae solo)
AFINADOS = {
    'piccolo':   (VS + 'Woodwinds/Piccolo/Sus/*.wav', 'sus'),
    'piccolo_s': (VS + 'Woodwinds/Piccolo/Stac/*.wav', 'cor'),
    'flauta':    (VS + 'Woodwinds/Flute/susvib/*.wav', 'sus'),
    'flauta_e':  (VS + 'Woodwinds/Flute/expvib/*.wav', 'sus'),
    'fagot':     (VS + 'Woodwinds/Bassoon/vib/*.wav', 'sus'),
    'corno':     (VS + 'Brass/F Horn/sus/*.wav', 'sus'),
    'corno_s':   (VS + 'Brass/F Horn/stac/*.wav', 'cor'),
    'trompeta':  (VS + 'Brass/Trumpet/sus/*.wav', 'sus'),
    'trompeta_s':(VS + 'Brass/Trumpet/stac/*.wav', 'cor'),
    'trombon':   (VS + 'Brass/Tenor Trombone/sus/*.wav', 'sus'),
    'trombon_s': (VS + 'Brass/Tenor Trombone/stac/*.wav', 'cor'),
    'tuba':      (VS + 'Brass/Tuba/sus/*.wav', 'sus'),
    'tuba_s':    (VS + 'Brass/Tuba/stac/*.wav', 'cor'),
    'violines':  (VS + 'Strings/Violin Section/susVib/*.wav', 'sus'),
    'violines_s':(VS + 'Strings/Violin Section/Spic/*.wav', 'cor'),
    'violines_t':(VS + 'Strings/Violin Section/Trem/*.wav', 'sus'),
    'violas':    (VS + 'Strings/Viola Section/susvib/*.wav', 'sus'),
    'violas_s':  (VS + 'Strings/Viola Section/spic/*.wav', 'cor'),
    'chelos':    (VS + 'Strings/Cello Section/susvib/*.wav', 'sus'),
    'chelos_s':  (VS + 'Strings/Cello Section/spic/*.wav', 'cor'),
    'chelos_t':  (VS + 'Strings/Cello Section/trem/*.wav', 'sus'),
    'violin':    (VS + 'Strings/Solo Violin/Arco Vib/*.wav', 'sus'),
    'contra':    (VS + 'Strings/Solo Contrabass/SusVib/*.wav', 'sus'),
    'contra_p':  (VS + 'Strings/Solo Contrabass/Pizz/*.wav', 'pul'),
    'contra_s':  (VS + 'Strings/Solo Contrabass/Spic/*.wav', 'cor'),
    'criolla':   (MN + '*.ogg', 'pul'),
    'timbal':    (VS + 'Percussion/Timpani/*.wav', 'pul'),
    'glock':     (VS + 'Percussion/Glock/*.wav', 'pul'),
    'arpa':      (VS + 'Strings/Harp/*.wav', 'pul'),
    'campana':   (IDI + 'Tubular Bells 1/*.wav', 'pul'),
}
NOTA = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def leer(ruta, mono=False):
    """Lee cualquier formato y lo deja en SR, estéreo (n,2)."""
    x, r = sf.read(ruta, always_2d=True, dtype='float64')
    if r != SR:
        x = soxr.resample(x, r, SR, 'VHQ')
    if x.shape[1] == 1:
        x = np.repeat(x, 2, 1)
    return x[:, :2].mean(1) if mono else x[:, :2]


def inicio(x, db=-26):
    """Muestra donde arranca de verdad el sonido (relativo a su pico)."""
    m = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    n = 96
    e = np.array([m[i:i + n].max() for i in range(0, len(m) - n, n)])
    if not len(e) or e.max() == 0:
        return 0
    return max(0, int(np.argmax(e > e.max() * 10 ** (db / 20))) * n - 96)


def f0(x, lo=25, hi=4500):
    """Frecuencia fundamental por YIN sobre varias ventanas (mediana)."""
    x = x - x.mean()
    out = []
    p = inicio(x, -20)
    for off in (0.12, 0.25, 0.4, 0.6, 0.9):
        a = p + int(off * SR)
        W = 4096 if lo > 60 else 8192
        s = x[a:a + 2 * W]
        if len(s) < 2 * W or np.sqrt((s ** 2).mean()) < 1e-5:
            continue
        tmax = min(W, int(SR / lo))
        S = np.fft.rfft(s, 4 * W); H = np.fft.rfft(s[:W], 4 * W)
        ac = np.fft.irfft(S * np.conj(H))[:tmax]
        c = np.concatenate([[0], np.cumsum(s ** 2)])
        d = c[W] - c[0] + (c[W:W + tmax] - c[:tmax]) - 2 * ac
        cm = d * np.arange(tmax) / np.maximum(np.cumsum(d), 1e-12); cm[0] = 1
        t0 = int(SR / hi)
        k = np.where(cm[t0:] < 0.15)[0]
        t = t0 + (k[0] if len(k) else int(np.argmin(cm[t0:])))
        while t + 1 < tmax and cm[t + 1] < cm[t]:
            t += 1
        if 0 < t < tmax - 1:
            a_, b_, c_ = d[t - 1], d[t], d[t + 1]
            den = a_ - 2 * b_ + c_
            t = t + (0.5 * (a_ - c_) / den if den else 0)
        out.append((SR / t, cm[int(round(t))]))
    if not out:
        return 0, 1
    out = np.array(out)
    return float(np.median(out[:, 0])), float(np.median(out[:, 1]))


def _medir(arg):
    inst, ruta, tipo = arg
    x = leer(os.path.join(BANCO, ruta))
    m = x.mean(1)
    base = os.path.basename(ruta)
    f, q = f0(m, 25 if inst in ('contra', 'contra_p', 'contra_s', 'tuba', 'tuba_s', 'timbal') else 45)
    midi = 69 + 12 * np.log2(f / 440) if f > 0 else 0
    g = re.search(r'(?:^|_)([A-G])(#|s|b)?(-?\d)(?=_|\.|$)', base)
    eti = None
    if g:
        eti = NOTA[g[1]] + (1 if g[2] in ('#', 's') else -1 if g[2] == 'b' else 0) + 12 * (int(g[3]) + 1)
    v = re.search(r'(?:_v|vl|Vel0?)(\d)', base)
    vel = int(v[1]) if v else (3 if re.search(r'_f\.', base) else 1 if re.search(r'_p\.', base) else 2)
    p = inicio(x)
    return dict(inst=inst, ruta=ruta, tipo=tipo, midi=round(float(midi), 3), conf=round(q, 3), eti=eti, vel=vel,
                ini=p, dur=round((len(x) - p) / SR, 3), pico=round(float(np.abs(x).max()), 5),
                rms=round(float(np.sqrt((x[p:p + SR] ** 2).mean())), 6))


def indice():
    os.makedirs(CACHE, exist_ok=True)
    fn = os.path.join(CACHE, 'indice.json')
    if os.path.exists(fn):
        return json.load(open(fn))
    trabajo = []
    for k, (pat, tipo) in AFINADOS.items():
        rs = sorted(glob.glob(os.path.join(BANCO, pat)))
        if not rs:
            sys.exit('Faltan los samples de ' + k + ': ' + pat)
        trabajo += [(k, os.path.relpath(r, BANCO), tipo) for r in rs]
    with ProcessPoolExecutor(4) as ex:
        res = list(ex.map(_medir, trabajo, chunksize=8))
    # la octava del nombre no es confiable: se toma la clase de nota del nombre y la octava medida;
    # si las clases no coinciden (parcial mal detectado), manda el nombre corregido con el corrimiento típico
    for k in AFINADOS:
        g = [r for r in res if r['inst'] == k and r['eti'] is not None]
        difs = [round((r['midi'] - r['eti']) / 12) for r in g if r['conf'] < 0.2]
        corr = int(np.median(difs)) if difs else 0
        for r in g:
            esp = r['eti'] + 12 * corr
            if abs(r['midi'] - esp) > 0.7:
                r['dudoso'] = r['midi']; r['midi'] = esp
    json.dump(res, open(fn, 'w'), indent=0)
    return res


if __name__ == '__main__':
    idx = indice()
    for k in AFINADOS:
        g = [r for r in idx if r['inst'] == k]
        ns = sorted({round(r['midi']) for r in g})
        dev = [100 * (r['midi'] - round(r['midi'])) for r in g if 'dudoso' not in r]
        print('%-11s %3d  notas %s  desvío %+.0f±%.0f c  dudosos %d  vel %s  dur %.1f-%.1f ini<=%.2fs' % (
            k, len(g), ns, np.mean(dev) if dev else 0, np.std(dev) if dev else 0, sum('dudoso' in r for r in g),
            sorted({r['vel'] for r in g}), min(r['dur'] for r in g), max(r['dur'] for r in g), max(r['ini'] for r in g) / SR))
