import type { SheetKind, SheetStatus } from "../types";

export const SHEET_TEXTS = {
  loading: "Cargando la hoja…",
  invalidRange:
    "Revisá el período: «Hasta» no puede ser antes de «Desde», y son como mucho 7 días.",
  more: "Ver más",
  retry: "Reintentar",
  from: "Desde",
  to: "Hasta",
  kind: "Tipo",
  status: "Estado",
  search: "Buscar cliente",
  all: "Todos",
  allKinds: "Todo",
  submit: "Consultar",
  overdue: "Retiros atrasados",
  noOverdue: "No hay retiros atrasados.",
};

export const KIND_LABELS: Record<SheetKind, string> = {
  delivery: "Entregas",
  pickup: "Retiros",
  overdue: "Atrasados",
};

export const STATUS_LABELS: Record<SheetStatus, string> = {
  hold: "Bloqueo",
  confirmed: "Confirmada",
  delivered: "Entregada",
  returned: "Devuelta",
};

/** What an empty day says: with a type filter, only what was asked for is missing. */
export const EMPTY_DAY_TEXTS = {
  all: "No hay entregas ni retiros.",
  delivery: "No hay entregas.",
  pickup: "No hay retiros.",
};

export const ROW_TEXTS = {
  delivery: "Entrega",
  pickup: "Retiro",
  toCollect: "A cobrar",
  settled: "Saldado",
  inFavor: "A favor del cliente",
};
