import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/demeter/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "Demeter | Restaurant guide",
    template: "%s | Demeter",
  },
  description:
    "An AI-scored restaurant guide for finding places that fit repeat, everyday local life.",
  applicationName: "Demeter",
  icons: {
    icon: "/assets/demeter-logo-v2.png",
    shortcut: "/assets/demeter-logo-v2.png",
  },
  openGraph: {
    title: "Demeter",
    description: "Explore AI-scored restaurants by name, cuisine, neighborhood, and location.",
    type: "website",
    siteName: "Demeter",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Demeter restaurant guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Demeter",
    description: "Explore AI-scored restaurants by name, cuisine, neighborhood, and location.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
