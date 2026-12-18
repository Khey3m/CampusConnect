import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  Home,
  MapPinned,
  ScanSearch,
  Megaphone,
  UserRound,
  ArrowRight,
  Plus,
  ChevronRight,
  Compass,
  RefreshCw,
  MapPin,
  ArrowUpRight,
  Building2,
  ShieldCheck,
  Search,
  X,
} from "lucide-react";
import { Brand } from "./Brand";
import { CampusMap } from "./CampusMap";
import "./styles.css";
import "./student.css";

const tabs = [
  ["Home", Home],
  ["Map", MapPinned],
  ["Lost & found", ScanSearch],
  ["News", Megaphone],
  ["Profile", UserRound],
] as const;
type Data = Record<string, string>;
async function post(path: string, body: object = {}, token = "") {
  const r = await fetch(
    path === "login"
      ? "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword"
      : "/api/v1/" + path,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    },
  );
  if (!r.ok) throw Error();
  return r.json();
}
function Student() {
  const [page, setPage] = useState(0),
    [form, toggle] = useState(false),
    [directory, list] = useState(false);
  const [token, auth] = useState(""),
    [news, setNews] = useState<Data[]>([]),
    [items, feed] = useState<Data[]>([]),
    [places, setPlaces] = useState<Data[]>([]);
  const [user, setUser] = useState<Data>({}),
    [loading, busy] = useState(false),
    [notice, say] = useState(""),
    [error, warn] = useState(false),
    [query, search] = useState("");
  function go(n: number, report = false) {
    setPage(n);
    toggle(report);
    list(false);
    search("");
    say("");
    window.scrollTo(0, 0);
  }
  async function load() {
    busy(true);
    warn(false);
    try {
      const key =
        token ||
        (
          await post("login", {
            email: "s1@example.invalid",
            password: "demo-only-s1",
          })
        ).idToken;
      auth(key);
      const [profile, publicNews, posts, rooms] = await Promise.all(
        ["me", "news", "posts/feed", "places"].map((p) => post(p, {}, key)),
      );
      setUser(profile);
      setNews(publicNews.items);
      feed(posts.items);
      setPlaces(rooms.places);
    } catch {
      warn(true);
    } finally {
      busy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [page]);
  const heading = (text: string, n: number) => (
    <div className="section-line">
      <h2>{text}</h2>
      <button onClick={() => go(n)}>
        View all <ArrowRight size={15} />
      </button>
    </div>
  );
  const stories = (limit: number) =>
    news.length ? (
      news.slice(0, limit).map((n) => (
        <article className="story" key={n.id}>
          <span className="tile blue">
            <Megaphone size={20} />
          </span>
          <div>
            <small>{n.publisher}</small>
            <h3>{n.title}</h3>
            <p>{n.content}</p>
          </div>
        </article>
      ))
    ) : (
      <p className="empty">No announcements yet.</p>
    );
  const posts = (limit: number) =>
    items.length ? (
      items.slice(0, limit).map((p) => (
        <article className="story" key={p.id}>
          <span className={"tile " + (p.type === "FOUND" ? "" : "amber")}>
            <ScanSearch size={20} />
          </span>
          <div>
            <small>
              {p.type} · {p.incidentDate}
            </small>
            <h3>{p.title}</h3>
            <p>{p.description}</p>
            <small className="placehint">
              <MapPin size={14} />
              {p.locationLabel}
            </small>
          </div>
        </article>
      ))
    ) : (
      <p className="empty">No published items yet.</p>
    );
  return (
    <div className="student-stage">
      <main className="phone">
        <header>
          <Brand />
          <button
            className="avatar"
            aria-label="Open profile"
            onClick={() => go(4)}
          >
            S1
          </button>
        </header>
        <div className="student-body">
          {error && (
            <p role="alert">
              Couldn’t load demo data. <button onClick={load}>Retry</button>
            </p>
          )}
          {page !== 0 && (
            <div className="section-line">
              <h1>
                {
                  [
                    "",
                    "Campus map",
                    "Lost & found",
                    "Campus news",
                    "My profile",
                  ][page]
                }
              </h1>
              {page !== 1 && (
                <button
                  className="iconbtn"
                  aria-label="Refresh"
                  disabled={loading}
                  onClick={load}
                >
                  <RefreshCw size={18} className={loading ? "spin" : ""} />
                </button>
              )}
            </div>
          )}
          {page === 0 && (
            <>
              <small className="greeting">STUDENT PREVIEW</small>
              <h1>Hi, {user.displayName || "student"}!</h1>
              <section className="hero">
                <div className="eyebrow">
                  <MapPin size={14} />
                  CMU · MUSUAN
                </div>
                <h2>Explore campus</h2>
                <button onClick={() => go(1)}>
                  <Search size={17} />
                  Find a building
                </button>
              </section>
              <div className="shortcuts">
                <button onClick={() => go(1)}>
                  <span className="tile">
                    <Compass />
                  </span>
                  Map
                </button>
                <button onClick={() => go(2, true)}>
                  <span className="tile violet">
                    <Plus />
                  </span>
                  Report item
                </button>
                <button onClick={() => go(3)}>
                  <span className="tile blue">
                    <Megaphone />
                  </span>
                  News
                </button>
              </div>
              {heading("Campus updates", 3)}
              {stories(1)}
              {heading("Lost & found", 2)}
              {posts(2)}
            </>
          )}
          {page === 1 && (
            <>
              <div className="segments">
                <button aria-pressed={!directory} onClick={() => list(false)}>
                  CMU Musuan
                </button>
                <button aria-pressed={directory} onClick={() => list(true)}>
                  Demo rooms
                </button>
              </div>
              {directory ? (
                <>
                  <p className="mapnote">
                    Fictional rooms for testing. These are separate from the CMU
                    map.
                  </p>
                  <div className="field">
                    <Search />
                    <input
                      value={query}
                      placeholder="Room, office or code"
                      aria-label="Room, office or code"
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                  {places
                    .filter((p) =>
                      (p.name + " " + p.code)
                        .toLowerCase()
                        .includes(query.trim().toLowerCase()),
                    )
                    .map((p) => (
                      <article key={p.id} className="story">
                        <Building2 />
                        <div>
                          <b>{p.name}</b>
                          <small>
                            {p.kind} ·{" "}
                            {places.find((d) => d.id === p.parent)?.name ||
                              p.code}
                          </small>
                        </div>
                      </article>
                    ))}
                </>
              ) : (
                <CampusMap />
              )}
            </>
          )}
          {page === 2 && (
            <>
              <button
                className="primary"
                onClick={() => {
                  toggle(!form);
                  say("");
                }}
              >
                {form ? <X /> : <Plus />}
                {form ? "Cancel" : "Report an item"}
              </button>
              {form && (
                <form
                  className="report"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    busy(true);
                    try {
                      await post(
                        "posts/save",
                        Object.fromEntries(new FormData(e.currentTarget)),
                        token,
                      );
                      toggle(false);
                      say(
                        "Sent for admin review. You’ll see it here after approval.",
                      );
                    } catch {
                      say("Couldn’t submit. Check your connection and retry.");
                    } finally {
                      busy(false);
                    }
                  }}
                >
                  <label>
                    Report type
                    <select name="type">
                      <option value="LOST">I lost an item</option>
                      <option value="FOUND">I found an item</option>
                    </select>
                  </label>
                  <label>
                    Item name
                    <input required name="title" maxLength={80} />
                  </label>
                  <label>
                    Location
                    <input name="locationLabel" required maxLength={100} />
                  </label>
                  <label>
                    Description
                    <textarea
                      name="description"
                      maxLength={600}
                      required
                      placeholder="Use fictional details only"
                    />
                  </label>
                  <button className="primary" disabled={loading}>
                    Submit for review <ArrowRight size={16} />
                  </button>
                </form>
              )}
              {notice && (
                <article className="story" role="status">
                  {notice}
                </article>
              )}
              {posts(items.length)}
            </>
          )}
          {page === 3 && stories(news.length)}
          {page === 4 && (
            <>
              <article className="story">
                <span className="tile">
                  <ShieldCheck />
                </span>
                <div>
                  <h3>{user.displayName}</h3>
                  <small>{user.verificationStatus} · Student</small>
                </div>
              </article>
              <p className="mapnote">
                Local browser preview. Your sample posts and updates reset when
                the server restarts.
              </p>
              <div className="places">
                <button onClick={() => go(2)}>
                  Lost & found <ChevronRight />
                </button>
                <button onClick={() => go(1)}>
                  Campus map <ChevronRight />
                </button>
              </div>
              <a href="/" target="_blank" className="switch" rel="noreferrer">
                Open administration <ArrowUpRight size={16} />
              </a>
            </>
          )}
        </div>
        <nav aria-label="Student navigation">
          {tabs.map(([label, Icon], i) => (
            <button
              key={label}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <span>
                <Icon size={21} />
              </span>
              {label}
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Student />);
