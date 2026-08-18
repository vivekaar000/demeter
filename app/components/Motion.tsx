"use client";

import Image from "next/image";
import Link from "next/link";

export function HeroScene({ restaurantCount }: { restaurantCount: number }) {
  return (
    <section className="sun-hero-static home-hero" aria-labelledby="home-hero-title">
      <div className="hero-contours" aria-hidden="true" />
      <div className="hero-static-copy">
        <p className="hero-location">Demeter restaurant guide</p>
        <h1 id="home-hero-title">Find the local side of Nashville.</h1>
        <p>Explore {restaurantCount.toLocaleString("en-US")} Nashville restaurants, each with a Demeter Score for local-vs-visitor fit.</p>
        <div className="search-field hero-search">
          <Link className="search-row" href="/city/nashville/map" aria-label="Explore the Nashville restaurant guide">
            <span className="launch-city-name">Nashville</span>
            <span className="launch-city-action">Explore restaurants</span>
          </Link>
        </div>
      </div>
      <div className="hero-static-art" aria-hidden="true"><span /><Image unoptimized src="/assets/demeter-mark.png" alt="" width="718" height="718" priority /></div>
    </section>
  );
}

export function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
