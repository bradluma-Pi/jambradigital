// Private drop-off for JamBra's own image transfers. Locked by DROP_KEY; not linked from the site.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const key = Netlify.env.get("DROP_KEY");
  const url = new URL(req.url);
  const given = req.headers.get("x-drop-key") || url.searchParams.get("k");
  if (!key || given !== key) return new Response("Not found", { status: 404 });
  const store = getStore("drop");
  const name = (url.searchParams.get("name") || "").replace(/[^\w.\-]/g, "").slice(0, 80);

  if (req.method === "POST") {
    if (!name) return new Response("name required", { status: 400 });
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 5.5e6) return new Response("too large", { status: 413 });
    await store.set(name, buf);
    return Response.json({ ok: true, name, bytes: buf.byteLength });
  }
  if (req.method === "DELETE") {
    if (!name) return new Response("name required", { status: 400 });
    await store.delete(name);
    return Response.json({ ok: true, deleted: name });
  }
  if (name) {
    const b = await store.get(name, { type: "arrayBuffer" });
    if (!b) return new Response("missing", { status: 404 });
    return new Response(b, { headers: { "content-type": "application/octet-stream", "cache-control": "no-store" } });
  }
  const { blobs } = await store.list();
  return Response.json(blobs.map((b) => b.key), { headers: { "cache-control": "no-store" } });
};

export const config = { path: "/api/drop" };
