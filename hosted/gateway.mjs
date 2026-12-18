import { accountAction } from "../lib/accounts.mjs";
import { run, login } from "../lib/context.mjs";
import { places, seedPlaces } from "../lib/directory.mjs";
import { published, seedNews } from "../lib/news.mjs";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).json({ error: "POST JSON required" });
  try {
    const { action, body = {} } = req.body;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof action !== "string" ||
      JSON.stringify(req.body).length > 8192
    )
      return res.status(400).json({ error: "Invalid body" });
    if (action === "login") return res.json(login(body));
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] || "";
    if (!token && !["news", "places"].includes(action))
      return res.status(401).json({ error: "Sign in" });
    if (action === "account/delete-request")
      return res.status(403).json({ error: "Demo accounts are fixed" });
    const result = await run(
      async () => {
        await seedPlaces();
        await seedNews();
      },
      () =>
        action === "places"
          ? places()
          : action === "news"
            ? published()
            : accountAction(token, action, body),
    );
    return res.status(200).json(result);
  } catch (e) {
    const status = [400, 401, 403, 404, 409, 429, 507].includes(e.status)
      ? e.status
      : e.constructor?.name === "BlobPreconditionFailedError"
        ? 409
        : 503;
    if (status === 503)
      console.error("Demo service unavailable", e.constructor?.name);
    return res.status(status).json({ error: "Unavailable" });
  }
}
