import { Organizations } from "./Organizations.tsx";
import { Posts } from "./Posts.tsx";
import { Directory } from "./Directory.tsx";
import { Management } from "./Management.tsx";
import { useEffect, useState } from "react";
import { allowed, type Account } from "./access.ts";

export async function request(path: string, token: string, body: object = {}) {
  const hosted = import.meta.env.VITE_HOSTED === "1";
  const response = await fetch(hosted ? "/api/gateway" : "/api/v1/" + path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(hosted ? { action: path, body } : body),
  });
  if (!response.ok) throw Error("Unavailable");
  return response.json();
}

export async function login(form: FormData) {
  const email = String(form.get("email")).trim().toLowerCase();
  if (!email.endsWith("@example.invalid")) throw Error();
  if (import.meta.env.VITE_HOSTED === "1") {
    const { idToken: token } = await request("login", "", {
      email,
      password: form.get("password"),
    });
    const user: Account = await request("me", token);
    if (!allowed(user)) throw Error();
    return { user, token };
  }
  const result = await fetch(
    "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: form.get("password"),
        returnSecureToken: true,
      }),
    },
  );
  if (!result.ok) throw Error();
  const token = (await result.json()).idToken;
  const user: Account = await request("me", token);
  if (!allowed(user)) throw Error();
  return { user, token };
}

type Row = { id: string; userId: string };
export function Review({ token, exit }: { token: string; exit: () => void }) {
  const [page, select] = useState("Verification");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const refresh = () =>
    request("admin/overview", token)
      .then(setCounts)
      .catch(() => setCounts({}));
  useEffect(() => {
    void refresh();
  }, [page]);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function load(decision?: object) {
    setBusy(true);
    try {
      if (decision) await request("admin/verification/review", token, decision);
      setRows((await request("admin/queue", token)).requests);
      setMessage(decision ? "Decision recorded." : "Queue updated.");
    } catch {
      setRows(null);
      setMessage("Refresh the queue or sign in again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <span className="text-sm">
          {import.meta.env.VITE_HOSTED === "1"
            ? "Online demo"
            : "Local emulators"}{" "}
          • Push off • Synthetic data
        </span>
        <button onClick={exit}>Sign out</button>
      </div>
      <div className="grid md:grid-cols-[220px_1fr] gap-8">
        <nav aria-label="Administration" className="flex flex-col gap-2">
          {[
            "Verification",
            "Listings",
            "Clubs",
            "Directory",
            "Reports",
            "Users",
            "Audit",
          ].map((name) => (
            <button
              aria-current={name === page ? "page" : undefined}
              key={name}
              onClick={() => select(name)}
            >
              {name} {counts[name] != null && <span>{counts[name]}</span>}
            </button>
          ))}
          <button onClick={refresh}>Refresh counts</button>
        </nav>
        <div className="space-y-4 min-w-0">
          {page === "Verification" && (
            <>
              <h2 className="text-xl font-semibold">Student verification</h2>
              <div className="flex gap-3">
                <button disabled={busy} onClick={() => load()}>
                  Refresh queue
                </button>
              </div>
              <p role="status">{message}</p>
              {rows?.length === 0 && <p>No pending requests.</p>}
              {rows?.map((row) => (
                <form
                  className="space-y-3 border-t pt-4"
                  key={row.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const decision = (
                      (e.nativeEvent as SubmitEvent)
                        .submitter as HTMLButtonElement
                    ).value;
                    load({
                      requestId: row.id,
                      decision,
                      reason: new FormData(e.currentTarget).get("reason"),
                    });
                  }}
                >
                  <p>Demo applicant • {row.userId}</p>
                  <label>
                    Reason visible to applicant
                    <input required maxLength={120} name="reason" />
                  </label>
                  <div className="flex gap-3">
                    <button disabled={busy} value="APPROVE">
                      Approve
                    </button>
                    <button disabled={busy} value="REJECT">
                      Reject
                    </button>
                  </div>
                </form>
              ))}
            </>
          )}
          {page === "Clubs" && <Organizations token={token} />}
          {page === "Listings" && <Posts token={token} />}
          {page === "Directory" && <Directory token={token} />}
          {["Reports", "Users", "Audit"].includes(page) && (
            <Management key={page} token={token} page={page} />
          )}
        </div>
      </div>
    </>
  );
}
