# Sala de referencia 7.1.4

La geometría procede de `studio.js`. El visualizador de partida medía 12 × 12 × 7,2 unidades y carecía de una escala constructiva en metros. Se conservan esas proporciones. Para dibujar recintos de tamaño realista se eligió una escala uniforme de **5/12 m por unidad**. Resulta una sala de referencia de **5 × 5 × 3 m**. El tamaño en píxeles varía con la perspectiva, el zoom y la pantalla.

## Medidas del recinto

| Magnitud | Unidades de escena | Escala de la sala |
| --- | ---: | ---: |
| Ancho y fondo | 12 cada uno | 5 m cada uno |
| Altura | 7,2 | 3 m |
| Perímetro del piso | 48 | 20 m |
| Área del piso o del techo | 144 | 25 m² |
| Área de cada pared | 86,4 | 15 m² |
| Cuatro paredes | 345,6 | 60 m² |
| Superficie interior total | 633,6 | 110 m² |
| Volumen | 1 036,8 | 75 m³ |
| Diagonal del piso | √288 ≈ 16,9706 | √50 ≈ 7,0711 m |
| Diagonal de una pared | √195,84 ≈ 13,9943 | √34 ≈ 5,8310 m |
| Diagonal espacial | √339,84 ≈ 18,4347 | √59 ≈ 7,6811 m |

El origen del modelo está entre los oídos. X crece hacia la derecha, Y hacia arriba y Z hacia atrás. Los muros laterales quedan en X = ±6, el frente en Z = −6 y el fondo en Z = +6. El piso está en Y = −3 y el techo en Y = +4,2. Las letras de pared permanecen ancladas a (±6, 0,6, 0), con sus ejes fijos en cada plano. La cuadrícula tiene divisiones de 5/12 m.

## Ubicación y orientación

Las coordenadas de la tabla corresponden al centro de la cara frontal de cada caja. **H** es la altura sobre el piso. X, H y Z se dan en metros y se redondean a cuatro decimales. El acimut se mide desde C, con valores positivos a la derecha. La posición de escucha es X = 0, H = 1,25, Z = 0.

| Canal | Ubicación | X | H | Z | Acimut |
| --- | --- | ---: | ---: | ---: | ---: |
| L | Frontal izquierdo | −1,0500 | 1,2500 | −1,8187 | −30° |
| C | Central | 0 | 1,2500 | −2,1000 | 0° |
| R | Frontal derecho | 1,0500 | 1,2500 | −1,8187 | +30° |
| Ls | Lateral izquierdo | −2,0681 | 1,2500 | +0,3647 | −100° |
| Rs | Lateral derecho | +2,0681 | 1,2500 | +0,3647 | +100° |
| Lrs | Trasero izquierdo | −1,4849 | 1,2500 | +1,4849 | −135° |
| Rrs | Trasero derecho | +1,4849 | 1,2500 | +1,4849 | +135° |
| Ltf | Superior frontal izquierdo | −1,3500 | 2,6000 | −1,3500 | −45° |
| Rtf | Superior frontal derecho | +1,3500 | 2,6000 | −1,3500 | +45° |
| Ltr | Superior trasero izquierdo | −1,3500 | 2,6000 | +1,3500 | −135° |
| Rtr | Superior trasero derecho | +1,3500 | 2,6000 | +1,3500 | +135° |
| LFE | Subwoofer frontal | +0,5250 | 0,2635 | −2,1000 | +14,0362° |

Los siete monitores de oído tienen elevación 0° y radio 2,10 m. Para un acimut θ, X = 2,10 sen(θ) y Z = −2,10 cos(θ). Los once monitores apuntan al oyente. La profundidad del gabinete se extiende desde la cara frontal hacia atrás. El subwoofer descansa en el piso, paralelo a la pared frontal y a mitad del recorrido horizontal entre C y R. Es un punto de partida que en un estudio se ajustaría mediante mediciones.

La diferencia vertical de los cuatro superiores es 2,60 − 1,25 = 1,35 m. Su desplazamiento horizontal es 1,35 m por eje. En los cortes lateral y trasero de la guía se obtienen **45°** y una separación de 2,70 m tanto a lo ancho como a lo largo. En el espacio, la elevación sobre la diagonal horizontal es atan(1/√2) ≈ 35,2644°. La distancia al oyente es 1,35√3 ≈ 2,3383 m.

## Comprobación geométrica frente a las recomendaciones de Dolby

| Magnitud | Recomendación | Modelo |
| --- | --- | --- |
| Altura de oído | 1,20 a 1,30 m | 1,25 m |
| Acimut absoluto de L y R | 20° a 45° | 30° |
| Acimut absoluto de Ls y Rs | 90° a 110° | 100° |
| Acimut absoluto de Lrs y Rrs | 120° a 160° | 135° |
| Separación angular entre lateral y trasero del mismo lado | ≥ 30° | 35° |
| Distancia entre caras frontales laterales | ≥ 3 m | 4,1362 m |
| Distancia de C a la línea de los traseros | ≥ 3,5 m | 3,5849 m |
| Posición de escucha desde C en ese tramo | 30 a 70 % | 58,58 % |
| Altura mínima de los superiores | ≥ 2,40 m hasta la cara frontal | Centro a 2,60 m y esquina más baja a 2,4147 m |
| Ángulo superior en vista lateral | 30° a 55° | 45° |
| Ángulo superior en vista posterior | 45° a 55° | 45° |

Las dimensiones visuales adoptan dos ejemplos comerciales. Cada monitor mide **287 × 454 × 278 mm** y el subwoofer **462 × 527 × 363 mm**, en orden ancho, alto y fondo. Las doce cajas caben dentro del recinto. El modelo simplifica cada gabinete a su envolvente y aproxima su centro acústico al centro de la cara frontal. Dolby deja la elección del modelo al diseño de cada estudio.

Estas medidas describen la geometría del visualizador. El control de distancia de los objetos mantiene su representación logarítmica hasta 20 m. Se conserva el motor de mezcla de la entrega anterior. La validación de un estudio físico requeriría mediciones de nivel, respuesta, retardos y tratamiento acústico.

## Fuentes

- Dolby Professional Support, [Dolby Atmos Music Studio Best Practices](https://dolby.my.site.com/professionalsupport/articles/Knowledge/Dolby-Atmos-Music-Studio-Best-Practices). Dimensiones mínimas y consideraciones para música.
- Dolby Professional Support, [How to Design a Dolby Atmos Mix Room](https://dolby.my.site.com/professionalsupport/articles/Knowledge/How-to-Design-a-Dolby-Atmos-Mix-Room). Pasos 1 a 5, en especial las figuras 2, 4 y 7.
- Genelec, fichas de dimensiones de [8351B](https://www.genelec.com/8351b) y [7360A](https://www.genelec.com/7360a). La altura del monitor incluye la base Iso-Pod.
