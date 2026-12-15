import { checkBotId } from "botid/server";

export async function botProtectionResponse(): Promise<Response | null> {
  try {
    const result = await checkBotId();
    if (!result.isBot) return null;

    return Response.json(
      { error: "Pedido bloqueado pela proteção contra bots." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // Keep protected operations unavailable if BotID cannot verify the request.
    return Response.json(
      { error: "A proteção contra bots está temporariamente indisponível." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
