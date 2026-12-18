import { useState, useEffect } from "react";
import { request } from "./Review.tsx";

type Row = Record<string, string>;
export function Management({ page, token }: { page: string; token: string }) {
  const [items, setItems] = useState<Row[]>([]);
  const [next, setNext] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function load(cursor = "", action = "", body: object = {}) {
    setBusy(true);
    try {
      if (action) await request(action, token, body);
      const data = await request("admin/" + page.toLowerCase(), token, {
        cursor,
      });
      setItems(data.items);
      setNext(data.cursor || "");
      setStatus(
        data.items.length === 0
          ? "No entries."
          : action
            ? "Decision saved."
            : "",
      );
    } catch {
      setStatus("Action unavailable. Refresh or sign in again.");
      setItems([]);
      setNext("");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [page]);
  return (
    <section className="space-y-4">
      <h2 className="font-semibold text-xl">{page}</h2>
      <button disabled={busy} onClick={() => load()}>
        Refresh
      </button>
      <p role="status">{busy ? "Loading…" : status}</p>
      {items.map((row) => (
        <article
          key={row.id || row.uid}
          className="border-t border-[#dfeee3] pt-4 space-y-2 break-words"
        >
          {page === "Audit" ? (
            <>
              <strong>{row.action}</strong>
              <p>
                {row.actorId} • {row.resourcePath}
              </p>
              <time>{new Date(row.date).toLocaleString()}</time>
            </>
          ) : page === "Reports" ? (
            <>
              <strong>Reported message • {row.subject}</strong>
              <blockquote className="border-l-4 border-[#f2c94c] pl-4">
                {row.evidence}
              </blockquote>
              <p>Reported for {row.reason}</p>
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  load("", "admin/reports/resolve", {
                    id: row.id,
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                  });
                }}
              >
                <label>
                  Disposition{" "}
                  <select name="status">
                    <option>RESOLVED</option>
                    <option>DISMISSED</option>
                  </select>
                </label>
                <label className="block">
                  Reviewer notes
                  <input name="reason" required maxLength={200} />
                </label>
                <button disabled={busy}>Close report</button>
              </form>
            </>
          ) : (
            <>
              <strong>
                {row.displayName} • {row.uid}
              </strong>
              <p>
                {row.role} / {row.verificationStatus} / {row.accountStatus}
              </p>
              {row.role === "STUDENT" &&
                ["ACTIVE", "SUSPENDED"].includes(row.accountStatus) && (
                  <form
                    className="flex gap-2 flex-wrap items-end"
                    onSubmit={(e) => {
                      e.preventDefault();
                      load("", "admin/users/status", {
                        uid: row.uid,
                        status:
                          row.accountStatus === "ACTIVE"
                            ? "SUSPENDED"
                            : "ACTIVE",
                        reason: new FormData(e.currentTarget).get("reason"),
                      });
                    }}
                  >
                    <label>
                      Reason
                      <input name="reason" required maxLength={160} />
                    </label>
                    <button disabled={busy}>
                      {row.accountStatus === "ACTIVE"
                        ? "Suspend"
                        : "Reactivate"}
                    </button>
                  </form>
                )}
            </>
          )}
        </article>
      ))}
      {next && (
        <button disabled={busy} onClick={() => load(next)}>
          Next page
        </button>
      )}
    </section>
  );
}
