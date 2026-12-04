"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

// /admin — overview: counts, newest enquiries, upcoming arrivals.

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAdminClient } from "@/lib/supabase/admin-client";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Dashboard() {
  const db = getAdminClient();
  const [s, setS] = useState<any>(null);

  useEffect(() => {
    (async () => {
      if (!db) return;
      const today = new Date().toISOString().slice(0, 10);
      const count = (t: string, f?: (q: any) => any) => {
        const q = db.from(t).select("*", { count: "exact", head: true });
        return (f ? f(q) : q).then((r: any) => r.count ?? 0);
      };
      const [fresh, contacted, confirmed, total, rooms, gallery, recent, arrivals] = await Promise.all([
        count("booking_inquiries", (q) => q.eq("status", "new")),
        count("booking_inquiries", (q) => q.eq("status", "contacted")),
        count("booking_inquiries", (q) => q.eq("status", "confirmed")),
        count("booking_inquiries"),
        count("rooms", (q) => q.eq("is_active", true)),
        count("gallery", (q) => q.eq("is_active", true)),
        db.from("booking_inquiries").select("*").order("created_at", { ascending: false }).limit(6).then((r: any) => r.data ?? []),
        db.from("booking_inquiries").select("*").eq("status", "confirmed").gte("check_in", today).order("check_in").limit(6).then((r: any) => r.data ?? []),
      ]);
      setS({ fresh, contacted, confirmed, total, rooms, gallery, recent, arrivals });
    })();
  }, [db]);

  if (!s) return <p className="muted">Loading…</p>;

  const stats = [
    { label: "New enquiries", v: s.fresh, hint: "Need a call back", href: "/admin/bookings", hot: s.fresh > 0 },
    { label: "Contacted", v: s.contacted, hint: "Waiting for guest" },
    { label: "Confirmed", v: s.confirmed, hint: "Booked" },
    { label: "All enquiries", v: s.total, hint: "Since launch" },
    { label: "Active rooms", v: s.rooms, hint: "Shown on website", href: "/admin/rooms" },
    { label: "Gallery photos", v: s.gallery, hint: "Shown on website", href: "/admin/gallery" },
  ];

  return (
    <div>
      <div className="pagehead"><div><h1>Dashboard</h1><p>A quick look at how the hotel website is doing.</p></div></div>
      <div className="stats">
        {stats.map((x) => {
          const body = <div className={`card stat ${x.hot ? "hot" : ""}`}><small>{x.label}</small><b>{x.v}</b><span>{x.hint}</span></div>;
          return x.href ? <Link key={x.label} href={x.href}>{body}</Link> : <div key={x.label}>{body}</div>;
        })}
      </div>
      <div className="two">
        <div className="card pad">
          <h2>Latest enquiries</h2>
          {s.recent.length === 0 ? <p className="muted">No enquiries yet.</p> : s.recent.map((b: any) => (
            <Link href="/admin/bookings" key={b.id} className="row">
              <div><b>{b.guest_name}</b><small>{b.room_type || "Any room"} · {fmt(b.check_in)} → {fmt(b.check_out)}</small></div>
              <span className={`pill ${b.status}`}>{b.status}</span>
            </Link>
          ))}
        </div>
        <div className="card pad">
          <h2>Upcoming confirmed arrivals</h2>
          {s.arrivals.length === 0 ? <p className="muted">No confirmed arrivals coming up.</p> : s.arrivals.map((b: any) => (
            <div key={b.id} className="row">
              <div><b>{b.guest_name}</b><small>{b.rooms_requested} room(s) · {b.guests} guest(s) · {b.phone}</small></div>
              <span>{fmt(b.check_in)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
