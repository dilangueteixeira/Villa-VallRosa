export async function readJsonBody(request, maxBytes) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return { response: Response.json({ error: "Content-Type must be application/json" }, { status: 415 }) };
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > maxBytes) {
    return { response: Response.json({ error: "Request body is too large" }, { status: 413 }) };
  }
  if (!request.body || !Number.isInteger(maxBytes) || maxBytes < 1) {
    return { response: Response.json({ error: "Invalid request" }, { status: 400 }) };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { response: Response.json({ error: "Request body is too large" }, { status: 413 }) };
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid JSON object");
    return { data: parsed };
  } catch {
    return { response: Response.json({ error: "Invalid request" }, { status: 400 }) };
  } finally {
    reader.releaseLock();
  }
}

export function isUuid(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function isIsoDateTime(value) {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|([+-])(\d{2}):(\d{2}))$/i.exec(value);
  if (!match) return false;
  const [, year, month, day, hour, minute, second, zone, , offsetHour, offsetMinute] = match;
  const y = Number(year); const m = Number(month); const d = Number(day);
  const h = Number(hour); const min = Number(minute); const sec = Number(second);
  const maxDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (m < 1 || m > 12 || d < 1 || d > maxDay || h > 23 || min > 59 || sec > 59) return false;
  if (zone.toUpperCase() !== "Z") {
    const oh = Number(offsetHour); const om = Number(offsetMinute);
    if (oh > 14 || om > 59 || (oh === 14 && om !== 0)) return false;
  }
  return !Number.isNaN(Date.parse(value));
}

export function isSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; }
  catch { return false; }
}

export function adminSessionCookie(token, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const safeAge = Number.isFinite(maxAge) ? Math.max(1, Math.min(Math.floor(maxAge), 3600)) : 1;
  return `villa_admin_session=${token}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${safeAge}${secure}`;
}

export function readAdminSession(request) {
  const cookie = request.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "villa_admin_session") {
      const token = rest.join("=");
      return token.length <= 8192 && /^[A-Za-z0-9._~-]+$/.test(token) ? token : null;
    }
  }
  return null;
}

export function clearAdminSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `villa_admin_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0${secure}`;
}

export function privateJson(body, init = {}) {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store, private");
  return Response.json(body, { ...init, headers });
}

export function safeErrorTag(error) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string" && /^[A-Z0-9_]{1,24}$/.test(error.code)) {
    return error.code;
  }
  if (error instanceof Error && ["AbortError", "TimeoutError", "TypeError"].includes(error.name)) return error.name.toUpperCase();
  return "UNEXPECTED_ERROR";
}
