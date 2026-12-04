# Rediseño: Rentals para la compu

**Estado (2026-12-04):**
- El dueño **aprobó el diseño visual**.
- Falta que elija **cómo se construye** (opción 1 o 2, más abajo) y que apruebe este documento.
- Después viene el plan (`superpowers:writing-plans`) y la implementación con `/dev`.

**Mockups y capturas:** [`2026-12-04-web-escritorio/`](2026-12-04-web-escritorio/).
- `antes-*.png`: cómo se ve hoy en la compu.
- `mockup-v2-hoja.png` y `mockup-v3-reservas-calendario.png`: el diseño aprobado.
- `mockup-v2.html` y `mockup-v3.html`: la fuente de los mockups. Son fragmentos de la herramienta de diseño, así que
  abiertos solos se ven sin parte del estilo del marco.

## Para qué

Rentals la usan **sobre todo quienes manejan el local, desde la compu**. El que reparte la usa menos. Hoy, en la compu,
la app se ve como un celular estirado:
- una columna de unos 400 px en el centro;
- fondo crema en dos tonos (`#F1E9D8` y `#E3D8C2`);
- la barra de navegación abajo;
- etiquetas chicas, sin señales.

El dueño quiere que en la compu se vea y se use como una aplicación de escritorio, y que en el celular siga
funcionando.

## Decisiones del dueño (2026-12-04)

1. **Primero la compu, también el celular.**
   - En la compu va un **menú a la izquierda**.
   - En el celular, la barra abajo, como hoy.
   - La regla "Mobile-first" del `AGENTS.md` pasa a decir eso.
2. **Fondo blanco único.**
   - Sin crema y sin dos tonos.
   - Las superficies (tarjetas, tablas, campos) son blancas con **borde fino** (`#E6EAE7` / `#D9DFDB`).
3. **Fuente:** Bricolage Grotesque, la de hoy. El dueño la prefirió a la del sistema.
   - Títulos en 600 y más finos.
   - Los números destacados (saldo, total) en 800.
4. **Menú lateral** en verde bosque (`#10291F`):
   - Agrupado en **Operación** (Hoja, Reservas, Disponibilidad) y **Catálogo** (Artículos, Clientes). El usuario va en
     el pie.
   - **La sección activa:**
     - lleva una línea mostaza (`#F2B33D`) de 3 px **a la derecha**;
     - su fondo es un degradado mostaza que **llega hasta el borde derecho del menú** y se apaga hacia la izquierda
       (transparente → 26 % de opacidad);
     - el ícono va en mostaza y el texto en blanco y negrita.
   - **Descartado por el dueño:**
     - el fondo lleno de color, porque es "muy típico";
     - la pestaña que se une con el contenido, porque "esa conexión no es lo que busco".
5. **Sin emojis.** Íconos de línea, de la misma familia que hoy (lucide).
6. **Estados de la reserva:** una píldora fina con un punto, con **un color por estado** (texto, fondo y borde):

   | Estado | Texto | Fondo | Borde |
   |---|---|---|---|
   | Bloqueo | `#8A5A00` | `#FDF4DE` | `#F1D59A` |
   | Confirmada | `#1E5A3A` | `#E9F3ED` | `#BFD9C9` |
   | Entregada | `#22557A` | `#EAF1F8` | `#BED2E4` |
   | Devuelta | `#55615B` | `#F2F4F3` | `#D8DDDA` |
   | Cancelada | `#9A3A2A` | `#FBEDE9` | `#EFC7BD` |

7. **Filtros:**
   - la etiqueta va arriba, en 12 px semibold y texto secundario;
   - el control lleva borde fino, letra oscura y un ícono de línea donde ayuda (período, buscar);
   - **Tipo** es un selector segmentado, con el activo en bosque.
8. **La acción principal** ("Nueva reserva", "Consultar") sigue siendo una píldora bosque. Va una por pantalla.
9. **Hoja: los días en columnas** (4 en la compu).
   - Cada encabezado de día lleva su conteo.
   - **Tarjetas claras con borde fino** (elegidas sobre las oscuras), con una franja izquierda: **bosque** si sale
     (Entrega, ↗) y **mostaza** si vuelve (Retiro, ↙).
   - El saldo dice "A cobrar **$ X**" en negrita, o "✓ Saldado" en verde.
   - En el celular, las columnas se apilan.
10. **Reservas con dos vistas,** con un selector **Lista | Calendario**:
    - **Lista:** una tabla con Cliente (y WhatsApp), Sale, Vuelve, Artículos, Estado, Total y Saldo.
    - **Calendario:** una semana de 7 días, con una fila por reserva y una **barra desde que sale hasta que vuelve**.
      La barra lleva la hora y el color del estado. Hoy se marca en mostaza, y se pasa de semana con ‹ ›.
    - **Click en una reserva** (en la fila o en la barra): se abre un **panel a la derecha** con la info completa, sin
      salir de la vista:
      - el estado y el WhatsApp;
      - cuándo sale y cuándo vuelve;
      - la dirección y el evento;
      - los artículos;
      - el total, la seña y el saldo;
      - las acciones según el estado (Entregar, Confirmar…), más "Editar" y "Abrir".

## Cómo construirlo (falta que el dueño elija)

| | Cómo | A favor | En contra |
|---|---|---|---|
| **1 · Tres PR** (recomendada) | **1)** Base: la estructura con el menú lateral en la compu y la barra en el celular, los tokens (fondo blanco, bordes, estados), los filtros y las tarjetas. **2)** La Hoja en columnas en la compu. **3)** Reservas con Calendario y el panel de detalle | Cada una se prueba y se mergea sola, y la 1 ya cambia todas las pantallas | Son tres rondas cortas |
| **2 · Una sola PR** | Todo junto | Se ve todo de una vez | Pasa el tope de líneas, cuesta revisarla y un problema frena todo |

Estimado con el loop nuevo de `/dev`: PR 1 de ~1 h 30, PR 2 de ~1 h y PR 3 de ~1 h 30.

## Restricciones

- **INV-FE-01 a 06** siguen valiendo. En particular:
  - el front no calcula reglas, solo muestra lo que manda la API;
  - cero `useEffect`;
  - las fechas y la plata pasan solo por `lib/format`.
- **Los colores salen de los tokens** de `src/app/globals.css`, nunca sueltos. `docs/brand.md` se actualiza con la
  paleta nueva:
  - fondo blanco;
  - bosque y mostaza para el menú, los botones y los acentos;
  - la tabla de estados de arriba.
- **Tests:** los E2E siguen a 360 px, y se suma un proyecto o caso a 1440 px para lo que cambia en la compu (menú
  lateral, columnas de la Hoja, tabla y calendario).
- **El contrato:**
  - Lista, Hoja y panel usan endpoints que ya existen: `GET /bookings`, `GET /weekend-sheet` y `GET /bookings/{id}`.
  - **Pendiente para el plan:** `GET /bookings` recibe solo `from`, sin `to`. Para el calendario por semana hay dos
    caminos:
    - **(a)** sumar `to` en rentals-be, que es un cambio chico de contrato y va primero;
    - **(b)** paginar desde `from` y cortar cuando la entrega pasa el fin de la semana, que va solo en el front.

    Recomendado: (a).

## Lo que queda para quien construye

- El corte exacto entre compu y celular (sugerido: menú lateral desde los 1024 px).
- El ancho máximo del contenido en pantallas muy anchas.
- Cómo se ve el panel de detalle en el celular (sugerido: pantalla completa, como hoy el detalle).
- El orden de las filas del calendario (sugerido: por fecha de salida).

## Estado de la sesión que produjo esto (2026-12-04)

- **PR abiertas, todas con el CI en verde.** Orden de merge:
  1. rentals-be#32 · Hoja paginada con filtros;
  2. rentals-fe#11 · Alta de reservas, y después #12 · Edición de reservas;
  3. rentals-fe#14 · Hoja del fin de semana en /hoja: rebase sobre `main` y `api:sync`;
  4. #13 y rentals-be#30 (seguridad), en cualquier momento.
- **Este rediseño se arma sobre #14,** que trae C2 y la hoja. Esta rama sale de ahí.
- **`/dev` y la memoria ya tienen el loop nuevo:**
  - chequeo de entorno;
  - front en paralelo con el contrato;
  - rendimiento en el plan;
  - un agente por tramo;
  - tests que discriminan;
  - revisión por nivel de riesgo, sin el agente guardián.
