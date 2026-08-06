import Link from "next/link";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="status-page sun-page-hero">
        <div className="page-sun" aria-hidden="true" />
        <p className="eyebrow">404 / Page not found</p>
        <h1>This page is not on the map.</h1>
        <p>The address may be outdated, mistyped, or no longer part of the current site.</p>
        <Link className="primary-link" href="/city/nashville/map">Return to the live map <span aria-hidden="true">↗</span></Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
