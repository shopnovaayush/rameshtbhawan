# Ramesht Bhawan — Admin Panel Guide

Admin panel address: **https://YOUR-SITE/admin**

## One-time setup (10 minutes)
1. **Supabase project** — create a free one at supabase.com.
2. **Run the SQL** — Dashboard → SQL Editor → paste all of `supabase/schema.sql` → Run.
   Creates 7 tables, security rules (RLS), the `hotel-images` photo bucket and starter data.
3. **Create your login** — Dashboard → Authentication → Users → *Add user* → email + password → tick *Auto Confirm User*.
4. **Make that user an admin** — SQL Editor, run (use your email):
   ```sql
   insert into public.admin_users (user_id, email, role)
   select id, email, 'admin' from auth.users where email = 'YOUR_EMAIL@example.com'
   on conflict (user_id) do nothing;
   ```
5. **Environment variables** (Vercel → Settings → Environment Variables, and `.env.local`):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` → redeploy.
6. Open `/admin` and sign in.

## Database tables
| Table | What it stores |
|---|---|
| `hotel_settings` | Hotel name, logo, phone, WhatsApp, email, address, Maps link, check-in/out times, about text |
| `rooms` | Room types: name, slug, price (empty = "Price on request"), max guests, bed type, amenities, main photo, visible/hidden |
| `room_images` | Extra photos per room (table is ready; add via Supabase until a screen is built) |
| `gallery` | Gallery photos: title, category, order, visible/hidden |
| `testimonials` | Guest reviews, visible/hidden |
| `booking_inquiries` | Website enquiries: guest, phone, email, dates, guests, rooms, room type, request, status, private notes |
| `admin_users` | Who may enter the admin panel |

**Security:** visitors can only *read visible content* and *send an enquiry*. Everything else needs an admin login.
Photo uploads go to the public `hotel-images` bucket; only admins can upload or delete.

## Admin screens
- **Dashboard** — counts of new / contacted / confirmed / all enquiries, active rooms, gallery photos; latest 6 enquiries; upcoming confirmed arrivals.
- **Bookings** — filter by status, search by name/phone/email, open any enquiry to see all details, **Call**, **WhatsApp** (pre-filled message), **Email**, change status (new → contacted → confirmed / cancelled), private notes, delete, **Export CSV**.
- **Rooms** — add / edit / delete, show or hide, upload main photo, amenities as comma list.
- **Gallery** — upload photos, category, order number (1 = first), show or hide.
- **Testimonials** — add / edit / delete / hide guest reviews.
- **Hotel Settings** — logo, name, phone, WhatsApp, email, Maps link, address, timings, about text.
- **Sign out** and **View website** are in the sidebar. Works on mobile (menu button ☰).

## Files and where they go
| Download name | Put it at |
|---|---|
| `schema.sql` | `supabase/schema.sql` |
| `admin-client.ts` | `src/lib/supabase/admin-client.ts` |
| `admin-ui.tsx` | `src/app/admin/admin-ui.tsx` |
| `admin.css` | `src/app/admin/admin.css` |
| `admin-layout.tsx` | `src/app/admin/layout.tsx` |
| `admin-dashboard-page.tsx` | `src/app/admin/page.tsx` |
| `admin-bookings-page.tsx` | `src/app/admin/bookings/page.tsx` |
| `admin-rooms-page.tsx` | `src/app/admin/rooms/page.tsx` |
| `admin-gallery-page.tsx` | `src/app/admin/gallery/page.tsx` |
| `admin-testimonials-page.tsx` | `src/app/admin/testimonials/page.tsx` |
| `admin-settings-page.tsx` | `src/app/admin/settings/page.tsx` |
| `logo.webp` (and `logo.png`) | `public/images/logo.webp` |

Daily use: check **Bookings** → call/WhatsApp new enquiries → mark *contacted* → *confirmed*.
