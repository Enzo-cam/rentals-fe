/**
 * Ports of the E2E run: 3005 for `next start` and 4007 for the fake API, away from the 3100 of `pnpm dev` and from
 * the ports other projects on this machine use. `E2E_FRONT_PORT` and `E2E_API_PORT` move them if one is taken.
 */
export const FRONT_PORT = Number(process.env.E2E_FRONT_PORT ?? 3005);
export const FAKE_API_PORT = Number(process.env.E2E_API_PORT ?? 4007);
export const FAKE_API_URL = `http://127.0.0.1:${FAKE_API_PORT}`;
export const FRONT_ORIGIN = `http://localhost:${FRONT_PORT}`;
/** Sentinel, not a real secret. */
export const E2E_ORIGIN_SECRET = "e2e-sentinel-origin-secret-not-real";
