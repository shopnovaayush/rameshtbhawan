"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser Supabase client used ONLY by the admin panel (/admin).
// Unlike the public-site client it keeps the login session, so an admin
// stays signed in across page reloads. Uses the public anon key only —
// what an admin may do is enforced by Row Level Security (see schema.sql).

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

export function getAdminClient(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "rb-admin-auth" },
    });
  }
  return client;
}

export const IMAGE_BUCKET = "hotel-images";
