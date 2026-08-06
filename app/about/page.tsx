import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "../components/Motion";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";

export const metadata: Metadata = {
  title: "How Demeter works",
  description: "How the Demeter Score helps you find places that fit repeat, everyday local life.",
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
        <p className="about-hero-copy">Every restaurant in the guide has a Demeter Score for how strongly it appears to fit repeat, everyday local life.</p>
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
          <p>The Demeter Score brings together a restaurant&apos;s cuisine, price, location, nearby context, and other public details into one consistent measure. Every place is read against the same guide so you can compare it clearly.</p>
          <p>A restaurant remains in the guide even when some details are missing. When fewer details are available, the page shows lower confidence.</p>
          <p>The score is an informed estimate, not a claim about who is welcome or whether a restaurant is good. It is designed to make one useful question easier to answer: does this place appear oriented toward repeat local life or a more visitor-driven occasion?</p>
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
