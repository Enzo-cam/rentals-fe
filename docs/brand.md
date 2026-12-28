# Marca

La identidad visual y el tono de la aplicación. **Manda sobre colores, tipografía, íconos y textos de pantalla**, como
`docs/architecture.md` manda sobre el código. Sale del press kit (`Press kit Búmeran.html`, en la carpeta del
workspace, fuera de los repos); lo que sigue es lo que se copió acá, con los valores. Si el press kit cambia, se
actualiza este archivo, `src/app/globals.css` y los archivos de `public/brand/` en la misma PR.

El nombre del producto todavía no está decidido: el press kit usa `[NOMBRE]`. Hasta que se decida, la aplicación dice
"Rentals". No lo escribas suelto en cada pantalla: cuando cambie, tiene que ser un cambio en pocos lugares.

## Color

Fondo blanco único, bosque para el texto, el menú y las acciones, mostaza de acento. Los valores viven en
`src/app/globals.css` como variables semánticas de shadcn; las pantallas usan los nombres (`bg-background`,
`text-muted-foreground`, `bg-highlight`…) y **nunca un color suelto** (ni un hex, ni `bg-green-900`). La decisión es del
dueño (2026-12-04, `docs/diseno/2026-12-04-web-escritorio.md`) y reemplaza el fondo hueso del press kit.

| Nombre | Valor | Variable | Para qué |
|---|---|---|---|
| Bosque | `#10291F` | `--foreground`, `--primary`, `--sidebar` | Texto, acción principal y el menú de la compu |
| Blanco | `#FFFFFF` | `--background`, `--card`, `--popover` | Fondo único: pantallas, tarjetas, tablas y campos |
| Borde fino | `#E6EAE7` · `#D9DFDB` | `--border` · `--input` | Separa las superficies y los campos |
| Gris suave | `#F3F6F4` | `--secondary`, `--muted`, `--accent` | Sección activa de la barra de abajo y hover |
| Hueso | `#F1E9D8` | `--primary-foreground`, `--sidebar-foreground` | Texto sobre bosque |
| Mostaza | `#F2B33D` | `--highlight` | El punto de la marca y acentos: la sección activa del menú y la franja de lo que vuelve |
| Texto secundario | `#3E5248` | `--muted-foreground` | Etiquetas de filtro, ayudas, fechas, detalle |

- La acción principal es una **píldora bosque con texto hueso**. La mostaza sobre blanco no se usa para texto: no
  contrasta.
- El error usa `--destructive`, un rojo cálido: el press kit no define uno.
- Estados de una reserva: **un color por estado** (texto, fondo y borde; variables `--status-*`), siempre como píldora
  fina con un punto y el texto (nunca solo color), en `BookingStatusBadge`:

  | Estado | Texto | Fondo | Borde |
  |---|---|---|---|
  | Bloqueo | `#8A5A00` | `#FDF4DE` | `#F1D59A` |
  | Confirmada | `#1E5A3A` | `#E9F3ED` | `#BFD9C9` |
  | Entregada | `#22557A` | `#EAF1F8` | `#BED2E4` |
  | Devuelta | `#55615B` | `#F2F4F3` | `#D8DDDA` |
  | Cancelada | `#9A3A2A` | `#FBEDE9` | `#EFC7BD` |

  El bloqueo vencido (`holdExpired`, texto "Bloqueo vencido") usa los colores de Devuelta.

## Tipografía

**Bricolage Grotesque, una sola familia** (`src/app/fonts/`, cargada con `next/font/local`, archivo variable del 400 al
800).

- **Títulos:** semibold 600, interletrado −3 %, interlineado ~1, dos líneas como máximo. Ya está en `globals.css` para
  `h1`, `h2` y `h3`.
- **Texto:** regular 400, 16 a 20 px, interlineado 1,5.
- **Números destacados** (total, saldo, conteos grandes): extrabold 800, y solo ellos.
- **Cifras tabulares** en todas partes (listas, precios, conteos): está activado en `body`.

## Marca e ícono

- Archivos: `public/brand/bumeran-icono.svg` (ícono de app, fondo bosque), `bumeran-marca-oscura.svg` (marca en bosque,
  para fondos claros) y `bumeran-marca-clara.svg` (marca en hueso, para fondos oscuros). `src/app/icon.svg` es el
  favicon. En código, el componente `BrandMark` (`src/components/ui/brand-mark.tsx`).
- Tres fondos válidos: bosque 2, hueso y mostaza.
- Espacio libre alrededor de la marca: como mínimo el diámetro del punto. Tamaño mínimo: 24 px el ícono, 120 px de
  ancho el logo horizontal.
- **Lo que no:** otros colores, deformarla, quitarle el punto.
- Íconos de sección (entregas, devoluciones…): misma paleta, mismo grosor, mismo punto mostaza. Hasta que se dibuje la
  familia, las pantallas usan `lucide-react`.

## Forma

- Botones: **píldora** (`rounded-full`), de 44 px de alto como mínimo; la acción principal de una pantalla, de 56 px
  (`size="lg"`). Campos de 44 px de alto y 16 px de texto (iOS no hace zoom al enfocar).
- Tarjetas y listas: radio de 20 px (`--radius: 1.25rem`); las de la Hoja, 12 px, con una franja izquierda bosque si
  sale y mostaza si vuelve. Etiquetas de estado: píldora.
- Una pantalla de celular tiene una sola acción principal.

## Compu

Desde 1024 px el menú va a la izquierda, en bosque, agrupado en **Operación** (Hoja, Reservas, Disponibilidad) y
**Catálogo** (Artículos, Clientes), con el usuario en el pie (`AppSidebar`). La sección activa lleva una línea mostaza de
3 px a la derecha, un degradado mostaza (transparente → 26 %) hasta el borde, el ícono en mostaza y el texto blanco en
negrita. Debajo de 1024 px va la barra de abajo (`AppNavigation`).

Los filtros llevan la etiqueta arriba, en 12 px semibold y texto secundario (`FilterLabel`); la búsqueda lleva su ícono
de línea (`SearchInput`). Sin emojis.

## Voz

Español rioplatense, **de vos**, claro y al grano, como en el depósito. Números concretos antes que adjetivos; ni
palabras de sistema ni promesas grandes.

| Sí | En vez de |
|---|---|
| Quedan 12 mesas libres para el sábado. | Disponibilidad de inventario actualizada. |
| Salieron 400 copas, volvieron 382. Hay 6 rotas. | Se detectaron diferencias en la devolución. |
| Mandale el presupuesto por WhatsApp. | Compartir la cotización por un canal de mensajería. |

Los errores dicen qué pasó y qué hacer, sin culpar ni dar códigos.

## Presupuesto en PDF

El presupuesto se manda como un PDF por WhatsApp. No hay página pública del presupuesto: el dueño la descartó el
2026-12-26 (rentals-be#36). El PDF (`src/features/bookings/api/quote-pdf.ts`) toma como modelo la "Aplicación digital"
del press kit: la marca y el nombre del negocio arriba, "Presupuesto para {cliente}", la fecha y el motivo, las líneas
en una tarjeta hueso 2, entrega y retiro, la seña y el **total en extrabold**. No lleva botón ni etiqueta de
disponibilidad.

- Página A4 blanca, para que se pueda imprimir.
- Letra Helvetica, la estándar de los PDF, y no Bricolage: así no hay que embeber la fuente y el archivo pesa poco.
- Los colores son los de la tabla de arriba, escritos en el archivo porque un PDF no tiene variables CSS.
