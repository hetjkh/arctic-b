import Image from "next/image";
import Link from "next/link";
import { CapabilityFlow } from "./capability-flow";
import { disciplines, studio, works } from "./data";
import { ArcticMarquee } from "./marquee";
import { ArcticPageLink } from "./page-link";
import { WorkRail } from "./work-rail";

const principles = [
  {
    title: "Craft that holds",
    text: "Materials, type, motion and code chosen to last — quiet quality you feel before you name it.",
  },
  {
    title: "Seamless arrivals",
    text: "Empty space becomes a scene. Installations, sites and films appear as if they were always meant to be there.",
  },
  {
    title: "Never twice the same",
    text: "Every brief gets its own grammar. We shape the work around your story, not a recycled template.",
  },
] as const;

export function ArcticHomePage() {
  return (
    <>
      <section className="ab-section ab-intro" aria-labelledby="ab-manifesto">
        <div className="ab-shell">
          <p className="ab-kicker" data-ab-fade>Independent creative studio</p>
          <h1 id="ab-manifesto" className="ab-manifesto" data-ab-text>
            <span className="ab-manifesto-line">We make brands</span>
            <span className="ab-manifesto-line ab-manifesto-line--accent">
              <em>worth remembering.</em>
            </span>
          </h1>

          <div className="ab-intro-stage">
            <div className="ab-intro-side" data-ab-fade>
              <p className="ab-lede">{studio.line} For brands with a little more to say.</p>
              <div className="ab-actions">
                <Link className="ab-button" href="#work" data-cursor="Scroll">See our work</Link>
                <ArcticPageLink className="ab-text-link" href="/arcticbase/services">Explore services</ArcticPageLink>
              </div>
            </div>

            <div className="ab-image ab-intro-art" data-ab-image data-ab-parallax>
              <Image
                src="/images/arcticbase/editorial/glacial-form.webp"
                alt="Folded blue glass poised above dark basalt"
                fill
                sizes="(max-width: 720px) 92vw, 70vw"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <ArcticMarquee items={disciplines.map(item => item.title)} />

      <section className="ab-section ab-capabilities" aria-labelledby="ab-do">
        <div className="ab-shell ab-cap-layout">
          <div className="ab-cap-sticky">
            <p className="ab-kicker" data-ab-fade>Capabilities</p>
            <h2 id="ab-do" className="ab-display ab-display--stack" data-ab-text>
              <span>Let’s make</span>
              <span>the moment</span>
              <em>blossom.</em>
            </h2>
            <p className="ab-lede" data-ab-fade>
              What fades in form can still remain in feeling. Five disciplines, one studio — shaped around your brief.
            </p>
            <ArcticPageLink className="ab-button" href="/arcticbase/services" data-ab-fade>
              Plan a project
            </ArcticPageLink>
          </div>
          <CapabilityFlow />
        </div>
      </section>

      <section id="work" className="ab-section ab-work" aria-labelledby="ab-work">
        <div className="ab-shell">
          <div className="ab-section-head ab-section-head--work">
            <div>
              <p className="ab-kicker" data-ab-fade>Portfolio</p>
              <h2 id="ab-work" className="ab-display" data-ab-text>
                Our work,<br /><em>in full bloom.</em>
              </h2>
            </div>
            <a className="ab-text-link" href={studio.portfolio} data-ab-fade>View full portfolio</a>
          </div>
        </div>
        <WorkRail projects={works} />
      </section>

      <section className="ab-section ab-principles" aria-labelledby="ab-why">
        <div className="ab-shell">
          <div className="ab-principles-head">
            <p className="ab-kicker" data-ab-fade>Why Arctic Base</p>
            <h2 id="ab-why" className="ab-display ab-display--stack" data-ab-text>
              <span>The beauty is</span>
              <span>in how it’s</span>
              <em>done.</em>
            </h2>
          </div>

          <ul className="ab-principle-grid">
            {principles.map((item, index) => (
              <li key={item.title} className="ab-principle" data-ab-reveal>
                <span className="ab-principle-glare" aria-hidden="true" />
                <span className="ab-cap-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ab-section ab-studio-feature" aria-labelledby="ab-studio-title">
        <div className="ab-shell ab-studio-expand">
          <div className="ab-image ab-studio-media" data-ab-expand>
            <Image
              src="/images/arcticbase/editorial/studio-materials.webp"
              alt="Frosted acrylic, brushed metal and drawing paper on a studio worktable"
              fill
              sizes="100vw"
            />
          </div>
          <div className="ab-studio-copy">
            <p className="ab-kicker" data-ab-fade>The studio</p>
            <h2 id="ab-studio-title" className="ab-display ab-display--compact" data-ab-text>
              Old souls.<br /><em>New ideas.</em>
            </h2>
            <p className="ab-lede" data-ab-fade>
              A designer and a builder started Arctic Base with a shared curiosity about how things look, feel and work.
            </p>
            <ArcticPageLink className="ab-button" href="/arcticbase/people" data-ab-fade>
              Meet the studio
            </ArcticPageLink>
          </div>
        </div>
      </section>
    </>
  );
}
