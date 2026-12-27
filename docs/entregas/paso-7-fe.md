# Paso 7 del front: la hoja del fin de semana

La pantalla `/hoja` muestra qué sale y qué vuelve, día por día, en un rango de hasta 7 días. Arriba van los retiros
atrasados. Para qué sirve, en palabras del dueño: "así sé lo que debo, de acá a 3 días, hacer o retornar".

- **Ticket:** Enzo-cam/rentals-be#31, que cubre el back y el front. El back es rentals-be#32.
- **Contrato:** `GET /weekend-sheet` de rentals-be `e801ac4` (`src/api/openapi.source.json`).
  - Recibe `from`, `to`, `kind?`, `status?`, `q?`, `limit?` y `cursor?`.
  - Devuelve `{items: [{kind, at, date, booking}], nextCursor}`, ordenado por `(at, kind, id)`; los atrasados vienen
    primero.
- **Base:** la rama está apilada sobre rentals-fe#12 (C2b). Después de mergear #11 y #12:
  - `git rebase --onto origin/main feat/step-4-5-fe-c2b-booking-edit`, y la base de la PR pasa a `main`;
  - después del merge de rentals-be#32, `api:sync` contra el commit de `main` del back.
- **E2E:** fechas de 2030 con `page.clock`. Usuarios: Ana (dueña), Marta (encargada), Beto (reparto), Olga (dueña de un
  negocio vencido, en solo lectura) y Dario (encargado en un negocio y reparto en Eventos Juan). Corren en los puertos
  3005 y 4007.

## Decisiones del dueño

- **2026-11-25:**
  - el ítem "Hoja" va en la barra para todos los roles;
  - el Reparto entra a la hoja al iniciar sesión; Dueño y Encargado siguen entrando a Artículos;
  - la fila muestra hora, estado, cliente con wa.me, dirección, artículos × cantidad, nota y saldo, sin precios por
    línea;
  - es solo lectura: la fila abre `/reservas/{id}`, donde están Entregar y Registrar la vuelta.
- **2026-12-04:**
  - período por defecto de **hoy a hoy + 3**, que se cambia hasta 7 días;
  - el saldo dice "Saldo a cobrar $ …", "Saldado" o "**A favor del cliente $ …**" (negativo, en positivo);
  - **paginado completo en la API** (keyset) con "Ver más";
  - **filtros en la URL, aplicados en la API:** tipo, estado y cliente;
  - buen manejo de la respuesta: carga, errores por tipo, vacíos y datos al día;
  - los E2E corren en los puertos **3005 y 4007**, movibles con `E2E_FRONT_PORT` y `E2E_API_PORT` (commit `5206514`).
    Lo pidió el dueño ("ocupá otros puertos, cambiá a 005 y 007") porque rondak-fe ocupa 3100 y 4010 en esta máquina y
    los E2E no podían correr. `pnpm dev` y `pnpm start` siguen en 3100.

## Reglas elegidas (Modo MVP)

- **Orden y agrupado:**
  - Dentro de cada día, las filas van por hora y en el orden de la API, con la etiqueta "Entrega" o "Retiro". No se
    separan en bloques.
  - Con paginado, separar en bloques reordenaría lo ya mostrado (INV-FE-01).
  - Mientras hay página siguiente, los días se muestran hasta el último cargado, y ese día puede completarse con "Ver
    más".
- **Lo que viene de la API:**
  - Una reserva que sale y vuelve dentro del rango aparece en los dos días.
  - Las devueltas se ven con su estado.
  - Un movimiento repetido entre páginas se muestra una vez: se deduplica por `(kind, reserva)`.
- **Días vacíos:** dicen "No hay entregas ni retiros.". Con el filtro Tipo, "No hay entregas." o "No hay retiros.".
  Con solo atrasados, "No hay retiros atrasados.".
- **URL que no corresponde:**
  - Un `kind` o `status` que no existe, o un `q` vacío o de más de 100 caracteres, no viaja a la API.
  - Un rango inválido no se pide y muestra una alerta.
- **Errores:**
  - 400: el texto genérico, sin "Reintentar".
  - Red caída o 5xx: con "Reintentar".
  - 401: vuelve a `/ingresar`.
  - Si "Ver más" falla, se conserva lo cargado.
- **Link de WhatsApp:** `wa.me/549` más los últimos 10 dígitos, que es la clave del back.
- **Barra:** "Hoja" va entre Reservas y Cuenta. Para que los 5 ítems entren centrados a 360 px, el link lleva `px-1`
  y el `ul` lleva `gap-0`; la letra no se achica.
- **Elegir negocio:** usa el rol del negocio elegido. Un Reparto entra a la hoja.
- **API falsa de E2E:** los atrasados ignoran el reloj del servidor, porque los fixtures son de 2030.

## Criterios de aceptación

- **AC-F1 — Período por defecto.** Ana abre `/hoja`. La URL sigue siendo `/hoja`, y el GET lleva solo `from` y `to`:

  | Reloj | from | to |
  |---|---|---|
  | 2030-03-07T15:00Z | 2030-03-07 | 2030-03-10 |
  | 2030-03-09T02:00Z (vie 8, 23:00 en Argentina) | 2030-03-08 | 2030-03-11 |
  | 2030-02-26T15:00Z | 2030-02-26 | 2030-03-01 |
  | 2030-12-30T15:00Z | 2030-12-30 | 2031-01-02 |

- **AC-F2 — La fila.** En el rango del 8 al 11 de marzo:
  - Lucía tiene "Entrega 08:00", "Confirmada", dirección, artículos, nota, "Saldo a cobrar $ 12.000" y el wa.me
    `https://wa.me/5493794555000`.
  - Bar El Molino tiene entrega y retiro, sin dirección ni nota.
  - No aparecen "c/u" ni "$ 1.500".
  - Hay "Ver más".
- **AC-F3 — Ver más.** Pide `cursor=w-3`, aparecen los días que faltan y un movimiento repetido se ve una vez.
- **AC-F4 — Ver más con error.** Un 502 en la página 2 muestra "Reintentar" sin borrar las filas, y el reintento pide
  el mismo cursor.
- **AC-F5 — Filtro de tipo.** Con `kind=pickup` el filtro viaja, y los días vacíos dicen "No hay retiros.".
- **AC-F6 — Atrasados.**
  - (a) En abril aparecen primero, en su sección (Lucía y Marcos), y después la Asociación, "Devuelta · Saldado".
  - (b) Un lunes se pide del 11 al 14, con los atrasados y los días vacíos.
- **AC-F7 — Filtros en la URL.** Los filtros quedan en la URL y en el GET, sobreviven a una recarga, y "Todos" los
  saca.
- **AC-F8 — Solo atrasados.** `kind=overdue` muestra solo esa sección, o "No hay retiros atrasados.".
- **AC-F9 — URL inválida.**
  - Lo que la API rechazaría no viaja.
  - Un rango inválido muestra la alerta "Revisá el período: «Hasta» no puede ser antes de «Desde», y son como mucho
    7 días." y no hace ningún GET.
  - Con 7 días, sí pide.
- **AC-F10 — Errores.**
  - Un 400 da el texto genérico, sin "Reintentar".
  - Un 502 o la red caída dan "Reintentar".
  - Un 401 lleva a `/ingresar`.
  - Un `invalid_cursor` en la página 2 conserva las filas, sin "Reintentar" ni "Ver más".
- **AC-F11 — Carga.** Se ve "Cargando la hoja…", y "Ver más" queda deshabilitado mientras carga.
- **AC-F12 — Volver del detalle.** Beto entrega la reserva de Lucía desde el detalle y vuelve atrás. La hoja se pide de
  nuevo y dice "Entregada".
- **AC-F13 — Saldo a favor.** Con `balanceDueCents: -150000`, la fila dice "A favor del cliente $ 1.500".
- **AC-F14 — Roles.**
  - Beto entra por `/ingresar` y llega a `/hoja`; ve las filas sin "c/u", "Total", "Flete" ni "Seña".
  - Marta llega a `/articulos` y en la hoja ve lo mismo que Ana.
  - Olga ve su reserva, y el único botón es "Consultar".
- **AC-F15 — Barra.**
  - Ana ve Artículos, Clientes, Reservas, Hoja y Cuenta; Beto, todos menos Clientes.
  - En `/hoja`, "Hoja" lleva `aria-current`.
  - A 360 px los 5 entran centrados, con links de 44 px o más.
- **AC-F16 — Guardia.** Sin cookie, `/hoja` responde 307 a `/ingresar`.
- **AC-F17 — Página privada.** `lang` es-AR, noindex y sin desborde a 360 px con el nombre más largo.
- **AC-F18 — Elegir negocio por rol.** Dario elige "Eventos Juan · Reparto" y llega a `/hoja`. Juan, como Dueño, llega
  a `/articulos`.
