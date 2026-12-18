import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { GeoPoint, FieldValue } from "firebase-admin/firestore";
import { auth, db, projectId, authHost, dbHost } from "./context.mjs";
const building = db.doc("buildings/demo-hall");

async function account(role, accountStatus = "ACTIVE") {
  const response = await fetch(
    "http://" +
      authHost +
      "/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: randomUUID() + "@example.invalid",
        password: randomUUID(),
        returnSecureToken: true,
      }),
    },
  );
  assert.equal(response.status, 200);
  const { localId, idToken } = await response.json();
  await db.doc("users/" + localId).set({ uid: localId, role, accountStatus });
  return idToken;
}

// Local prototype limited to one synthetic building without dependents.
async function publish(token, visible) {
  const { uid } = await auth.verifyIdToken(token);
  const audit = db.collection("auditLogs").doc();
  await db.runTransaction(async (tx) => {
    const actor = (await tx.get(db.doc("users/" + uid))).data();
    if (actor?.role !== "ADMIN" || actor.accountStatus !== "ACTIVE")
      throw Error("Forbidden");
    const record = (await tx.get(building)).data();
    if (
      visible &&
      (!record.source?.trim() ||
        !record.lastVerifiedAt ||
        !(record.location instanceof GeoPoint))
    ) {
      throw Error("Missing provenance or location");
    }
    tx.update(building, { isPublished: visible });
    tx.create(audit, {
      actorId: uid,
      action: visible ? "PUBLISH" : "UNPUBLISH",
      resourcePath: building.path,
      requestId: audit.id,
      result: "SUCCESS",
      createdAt: FieldValue.serverTimestamp(),
    });
  });
}

async function client(path, status, token, body) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(
    "http://" +
      dbHost +
      "/v1/projects/" +
      projectId +
      "/databases/(default)/documents/" +
      path,
    { headers, method: body ? "PATCH" : "GET", body: JSON.stringify(body) },
  );
  assert.equal(response.status, status, path + " returned " + response.status);
  return response.json();
}

const admin = await account("ADMIN");
const student = await account("STUDENT");
const suspended = await account("ADMIN", "SUSPENDED");
await building.set({
  name: "Demo Hall",
  searchName: "demo hall",
  code: "DEMO",
  category: "Demo",
  description: "Fictional building",
  location: new GeoPoint(0, 0),
  lastVerifiedAt: new Date(),
  isPublished: false,
});
await client(building.path, 403);
await client(building.path, 403, student);
await client(building.path, 403, admin, {
  fields: { isPublished: { booleanValue: true } },
});
await assert.rejects(publish(student, true), /Forbidden/);
await assert.rejects(publish(suspended, true), /Forbidden/);
await assert.rejects(publish(admin, true), /Missing provenance/);
assert.equal((await db.collection("auditLogs").get()).size, 0);
console.log(
  "PASS draft privacy, direct write denial, role, status and provenance checks",
);
await building.update({ source: "Synthetic fixture" });
await publish(admin, true);
assert.equal(
  (await client(building.path, 200)).fields.name.stringValue,
  "Demo Hall",
);
await publish(admin, false);
await client(building.path, 403);
await client("auditLogs", 403, student);
const logs = await db.collection("auditLogs").get();
assert.deepEqual(logs.docs.map((d) => d.data().action).sort(), [
  "PUBLISH",
  "UNPUBLISH",
]);
console.log("PASS guest access follows publication, both changes audited");
await db.terminate();
