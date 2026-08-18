import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "../components/Motion";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";

export const metadata: Metadata = {
  title: "How Demeter works",
  description: "How the Demeter Score helps you find places rooted in repeat, everyday local life.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="page-hero about-hero sun-page-hero">
        <div className="page-sun" aria-hidden="true" />
        <p className="eyebrow">Purpose and method</p>
        <h1>A clearer way to choose where to eat.</h1>
        <p className="about-hero-copy">Every restaurant in the guide has a Demeter Score to help you find authentic neighborhood dining when you want the local side of the city, not the tourist default.</p>
        <Link className="text-link about-hero-action" href="/city/nashville">Browse the Nashville directory</Link>
        </section>
        <section className="about-body section-pad">
        <Reveal className="about-lead">
          <p>The name carries the myth. The product stays practical.</p>
        </Reveal>
        <div className="about-essay">
          <p>Demeter is named for the ancient Greek figure associated with grain, seasons, and the relationship between a place and the people it feeds. That idea lives in our red sun, pixel artwork, and visual language.</p>
          <p>The guide does something more literal. It gives you a clear way to browse a city by restaurant name, cuisine, neighborhood, and location, then compare places through one consistent measure of audience fit.</p>
          <blockquote>The Demeter Score measures neighborhood fit. It does not rate the food.</blockquote>
          <p>The Demeter Score is deterministic. It applies the same published rubric to every restaurant, using practical signals such as cuisine, price, location, nearby context, and clues about repeat local use. That consistency makes comparisons easier to understand.</p>
          <p>Each restaurant page also shows local and value cues: whether price and website details are available, how much supporting detail we could confirm, and when the listing was last checked. Missing details lower confidence rather than being hidden.</p>
          <p>The score is an estimate, not a promise about your experience, a food-quality rating, or a claim about who is welcome. Hours, prices, menus, and businesses change. Confirm the details with the restaurant before you go.</p>
        </div>
        <div className="about-signoff">
          <Image src="/assets/demeter-mark-sm.png" width="96" height="96" alt="" unoptimized />
          <div><span>Aarav Vivek</span><small>Guide and design</small></div>
          <strong>One score. A clearer choice.</strong>
        </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
