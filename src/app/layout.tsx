import SiteFrame from "@/components/SiteFrame";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default:
      "Brand Hub - Quality, Comfort & Style for Every Space.",
    template: "%s | Brand Hub",
  },
  description:
    "Brand Hub is a trusted men's clothing store in Ghazipur, Uttar Pradesh. Shop quality shirts, T-shirts, jeans, trousers, ethnic wear and men's fashion accessories at competitive prices.",
  keywords: [
    "Men's Clothing Store", "Men's Fashion Ghazipur", "Men's Wear Supplier", "Shirts", "T-Shirts", "Jeans", "Trousers", "Ethnic Wear", "Men's Accessories",
    "Clothing Shop in Ghazipur", "Best Clothing Store in Ghazipur", "Fashion Store in Ghazipur", "Garment Shop in Ghazipur", "Clothes Shop Near Me",
    "Men's Clothing Supplier in Ghazipur", "Casual Wear", "Formal Wear", "Wholesale Men's Clothing", "Trusted Clothing Brand", "Fashion Store in Uttar Pradesh",
    "Affordable Men's Clothing", "Branded Men's Clothing", "Quality Men's Wear", "Retail Clothing Store", "Brand Hub",
  ],
  authors: [{ name: "Brand Hub" }],
  creator: "Brand Hub",
  publisher: "Brand Hub",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://meeraenterprises.in",
  ),
  alternates: { canonical: "/" },
  icons: {
    icon: [{ url: "/brand-hub-logo.png", type: "image/png" }],
    apple: [{ url: "/brand-hub-logo.png", type: "image/png" }],
    shortcut: "/brand-hub-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Brand Hub",
    title:     "Brand Hub - Quality Men's Clothing & Style",
    description:
      "Trusted men's clothing store serving Ghazipur and Uttar Pradesh with quality shirts, jeans, trousers and fashion accessories.",
    images: [
      {
        url: "/brand-hub-logo.png",
        width: 512,
        height: 512,
        alt: "Brand Hub Logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Brand Hub | Men's Clothing Store in Ghazipur",
    description:
      "Shop shirts, T-shirts, jeans, trousers, ethnic wear and men's accessories from Brand Hub.",
    images: ["/brand-hub-logo.png"],
  },
  robots: { index: true, follow: true },
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://meeraenterprises.in";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": ["Organization", "LocalBusiness"],
  "@id": `${siteUrl}/#organization`,
  name: "Brand Hub",
  url: siteUrl,
  logo: {
    "@type": "ImageObject",
    url: `${siteUrl}/brand-hub-logo.png`,
    width: 512,
    height: 512,
  },
  image: `${siteUrl}/brand-hub-logo.png`,
  description:
    "Trusted men's clothing store in Ghazipur, Uttar Pradesh, offering shirts, T-shirts, jeans, trousers, ethnic wear and men's accessories.",
  foundingDate: "2021",
  telephone: "+91-6394421220",
  email: "fa570040@gmail.com",
  priceRange: "$$",
  openingHours: "Mo-Sa 09:00-19:00",
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+91-6394421220",
    contactType: "sales",
    areaServed: "IN",
    availableLanguage: ["English", "Hindi"],
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Laal Darwaza, Barbarahana",
    addressLocality: "Ghazipur",
    addressRegion: "Uttar Pradesh",
    postalCode: "233001",
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 25.5878,
    longitude: 83.5783,
  },
  sameAs: [
    "https://www.facebook.com/",
    "https://www.instagram.com",
    "https://www.indiamart.com/",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  void children;
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full bg-white text-[#111] antialiased">
        {/* <div style={{ fontFamily: "sans-serif", color: "#111", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>Please contact to developer</p>
          <p style={{ fontSize: "1.5rem" }}>📞 7239066492</p>
        </div> */}
        <SiteFrame>
          {children}
        </SiteFrame>
      </body>
    </html>
  );
}
