# Spatial Stem Mixer 0.4.0

PWA experimental para importar WAV, visualizar objetos de audio en una sala 3D y escuchar una previsualización binaural mediante Web Audio API y HRTF.

## Interfaz
- Visor 3D a pantalla completa, con cámara orbital y zoom por pellizco.
- Menú lateral superpuesto con tracks seleccionables y controles individuales plegables en cada track.
- Inspector flotante, desplazable y replegable.
- Stems estéreo representados por dos emisores enlazados. Anchura estéreo separa ambos emisores; azimut, elevación y distancia se aplican en conjunto.
- Arrastrar un emisor en el plano del visor modifica azimut y distancia horizontal.
- Reproducción, pausa/reanudación y detener.

## Coordenadas y audio
Azimut y elevación se convierten a coordenadas cartesianas 3D. La distancia es radial respecto al oyente. La parte frontal corresponde a Z negativa y la posterior a Z positiva. La API HRTF del navegador procesa las posiciones binaurales; no se añade un retardo Haas artificial porque no es una codificación fiable de delante/detrás. El modelo inverse de Web Audio atenúa por distancia y se incluye un filtro pasa-bajos aproximado.

## Limitaciones
La representación de esferas y sala es una visualización Canvas 2D con proyección perspectiva, no geometría WebGL. HRTF depende del navegador y no sustituye una HRTF individualizada. No simula acústica de sala, oclusión ni reverberación. No exporta ADM BWF ni Dolby Atmos. iPadOS puede suspender AudioContext en segundo plano; no se garantiza reproducción al salir de Safari/PWA.

## Instalación
Sube `index.html`, `manifest.webmanifest` y `sw.js` a la raíz del repositorio GitHub Pages. Recarga la PWA para que el service worker actualice la caché.
