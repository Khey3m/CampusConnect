import { createRoot } from "react-dom/client";
import { useState } from "react";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { allowed, type Account } from "./access.ts";
import "./styles.css";
import { login, Review } from "./Review.tsx";

export function App() {
  const [user, setUser] = useState<Account | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState("");
  return (
    <>
      <header className="bg-[#00472a] text-white px-6 py-5 flex items-center gap-3">
        <GraduationCap size={32} color="#f2c94c" />
        <strong className="text-xl">CampusConnect</strong>
        <span className="ml-auto text-sm">
          {import.meta.env.VITE_HOSTED === "1" ? "Online demo" : "Local demo"}
        </span>
      </header>
      <main
        className={
          allowed(user)
            ? "mx-auto max-w-6xl mt-5 p-4"
            : "mx-auto max-w-lg mt-16 p-6"
        }
      >
        <section className="bg-white rounded-3xl border border-[#dfeee3] shadow-sm p-8 space-y-5">
          <ShieldCheck className="text-[#006b3c]" size={40} />
          <h1 className="text-3xl font-bold">Administration</h1>
          {allowed(user) ? (
            <Review
              token={token}
              exit={() => {
                setUser(null);
                setToken("");
              }}
            />
          ) : (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  const session = await login(new FormData(e.currentTarget));
                  setToken(session.token);
                  setUser(session.user);
                  notify("");
                } catch {
                  notify("Check your demo credentials and connection.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              <p>Use a synthetic administrator account only.</p>
              <label className="block">
                Demo email
                <input required type="email" name="email" autoComplete="off" />
              </label>
              <label className="block">
                Demo password
                <input
                  required
                  type="password"
                  name="password"
                  autoComplete="off"
                />
              </label>
              <button disabled={busy} className="w-full">
                Sign in
              </button>
            </form>
          )}
          <p role="status">{message}</p>
        </section>
      </main>
    </>
  );
}
if (typeof document !== "undefined")
  createRoot(document.getElementById("root")!).render(<App />);
