import assert from "node:assert/strict";
import { createServer } from "../admin-web/node_modules/vite/dist/node/index.js";
import { server } from "./server.mjs";
import { db } from "./context.mjs";

const web = await createServer({
  root: "admin-web",
  server: { host: "127.0.0.1", port: 5193, strictPort: true },
});
try {
  await web.listen();
  async function post(path, body = {}, token = "") {
    const res = await fetch("http://127.0.0.1:5193/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    });
    assert.equal(res.status, 200, path + " returned " + res.status);
    return res.json();
  }
  const auth = "identitytoolkit.googleapis.com/v1/accounts:";
  const s = (
    await post(auth + "signUp?key=demo", {
      email: "student@example.invalid",
      password: "demo-student",
      returnSecureToken: true,
    })
  ).idToken;
  const a = (
    await post(auth + "signInWithPassword?key=demo", {
      email: "a1@example.invalid",
      password: "demo-only-a1",
      returnSecureToken: true,
    })
  ).idToken;
  const api = "api/v1/";
  assert.equal((await post(api + "me", {}, s)).role, "STUDENT");
  const { requestId } = await post(
    api + "verification/submit",
    { method: "MANUAL_ID" },
    s,
  );
  assert.equal(
    (await post(api + "admin/queue", {}, a)).requests[0].id,
    requestId,
  );
  await post(
    api + "admin/verification/review",
    { requestId, decision: "APPROVE", reason: "Test" },
    a,
  );
  assert.equal((await post(api + "me", {}, s)).verificationStatus, "VERIFIED");
  console.log("PASS Vite proxy, registration, admin login, review and status");
} finally {
  await web.close();
  server.close();
  await db.terminate();
}
