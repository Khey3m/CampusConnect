import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export const projectId = "demo-campusconnect";
export const authHost = "127.0.0.1:9099";
export const dbHost = "127.0.0.1:18080";
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, authHost);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, dbHost);
initializeApp({ projectId });
export const auth = getAuth();
export const db = getFirestore();
export const authUrl =
  "http://" + authHost + "/identitytoolkit.googleapis.com/v1/accounts:";

export async function fixtures() {
  const users = {};
  for (const id of ["u1", "s1", "s2", "s3", "s4", "o1", "o2", "a1", "a2"]) {
    const email = id + "@example.invalid";
    const password = "demo-only-" + id;
    await auth.createUser({
      uid: id,
      email,
      password,
      emailVerified: id !== "u1",
    });
    await db.doc("users/" + id).create({
      uid: id,
      email,
      displayName: "Demo " + id.toUpperCase(),
      role: id.startsWith("a") ? "ADMIN" : "STUDENT",
      verificationStatus: id === "u1" ? "UNVERIFIED" : "VERIFIED",
      accountStatus: id === "s4" ? "SUSPENDED" : "ACTIVE",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    if (id.startsWith("o"))
      await db.doc("organizationMemberships/" + id + "_orgA").create({
        userId: id,
        organizationId: "orgA",
        role: "OFFICER",
        status: id === "o1" ? "ACTIVE" : "REVOKED",
      });
    users[id] = { email, password };
  }
  return users;
}
