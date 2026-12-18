import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
import { build } from "../admin-web/node_modules/vite/dist/node/index.js";
process.env.VITE_HOSTED = "1";
for (const dir of ["api", "lib", "public", "campus-data", ".vercel"])
  mkdirSync(".hosted/" + dir, { recursive: true });
for (const name of [
  "accounts",
  "directory",
  "posts",
  "claims",
  "management",
  "news",
])
  copyFileSync("local/" + name + ".mjs", ".hosted/lib/" + name + ".mjs");
copyFileSync("hosted/context.mjs", ".hosted/lib/context.mjs");
copyFileSync("hosted/gateway.mjs", ".hosted/api/gateway.mjs");
copyFileSync("campus-data/places.json", ".hosted/campus-data/places.json");
copyFileSync(".vercel/project.json", ".hosted/.vercel/project.json");
writeFileSync(
  ".hosted/package.json",
  JSON.stringify({
    private: true,
    type: "module",
    dependencies: {
      "@vercel/blob": JSON.parse(readFileSync("package.json")).dependencies[
        "@vercel/blob"
      ],
    },
  }),
);
writeFileSync(
  ".hosted/vercel.json",
  JSON.stringify({
    outputDirectory: "public",
    functions: {
      "api/gateway.mjs": { includeFiles: "campus-data/places.json" },
    },
    regions: ["sin1"],
    headers: [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'",
          },
        ],
      },
    ],
  }),
);
await build({
  root: "admin-web",
  build: { outDir: "../.hosted/public", emptyOutDir: true },
});
