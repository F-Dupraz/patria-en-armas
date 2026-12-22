"""Escribe js/audio-datos.js a partir de audio-src/manifiesto.json. Lo llama empaquetar.py; suelto: python datos.py"""
import json, os

TEMAS = [('menu', ['menu']), ('acto1', ['acto1-calma', 'acto1-oleada']), ('acto2', ['acto2-calma', 'acto2-oleada']),
         ('acto3', ['acto3-calma', 'acto3-oleada']), ('jefe', ['jefe'])]


def escribir(raiz):
    m = json.load(open(raiz + '/audio-src/manifiesto.json')); L = []
    L += ['/* Generado por audio-src/fuente/datos.py: no editar a mano.', ' * dur: largo exacto del loop en segundos · n: variantes · vol: volumen de mezcla */', 'window.TD.SONIDOS = {', '  musica: {']
    L.append(',\n'.join("    %s: { capas: [%s], dur: %.9g }" % (k, ', '.join("'%s'" % c for c in cs), m['musica'][cs[0]]['duracion']) for k, cs in TEMAS))
    L += ['  },', '  efectos: {']
    ef = []
    for n, e in m['efectos'].items():
        k = len(e['archivos']); ef.append('    %s: { %svol: %g }' % (n, 'n: %d, ' % k if k > 1 else '', e['volumen']))
    L += [',\n'.join(ef), '  }', '};']
    open(raiz + '/js/audio-datos.js', 'w').write('\n'.join(L) + '\n')


if __name__ == '__main__': escribir(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
