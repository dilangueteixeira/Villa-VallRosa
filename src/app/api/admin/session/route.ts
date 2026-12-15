import { requireReservationStaff } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireReservationStaff(request);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  return Response.json({ email: user.email, role: user.role, authBypassed: user.authBypassed === true, canWrite: user.canWrite !== false }, { headers: { "Cache-Control": "no-store, private" } });
}
