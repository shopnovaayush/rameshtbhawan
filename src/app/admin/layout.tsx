"use client";

// /admin shell: login screen, admin check, sidebar navigation.
// Only people listed in the admin_users table (see schema.sql) get in.

import "./admin.css";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getAdminClient } from "@/lib/supabase/admin-client";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "▦" },
  { href: "/admin/bookings", label: "Bookings", icon: "✉" },
  { href: "/admin/rooms", label: "Rooms", icon: "⌂" },
  { href: "/admin/gallery", label: "Gallery", icon: "▣" },
  { href: "/admin/testimonials", label: "Testimonials", icon: "❝" },
  { href: "/admin/settings", label: "Hotel Settings", icon: "⚙" },
];

type State = "loading" | "nosupabase" | "login" | "denied" | "ready";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const db = getAdminClient();
  const path = usePathname();
  const [state, setState] = useState<State>(db ? "loading" : "nosupabase");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);

  async function check() {
    if (!db) return;
    const { data } = await db.auth.getSession();
    const user = data.session?.user;
    if (!user) return setState("login");
    const { data: row } = await db.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    setEmail(user.email ?? "");
    setState(row ? "ready" : "denied");
  }

  useEffect(() => { check(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    setBusy(true); setErr("");
    const { error } = await db.auth.signInWithPassword({ email, password: pass });
    setBusy(false);
    if (error) return setErr("Wrong email or password.");
    setPass(""); check();
  }

  async function logout() { await db?.auth.signOut(); setState("login"); }

  if (state === "loading") return <div className="adm center"><p className="muted">Loading…</p></div>;

  if (state === "nosupabase") return (
    <div className="adm center"><div className="card loginbox">
      <h1>Admin not connected</h1>
      <p className="muted">Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your environment variables, then redeploy.</p>
    </div></div>
  );

  if (state === "login" || state === "denied") return (
    <div className="adm center">
      <form className="card loginbox" onSubmit={login}>
        <img src="/images/logo.webp" alt="Ramesht Bhawan" className="loginlogo" />
        <h1>Admin Login</h1>
        {state === "denied" && (
          <p className="error">This account is not an admin. Ask the owner to add it to the admin_users table.
            {" "}<button type="button" className="link" onClick={logout}>Sign out</button></p>
        )}
        <label className="field"><span>Email</span>
          <input className="input" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Password</span>
          <input className="input" type="password" required autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        {err && <p className="error">{err}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );

  return (
    <div className="adm">
      <aside className={`side ${menu ? "open" : ""}`}>
        <img src="/images/logo.webp" alt="Ramesht Bhawan" className="sidelogo" />
        <nav>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenu(false)}
              className={path === n.href || (n.href !== "/admin" && path.startsWith(n.href)) ? "active" : ""}>
              <span>{n.icon}</span>{n.label}
            </Link>
          ))}
        </nav>
        <div className="sidefoot">
          <a href="/" target="_blank" rel="noreferrer">View website ↗</a>
          <small>{email}</small>
          <button className="btn ghost sm" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
          <b>Ramesht Bhawan · Admin</b>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
