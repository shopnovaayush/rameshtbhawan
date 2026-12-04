"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

// Shared building blocks for every admin page:
//   • useToast        – small success / error messages
//   • ImageField      – upload a photo to Supabase Storage (or paste a URL)
//   • ResourceManager – generic list + add/edit/delete screen, used by
//                       Rooms, Gallery and Testimonials

import { useCallback, useEffect, useState } from "react";
import { getAdminClient, IMAGE_BUCKET } from "@/lib/supabase/admin-client";

export function useToast() {
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null);
  const show = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 3500);
  }, []);
  const node = toast ? <div className={`toast ${toast.err ? "err" : ""}`}>{toast.msg}</div> : null;
  return { show, node };
}

export function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function ImageField({
  value, onChange, folder,
}: { value: string; onChange: (v: string) => void; folder: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function upload(file: File) {
    const db = getAdminClient();
    if (!db) return;
    if (!file.type.startsWith("image/")) return setErr("Please choose an image file.");
    if (file.size > 5 * 1024 * 1024) return setErr("Image must be under 5 MB.");
    setBusy(true); setErr("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await db.storage.from(IMAGE_BUCKET).upload(path, file, { cacheControl: "31536000" });
    if (error) setErr(error.message);
    else onChange(db.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl);
    setBusy(false);
  }

  return (
    <div className="imgfield">
      {value ? <img src={value} alt="Preview" className="thumb" /> : <div className="thumb empty">No image</div>}
      <div className="imgctl">
        <label className="btn">
          {busy ? "Uploading…" : "Upload photo"}
          <input type="file" accept="image/*" hidden disabled={busy}
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {value && <button type="button" className="btn ghost" onClick={() => onChange("")}>Remove</button>}
        <input className="input" placeholder="…or paste an image URL / path" value={value} onChange={(e) => onChange(e.target.value)} />
        {err && <small className="error">{err}</small>}
      </div>
    </div>
  );
}

export type FieldDef = {
  name: string; label: string;
  type: "text" | "textarea" | "number" | "select" | "checkbox" | "image" | "tags";
  options?: string[]; required?: boolean; help?: string; half?: boolean;
};
export type ColumnDef = { key: string; label: string; render?: (row: any) => React.ReactNode };

export function ResourceManager({
  table, title, subtitle, singular, fields, columns, orderBy, orderAsc = true, defaults, imageFolder,
  beforeSave, toggleField = "is_active",
}: {
  table: string; title: string; subtitle: string; singular: string;
  fields: FieldDef[]; columns: ColumnDef[]; orderBy: string; orderAsc?: boolean;
  defaults: Record<string, any>; imageFolder: string;
  beforeSave?: (v: Record<string, any>) => Record<string, any>;
  toggleField?: string;
}) {
  const db = getAdminClient();
  const { show, node } = useToast();
  const [rows, setRows] = useState<any[] | null>(null);
  const [edit, setEdit] = useState<Record<string, any> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!db) return;
    const { data, error } = await db.from(table).select("*").order(orderBy, { ascending: orderAsc });
    if (error) show(error.message, true);
    setRows(data ?? []);
  }, [db, table, orderBy, orderAsc, show]);

  useEffect(() => { load(); }, [load]);

  function open(row?: any) {
    const base = row ? { ...row } : { ...defaults };
    fields.forEach((f) => { if (f.type === "tags") base[f.name] = (base[f.name] ?? []).join(", "); });
    setEdit(base);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!db || !edit) return;
    setSaving(true);
    let v: Record<string, any> = { ...edit };
    fields.forEach((f) => {
      if (f.type === "tags") v[f.name] = String(v[f.name] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      if (f.type === "number") v[f.name] = v[f.name] === "" || v[f.name] == null ? null : Number(v[f.name]);
    });
    if (beforeSave) v = beforeSave(v);
    const { id, created_at, updated_at, ...payload } = v;
    const res = id ? await db.from(table).update(payload).eq("id", id) : await db.from(table).insert(payload);
    setSaving(false);
    if (res.error) return show(res.error.message, true);
    show(id ? `${singular} updated` : `${singular} added`);
    setEdit(null); load();
  }

  async function remove(row: any) {
    if (!db || !confirm(`Delete this ${singular.toLowerCase()}? This cannot be undone.`)) return;
    const { error } = await db.from(table).delete().eq("id", row.id);
    if (error) return show(error.message, true);
    show(`${singular} deleted`); load();
  }

  async function toggle(row: any) {
    if (!db) return;
    const { error } = await db.from(table).update({ [toggleField]: !row[toggleField] }).eq("id", row.id);
    if (error) return show(error.message, true);
    load();
  }

  const set = (n: string, val: any) => setEdit((p) => ({ ...(p as object), [n]: val }));

  return (
    <div>
      <div className="pagehead">
        <div><h1>{title}</h1><p>{subtitle}</p></div>
        <button className="btn primary" onClick={() => open()}>+ Add {singular}</button>
      </div>

      <div className="card tablewrap">
        {rows === null ? <p className="muted pad">Loading…</p> : rows.length === 0 ? (
          <p className="muted pad">No {title.toLowerCase()} yet. Click “Add {singular}”.</p>
        ) : (
          <table>
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Visible</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? "—")}</td>)}
                  <td>
                    <button className={`pill ${r[toggleField] ? "ok" : "off"}`} onClick={() => toggle(r)}
                      title="Click to show / hide on the website">{r[toggleField] ? "Shown" : "Hidden"}</button>
                  </td>
                  <td className="actions">
                    <button className="btn sm" onClick={() => open(r)}>Edit</button>
                    <button className="btn sm danger" onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {edit && (
        <div className="modalbg" onClick={() => setEdit(null)}>
          <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2>{edit.id ? `Edit ${singular}` : `Add ${singular}`}</h2>
            <div className="formgrid">
              {fields.map((f) => (
                <label key={f.name} className={`field ${f.half ? "half" : ""}`}>
                  <span>{f.label}{f.required && " *"}</span>
                  {f.type === "textarea" ? <textarea className="input" rows={4} required={f.required} value={edit[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
                  : f.type === "select" ? <select className="input" value={edit[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
                  : f.type === "checkbox" ? <input type="checkbox" checked={!!edit[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                  : f.type === "image" ? <ImageField value={edit[f.name] ?? ""} onChange={(v) => set(f.name, v)} folder={imageFolder} />
                  : <input className="input" type={f.type === "number" ? "number" : "text"} step="any" required={f.required} value={edit[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />}
                  {f.help && <small className="muted">{f.help}</small>}
                </label>
              ))}
            </div>
            <div className="modalfoot">
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
            </div>
          </form>
        </div>
      )}
      {node}
    </div>
  );
}
