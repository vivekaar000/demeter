"use client";

import { SiteFooter, SiteHeader } from "./components/SiteChrome";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="status-page sun-page-hero">
        <div className="page-sun" aria-hidden="true" />
        <p className="eyebrow">Page error</p>
        <h1>Demeter could not load this page.</h1>
        <p>Your account and saved data were not changed. Try the page again.</p>
        <button className="primary-link" type="button" onClick={reset}>Try again <span aria-hidden="true">↗</span></button>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
