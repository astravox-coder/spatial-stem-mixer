# Dolby Renderer by astravox · 1.9

Proyecto web independiente de astravox, sin afiliación ni certificación de Dolby Laboratories.

Aplicación web local para mezclar hasta 72 pistas mono o estéreo. La demo dura 16 s. El primer lote WAV válido sustituye la demo. Las pistas nuevas se suman a la sesión. El audio se procesa en el dispositivo. No se incluyen los programas ni los algoritmos comerciales de Dolby o Apple.

## Sala 3D

Elige la vista frontal, cenital o 3/4 para mover la cámara con una transición breve. Arrastra el fondo para tomar el control. El botón de altavoces muestra las bocinas con un rebote del 7 % y las oculta con un fundido. La sala respeta la preferencia del sistema de reducir el movimiento.

Para mover un objeto, arrastra su esfera con el dedo, el lápiz o el ratón. En perspectiva y vista cenital se mueve en el plano horizontal. En la vista frontal el gesto controla también la elevación. Puedes tomar cualquiera de los dos canales de una pareja estéreo. La posición sigue el gesto con precisión subpíxel. El suavizado visual conserva los valores de la mezcla.

## Cabeza de escucha

La sala carga directamente el archivo `HEAD.glb` de la versión 1.8. La escena activa del GLB utiliza una malla de 23 957 vértices y 47 362 triángulos. La luz acompaña a la cámara al girar la vista. La superficie proyectada determina las sombras de contacto y la ocultación de los elementos de la sala.

El módulo local `visual.wasm` calcula cuatro muestras por píxel para suavizar los bordes incluso durante el giro. La cabeza comparte los grises fríos de las bocinas. La luz de cámara acentúa los relieves sin proyectar una sombra artificial sobre el piso. Si el navegador no puede ejecutar el módulo, la aplicación utiliza el renderizador de JavaScript.

Los números de pista se desvanecen cuando se acercan a la cabeza desde arriba o abajo y recuperan su opacidad al salir. Los botones circulares y los grupos rectangulares comparten una misma medida vertical. El signo más abre el selector de archivos y el globo abre el selector de idioma del sistema. Las flechas hacia dentro y hacia fuera corresponden a Importar y Exportar.

## Gestos y apariencia

Consulta [Recursos de interfaz](RECURSOS.md) para conocer los nombres de los gestos, sus duraciones y las variables compartidas.

- Cada pista seleccionada tiene un número blanco sobre fondo azul. El número aparece con un rebote del 7 %, se recoloca para evitar colisiones y se desvanece al deseleccionar. Con selección múltiple se muestra un número por pista. El pequeño círculo del suelo marca la posición horizontal de cada esfera. El enlace estéreo y su halo pasan de blanco a azul con la selección. A 0° de anchura, L y R comparten la misma esfera.
- Al finalizar sin bucle, la barra queda llena. La próxima reproducción comienza desde el inicio. Detener vuelve a cero.
- El botón de ayuda abre una ventana fija. La reproducción puede continuar mientras consultas la guía. El ajuste de vidrio también se abre sobre los paneles.
- Los menús de idioma, monitoreo y demás selectores pertenecen al sistema. Los controles se pliegan hacia su origen.
- Pulsa el icono de cuadrados superpuestos para ajustar el vidrio. A la izquierda se ve más la sala. A la derecha el cristal tiene más tinte y desenfoque. La franja óptica mide hasta 10,9 px. En el extremo transparente los controles pequeños quedan sin desenfoque. Las ventanas grandes conservan un ligero velo que se funde hacia sus bordes. Al acercar una esfera al borde se ve cómo su reflejo se comprime y se une a ella. El botón con el círculo dividido cambia el tema de toda la interfaz en unos 485 ms. El símbolo completa el giro en unos 900 ms.
- Toca un botón para ver el rebote del 7 %. La mayoría de los botones se estiran al mantenerlos pulsados y arrastrarlos. Reproducir, detener y repetir se mantienen en su sitio. El lado opuesto se mantiene cerca del origen y la resistencia aumenta progresivamente. El deslizador responde a la velocidad del gesto. Al mover un objeto en la sala o en el radar, los deslizadores que cambian de valor muestran el mismo efecto. La interfaz respeta las preferencias del sistema de reducir movimiento y transparencia en navegadores compatibles.
- Para buscar un pasaje, arrastra a partir de cualquier lugar de la barra. El avance se calcula desde la posición de reproducción actual. Un toque sin desplazamiento conserva la posición. Con la barra enfocada, las flechas avanzan o retroceden un segundo y Mayús reduce el paso a una décima. Inicio y Fin llevan a los extremos.
- Al pausar o detener, los segmentos verdes se apagan en aproximadamente un segundo. Esta animación solo afecta a la indicación de nivel. Repetir tiene una animación distinta al activarse y al desactivarse.
- El botón de la barra lateral muestra y oculta la lista. Añadir pistas e Idioma permanecen en la barra superior, junto a los ajustes de apariencia. El indicador vertical aparece cuando hay contenido desplazable. Mantén pulsado el indicador para ensancharlo y arrástralo para desplazarte. Al rebasar el límite se comprime hacia el extremo fijo. Al soltarlo recupera su ancho y longitud. Las ventanas reservan 12 píxeles de espacio entre paneles. Si no caben, la aplicación deja visible el panel en uso.

## Abrir y guardar

Descomprime el ZIP y ejecuta `python3 -m http.server 3000` en la carpeta que contiene index.html. Abre http://localhost:3000. También puedes subir la carpeta completa a un alojamiento HTTPS estático, por ejemplo GitHub Pages. Carga en línea una vez para que el navegador pueda instalar el service worker. En iPadOS usa Safari y «Añadir a pantalla de inicio». Abrir index.html mediante file:// bloquea partes del motor. El sistema operativo controla el segundo plano y la retención de cachés.

Si actualizas desde la 1.8, guarda antes la sesión y sustituye todos los archivos en el mismo directorio. Abre la página con conexión y vuelve a cargarla una vez instalada la nueva caché. Puedes verificar la versión en la ventana de ayuda.

- El botón de barra lateral muestra las pistas. El idioma se guarda localmente. «…» abre la sesión, la ayuda y la prueba de elevación. En teléfonos toca el icono del panel para elegir pista.
- Toca una esfera o el nombre de una pista para seleccionarla y toca el fondo para limpiar la selección. Arrastra el fondo para orbitar, usa la rueda o pellizca para acercar. Arrastra una esfera con Mayús para cambiar únicamente la elevación. La vista superior coloca el frente arriba y L a la izquierda. La vista inicial muestra al oyente de frente en espejo. Al orbitar, las letras L y R permanecen en el centro de cada pared. La cabeza oculta las zonas de la retícula, los bordes, las letras, los enlaces estéreo, los números y las esferas que pasan por detrás.
- El cuadrado punteado activa la selección múltiple. El arrastre desplaza el grupo. Los campos numéricos y el radar aplican valores absolutos. M silencia, S activa solo y LFE envía una copia a −10 dB con paso bajo a 120 Hz en multicanal y en la cama ADM. Deshacer y rehacer incluyen la eliminación de pistas. Usa Ctrl o Cmd + Z y Mayús para rehacer.
- La lista tiene una fila por pista con su número, nombre, botones M y S e indicador mono o estéreo. Queda fija a la izquierda y se ajusta al espacio disponible. Los valores de posición se editan en el inspector. En pantallas pequeñas, al tocar una esfera, el botón Inspector permite abrir los controles sin interrumpir el arrastre. Mueve el inspector desde su cabecera y ajusta su tamaño desde cualquiera de sus cuatro esquinas. Para mover desde una esquina, mantén pulsado unos 0,4 s antes de arrastrar o usa Mayús. Haz doble clic en la cabecera para restaurar posición y tamaño. Escape oculta el inspector si no hay otra ventana abierta ni un campo en edición.
- Espacio controla la reproducción fuera de los campos y botones. La barra muestra el tiempo transcurrido y restante. El icono de auriculares carga referencias externas estéreo ya renderizadas. Para comparar usa el mismo punto de inicio.
- Para guardar la sesión abre Exportar y guarda el JSON. Incluye valores de mezcla y parámetros de ADM. No contiene audio. Importa los mismos WAV y abre el JSON para restaurar. Las ediciones se pierden al recargar sin guardar.
- Análisis conserva las dos formas de onda de referencia y estima el azimut, la apertura estéreo y la ganancia por mínimos cuadrados. Necesita una fuente y una referencia estéreo alineadas. El ejemplo incorporado recupera −42°. Dos canales no determinan altura, frente o fondo, reverberación ni movimiento.

## Motor y sonoridad

Los WAV PCM estándar de 16, 24 y 32 bits y float de 32 bits se leen por páginas en workers. A la frecuencia nativa de la sesión no hay remuestreo. Se usa un filtro polifásico con ventana Blackman para otras tasas. Un reloj común sincroniza las páginas de audio. Con 24 archivos o más y hasta 48 kHz, el reproductor precarga hasta cuatro segundos en páginas de dos segundos. Para sesiones más pequeñas usa páginas de un segundo.

A 48 kHz, en navegadores compatibles, un motor WebAssembly SIMD calcula la convolución binaural de hasta 144 fuentes. La escucha utiliza AudioWorklet y comparte el cálculo con la exportación binaural. La sala virtual aplica estos filtros a cada altavoz. El ZIP contiene el binario y su fuente en C. El motor comprueba que todas las muestras no nulas de la respuesta quepan en las dos particiones. Cuando el navegador carece de soporte se utilizan los convolucionadores de Web Audio, que pueden dar resultados diferentes. Las fuentes no se envían a servidores. Algunos WAV poco comunes pequeños usan el decodificador nativo. Los archivos con cabeceras muy grandes, RF64 de entrada y los códecs comprimidos no están garantizados.

Son preferibles WAV a 48 kHz y conservar la pestaña visible. El rendimiento depende de la CPU, el almacenamiento, la memoria y el navegador. Una lectura tardía detiene el transporte con aviso para evitar canales desincronizados. El cambio de modo, el fin de bucle y la búsqueda reconstruyen el grafo y pueden tener una pausa. La importación de un lote nuevo reinicia el transporte.

Binaural usa las respuestas KEMAR con ecualización de campo difuso, fase mínima, retardo interaural y transiciones de 24 ms. La región por debajo de −40° se extrapola. La distancia horizontal de 0 a 20 m se representa en escala logarítmica. La atenuación es inversa a partir de 1 m. La elevación es independiente. Estéreo usa paneo de potencia constante. La reproducción virtual traduce cada altavoz a KEMAR. Las salidas discretas requieren suficientes canales físicos expuestos por el navegador.

Pulsa el indicador de salida inferior para abrir Sonoridad. El panel se superpone al inspector, anclado a la zona de monitoreo. Desplaza su sección central para ver todas las mediciones. Los botones cambian también la escucha y reinician la medición. En modo virtual se mide el bus multicanal antes de KEMAR y con la ganancia máster. En binaural se mide la salida estéreo filtrada. Las barras del transporte muestran los dos primeros canales de salida. Las barras S y M usan la escala de −60 a 0. Los medidores de canal muestran pico de muestra.

- Ponderación K y ventanas solapadas de 400 ms y 3 s. Integrada con umbral absoluto de −70 LUFS y relativo de −10 LU. LRA con umbral relativo de −20 LU y percentiles 10/95. Pico real estimado por interpolación FIR 4×. La primera medición completa de LRA requiere al menos dos ventanas de corto plazo válidas.
- La detección de voz usa WebRTC VAD a 48 kHz en tramas de 10 ms y calcula una estimación de sonoridad sobre ventanas con mayoría de voz. Puede confundir música con conversación. No equivale a Dolby Dialogue Intelligence. Para medir un programa reinicia el medidor y reproduce una sola vez de principio a fin. Los saltos y bucles acumulan lo reproducido.
- El análisis usa AudioWorklet, workers y WebAssembly. Los valores son orientativos y deben contrastarse con medición certificada antes de entrega profesional.

## Exportar

Las exportaciones son PCM de 24 bits, sin normalización, limitador ni dither. Revisa si hay recorte. El máster inicial es −3 dB. Se aplican distancia, ganancia, silencio y solo. Las referencias externas quedan fuera. Los formatos multicanal muestran el orden en la ventana de exportación. Para configuraciones sin una máscara WAV estándar inequívoca se usa máscara cero. Archivos de gran tamaño usan BW64 para ADM o RF64 para PCM. La escritura directa por bloques depende de la API de archivos del navegador. Para proyectos grandes se recomienda esa opción en Chromium de escritorio.

1. **ADM BWF · Atmos 7.1.2 + Objects (β)**. Perfil de intercambio con PCM a 48 kHz, bext, axml, chna y dbmd. Cama de 10 canales en orden L, R, C, LFE, Lss, Rss, Lrs, Rrs, Lts, Rts y hasta 118 objetos mono. Una pista estéreo produce dos objetos. Cada objeto tiene nombre, pista, duración, coordenadas cartesianas y tamaño. X positivo apunta a la derecha, Y positivo al frente y Z positivo hacia arriba. El radio horizontal es el del visor normalizado a escala de sala. Z se limita al intervalo 0–1. Las elevaciones negativas pasan a 0. Las coordenadas son estáticas durante todo el archivo.
2. **Metadatos ADM** en el inspector cambia asignación a cama, tamaño, modo binaural y exclusión de ajustes de downmix para la selección. El exportador ofrece frecuencia de fotogramas, modo binaural de cama y modos de reducción. Estas preferencias son metadatos de entrega. El monitor propio no reproduce los algoritmos Dolby. Para 72 pistas estéreo sobran 26 emisores sobre el presupuesto de 118. Se puede asignar explícitamente un mínimo de 13 pares a la cama. Esta suma pierde el control individual de esos pares en el archivo exportado. No modifica los WAV de origen.
3. **ADM · BWF / BW64**. Intercambio polar para EBU, sin cama, dbmd ni LFE separado, hasta 144 emisores. Distancia unitaria con atenuación impresa y azimut positivo hacia la izquierda. El EBU ADM Renderer 2.1.0 rechaza las referencias simultáneas a canal y paquete del perfil con cama. Para esa herramienta elige esta variante.
4. **Binaural, estéreo y PCM** generan mezclas de canales convencionales. Ningún modo codifica JOC, TrueHD, AC-4, MP4 ni DAMF.

PRUEBAS.md conserva las comprobaciones de la 1.3 con MediaInfo y Cavern. Las revisiones 1.8 y 1.9 se centraron en el diseño y la interacción. Se omitieron las pruebas de audio, importación, exportación, metadatos y carga. No se ha probado con Dolby Atmos Renderer oficial, ni se certifica una entrega de distribución. No hay automatización temporal, entrada DAW en red, sincronización LTC, calibración de sala, codificación comercial ni equivalencia total con las opciones del renderer de Dolby.

## Diseño y atribuciones


- Apple, [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), [Get to know the new design system](https://developer.apple.com/videos/play/wwdc2025/356/) y [macOS Tahoe 26](https://www.apple.com/newsroom/2025/06/macos-tahoe-26-makes-the-mac-more-capable-productive-and-intelligent-than-ever/). Se estudiaron fotogramas y capturas. No se incorporan a la aplicación.
- [Dolby Atmos Renderer](https://professional.dolby.com/product/dolby-atmos-content-creation/dolby-atmos-renderer/), [ADM EBU](https://adm.ebu.io/), [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770), [EBU R 128](https://tech.ebu.ch/publications/r128). Para la interoperabilidad se consultaron las implementaciones públicas de [MediaInfoLib](https://github.com/MediaArea/MediaInfoLib) y [Cavern](https://github.com/VoidXH/Cavern).
- HRTF Measurements of a KEMAR Dummy-Head Microphone, Bill Gardner y Keith Martin, © 1994 MIT Media Laboratory. Filtros aportados por el proyecto original derivados de MIT_KEMAR_normal_pinna.sofa. [Fuente](https://sound.media.mit.edu/resources/KEMAR.html).
- [WebRTC VAD, port de Echogarden](https://github.com/echogarden-project/fvad-wasm) 0.2.0. Archivos fvad.js y fvad.wasm, licencia en LICENSE-fvad.txt.

El botón de cuadrados superpuestos regula el tinte y la refracción. Los botones de detener y de audífonos buscan los símbolos locales de SF Pro en negrita. Si el sistema no ofrece un glifo compatible se utiliza un dibujo vectorial propio. El paquete no distribuye las fuentes de Apple. Inter se distribuye con LICENSE-Inter.txt. Referencias en https://developer.apple.com/design/human-interface-guidelines/ y los vídeos aportados, incluidos los ejemplos de gestos, reproducción, transición de tema y refracción.
