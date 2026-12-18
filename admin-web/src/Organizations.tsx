import { useState,useEffect } from "react";
import { request } from "./Review.tsx";

type Item = Record<string, string>;
export function Organizations({ token }: { token: string }) {
  const [data, setData] = useState<Record<string, Item[]>>({});
  const [posts, setPosts] = useState<Item[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh(action = "", body: object = {}) {
    setBusy(true);
    try {
      if (action) await request(action, token, body);
      setData(await request("admin/organizations/list", token));
      setPosts((await request("announcements/mine", token)).items);
      setStatus(action ? "Changes saved." : "Up to date.");
    } catch {
      setStatus("Unable to update. Check your input and access.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(()=>{void refresh()},[token])
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Clubs and announcements</h2>
      <button disabled={busy} onClick={() => refresh()}>
        Refresh clubs and news
      </button>
      <p role="status">{status}</p>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          refresh(
            "announcements/save",
            Object.fromEntries(new FormData(e.currentTarget)),
          );
        }}
      >
        <label>
          Platform headline
          <input required name="title" maxLength={100} />
        </label>
        <label>
          Message
          <textarea
            required
            name="content"
            maxLength={1200}
            className="border rounded-lg p-3 block w-full"
          />
        </label>
        <button disabled={busy}>Save draft</button>
      </form>
      {posts.map((p) => (
        <div key={p.id} className="border-t py-3">
          <strong>
            {p.title} • {p.status}
          </strong>
          <p>{p.content}</p>
          {p.status !== "ARCHIVED" && (
            <button
              disabled={busy}
              onClick={() =>
                refresh(
                  "announcements/" +
                    (p.status === "DRAFT" ? "publish" : "archive"),
                  { id: p.id },
                )
              }
            >
              {p.status === "DRAFT" ? "Publish" : "Archive"}
            </button>
          )}
        </div>
      ))}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          refresh(
            "admin/organizations/create",
            Object.fromEntries(new FormData(e.currentTarget)),
          );
        }}
      >
        <label>
          New club name
          <input name="name" required maxLength={80} />
        </label>
        <button disabled={busy}>Create club</button>
      </form>
      {data.items?.map((row) => (
        <form
          key={row.userId}
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            refresh("admin/organizations/review", {
              userId: row.userId,
              decision: (
                (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
              ).value,
              reason: new FormData(e.currentTarget).get("reason"),
            });
          }}
        >
          <strong>
            {row.name} • {row.userId}
          </strong>
          <p>{row.reason}</p>
          <label>
            Review reason
            <input name="reason" required maxLength={160} />
          </label>
          <button value="APPROVE" disabled={busy}>
            Approve
          </button>{" "}
          <button value="REJECT" disabled={busy}>
            Reject
          </button>
        </form>
      ))}
      {data.members?.map((m) => (
        <p key={m.userId + m.organizationId}>
          {data.orgs.find((o) => o.id === m.organizationId)?.name} • {m.userId}{" "}
          • {m.status}
        </p>
      ))}
      {data.orgs && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            refresh(
              "admin/organizations/membership",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          <label>
            Club{" "}
            <select name="organizationId">
              {data.orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            Student UID
            <input name="userId" required />
          </label>
          <label>
            Decision{" "}
            <select name="decision">
              <option>ASSIGN</option>
              <option>REVOKE</option>
            </select>
          </label>
          <label className="block">
            Reason
            <input name="reason" required maxLength={160} />
          </label>
          <button disabled={busy}>Update membership</button>
        </form>
      )}
    </section>
  );
}
