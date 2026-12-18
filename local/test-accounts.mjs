import assert from "node:assert/strict";
import { fixtures, authUrl, db } from "./context.mjs";
import { accountAction as call } from "./accounts.mjs";

const users = await fixtures();
const token = {};
for (const [id, credentials] of Object.entries(users)) {
  const res = await fetch(authUrl + "signInWithPassword?key=demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...credentials, returnSecureToken: true }),
  });
  assert.equal(res.status, 200);
  token[id] = (await res.json()).idToken;
}
const u = token.u1,
  admin = token.a1;
const deny = async (promise, status = 403) =>
  assert.rejects(promise, (e) => e.status === status);
await deny(call("", "me"), 401);
await deny(call(token.s4, "me"));
await deny(call(u, "profile", { role: "ADMIN" }), 400);
await deny(call(u, "verification/submit", { method: "EMAIL" }));
await deny(call(u, "community"));
for (const id of ["s1", "o1", "o2"]) {
  assert.ok((await call(token[id], "community")).access);
  await deny(call(token[id], "admin/queue"));
}
const submit = () => call(u, "verification/submit", { method: "MANUAL_ID" });
const review = (requestId, decision) =>
  call(admin, "admin/verification/review", {
    requestId,
    decision,
    reason: "Synthetic check",
  });
const first = await submit();
await deny(submit(), 409);
await deny(
  call(u, "admin/verification/review", {
    requestId: first.requestId,
    decision: "APPROVE",
  }),
);
assert.equal((await call(admin, "admin/queue")).requests.length, 1);
await review(first.requestId, "REJECT");
assert.equal((await call(u, "me")).verificationStatus, "REJECTED");
const next = await submit();
const race = await Promise.allSettled([
  review(next.requestId, "APPROVE"),
  review(next.requestId, "APPROVE"),
]);
assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
assert.ok((await call(u, "community")).access);
assert.equal(
  (
    await db
      .collection("auditLogs")
      .where("action", "==", "admin/verification/review")
      .get()
  ).size,
  2,
);
await call(u, "account/delete-request", { confirm: true });
await deny(call(u, "community"));
console.log(
  "PASS account matrix, verification, competing decisions, audit and deactivation",
);
const { places, seedPlaces } = await import("./directory.mjs");
await seedPlaces();
const archive = (p) => call(admin, "admin/place", { ...p, isPublished: false });
const rows = (await places()).places;
assert.equal(rows.length, 18);
const b = rows.find((p) => p.id === "b0");
await deny(archive(b), 409);
await deny(call(token.s1, "admin/places"));
for (const p of rows.filter((p) => p.parent === b.id)) await archive(p);
await archive(b);
assert.equal((await places()).places.length, 15);
await deny(
  call(
    admin,
    "admin/place",
    rows.find((p) => p.parent === b.id),
  ),
  409,
);
console.log("PASS public places and dependent publication");
const input = {
  type: "FOUND",
  title: "Blue keys",
  category: "Keys",
  incidentDate: "2025-04-10",
  locationLabel: "Orchid Hall",
  description: "Key ring",
  privateDetails: "Synthetic engraving",
};
const owner = token.s1,
  other = token.s2;
await deny(
  call(owner, "posts/save", { ...input, incidentDate: "2025-02-31" }),
  400,
);
const { postId } = await call(owner, "posts/save", input);
await deny(call(other, "posts/submit", { postId }));
await call(owner, "posts/submit", { postId });
assert.equal((await call(other, "posts/feed")).items.length, 0);
await deny(call(owner, "admin/posts/queue"));
const reviewPost = (decision) =>
  call(admin, "admin/posts/review", {
    postId,
    decision,
    reason: "Demo review",
  });
await reviewPost("REJECT");
await call(owner, "posts/save", { ...input, postId });
await call(owner, "posts/submit", { postId });
await reviewPost("APPROVE");
const feed = (await call(other, "posts/feed", { type: "FOUND" })).items;
assert.equal(feed.length, 1);
assert.ok(
  !("privateDetails" in feed[0]) &&
    !("reason" in feed[0]) &&
    !("authorId" in feed[0]),
);
assert.equal(
  (await call(other, "posts/feed", { type: "LOST" })).items.length,
  0,
);
console.log(
  "PASS moderation, ownership, resubmission, feed projection and filters",
);
const claim = (t) =>
  call(t, "claims/create", { postId, ownershipEvidence: "Demo mark" });
await deny(claim(owner));
const c1 = await claim(other),
  c2 = await claim(token.s3);
await deny(call(admin, "messages/list", c1));
await deny(call(token.s3, "messages/list", c1));
const message = {
  ...c1,
  content: "Meet at the demo counter",
  clientMessageId: "m1",
};
await call(other, "messages/send", message);
await call(other, "messages/send", message);
assert.equal((await call(owner, "messages/list", c1)).items.length, 1);
await call(owner, "reports/submit", { ...c1, messageId: "m1", reason: "Test" });
const decisions = await Promise.allSettled(
  [c1, c2].map((c) => call(owner, "claims/accept", c)),
);
assert.equal(decisions.filter((r) => r.status === "fulfilled").length, 1);
const winner = decisions[0].status === "fulfilled" ? c1 : c2;
const winnerToken = winner === c1 ? other : token.s3;
const complete = (t) =>
  call(t, "claims/complete", { ...winner, confirmReturned: true });
await complete(owner);
await complete(owner);
const state = async () =>
  (await db.doc("lostFoundPosts/" + postId).get()).data().status;
assert.equal(await state(), "CLAIM_IN_PROGRESS");
await complete(winnerToken);
await complete(winnerToken);
assert.equal(await state(), "RESOLVED");
await deny(
  call(owner, "messages/send", {
    ...winner,
    clientMessageId: "m2",
    content: "late",
  }),
);
console.log(
  "PASS claim race, private messages, reports, idempotent handover and closure",
);
const { seedNews, published } = await import("./news.mjs");
await seedNews();
const entry = {
  title: "Demo concert",
  content: "At Orchid Hall",
  organizationId: "orgA",
};
const save = (t, body) => call(t, "announcements/save", body);
await deny(save(token.o2, entry));
await deny(save(token.o1, { ...entry, organizationId: "" }));
const draft = await save(token.o1, entry);
assert.equal((await published()).items.length, 1);
await call(token.o1, "announcements/publish", draft);
assert.equal((await published()).items.length, 2);
assert.ok(!(await published()).items.some((p) => "authorId" in p));
await call(token.o1, "announcements/archive", draft);
assert.equal((await published()).items.length, 1);
const second = await save(token.o1, entry);
await call(admin, "admin/organizations/membership", {
  userId: "o1",
  organizationId: "orgA",
  decision: "REVOKE",
  reason: "End term",
});
await deny(call(token.o1, "announcements/publish", second));
await call(owner, "organizations/apply", {
  name: "Demo club",
  reason: "Sample",
});
const group = await call(admin, "admin/organizations/review", {
  userId: "s1",
  decision: "APPROVE",
  reason: "Demo",
});
await deny(save(owner, entry));
await save(owner, { ...entry, ...group });
const note = (await call(owner, "notifications/list")).items[0];
await call(owner, "notifications/read", { id: note.id });
assert.equal((await call(owner, "notifications/list")).items[0].read, true);
console.log(
  "PASS organization approval, scoped publishing, archive, revocation and inbox",
);
for (const path of [
  "admin/users",
  "admin/reports",
  "admin/audit",
  "admin/overview",
])
  await deny(call(owner, path));
assert.equal((await call(admin, "admin/overview")).Reports, 1);
const report = (await call(admin, "admin/reports")).items[0];
assert.equal(report.evidence, message.content);
assert.ok(!report.conversationId);
await call(admin, "admin/reports/resolve", {
  id: report.id,
  status: "RESOLVED",
  reason: "Reviewed",
});
assert.equal((await call(admin, "admin/overview")).Reports, 0);
const page = await call(admin, "admin/users");
assert.equal(page.items.length, 8);
const nextPage = await call(admin, "admin/users", { cursor: page.cursor });
assert.equal(nextPage.cursor, "");
assert.deepEqual(
  [...page.items, ...nextPage.items].map((x) => x.uid).sort(),
  (await db.collection("users").get()).docs.map((d) => d.id).sort(),
);
const status = (uid, status) =>
  call(admin, "admin/users/status", { uid, status, reason: "Test" });
await deny(status("a2", "SUSPENDED"));
await status("s1", "SUSPENDED");
await deny(call(owner, "posts/feed"));
await status("s1", "ACTIVE");
await call(owner, "posts/feed");
assert.ok(
  (await call(admin, "admin/audit")).items.some(
    (d) => d.action === "admin/users/status",
  ),
);
console.log(
  "PASS report scope, account controls, paged users, counts and audit",
);
const before = (await published()).items.length;
await db
  .doc("announcements/expired")
  .set({
    title: "Old",
    content: "Old",
    publisher: "Demo",
    status: "PUBLISHED",
    expiresAt: new Date(1),
    publishedAt: new Date(0),
  });
assert.equal((await published()).items.length, before);
const limits = { ...input, title: "Demo limit" };
for (let i = 0; i < 10; i++) await call(token.o2, "posts/save", limits);
await deny(call(token.o2, "posts/save", limits), 429);
await deny(call(token.o2, "posts/save", { ...input, authorId: "a1" }), 400);
await deny(call(token.s4, "notifications/list"));
await deny(
  call(admin, "admin/users/status", {
    uid: "s1",
    status: "DEACTIVATED",
    reason: "Test",
  }),
  400,
);
console.log("PASS expiry, post rate cap, protected fields and disabled access");
await db.terminate();
