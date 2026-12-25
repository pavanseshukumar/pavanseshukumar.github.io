import type { Metadata } from "next";
import { site, tickers } from "@/lib/data/site";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { EngineeringDna } from "@/components/sections/EngineeringDna";
import { CareerLog } from "@/components/sections/CareerLog";
import { Work } from "@/components/sections/Work";
import { Contact } from "@/components/sections/Contact";
import { Marquee } from "@/components/motion/Marquee";

/*
 * The previous home page. The new one is the static page in public/index.html,
 * so this version stays readable here but is kept out of search results.
 */
export const metadata: Metadata = {
  alternates: { canonical: "/classic/" },
  /* A page's openGraph replaces the layout's whole object, so restate it. */
  openGraph: {
    type: "website",
    url: `${site.url}/classic/`,
    title: `${site.name} — ${site.discipline}`,
    description: site.description,
    images: ["/og.png"],
  },
  robots: { index: false, follow: true },
};

/*
 * Who I am, how I build, where I have been, what I shipped, what it added up
 * to, how to reach me.
 * Identity is established before the reader ever reaches the project list —
 * and no divider strips interrupt the hand-offs the sections set up for
 * each other.
 */
export default function ClassicPage() {
  return (
    <>
      <Hero />
      <About />
      <EngineeringDna />
      <CareerLog />
      <Work />

      <Marquee
        items={tickers.invitation}
        direction={1}
        baseVelocity={1.8}
        className="border-y border-line bg-void py-5"
        itemClassName="font-display text-title font-bold tracking-tight text-dim"
      />

      <Contact />
    </>
  );
}
