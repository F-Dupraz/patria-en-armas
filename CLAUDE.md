# Patria en Armas

Tower defense histórico argentino. HTML + JS vanilla + Canvas 2D, sin dependencias en runtime:
abre con `index.html`, sin servidor.

**Antes de crear o tocar cualquier asset o animación, leé [docs/ESTILO.md](docs/ESTILO.md).**

- Antes de decir «listo»: el chequeo de la sección 6 de la guía, completo.
- Git: rama nueva, commit y push. No abrir pull requests ni mergear.
- Cada nivel nuevo tiene que dar las 3 estrellas: el bot (`tools/balance/`), con la mejor estrategia
  que encuentre el buscador (`STARFIT=1 node sim.js search`), las consigue en al menos el 5% de las
  partidas. Como mínimo en Normal; lo ideal, también en Difícil. Se mide desde `tools/balance/` con
  `node sim.js rate normal,dificil 60 <nivel>` (el nivel se cuenta desde 0: el 10 es el `9`).
