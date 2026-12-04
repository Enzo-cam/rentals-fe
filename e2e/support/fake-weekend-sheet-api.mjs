const PAGE_SIZE = 3;
const CURSOR = /^w-(\d+)$/;

/** Argentina is UTC−3 all year, so its day is the day of the instant minus 3 hours. */
const ARGENTINA_OFFSET_MS = 3 * 60 * 60 * 1000;

/** The order of two movements at the same instant. */
const KIND_RANK = { overdue: 0, delivery: 1, pickup: 2 };

/** `true` for `/weekend-sheet`, the only path this fake answers. */
export function isWeekendSheetPath(path) {
  return path === "/weekend-sheet";
}

function json(res, status, body, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

function fail(res, status, error) {
  return json(res, status, { error });
}

function argentinaDayOf(instant) {
  return new Date(Date.parse(instant) - ARGENTINA_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/** The movements of a booking for the range: its delivery, its pickup and, if the pickup went by, the overdue one. */
function movementsOf(booking, from, to) {
  const movements = [];
  const deliveryDay = argentinaDayOf(booking.deliveryAt);
  const pickupDay = argentinaDayOf(booking.pickupAt);
  if (deliveryDay >= from && deliveryDay <= to) {
    movements.push({
      kind: "delivery",
      at: booking.deliveryAt,
      date: deliveryDay,
      booking,
    });
  }
  if (pickupDay >= from && pickupDay <= to) {
    movements.push({
      kind: "pickup",
      at: booking.pickupAt,
      date: pickupDay,
      booking,
    });
  }
  if (["confirmed", "delivered"].includes(booking.status) && pickupDay < from) {
    movements.push({
      kind: "overdue",
      at: booking.pickupAt,
      date: pickupDay,
      booking,
    });
  }
  return movements;
}

function byAtKindAndId(a, b) {
  return (
    Date.parse(a.at) - Date.parse(b.at) ||
    KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
    a.booking.id.localeCompare(b.booking.id)
  );
}

/** The name without case, or the digits of the WhatsApp, contain `q`: `GET /customers?q` of the back. */
function matchesQuery(customer, q) {
  const digits = q.replace(/\D/g, "");
  return (
    customer.name.toLowerCase().includes(q.trim().toLowerCase()) ||
    (digits !== "" && customer.whatsapp.replace(/\D/g, "").includes(digits))
  );
}

/**
 * Stand-in for `GET /weekend-sheet` of rentals-be (contract e801ac4). It builds the movements on the live store of the
 * bookings fake (`bookingsOf(access)`, already projected for the role, so the crew gets no prices and an action done in
 * a test shows in the next read). It lists every booking but the cancelled ones and the holds past their expiry: a
 * delivery or a pickup when the Argentina day of `deliveryAt` or `pickupAt` is in `[from, to]`, and an overdue pickup for
 * a confirmed or delivered booking whose pickup day is before `from`. The overdue ones ignore the clock: the fixtures
 * are from 2030 and the day not yet ended of the real API is tested only by the back. `kind` and `status` filter and `q`
 * is a "contains" on the name without case or on the digits. The order is `(at, overdue < delivery < pickup, id)`, the
 * pages are of 3 with the cursor `w-<offset>` and `limit` is ignored. It answers 400 `invalid_request` without `from` or
 * `to` and 400 `invalid_cursor` for a cursor of another shape, and checks nothing else (not the dates, the 7 days or the
 * values of `kind` and `status`): a test that needs it gets it from an override. `accessOf(req)` is the one of the
 * session fake: the same 401, 403 and 404, and every role can read, also when the business is read only.
 */
export function createWeekendSheetApi({ accessOf, bookingsOf }) {
  function handle(req, res, path) {
    const access = accessOf(req);
    if (access.failure)
      return fail(res, access.failure.status, access.failure.error);

    if (req.method === "GET" && path === "/weekend-sheet") {
      const { searchParams } = new URL(
        req.url ?? "/",
        `http://${req.headers.host}`,
      );
      const from = searchParams.get("from");
      const to = searchParams.get("to");
      if (!from || !to) return fail(res, 400, "invalid_request");
      const cursor = searchParams.get("cursor");
      const position = cursor === null ? null : CURSOR.exec(cursor);
      if (cursor !== null && !position) return fail(res, 400, "invalid_cursor");
      const offset = position ? Number(position[1]) : 0;

      const kind = searchParams.get("kind");
      const status = searchParams.get("status");
      const q = searchParams.get("q");
      const movements = bookingsOf(access)
        .filter((booking) => booking.status !== "cancelled")
        .filter((booking) => !booking.holdExpired)
        .flatMap((booking) => movementsOf(booking, from, to))
        .filter((movement) => !kind || movement.kind === kind)
        .filter((movement) => !status || movement.booking.status === status)
        .filter((movement) => !q || matchesQuery(movement.booking.customer, q))
        .sort(byAtKindAndId);

      const next = offset + PAGE_SIZE;
      return json(res, 200, {
        items: movements.slice(offset, next),
        nextCursor: next < movements.length ? `w-${next}` : null,
      });
    }
    return fail(res, 404, "not_found");
  }

  return { handle };
}
