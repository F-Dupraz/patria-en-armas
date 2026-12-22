"""Saca golpes sueltos de bombo legüero de un loop real. Correr una vez, antes de render.py y efectos.py.

Entrada: BANCO/freesound/451314_197130.ogg, escucha previa de alta calidad de
  «Bombo Leguero 122 Bpm.wav», de CarlosCarty (CC BY 4.0) https://freesound.org/s/451314/
El loop trae cuatro golpes distintos que se repiten: parche grave, parche medio y dos de aro.
"""
import os
import soundfile as sf
from motor import *

F = os.path.join(BANCO, 'freesound/'); os.makedirs(F + 'bombo', exist_ok=True)
X = leer(F + '451314_197130.ogg')


def golpe(t, dur, cae):
    x = X[int((t - .015) * SR):int((t + dur) * SR)]; m = np.abs(x).max(1)
    x = x[max(0, int(np.argmax(m > .1 * m.max())) - 48):].copy(); n = len(x); k = int(.06 * SR)
    x *= np.exp(-np.arange(n) / SR / cae)[:, None]; x[:24] *= np.linspace(0, 1, 24)[:, None]
    x[-k:] *= (np.cos(np.linspace(0, np.pi, k)) * .5 + .5)[:, None]; return x / np.abs(x).max()


grave, medio, aro1, aro2 = golpe(1.965, .305, .3), golpe(2.455, .3, .25), golpe(2.28, .165, .2), golpe(2.765, .3, .2)
tono = lambda x, p: soxr.resample(x, SR * 2 ** (p / 12), SR, 'HQ') if p else x


def guardar(n, *capas):
    y = np.zeros((SR // 2, 2))
    for x, g, t in capas: p = int(t * SR); y[p:p + len(x)] += x[:len(y) - p] * 10 ** (g / 20)
    sf.write(F + 'bombo/%s.wav' % n, y / np.abs(y).max() * .7, SR, subtype='PCM_24')


# tres fuerzas: más fuerte = más parche medio (ataque y cuerpo que se oyen también en un celular)
for i, (g, lp) in enumerate(((-11, 1500), (-6, 5000), (-2, 16000))):
    f = lambda x: Pedalboard([LowpassFilter(lp)])(x.T.astype('float32'), SR).T.astype('float64')
    for r, (a, b, d) in enumerate(((0, 0, 0), (-.35, .4, .003), (.3, -.5, .0015))):      # misma toma, apenas movida
        guardar('bombo_%d_%d' % (i + 1, r + 1), (f(tono(grave, a)), 0, 0), (f(tono(medio, b)), g, d))
for r, (x, p) in enumerate(((aro1, 0), (aro2, 0), (aro1, .5), (aro2, -.5))): guardar('aro_%d' % (r + 1), (tono(x, p), 0, 0))
