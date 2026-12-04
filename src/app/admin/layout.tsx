import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import { getHotelSettings } from "@/lib/data";
import { buildContact } from "@/lib/contact";
import { hotelConfig } from "@/lib/hotel-config";

export const revalidate = 60;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#5c1420",
};

export const metadata: Metadata = {
  metadataBase: new URL(hotelConfig.siteUrl),
  title: {
    default: "Ramesht Bhawan — Comfortable Hotel Stay in Ayodhya",
    template: "%s | Ramesht Bhawan, Ayodhya",
  },
  description:
    "Ramesht Bhawan, Ayodhya — a premium and comfortable stay for pilgrims, families, couples and travellers. Send a booking enquiry online.",
  openGraph: {
    type: "website",
    siteName: "Ramesht Bhawan",
    title: "Ramesht Bhawan — Hotel in Ayodhya",
    description: "A comfortable stay in Ayodhya. Send a booking enquiry online.",
    images: ["/images/ramesht-bhawan-front.webp"],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getHotelSettings();
  const contact = buildContact(settings);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: contact.name,
    description: contact.description,
    telephone: contact.phone || undefined,
    email: contact.email || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: contact.address,
      addressLocality: hotelConfig.city,
      addressRegion: hotelConfig.state,
      addressCountry: "IN",
    },
  };

  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SiteChrome contact={contact}>{children}</SiteChrome>
      </body>
    </html>
  );
}
