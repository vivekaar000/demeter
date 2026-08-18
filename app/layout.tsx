import type { Metadata } from "next";
import { SITE_ORIGIN } from "@/lib/demeter/site";
import "./globals.css";

const themeBootstrapScript = `(() => {
  try {
    const storedTheme = window.localStorage.getItem("demeter-theme");
    const theme = storedTheme === "dark" ? "dark" : "light";
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
  } catch {
    document.documentElement.dataset.theme = "light";
    document.documentElement.style.colorScheme = "light";
  }
})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "Demeter | Restaurant guide",
    template: "%s | Demeter",
  },
  description:
    "A restaurant guide for finding places rooted in repeat, everyday local life, with a clear Demeter Score for local-vs-visitor fit.",
  applicationName: "Demeter",
  icons: {
    icon: "/assets/demeter-logo-v2.png",
    shortcut: "/assets/demeter-logo-v2.png",
  },
  openGraph: {
    title: "Demeter",
    description: "Explore restaurants by name, cuisine, neighborhood, and location, with a clear Demeter Score for local-vs-visitor fit.",
    type: "website",
    siteName: "Demeter",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Demeter restaurant guide" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Demeter",
    description: "Explore restaurants by name, cuisine, neighborhood, and location, with a clear Demeter Score for local-vs-visitor fit.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
