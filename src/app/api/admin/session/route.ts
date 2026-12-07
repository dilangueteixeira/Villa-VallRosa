import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  return Response.json({ email: admin.email, role: admin.role, authBypassed: admin.authBypassed === true, canWrite: admin.canWrite !== false }, { headers: { "Cache-Control": "no-store, private" } });
}
