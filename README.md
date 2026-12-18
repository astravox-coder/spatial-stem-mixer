# Spatial Stem Mixer 0.5.0

Mezclador local para stems mono y estéreo. El navegador decodifica el audio a PCM flotante y mantiene las pistas en memoria. La demo inicial contiene cinco stems sintéticos y dura 16 segundos. La primera importación válida sustituye la demo. Las siguientes se suman a la sesión.

## Instalación y actualización

En GitHub Pages sustituye los archivos de la versión anterior por todo el contenido de esta carpeta. Conserva los nombres, en especial el de kemar.bin. Abre la URL HTTPS en Safari, recarga una vez y usa Compartir y Agregar a pantalla de inicio. Si ves 0.4, cierra la pestaña y vuelve a abrirla. El nuevo service worker retira las cachés antiguas del mezclador. El almacenamiento sin conexión y la continuidad en segundo plano dependen de iPadOS y del alojamiento.

Para desarrollo local, ejecuta `python3 -m http.server 8080` desde esta carpeta y abre http://localhost:8080. Abrir el HTML directamente desde Archivos puede impedir la carga de los filtros.

## Sesión

- Abre el panel de pistas con el botón de tres líneas. En el menú de tres puntos encontrarás la prueba de elevación, los medidores y el restablecimiento de ajustes. Activa la reproducción desde la barra inferior. Toca la forma de onda para buscar, usa Espacio fuera de los controles o activa la repetición.
- Cada stem tiene una o dos esferas. La pareja se edita como una pista. Arrastra para mover, toca en vacío para deseleccionar y arrastra el fondo para orbitar. La vista superior resulta útil para mover en planta. En vista frontal el arrastre modifica también la altura. Mayús y arrastre limita el movimiento a la altura. Usa pellizco o rueda para acercar.
- El cuadrado punteado con un signo más activa la selección múltiple. Toca para añadir o retirar objetos. Un guion indica valores distintos. Escribe un valor o mueve un deslizador para igualar el parámetro seleccionado. El arrastre en la sala traslada el grupo dentro de los límites. Al salir del modo múltiple queda el último objeto activo. El pad circular fija posición absoluta. El botón de deshacer restaura parámetros, sin recuperar pistas eliminadas.
- Los botones M, S y LFE controlan silencio, solo y envío al canal de efectos de baja frecuencia. LFE añade una copia a −10 dB filtrada a 120 Hz en los formatos multicanal. El envío es independiente de la señal principal. El máster inicial está a −3 dB y afecta también las exportaciones. Los indicadores son de pico de muestra y pueden perder transitorios breves.
- Exportar permite guardar ajustes JSON. Para restaurarlos importa los mismos WAV y abre el JSON. Las referencias externas y los audios originales no se incluyen. Antes de cerrar, guarda los ajustes. No hay autoguardado ni automatización.

## Posición y audición

La distancia de 0 a 20 m es horizontal con escala gráfica logarítmica. El visor conserva X y Z cuando cambia la elevación. En un modelo geométrico exacto, subir en línea recta a distancia horizontal fija cambia la distancia euclidiana. Por eso el ángulo auditivo se controla por separado. A ±90° la respuesta binaural es idéntica en L y R para cualquier azimut. La distancia atenúa la señal en proporción inversa a partir de 1 m. No se añade filtro de aire ni reverberación.

Binaural aplica filtros propios derivados de las HRTF KEMAR, con ecualización de campo difuso, fase mínima, retardo interaural modelado, interpolación y fundidos de 24 ms. Se usa la misma fuente sincronizada para ambos canales. La tabla cubre −40° a +90° con mediciones. El tramo inferior extrapola a un perfil simétrico sintético para el nadir. La percepción depende del oyente y los audífonos. Para comprobarla elige Sesión, Prueba de elevación. Prueba a nivel bajo, sin otra espacialización del sistema.

Estéreo usa paneo de potencia constante según la componente lateral. Los modos virtuales distribuyen cada emisor entre altavoces y los escuchas por audífonos con KEMAR. Los discretos requieren que el navegador exponga suficientes salidas físicas. El orden de canales se muestra en Exportar. Comprueba la asignación de tu interfaz antes de mezclar. Los formatos convencionales aquí incluidos carecen de altavoces debajo del oyente. Las elevaciones negativas se distribuyen en el plano inferior disponible. El botón de altavoces muestra la disposición elegida o 7.1.4 como guía.

Dolby y Apple son entradas para referencias WAV estéreo ya renderizadas fuera de la app. El botón de audífonos permite cargarlas. Usa el mismo punto de inicio. Cambiar la referencia conserva el tiempo con una pausa de conmutación. Los cambios a la sesión no alteran las referencias.

## Exportaciones

Se exporta el estado actual de la sala con ganancia, distancia, mute y solo, sin efectos de la referencia externa. El render crea bloques de PCM de 24 bits a la frecuencia de la sesión, preferentemente 48 kHz. La salida no tiene limitador, normalización ni dither. Si indica recorte, baja el nivel y repite. En sesiones largas el dispositivo puede agotar la memoria.

| Formato | Orden o contenido |
| --- | --- |
| Estéreo / binaural | L R |
| 5.1 | L R C LFE Ls Rs |
| 7.1 | L R C LFE Lrs Rrs Ls Rs |
| 5.1.4 | L R C LFE Ls Rs Ltf Rtf Ltr Rtr |
| 7.1.4 | L R C LFE Lrs Rrs Ls Rs Ltf Rtf Ltr Rtr |
| ADM en BW64 experimental | 48 kHz, hasta 128 emisores estáticos, un canal mono por emisor, metadatos axml y chna |

El ADM usa azimut positivo hacia la izquierda según la convención ADM, elevación con signo y distancia unitaria. La atenuación de distancia se imprime en el PCM. Cada pareja estéreo se separa en objetos L y R. No se genera cama, canal LFE separado, automatización temporal, metadatos dbmd, DAMF, MP4 Atmos, JOC ni TrueHD. La compatibilidad con software Dolby o Apple queda sin validar. No uses este archivo como máster de entrega sin comprobarlo en el software de destino.

## Análisis de pares

Carga la fuente sin paneo y una referencia estéreo alineada muestra a muestra. El análisis minimiza el error cuadrático en la duración común para un azimut frontal, anchura y nivel constantes. El resultado incluye porcentaje de energía explicada y error relativo. El ejemplo interno permite comprobar el cálculo con −42°. Para comparar un ajuste añadido a una sesión existente, usa Solo en la pista nueva y Estéreo. El ajuste no recupera altura, frente o fondo, cambios temporales, retardos ni convoluciones y no garantiza un downmix idéntico en otro renderer.

## Créditos y documentación

HRTF Measurements of a KEMAR Dummy-Head Microphone, Bill Gardner y Keith Martin, MIT Media Lab. Datos originales © 1994 MIT Media Laboratory. Se distribuyen filtros derivados del archivo MIT_KEMAR_normal_pinna.sofa. Los datos originales son de libre uso con atribución a los autores en aplicaciones comerciales o de investigación.

- https://sound.media.mit.edu/resources/KEMAR.html
- https://adm.ebu.io/guidelines/tutorial/format_part.html
- https://adm.ebu.io/guidelines/tutorial/content_part.html
