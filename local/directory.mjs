import { readFileSync } from "node:fs";
import { db } from "./context.mjs";
import { requireThat } from "./accounts.mjs";

export async function seedPlaces() {
  const data = JSON.parse(
    readFileSync(new URL("../campus-data/places.json", import.meta.url)),
  );
  const batch = db.batch();
  for (const p of data) batch.create(db.doc("demoPlaces/" + p.id), p);
  await batch.commit();
}
export async function places(tx, actor, action, body) {
  const collection = db.collection("demoPlaces");
  const snapshot = tx ? await tx.get(collection) : await collection.get();
  const rows = snapshot.docs.map((d) => d.data());
  if (!tx)
    return {
      places: rows.filter(
        (p) =>
          p.isPublished &&
          (!p.parent || rows.some((b) => b.id === p.parent && b.isPublished)),
      ),
    };
  requireThat(actor?.role === "ADMIN" && actor.accountStatus === "ACTIVE");
  if (action === "admin/places") return { places: rows };
  const { id, name, isPublished } = body;
  const current = rows.find((p) => p.id === id);
  requireThat(
    current &&
      typeof name === "string" &&
      name.trim().length &&
      name.length <= 70 &&
      typeof isPublished === "boolean",
    400,
  );
  requireThat(
    !rows.some(
      (p) => p.id !== id && p.name.toLowerCase() === name.trim().toLowerCase(),
    ),
    409,
  );
  requireThat(
    !isPublished ||
      !current.parent ||
      rows.some((b) => b.id === current.parent && b.isPublished),
    409,
  );
  requireThat(
    isPublished || !rows.some((p) => p.parent === id && p.isPublished),
    409,
  );
  requireThat(
    current.source &&
      current.date &&
      Math.abs(current.lat) <= 90 &&
      Math.abs(current.lng) <= 180,
    400,
  );
  const ref = collection.doc(id);
  tx.update(ref, { name: name.trim(), isPublished });
  const log = db.collection("auditLogs").doc();
  tx.create(log, {
    actorId: actor.uid,
    resourcePath: ref.path,
    action: isPublished ? "PUBLISH" : "DRAFT",
    requestId: log.id,
    result: "SUCCESS",
    createdAt: new Date(),
  });
  return { ok: true };
}
