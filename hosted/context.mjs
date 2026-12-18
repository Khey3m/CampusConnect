import { AsyncLocalStorage } from "node:async_hooks";
import {
  createHash,
  createHmac,
  timingSafeEqual,
  randomBytes,
} from "node:crypto";
import { get, put, head } from "@vercel/blob";
const state = new AsyncLocalStorage();
const path = "campus-demo-v1.json";
const config = () =>
  JSON.parse(
    Buffer.from(process.env.CAMPUS_DEMO_CONFIG.trim(), "base64").toString(),
  );
const sign = (value) =>
  createHmac("sha256", config().key).update(value).digest("hex");
const eq = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.length === 64 &&
  /^[a-f0-9]+$/.test(a) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
function deny(status = 401) {
  throw Object.assign(Error("Unavailable"), { status });
}
export function login({ email, password }) {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !/^[a-z][0-9]@example\.invalid$/.test(email)
  )
    deny();
  const id = email.split("@")[0];
  if (
    !eq(
      createHash("sha256").update(password).digest("hex"),
      config().accounts[id],
    )
  )
    deny();
  const payload = [
    id,
    Math.floor(Date.now() / 1000),
    randomBytes(16).toString("hex"),
  ].join(".");
  return { idToken: payload + "." + sign(payload) };
}
export const auth = {
  async verifyIdToken(token) {
    const parts = token.split(".");
    const signature = parts.pop();
    const [uid, time] = parts;
    if (
      parts.length !== 3 ||
      !eq(signature, sign(parts.join("."))) ||
      !config().accounts[uid] ||
      Date.now() / 1000 - Number(time) > 3600
    )
      deny();
    return {
      uid,
      email: uid + "@example.invalid",
      auth_time: Number(time),
      email_verified: false,
    };
  },
};
class Stamp extends Date {
  toMillis() {
    return +this;
  }
  toDate() {
    return this;
  }
}
const read = () => state.getStore().data;
function write(ref, data, mode) {
  const prev = read()[ref.path];
  if ((mode === "create" && prev) || (mode === "update" && !prev)) deny(409);
  read()[ref.path] = mode === "update" ? { ...prev, ...data } : data;
  state.getStore().dirty = true;
}
class Ref {
  constructor(path) {
    this.path = path;
    this.id = path.split("/").at(-1);
  }
  collection(name) {
    return new Query(this.path + "/" + name);
  }
  create(data) {
    write(this, data, "create");
  }
  get() {
    const value = read()[this.path];
    return { id: this.id, exists: !!value, data: () => value };
  }
}
class Query {
  constructor(name, filters = [], order = [], limit = Infinity, cursor = null) {
    Object.assign(this, { name, filters, order, max: limit, cursor });
  }
  doc(id = randomBytes(10).toString("hex")) {
    return new Ref(this.name + "/" + id);
  }
  where(k, op, v) {
    return new Query(
      this.name,
      [...this.filters, [k, op, v]],
      this.order,
      this.max,
      this.cursor,
    );
  }
  orderBy(k, d = "asc") {
    return new Query(
      this.name,
      this.filters,
      [...this.order, [k, d]],
      this.max,
      this.cursor,
    );
  }
  limit(n) {
    return new Query(this.name, this.filters, this.order, n, this.cursor);
  }
  startAfter(cursor) {
    return new Query(this.name, this.filters, this.order, this.max, cursor);
  }
  get() {
    const prefix = this.name + "/";
    let docs = Object.keys(read())
      .filter(
        (k) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"),
      )
      .map((k) => new Ref(k).get());
    for (const [k, op, v] of this.filters)
      docs = docs.filter((d) => {
        const x = d.data()[k];
        if (op === "==") return x === v;
        if (op === ">") return x > v;
        if (op === "array-contains") return Array.isArray(x) && x.includes(v);
        deny(400);
      });
    docs.sort((a, b) => {
      for (const [key, dir] of this.order) {
        const x = key === "__name__" ? a.id : a.data()[key],
          y = key === "__name__" ? b.id : b.data()[key];
        if (x < y || x > y) return (x < y ? -1 : 1) * (dir === "desc" ? -1 : 1);
      }
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
    if (this.cursor) {
      const i = docs.findIndex((d) => d.id === (this.cursor.id || this.cursor));
      if (i < 0) deny(409);
      docs = docs.slice(i + 1);
    }
    docs = docs.slice(0, this.max);
    return { docs, size: docs.length, empty: !docs.length };
  }
}
const tx = {
  get: (r) => r.get(),
  create: (r, d) => write(r, d, "create"),
  update: (r, d) => write(r, d, "update"),
  set: (r, d) => write(r, d, "set"),
};
export const db = {
  collection: (n) => new Query(n),
  doc: (p) => new Ref(p),
  batch: () => ({ ...tx, commit: async () => {} }),
  runTransaction: (fn) => fn(tx),
};
export async function run(seed, fn) {
  const before = await head(path).catch((e) => {
    if (e.constructor.name === "BlobNotFoundError") return null;
    throw e;
  });
  const blob = await get(path, { access: "private", useCache: false });
  if (blob && blob.statusCode !== 200) deny(503);
  const data = blob
    ? JSON.parse(await new Response(blob.stream).text(), (k, v) =>
        k.endsWith("At") && typeof v === "string" ? new Stamp(v) : v,
      )
    : {};
  const ctx = { data, dirty: false };
  return state.run(ctx, async () => {
    if (!blob) {
      for (const uid of Object.keys(config().accounts)) {
        db.doc("users/" + uid).create({
          uid,
          email: uid + "@example.invalid",
          displayName: "Demo " + uid.toUpperCase(),
          role: uid === "a1" ? "ADMIN" : "STUDENT",
          accountStatus: "ACTIVE",
          verificationStatus: uid === "u1" ? "UNVERIFIED" : "VERIFIED",
          createdAt: new Stamp(),
          updatedAt: new Stamp(),
        });
      }
      db.doc("organizationMemberships/o1_orgA").create({
        userId: "o1",
        organizationId: "orgA",
        role: "OFFICER",
        status: "ACTIVE",
      });
      await seed();
      for (const row of Object.values(data))
        for (const key of Object.keys(row))
          if (row[key] instanceof Date) row[key] = new Stamp(row[key]);
    }
    const result = await fn();
    if (ctx.dirty) {
      const json = JSON.stringify(data);
      if (Buffer.byteLength(json) > 2000000) deny(507);
      if (blob) {
        const clean = (tag) => tag?.replace(/^W\//, "").replaceAll('"', "");
        if (!before?.etag || clean(before.etag) !== clean(blob.blob.etag))
          throw Error(
            "ETag inconsistent " + before?.etag + " vs " + blob.blob.etag,
          );
      }
      await put(path, json, {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
        ...(blob
          ? { allowOverwrite: true, ifMatch: before.etag }
          : { allowOverwrite: false }),
      });
    }
    return result;
  });
}
