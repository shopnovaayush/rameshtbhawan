"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

// /admin/bookings — every enquiry from the website booking form.
// Search, filter by status, call / WhatsApp the guest, change status,
// keep private notes, delete, export to CSV.

import { useCallback, useEffect, useMemo, useState } from "react";
import { getAdminClient } from "@/lib/supabase/admin-client";
import { useToast } from "./admin-ui";

const STATUSES = ["new", "contacted", "confirmed", "cancelled"] as const;
const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const nights = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 864e5);
const waNumber = (p: string) => { const d = p.replace(/\D/g, ""); return d.length === 10 ? "91" + d : d; };

export default function Bookings() {
  const db = getAdminClient();
  const { show, node } = useToast();
  const [rows, setRows] = useState<any[] | null>(null);
  const [tab, setTab] = useState<string>("all");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<any | null>(null);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db.from("booking_inquiries").select("*").order("created_at", { ascending: false });
    if (error) show(error.message, true);
    setRows(data ?? []);
  }, [db, show]);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows?.length ?? 0 };
    STATUSES.forEach((s) => (c[s] = rows?.filter((r) => r.status === s).length ?? 0));
    return c;
  }, [rows]);

  const list = useMemo(() => (rows ?? []).filter((r) =>
    (tab === "all" || r.status === tab) &&
    (!q || `${r.guest_name} ${r.phone} ${r.email} ${r.room_type}`.toLowerCase().includes(q.toLowerCase()))), [rows, tab, q]);

  function open(r: any) { setSel(r); setNotes(r.admin_notes ?? ""); }

  async function patch(id: string, values: Record<string, any>, msg: string) {
    if (!db) return;
    const { error } = await db.from("booking_inquiries").update(values).eq("id", id);
    if (error) return show(error.message, true);
    show(msg); setSel((p: any) => (p ? { ...p, ...values } : p)); load();
  }

  async function remove(r: any) {
    if (!db || !confirm(`Delete the enquiry from ${r.guest_name}? This cannot be undone.`)) return;
    const { error } = await db.from("booking_inquiries").delete().eq("id", r.id);
    if (error) return show(error.message, true);
    show("Enquiry deleted"); setSel(null); load();
  }

  function exportCsv() {
    const head = ["Received", "Name", "Phone", "Email", "Check-in", "Check-out", "Guests", "Rooms", "Room type", "Status", "Request", "Notes"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const body = list.map((r) => [r.created_at, r.guest_name, r.phone, r.email, r.check_in, r.check_out, r.guests, r.rooms_requested, r.room_type, r.status, r.special_request, r.admin_notes].map(esc).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" }));
    a.download = `ramesht-bhawan-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div>
      <div className="pagehead">
        <div><h1>Bookings</h1><p>Enquiries sent from the website. Call the guest, then update the status.</p></div>
        <button className="btn" onClick={exportCsv} disabled={!list.length}>Export CSV</button>
      </div>

      <div className="tabs">
        {["all", ...STATUSES].map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)} <i>{counts[t]}</i></button>
        ))}
        <input className="input search" placeholder="Search name, phone, email…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="card tablewrap">
        {rows === null ? <p className="muted pad">Loading…</p> : list.length === 0 ? <p className="muted pad">No enquiries found.</p> : (
          <table>
            <thead><tr><th>Guest</th><th>Stay</th><th>Room</th><th>Received</th><th>Status</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="click" onClick={() => open(r)}>
                  <td><b>{r.guest_name}</b><small>{r.phone}</small></td>
                  <td>{fmt(r.check_in)} → {fmt(r.check_out)}<small>{nights(r.check_in, r.check_out)} night(s) · {r.guests} guest(s)</small></td>
                  <td>{r.room_type || "Any"}<small>{r.rooms_requested} room(s)</small></td>
                  <td>{fmt(r.created_at)}</td>
                  <td><span className={`pill ${r.status}`}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {sel && (
        <div className="modalbg" onClick={() => setSel(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{sel.guest_name} <span className={`pill ${sel.status}`}>{sel.status}</span></h2>
            <dl className="detail">
              <dt>Phone</dt><dd>{sel.phone}</dd>
              <dt>Email</dt><dd>{sel.email || "—"}</dd>
              <dt>Stay</dt><dd>{fmt(sel.check_in)} → {fmt(sel.check_out)} ({nights(sel.check_in, sel.check_out)} nights)</dd>
              <dt>Guests / Rooms</dt><dd>{sel.guests} guest(s), {sel.rooms_requested} room(s)</dd>
              <dt>Room type</dt><dd>{sel.room_type || "Any"}</dd>
              <dt>Special request</dt><dd>{sel.special_request || "—"}</dd>
              <dt>Received</dt><dd>{new Date(sel.created_at).toLocaleString("en-IN")}</dd>
            </dl>
            <div className="btnrow">
              <a className="btn primary" href={`tel:${sel.phone}`}>Call</a>
              <a className="btn wa" target="_blank" rel="noreferrer"
                href={`https://wa.me/${waNumber(sel.phone)}?text=${encodeURIComponent(`Hello ${sel.guest_name}, thank you for your enquiry at Ramesht Bhawan for ${fmt(sel.check_in)} – ${fmt(sel.check_out)}.`)}`}>WhatsApp</a>
              {sel.email && <a className="btn" href={`mailto:${sel.email}`}>Email</a>}
            </div>
            <label className="field"><span>Change status</span>
              <div className="btnrow">
                {STATUSES.map((s) => (
                  <button key={s} className={`btn sm ${sel.status === s ? "primary" : ""}`} onClick={() => patch(sel.id, { status: s }, `Marked ${s}`)}>{s}</button>
                ))}
              </div></label>
            <label className="field"><span>Private notes (guests never see this)</span>
              <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
            <div className="modalfoot">
              <button className="btn danger" onClick={() => remove(sel)}>Delete</button>
              <span style={{ flex: 1 }} />
              <button className="btn ghost" onClick={() => setSel(null)}>Close</button>
              <button className="btn primary" onClick={() => patch(sel.id, { admin_notes: notes || null }, "Notes saved")}>Save notes</button>
            </div>
          </div>
        </div>
      )}
      {node}
    </div>
  );
}
