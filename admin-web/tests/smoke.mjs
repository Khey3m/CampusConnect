import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import assert from "node:assert/strict";

test("anonymous admin route renders only the access screen", async () => {
  const server = await createServer({
    cacheDir: "node_modules/.vite-smoke",
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
  });
  try {
    const { App } = await server.ssrLoadModule("/src/main.tsx");
    const html = renderToStaticMarkup(createElement(App));
    assert.match(html, /Sign in/);
    assert.doesNotMatch(html, /Sign out|Approve|Reject/);
  } finally {
    await server.close();
  }
});
