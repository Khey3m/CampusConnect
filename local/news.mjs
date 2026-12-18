import { db } from "./context.mjs";
import { requireThat as check } from "./accounts.mjs";
import { text, validId } from "./posts.mjs";
import { notify } from "./claims.mjs";

const news = db.collection("announcements");
const orgs = db.collection("organizations");
const applications = db.collection("organizationApplications");
const members = db.collection("organizationMemberships");
export async function seedNews() {
  await orgs.doc("orgA").create({ name: "Demo Arts Club", status: "ACTIVE" });
  await news
    .doc("welcome")
    .create({
      title: "Welcome to the demo",
      content: "Find a fictional classroom using the Map tab.",
      publisher: "CampusConnect demo",
      status: "PUBLISHED",
      publishedAt: new Date(),
      authorId: "a1",
      organizationId: "",
    });
}
export async function published() {
  const result = await news
    .where("status", "==", "PUBLISHED")
    .orderBy("publishedAt", "desc")
    .get();
  return {
    items: result.docs
      .map((d) => d.data())
      .filter((p) => !p.expiresAt || p.expiresAt.toMillis() > Date.now())
      .slice(0, 50)
      .map(({ title, content, publisher, publishedAt }) => ({
        title,
        content,
        publisher,
        date: publishedAt.toDate().toISOString(),
      })),
  };
}
export async function organization(tx, user, action, b, audit) {
  const uid = user.uid,
    admin = user.role === "ADMIN",
    now = new Date();
  const inbox = db.collection("users/" + uid + "/notifications");
  if (action === "notifications/list") {
    const data = await tx.get(inbox.orderBy("createdAt", "desc").limit(40));
    return {
      items: data.docs.map((d) => ({
        id: d.id,
        title: d.data().title,
        read: !!d.data().readAt,
      })),
    };
  }
  if (action === "notifications/read") {
    check(validId(b.id), 400);
    tx.update(inbox.doc(b.id), { readAt: now });
    return { ok: true };
  }
  check(admin || user.verificationStatus === "VERIFIED");
  if (action.startsWith("admin/")) check(admin);
  if (action === "organizations/apply") {
    check(!admin && text(b.name, 80) && text(b.reason, 200), 400);
    const ref = applications.doc(uid);
    check((await tx.get(ref)).data()?.status !== "PENDING", 409);
    tx.set(ref, {
      name: b.name,
      reason: b.reason,
      userId: uid,
      status: "PENDING",
      createdAt: now,
    });
    return { ok: true };
  }
  if (action === "admin/organizations/list") {
    const pending = await tx.get(
      applications.where("status", "==", "PENDING").limit(30),
    );
    const memberships = await tx.get(members.limit(50));
    const orgList = await tx.get(orgs.limit(50));
    return {
      items: pending.docs.map((d) => d.data()),
      members: memberships.docs.map((d) => d.data()),
      orgs: orgList.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  }
  if (action === "admin/organizations/create") {
    check(text(b.name, 80), 400);
    const ref = orgs.doc();
    tx.create(ref, { name: b.name, status: "ACTIVE", createdAt: now });
    audit(ref.path);
    return { id: ref.id };
  }
  if (
    action === "admin/organizations/review" ||
    action === "admin/organizations/membership"
  ) {
    check(validId(b.userId) && text(b.reason, 160), 400);
    const target = (await tx.get(db.doc("users/" + b.userId))).data();
    const review = action.endsWith("review");
    const app = applications.doc(b.userId);
    const data = review ? (await tx.get(app)).data() : null;
    if (review)
      check(
        data?.status === "PENDING" &&
          ["APPROVE", "REJECT"].includes(b.decision),
        409,
      );
    else
      check(
        validId(b.organizationId) && ["ASSIGN", "REVOKE"].includes(b.decision),
        400,
      );
    const org = review ? orgs.doc() : orgs.doc(b.organizationId);
    const ref = members.doc(b.userId + "_" + org.id);
    if (!review) check((await tx.get(org)).data()?.status === "ACTIVE");
    if (b.decision === "REVOKE") check((await tx.get(ref)).exists, 404);
    else if (b.decision !== "REJECT")
      check(
        target?.role === "STUDENT" &&
          target.accountStatus === "ACTIVE" &&
          target.verificationStatus === "VERIFIED",
      );
    if (review)
      tx.update(app, {
        status: b.decision === "APPROVE" ? "APPROVED" : "REJECTED",
        reviewedBy: uid,
        reason: b.reason,
      });
    if (b.decision !== "REJECT") {
      if (review)
        tx.create(org, { name: data.name, status: "ACTIVE", createdAt: now });
      tx.set(ref, {
        userId: b.userId,
        organizationId: org.id,
        role: "OFFICER",
        status: b.decision === "REVOKE" ? "REVOKED" : "ACTIVE",
        assignedBy: uid,
      });
    }
    audit(review ? app.path : ref.path);
    notify(tx, b.userId, "Organization access updated", org.id);
    return { organizationId: org.id };
  }
  if (action === "announcements/mine") {
    const list = await tx.get(news.where("authorId", "==", uid).limit(50));
    const memberships = await tx.get(
      members.where("userId", "==", uid).where("status", "==", "ACTIVE"),
    );
    const groups = [];
    for (const item of memberships.docs) {
      const id = item.data().organizationId;
      const org = (await tx.get(orgs.doc(id))).data();
      if (org?.status === "ACTIVE") groups.push({ id, name: org.name });
    }
    return { items: list.docs.map((d) => ({ id: d.id, ...d.data() })), groups };
  }
  check(
    [
      "announcements/save",
      "announcements/publish",
      "announcements/archive",
    ].includes(action),
    404,
  );
  if (b.id !== undefined) check(validId(b.id), 400);
  const ref = b.id ? news.doc(b.id) : news.doc();
  const prior = b.id ? (await tx.get(ref)).data() : null;
  if (b.id) check(prior && (admin || prior.authorId === uid));
  const orgId = prior?.organizationId ?? b.organizationId ?? "";
  let publisher = "CampusConnect demo";
  if (orgId) {
    check(validId(orgId), 400);
    const group = (await tx.get(orgs.doc(orgId))).data();
    check(group?.status === "ACTIVE");
    if (!admin)
      check(
        (await tx.get(members.doc(uid + "_" + orgId))).data()?.status ===
          "ACTIVE",
      );
    publisher = group.name;
  } else check(admin);
  if (action === "announcements/save") {
    check(text(b.title, 100) && text(b.content, 1200), 400);
    const expiresAt = b.expiresAt ? new Date(b.expiresAt) : null;
    check(!expiresAt || expiresAt > now, 400);
    tx.set(ref, {
      authorId: prior?.authorId ?? uid,
      organizationId: orgId,
      publisher,
      title: b.title,
      content: b.content,
      expiresAt,
      status: "DRAFT",
      updatedAt: now,
    });
  } else if (action === "announcements/publish") {
    check(
      prior?.status === "DRAFT" &&
        (!prior.expiresAt || prior.expiresAt.toMillis() > Date.now()),
      409,
    );
    const users = await tx.get(
      db.collection("users").where("accountStatus", "==", "ACTIVE").limit(50),
    );
    tx.update(ref, { status: "PUBLISHED", publishedAt: now });
    users.docs.forEach((d) => notify(tx, d.id, "New announcement", ref.id));
  } else {
    check(prior?.status === "PUBLISHED", 409);
    tx.update(ref, { status: "ARCHIVED" });
  }
  audit(ref.path);
  return { id: ref.id };
}
