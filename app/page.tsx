import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { releaseCoverage } from "@/lib/demeter/release-catalog";
import { HeroScene, Reveal } from "./components/Motion";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";

export const metadata: Metadata = {
  title: { absolute: "Demeter | Nashville restaurant guide" },
  description: "Find Nashville restaurants that lean local, with a clear Demeter Score for local-vs-visitor fit.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <HeroScene restaurantCount={releaseCoverage.applicationRestaurants} />
        <section className="manifesto section-pad">
        <Reveal className="manifesto-copy">
          <p className="manifesto-kicker">A clearer guide before you browse</p>
          <h2>Go where the neighborhood goes.</h2>
          <p>Demeter gives every restaurant the same six-clue score for local-vs-visitor fit, then puts practical details like price, neighborhood, confidence, and freshness beside it. Use the guide to find authentic neighborhood dining when the tourist default is not what you want. It does not rate food quality.</p>
          <Link className="text-link" href="/city/nashville/map">Browse Nashville restaurants</Link>
        </Reveal>
        <div className="factor-seal" aria-label={`${releaseCoverage.applicationRestaurants.toLocaleString("en-US")} Nashville restaurants in the guide`}>
          <span>Nashville guide</span><strong>{releaseCoverage.applicationRestaurants.toLocaleString("en-US")}</strong><small>Nashville restaurants</small>
        </div>
        </section>
        <section className="home-guide section-pad" aria-labelledby="home-guide-title">
        <div>
          <p className="eyebrow">Find your way</p>
          <h2 id="home-guide-title">Start with what you know.</h2>
        </div>
        <div className="home-guide-list">
          <article><h3>Search by name</h3><p>Look up a restaurant directly, then get directions or visit its official site.</p><Link href="/city/nashville#directory-search">Search the directory</Link></article>
          <article><h3>Read the local cues</h3><p>See the score alongside price, listing completeness, and plain-language confidence cues.</p><Link href="/city/nashville">Compare restaurants</Link></article>
          <article><h3>Explore neighborhoods</h3><p>Use the map, score filters, and directory together to find the right fit.</p><Link href="/city/nashville/map">Open the neighborhood map</Link></article>
        </div>
        </section>
        <section className="closing section-pad">
        <div className="closing-sun" aria-hidden="true" />
        <Reveal className="closing-inner">
          <Image src="/assets/demeter-mark-sm.png" width="128" height="128" alt="" unoptimized />
          <h2>Nashville is ready to explore.</h2>
          <Link className="primary-link" href="/city/nashville/map">Explore Nashville</Link>
        </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
