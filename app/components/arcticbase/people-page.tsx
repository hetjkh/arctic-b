import Image from "next/image";
import Link from "next/link";
import { people, studio, works } from "./data";
import { ArcticPageLink } from "./page-link";
import { ProjectGallery } from "./project-gallery";

const principles = [
  { title: "Start with questions", text: "Good work starts with understanding who it’s for, what makes it different and why it matters now." },
  { title: "Care about the craft", text: "We work through the details, from the first sketch to the last pixel, until the whole thing feels right." },
  { title: "Make it together", text: "We share the thinking early and keep design and build in the same conversation throughout the project." },
] as const;

export function ArcticPeoplePage() {
  return (
    <>
      <section className="ab-section ab-route-hero ab-route-hero--people" aria-labelledby="ab-people-title">
        <div className="ab-shell ab-route-layout">
          <div className="ab-route-copy">
            <p className="ab-kicker">The people</p>
            <h1 id="ab-people-title" className="ab-display ab-display--large">Small team. <em>Big canvas.</em></h1>
            <p className="ab-lede">An independent studio for brand, digital, content and film, founded by a designer and a builder.</p>
            <Link className="ab-button" href="#founders">Meet the founders</Link>
          </div>
          <div className="ab-image ab-route-art">
            <Image
              src="/images/arcticbase/editorial/studio-materials.webp"
              alt="Layered frosted acrylic and metal shapes on a dark studio table"
              fill
              sizes="(max-width: 720px) 92vw, 60vw"
            />
          </div>
        </div>
      </section>

      <section id="founders" className="ab-section ab-founders" aria-labelledby="ab-roster">
        <div className="ab-shell">
          <div className="ab-section-head" data-ab-reveal>
            <div>
              <p className="ab-kicker">Founders</p>
              <h2 id="ab-roster" className="ab-display">Two people. <em>One studio.</em></h2>
            </div>
          </div>
          <div className="ab-image ab-founders-art" data-ab-reveal>
            <Image
              src="/images/arcticbase/reference/design-muse.webp"
              alt="Fresco-style artwork of two makers working together"
              fill
              sizes="(max-width: 720px) 92vw, 85vw"
            />
          </div>
          <div className="ab-editorial-grid ab-editorial-grid--founders">
            {people.map(person => (
              <article key={person.name} data-ab-reveal>
                <p className="ab-kicker">{person.role}</p>
                <h3>{person.name}</h3>
                <p>{person.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-section ab-tinted" aria-labelledby="ab-culture">
        <div className="ab-shell">
          <div className="ab-section-head" data-ab-reveal>
            <h2 id="ab-culture" className="ab-display">What we <em>value.</em></h2>
            <ArcticPageLink className="ab-text-link" href="/arcticbase/services#process">See how we work</ArcticPageLink>
          </div>
          <ul className="ab-editorial-grid">
            {principles.map(principle => (
              <li key={principle.title} data-ab-reveal><h3>{principle.title}</h3><p>{principle.text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ab-section" aria-labelledby="ab-people-work">
        <div className="ab-shell">
          <div className="ab-section-head" data-ab-reveal>
            <div>
              <p className="ab-kicker">Portfolio</p>
              <h2 id="ab-people-work" className="ab-display">From the <em>studio.</em></h2>
            </div>
            <a className="ab-text-link" href={studio.portfolio}>View full portfolio</a>
          </div>
          <ProjectGallery projects={works.slice(3)} />
        </div>
      </section>
    </>
  );
}
