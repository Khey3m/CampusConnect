import { manage } from "./management.mjs";
import { organization } from "./news.mjs";
import { claims } from "./claims.mjs";
import { posts } from "./posts.mjs";
import { places } from "./directory.mjs";
import { auth, db } from "./context.mjs";

export function requireThat(ok, status = 403) {
  if (!ok) throw Object.assign(new Error("Request denied"), { status });
}

export async function accountAction(token, action, body = {}) {
  const identity = await auth.verifyIdToken(token).catch(() => null);
  requireThat(identity && identity.email?.endsWith("@example.invalid"), 401);
  const uid = identity.uid;
  const ref = db.doc("users/" + uid);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const now = new Date();
    const user = snap.data() ?? {
      uid,
      email: identity.email,
      displayName: "Demo student",
      role: "STUDENT",
      accountStatus: "ACTIVE",
      verificationStatus: "UNVERIFIED",
      createdAt: now,
      updatedAt: now,
    };
    requireThat(user.accountStatus === "ACTIVE");
    if (action === "me") {
      if (!snap.exists) tx.create(ref, user);
      return user;
    }
    requireThat(snap.exists);
    function audit(path) {
      const log = db.collection("auditLogs").doc();
      tx.create(log, {
        actorId: uid,
        action,
        resourcePath: path,
        requestId: log.id,
        result: "SUCCESS",
        createdAt: now,
      });
    }
    if (/^(admin\/)?posts\//.test(action))
      return posts(tx, user, action, body, audit);
    if (/^(claims|messages|reports)\//.test(action))
      return claims(tx, user, action, body, audit);
    if (/^(admin\/)?(organizations|announcements|notifications)\//.test(action))
      return organization(tx, user, action, body, audit);
    if (action === "profile") {
      requireThat(
        Object.keys(body).length === 1 &&
          typeof body.displayName === "string" &&
          body.displayName.trim().length > 0 &&
          body.displayName.length <= 48,
        400,
      );
      tx.update(ref, { displayName: body.displayName.trim(), updatedAt: now });
      return { ok: true };
    }
    if (action === "account/delete-request") {
      requireThat(
        user.role === "STUDENT" &&
          body.confirm === true &&
          now.getTime() / 1000 - identity.auth_time < 300,
      );
      tx.update(ref, { accountStatus: "DEACTIVATED", updatedAt: now });
      tx.create(db.doc("deletionRequests/" + uid), {
        uid,
        status: "PENDING",
        createdAt: now,
      });
      audit(ref.path);
      return { ok: true };
    }
    if (action === "verification/submit") {
      requireThat(
        user.role === "STUDENT" &&
          ["REJECTED", "UNVERIFIED", "EXPIRED"].includes(
            user.verificationStatus,
          ),
        409,
      );
      requireThat(Object.keys(body).length === 1);
      const email = body.method === "EMAIL";
      requireThat(
        email ? identity.email_verified === true : body.method === "MANUAL_ID",
      );
      const request = db.collection("verificationRequests").doc();
      const status = email ? "VERIFIED" : "PENDING";
      tx.create(request, {
        userId: uid,
        method: body.method,
        status,
        submittedAt: now,
      });
      tx.update(ref, {
        verificationStatus: status,
        updatedAt: now,
        ...(email ? { verifiedAt: now } : {}),
      });
      audit(request.path);
      return { requestId: request.id, status };
    }
    if (action === "community") {
      requireThat(user.verificationStatus === "VERIFIED");
      return { access: true };
    }
    requireThat(user.role === "ADMIN");
    if (["admin/places", "admin/place"].includes(action))
      return places(tx, user, action, body);
    if (action === "admin/queue") {
      const queue = await tx.get(
        db
          .collection("verificationRequests")
          .where("status", "==", "PENDING")
          .limit(30),
      );
      return {
        requests: queue.docs.map((d) => ({
          id: d.id,
          userId: d.data().userId,
        })),
      };
    }
    if (action === "admin/verification/review") {
      const { requestId, decision, reason } = body;
      requireThat(
        typeof requestId === "string" &&
          /^[a-zA-Z0-9]{20}$/.test(requestId) &&
          ["APPROVE", "REJECT"].includes(decision) &&
          typeof reason === "string" &&
          reason.trim() &&
          reason.length <= 120,
        400,
      );
      const request = db.doc("verificationRequests/" + requestId);
      const data = (await tx.get(request)).data();
      requireThat(data?.status === "PENDING", 409);
      requireThat(data.userId !== uid);
      const target = db.doc("users/" + data.userId);
      const student = (await tx.get(target)).data();
      requireThat(
        student?.accountStatus === "ACTIVE" &&
          student.verificationStatus === "PENDING",
        409,
      );
      const status = decision === "APPROVE" ? "VERIFIED" : "REJECTED";
      tx.update(request, {
        status,
        reviewedAt: now,
        reviewedBy: uid,
        applicantReason: reason.trim(),
      });
      tx.update(target, {
        verificationStatus: status,
        updatedAt: now,
        notice: reason.trim(),
        ...(decision === "APPROVE" ? { verifiedAt: now } : {}),
      });
      audit(request.path);
      return { status };
    }
    return manage(tx, user, action, body, audit);
  });
}
