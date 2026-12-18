import { createRoot } from "react-dom/client";
import { useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowRight,
  Smartphone,
  LoaderCircle,
} from "lucide-react";
import { Brand } from "./Brand";
import { allowed, type Account } from "./access";
import { login, Review } from "./Review";
import "./styles.css";

const online = import.meta.env.VITE_HOSTED === "1";
const preview =
  typeof location !== "undefined" && location.port === "5193" && !online;
export function App() {
  const [user, setUser] = useState<Account | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, show] = useState(false);
  const [message, notify] = useState("");
  if (allowed(user))
    return (
      <Review
        token={token}
        exit={() => {
          setUser(null);
          setToken("");
          show(false);
        }}
      />
    );
  return (
    <main className="login-shell">
      <aside className="poster">
        <Brand />
        <div className="intro">
          <div className="eyebrow">
            <i />
            ADMIN PORTAL
          </div>
          <h1>
            Your campus.
            <br />
            <em>One workspace.</em>
          </h1>
          <p>
            Review student requests, share updates and manage campus life in one
            place.
          </p>
        </div>
        <img src="/campus.png" alt="" />
      </aside>
      <section className="access">
        <Brand />
        <div className="login-panel">
          <span className="locktile">
            <ShieldCheck size={29} />
          </span>
          <h2>Welcome back</h2>
          <p>Sign in to your administrator account.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              notify("");
              try {
                const s = await login(new FormData(e.currentTarget));
                setUser(s.user);
                setToken(s.token);
              } catch {
                notify(
                  "Sign-in failed. Check your admin credentials and connection.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label htmlFor="email">Email address</label>
            <div className="field">
              <Mail />
              <input
                id="email"
                type="email"
                name="email"
                required
                autoComplete="username"
                placeholder="admin@example.invalid"
              />
            </div>
            <label htmlFor="password">Password</label>
            <div className="field">
              <LockKeyhole />
              <input
                id="password"
                type={visible ? "text" : "password"}
                name="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="iconbtn"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {message && <p role="alert">{message}</p>}
            <button className="primary" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle className="spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>
          <div className="demo-caption">
            <i />
            {online ? "Online" : "Local"} demo · Fictional accounts only
          </div>
          {preview && (
            <a className="switch" href="/app">
              <Smartphone size={17} /> Student preview <ArrowRight size={16} />
            </a>
          )}
        </div>
      </section>
    </main>
  );
}
if (typeof document !== "undefined")
  createRoot(document.getElementById("root")!).render(<App />);
