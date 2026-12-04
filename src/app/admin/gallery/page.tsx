"use client";

// /admin/gallery — photos on the Gallery page. Lower "Order" number = earlier.

import { ResourceManager } from "./admin-ui";

const CATS = ["Hotel", "Rooms", "Exterior", "Interiors", "Amenities", "Nearby Ayodhya"];

export default function Gallery() {
  return (
    <ResourceManager
      table="gallery" title="Gallery" singular="Photo" orderBy="sort_order"
      subtitle="Photos shown on the website gallery. Use the Order number to arrange them."
      imageFolder="gallery"
      defaults={{ title: "", image_url: "", category: "Hotel", alt_text: "", sort_order: 0, is_active: true }}
      beforeSave={(v) => ({ ...v, sort_order: v.sort_order ?? 0, alt_text: v.alt_text || v.title })}
      fields={[
        { name: "image_url", label: "Photo", type: "image", required: true },
        { name: "title", label: "Title", type: "text", required: true, half: true },
        { name: "category", label: "Category", type: "select", options: CATS, half: true },
        { name: "alt_text", label: "Description for search engines / screen readers", type: "text", help: "Defaults to the title." },
        { name: "sort_order", label: "Order", type: "number", half: true, help: "1 shows first." },
        { name: "is_active", label: "Show on website", type: "checkbox", half: true },
      ]}
      columns={[
        { key: "image_url", label: "Photo", render: (r) => <img src={r.image_url} alt="" className="mini" /> },
        { key: "title", label: "Title", render: (r) => <><b>{r.title}</b><small>{r.category}</small></> },
        { key: "sort_order", label: "Order" },
      ]}
    />
  );
}
