"""Los cinco temas de Patria en Armas, compuestos en código. Escribe un MIDI por capa (mido).

Unidad de tiempo «u»: corchea en los compases de 6/8 y semicorchea en los de 4/4.
Las melodías son texto: «nota:duración», compases separados por |. Si un compás no cierra, corta.
"""
import os, re, sys
import mido, numpy as np
from motor import TPB, NOMBRES, PERC, SR

N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
CUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7b5': (0, 3, 6, 10), 'dim': (0, 3, 6, 9)}
# digitaciones de criolla (6ª a 1ª); x = no suena
TRASTES = {'Am': 'x02210', 'E7': '020100', 'E': '022100', 'A7': 'x02020', 'A': 'x02220', 'Dm': 'xx0231', 'G': '320003', 'C': 'x32010',
           'F': '133211', 'Bm7b5': 'x2323x', 'B7': 'x21202', 'D': 'xx0232', 'Em': '022000', 'Gm': '355333', 'Bb': 'x13331', 'Eb': 'x68886',
           'Bm': 'x24432', 'F#7': '242322', 'F#': '244322', 'G7': '320001', 'Cm': 'x35543', 'D/F#': '2x0232'}
AIRE = (40, 45, 50, 55, 59, 64)


def nota(s):
    m = re.fullmatch(r'([A-G])([#b]?)(\d)', s)
    return N[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)


def raiz(ac):
    ac = ac.split('/')[0]
    m = re.fullmatch(r'([A-G][#b]?)(.*)', ac)
    return (N[m[1][0]] + {'#': 1, 'b': -1}.get(m[1][1:], 0)) % 12, m[2]


def clases(ac):
    r, q = raiz(ac); return [(r + i) % 12 for i in CUAL[q]]


def bajo(ac, lo):
    r = raiz(ac.split('/')[1] if '/' in ac else ac)[0]
    return lo + (r - lo) % 12


def voces(ac, lo, n=3):
    """n notas del acorde, cerradas, desde lo hacia arriba."""
    c = clases(ac); return [p for p in range(lo, lo + 24) if p % 12 in c][:n]


def guitarra(ac):
    return [AIRE[i] + int(t) for i, t in enumerate(TRASTES[ac]) if t != 'x']


class Capa:
    def __init__(s, nombre, u, compas, compases, acordes):
        s.nombre, s.u, s.c, s.nc = nombre, u, compas, compases
        s.ac = acordes; s.p = {}; s.ex = {}
        assert len(acordes) == compases, '%s: %d acordes para %d compases' % (nombre, len(acordes), compases)

    def add(s, pista, t, d, n, v):
        s.p.setdefault(pista, []).append((t, d, n, int(max(1, min(127, v)))))

    def golpe(s, pista, t, v):
        s.add(pista, t, 0.5, 36 + NOMBRES.index(pista.split('.')[0]), v)

    def ritmo(s, pista, compas, patron, k=1.0):
        """patron: {posición en u: fuerza}"""
        for p, v in patron.items(): s.golpe(pista, compas * s.c + p, v * k)

    def flam(s, pista, t, v):
        s.golpe(pista, t - 0.028 / s.u, v * .45); s.golpe(pista, t, v)

    def redoble(s, pista, t, d, v0, v1, paso=None):
        paso = paso or 0.062 / s.u; n = int(round(d / paso))
        for i in range(n): s.golpe(pista, t + i * d / n, (v0 + (v1 - v0) * i / n) * (1 if i % 2 == 0 else .82))

    def melodia(s, pistas, compas, txt, v=80, tr=0, art=0.96, acento=8, ligar=True):
        """Escribe la melodía y devuelve [(t, d, nota, vel)]."""
        out = []; t = compas * s.c
        for i, b in enumerate(txt.strip().split('|')):
            suma = 0
            for tok in b.split():
                a, d = tok.split(':'); d = float(d)
                if a != 'r':
                    fuerte = suma % (s.c / 2) == 0
                    arco = 5 * np.sin(np.pi * ((i % 4) + suma / s.c) / 4)
                    out.append((t, d, nota(a) + tr, v + (acento if suma == 0 else acento / 2 if fuerte else 0) + arco))
                t += d; suma += d
            if abs(suma - s.c) > 1e-6: sys.exit('%s: compás %d de la melodía suma %s, no %s' % (s.nombre, compas + i + 1, suma, s.c))
        for p in ([pistas] if isinstance(pistas, str) else pistas):
            for t, d, n, ve in out: s.add(p, t, d * art, n, ve)
        return out

    def segunda(s, pista, mel, v, dist=(3, 9), tr=0, art=0.96):
        """Segunda voz por debajo: nota del acorde más cercana dentro de la distancia pedida."""
        ult = None
        for t, d, n, _ in mel:
            cl = clases(s.ac[int(t // s.c) % s.nc])
            c = [n - k for k in range(dist[0], dist[1] + 1) if (n - k) % 12 in cl]
            if not c: continue
            q = min(c, key=lambda x: (abs((n - x) - 3.5) + (0 if ult is None else .25 * abs(x - ult))))
            s.add(pista, t, d * art, q + tr, v); ult = q

    def colchon(s, pistas, compas, n, v, largo=1, desde=None):
        """Acordes tenidos repartidos en varias pistas; cada una toma la voz más cercana a la anterior."""
        ult = [None] * len(pistas); i = 0
        while i < n:
            ac = s.ac[compas + i]; k = 1
            while k < largo and i + k < n and s.ac[compas + i + k] == ac: k += 1
            usadas = set()
            for j, (p, lo) in enumerate(pistas):
                c = [x for x in range(lo - 5, lo + 9) if x % 12 in clases(ac) and x not in usadas]
                q = min(c, key=lambda x: abs(x - (ult[j] if ult[j] is not None else lo)))
                usadas.add(q); ult[j] = q
                s.add(p, (compas + i) * s.c, k * s.c * .99, q, v)
            i += k

    def expresion(s, pista, puntos):
        """puntos: (compás, nivel 0-127) unidos por rampas"""
        s.ex[pista] = puntos

    @property
    def seg(s): return s.u * s.c * s.nc

    def guardar(s, carpeta, tpu):
        """tpu: ticks por unidad"""
        mid = mido.MidiFile(ticks_per_beat=TPB); t0 = mido.MidiTrack(); mid.tracks.append(t0)
        t0.append(mido.MetaMessage('track_name', name=s.nombre))
        t0.append(mido.MetaMessage('set_tempo', tempo=int(round(s.u * TPB / tpu * 1e6))))
        t0.append(mido.MetaMessage('time_signature', numerator=6 if s.c == 6 else 4, denominator=8 if s.c == 6 else 4))
        L = s.c * s.nc
        for nom in sorted(s.p):
            ev = []
            for t, d, n, v in s.p[nom]:
                if t < 0: t += L                       # las anacrusas del primer compás viven al final del loop
                a = int(round(t * tpu)); ev += [(a, 1, mido.Message('note_on', note=n, velocity=v)),
                                                (max(a + 1, int(round((t + d) * tpu))), 0, mido.Message('note_off', note=n))]
            for c, x in s.ex.get(nom, []): ev.append((int(c * s.c * tpu), -1, mido.Message('control_change', control=11, value=int(x))))
            tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('track_name', name=nom)); u = 0
            for a, _, m in sorted(ev, key=lambda e: (e[0], e[1])): tr.append(m.copy(time=a - u)); u = a
        fn = os.path.join(carpeta, s.nombre + '.mid'); mid.save(fn); return fn


# ------------------------------------------------------------------ 1. MENÚ Y MAPA: zamba
def zamba():
    intro = 'Am Dm E7 Am Dm Am E7 Am'.split()
    estrofa = 'Am G C C F C E7 Am F C E7 Am'.split()
    estrib = 'Dm G7 C C F C E7 Am F C E7 Am'.split()
    z = Capa('menu', 0.32, 6, 44, intro + estrofa * 2 + estrib)
    INTRO = '''r:1 A4:1 C5:1 E5:3 | F5:2 E5:1 D5:2 C5:1 | B4:1 G#4:1 B4:1 D5:3 | C5:2 B4:1 A4:3 |
               r:1 D5:1 F5:1 A5:3 | G5:2 F5:1 E5:3 | D5:2 C5:1 B4:2 G#4:1 | A4:6'''
    EST = '''E5:3 E5:1 F5:1 E5:1 | D5:3 D5:1 E5:1 D5:1 | C5:2 E5:1 G5:3 | E5:4 r:1 E5:1 |
             A5:3 G5:1 F5:1 E5:1 | G5:2 E5:1 C5:3 | D5:1 C5:1 B4:1 G#4:1 A4:1 B4:1 | A4:4 r:1 E5:1 |
             A5:3 A5:1 B5:1 C6:1 | B5:1 A5:1 G5:1 E5:3 | F5:1 E5:1 D5:1 C5:1 B4:1 G#4:1 | A4:5 r:1'''
    ESB = '''A5:3 A5:1 G5:1 F5:1 | G5:3 G5:1 F5:1 D5:1 | E5:2 G5:1 C6:3 | B5:1 A5:1 G5:4 |
             A5:3 C6:1 B5:1 A5:1 | G5:3 E5:1 F5:1 G5:1 | G#5:2 F5:1 E5:2 D5:1 | C5:2 B4:1 A4:3 |
             r:1 A4:1 C5:1 F5:3 | E5:2 D5:1 C5:3 | B4:2 D5:1 C5:1 B4:1 G#4:1 | A4:6'''
    m = z.melodia('criolla.punteo', 0, INTRO, 88, art=1.15); z.segunda('criolla.punteo', m, 66, (3, 9), art=1.1)
    for b in range(44):                      # acompañamiento: bajo, arpegio y rasguido en el 5
        g = guitarra(z.ac[b]); t = b * 6; k = 0.86 if b < 8 else 1.0 if b < 32 else 1.1
        z.add('criolla.acomp', t, 3.6, g[0], 74 * k); z.add('criolla.acomp', t + 1, 2.4, g[-3], 50 * k)
        z.add('criolla.acomp', t + 2, 2.4, g[-2], 54 * k); z.add('criolla.acomp', t + 3, 2.6, g[1], 60 * k)
        for i, q in enumerate(g[-3:]): z.add('criolla.acomp', t + 4 + i * .04, 1.7, q, (60 + i * 3) * k)
        z.add('criolla.acomp', t + 5, 1.2, g[-2], 46 * k)
        if b >= 4:                           # bombo: parche en 1 y 5, aro en 3 y 4 (3/4 contra 6/8)
            q = 0.62 if b < 8 else 0.85 if b < 20 else 0.95 if b < 32 else 1.08
            z.ritmo('bombo', b, {0: 62, 4: 84} if b % 2 == 0 else {0: 60, 4: 80, 5: 46}, q)
            z.ritmo('aro', b, {2: 58, 3: 42} if b % 4 != 3 else {1: 40, 2: 56, 3: 44}, q)
        if b >= 8:
            r = bajo(z.ac[b], 33); z.add('contra_p', t, 3.4, r, 74 * k)
            z.add('contra_p', t + 4, 1.8, r + 7 if r + 7 < 46 else r - 5, 58 * k)
    z.melodia('flauta_e', 8, EST, 78)
    m = z.melodia('violin', 20, EST, 78); z.segunda('flauta', m, 58, (8, 16), tr=12)
    m = z.melodia(['violines', 'flauta_e'], 32, ESB, 84); z.segunda('violas', m, 66, (3, 9))
    z.colchon([('violas.col', 60), ('chelos', 48)], 14, 18, 52, 2)
    z.colchon([('chelos', 48), ('chelos', 55)], 32, 12, 60, 2)
    return [z]


# ------------------------------------------------------------------ 2. ACTO I: tambores y pífanos
def acto1():
    A = 'D D G A D G A7 D'.split(); B = 'Bm F#7 Bm F#7 G D Em A7'.split()
    ac = A * 2 + B + A + ['D', 'D', 'A7', 'A7']
    MA = '''A5:4 D6:3 E6:1 F#6:4 D6:4 | G6:4 F#6:2 E6:2 F#6:4 D6:4 | B5:3 C#6:1 D6:4 B5:4 D6:4 | C#6:2 D6:2 E6:4 A5:8 |
            A5:4 D6:3 E6:1 F#6:4 A6:4 | G6:3 F#6:1 E6:2 D6:2 B5:4 G6:4 | F#6:2 E6:2 D6:2 C#6:2 E6:4 C#6:4 | D6:8 D6:4 r:4'''
    MA2 = MA.replace('A5:4 D6:3 E6:1 F#6:4 A6:4', 'F#6:3 E6:1 D6:4 F#6:4 A6:4').replace('D6:8 D6:4 r:4', 'D6:4 A5:2 D6:2 D6:8')
    MB = '''F#6:6 E6:2 D6:4 B5:4 | C#6:4 E6:4 A#5:4 F#5:4 | D6:3 C#6:1 B5:4 D6:4 F#6:4 | E6:3 D6:1 C#6:4 A#5:8 |
            G6:6 F#6:2 E6:4 D6:4 | F#6:6 E6:2 D6:4 A5:4 | B5:2 C#6:2 D6:2 E6:2 F#6:2 G6:2 E6:4 | C#6:4 E6:4 A6:6 r:2'''
    PUENTE = '''D6:2 r:2 A5:2 r:2 D6:3 E6:1 F#6:4 | D6:2 r:2 A5:2 r:2 F#6:3 E6:1 D6:4 |
                E6:2 r:2 C#6:2 r:2 E6:3 F#6:1 G6:4 | F#6:2 E6:2 D6:2 C#6:2 B5:2 C#6:2 A5:4'''
    BASE = {0: 88, 3: 42, 4: 70, 6: 38, 7: 40, 8: 84, 10: 40, 11: 44, 12: 72, 14: 46, 15: 48}
    BASE2 = {0: 86, 2: 44, 3: 46, 4: 72, 7: 42, 8: 84, 9: 40, 10: 44, 11: 48, 12: 78, 13: 46, 14: 52, 15: 56}
    u = 0.8 / 6                                     # negra = 112,5
    c = Capa('acto1-calma', u, 16, 36, ac); o = Capa('acto1-oleada', u, 16, 36, ac)
    # --- calma: pífano lejano, criolla, contrabajo pellizcado y caja apenas rozada
    c.melodia('piccolo', 0, MA, 70, art=.9); c.melodia('flauta', 8, MA2, 76, tr=-12, art=.95)
    m = c.melodia('flauta', 16, MB, 78, tr=-12, art=.97); c.segunda('violas', m, 58, (3, 9))
    m = c.melodia('piccolo', 24, MA2, 72, art=.9); c.segunda('flauta', m, 62, (12, 17))
    c.melodia('piccolo', 32, PUENTE, 62, art=.8)
    for b in range(36):
        t = b * 16; g = guitarra(ac[b]); r = bajo(ac[b], 33)
        c.add('contra_p', t, 6, r, 76); c.add('contra_p', t + 8, 6, r + 7 if r < 40 else r - 5, 64)
        for q, i in ((0, 0), (2, -3), (4, -2), (6, -1), (8, 1), (10, -3), (12, -2), (14, -1)): c.add('criolla', t + q, 3.4, g[i], 66 if q in (0, 8) else 50)
        c.ritmo('caja', b, {0: 54, 4: 36, 6: 26, 7: 28, 8: 50, 12: 38, 14: 28, 15: 30} if b % 4 < 3 else {0: 54, 4: 38, 8: 48, 10: 28, 11: 30, 12: 42, 13: 32, 14: 34, 15: 38})
        c.ritmo('marcha', b, {0: 58, 8: 42})
    c.colchon([('violas.col', 62), ('chelos', 50)], 8, 24, 50, 2)
    # --- oleada: dos pífanos, trompetas, metales graves y banda de tambores completa
    for k, (tx, v) in enumerate(((MA, 84), (MA2, 88), (MB, 86), (MA2, 92))):
        m = o.melodia('piccolo', k * 8, tx, v, art=.9)
        if k: o.segunda('piccolo.2', m, v - 14, (3, 9), art=.9)
        if k in (1, 3): o.melodia('trompeta', k * 8, tx, v - 4, tr=-12, art=.88)
        if k == 2: o.melodia('corno', k * 8, tx, v - 4, tr=-24, art=.95); o.melodia('violines', k * 8, tx, v - 8, tr=-12, art=.97)
        if k == 3: o.segunda('trompeta.2', m, v - 14, (3, 9), tr=-12, art=.88)
    o.melodia('piccolo', 32, PUENTE, 80, art=.8)
    for b in range(36):
        t = b * 16; r = bajo(ac[b], 33); fin = b % 8 == 7; sol = b >= 32
        for p, k in (('caja', 1.0), ('cuerda', .95)):
            if fin or b == 35:
                o.ritmo(p, b, {0: 90, 3: 44, 4: 74, 6: 42, 7: 46}, k); o.redoble(p, t + 8, 8, 40 * k, 92 * k)
            else: o.ritmo(p, b, BASE2 if b % 4 == 3 or sol else BASE, k * (1.08 if sol else 1))
        for q in (0, 8): o.golpe('caja', t + q - 0.028 / u, 40)
        o.ritmo('marcha', b, {0: 96, 6: 50, 8: 84, 14: 46} if b % 2 else {0: 98, 8: 86})
        o.ritmo('tambor', b, {0: 80, 2: 50, 3: 54, 6: 70, 8: 78, 10: 52, 11: 56, 12: 72, 14: 62, 15: 64} if sol else {4: 58, 12: 62, 14: 46})
        if b % 8 == 0: o.golpe('platos', t, 78)
        if not sol:
            rr = r + (12 if r < 34 else 0)
            for q, n, v in ((0, 0, 84), (4, 7, 62), (8, 0, 80), (12, 7, 62)): o.add('tuba_s', t + q, 2, rr + n if rr + n < 48 else rr + n - 12, v)
            for q in range(0, 16, 2): o.add('chelos_s', t + q, 1.5, r + 12, 78 if q % 8 == 0 else 58)
            for q in (4, 12):
                for i, n in enumerate(voces(ac[b], 57, 3)): o.add('trombon_s' if i < 1 else 'corno_s', t + q, 2, n, 66)
        else:
            o.add('tuba_s', t, 2, r + 12, 88); o.add('trombon_s', t, 2, r + 12, 84)
    o.colchon([('violas', 62), ('chelos', 50)], 8, 24, 62, 2)
    return [c, o]


# ------------------------------------------------------------------ 3. ACTO II: épica criolla
def acto2():
    X = 'Em Em G D C G D D C G D Em C Am B7 Em'.split()
    B = 'G G D D C C G G Am Am Em Em C Am B7 B7'.split()
    ac = ['Em'] * 8 + X * 2 + B + X + 'Em Em D D C C B7 B7'.split()
    T = '''E4:3 G4:3 | B4:6 | A4:1 B4:1 A4:1 G4:3 | F#4:3 D4:3 | E4:3 G4:3 | B4:4 D5:2 | A4:6 | r:3 A4:1 B4:1 D5:1 |
           E5:4 D5:2 | D5:3 B4:3 | A4:2 B4:2 D5:2 | B4:6 | C5:4 B4:2 | A4:3 C5:3 | B4:2 A4:2 F#4:2 | E4:6'''
    LIR = '''D5:4 B4:2 | G5:6 | F#5:3 E5:3 | D5:6 | E5:4 C5:2 | G5:4 E5:2 | D5:6 | r:3 B4:1 C5:1 D5:1 |
             E5:3 C5:3 | A5:6 | G5:3 F#5:3 | E5:6 | E5:2 F#5:2 G5:2 | A5:3 E5:3 | F#5:6 | D#5:3 B4:3'''
    u = 0.16
    c = Capa('acto2-calma', u, 6, 80, ac); o = Capa('acto2-oleada', u, 6, 80, ac)
    # --- calma
    c.melodia('flauta_e', 8, T, 76); m = c.melodia('flauta_e', 24, T, 80); c.segunda('violin', m, 58, (3, 9))
    m = c.melodia('violines', 40, LIR, 76); c.segunda('violas', m, 60, (3, 9))
    c.melodia('chelos.mel', 56, T, 84, tr=-12); c.melodia('flauta_e', 64, '''G5:6 | G5:3 D5:3 | F#5:6 | G5:6 | G5:6 | E5:6 | D#5:3 F#5:3 | G5:6''', 62)
    # --- oleada: el tema en cornos y trombón, después trompetas; cuerdas en motor
    o.melodia(['corno', 'violas'], 8, T, 88); m = o.melodia('trompeta', 24, T, 90); o.melodia('corno', 24, T, 86, tr=-12); o.segunda('trompeta.2', m, 74, (3, 9))
    m = o.melodia('violines', 40, LIR, 88); o.segunda('corno', m, 80, (3, 12)); o.melodia('flauta', 40, LIR, 80, tr=12)
    m = o.melodia(['trompeta', 'violines'], 56, T, 98); o.segunda('trompeta.2', m, 80, (3, 9)); o.melodia(['trombon', 'corno'], 56, T, 92, tr=-12); o.melodia('piccolo', 56, T, 70, tr=24)
    for b in range(80):
        t = b * 6; g = guitarra(ac[b]); r = bajo(ac[b], 28); par = b % 2 == 0; intro = b < 8; coda = b >= 72
        # guitarra: 6/8 contra 3/4, compás por medio
        pat = ((0, 0, 74), (1, -3, 50), (2, -2, 54), (3, 1, 64), (4, -2, 54), (5, -1, 56)) if par else ((0, 0, 70), (1, -2, 50), (2, -1, 60), (3, -3, 50), (4, -1, 64), (5, -2, 50))
        for q, i, v in pat: c.add('criolla', t + q, 2.2, g[i], v * (1.05 if intro else 1))
        for q in ((0, 3) if par else (0, 2, 4)):
            for i, n in enumerate(g): o.add('criolla', t + q + i * .06 - .1, 1.8, n, (84 if q == 0 else 72) + i)
        # bombo legüero: chacarera (3/4 y 6/8 cruzados), aro contestando
        c.ritmo('bombo', b, {2: 60, 4: 72} if par else {0: 48, 2: 62, 4: 74, 5: 40}, .95 if intro else .92)
        c.ritmo('aro', b, {1: 36, 3: 44} if par else {3: 40})
        fuerte = {0: 92, 2: 78, 3: 60, 4: 96, 5: 58} if par else {0: 88, 1: 52, 2: 80, 4: 98, 5: 66}
        o.ritmo('bombo', b, fuerte, 1.0 if b >= 24 else .9); o.ritmo('aro', b, {0: 62, 1: 54, 3: 66} if par else {0: 60, 3: 64})
        o.ritmo('caja', b, {0: 60, 1: 34, 2: 48, 3: 58, 4: 38, 5: 44} if b % 8 != 7 else {0: 64, 1: 50, 2: 58, 3: 66, 3.5: 60, 4: 72, 4.5: 68, 5: 80, 5.5: 80})
        if not intro:
            c.add('contra_p', t, 2.8, r + (12 if r < 31 else 0), 74); c.add('contra_p', t + (4 if not par else 3), 1.8, r + 7 if r + 7 < 43 else r - 5 if r > 35 else r + 7, 58)
        for q in range(6):                             # motor de cuerdas
            n = voces(ac[b], 52, 3)[(0, 1, 2, 1, 2, 1)[q]]
            o.add('violas_s', t + q, .9, n, 80 if q in ((0, 3) if par else (0, 2, 4)) else 56)
            if q in ((0, 3) if par else (0, 2, 4)): o.add('chelos_s', t + q, .9, bajo(ac[b], 40), 86); o.add('contra_s', t + q, .9, r + (12 if r < 28 else 0), 82)
        if b % 16 == 8 or b in (24, 40, 56, 72): o.golpe('platos', t, 84 if b >= 24 else 70)
        if not intro and par: o.add('timbal', t, 3, 47 if (raiz(ac[b])[0] - 47) % 12 in (0, 5, 8, 9) else 52, 80)
        if b in (7, 23, 39, 55, 71): o.golpe('crece2', t + 6, 70)
        if intro or coda:
            if par: [o.add(p, t, 4.5 if coda else 2, n, v) for p, n, v in (('trombon', bajo(ac[b], 40), 84), ('tuba', bajo(ac[b], 28), 80), ('corno', bajo(ac[b], 47) , 80))]
        elif b % 2 == 0 or ac[b] != ac[b - 1]:
            d = 6 if (b + 1 < 80 and ac[b + 1] != ac[b]) else 11
            o.add('tuba', t, d * .95, bajo(ac[b], 29), 78)
            if b < 56: o.add('trombon', t, d * .95, bajo(ac[b], 41), 70)
    c.colchon([('violas.col', 59), ('chelos', 47)], 8, 64, 50, 2); c.colchon([('violas.col', 59), ('chelos', 47), ('contra', 35)], 72, 8, 56, 2)
    o.colchon([('violas.col', 59), ('chelos', 50)], 8, 72, 62, 2)
    o.redoble('tambor', 78 * 6, 12, 40, 100, 1)
    return [c, o]


# ------------------------------------------------------------------ 4. ACTO III: Obligado
def acto3():
    ac = 'Dm Dm Gm A7'.split() + 'Dm Dm Bb A7 Gm Dm Eb A7'.split() + 'Gm Dm C F Bb Gm Eb A7'.split() + 'Dm Dm Bb A7 Gm Dm Eb A7'.split()
    A = '''D4:6 E4:2 F4:8 | A4:6 G4:2 F4:4 E4:4 | D4:6 F4:2 Bb4:8 | A4:6 G4:2 E4:4 C#4:4 |
           D4:6 G4:2 Bb4:6 A4:2 | A4:6 F4:2 D4:8 | G4:6 F4:2 Eb4:4 Bb3:4 | A3:6 C#4:2 E4:8'''
    A2 = A.replace('A3:6 C#4:2 E4:8', 'A3:6 C#4:2 E4:4 G4:4')
    B = '''Bb4:6 A4:2 G4:4 D4:4 | A4:12 F4:4 | G4:6 F4:2 E4:4 C4:4 | F4:6 G4:2 A4:8 |
           Bb4:6 C5:2 D5:8 | D5:4 C5:4 Bb4:4 G4:4 | Bb4:6 G4:2 Eb4:8 | E4:4 G4:4 C#5:8'''
    u = 1 / 6
    c = Capa('acto3-calma', u, 16, 28, ac); o = Capa('acto3-oleada', u, 16, 28, ac)
    c.melodia('fagot', 4, A, 80); c.melodia(['violin'], 12, B, 76); c.melodia('chelos.mel', 20, A2, 86, tr=-12); c.melodia('flauta', 20, '''A5:16 | F5:8 D5:8 | F5:16 | E5:16 | G5:16 | F5:16 | G5:16 | E5:8 C#5:8''', 56)
    o.melodia(['corno', 'violas'], 4, A, 88); m = o.melodia(['violines', 'corno'], 12, B, 90); o.segunda('trompeta', m, 74, (3, 9))
    o.melodia(['trombon', 'corno'], 20, A2, 94); m = o.melodia('violines', 20, A2, 86, tr=12); o.segunda('trompeta', m, 78, (3, 9))
    for b in range(28):
        t = b * 16; g = guitarra(ac[b]); r = bajo(ac[b], 28); r = r + 12 if r < 29 else r; intro = b < 4
        # milonga oscura: bordonas en 3-3-2
        for q, i, v in ((0, 0, 82), (3, 1, 64), (6, -2, 60), (8, 0, 70), (11, 1, 60), (14, -1, 58)): c.add('criolla', t + q, 4.5, g[i], v)
        c.add('contra_p', t, 6, r, 84); c.add('contra_p', t + 6, 2, r, 60); c.add('contra_p', t + 8, 6, r + 7 if r + 7 < 44 else r - 5, 66)
        c.ritmo('bombo', b, {0: 92, 3: 50, 6: 76, 14: 44} if b % 2 == 0 else {0: 90, 3: 50, 6: 76, 11: 48, 14: 62})
        c.ritmo('aro', b, {8: 46, 12: 40})
        if b % 4 == 3: c.golpe('yunque', t + 8, 40)
        o.ritmo('bombo', b, {0: 104, 3: 70, 6: 96, 8: 60, 11: 76, 14: 90} if b % 2 == 0 else {0: 104, 3: 72, 6: 96, 8: 64, 10: 66, 11: 78, 12: 84, 13: 70, 14: 94, 15: 74})
        o.ritmo('aro', b, {2: 48, 5: 46, 8: 60, 10: 46, 13: 48})
        o.ritmo('gran', b, {0: 88}); o.ritmo('tambor', b, {4: 56, 7: 50, 12: 70, 15: 56})
        o.ritmo('caja', b, {4: 58, 12: 66, 14: 36, 15: 40} if b % 4 != 3 else {4: 58, 8: 44, 10: 48, 12: 66, 13: 60, 14: 70, 15: 76})
        if b % 2 == 1: o.golpe('yunque', t + 12, 66)                       # las cadenas
        if b in (4, 12, 20): o.golpe('platos', t, 84)
        if b in (3, 11, 19, 27): o.golpe('crece2', t + 16, 74)
        for q in range(0, 16):
            a = q in (0, 3, 6, 8, 11, 14)
            o.add('chelos_s', t + q, .9, bajo(ac[b], 36) + (12 if q in (6, 14) else 0), 90 if a else 50)
            if a: o.add('contra_s', t + q, .9, r, 86)
            if a and not intro: o.add('violas_s', t + q, .9, voces(ac[b], 55, 2)[q % 2], 72)
        for q, d in ((0, 5.6), (6, 9.4)): o.add('tuba', t + q, d, r + (12 if r < 29 else 0), 80); o.add('trombon', t + q, d, bajo(ac[b], 38), 74 if not intro else 82)
        o.add('timbal', t, 4, {2: 50, 7: 55, 9: 45, 10: 46, 3: 51, 0: 48, 5: 53}[raiz(ac[b])[0]], 84); o.add('timbal', t + 14, 2, 45 if ac[b] in ('Dm', 'A7', 'F') else 50, 60)
    c.colchon([('violas.col', 57), ('chelos', 50)], 4, 24, 50); c.colchon([('chelos_t', 50), ('contra', 38)], 0, 4, 54)
    o.colchon([('violas.col', 57), ('violines.col', 65)], 4, 24, 60); o.colchon([('violines_t', 62), ('chelos_t', 50)], 0, 4, 66)
    return [c, o]


# ------------------------------------------------------------------ 5. JEFE: malambo a contrarreloj
def jefe():
    A = 'Cm Cm Cm Cm Db Db Cm G7 Cm Cm Fm Fm Ab Db G7 G7'.split()
    B = 'Cm Cm Db Db Bdim Bdim Cm Cm Fm Fm Db Db G7 G7 G7 G7'.split()
    ac = ['Cm'] * 8 + A + A + B + ['Cm'] * 8 + A + 'Cm Cm Db Db Cm Cm G7 G7'.split()
    T = '''C4:3 Eb4:2 D4:1 | G4:6 | F#4:3 F4:2 Eb4:1 | D4:3 Eb4:3 | F4:3 Ab4:2 G4:1 | F4:6 | Eb4:2 D4:2 C4:2 | B3:6 |
           C4:3 Eb4:2 D4:1 | G4:4 Ab4:2 | C5:3 Bb4:2 Ab4:1 | F4:6 | Eb5:3 C5:3 | Db5:3 Ab4:3 | G4:2 Ab4:2 B4:2 | D5:6'''
    H = '''G5:6 | Ab5:3 G5:3 | Ab5:6 | Bb5:3 Ab5:3 | B5:6 | D6:3 B5:3 | C6:6 | G5:3 Eb5:3 |
           C6:6 | Ab5:3 F5:3 | Ab5:6 | F5:3 Db5:3 | D5:2 F5:2 G5:2 | B5:6 | Ab5:2 G5:2 F5:2 | D5:3 B4:3'''
    j = Capa('jefe', 0.4 / 3, 6, 88, ac)
    j.melodia('corno', 8, T, 94, art=.9); j.melodia('trombon', 8, T, 92, tr=-12, art=.9)
    m = j.melodia(['trompeta', 'corno'], 24, T, 96, art=.88); j.melodia('trombon', 24, T, 88, tr=-12, art=.9); j.segunda('trompeta.2', m, 78, (3, 9), art=.88)
    m = j.melodia('violines', 40, H, 90); j.melodia('violines.8', 40, H, 78, tr=-12); j.segunda('corno', m, 86, (8, 16))
    m = j.melodia(['trompeta', 'violines'], 64, T, 102, art=.88); j.melodia(['trombon', 'corno'], 64, T, 96, tr=-12, art=.9); j.segunda('trompeta.2', m, 84, (3, 9), art=.88); j.melodia('piccolo', 64, T, 72, tr=24, art=.85)
    MAL = [{0: 100, 1: 62, 2: 84, 3: 104, 4: 66, 5: 88}, {0: 100, 2: 92, 3: 60, 4: 104, 5: 72},
           {0: 104, 1: 60, 1.5: 60, 2: 86, 3: 100, 4: 64, 4.5: 64, 5: 90}, {0: 96, 1: 72, 2: 98, 3: 72, 4: 104, 5: 84}]
    for b in range(88):
        t = b * 6; r = bajo(ac[b], 28); r = r + 12 if r < 29 else r; duelo = 56 <= b < 64; intro = b < 8; fin = b >= 80; par = b % 2 == 0
        k = .8 if b < 4 else .92 if intro else 1
        j.ritmo('bombo', b, MAL[b % 4], k); j.ritmo('aro', b, {1: 58, 4: 62} if par else {1: 56, 3: 66, 5: 52}, k)
        if not intro or b >= 4: j.ritmo('gran', b, {0: 88} if par else {})
        if duelo: j.ritmo('tom', b, {0: 90, 1: 70, 2: 78, 3: 92, 4: 74, 5: 82} if not par else {0: 96}); j.ritmo('tambor', b, MAL[(b + 2) % 4], .9)
        j.ritmo('caja', b, {0: 62, 1: 42, 2: 48, 3: 74, 4: 44, 5: 50} if b % 8 != 7 else {i / 2: 46 + i * 4 for i in range(12)}, k)
        if b % 16 == 8 or b in (40, 56, 64, 80): j.golpe('platos', t, 92)
        if b in (7, 23, 39, 63, 79): j.golpe('crece2', t + 6, 78)
        if b in (0, 40, 80): j.golpe('gong', t, 70)
        for q in range(6):                                  # ostinato con semitono: la espina clavada
            n = bajo(ac[b], 36) + (0, 0, 12, 0, 1 if ac[b] == 'Cm' and not par else 0, 12)[q]
            if not duelo or par: j.add('chelos_s', t + q, .9, n, (92 if q in (0, 3) else 64) * k)
            if q in ((0, 3) if par else (0, 2, 4)) and not duelo:
                j.add('contra_s', t + q, .9, r, 90 * k)
                if not intro: j.add('violas_s', t + q, .9, voces(ac[b], 58, 2)[0], 76); j.add('violines_s', t + q, .9, voces(ac[b], 63, 2)[1], 70)
        if par and not duelo:
            d = 5.6 if ac[(b + 1) % 88] != ac[b] else 11
            if b >= 4: j.add('tuba', t, d, r, 86 * k)
            if 40 <= b < 56 or fin or 4 <= b < 8: j.add('trombon', t, d, bajo(ac[b], 41), 84)
        if duelo and par or fin:
            for i, n in enumerate(voces(ac[b], 48, 3)): j.add(('trombon_s', 'trombon_s', 'corno_s')[i], t, 2, n, 104)
            for n in voces(ac[b], 63, 2): j.add('trompeta_s', t, 2, n, 98)
            if fin and par: [j.add('trompeta_s', t + 4, 2, n + 1, 92) for n in voces(ac[b], 63, 1)]
        if par: j.add('timbal', t, 4, {0: 48, 1: 49, 5: 53, 7: 43 + 12, 8: 44 + 12, 11: 47}[raiz(ac[b])[0]], 90 * k)
        if b % 4 == 3: j.add('timbal', t + 4, 1.5, 48, 74); j.add('timbal', t + 5, 1.5, 48, 82)
    j.colchon([('violines_t', 63), ('chelos_t', 55)], 0, 8, 70, 2); j.colchon([('violas', 60), ('chelos', 51)], 8, 32, 60, 2)
    j.colchon([('chelos_t', 55), ('violas', 60)], 40, 16, 70, 2); j.colchon([('violas', 60), ('chelos', 51)], 64, 16, 66, 2); j.colchon([('violines_t', 72), ('chelos_t', 55)], 80, 8, 78, 2)
    return [j]


TODOS = [zamba, acto1, acto2, acto3, jefe]

def revisar(c):
    """Control sin oídos: choques de semitono sostenidos y notas largas ajenas al acorde."""
    ev = [(t, t + d, n, p) for p, ns in c.p.items() if p.split('.')[0] not in PERC for t, d, n, v in ns]
    out = {}
    ev.sort()
    for i, (a, b, n, p) in enumerate(ev):
        for a2, b2, n2, p2 in ev[i + 1:]:
            if a2 >= b: break
            sol = (min(b, b2) - a2) * c.u
            if abs(n - n2) % 12 in (1, 11) and abs(n - n2) < 26 and sol > 0.45:
                k = (int(a2 // c.c) + 1, c.ac[int(a2 // c.c) % c.nc]); out.setdefault(k, set()).add('%s %d / %s %d (%.1fs)' % (p, n, p2, n2, sol))
    return out


if __name__ == '__main__':
    dest = sys.argv[1]; os.makedirs(dest, exist_ok=True)
    for f in TODOS:
        for c in f():
            c.guardar(dest, 240 if c.c == 6 else 120)
            ch = revisar(c)
            print('%-13s %6.2f s  %4d notas  %2d pistas  choques sostenidos: %d compases' % (c.nombre, c.seg, sum(map(len, c.p.values())), len(c.p), len(ch)))
            if '-v' in sys.argv:
                for k in sorted(ch): print('   ', k, sorted(ch[k])[:4])
