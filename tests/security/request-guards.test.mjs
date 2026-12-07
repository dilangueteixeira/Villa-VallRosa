import test from "node:test";
import assert from "node:assert/strict";
import {
  adminSessionCookie,
  clearAdminSessionCookie,
  isIsoDateTime,
  isSameOrigin,
  isUuid,
  readAdminSession,
  readJsonBody,
  safeErrorTag,
} from "../../src/lib/request-guards.mjs";
import { canRequestReservationUpdate } from "../../src/lib/reservation-permissions.mjs";
import { createEphemeralRateLimiter } from "../../src/lib/ephemeral-rate-limit.mjs";

test("UUID validation accepts generated v4 keys and rejects malformed values", () => {
  assert.equal(isUuid("d9428888-122b-4c6d-a9f4-8f3c8b7e8a12"), true);
  assert.equal(isUuid("d9428888-122b-4c6d-09f4-8f3c8b7e8a12"), false);
  assert.equal(isUuid({}), false);
});

test("ISO date-time validation requires a real calendar date and explicit offset", () => {
  assert.equal(isIsoDateTime("2026-10-25T22:00:00+01:00"), true);
  assert.equal(isIsoDateTime("2026-10-25T21:00:00.123Z"), true);
  assert.equal(isIsoDateTime("2026-02-30T12:00:00Z"), false);
  assert.equal(isIsoDateTime("2026-10-25T24:00:00Z"), false);
  assert.equal(isIsoDateTime("2026-10-25T22:00:00"), false);
  assert.equal(isIsoDateTime("2026-10-25T22:00:00+14:30"), false);
});

test("JSON body reader accepts a bounded object and rejects wrong type, arrays, and oversized bodies", async () => {
  const valid = await readJsonBody(new Request("https://example.test/api", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: 7 }),
  }), 32);
  assert.deepEqual(valid, { data: { value: 7 } });

  const wrongType = await readJsonBody(new Request("https://example.test/api", { method: "POST", body: "{}" }), 32);
  assert.equal(wrongType.response.status, 415);

  const array = await readJsonBody(new Request("https://example.test/api", {
    method: "POST", headers: { "content-type": "application/json" }, body: "[]",
  }), 32);
  assert.equal(array.response.status, 400);

  const tooLarge = await readJsonBody(new Request("https://example.test/api", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: "x".repeat(100) }),
  }), 32);
  assert.equal(tooLarge.response.status, 413);
});

test("same-origin protection rejects cross-origin and missing-origin requests", () => {
  assert.equal(isSameOrigin(new Request("https://resort.test/api/admin", { headers: { origin: "https://resort.test" } })), true);
  assert.equal(isSameOrigin(new Request("https://resort.test/api/admin", { headers: { origin: "https://evil.test" } })), false);
  assert.equal(isSameOrigin(new Request("https://resort.test/api/admin")), false);
});

test("admin cookie is HttpOnly, scoped, SameSite strict, and Secure in production", () => {
  const original = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const cookie = adminSessionCookie("header.payload.signature", 7200);
    assert.match(cookie, /Path=\/api/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Max-Age=3600/);
    assert.match(cookie, /; Secure/);
    assert.equal(readAdminSession(new Request("https://resort.test/api/admin", { headers: { cookie } })), "header.payload.signature");
    assert.match(clearAdminSessionCookie(), /Max-Age=0/);
  } finally {
    if (original === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = original;
  }
});

test("error tags never expose exception messages or customer data", () => {
  assert.equal(safeErrorTag(new Error("customer phone 12345 and auth token secret")), "UNEXPECTED_ERROR");
  assert.equal(safeErrorTag(Object.assign(new Error("database details"), { code: "23P01" })), "23P01");
});

test("staff can process booking requests but cannot request administrator functions", () => {
  assert.equal(canRequestReservationUpdate("staff", undefined, "confirmed"), true);
  assert.equal(canRequestReservationUpdate("staff", undefined, "rejected"), true);
  assert.equal(canRequestReservationUpdate("staff", undefined, "cancelled"), true);
  assert.equal(canRequestReservationUpdate("staff", "reschedule", "confirmed"), false);
  assert.equal(canRequestReservationUpdate("staff", undefined, "paid"), false);
  assert.equal(canRequestReservationUpdate("visitor", undefined, "confirmed"), false);
  assert.equal(canRequestReservationUpdate("admin", "reschedule", "confirmed"), true);
});

test("development fallback rate limiter allows a bounded number of requests and resets its window", () => {
  const consume = createEphemeralRateLimiter();
  const input = { key: "admin-login|127.0.0.1", limit: 2, windowSeconds: 60, now: 10_000 };

  assert.equal(consume(input).allowed, true);
  assert.equal(consume(input).allowed, true);
  assert.deepEqual(consume(input), { allowed: false, retryAfterSeconds: 60 });
  assert.equal(consume({ ...input, now: 70_000 }).allowed, true);
});
