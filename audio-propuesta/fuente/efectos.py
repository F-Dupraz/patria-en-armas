"""Los 32 efectos: capas de grabaciones reales, sin osciladores. Uso: efectos.py CARPETA [nombre...]

Cada efecto ocupa su lugar en el espectro para que se distingan en plena batalla:
  cannon grave y largo · boom tierra y escombro · shot chasquido medio y seco · slash metal agudo
  hit golpe opaco cortito · die voz · coin tintineo muy agudo · bola silbido que gira
"""
import json, os, sys
import soundfile as sf
from motor import *
from pedalboard import Reverb, Distortion, PitchShift

LV = 'lavenderdotpet/cc0-public-domain-sounds/'
BANG, CIEN, CIEN2, MM = LV + '25-CC0-bang-sfx/', LV + '100-CC0-SFX/', LV + '100-cc0-sfx-2/', LV + '100-CC0-wood-metal-SFX/'
RPG, AGUA, ROTO, K1, K2 = LV + '80-CC0-RPG-SFX/', LV + '40-cc0-water-splash-slime-sfx/', LV + '75-cc0-breaking-falling-hit-sfx/', LV + 'kenney_impactsounds/Audio/', LV + 'kenney_rpgaudio/Audio/'
CR1, CR2, AIRE_, BAR, CAS = LV + '80-CC0-creature-SFX/', LV + '80-CC0-creature-sfx-2/', LV + 'Micro Pack - Organic Wooshes/', LV + '25-CC0-mud-sfx/', LV + 'kenney_casinoaudio/Audio/'
OC = 'facebookincubator/meta-open-sound/corpora/oculus-audio-pack/ogg/'
USADOS = {}          # efecto -> archivos, para CREDITOS.md
_act = [None]

E = {}
def efecto(nombre, dur, var=None, hp=40, sala_=None, clip=0.0, final=None, estereo=.6):
    def d(f):
        E[nombre] = dict(f=f, dur=dur, var=var, hp=hp, sala=sala_, clip=clip, final=final or [], est=estereo); return f
    return d


def cap(ruta, g=0, t=0, paso=0, ini=0, dur=None, cae=None, eq=(), sube=None, pan=0):
    """Una capa: grabación recortada, transportada, filtrada y puesta en el tiempo t. g en dB (pico)."""
    USADOS.setdefault(_act[0], set()).add(ruta)
    x = leer(os.path.join(BANCO, ruta)); x = x[inicio(x) + int(ini * SR):]
    if paso: x = soxr.resample(x, SR * 2 ** (paso / 12), SR, 'HQ')
    if dur: x = x[:int(dur * SR)]
    x = x.copy(); n = len(x)
    if eq: x = Pedalboard(list(eq))(x.T.astype('float32'), SR).T.astype('float64')
    if cae: x *= np.exp(-np.arange(n) / SR / cae)[:, None]
    if sube: k = min(n, int(sube * SR)); x[:k] *= np.linspace(0, 1, k)[:, None] ** 1.5
    k = min(n, int(.02 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
    if ini and not sube: x[:48] *= np.linspace(0, 1, 48)[:, None]
    x *= 10 ** (g / 20) / (np.abs(x).max() + 1e-9)
    return t, paneo(x, pan) if pan else x


def son(inst, notas, g=0, t=0, eq=(), pan=0, L=6.0):
    """Notas de un instrumento del banco: [(t, dur, nota, vel)]. g en dB (pico)."""
    x = np.zeros((int(L * SR), 2)); off = .15
    y = tocar(inst, [(a + off, d, n, v) for a, d, n, v in notas], len(x), 5, .6)
    USADOS.setdefault(_act[0], set()).update(elegidos(inst, notas))
    if eq: y = Pedalboard(list(eq))(y.T.astype('float32'), SR).T.astype('float64')
    y *= 10 ** (g / 20) / (np.abs(y).max() + 1e-9)
    return t - off, paneo(y, pan) if pan else y


def redoble(t0, d, v0, v1, paso=.058):
    n = int(d / paso); return [(t0 + i * d / n, .1, 0, (v0 + (v1 - v0) * i / n) * (1 if i % 2 == 0 else .85)) for i in range(n)]


HP, LP, PK, HS, LS = HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter

# ------------------------------------------------------------ interfaz: madera, cuero, papel, llaves
@efecto('click', .12, hp=150)
def _(i): return [cap(K1 + 'impactWood_light_002.ogg', 0, paso=3, dur=.09, cae=.03), cap(IDI + 'Woodblock/wood_click_mp.wav', -9, paso=-3, dur=.08, cae=.02)]
@efecto('pause', .32, hp=90)
def _(i): return [cap(G + 'mallet/EthnicLargeMallet_hit_mf_1.wav', 0, paso=4, dur=.22, cae=.07), cap(P3 + 'click_rr1.wav', -9, .0, -2, dur=.12, cae=.04), cap(G + 'mallet/EthnicLargeMallet_hit_pp_1.wav', -3, .11, -1, dur=.2, cae=.07)]
@efecto('resume', .32, hp=90)
def _(i): return [cap(G + 'mallet/EthnicLargeMallet_hit_pp_1.wav', -4, 0, 1, dur=.15, cae=.06), cap(G + 'mallet/EthnicLargeMallet_hit_mf_1.wav', 0, .10, 7, dur=.2, cae=.07), cap(P3 + 'click_rr2.wav', -7, .10, 2, dur=.12, cae=.04)]
@efecto('build', .62, hp=60)
def _(i): return [cap(MM + 'wood_hammer_01.ogg', 0, 0, dur=.2, cae=.09), cap(K1 + 'impactPlank_medium_000.ogg', -3, 0, dur=.2, cae=.08), cap(MM + 'wood_hammer_02.ogg', 0, .19, 1, dur=.2, cae=.09),
                  cap(K1 + 'impactPlank_medium_001.ogg', -2, .19, dur=.25, cae=.08), cap(K1 + 'impactWood_heavy_000.ogg', 0, .38, dur=.24, cae=.10), cap(MM + 'wood_hit_03.ogg', -6, .38, dur=.2, cae=.08)]
@efecto('upgrade', .95, hp=80)
def _(i): return [cap(IDI + 'Anvil/Anvil_Hit1_v3_rr1_Mid.wav', -5, 0, dur=.4, cae=.12, eq=[HP(500)]), cap(K1 + 'impactWood_heavy_001.ogg', -3, 0, dur=.2, cae=.08),
                  son('trompeta_s', [(.12, .12, 62, 78), (.24, .12, 69, 84), (.36, .3, 74, 96)], 0), son('corno_s', [(.36, .3, 62, 90)], -6), son('caja', redoble(.1, .26, 34, 70), -9)]
@efecto('sell', .6, hp=150)
def _(i): return [cap(K2 + 'handleSmallLeather2.ogg', -8, 0, dur=.22), cap(K2 + 'handleCoins.ogg', 0, 0, dur=.4), cap(RPG + 'item_coins_01.ogg', -3, 0, 1, dur=.2, cae=.05), cap(RPG + 'item_coins_01.ogg', -4, .13, 1, dur=.32, cae=.12)]
@efecto('coin', .26, 3, hp=1200, estereo=.3)
def _(i): return [cap(RPG + 'item_coins_0%d.ogg' % (3, 1, 3)[i], 0, 0, (5, 3, 8)[i], dur=.22, cae=.07, eq=[HP(2200)]), cap(RPG + 'item_coins_0%d.ogg' % (4, 3, 1)[i], -6, .055, (7, 9, 6)[i], dur=.18, cae=.05, eq=[HP(2500)])]
@efecto('deny', .34, hp=70)
def _(i): return [cap(K2 + 'metalLatch.ogg', -6, 0, -5, dur=.12, cae=.05), cap(K1 + 'impactWood_medium_000.ogg', 0, 0, -3, dur=.15, cae=.06), cap(K1 + 'impactWood_medium_001.ogg', 0, .13, -6, dur=.2, cae=.07), cap(MM + 'wood_hit_05.ogg', -9, .13, -4, dur=.15, cae=.05)]
@efecto('ready', .8, hp=200)
def _(i): return [son('criolla', [(0, .5, 69, 96), (.085, .6, 76, 104)], 0), cap(IDI + 'Triangles/Triangle3_Hit_v1_rr1_Mid.wav', -13, .085, 0, dur=.6, cae=.2), cap(K1 + 'impactWood_light_001.ogg', -10, 0, dur=.1, cae=.03)]

# ------------------------------------------------------------ combate
@efecto('shot', .42, 4, hp=110, clip=4, estereo=.4)
def _(i):          # avancarga: chispa, estampido seco y un poco de aire
    return [cap(BANG + ('shot_01.ogg', 'shot_02.ogg', 'shot_03.ogg', 'shot_01.ogg')[i], 0, 0, (-1, -3, -1, 2)[i], dur=.3, cae=.09), cap(BANG + ('bang_05.ogg', 'bang_02.ogg', 'bang_04.ogg', 'bang_07.ogg')[i], -5, 0, (2, 3, 1, 4)[i], dur=.35, cae=.055, eq=[HP(200)]),
            cap(IDI + 'Slapstick/slapstick_rr%d.wav' % (1, 2, 3, 2)[i], -7, 0, (-5, -4, -6, -3)[i], dur=.1, cae=.03), cap(BANG + 'bang_06.ogg', -17, .02, 3, ini=.04, dur=.38, cae=.13, eq=[HP(700)])]
@efecto('cannon', 1.15, 3, hp=32, clip=5, estereo=.7)
def _(i):          # pieza de a 8: patada grave, estampido y cola que rueda
    return [cap(STR + 'Bass Drum 1/BDrumNew_hit_v7_rr%d_Sum.wav' % (1, 2, 1)[i], 0, 0, (-5, -4, -7)[i], dur=.7, cae=.2, eq=[LP(700)]), cap(BANG + 'cannon_0%d.ogg' % (1, 4, 2)[i], -1, 0, (-3, -4, -2)[i], dur=.9, cae=.22, eq=[LS(150, 3)]),
            cap(BANG + 'bang_0%d.ogg' % (1, 3, 9)[i], -6, .004, -5, dur=.8, cae=.2), cap(CIEN2 + 'sfx100v2_thunder_01.ogg', -12, .06, 0, ini=.25, dur=1.05, cae=.4, sube=.06), cap(IDI + 'Slapstick/slapstick_rr1.wav', -12, 0, -9, dur=.08, cae=.03)]
@efecto('boom', .85, 3, hp=45, clip=3, estereo=.8)
def _(i):          # la bala que pica: tierra y piedras, sin el estampido del cañón
    return [cap(K1 + 'impactMining_00%d.ogg' % (0, 1, 3)[i], 0, 0, (-4, -3, -5)[i], dur=.4, cae=.12), cap(CIEN + 'explosion.ogg', -2, 0, (-3, -5, -1)[i], dur=.5, cae=.13), cap(BANG + 'bang_%s.ogg' % ('08', '10', '03')[i], -7, .01, -4, dur=.5, cae=.12),
            cap(ROTO + 'bfh1_rock_falling_0%d.ogg' % (1, 3, 5)[i], -8, .09, -3, dur=.7, cae=.3), cap(BAR + 'mud_%s.ogg' % ('03', '08', '14')[i], -10, .05, -2, dur=.4, cae=.15)]
@efecto('bola', .5, 3, hp=180, estereo=.9)
def _(i):          # boleadoras: tres vueltas que se aceleran y salen
    g_ = (('Swish 1', 'Swish 4', 'Slash'), ('Swish 2', 'Classic Swish 1', 'Slash'), ('Swish 4', 'Swish 1', 'Swish 6'))[i]; p = (-3, -2, -5)[i]
    return [cap(AIRE_ + g_[0] + '.wav', -3, 0, p, dur=.16, cae=.08, pan=-.5), cap(AIRE_ + g_[1] + '.wav', -2, .11, p + 2, dur=.15, cae=.08, pan=.5), cap(AIRE_ + g_[2] + '.wav', 0, .205, p + 4, dur=.28, cae=.11, pan=-.1),
            cap(K2 + 'handleSmallLeather.ogg', -10, 0, 2, dur=.12, cae=.05)]
@efecto('hit', .17, 4, hp=120, clip=2, estereo=.3)
def _(i):          # plomo contra paño y cuero: opaco y mínimo
    return [cap(K1 + 'impactPunch_medium_00%d.ogg' % (0, 1, 2, 3)[i], -2, 0, (5, 6, 4, 7)[i], ini=.012, dur=.13, cae=.035), cap(K1 + 'impactGeneric_light_00%d.ogg' % (0, 1, 2, 3)[i], 0, 0, 2, dur=.1, cae=.03), cap(K2 + 'chop.ogg', -8, 0, (0, 2, -2, 3)[i], dur=.09, cae=.025)]
@efecto('slash', .42, 4, hp=700, estereo=.5)
def _(i):          # sable: aire, filo y un canto corto
    return [cap(AIRE_ + ('Slash', 'Swish 1', 'Swish 6', 'Classic Swish 2')[i] + '.wav', -7, 0, 3, dur=.12, cae=.06), cap(RPG + 'blade_0%d.ogg' % (1, 3, 1, 3)[i], -5, 0, (0, -2, -3, 1)[i], ini=(.03, .02, .04, .02)[i], dur=.3, cae=.1),
            cap(OC + 'WEAPSwrd_Sword_OS_0%d.ogg' % (1, 2, 1, 2)[i], 0, .010, (2, 5, -1, 7)[i], dur=.36, cae=.075, eq=[HP(1500), HS(4000, 3)])]
@efecto('die', .62, 4, hp=110, estereo=.3)
def _(i):          # quejido corto y cuerpo que cae; nada de sangre
    v = ('VOXMale_Male02Hurt_OS_01', 'VOXMale_Male01Hurt_OS_01', 'VOXMale_Male02Hurt_OS_02', 'VOXMale_Male01Hurt_OS_03')[i]
    return [cap(OC + v + '.ogg', 0, 0, (-2, -1, -3, -3)[i], ini=(.055, .02, .04, .025)[i], dur=.4, eq=[LP(5000)]), cap(K1 + 'impactSoft_heavy_00%d.ogg' % i, -5, .2, 2, dur=.3, cae=.09), cap(OC + 'CLOTHMvmt_MovementWithGear_OS_0%d.ogg' % (i + 1), -13, .16, 0, dur=.35, cae=.15)]
@efecto('splash', .95, 3, hp=70, estereo=.9)
def _(i):
    return [cap(AGUA + 'splash_%s.ogg' % ('05', '03', '14')[i], 0, 0, (-4, -5, -3)[i], dur=.8, cae=.25), cap(AGUA + 'splash_%s.ogg' % ('07', '12', '02')[i], -5, .05, -3, dur=.85, cae=.3), cap(K1 + 'impactSoft_heavy_001.ogg', -3, 0, -3, dur=.3, cae=.1), cap(CIEN + 'splash_0%d.ogg' % (1, 2, 1)[i], -7, .02, -4, dur=.7, cae=.25)]
@efecto('disabled', 1.0, hp=45, clip=2)
def _(i):          # la torre queda fuera de combate: madera que quiebra y se desploma
    return [cap(K1 + 'impactWood_heavy_002.ogg', 0, 0, -4, dur=.3, cae=.12), cap(MM + 'wood_breaking_01.ogg', -1, 0, -3, dur=.5, cae=.2), cap(ROTO + 'bfh1_wood_falling_01.ogg', -4, .16, -4, dur=.75, cae=.3), cap(MM + 'wood_falling_03.ogg', -5, .3, -3, dur=.6, cae=.25), cap(K1 + 'impactMining_002.ogg', -3, .3, -4, dur=.4, cae=.13)]
@efecto('langostas', 1.75, hp=900, estereo=1.0)
def _(i):          # manga: muchos aleteos reales superpuestos que llegan y se van
    rng = np.random.default_rng(3); out = []
    bichos = [CR2 + 'bug_%s.ogg' % n for n in ('05', '07', '08', '09', '12')] + [CR1 + 'bug_03.ogg', IDI + 'Shaker, Small/Mid_Shaker_Roll_Fast_rr1.wav', K2 + 'bookFlip2.ogg', CAS + 'cardFan1.ogg']
    for k in range(64):
        t = float(rng.uniform(0, 1.4)); e = np.sin(np.pi * (t + .15) / 1.7) ** 1.2
        out.append(cap(bichos[k % len(bichos)], -14 + 20 * np.log10(max(e, .05)) + rng.uniform(-4, 2), t, float(rng.uniform(-4, 7)), dur=float(rng.uniform(.12, .3)), sube=.03, eq=[HP(1200)], pan=float(rng.uniform(-.9, .9))))
    return out

# ------------------------------------------------------------ órdenes y avisos (en quintas y octavas de Re: no chocan con la música)
@efecto('horn', 1.35, hp=80, sala_=-11)
def _(i): return [son('corno', [(0, .28, 50, 100), (.3, .8, 57, 112)], 0), son('trombon', [(.3, .8, 45, 100)], -5)]
@efecto('ability', .8, hp=80, sala_=-14)
def _(i): return [son('caja', redoble(0, .16, 60, 90, .05), -6), son('trompeta_s', [(.0, .1, 69, 90), (.12, .1, 69, 92), (.24, .32, 74, 112)], 0), son('corno_s', [(.24, .3, 62, 105)], -5), son('bombo', [(.24, .1, 0, 110)], -2), cap(K2 + 'drawKnife2.ogg', -9, .1, 1, dur=.4, eq=[HP(1500)])]
@efecto('life', .75, hp=45)
def _(i): return [son('bombo', [(0, .1, 0, 115), (.17, .1, 0, 90)], 0), son('timbal', [(0, .5, 50, 100)], -5), son('trombon_s', [(0, .3, 51, 96), (.17, .35, 50, 90)], -3, eq=[LP(2500)])]
@efecto('alarm', 1.15, hp=200)
def _(i):          # campana de cabildo tocada a rebato + redoble
    b = IDI + 'Tubular Bells 1/chimes_D4_ff_rr2.wav'; c = CIEN + 'bell_02.ogg'
    return [cap(b, -2, t, .3, dur=.5 if t < .7 else .45, cae=.16) for t in (0, .22, .44, .66)] + [cap(c, -4, t, 0, dur=.3, cae=.1) for t in (0, .22, .44, .66)] + [son('caja', redoble(0, .85, 50, 80), -8)]
@efecto('levelup', 1.3, hp=90, sala_=-13)
def _(i): return [son('trompeta_s', [(0, .1, 62, 86), (.11, .1, 66, 90), (.22, .1, 69, 94)], -2), son('trompeta', [(.34, .6, 74, 104)], 0), son('corno', [(.34, .6, 66, 95)], -6), son('caja', redoble(0, .34, 36, 74), -9), son('platos', [(.34, .1, 0, 60)], -11), son('timbal', [(.34, .6, 50, 90)], -6)]
@efecto('medal', 1.5, hp=90, sala_=-12)
def _(i): return [son('trompeta_s', [(0, .1, 69, 88), (.12, .1, 69, 90), (.24, .1, 74, 95)], -2), son('trompeta', [(.38, .7, 81, 104)], 0), son('trompeta', [(.38, .7, 74, 96)], -5), cap(IDI + 'Triangles/Triangle3_Hit_v2_rr1_Mid.wav', -12, .38, 0, dur=1.0, cae=.4), son('glock', [(.38, .8, 86, 90), (.46, .8, 93, 90)], -12), son('timbal', [(.38, .6, 50, 85)], -8)]
@efecto('wave', 1.9, hp=60, sala_=-11)
def _(i): return [son('caja', redoble(0, .52, 34, 88), -5), son('cuerda', redoble(0, .52, 34, 88), -8), son('trompeta_s', [(0, .1, 69, 92), (.13, .1, 69, 94), (.26, .1, 74, 98), (.40, .1, 69, 98)], -1), son('trompeta', [(.54, .75, 74, 112)], 0), son('corno', [(.54, .75, 57, 100)], -7), son('bombo', [(.54, .1, 0, 115)], -2), son('marcha', [(.54, .1, 0, 110)], -3)]
@efecto('wavefinal', 2.9, hp=40, sala_=-10)
def _(i): return [son('caja', redoble(0, .78, 34, 96), -5), son('cuerda', redoble(0, .78, 34, 96), -7), son('trompeta_s', [(0, .1, 62, 92), (.13, .1, 62, 94), (.26, .1, 69, 98), (.39, .1, 69, 98), (.52, .12, 74, 102), (.66, .12, 69, 104)], -2), son('trompeta', [(.8, 1.2, 81, 115), (.8, 1.2, 74, 110)], 0),
                  son('trombon', [(.8, 1.2, 50, 112), (.8, 1.2, 57, 108)], -4), son('corno', [(.8, 1.2, 62, 108)], -5), son('gran', [(.8, .1, 0, 118)], -2), son('platos', [(.8, .1, 0, 100)], -7), cap(BANG + 'cannon_01.ogg', -1, .8, -4, dur=1.0, cae=.25), cap(CIEN2 + 'sfx100v2_thunder_01.ogg', -9, .85, 0, ini=.25, dur=1.8, cae=.6, sube=.05)]
@efecto('waveclear', 1.6, hp=80, sala_=-12)
def _(i): return [son('trompeta', [(0, .13, 74, 90), (.15, .13, 69, 88), (.3, .75, 74, 100)], 0), son('corno', [(0, .13, 62, 90), (.15, .13, 57, 88), (.3, .75, 62, 96)], -4), son('criolla', [(.3 + k * .018, 1.0, n, 100) for k, n in enumerate((50, 57, 62, 69, 74))], -4), son('bombo', [(.3, .1, 0, 95)], -5), son('caja', [(.3, .1, 0, 80)], -9)]
@efecto('boss', 3.1, hp=32, sala_=-9)
def _(i): return [son('trombon', [(0, .75, 45, 122), (.85, 1.4, 38, 124)], 0), son('tuba', [(0, .75, 33, 120), (.85, 1.4, 38, 122)], -3), son('corno', [(0, .75, 52, 118), (.85, 1.4, 50, 122)], -3), son('gran', [(0, .1, 0, 118), (.85, .1, 0, 125)], -1), son('timbal', [(0, .8, 45, 115), (.85, 1.4, 50, 120)], -4), son('gong', [(.85, .1, 0, 90)], -7),
                  son('bombo', [(.43, .1, 0, 90), (.57, .1, 0, 100), (.71, .1, 0, 110)], -4), cap(BANG + 'cannon_04.ogg', -5, .85, -5, dur=.9, cae=.25)]
@efecto('win', 4.2, hp=50, sala_=-10)
def _(i):
    f = [(0, .15, 69), (.18, .15, 69), (.36, .3, 74), (.72, .16, 78), (.9, .16, 76), (1.08, .3, 74), (1.44, .16, 76), (1.62, .16, 78), (1.8, 1.7, 81)]
    return [son('trompeta', [(t, d, n, 100) for t, d, n in f], 0), son('trompeta', [(1.8, 1.7, 74, 96), (1.8, 1.7, 78, 96)], -4), son('corno', [(.36, .34, 62, 92), (.72, .34, 62, 92), (1.08, .34, 59, 92), (1.44, .34, 61, 94), (1.8, 1.7, 62, 100), (1.8, 1.7, 66, 98)], -4), son('trombon', [(.36, .34, 50, 92), (.72, .34, 54, 92), (1.08, .34, 55, 92), (1.44, .34, 57, 96), (1.8, 1.7, 50, 100)], -4),
            son('caja', redoble(1.3, .5, 36, 92) + [(t, .1, 0, 70) for t in (.36, .72, 1.08, 1.8, 2.16, 2.34, 2.52, 2.88)], -7), son('bombo', [(t, .1, 0, 100) for t in (.36, 1.08, 1.8, 2.52)], -3), son('platos', [(1.8, .1, 0, 95)], -7), son('timbal', [(1.8, 1.5, 50, 110)], -4)]
@efecto('lose', 3.6, hp=45, sala_=-8)
def _(i): return [son('violin', [(0, .5, 77, 84), (.5, .5, 76, 82), (1.0, .5, 74, 80), (1.5, 1.5, 69, 82)], -3), son('chelos', [(0, .5, 50, 96), (.5, .5, 49, 94), (1.0, .5, 48, 92), (1.5, 1.5, 45, 98)], 0), son('fagot', [(1.5, 1.5, 57, 90)], -7), son('bombo', [(0, .1, 0, 70), (.5, .1, 0, 66), (1.0, .1, 0, 70), (1.5, .1, 0, 96)], -3), son('caja', redoble(1.05, .42, 20, 44), -15), son('gran', [(1.5, .1, 0, 76)], -6)]
@efecto('star', 1.0, 3, hp=250)
def _(i):          # 1ª, 2ª y 3ª estrella suben Re-La-Re: el juego pide star(0), star(1), star(2)
    n = (74, 81, 86)[i]; return [son('criolla', [(0, .7, n - 12, 105), (.012, .7, min(n - 5, 83), 90)], -3), son('glock', [(0, .8, n + 5 - 5, 95)], -5), son('arpa', [(0, .8, n, 95)], -2), cap(IDI + 'Triangles/Triangle3_Hit_v1_rr2_Mid.wav', -14, 0, 0, dur=.7, cae=.25)]


def armar(nom, i=0):
    e = E[nom]; _act[0] = nom; capas = e['f'](i); n = int(e['dur'] * SR)
    x = np.zeros((n, 2))
    for t, y in capas:
        p = int(round(t * SR)); a = max(0, -p); y = y[a:]; p = max(0, p); k = min(n - p, len(y))
        if k > 0: x[p:p + k] += y[:k]
    pl = [HighpassFilter(e['hp'])]
    if e['clip']: pl += [Compressor(-14, 3, 2, 60)]
    if e['sala'] is not None:
        h = Pedalboard([HighpassFilter(200), Convolution(sala(1.1, pre=.012), 1.0, sample_rate=SR)])(x.T.astype('float32'), SR).T.astype('float64')
        x = x + h * 10 ** (e['sala'] / 20)
    x = Pedalboard(pl)(x.T.astype('float32'), SR).T.astype('float64')
    if e['clip']:                     # saturación suave: más cuerpo con el mismo pico
        x /= np.abs(x).max(); k = 10 ** (e['clip'] / 20); x = np.tanh(x * k) / np.tanh(k)
    m = x.mean(1)[:, None]; x = m + (x - m) * e['est']
    q = inicio(x, -34); x = x[max(0, q - 24):]                              # arranca ya
    en = np.convolve(np.abs(x).max(1), np.ones(480) / 480, 'same'); v = np.where(en > en.max() * 10 ** (-48 / 20))[0]
    x = x[:v[-1] + 480]; k = min(len(x) // 3, int(.06 * SR)); x[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]; x[:24] *= np.linspace(0, 1, 24)[:, None]
    return x * 10 ** ((-3.0 - pico_real(x)) / 20)


def nombres(nom):
    v = E[nom]['var']; return [(nom, 0)] if not v else [('%s-%d' % (nom, i + 1), i) for i in range(v)]


if __name__ == '__main__':
    dest = sys.argv[1]; os.makedirs(dest + '/wav/efectos', exist_ok=True)
    for nom in sys.argv[2:] or E:
        for fn, i in nombres(nom):
            x = armar(nom, i); sf.write('%s/wav/efectos/%s.wav' % (dest, fn), x, SR, subtype='PCM_24')
    if len(sys.argv) < 3: json.dump({k: sorted(v) for k, v in USADOS.items()}, open(dest + '/usados-efectos.json', 'w'), indent=1)
    print(len(E), 'efectos')
