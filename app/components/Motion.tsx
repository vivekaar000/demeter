import Image from "next/image";
import Link from "next/link";
import demeterMark from "@/app/brand/demeter-mark.png";

export function HeroScene({ restaurantCount }: { restaurantCount: number }) {
  return (
    <section className="sun-hero-static home-hero" aria-labelledby="home-hero-title">
      <div className="hero-contours" aria-hidden="true" />
      <div className="hero-static-copy">
        <p className="hero-location">Demeter restaurant guide</p>
        <h1 id="home-hero-title">Find the local side of Nashville.</h1>
        <p>Explore {restaurantCount.toLocaleString("en-US")} Nashville restaurants, each with a Demeter Score for local-vs-visitor fit.</p>
        <form className="search-field hero-search" action="/city/nashville" method="get">
          <label className="sr-only" htmlFor="hero-directory-search">Search Nashville restaurants</label>
          <input id="hero-directory-search" name="q" type="search" placeholder="Restaurant, cuisine, or neighborhood" />
          <button type="submit">Search directory</button>
          <Link className="text-link hero-map-link" href="/city/nashville/map">Explore map</Link>
        </form>
      </div>
      <div className="hero-static-art" aria-hidden="true"><span /><Image unoptimized src={demeterMark} alt="" width="718" height="718" priority /></div>
    </section>
  );
}

export function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
