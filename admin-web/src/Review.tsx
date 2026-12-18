import { lazy, Suspense } from "react";
const CampusMap = lazy(() =>
  import("./CampusMap").then((m) => ({ default: m.CampusMap })),
);
import { Brand } from "./Brand";
import {
  LayoutDashboard,
  BadgeCheck,
  ScanSearch,
  Megaphone,
  MapPinned,
  Flag,
  UsersRound,
  History,
  Smartphone,
  ArrowUpRight,
  LogOut,
  Menu,
  ChevronRight,
  RefreshCw,
  ArrowRight,
  Activity,
} from "lucide-react";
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
const tabs = [
  [
    "Overview",
    LayoutDashboard,
    "Check your review queues and recent activity.",
  ],
  ["Verification", BadgeCheck, "Confirm student access and send decisions."],
  ["Listings", ScanSearch, "Review lost and found submissions."],
  ["Clubs", Megaphone, "Manage organizations and campus announcements."],
  ["Campus map", MapPinned, "Central Mindanao University · Musuan, Bukidnon"],
  [
    "Directory",
    MapPinned,
    "Edit fictional directory entries. The CMU map is separate.",
  ],
  ["Reports", Flag, "Review reported content and record outcomes."],
  ["Users", UsersRound, "Manage student accounts and access."],
  ["Audit", History, "Track recent changes to campus records."],
] as const;
const names: Record<string, string> = {
  Verification: "Student verification",
  Listings: "Lost & found",
  Clubs: "Clubs & news",
  Audit: "Activity log",
};
function title(name: string) {
  return names[name] || name;
}
function activityName(value: string) {
  return value
    .replace(/^admin\//, "")
    .replaceAll("/", " · ")
    .replaceAll("_", " ")
    .toLowerCase();
}
export function Review({ token, exit }: { token: string; exit: () => void }) {
  const [page, select] = useState("Overview");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<
    { id: string; action: string; date: string; actorId: string }[] | null
  >(null);
  const [loading, setLoading] = useState(false);
  const [issue, setIssue] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(false);
  const [version, update] = useState(0);
  const online = import.meta.env.VITE_HOSTED === "1";
  function go(p: string) {
    select(p);
    setOpen(false);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    let active = true;
    setLoading(true);
    setIssue("");
    Promise.all([
      request("admin/overview", token),
      page === "Overview" ? request("admin/audit", token) : null,
    ])
      .then(([c, h]) => {
        if (active) {
          setCounts(c);
          if (h) setHistory(h.items.slice(0, 5));
        }
      })
      .catch(() => {
        if (active)
          setIssue(
            "Could not refresh campus activity. Try again or sign in again.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, token, version]);
  async function load(decision?: object) {
    setBusy(true);
    setMessage("");
    try {
      if (decision) await request("admin/verification/review", token, decision);
      setRows((await request("admin/queue", token)).requests);
      if (decision) {
        setMessage("Decision recorded.");
        update((v) => v + 1);
      }
    } catch {
      setRows(null);
      setMessage("Unable to update the queue. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (page === "Verification") void load();
  }, [page, version]);
  const overview = page === "Overview";
  const queues = tabs.filter(([name]) =>
    ["Verification", "Listings", "Clubs", "Reports"].includes(name),
  );
  const next = queues.find(([name]) => counts[name] > 0);
  return (
    <div
      className="workspace"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      {open && (
        <button
          className="backdrop"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={"rail " + (open ? "expanded" : "")}>
        <Brand />
        <small>ADMIN WORKSPACE</small>
        <nav aria-label="Administration">
          {tabs.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={name === page ? "page" : undefined}
              onClick={() => go(name)}
            >
              <Icon size={19} />
              {title(name)}
              {counts[name] > 0 && <b>{counts[name]}</b>}
            </button>
          ))}
        </nav>
        <div className="rail-foot">
          {!online && location.port === "5193" && (
            <a href="/app" target="_blank" rel="noreferrer">
              <Smartphone size={18} />
              Student preview
              <ArrowUpRight size={15} />
            </a>
          )}
          <button onClick={exit}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="desk">
        <header className="toolbar">
          <button
            className="iconbtn menu"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={15} />
            <strong>{title(page)}</strong>
          </div>
          <div className="demo-caption">
            <i />
            {online ? "Online" : "Local"} demo
          </div>
          <button
            className="iconbtn"
            aria-label="Refresh overview"
            title="Refresh overview"
            disabled={loading}
            onClick={() => update((v) => v + 1)}
          >
            <RefreshCw className={loading ? "spin" : ""} size={18} />
          </button>
          <span className="avatar" title="Administrator">
            AD
          </span>
        </header>
        <main className="content">
          {issue && <p role="alert">{issue}</p>}
          {overview ? (
            <>
              <section className="banner">
                <div>
                  <div className="eyebrow">
                    {new Date().toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                  <h1>Campus overview</h1>
                  <button onClick={() => go(next?.[0] ?? "Clubs")}>
                    {next
                      ? "Review " + title(next[0]).toLowerCase()
                      : "Create announcement"}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </section>
              <div className="section-line">
                <h2>Pending reviews</h2>
                <span>Across 4 queues</span>
              </div>
              <div className="metrics">
                {queues.map(([name, Icon]) => (
                  <button key={name} onClick={() => go(name)}>
                    <span className="tile">
                      <Icon size={21} />
                    </span>
                    <ArrowUpRight size={17} />
                    <b>{counts[name] ?? "—"}</b>
                    <span>
                      {name === "Clubs" ? "Club requests" : title(name)}
                    </span>
                  </button>
                ))}
              </div>
              <div className="lower">
                <section className="panel">
                  <div className="section-line">
                    <h2>Recent activity</h2>
                    <button onClick={() => go("Audit")}>
                      View log <ArrowRight size={15} />
                    </button>
                  </div>
                  {history?.length === 0 ? (
                    <div className="empty">
                      <History />
                      No activity yet. Decisions will appear here.
                    </div>
                  ) : (
                    history?.map((h) => (
                      <div className="logrow" key={h.id}>
                        <span className="tile">
                          <Activity size={17} />
                        </span>
                        <div>
                          <strong>{activityName(h.action)}</strong>
                          <small>By {h.actorId}</small>
                        </div>
                        <time>
                          {h.date
                            ? new Date(h.date).toLocaleString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })
                            : ""}
                        </time>
                      </div>
                    ))
                  )}
                </section>
                <section className="panel quick">
                  <h2>Quick actions</h2>
                  {tabs
                    .filter(([n]) =>
                      ["Clubs", "Directory", "Users"].includes(n),
                    )
                    .map(([n, I]) => (
                      <button key={n} onClick={() => go(n)}>
                        <I size={19} />
                        {
                          {
                            Clubs: "Post an announcement",
                            Directory: "Edit demo directory",
                            Users: "Manage accounts",
                          }[n as "Clubs" | "Directory" | "Users"]
                        }
                        <ChevronRight size={17} />
                      </button>
                    ))}
                </section>
              </div>
            </>
          ) : (
            <>
              <h1>{title(page)}</h1>
              <p className="sub">{tabs.find((t) => t[0] === page)?.[2]}</p>
              <div
                className={page === "Campus map" ? "panel" : "workpanel panel"}
              >
                {page === "Verification" && (
                  <section className="space-y-4">
                    <button disabled={busy} onClick={() => load()}>
                      <RefreshCw size={16} />
                      Refresh queue
                    </button>
                    <p role="status">{busy ? "Checking requests…" : message}</p>
                    {rows?.length === 0 && (
                      <div className="empty">
                        <BadgeCheck />
                        No pending requests.
                      </div>
                    )}
                    {rows?.map((row) => (
                      <form
                        className="space-y-3"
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
                        <strong>Applicant · {row.userId}</strong>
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
                  </section>
                )}
                {page === "Clubs" && <Organizations token={token} />}
                {page === "Listings" && <Posts token={token} />}
                {page === "Campus map" && (
                  <Suspense fallback={<p>Loading map…</p>}>
                    <CampusMap />
                  </Suspense>
                )}
                {page === "Directory" && <Directory token={token} />}
                {["Reports", "Users", "Audit"].includes(page) && (
                  <Management key={page} token={token} page={page} />
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
