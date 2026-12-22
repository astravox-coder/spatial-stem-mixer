# Historial de verificación de Dolby Renderer by astravox

## Versión 1.9 · Interacción y ventanas

- Se utilizó la demo en Chromium y WebKit de escritorio. En Chromium se simularon entradas táctiles, de lápiz y de ratón. En WebKit se usó el ratón. Se comprobó la posición final en perspectiva, vista cenital y vista frontal tanto en 1180 × 675 como en 390 × 844, con objetos mono y ambos canales de una pareja estéreo. También se comprobó el desplazamiento en grupo, deshacer y el ajuste de altura con Mayús. El gesto de zoom con dos dedos se simuló en Chromium.
- Se revisaron las transiciones del número de pista en cambios rápidos de selección, con selección múltiple y al volver a selección individual. Se comprobaron la anchura estéreo hasta 0°, las bocinas y el cambio de vista. Se conservó el archivo HEAD.glb original.
- Se comprobaron la cabecera y sus áreas de pulsación en 34 tamaños de pantalla, las esquinas fijas de la barra lateral y la posición de Añadir pistas e Idioma con la lista oculta. Se verificaron el cambio de idioma, los campos del inspector, los botones de reproducción durante el arrastre y la pulsación del indicador vertical en el inspector y Sonoridad. En Chromium también se simuló la cancelación de un gesto táctil sobre el indicador.
- Con zoom al 246 % en 1180 × 665 a 2× se comparó la zona izquierda al abrir Sonoridad y el ajuste de vidrio. Se midieron los límites de las superficies de ambas ventanas y se revisaron los extremos del tinte, el restablecimiento al 24 % y la conservación del valor después de soltar. Con ambas ventanas abiertas se revisó la alineación al cambiar entre orientación vertical y horizontal.
- En una prueba de 26 cambios de tinte a 1180 × 690 a 2× con zoom al 246 %, el dibujo de la sala pasó de 26 llamadas en la versión 1.8 a 0 en la 1.9. Esta comparación usa la escena quieta. La velocidad de composición depende del motor del navegador y del equipo.
- Se comprobó en Chromium la actualización de la caché desde la 1.8 y la recarga de la nueva versión sin conexión. Se mantuvieron el idioma y el nivel de vidrio guardados.
- La simulación no permite medir la latencia de un Apple Pencil físico en iPadOS. Esta revisión de interfaz omite las pruebas de audio, importación, exportación, metadatos y carga.

## Versión 1.8 · Sala y controles

- Chromium y WebKit de escritorio con la demo. Se verificaron las tres vistas, la activación y desactivación de las bocinas, la interpolación de posición y color, el fondo transparente del botón de tema oscuro y la generación de profundidad tanto con WebAssembly como con JavaScript.
- Se comprobó el dibujo de L y R con anchuras de 45°, 22°, 21°, 10°, 3°, 1°, 0,01° y 0°. Se revisó visualmente la marca conjunta a 0°.
- En Chromium se midió la alineación de la barra y los botones en ocho tamaños entre 320 × 568 y 1366 × 900, incluidos dos apaisados. Se comprobó el anclaje al arrastrar la cabecera y el cambio de tamaño desde la esquina inferior derecha.
- En Chromium sin interfaz gráfica a 1280 × 820 y densidad 2×, la mediana local de dibujo de la sala y refracción al mover una pista fue de 59,8 ms en la 1.7 y 22,2 ms en la 1.8. Al orbitar con bocinas fue de 80,7 y 28,1 ms respectivamente. Con aumento de 2,8× y bocinas fue de 114,1 y 75,3 ms. Se tomaron 15 muestras por caso tras tres fotogramas de calentamiento. El rendimiento depende del equipo, la escala y el navegador.
- Se conservó HEAD.glb byte por byte. No se probaron sesiones de carga, audio, importación, exportación ni metadatos en esta revisión visual.

## Versión 1.7 · Revisión visual

- Se verificó la identidad del archivo HEAD.glb y se revisó su iluminación desde el frente, el lateral y vistas inclinadas.
- Se comprobó el fundido del número al aproximar un objeto de la demo desde arriba y desde abajo.
- En Chromium y WebKit se revisaron las dimensiones compartidas de los botones, el acceso al selector nativo de idioma y la posición fija del panel Sonoridad. El arrastre desde el título y las esquinas dejó intactos el panel y el inspector.
- Se omitieron las pruebas de audio, importación, exportación, metadatos y carga. Las comprobaciones históricas que siguen pertenecen a las versiones indicadas.

## Versión 1.4.1 · Revisión de interfaz

- En Chromium con entrada táctil emulada se revisaron el arrastre diagonal sin inclinación, el retorno de 695 ms y los dos extremos del deslizador.
- Se revisaron seis tamaños de pantalla, desde 320 × 568 hasta 1380 × 840. La altura de los grupos flotantes fue uniforme en cada tamaño.
- Se corrigió un destello al reabrir la barra lateral. El indicador permaneció invisible durante la apertura, apareció después y se desvaneció al quedar inactivo.
- Se revisaron la oclusión de la sala en seis orientaciones, la transición de posición de las etiquetas y la selección con un máximo del 107 %.
- Se revisó el vidrio en WebKit a escala 2× con tintes del 0 %, 60 % y 100 %. El entorno fue emulado, sin un iPhone o iPad físico.
- En la demo interna, con la ayuda abierta, el indicador llegó al 100 % y el símbolo cambió unos 34 ms después del final sin un segundo destello. Con el bucle activo se reanudó desde el inicio.

En esta revisión se omitieron importación, exportación, metadatos, calidad de audio y carga masiva. Las comprobaciones que siguen corresponden exclusivamente a la versión anterior.

## Versión 1.3

Las pruebas se hicieron en Linux con Chromium y WebKit automatizados por Playwright. Las referencias de movimiento proceden de las grabaciones aportadas. La experiencia en un dispositivo Apple físico y el uso del símbolo local de SF Pro quedan sin verificar.

- **Vidrio y color.** Se comparó el interior del inspector sobre la sala durante un arrastre y en reposo, con tinte de 0, 50 y 100 % en ambos temas. Coincidieron los píxeles de los seis pares de recortes en Chromium. En el punto medio del lateral, el canal alfa de la capa de refracción llegó a cero a partir de 6 píxeles CSS. Se comprobaron fotogramas intermedios de la transición de tema en ambos sentidos.
- **Gestos.** Se ensayó pulsación corta y sostenida, arrastre diagonal, recuperación elástica, sincronización con el radar y la sala, así como las dos animaciones de bucle. Stop y reproducción usan un mismo círculo de 44 píxeles en el escritorio y 36 en móvil. Al arrastrar un quinto del ancho de la barra hacia la izquierda desde el 78 % del control, la demo pasó de 6 a 2,8 segundos. Se comprobó la cancelación con entrada táctil emulada.
- **Ventanas.** Se verificaron las cuatro esquinas de los cuatro paneles móviles y la separación al desplazar el inspector contra la lista de pistas en un solo movimiento. Se midió un margen de 12 píxeles. Se comprobaron 16 tamaños de pantalla entre 320 × 568 y 1440 × 900, también con orientación horizontal.
- **Reproducción.** Prueba de 72 WAV estéreo de 12 s, a 48 kHz y 24 bits, con una senoide de 997 Hz en distintas posiciones. En Chromium, la preparación del audio duró 3,22 s. Durante cambios de tema, posición y selección, avanzó el reloj y hubo señal en ambos canales en las 42 lecturas. El tramo de 12 s tardó 13,55 s de reloj en este entorno. El muestreo no descarta microcortes y no demuestra tiempo real sostenido.
- **Precisión.** El filtro acelerado de 126 canales mono y estéreo se contrastó con una convolución directa en doble precisión en ambos navegadores. El error absoluto máximo fue inferior a 3,4 × 10⁻⁸. También se verificaron sesiones pequeñas y las salas virtuales 7.1.4 y 9.1.6. Los dos navegadores exportaron exactamente los mismos bytes de la demo binaural completa de 16 s a 48 kHz y 24 bits. El pico de muestra fue −24,98 dBFS. El resultado corresponde al motor SIMD. En WebKit de Linux se observaron diferencias en la ruta alternativa con el convolucionador nativo.
- **ADM BWF.** MediaInfo 25.04 identificó el perfil Dolby Atmos Master v1 y sus metadatos. Cavern leyó los másteres de la demo de 17 canales y de la prueba de 128 canales de 0,5 s, con 13 pares asignados a la cama. Se compararon las coordenadas con el XML, las referencias CHNA y las sumas de comprobación de dbmd. Estos resultados no acreditan certificación ni validación en Dolby Atmos Renderer comercial.

## Versión 1.2

- Interfaz probada en Chromium y WebKit con Playwright en Linux. Se comprobaron la selección individual y múltiple, deshacer y rehacer, reproducción, cambios consecutivos de tema, movimiento reducido y los tres idiomas. El cambio de tema es una recreación basada en la grabación de 60 fps. El navegador y la pantalla determinan la cadencia visible.
- Se comprobaron 2.896 proyecciones de las letras por navegador. Los límites de cada dibujo se mantienen centrados en su pared. Al coincidir las dos proyecciones se atenúa la marca lejana. Las 26 líneas de la retícula, las 12 aristas y los enlaces estéreo se pintan después del oyente. Los aros se trazan en un lienzo independiente y respetan la máscara de la cabeza.
- Reproducción binaural en Chromium con 72 WAV estéreo de 12 s a 48 kHz y 24 bits. Durante la reproducción se cambió el tema y la selección de pistas. Las 23 observaciones del reloj avanzaron y la lectura de nivel izquierdo se mantuvo en unos −42 dBFS. El muestreo no excluye microcortes.
- MediaInfo y Cavern leyeron el máster de demostración de 17 canales y una prueba de 128 canales de 0,5 s con 13 pares en la cama. Se compararon las posiciones de Cavern con el XML y se comprobaron las sumas de control de dbmd. El PCM, axml y chna de la demo coinciden byte a byte con 1.1. Cambiaron los datos de identificación del programa en bext y dbmd.
- Sin comprobación en hardware Apple físico ni en el renderer comercial de Dolby. Las pruebas de interoperabilidad no implican certificación.

## Pruebas de las versiones anteriores

Las pruebas se hicieron con Chromium 156 para Linux, Playwright, MediaInfo 25.04, Cavern.Format compilado para .NET 8, EBU ADM Renderer 2.1.0 y FFmpeg. Se usaron fuentes de prueba y la demo de la app. No se hizo una prueba en el renderer oficial Dolby, hardware multicanal o un iPad físico.

## Audio y reproducción

- Una sesión de 72 archivos WAV estéreo de 12 s, PCM 24 bits a 48 kHz, con la misma señal senoidal de 997 Hz a nivel bajo y posiciones diferentes. Se registraron 23 observaciones de señal durante la reproducción binaural. La lectura del reloj avanzó en todas y el indicador izquierdo se mantuvo alrededor de −42 dBFS. Este muestreo no excluye microcortes ni garantiza el resultado con sesiones largas o equipos distintos.
- Se exportaron tonos de 1 kHz de tres segundos más una muestra a ganancia unitaria por el canal izquierdo. A 48 kHz se compararon las muestras interiores de archivos PCM 16 y 24 bits y no se encontraron diferencias. Para float32 la diferencia absoluta máxima fue 4,85 × 10⁻⁸ tras cuantizar a 24 bits. Para las entradas a 44,1 y 96 kHz se comparó con la senoide ideal a 48 kHz. Los errores máximos interiores fueron inferiores a 0,000037 y 0,00000016 respectivamente. No es una caracterización espectral exhaustiva.
- Se probó el cambio entre monitor virtual 7.1.4, estéreo y binaural. Se verificaron pausa, reinicio de los medidores, edición y deshacer. El ejemplo de análisis de pares recuperó −42°.

## ADM

| Archivo generado | Contenido | Verificación |
| --- | --- | --- |
| Spatial-ADM.wav | 16 s, 48 kHz, 24 bits, 17 canales, 39 196 178 bytes | MediaInfo reconoce Dolby Atmos Master v1 y dbmd. Cavern identificó 10 canales de cama y 7 objetos. Se compararon todas las posiciones XYZ. |
| Variante con enrutamiento | 15 canales, 25 fps, piano en la cama y LFE activo | MediaInfo detectó 25 fps. Cavern leyó la cama y 5 objetos. Se comprobó señal en la cama y el LFE. |
| Prueba de capacidad | 0,5 s de 72 pistas estéreo, 13 pares asignados a la cama | 10 canales de cama y 118 objetos. MediaInfo y Cavern leyeron el archivo. |
| ADM de intercambio | 7 emisores polares sin cama | EBU ADM Renderer en modo estricto, render a sistema 4+5+0 con código de salida 0. |

En los tres archivos con cama, MediaInfo no comunicó errores de conformidad. Se verificaron tamaño RIFF, frecuencia, profundidad, alineación y tamaño de datos, referencias de pista y paquete de chna frente al XML, longitud y suma de comprobación de los segmentos dbmd. Cavern generó señal con energía finita y no nula en cada caso. Se comparó la posición de cada emisor con las posiciones de los bloques de ADM, con el cambio de ejes de Cavern y tolerancia absoluta de 0,000002. El signo de Y en ADM es positivo al frente. Las dos pistas de la demo por debajo de la horizontal se exportan en Z = 0 para el perfil con cama.

Para repetir la inspección se puede abrir la demo sin cambiar los ajustes, exportar ADM BWF con cama y ejecutar `mediainfo --Full Spatial-ADM.wav`. Para el perfil de intercambio usar `ear-render --strict -s 4+5+0 ebu.wav salida.wav`. Un lector que reconoce los metadatos no sustituye la aceptación del máster por el destinatario.

## Sonoridad de la demo binaural final

| Medición | Aplicación | FFmpeg ebur128 |
| --- | ---: | ---: |
| Integrada | −37,9 LUFS | −37,9 LUFS |
| Rango | 0,7 LU | 0,9 LU |
| Pico real | −25,0 dBTP | −25,0 dBTP |

Se midieron los 16 segundos de la demo final. El rango puede diferir por el muestreo temporal de ventanas y los percentiles. La demo instrumental produjo falsos positivos en el detector de voz. No se debe usar esa estimación para certificar diálogo. Para comparar el archivo binaural se ejecutó `ffmpeg -i bin.wav -af ebur128=peak=true -f null -`.

## Interfaz

Se verificaron el arranque sin red después de instalar la caché, los tres idiomas, ambos temas, el transporte y el acceso a la exportación en pantalla estrecha. Los iconos son dibujos propios, contrastados con la interfaz de Música publicada por Apple. El material CSS es una recreación web.

Se ejecutaron 16 gestos de redimensionamiento, uno por esquina en la lista, el inspector, la ventana de sonoridad y el diálogo de exportación. Se comprobó el cambio de 9 píxeles de ancho y 10 de alto, la desaparición de la marca al soltar y el desplazamiento completo después de mantener pulsada una esquina. El tema oscuro persistió después de recargar.


Versión 1.1. Se verificaron el transporte, el historial, el tinte, la oclusión y las cuatro esquinas. Se repitió la importación de 72 pistas y la validación en Cavern de 128 canales. El ADM de la demo coincide byte a byte con la versión anterior.
