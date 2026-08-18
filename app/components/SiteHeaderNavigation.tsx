"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

const navigation = [
  ["Directory", "/city/nashville"],
  ["How it works", "/about"],
  ["Explore map", "/city/nashville/map"],
] as const;

function canonicalPath(pathname: string): string {
  return pathname.replace(/^\/(?:es|fr|it)(?=\/)/, "");
}

function isCurrentPage(pathname: string, href: string): boolean {
  const current = canonicalPath(pathname);
  if (href === "/city/nashville") {
    return current === href || (current.startsWith(`${href}/`) && current !== "/city/nashville/map");
  }
  return current === href;
}

export function SiteHeaderNavigation() {
  const pathname = usePathname();
  const locale = pathname.match(/^\/(es|fr|it)(?:\/|$)/)?.[1] ?? "en";
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function closeMobileNavigation() {
    setMobileNavigationOpen(false);
  }

  function focusMainContent(event: MouseEvent<HTMLAnchorElement>) {
    const mainContent = document.getElementById("main-content");
    if (!mainContent) return;
    event.preventDefault();
    const url = new URL(window.location.href);
    url.hash = "main-content";
    window.history.replaceState(window.history.state, "", url);
    mainContent.focus({ preventScroll: true });
    mainContent.scrollIntoView({ block: "start", behavior: "auto" });
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={focusMainContent}>Skip to main content</a>
      <header className="site-header" lang="en">
        <Link className="brand" href="/" aria-label="Demeter home" aria-current={pathname === "/" ? "page" : undefined}>
          <Image className="brand-logo" src="/assets/demeter-logo-v2.png" width="256" height="256" alt="" priority unoptimized />
          <span>Demeter</span>
        </Link>
        <div className="header-actions">
          <nav className="desktop-nav" aria-label="Primary navigation">
            {navigation.map(([label, href]) => <Link key={href} href={href} aria-current={isCurrentPage(pathname, href) ? "page" : undefined}>{label}</Link>)}
          </nav>
          <div className="mobile-nav">
            <button className="mobile-nav-trigger" type="button" aria-controls="mobile-navigation" aria-expanded={mobileNavigationOpen} onClick={() => setMobileNavigationOpen((open) => !open)}>Menu</button>
            <nav id="mobile-navigation" data-open={mobileNavigationOpen} aria-label="Mobile navigation">
              {navigation.map(([label, href]) => <Link key={href} href={href} aria-current={isCurrentPage(pathname, href) ? "page" : undefined} onClick={closeMobileNavigation}>{label}</Link>)}
            </nav>
          </div>
          <ThemeToggle />
        </div>
      </header>
    </>
  );
}
