# Madrid Ahora · Madrid en 1 Minuto

Web en directo: **https://madriden1minuto.github.io/**

## Cómo está construida
- `docs/` — la web (estática, GitHub Pages).
  - `index.html` — estructura.
  - `css/app.css` — estilos.
  - `js/app.js` — lógica por módulos (núcleo, mapa, listas, luz, gratis, app). Cada módulo se ejecuta con `safe()`: si uno falla, el resto sigue funcionando.
  - `vendor/leaflet/` — librería de mapas (copia local, sin depender de terceros).
  - `manifest.webmanifest`, `sw.js`, `icons/` — instalar como app en el móvil.
- `scripts/` — robots de datos: `live.py` (avisos CRTM + luz REE), `gratis.py` (actividades gratuitas del Ayuntamiento), `build_network.py` (mapa de Metro y Cercanías desde GTFS del CRTM), `deploy.sh` (publicar).
- `tests/smoke.py` — pruebas automáticas de la web en ordenador y móvil.

## Regla de oro: lo nuevo no rompe lo viejo
1. Todo cambio va a `main`.
2. `check.yml` ejecuta las pruebas. **Solo si pasan**, ese código se marca como `stable` y se publica.
3. Los robots (`live.yml` cada 10 min, `network.yml` semanal) publican siempre la versión `stable` con datos frescos.
4. Si algo falla, la web pública se queda en la última versión que funcionaba.

## Fuentes
CRTM (avisos y GTFS), Red Eléctrica (PVPC), Ayuntamiento de Madrid (datos abiertos), © OpenStreetMap · © CARTO. Mapa de elaboración propia, no es el plano oficial.
