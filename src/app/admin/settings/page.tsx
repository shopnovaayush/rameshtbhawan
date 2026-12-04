"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

// /admin/settings — hotel name, logo, contact details, timings, description.

import { useEffect, useState } from "react";
import { getAdminClient } from "@/lib/supabase/admin-client";
import { ImageField, useToast } from "./admin-ui";

export default function Settings() {
  const db = getAdminClient();
  const { show, node } = useToast();
  const [v, setV] = useState<Record<string, any> | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (!db) return;
      const { data } = await db.from("hotel_settings").select("*").limit(1).maybeSingle();
      setV(data ?? { hotel_name: "Ramesht Bhawan", address: "" });
    })();
  }, [db]);

  if (!v) return <p className="muted">Loading…</p>;
  const set = (k: string, val: string) => setV({ ...v, [k]: val });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !v) return;
    setSaving(true);
    const { id, updated_at, ...rest } = v;
    const payload = { ...rest, whatsapp: String(rest.whatsapp ?? "").replace(/\D/g, "") || null };
    const res = id ? await db.from("hotel_settings").update(payload).eq("id", id) : await db.from("hotel_settings").insert(payload);
    setSaving(false);
    show(res.error ? res.error.message : "Settings saved", !!res.error);
  }

  const T = (k: string, label: string, help?: string, half = true) => (
    <label className={`field ${half ? "half" : ""}`}><span>{label}</span>
      <input className="input" value={v[k] ?? ""} onChange={(e) => set(k, e.target.value)} />{help && <small className="muted">{help}</small>}</label>
  );

  return (
    <form onSubmit={save}>
      <div className="pagehead"><div><h1>Hotel Settings</h1><p>Basic details about the hotel.</p></div>
        <button className="btn primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
      <div className="card pad formgrid">
        {T("hotel_name", "Hotel name", undefined, false)}
        <label className="field"><span>Logo</span><ImageField value={v.logo_url ?? ""} onChange={(x) => set("logo_url", x)} folder="branding" /></label>
        {T("phone", "Phone number", "With country code, e.g. +918299867162")}
        {T("whatsapp", "WhatsApp number", "Digits only with country code, e.g. 918299867162")}
        {T("email", "Email")}
        {T("google_maps_url", "Google Maps link", "Paste the Share link from Google Maps")}
        {T("address", "Address", undefined, false)}
        {T("check_in_time", "Check-in time", "e.g. 12:00 PM")}
        {T("check_out_time", "Check-out time", "e.g. 11:00 AM")}
        <label className="field"><span>About the hotel</span>
          <textarea className="input" rows={4} value={v.description ?? ""} onChange={(e) => set("description", e.target.value)} /></label>
      </div>
      {node}
    </form>
  );
}
