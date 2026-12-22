"""Escribe CREDITOS.md: cada sample que suena de verdad, su fuente y su licencia. Uso: creditos.py CARPETA DESTINO"""
import json, os, sys, glob
from motor import *

dest, sal = sys.argv[1:3]
uso = {}
for f in sorted(glob.glob(dest + '/midi/*.mid')):
    for p in leer_midi(f).values():
        for r in elegidos(p['inst'], p['notas']): uso.setdefault(r, set()).add('♪' + os.path.basename(f)[:-4])
for n, l in json.load(open(dest + '/usados-efectos.json')).items():
    for r in l: uso.setdefault(r, set()).add(n)

RUB = 'rubberduck (OpenGameArt)'
FUENTES = [      # prefijo, nombre, autoría, licencia, dónde
    ('freesound/', 'Bombo Leguero 122 Bpm.wav (bombo legüero)', 'CarlosCarty (Freesound)', '**CC BY 4.0 (crédito obligatorio)**', 'https://freesound.org/s/451314/'),
    ('sgossner/vsco-2-ce/', 'VSCO 2 Community Edition', 'Versilian Studios: Sam Gossner y Simon Dalzell (Ivy Audio)', 'CC0 1.0', 'https://github.com/sgossner/VSCO-2-CE'),
    ('sgossner/vcsl/', 'Versilian Community Sample Library (VCSL)', 'Versilian Studios', 'CC0 1.0', 'https://github.com/sgossner/VCSL'),
    ('facebookincubator/meta-open-sound/systems/', 'Meta Nylon Guitar (guitarra criolla)', 'Meta Platforms, Inc.', 'CC0 1.0', 'https://github.com/facebookincubator/meta-open-sound'),
    ('facebookincubator/meta-open-sound/corpora/', 'Oculus Audio Pack 01', 'Oculus VR, LLC', '**CC BY 4.0 (crédito obligatorio)**', 'https://github.com/facebookincubator/meta-open-sound'),
    ('lavenderdotpet/cc0-public-domain-sounds/kenney_', 'Kenney: Impact Sounds, RPG Audio y Casino Audio', 'Kenney (kenney.nl)', 'CC0 1.0', 'https://kenney.nl'),
    ('lavenderdotpet/cc0-public-domain-sounds/Micro', 'Micro Pack: Organic Wooshes', 'Ben Burnes (Abstraction)', 'CC0 1.0', 'https://abstractionmusic.com'),
    ('lavenderdotpet/cc0-public-domain-sounds/', 'Packs «CC0 SFX» (disparos, golpes, agua, criaturas, monedas)', RUB, 'CC0 1.0', 'https://opengameart.org/users/rubberduck'),
]
grupo = {}
for r in sorted(uso):
    grupo.setdefault(next(i for i, f in enumerate(FUENTES) if r.startswith(f[0])), []).append(r)
L = ['# Créditos del audio', '',
     'La música es original, compuesta para Patria en Armas. Los sonidos son grabaciones reales, recortadas, transportadas y',
     'mezcladas; **los samples crudos no están en el repo**. Todas las licencias permiten uso comercial.', '',
     '| Fuente | Autoría | Licencia | Samples | Origen |', '|---|---|---|---|---|']
for i, f in enumerate(FUENTES):
    if i in grupo: L.append('| %s | %s | %s | %d | %s |' % (f[1], f[2], f[3], len(grupo[i]), f[4]))
oc = sorted({n for r in uso if '/corpora/' in r for n in uso[r]})
L += ['', '## Texto que hay que mostrar con el juego', '',
      'Lo exigen dos licencias CC BY 4.0: la del bombo (música y varios efectos) y la de un pack usado en %s.' % ' y '.join('`%s`' % n for n in oc), '',
      '> «Bombo Leguero 122 Bpm.wav» by CarlosCarty (https://freesound.org/s/451314/), licensed under CC BY 4.0',
      '> (https://creativecommons.org/licenses/by/4.0/). Modified: sliced into single hits, pitched, layered, filtered and mixed.', '>',
      '> «Oculus Audio Pack 01» by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/),',
      '> licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Files renamed to the UCS naming convention;',
      '> OGG previews transcoded from the original WAVs. Modified: trimmed, pitched, filtered and mixed.', '',
      'El resto es CC0: no obliga a nada, pero Versilian Studios, Kenney y Ben Burnes agradecen la mención.', '',
      '## Aclaraciones', '',
      '- **Bombo legüero:** es real, según su autor. Sale de la escucha previa en alta calidad de Freesound (OGG), porque el WAV',
      '  original pide una cuenta. Se usan sus dos golpes de parche; las variantes son esas tomas apenas movidas de afinación.',
      '- **Aro del bombo:** palo contra el aro de madera de otro tambor grande (`EthnicLarge`, VSCO 2 CE), porque los del loop suenan cortados.',
      '- `pause` y `resume` usan otro tambor grabado (`EthnicLarge`, VSCO 2 CE).',
      '- **Criolla:** es una guitarra clásica de cuerdas de nailon.',
      '- Los packs de rubberduck, Kenney y Ben Burnes se bajaron de https://github.com/lavenderdotpet/cc0-public-domain-sounds; la',
      '  licencia de los de rubberduck se confirmó en sus páginas de OpenGameArt.',
      '- La reverberación es una respuesta de sala calculada por código: no usa grabaciones de terceros.', '',
      '## Cada sample', '', '`♪` = tema musical; sin nota = efecto.']
for i, f in enumerate(FUENTES):
    if i not in grupo: continue
    L += ['', '### %s · %s' % (f[1], f[3].replace('*', '')), '', '| Archivo | Dónde suena |', '|---|---|']
    base = '/'.join(f[0].split('/')[:2]).rstrip('/') + '/'
    for r in grupo[i]: L.append('| `%s` | %s |' % (r[len(base):], ', '.join(sorted(uso[r]))))
open(sal + '/CREDITOS.md', 'w').write('\n'.join(L) + '\n')
print(len(uso), 'samples;', {FUENTES[i][1][:20]: len(v) for i, v in grupo.items()}, 'Oculus en', oc)
