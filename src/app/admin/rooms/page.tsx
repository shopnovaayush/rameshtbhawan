"use client";

// /admin/rooms — add, edit, hide, delete room categories.
// Leave the price empty to show "Price on request" on the website.

import { ResourceManager, slugify } from "./admin-ui";

export default function Rooms() {
  return (
    <ResourceManager
      table="rooms" title="Rooms" singular="Room" orderBy="created_at"
      subtitle="Room types guests can enquire about. Hidden rooms stay saved but disappear from the website."
      imageFolder="rooms"
      defaults={{ name: "", slug: "", short_description: "", description: "", price: "", max_guests: 2, bed_type: "", amenities: [], featured_image: "", is_active: true }}
      beforeSave={(v) => ({ ...v, slug: slugify(v.slug || v.name), featured_image: v.featured_image || null })}
      fields={[
        { name: "name", label: "Room name", type: "text", required: true },
        { name: "slug", label: "Web address (slug)", type: "text", half: true, help: "Auto-filled from the name if left empty." },
        { name: "price", label: "Price per night (₹)", type: "number", half: true, help: "Empty = “Price on request”." },
        { name: "max_guests", label: "Max guests", type: "number", half: true, required: true },
        { name: "bed_type", label: "Bed type", type: "text", half: true, help: "e.g. Double Bed" },
        { name: "short_description", label: "Short description", type: "text", help: "One line shown on the room card." },
        { name: "description", label: "Full description", type: "textarea" },
        { name: "amenities", label: "Amenities", type: "tags", help: "Separate with commas: Air Conditioning, Wi-Fi, Television" },
        { name: "featured_image", label: "Main photo", type: "image" },
        { name: "is_active", label: "Show on website", type: "checkbox" },
      ]}
      columns={[
        { key: "featured_image", label: "Photo", render: (r) => r.featured_image ? <img src={r.featured_image} alt="" className="mini" /> : <span className="muted">—</span> },
        { key: "name", label: "Room", render: (r) => <><b>{r.name}</b><small>{r.bed_type || "—"} · up to {r.max_guests} guests</small></> },
        { key: "price", label: "Price", render: (r) => (r.price ? `₹${Number(r.price).toLocaleString("en-IN")}` : "On request") },
      ]}
    />
  );
}
