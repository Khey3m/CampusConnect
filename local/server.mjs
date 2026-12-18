import { createServer } from "node:http";
import { fixtures } from "./context.mjs";
import { accountAction, requireThat } from "./accounts.mjs";

import { places, seedPlaces } from "./directory.mjs";
import { published, seedNews } from "./news.mjs";
await fixtures();
await seedNews();
await seedPlaces();
export const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  try {
    requireThat(
      req.headers.host === "127.0.0.1:8787" &&
        req.method === "POST" &&
        req.headers["content-type"]?.startsWith("application/json") &&
        req.url.startsWith("/api/v1/"),
      400,
    );
    let data = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      data += chunk;
      requireThat(data.length <= 8192, 413);
    }
    const body = JSON.parse(data || "{}");
    const token = req.headers.authorization?.replace(/^Bearer /, "") || "";
    const result =
      req.url === "/api/v1/news"
        ? await published()
        : req.url === "/api/v1/places"
          ? await places()
          : await accountAction(token, req.url.slice("/api/v1/".length), body);
    res.end(JSON.stringify(result));
  } catch (error) {
    res.statusCode = error.status || 400;
    res.end(JSON.stringify({ error: "Request denied" }));
  }
}).listen(8787, "127.0.0.1", () =>
  console.log("Synthetic API ready at http://127.0.0.1:8787"),
);
