export class RequestError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, message: string): never {
  throw new RequestError(status, message);
}
export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};
export function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: privateHeaders });
}
export function handle(handler: (r: Request) => Promise<Response>) {
  return async (r: Request) => {
    try {
      return await handler(r);
    } catch (err) {
      if (err instanceof RequestError)
        return json({ error: err.message }, err.status);
      const code =
        err && typeof err === "object" && "code" in err
          ? (err as { code?: unknown }).code
          : undefined;
      if (code === "P2002")
        return json({ error: "This record already exists." }, 409);
      if (code === "P2025")
        return json({ error: "Record unavailable." }, 404);
      if (code === "P2003" || code === "P2034")
        return json(
          { error: "Related data changed. Refresh and retry." },
          409,
        );
      console.error(
        JSON.stringify({
          event: "research_atlas_request_failed",
          error: err instanceof Error ? err.name : "UnknownError",
        }),
      );
      return json({ error: "The request could not be completed." }, 500);
    }
  };
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const target = new URL(req.url);
  // Next may normalize the route URL to localhost while the browser uses 127.0.0.1.
  const allowed = process.env.APP_ORIGIN
    ? new URL(process.env.APP_ORIGIN).origin
    : target.protocol + "//" + (req.headers.get("host") || target.host);
  if (
    (origin && origin !== allowed) ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    fail(403, "Cross-origin write denied.");
}
export type Fields = Record<string, unknown>;
export function object(value: unknown): Fields {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(400, "Expected an object.");
  return value as Fields;
}
export async function body(req: Request): Promise<Fields> {
  sameOrigin(req);
  if (
    !req.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    fail(415, "Send JSON with application/json.");
  const maxBytes = 4 * 1024 * 1024;
  if (Number(req.headers.get("content-length")) > maxBytes)
    fail(413, "Import exceeds 4 MiB. Split it into smaller batches.");
  if (!req.body) fail(400, "A JSON document is required.");
  const reader = req.body.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      fail(413, "Import exceeds 4 MiB.");
    }
    chunks.push(chunk.value);
  }
  try {
    return object(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch {
    fail(400, "Invalid JSON object.");
  }
}
export function str(value: unknown, label: string, limit = 500): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit)
    fail(400, "Invalid " + label + ".");
  return value.trim();
}
export function ids(value: unknown, label = "selection"): string[] {
  if (!Array.isArray(value) || value.length > 10000)
    fail(400, "Invalid " + label + ".");
  return [...new Set(value.map((v) => str(v, label, 180)))];
}
export function slugify(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}
