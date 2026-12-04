"use client";

// /admin/testimonials — guest reviews shown on the home page.

import { ResourceManager } from "./admin-ui";

export default function Testimonials() {
  return (
    <ResourceManager
      table="testimonials" title="Testimonials" singular="Review" orderBy="created_at" orderAsc={false}
      subtitle="Genuine guest feedback shown on the website. Add only real reviews."
      imageFolder="testimonials"
      defaults={{ guest_name: "", quote: "", location: "", is_active: true }}
      beforeSave={(v) => ({ ...v, location: v.location || null })}
      fields={[
        { name: "guest_name", label: "Guest name", type: "text", required: true, half: true },
        { name: "location", label: "City (optional)", type: "text", half: true },
        { name: "quote", label: "Review", type: "textarea", required: true },
        { name: "is_active", label: "Show on website", type: "checkbox" },
      ]}
      columns={[
        { key: "guest_name", label: "Guest", render: (r) => <><b>{r.guest_name}</b><small>{r.location || ""}</small></> },
        { key: "quote", label: "Review", render: (r) => <span className="clip">{r.quote}</span> },
      ]}
    />
  );
}
