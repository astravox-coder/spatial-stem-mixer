# Dolby Renderer by astravox · Recursos de interfaz 1.4.1

Puedes usar los nombres en negrita para pedir un cambio. Por ejemplo, «aplica Rebote 7 % y Fundido de color al icono de monitorización» o «acorta el Cierre al origen».

## Vidrio y proporciones

| Nombre | Dónde se define | Qué controla |
| --- | --- | --- |
| **Óptica de borde** | `Optics.edge`, `Optics.ray` y `Optics.power` en `optics.js` | Curvatura, refracción y reflejo del contorno. El desplazamiento se desvanece progresivamente en un máximo de 5,8 px CSS. El reflejo especular usa `--gleam` y `--glint`. |
| **Efecto frosted** | `Optics.frosted`, `--blur`, `--tint` y `--coat` | Desenfoque y tinte en toda la superficie, incluidos los bordes. El control Liquid Glass regula ambas capas. |
| **Altura de botón rectangular flotante** | `--altura-boton-rectangular-flotante` en `style.css` | 46 px de forma habitual, 38 px en pantallas bajas y 35 px en horizontal compacto. Pistas, idioma, navegación, acciones, vistas y zoom comparten este tamaño. |
| **Margen inferior flotante** | `--margen-inferior-flotante` | Alinea idioma y zoom respecto del transporte en la disposición de escritorio. Se ajusta al espacio disponible. |
| **Profundidad de la sala** | `Depth` en `depth.js` | La cabeza, las esferas y los altavoces aportan profundidad. Las líneas y las caras se proyectan en perspectiva. Los números y los aros se recortan según la profundidad de su objeto. |

## Gestos y animaciones

| Nombre | Recurso compartido | Comportamiento |
| --- | --- | --- |
| **Rebote 7 %** | `Motion.pulse`, `Motion.pulseScale`, `--pulse-peak` | Sube a 107 % a los 90 ms, corrige a 98,9 % y vuelve al 100 % en 280 ms. El número y el aro usan el mismo reloj. |
| **Estiramiento por ejes** | `Motion.resistance` | Resistencia ×4 en botones redondos y ×6 en controles grandes respecto de la 1.3. El gesto escala X e Y sin girar el contenido. |
| **Retorno elástico** | `Motion.recoil`, `Motion.timings.returnKey` y `returnHold` | Tras el arrastre vuelve al centro en 695 ms. Tras mantenerlo pulsado sin arrastrar, en 392 ms. |
| **Presión del deslizador** | `Motion.slider.downCurve` y `Motion.slider.upCurve` | Crecimiento, transparencia y recuperación. La posición visible interpola entre valores y la lente sigue los extremos de la barra. |
| **Desplazamiento con inercia** | `Motion.shift` | Al cambiar de sitio, el número se estira, sobrepasa un poco su destino y se estabiliza en 224 ms. |
| **Fundido de color** | `Motion.tone`, `--time-tint`, `--color-curve` | Transición de 245 ms para una selección y su etiqueta. El cambio de tema completo conserva su curva propia y dura 485 ms con `--time-theme`. |
| **Destello de toque** | `Motion.contact` y `transportPulse` | Círculo translúcido de 415 ms, del mismo diámetro en reproducir, pausa y detener. |
| **Cambio de símbolo** | `animateTransport` y `Motion.timings.swap` | Intercambio de los iconos de reproducción y pausa en 530 ms. Al finalizar sin bucle, la barra permanece llena y el cambio comienza tras unos 33 ms, sin destello. |
| **Despliegue** | `Windows.reveal` | Entrada desde el origen con estabilización de 410 ms. |
| **Cierre al origen** | `Windows.hide` y `Motion.conceal` | Reducción uniforme y fundido hacia el punto de apertura durante 110 ms. |
| **Indicador de desplazamiento** | `Windows.flash` y `Motion.timings.scrollDelay / scrollFade / scrollStay / scrollOut` | Espera 410 ms, aparece durante 440 ms, permanece unos 960 ms y se desvanece en 290 ms. Responde de inmediato si empiezas a desplazarte. |

Los tiempos son referencias de diseño medidas o ajustadas a partir de las grabaciones. La frecuencia de pantalla puede cambiar el fotograma en el que se aprecia una transición. Las preferencias del sistema para reducir movimiento y transparencia tienen prioridad en navegadores compatibles.

Los paneles móviles conservan su separación. La ayuda y el ajuste del vidrio se superponen. La ayuda bloquea la edición y deja correr el transporte. Los selectores usan el menú del sistema, cuyo aspecto y gestos dependen del navegador.
