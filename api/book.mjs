import { createHmac, timingSafeEqual } from "node:crypto";
const { SIAHEH_PASSWORD: p, SESSION_SECRET: k } = process.env;
const sign = (x) => createHmac("sha256", k).update(x).digest("hex");
const equal = (a, b) =>
  timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
export default async function handler(req, res) {
  const send = (s, x) => {
    res.statusCode = s;
    res.end(JSON.stringify(x));
  };
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (!p || !k) return send(503, {});
  if (req.headers["x-siaheh"] !== "1") return send(403, {});
  const body = req.body || {};
  const cookie = (v, t) =>
    res.setHeader(
      "Set-Cookie",
      "sid=" + v + "; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=" + t,
    );
  if (req.method === "POST") {
    if (body.logout) {
      cookie("", 0);
      return send(200, {});
    }
    if (typeof body.password !== "string" || !equal(body.password, p))
      return send(401, {});
    const exp = String(Date.now() + 90 * 86400000);
    cookie(exp + "." + sign(exp + p), 7776000);
    return send(200, {});
  }
  const [e, h] = (
    req.headers.cookie?.match(/(?:^|; *)sid=([^;]+)/)?.[1] || ""
  ).split(".");
  if (!(Number(e) > Date.now()) || !h || !equal(h, sign(e + p)))
    return send(401, {});
  if (!["GET", "PUT"].includes(req.method)) return send(405, {});
  try {
    return send(200, await store(req.method, body, blob));
  } catch (err) {
    if (
      err instanceof blob.BlobPreconditionFailedError ||
      /already exists/i.test(err.message)
    )
      return send(409, {});
    return send(err.status || 502, {});
  }
}
import * as blob from "@vercel/blob";
export async function store(method, body, storage) {
  const file = "siaheh/workspace.json";
  if (method === "GET") {
    const r = await storage.get(file, { access: "private", useCache: false });
    if (!r) return { rev: 0, data: null };
    const data = await new Response(r.stream).json();
    return { rev: r.blob.etag, data };
  }
  const { rev, data } = body;
  if (
    (!data?.projects?.length && typeof data?.gz !== "string") ||
    !(rev === 0 || (typeof rev === "string" && rev.length && rev !== "*"))
  )
    throw Object.assign(Error(), { status: 400 });
  const content = JSON.stringify(data);
  if (Buffer.byteLength(content) > 3200000)
    throw Object.assign(Error(), { status: 413 });
  const saved = await storage.put(file, content, {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    ...(rev === 0
      ? { allowOverwrite: false }
      : { allowOverwrite: true, ifMatch: rev }),
  });
  return { rev: saved.etag };
}
