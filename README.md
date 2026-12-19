# Dolby Renderer by astravox · 1.2

Proyecto web independiente de astravox, sin afiliación ni certificación de Dolby Laboratories.

Aplicación web local para mezclar hasta 72 pistas mono o estéreo. La demo dura 16 s. El primer lote WAV válido sustituye la demo. Las pistas nuevas se suman a la sesión. El audio se procesa en el dispositivo. No se incluyen los programas ni los algoritmos comerciales de Dolby o Apple.

El cambio de tema combina un giro de 180° y una variación de los radios del símbolo. El recorrido dura unos 0,9 s. Los botones y los aros de selección crecen hasta el 107 % y vuelven a su tamaño normal. El ajuste «Reducir movimiento» del sistema permite omitir las animaciones.

## Abrir y guardar

Descomprime el ZIP y ejecuta `python3 -m http.server 3000` en la carpeta que contiene index.html. Abre http://localhost:3000. También puedes subir la carpeta completa a un alojamiento HTTPS estático, por ejemplo GitHub Pages. Carga en línea una vez para que el navegador pueda instalar el service worker. En iPadOS usa Safari y «Añadir a pantalla de inicio». Abrir index.html mediante file:// bloquea partes del motor. El sistema operativo controla el segundo plano y la retención de cachés.

- El botón de barra lateral muestra las pistas. El idioma se guarda localmente. «…» abre la sesión, la ayuda y la prueba de elevación. En teléfonos toca el icono del panel para elegir pista.
- Toca una esfera o una pista. Arrastra el fondo para orbitar, usa la rueda o pellizca para acercar. Arrastra con Mayús para cambiar únicamente la elevación. La vista superior coloca el frente arriba y L a la izquierda. Desde la vista 3D inicial se ve al oyente de frente en espejo, con L a la izquierda de la pantalla. Al orbitar, L y R permanecen en el centro de cada pared. Los aros azules identifican los objetos seleccionados. La retícula, los bordes y los enlaces estéreo se dibujan sobre la cabeza. Las esferas y sus guías verticales conservan la profundidad.
- El cuadrado punteado activa la selección múltiple. El arrastre desplaza el grupo. Los campos numéricos y el radar aplican valores absolutos. M silencia, S activa solo y LFE envía una copia a −10 dB con paso bajo a 120 Hz en multicanal y en la cama ADM. Deshacer y rehacer incluyen la eliminación de pistas. Usa Ctrl o Cmd + Z y Mayús para rehacer.
- Mueve los paneles desde la cabecera. Arrastra cualquiera de las cuatro esquinas para redimensionar. Para mover desde una esquina, mantén pulsado unos 0,4 s antes de arrastrar o usa Mayús. Las marcas solo aparecen durante el gesto. Haz doble clic en la cabecera para restaurar posición y tamaño. El círculo dividido de la barra superior cambia el tema claro u oscuro y guarda la preferencia. El inspector y la barra lateral se alternan en pantallas estrechas.
- Espacio controla la reproducción fuera de los campos y botones. La barra muestra el tiempo transcurrido y restante. Las pistas muestran máximos, mínimos y energía. El icono de auriculares carga referencias externas estéreo ya renderizadas. Para comparar usa el mismo punto de inicio.
- Para guardar la sesión abre Exportar y guarda el JSON. Incluye valores de mezcla y parámetros de ADM. No contiene audio. Importa los mismos WAV y abre el JSON para restaurar. Las ediciones se pierden al recargar sin guardar.
- Análisis estima el azimut, la apertura estéreo y la ganancia por mínimos cuadrados. Necesita una fuente y una referencia estéreo alineadas. El ejemplo incorporado recupera −42°. Dos canales no determinan altura, frente o fondo, reverberación ni movimiento.

## Motor y sonoridad

Los WAV PCM estándar de 16, 24 y 32 bits y float de 32 bits se leen por páginas en workers. A la frecuencia nativa de la sesión no hay remuestreo. Se usa un filtro polifásico con ventana Blackman para otras tasas. Se programan páginas de 1 s con anticipación y un reloj común. Los convolucionadores KEMAR de direcciones idénticas se comparten sin reducir los coeficientes. Las fuentes no se envían a servidores. Algunos WAV poco comunes pequeños usan el decodificador nativo. Los archivos con cabeceras muy grandes, RF64 de entrada y los códecs comprimidos no están garantizados.

Son preferibles WAV a 48 kHz y conservar la pestaña visible. El rendimiento depende de la CPU, el almacenamiento, la memoria y el navegador. Una lectura tardía detiene el transporte con aviso para evitar canales desincronizados. El cambio de modo, el fin de bucle y la búsqueda reconstruyen el grafo y pueden tener una pausa. La importación de un lote nuevo reinicia el transporte.

Binaural usa las respuestas KEMAR con ecualización de campo difuso, fase mínima, retardo interaural y transiciones de 24 ms. La región por debajo de −40° se extrapola. La distancia horizontal de 0 a 20 m se representa en escala logarítmica. La atenuación es inversa a partir de 1 m. La elevación es independiente. Estéreo usa paneo de potencia constante. La reproducción virtual traduce cada altavoz a KEMAR. Las salidas discretas requieren suficientes canales físicos expuestos por el navegador.

Pulsa el indicador de salida inferior para abrir Sonoridad. Los botones cambian también la escucha y reinician la medición. En modo virtual se mide el bus multicanal antes de KEMAR y con la ganancia máster. En binaural se mide la salida estéreo filtrada. Las barras del transporte muestran los dos primeros canales de salida. Las barras S y M usan la escala de −60 a 0. Los medidores de canal muestran pico de muestra.

- Ponderación K y ventanas solapadas de 400 ms y 3 s. Integrada con umbral absoluto de −70 LUFS y relativo de −10 LU. LRA con umbral relativo de −20 LU y percentiles 10/95. Pico real estimado por interpolación FIR 4×. La primera medición completa de LRA requiere al menos dos ventanas de corto plazo válidas.
- La detección de voz usa WebRTC VAD a 48 kHz en tramas de 10 ms y calcula una estimación de sonoridad sobre ventanas con mayoría de voz. Puede confundir música con conversación. No equivale a Dolby Dialogue Intelligence. Para medir un programa reinicia el medidor y reproduce una sola vez de principio a fin. Los saltos y bucles acumulan lo reproducido.
- El análisis usa AudioWorklet, workers y WebAssembly. Los valores son orientativos y deben contrastarse con medición certificada antes de entrega profesional.

## Exportar

Las exportaciones son PCM de 24 bits, sin normalización, limitador ni dither. Revisa si hay recorte. El máster inicial es −3 dB. Se aplican distancia, ganancia, silencio y solo. Las referencias externas quedan fuera. Los formatos multicanal muestran el orden en la ventana de exportación. Para configuraciones sin una máscara WAV estándar inequívoca se usa máscara cero. Archivos de gran tamaño usan BW64 para ADM o RF64 para PCM. La escritura directa por bloques depende de la API de archivos del navegador. Para proyectos grandes se recomienda esa opción en Chromium de escritorio.

1. **ADM BWF · Atmos 7.1.2 + Objects (β)**. Perfil de intercambio con PCM a 48 kHz, bext, axml, chna y dbmd. Cama de 10 canales en orden L, R, C, LFE, Lss, Rss, Lrs, Rrs, Lts, Rts y hasta 118 objetos mono. Una pista estéreo produce dos objetos. Cada objeto tiene nombre, pista, duración, coordenadas cartesianas y tamaño. X positivo apunta a la derecha, Y positivo al frente y Z positivo hacia arriba. El radio horizontal es el del visor normalizado a escala de sala. Z se limita al intervalo 0–1. Las elevaciones negativas pasan a 0. Las coordenadas son estáticas durante todo el archivo.
2. **Metadatos ADM** en el inspector cambia asignación a cama, tamaño, modo binaural y exclusión de ajustes de downmix para la selección. El exportador ofrece frecuencia de fotogramas, modo binaural de cama y modos de reducción. Estas preferencias son metadatos de entrega. El monitor propio no reproduce los algoritmos Dolby. Para 72 pistas estéreo sobran 26 emisores sobre el presupuesto de 118. Se puede asignar explícitamente un mínimo de 13 pares a la cama. Esta suma pierde el control individual de esos pares en el archivo exportado. No modifica los WAV de origen.
3. **ADM · BWF / BW64**. Intercambio polar para EBU, sin cama, dbmd ni LFE separado, hasta 144 emisores. Distancia unitaria con atenuación impresa y azimut positivo hacia la izquierda. El EBU ADM Renderer 2.1.0 rechaza las referencias simultáneas a canal y paquete del perfil con cama. Para esa herramienta elige esta variante.
4. **Binaural, estéreo y PCM** generan mezclas de canales convencionales. Ningún modo codifica JOC, TrueHD, AC-4, MP4 ni DAMF.

La comprobación con MediaInfo y Cavern está en PRUEBAS.md. No se ha probado con Dolby Atmos Renderer oficial, ni se certifica una entrega de distribución. No hay automatización temporal, entrada DAW en red, sincronización LTC, calibración de sala, codificación comercial ni equivalencia total con las opciones del renderer de Dolby.

## Diseño y atribuciones


- Apple, [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), [Get to know the new design system](https://developer.apple.com/videos/play/wwdc2025/356/) y [macOS Tahoe 26](https://www.apple.com/newsroom/2025/06/macos-tahoe-26-makes-the-mac-more-capable-productive-and-intelligent-than-ever/). Se estudiaron fotogramas y capturas. No se incorporan a la aplicación.
- [Dolby Atmos Renderer](https://professional.dolby.com/product/dolby-atmos-content-creation/dolby-atmos-renderer/), [ADM EBU](https://adm.ebu.io/), [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770), [EBU R 128](https://tech.ebu.ch/publications/r128). Para la interoperabilidad se consultaron las implementaciones públicas de [MediaInfoLib](https://github.com/MediaArea/MediaInfoLib) y [Cavern](https://github.com/VoidXH/Cavern).
- HRTF Measurements of a KEMAR Dummy-Head Microphone, Bill Gardner y Keith Martin, © 1994 MIT Media Laboratory. Filtros aportados por el proyecto original derivados de MIT_KEMAR_normal_pinna.sofa. [Fuente](https://sound.media.mit.edu/resources/KEMAR.html).
- [WebRTC VAD, port de Echogarden](https://github.com/echogarden-project/fvad-wasm) 0.2.0. Archivos fvad.js y fvad.wasm, licencia en LICENSE-fvad.txt.

La versión 1.2 utiliza una malla propia de maniquí y objetos blancos con oclusión por profundidad. El botón de cuadrados superpuestos regula el tinte y la refracción. Los símbolos son dibujos propios. El control de audífonos solicita el glifo local de SF Pro Bold si está disponible. Inter se distribuye con LICENSE-Inter.txt. Referencias en https://developer.apple.com/design/human-interface-guidelines/ y los vídeos aportados, incluido «animación modos.mov».
