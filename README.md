# Dolby Renderer by astravox

Mezclador de audio espacial para hasta 72 pistas WAV mono o estéreo. El audio se procesa en el navegador, en tu dispositivo.

## Funciones

- Coloca objetos en la sala 3D y ajusta altura, distancia, apertura estéreo y ganancia. Silencia pistas o escúchalas en solo.
- Gira la sala, cambia entre perspectiva 3D, vista frontal y cenital, y controla el zoom con botones, rueda o pellizco.
- Reproduce, pausa, detén, repite en bucle o salta a otro punto. Compara la mezcla con una referencia estéreo.
- Monitorea en estéreo, binaural o 7.1.4. Mide sonoridad momentánea, de corto plazo e integrada (LUFS), rango de sonoridad (LRA) y pico real estimado (dBTP).

## Procesamiento y exportación

El motor procesa los WAV por bloques, aplica ganancia y atenúa por distancia. Usa paneo de potencia constante en estéreo y convolución con respuestas KEMAR en binaural. En 7.1.4 virtual, mide la sonoridad antes de simular los altavoces en auriculares.

- **WAV PCM de 24 bits** en estéreo, binaural o multicanal, sin normalización, limitador ni *dither*.
- **ADM BWF/BW64 de 24 bits a 48 kHz** con objetos estáticos. El perfil experimental admite una cama 7.1.2 y hasta 118 objetos mono.

El JSON de sesión guarda los ajustes y requiere los WAV originales.

Proyecto independiente de astravox, sin afiliación ni certificación de Dolby Laboratories.
