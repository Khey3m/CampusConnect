import { db } from "./context.mjs";
import { requireThat as check } from "./accounts.mjs";
import { validId, text } from "./posts.mjs";

export function notify(tx, uid, title, targetId) {
  const ref = db.collection("users/" + uid + "/notifications").doc();
  tx.create(ref, { title, targetId, createdAt: new Date(), readAt: null });
  tx.create(db.doc("outbox/" + ref.id), {
    uid,
    notificationId: ref.id,
    status: "LOCAL_ONLY",
    createdAt: new Date(),
  });
}

export async function claims(tx, user, action, b, audit) {
  check(user.role === "STUDENT" && user.verificationStatus === "VERIFIED");
  const uid = user.uid,
    now = new Date(),
    collection = db.collection("claims");
  if (action === "claims/list") {
    const list = await tx.get(
      collection
        .where("participants", "array-contains", uid)
        .orderBy("updatedAt", "desc")
        .limit(30),
    );
    return {
      items: list.docs.map((d) => {
        const {
          participants,
          postAuthorId,
          claimantId,
          lastSender,
          readBy,
          ...c
        } = d.data();
        return {
          ...c,
          id: d.id,
          owner: uid === postAuthorId,
          unread: lastSender != null && lastSender !== uid && readBy !== uid,
        };
      }),
    };
  }
  if (action === "claims/create") {
    check(validId(b.postId) && text(b.ownershipEvidence, 500), 400);
    const post = (await tx.get(db.doc("lostFoundPosts/" + b.postId))).data();
    check(post?.status === "PUBLISHED" && post.authorId !== uid);
    const existing = await tx.get(collection.where("postId", "==", b.postId));
    check(
      existing.size < 25 &&
        !existing.docs.some(
          (d) =>
            d.data().claimantId === uid &&
            ["PENDING", "UNDER_REVIEW", "ACCEPTED"].includes(d.data().status),
        ),
      409,
    );
    const ref = collection.doc();
    const participants = [post.authorId, uid];
    tx.create(ref, {
      postId: b.postId,
      participants,
      claimantId: uid,
      postAuthorId: post.authorId,
      title: post.title,
      ownershipEvidence: b.ownershipEvidence,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    });
    tx.create(db.doc("conversations/" + ref.id), {
      claimId: ref.id,
      participantIds: participants,
      status: "OPEN",
      createdAt: now,
    });
    notify(tx, post.authorId, "New recovery request", ref.id);
    return { claimId: ref.id };
  }
  check(validId(b.claimId), 400);
  const ref = collection.doc(b.claimId);
  const c = (await tx.get(ref)).data();
  check(c?.participants.includes(uid));
  const owner = c.postAuthorId === uid;
  const other = owner ? c.claimantId : c.postAuthorId;
  const chat = db.doc("conversations/" + ref.id);
  const messages = chat.collection("messages");
  const pending = ["PENDING", "UNDER_REVIEW"].includes(c.status);
  if (action === "messages/list") {
    const rows = await tx.get(messages.orderBy("createdAt", "desc").limit(50));
    return {
      items: rows.docs
        .reverse()
        .map((d) => ({
          id: d.id,
          mine: d.data().senderId === uid,
          content: d.data().content,
        })),
    };
  }
  if (action === "messages/read") {
    tx.update(ref, { readBy: uid });
    return { ok: true };
  }
  if (action === "messages/send") {
    check(text(b.content, 1000) && validId(b.clientMessageId), 400);
    const msg = messages.doc(b.clientMessageId);
    const previous = (await tx.get(msg)).data();
    if (previous) {
      check(previous.senderId === uid && previous.content === b.content, 409);
      return { ok: true };
    }
    check(pending || c.status === "ACCEPTED");
    tx.create(msg, { senderId: uid, content: b.content, createdAt: now });
    tx.update(ref, { lastSender: uid, readBy: uid, updatedAt: now });
    tx.update(chat, { lastMessageAt: now });
    notify(tx, other, "New private message", ref.id);
    return { ok: true };
  }
  if (action === "reports/submit") {
    check(validId(b.messageId) && text(b.reason, 200), 400);
    const message = (await tx.get(messages.doc(b.messageId))).data();
    check(message && message.senderId !== uid);
    const report = db.collection("reports").doc();
    tx.create(report, {
      reporterId: uid,
      targetType: "MESSAGE",
      targetId: b.messageId,
      conversationId: ref.id,
      reason: b.reason,
      status: "OPEN",
      createdAt: now,
      evidence: message.content,
      subject: message.senderId,
    });
    return { reportId: report.id };
  }
  const postRef = db.doc("lostFoundPosts/" + c.postId);
  const post = (await tx.get(postRef)).data();
  function close(id, status) {
    tx.update(collection.doc(id), { status, updatedAt: now });
    tx.update(db.doc("conversations/" + id), { status: "CLOSED" });
  }
  if (action === "claims/accept") {
    check(owner);
    if (c.status === "ACCEPTED" && post.acceptedClaimId === ref.id)
      return { ok: true };
    check(pending && post.status === "PUBLISHED" && !post.acceptedClaimId, 409);
    const rivals = await tx.get(collection.where("postId", "==", c.postId));
    for (const d of rivals.docs) {
      if (
        d.id !== ref.id &&
        ["PENDING", "UNDER_REVIEW"].includes(d.data().status)
      ) {
        close(d.id, "REJECTED");
        notify(tx, d.data().claimantId, "Recovery request closed", d.id);
      }
    }
    tx.update(postRef, {
      acceptedClaimId: ref.id,
      status: "CLAIM_IN_PROGRESS",
      updatedAt: now,
    });
    tx.update(ref, { status: "ACCEPTED", updatedAt: now });
  } else if (action === "claims/complete") {
    check(b.confirmReturned === true, 400);
    if (c.status === "COMPLETED") return { ok: true };
    check(c.status === "ACCEPTED" && post.acceptedClaimId === ref.id, 409);
    const field = owner ? "ownerConfirmedAt" : "claimantConfirmedAt";
    if (c[field]) return { ok: true };
    tx.update(ref, { [field]: now, updatedAt: now });
    if (c.ownerConfirmedAt || c.claimantConfirmedAt) {
      close(ref.id, "COMPLETED");
      tx.update(postRef, { status: "RESOLVED", updatedAt: now });
    }
  } else if (action === "claims/cancel") {
    check(!owner && pending);
    close(ref.id, "CANCELLED");
  } else if (action === "claims/review") {
    check(owner && pending);
    check(["REJECT", "UNDER_REVIEW"].includes(b.decision), 400);
    if (b.decision === "REJECT") close(ref.id, "REJECTED");
    else tx.update(ref, { status: "UNDER_REVIEW", updatedAt: now });
  } else check(false, 404);
  audit(ref.path);
  notify(tx, other, "Recovery request updated", ref.id);
  return { ok: true };
}
