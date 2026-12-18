import { useState,useEffect } from "react";
import { request } from "./Review.tsx";
type Post = {
  id: string;
  type: string;
  title: string;
  description: string;
  locationLabel: string;
  incidentDate: string;
};
export function Posts({ token }: { token: string }) {
  const [rows, setRows] = useState<Post[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function sync(body?: object) {
    setBusy(true);
    try {
      if (body) await request("admin/posts/review", token, body);
      const { items } = await request("admin/posts/queue", token);
      setRows(items);
      setNotice(
        items.length ? "Review up to 20 pending items." : "Queue empty.",
      );
    } catch {
      setNotice("Unable to update. Reload the queue.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(()=>{void sync()},[token])
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Lost &amp; Found</h2>
      <button disabled={busy} onClick={() => sync()}>
        Refresh submissions
      </button>
      <p role="status">{notice}</p>
      {rows.map((p) => (
        <form
          key={p.id}
          className="space-y-3 border-t pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const reason = new FormData(e.currentTarget).get("reason");
            const decision = (
              (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement
            ).value;
            sync({ postId: p.id, reason, decision });
          }}
        >
          <strong>
            {p.type} • {p.title}
          </strong>
          <p>
            {p.locationLabel} • {p.incidentDate}
          </p>
          <p>{p.description}</p>
          <label>
            Reason for author
            <input name="reason" required maxLength={160} />
          </label>
          <div className="flex gap-3">
            <button disabled={busy} value="APPROVE">
              Publish
            </button>
            <button disabled={busy} value="REJECT">
              Reject
            </button>
          </div>
        </form>
      ))}
    </section>
  );
}
