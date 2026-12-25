# Dolby Renderer by astravox · Recursos de interfaz 2.1

Puedes usar los nombres en negrita para pedir un cambio. Por ejemplo, «aplica Rebote 7 % y Fundido de color al icono de monitorización» o «acorta el Cierre al origen».

## Vidrio y proporciones

| Nombre | Dónde se define | Qué controla |
| --- | --- | --- |
| **Óptica de borde** | `Optics.profile.width`, `Optics.band`, `Optics.edge`, `Optics.power`, `--lip-width` | 10,9 px CSS como máximo, con ajuste proporcional en formas pequeñas. El reflejo especular usa `--gleam` y `--glint`. La lente del deslizador usa `Optics.ray`. |
| **Puente de coalescencia** | `Optics.bridge`, `Optics.profile.reach` y `Optics.profile.outer` | El borde toma muestras de ambos lados del contorno. El reflejo comprimido se estrecha, se une a la imagen y se ensancha al avanzar. Se aplica al fondo real de la sala, también en las esquinas. |
| **Efecto frosted** | `Optics.frosted`, `--blur`, `--tint`, `--coat`, `--film` y `--film-cover` | El tinte y el desenfoque actúan sobre la óptica. Con el ajuste al 0 %, los controles pequeños tienen 0 px de desenfoque y aproximadamente 2 % de tinte. En los paneles grandes de la sala, el velo interior de 1,15 px comienza después de la franja óptica y entra gradualmente durante 10 px. |
| **Vidrio en ventanas superpuestas** | `Windows.surfaceRect` y `Optics` | La lente y la película se recortan al mismo contorno local. En WebKit, el ajuste en vivo combina muestras de la superficie a distintas escalas. Al soltar se restablece el cálculo a resolución completa. |
| **Diámetro de botón flotante** | `--diametro-boton-flotante` en `style.css` | 44 px en el diseño habitual. Se adapta a 39 o 36 px en pantallas estrechas y a 38 o 35 px en las de poca altura. |
| **Altura de botón rectangular flotante** | `--altura-boton-rectangular-flotante` | Toma el valor del diámetro de botón flotante. Navegación, ajustes, vistas y zoom se alinean con los círculos. |
| **Fundido por proximidad** | `Motion.timings.occlude` y `Motion.timings.emerge` | Las etiquetas consultan la profundidad de la cabeza. La salida dura 95 ms y la entrada, 130 ms. |
| **Anclaje de sonoridad** | `positionMeter` en `windows.js` | Alineación con monitoreo, a 13 px de la barra inferior. En el diseño de dos filas ocupa el ancho del reproductor. |
| **Margen inferior flotante** | `--margen-inferior-flotante` | Alinea la parte inferior de la lista y el zoom respecto del transporte. Se ajusta al espacio disponible. |
| **Profundidad de la sala** | `Depth.orb`, `Depth.trace`, `Depth.surface` y `Depth.trim` | La malla, las bocinas y las esferas comparten la profundidad. Los enlaces estéreo con halo terminan en el contorno de las esferas. |
| **Luz de los objetos** | `sourceLight` en `orbs.js` | Las esferas y sus enlaces comparten la mayor intensidad por píxel. Las letras L y R aparecen dentro de las parejas seleccionadas. |
| **Margen superior de pistas** | `--rail-top` y `pinRail` | La separación mínima es de 12 px y pasa a 8 px en pantallas de poca altura. |
| **Barra fija** | `pinRail` en `windows.js` | Alinea la lista con el borde izquierdo del botón de menú. La altura depende de los controles flotantes. La barra superior conserva Añadir pistas e Idioma. |
| **Centrado de cifras** | `badgeNumber` y `numberMetrics` en `scene.js` | Alinea el contorno visible de las cifras blancas en cada etiqueta azul. |

## Gestos y animaciones

| Nombre | Recurso compartido | Comportamiento |
| --- | --- | --- |
| **Cambio de vista** | `Motion.viewpoint` | La cámara sobrepasa brevemente el destino y se estabiliza en 330 ms. |
| **Seguimiento de esferas** | `sourceMotion.follow` | Interpolación espacial con constante de tiempo de 21 ms. |
| **Arrastre directo** | `pickSource`, `camera` y `moveSources` | El canal tocado sirve de ancla. La proyección inversa mantiene la altura en perspectiva y vista cenital, y la profundidad en vista frontal. |
| **Fundido de bocinas** | `advanceSpeakers` | Entrada de 135 ms con rebote simultáneo y salida de 170 ms. |
| **Rebote 7 %** | `Motion.pulse`, `Motion.pulseScale`, `--pulse-peak` | Sube a 107 % a los 90 ms, corrige a 98,9 % y vuelve al 100 % en 280 ms. Las etiquetas y las bocinas usan la misma curva. |
| **Número de pista** | `objectBadges`, `badgeIn` y `badgeOut` | El número se atenúa con la pista. Al seleccionar aparece desde la esfera con un fundido de 125 ms y un rebote. Al salir se contrae y se desvanece en 120 ms. En modo individual se espera a que salga el número anterior. |
| **Resistencia a la tracción** | `Motion.traction` y `Motion.resistance` | Función progresiva con excepción de los botones de reproducción, parada y bucle. El valor es 4 para botones circulares, 6 para rectángulos y 18 para el indicador vertical. Un número mayor exige recorrer más distancia. |
| **Estiramiento por ejes** | `Motion.anchor` y `pose` en `gestures.js` | En los botones rectangulares, el centro avanza la mitad del incremento de tamaño sobre cada eje. El lado contrario se ancla a la posición de pulsación y el contenido conserva su orientación. |
| **Compresión en los extremos** | `Motion.indicator` y `Motion.timings.scrollReturn` | El indicador se alarga al desplazarse. Si sigues tirando en un extremo, se acorta hacia ese margen. Al soltar, recupera su longitud en 410 ms. Admite arrastre, desplazamiento táctil y rueda. |
| **Retorno elástico** | `Motion.recoil`, `Motion.timings.returnKey` y `returnHold` | Tras el arrastre vuelve al centro en 695 ms. Tras mantenerlo pulsado sin arrastrar, en 392 ms. |
| **Botones circulares** | `Motion.circular` y `circleFrame` | Los cinco botones comparten color de fondo y de icono. La pulsación y la tracción tienen curvas independientes. |
| **Selector segmentado** | `segments.js` | La burbuja sigue el dedo o lápiz. El selector cede con mayor resistencia y regresa con un solo rebote. En Sonoridad las zonas táctiles se juntan a mitad del espacio entre dos textos. |
| **Presión del deslizador** | `Motion.slider.downCurve` y `Motion.slider.upCurve` | Crecimiento, transparencia y recuperación. La posición visible interpola entre valores y la lente sigue los extremos de la barra. |
| **Desplazamiento con inercia** | `Motion.shift` | Al cambiar de sitio, el número se estira, sobrepasa un poco su destino y se estabiliza en 224 ms. |
| **Fundido de color** | `Motion.tone`, `--time-tint`, `--color-curve` | Transición de 245 ms para la esfera, sus letras y el enlace estéreo. El cambio de tema completo conserva su curva propia y dura 485 ms. |
| **Destello de toque** | `Motion.contact` y `transportPulse` | Círculo translúcido de 415 ms, del mismo diámetro en reproducir, pausa y detener. |
| **Cambio de símbolo** | `animateTransport` y `Motion.timings.swap` | Intercambio de los iconos de reproducción y pausa en 530 ms. Al finalizar sin bucle, la barra permanece llena y el cambio comienza tras unos 33 ms, sin destello. |
| **Despliegue** | `Windows.reveal` | Entrada desde el origen con estabilización de 410 ms. |
| **Cierre al origen** | `Windows.hide` y `Motion.conceal` | Reducción uniforme y fundido hacia el punto de apertura durante 168 ms. |
| **Indicador de desplazamiento** | `Windows.flash` y `Motion.timings.scrollDelay / scrollFade / scrollStay / scrollOut` | Espera 410 ms, aparece durante 440 ms, permanece unos 960 ms y se desvanece en 290 ms. Responde de inmediato si empiezas a desplazarte. |
| **Pulsación del indicador** | `.indicator.pressed` | De 3 a 8 px hacia la izquierda en 180 ms, con el borde derecho fijo. Mantiene el ancho hasta soltar o cancelar y vuelve a 3 px en 174 ms. |

La óptica es una recreación visual por muestreo. La intensidad del efecto en ventanas superpuestas a otros controles depende del navegador. Los nombres y valores se comparten para mantener un único ajuste por comportamiento. El dibujo sigue dependiendo de la geometría de cada elemento visible.

Los tiempos son referencias de diseño medidas o ajustadas a partir de las grabaciones. La frecuencia de pantalla puede cambiar el fotograma en el que se aprecia una transición. Las preferencias del sistema para reducir movimiento y transparencia tienen prioridad en navegadores compatibles.

Los paneles móviles conservan su separación. La ayuda y el ajuste del vidrio se superponen. La ayuda bloquea la edición y deja correr el transporte. Las listas desplegables de idioma y salida usan el menú del sistema.

## Cabeza de escucha

`decodeHead` en `head.js` lee la escena activa de `HEAD.glb`. `renderHead` usa sus normales y el material gris. El módulo `visual.wasm` añade sombras locales y suaviza el contorno. Su código y la orden de compilación están en `visual.c`. La alternativa de JavaScript utiliza `contactShadows`. El cálculo de luz se actualiza al girar la cámara y se reutiliza mientras la vista permanece fija.

## Créditos y licencias

- HRTF Measurements of a KEMAR Dummy-Head Microphone, Bill Gardner y Keith Martin, © 1994 MIT Media Laboratory. Filtros derivados de MIT_KEMAR_normal_pinna.sofa. [Fuente](https://sound.media.mit.edu/resources/KEMAR.html).
- [WebRTC VAD, adaptación de Echogarden](https://github.com/echogarden-project/fvad-wasm) 0.2.0. La licencia de fvad.js y fvad.wasm está en [LICENSE-fvad.txt](LICENSE-fvad.txt).
- Inter se distribuye con [LICENSE-Inter.txt](LICENSE-Inter.txt).
