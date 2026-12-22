"""Motor de render: lee un MIDI (mido), dispara samples reales y mezcla con pedalboard.

El loop no tiene corte por construcción: la mezcla es CIRCULAR. Lo que sobra al final
(colas de notas y de sala) se suma al principio, y los procesos con memoria (reverb,
compresor) arrancan precalentados con los últimos segundos del propio loop.
"""
import glob, os, functools
import mido, numpy as np, soxr
import pyloudnorm as pyln
from pedalboard import (Pedalboard, Compressor, Limiter, HighpassFilter, LowpassFilter, PeakFilter,
                        HighShelfFilter, LowShelfFilter, Convolution)
from muestras import *

TPB = 480
IDX = {}
for r in indice():
    if 'dudoso' in r and r['inst'] in ('tuba_s', 'contra_s', 'contra_p', 'campana'): continue    # afinación incierta: afuera
    IDX.setdefault(r['inst'], []).append(r)
# timbales: la nota que se oye es el parcial principal, medido a mano por espectro
_T = {'1': 41.7, '2': 46.6, '3': 49.4, '4': 51.9, '5': 61.1 - 7.1}
for r in IDX['timbal']:
    r['midi'] = _T[os.path.basename(r['ruta'])[7]]

G = VS + 'VSCO 1 Percussion/drums/other/ethnic/giant/'
P3 = STR + 'Legacy Snares/drum3_marching/snare3_'
RS = STR + 'Snare Drum, Rope Tension/'
# percusión: nombre -> capas de suave a fuerte; cada capa es una lista de archivos que rotan
PERC = {
    'bombo':    [[G + 'mallet/EthnicLargeMallet_hit_pp_1.wav', G + 'sticks/EthnicLargeSticks_hit_p_1.wav'],
                 [G + 'mallet/EthnicLargeMallet_hit_mf_1.wav', G + 'sticks/EthnicLargeSticks_hit_mf_1.wav'],
                 [G + 'mallet/EthnicLargeMallet_hit_f_1.wav', G + 'mallet/EthnicLargeMallet_hit_ff_1.wav', G + 'mallet/EthnicLargeMallet_hit_ff_2.wav']],
    'aro':      [[G + 'EthnicLargeStick_rimshot_1.wav', G + 'EthnicLargeStick_rimshot_2.wav', G + 'EthnicLargeStick_rimshot_3.wav']],
    'caja':     [[P3 + 'p_rr%d.wav' % i for i in (1, 2, 3, 4)] + [P3 + 'pp_rr1.wav'], [P3 + 'mp_rr1.wav', P3 + 'p_rr2.wav'],
                 [P3 + 'f_rr1.wav', P3 + 'f_rr2.wav'], [P3 + 'fff_rr1.wav', P3 + 'f_rr2.wav']],
    'cuerda':   [[RS + 'Hi/RopeSnare_hi_sn_Main_vl2_rr1.wav', RS + 'Hi/RopeSnare_hi_sn_Main_vl2_rr2.wav'],
                 [RS + 'Hi/RopeSnare_hi_sn_Main_vl3_rr1.wav', RS + 'Hi/RopeSnare_hi_sn_Main_vl3_rr3.wav'],
                 [RS + 'Hi/RopeSnare_hi_sn_Main_vl4_rr1.wav', RS + 'Hi/RopeSnare_hi_sn_Main_vl4_rr2.wav']],
    'tambor':   [[RS + 'Low/RopeSnare_low_ns_Main_vl2_rr1.wav', RS + 'Low/RopeSnare_low_ns_Main_vl2_rr2.wav'],
                 [RS + 'Low/RopeSnare_low_ns_Main_vl3_rr1.wav', RS + 'Low/RopeSnare_low_ns_Main_vl3_rr2.wav']],
    'marcha':   [[STR + 'Bass Drum 1/BDrumNew_hit_v%d_rr%d_Sum.wav' % (v, i) for i in (1, 2)] for v in (3, 5, 7)],
    'gran':     [[STR + 'Bass Drum 2/bassdrum_hit_mp%d.wav' % i for i in (1, 2)], [STR + 'Bass Drum 2/bassdrum_hit_mf%d.wav' % i for i in (1, 2)],
                 [STR + 'Bass Drum 2/bassdrum_hit_f.wav', STR + 'Bass Drum 2/bassdrum_hit_ff.wav']],
    'tom':      [[STR + 'Tom 2/Mallet/TomL_HitM_v3_rr%d_Mid.wav' % i for i in (1, 2)], [STR + 'Tom 2/Mallet/TomL_HitM_v4_rr%d_Mid.wav' % i for i in (1, 2)]],
    'platos':   [[IDI + 'Clash Cymbals 1/cymbal_crash1_mp1.wav'], [IDI + 'Clash Cymbals 1/cymbal_crash1_mf1.wav', IDI + 'Clash Cymbals 1/cymbal_crash1_mf2.wav'],
                 [IDI + 'Clash Cymbals 1/cymbal_crash1_ff2.wav', IDI + 'Clash Cymbals 1/cymbal_crash1_ff3.wav']],
    'crece2':   [[IDI + 'Suspended Cymbal 1/susCymb1_cresc_2s.wav']],
    'gong':     [[IDI + 'Gong 1/gong_p.wav'], [IDI + 'Gong 1/gong_mf.wav'], [IDI + 'Gong 1/gong_f.wav']],
    'yunque':   [[IDI + 'Anvil/Anvil_Hit1_v1_rr1_Mid.wav', IDI + 'Anvil/Anvil_Hit2_v1_rr1_Mid.wav'], [IDI + 'Anvil/Anvil_Hit1_v2_rr1_Mid.wav', IDI + 'Anvil/Anvil_Hit2_v2_rr1_Mid.wav']],
    'shaker':   [[IDI + 'Shaker, Small/Mid_ShakerLowFaster_Down_rr1.wav', IDI + 'Shaker, Small/Mid_ShakerLowFaster_Up_rr1.wav',
                  IDI + 'Shaker, Small/Mid_ShakerLowFaster_Down_rr2.wav', IDI + 'Shaker, Small/Mid_ShakerLowFaster_Up_rr2.wav']],
}
NOMBRES = list(PERC)          # en el MIDI, la percusión usa la tecla 36 + posición en esta lista

SOLTADO = {'sus': 0.16, 'cor': 0.10, 'pul': 0.22}      # caída al soltar la nota (s)
TOPE = {'sus': 0.10, 'cor': 0.06, 'pul': 0.03}          # adelanto máximo; lo que sobra del ataque se recorta


@functools.lru_cache(60)
def _crudo(ruta):
    x = leer(os.path.join(BANCO, ruta))
    return x[inicio(x):]


@functools.lru_cache(300)
def _tono(ruta, paso):
    """Sample transportado 'paso' semitonos, normalizado por el RMS de su primer medio segundo."""
    x = _crudo(ruta)
    k = 2 ** (paso / 12)
    if abs(paso) > 0.01:
        x = soxr.resample(x, SR * k, SR, 'HQ')
    n = min(len(x), SR // 2)
    # RMS con ponderación: el grave no debe quedar bajo por cómo oímos
    return (x / (np.sqrt((x[:n] ** 2).mean()) + 1e-9) * 0.08).astype('float32')


@functools.lru_cache(60)
def _golpe(ruta):
    x = _crudo(ruta)
    return x / (np.abs(x).max() + 1e-9) * 0.5


@functools.lru_cache(4000)
def _ataque(ruta):
    """Segundos desde que el sample arranca hasta que el oído lo da por empezado (-9 dB de su nivel)."""
    x = _crudo(ruta)[:int(.6 * SR)].mean(1)
    e = np.sqrt(np.convolve(x ** 2, np.ones(720) / 720, 'same'))
    return float(np.argmax(e > e.max() * .355)) / SR


def elegir(inst, nota, vel, rr):
    g = IDX[inst]
    vs = sorted({r['vel'] for r in g})
    if len(vs) == 1: v = vs[0]
    else: v = vs[min(len(vs) - 1, int((vel - 1) / 127 * len(vs)))]
    c = [r for r in g if r['vel'] == v] or g
    d = min(abs(r['midi'] - nota) for r in c)
    # si la capa pedida obliga a transportar mucho y otra no, se prefiere la otra
    dt = min(abs(r['midi'] - nota) for r in g)
    if d > dt + 2.5: c, d = g, dt
    c = [r for r in c if abs(r['midi'] - nota) < d + 0.6]
    return c[rr % len(c)]


def elegidos(inst, notas):
    """Archivos que `tocar` usa para esas notas (misma elección y misma rotación)."""
    rr = {}; out = set()
    for t, d, n, v in notas:
        if inst in PERC:
            i = min(len(PERC[inst]) - 1, int((v - 1) / 127 * len(PERC[inst]))); c = PERC[inst][i]
            rr[i] = rr.get(i, -1) + 1; out.add(c[rr[i] % len(c)])
        else:
            rr[n] = rr.get(n, -1) + 1; out.add(elegir(inst, n, v, rr[n])['ruta'])
    return out


def sumar(buf, x, p):
    """Suma x en el búfer circular buf a partir de la muestra p."""
    L = len(buf); p %= L; i = 0
    while i < len(x):
        n = min(L - p, len(x) - i)
        buf[p:p + n] += x[i:i + n]
        i += n; p = 0


def tocar(inst, notas, L, semilla, humano=1.0):
    """notas: (t seg, dur seg, nota, vel). Devuelve el instrumento solo, seco, circular."""
    rng = np.random.default_rng(semilla)
    buf = np.zeros((L, 2)); rr = {}
    if inst in PERC:
        capas = PERC[inst]
        for t, d, n, v in notas:
            c = capas[min(len(capas) - 1, int((v - 1) / 127 * len(capas)))]
            rr[id(c)] = rr.get(id(c), -1) + 1
            x = _golpe(c[rr[id(c)] % len(c)]) * (v / 100) ** 1.7 * 10 ** (rng.normal(0, 0.5 * humano) / 20)
            if inst == 'crece2':                    # el crescendo tiene que LLEGAR al tiempo pedido
                e = np.convolve(np.abs(x).max(1), np.ones(2400) / 2400, 'same'); t -= np.argmax(e) / SR
            sumar(buf, x, int(round((t + rng.normal(0, 0.0025) * humano) * SR)))
        return buf
    tipo = IDX[inst][0]['tipo']
    sol = SOLTADO[tipo]
    for t, d, n, v in notas:
        rr[n] = rr.get(n, -1) + 1
        r = elegir(inst, n, v, rr[n])
        x = _tono(r['ruta'], round(n - r['midi'], 2))
        at = _ataque(r['ruta']) / 2 ** ((n - r['midi']) / 12); ade = min(at, TOPE[tipo]); salto = int((at - ade) * SR)
        x = x[salto:]
        g = (v / 100) ** 1.5 * 10 ** (rng.normal(0, 0.35 * humano) / 20)
        if tipo == 'cor':
            x = x * g
        else:
            m = int((d + ade + (0.03 if tipo == 'sus' else 0)) * SR); s = int(sol * SR)
            if tipo == 'sus' and m > len(x):
                raise SystemExit('%s: nota %d de %.2f s excede el sample (%.2f s)' % (inst, n, d, len(x) / SR))
            x = x[:m + s] * g
            if len(x) > m:
                k = len(x) - m
                x = x.copy(); x[m:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]
        a = min(len(x), 900 if salto > 480 else 48)
        x = x.copy(); x[:a] *= np.linspace(0, 1, a)[:, None]
        sumar(buf, x, int(round((t - ade + rng.normal(0, 0.005) * humano) * SR)))
    return buf


def leer_midi(fn):
    """Devuelve {pista: {'inst', 'notas', 'expr'}} con tiempos en segundos."""
    mid = mido.MidiFile(fn); out = {}; seg = None
    for tr in mid.tracks:
        for m in tr:
            if m.type == 'set_tempo': seg = m.tempo / 1e6 / mid.ticks_per_beat
    for tr in mid.tracks:
        t = 0; ab = {}; notas = []; expr = []; nom = tr.name
        for m in tr:
            t += m.time
            if m.type == 'note_on' and m.velocity: ab.setdefault(m.note, []).append((t, m.velocity))
            elif m.type in ('note_off', 'note_on') and ab.get(m.note):
                a, v = ab[m.note].pop(0); notas.append((a * seg, (t - a) * seg, m.note, v))
            elif m.type == 'control_change' and m.control == 11: expr.append((t * seg, m.value / 127))
        if notas: out[nom] = dict(inst=nom.split('.')[0], notas=notas, expr=expr)
    return out


def sala(rt=1.7, brillo=0.45, pre=0.018, semilla=7):
    """Respuesta de sala: reflexiones tempranas + cola difusa que pierde agudos al caer."""
    rng = np.random.default_rng(semilla); n = int(SR * rt * 1.15); t = np.arange(n) / SR
    out = np.zeros((n + int(pre * SR), 2))
    for c in range(2):
        r = rng.normal(0, 1, n); F = np.fft.rfft(r); f = np.fft.rfftfreq(n, 1 / SR); y = np.zeros(n)
        for lo, hi, k in ((0, 250, 1.05), (250, 1000, 1.0), (1000, 3000, .8), (3000, 7000, .55), (7000, 16000, .3)):
            y += np.fft.irfft(F * ((f >= lo) & (f < hi)), n) * 10 ** (-3 * t / (rt * k)) * (1 if hi <= 3000 else brillo * 1.6)
        y *= np.minimum(1, t / 0.012)
        for _ in range(9):
            q = int(rng.uniform(0.004, 0.07) * SR); y[q] += rng.choice([-1, 1]) * 14 * np.exp(-q / SR / 0.03)
        out[int(pre * SR):, c] = y
    return (out / np.sqrt((out ** 2).sum(0)).max()).astype('float32')


def vueltas(placa, x, previo=4.0):
    """Pasa el loop por la placa «precalentada» con sus propios últimos segundos: así el estado con que
    empieza es el mismo con que termina, y la unión queda continua."""
    k = min(len(x), int(previo * SR))
    y = placa(np.concatenate([x[-k:], x]).T.astype('float32'), SR).T
    return y[k:].astype('float64')


def lufs(x):
    m = pyln.Meter(SR)
    return m.integrated_loudness(x if len(x) > SR * .5 else np.pad(x, ((0, SR // 2), (0, 0))))


def pico_real(x):
    """Pico entre muestras (sobremuestreo x4), en dBTP."""
    return 20 * np.log10(max(np.abs(soxr.resample(x, SR, SR * 4, 'HQ')).max(), 1e-9))


def paneo(x, p):
    a = (p + 1) * np.pi / 4
    m = x.mean(1); s = (x[:, 0] - x[:, 1]) / 2
    y = np.stack([m + s, m - s], 1) if p == 0 else x * .55 + m[:, None] * .45
    return y * np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)


def mezclar(fn, mezcla, L, objetivo=-18.0, rt=1.7, techo=-2.0, brillo=0.0, detalle=None):
    """mezcla: pista -> dict(nivel=LUFS relativo, pan, sala, eq=[placas]). Devuelve estéreo circular."""
    pistas = leer_midi(fn); seco = np.zeros((L, 2)); envio = np.zeros((L, 2))
    faltan = set(pistas) - set(mezcla)
    if faltan: raise SystemExit('sin mezcla: %s' % faltan)
    for k, (nom, p) in enumerate(sorted(pistas.items())):
        c = mezcla[nom]
        x = tocar(p['inst'], p['notas'], L, 100 + k, c.get('humano', 1.0))
        if p['expr']:
            t, v = zip(*p['expr']); x *= (np.interp(np.arange(L) / SR, t, v) ** 1.6)[:, None]
        eq = [HighpassFilter(c.get('hp', 90))] + c.get('eq', [])
        if c.get('comp'): eq.append(Compressor(c['comp'], 3, 8, 120))
        _tono.cache_clear(); _crudo.cache_clear()
        x = vueltas(Pedalboard(eq), x, 1.0)
        x = paneo(x, c.get('pan', 0))
        x *= 10 ** ((c['nivel'] - 24 - lufs(x)) / 20)
        if detalle is not None: detalle[nom] = soxr.resample(x.mean(1), SR, 12000).astype('float32')
        seco += x; envio += x * 10 ** (c.get('sala', -12) / 20)
    hum = vueltas(Pedalboard([HighpassFilter(180), Convolution(sala(rt), 1.0, sample_rate=SR)]), envio)
    x = seco + hum
    x = vueltas(Pedalboard([HighpassFilter(28), HighShelfFilter(8000, brillo), Compressor(-20, 1.8, 25, 220)]), x, 6.0)
    for _ in range(3):
        x *= 10 ** ((objetivo - lufs(x)) / 20)
        x = limitar(x, techo)
    return x


def limitar(x, techo, circular=True):
    """Limitador con anticipación: ganancia mínima en ventana y suavizado; nunca pasa el techo (pico real)."""
    lim = 10 ** (techo / 20)
    up = np.abs(soxr.resample(np.concatenate([x[-4800:], x, x[:4800]]) if circular else np.pad(x, ((4800, 4800), (0, 0))), SR, SR * 4, 'HQ')).max(1)
    n = (len(up) // 4); pk = up[:n * 4].reshape(-1, 4).max(1)[4800:4800 + len(x)]
    if len(pk) < len(x): pk = np.pad(pk, (0, len(x) - len(pk)))
    g = np.minimum(1, lim / np.maximum(pk, 1e-9))
    if g.min() >= 1: return x
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    m = 'wrap' if circular else 'nearest'
    g = minimum_filter1d(g, 2 * 240 + 1, mode=m)
    g = uniform_filter1d(g, 241, mode=m); g = uniform_filter1d(g, 241, mode=m)
    # soltado lento: mezcla con una versión suavizada más larga, siempre por debajo
    lento = uniform_filter1d(minimum_filter1d(g, 4801, mode=m), 4801, mode=m)
    return x * np.minimum(g, lento * .5 + g * .5)[:, None]
