import Link from "next/link";
import { SiteHeaderNavigation } from "./SiteHeaderNavigation";

export function SiteHeader() {
  return <SiteHeaderNavigation />;
}

export function SiteFooter() {
  return (
    <footer className="site-footer" lang="en">
      <div className="footer-brand">
        <span>Demeter</span>
        <small>A guide to the local side of the city.</small>
      </div>
      <nav aria-label="Footer navigation">
        <Link href="/city/nashville/map">Explore Nashville</Link>
        <Link href="/city/nashville">Nashville directory</Link>
        <Link href="/about">How Demeter works</Link>
        <a href="mailto:hello@demeter.guide">Contact</a>
      </nav>
      <div className="footer-note">
        <span>Nashville, Tennessee</span>
        <small>Every Nashville restaurant in the guide has the same six-clue score.</small>
      </div>
    </footer>
  );
}
