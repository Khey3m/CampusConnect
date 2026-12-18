import { db } from "./context.mjs";
import { requireThat as check } from "./accounts.mjs";
import { validId, text } from "./posts.mjs";
import { notify } from "./claims.mjs";

export async function manage(tx, actor, action, b, audit) {
  check(actor.role === "ADMIN" && actor.accountStatus === "ACTIVE");
  const read = async (name, key, value) =>
    (await tx.get(db.collection(name).where(key, "==", value))).size;
  if (action === "admin/overview") {
    return {
      Verification: await read("verificationRequests", "status", "PENDING"),
      Listings: await read("lostFoundPosts", "status", "PENDING_REVIEW"),
      Clubs: await read("organizationApplications", "status", "PENDING"),
      Reports: await read("reports", "status", "OPEN"),
    };
  }
  if (action === "admin/users") {
    let q = db.collection("users").orderBy("__name__");
    if (b.cursor) {
      check(validId(b.cursor), 400);
      q = q.startAfter(b.cursor);
    }
    const data = await tx.get(q.limit(9));
    const items = data.docs.slice(0, 8).map((d) => {
      const { uid, displayName, role, verificationStatus, accountStatus } =
        d.data();
      return { uid, displayName, role, verificationStatus, accountStatus };
    });
    return { items, cursor: data.size > 8 ? items.at(-1).uid : "" };
  }
  if (action === "admin/users/status") {
    check(
      validId(b.uid) &&
        ["ACTIVE", "SUSPENDED"].includes(b.status) &&
        text(b.reason, 160),
      400,
    );
    const ref = db.doc("users/" + b.uid);
    const target = (await tx.get(ref)).data();
    check(
      target?.role === "STUDENT" &&
        target.accountStatus ===
          (b.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"),
    );
    tx.update(ref, { accountStatus: b.status, updatedAt: new Date() });
    tx.create(db.collection("moderationActions").doc(), {
      actorId: actor.uid,
      targetId: b.uid,
      targetType: "USER",
      action: b.status,
      reason: b.reason,
      createdAt: new Date(),
    });
    audit(ref.path);
    return { ok: true };
  }
  if (action === "admin/audit") {
    const rows = await tx.get(
      db.collection("auditLogs").orderBy("createdAt", "desc").limit(40),
    );
    return {
      items: rows.docs.map((d) => ({
        ...d.data(),
        id: d.id,
        date: d.data().createdAt.toDate().toISOString(),
      })),
    };
  }
  if (action === "admin/reports") {
    const rows = await tx.get(
      db.collection("reports").where("status", "==", "OPEN").limit(30),
    );
    return {
      items: rows.docs.map((d) => ({
        id: d.id,
        reason: d.data().reason,
        subject: d.data().subject,
        evidence: d.data().evidence,
      })),
    };
  }
  if (action === "admin/reports/resolve") {
    check(
      validId(b.id) &&
        ["RESOLVED", "DISMISSED"].includes(b.status) &&
        text(b.reason, 200),
      400,
    );
    const ref = db.doc("reports/" + b.id);
    const report = (await tx.get(ref)).data();
    check(report?.status === "OPEN", 409);
    tx.update(ref, {
      status: b.status,
      reviewedBy: actor.uid,
      reviewedAt: new Date(),
      disposition: b.reason,
    });
    notify(tx, report.reporterId, "Report reviewed", ref.id);
    audit(ref.path);
    return { ok: true };
  }
  check(false, 404);
}
