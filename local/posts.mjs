import { db } from "./context.mjs";
import { requireThat as check } from "./accounts.mjs";

export const validId = (id) =>
  typeof id === "string" && /^[a-zA-Z0-9_-]{1,90}$/.test(id);
export const text = (s, max = 300) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= max;
export function validatePost(p) {
  check(
    ["LOST", "FOUND"].includes(p.type) &&
      ["Keys", "Electronics", "Cards", "Clothing", "Other"].includes(
        p.category,
      ),
    400,
  );
  check(
    text(p.title, 80) && text(p.locationLabel, 100) && text(p.description, 600),
    400,
  );
  check(
    typeof p.incidentDate === "string" &&
      /^\d{4}-\d\d-\d\d$/.test(p.incidentDate),
    400,
  );
  const day = new Date(p.incidentDate);
  check(
    Number.isFinite(day.getTime()) &&
      day.toISOString().slice(0, 10) === p.incidentDate &&
      p.incidentDate <=
        new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10),
    400,
  );
  check(
    Object.keys(p).every((k) =>
      [
        "type",
        "category",
        "title",
        "locationLabel",
        "description",
        "incidentDate",
        "postId",
        "privateDetails",
      ].includes(k),
    ),
    400,
  );
  if (p.privateDetails !== undefined)
    check(
      typeof p.privateDetails === "string" && p.privateDetails.length <= 300,
      400,
    );
}

export async function posts(tx, user, action, body, audit) {
  const uid = user.uid;
  const admin = action.startsWith("admin/");
  check(
    admin
      ? user.role === "ADMIN"
      : user.role === "STUDENT" && user.verificationStatus === "VERIFIED",
  );
  const collection = db.collection("lostFoundPosts");
  const now = new Date();
  if (["posts/feed", "posts/mine", "admin/posts/queue"].includes(action)) {
    const own = action === "posts/mine";
    let q = own
      ? collection.where("authorId", "==", uid)
      : collection.where(
          "status",
          "==",
          admin ? "PENDING_REVIEW" : "PUBLISHED",
        );
    for (const key of ["type", "category", "incidentDate"])
      if (body[key]) q = q.where(key, "==", body[key]);
    q = q.orderBy("updatedAt", "desc").orderBy("__name__");
    if (body.cursor) {
      check(validId(body.cursor), 400);
      const cursor = await tx.get(collection.doc(body.cursor));
      check(
        cursor.exists &&
          (own
            ? cursor.data().authorId === uid
            : cursor.data().status ===
              (admin ? "PENDING_REVIEW" : "PUBLISHED")),
        400,
      );
      q = q.startAfter(cursor);
    }
    const result = await tx.get(q.limit(21));
    const items = result.docs.slice(0, 20).map((d) => {
      const { authorId, reason, ...data } = d.data();
      return {
        id: d.id,
        ...data,
        mine: authorId === uid,
        ...(own && reason ? { reason } : {}),
      };
    });
    return { items, cursor: result.size > 20 ? items.at(-1).id : "" };
  }
  check(body.postId === undefined || validId(body.postId), 400);
  const ref = body.postId ? collection.doc(body.postId) : collection.doc();
  const current = body.postId ? (await tx.get(ref)).data() : null;
  if (body.postId) check(current, 404);
  if (action === "posts/save") {
    validatePost(body);
    if (current)
      check(
        current.authorId === uid &&
          ["DRAFT", "REJECTED", "PUBLISHED"].includes(current.status),
      );
    else {
      const recent = await tx.get(
        collection
          .where("authorId", "==", uid)
          .where("createdAt", ">", new Date(Date.now() - 3600000))
          .limit(10),
      );
      check(recent.size < 10, 429);
    }
    if (current?.status === "PUBLISHED") {
      const links = await tx.get(
        db.collection("claims").where("postId", "==", ref.id),
      );
      check(
        !links.docs.some((d) =>
          ["PENDING", "UNDER_REVIEW", "ACCEPTED"].includes(d.data().status),
        ),
        409,
      );
    }
    const { postId, privateDetails, ...fields } = body;
    tx.set(ref, {
      ...fields,
      authorId: uid,
      createdAt: current?.createdAt ?? now,
      updatedAt: now,
      status: "DRAFT",
    });
    if (privateDetails !== undefined)
      tx.set(db.doc("postPrivateDetails/" + ref.id), {
        authorId: uid,
        identifyingDetails: privateDetails,
      });
    return { postId: ref.id };
  }
  check(current, 400);
  if (action === "posts/submit") {
    check(current.authorId === uid && current.status === "DRAFT");
    tx.update(ref, { status: "PENDING_REVIEW", updatedAt: now });
  } else if (action === "admin/posts/review") {
    check(
      current.status === "PENDING_REVIEW" &&
        ["APPROVE", "REJECT"].includes(body.decision) &&
        text(body.reason, 160),
      409,
    );
    const status = body.decision === "APPROVE" ? "PUBLISHED" : "REJECTED";
    tx.update(ref, { status, reason: body.reason, updatedAt: now });
    audit(ref.path);
  } else check(false, 404);
  return { ok: true };
}
