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
    text: "Empty space becomes a scene. Sites and films appear as if they were always meant to be there.",
  },
  {
    title: "Never twice the same",
    text: "Every brief gets its own grammar. We shape the work around your story, not a recycled template.",
  },
] as const;

const voices = [
  {
    name: "Omar",
    role: "Hospitality Brand Manager",
    quote: "Everything was delivered on time and with zero stress.",
    text: "The team handled everything quietly and efficiently. The space looked sharp — no distractions, just quality.",
  },
  {
    name: "Layla",
    role: "Event Producer",
    quote: "They listen — and that shows in the result.",
    text: "They didn’t overcomplicate anything. Just understood the direction, kept it clean, and delivered.",
  },
  {
    name: "Zain",
    role: "Founder, Boutique Label",
    quote: "They respected the tone of our brand completely.",
    text: "The mood, the materials, the flow — it all felt aligned. Subtle, minimal, but with intention.",
  },
  {
    name: "Hana",
    role: "Creative Director",
    quote: "It felt like they actually cared how it would feel.",
    text: "They asked the right questions and gave us space to shape it together. In the end, it felt like us.",
  },
] as const;

export function ArcticHomePage() {
  return (
    <>
      <section className="ab-section ab-intro" aria-labelledby="ab-manifesto">
        <div className="ab-shell">
          <p className="ab-kicker" data-ab-fade>Independent creative studio</p>
          <h1 id="ab-manifesto" className="ab-manifesto" data-ab-text>
            <span className="ab-manifesto-line">design that</span>
            <span className="ab-manifesto-line">blooms into</span>
            <span className="ab-manifesto-line ab-manifesto-line--accent">
              <em>emotion</em>
            </span>
          </h1>

          <div className="ab-intro-stage">
            <div className="ab-intro-side" data-ab-fade>
              <p className="ab-lede">
                {studio.line} Each project is shaped with intention — felt deeply, remembered clearly.
              </p>
              <div className="ab-actions">
                <Link className="ab-button" href="#work" data-cursor="Scroll">See our work</Link>
                <ArcticPageLink className="ab-text-link" href="/arcticbase/services">Explore services</ArcticPageLink>
              </div>
            </div>

            <div className="ab-image ab-intro-art" data-ab-image data-ab-parallax>
              <Image
                src="/images/arcticbase/editorial/form-light.jpg"
                alt="Glacial glass form lit against dark stone"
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

      <section className="ab-section ab-process" aria-labelledby="ab-atmosphere-title">
        <div className="ab-shell ab-process-grid">
          <div className="ab-process-copy">
            <p className="ab-kicker" data-ab-fade>Process</p>
            <h2 id="ab-atmosphere-title" className="ab-display ab-display--stack" data-ab-text>
              <span>From quiet</span>
              <span>brief to</span>
              <em>full bloom.</em>
            </h2>
            <p className="ab-lede" data-ab-fade>
              We listen once, then build with clarity — identity, product, film and launch moving as one.
            </p>
            <ol className="ab-process-steps">
              {[
                { title: "Listen", text: "A tight brief. The feeling, the constraint, the audience." },
                { title: "Shape", text: "Direction, systems and prototypes that can hold the idea." },
                { title: "Craft", text: "Design, build and motion finished with one studio hand." },
                { title: "Launch", text: "Ship clean, then stay close while it finds its audience." },
              ].map((step, index) => (
                <li key={step.title} data-ab-reveal>
                  <span className="ab-cap-index">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="ab-process-visual" data-ab-image>
            <div className="ab-image ab-process-frame">
              <Image
                src="/images/arcticbase/editorial/atmosphere-light.jpg"
                alt="Volumetric light beams in a dark studio atmosphere"
                fill
                sizes="(max-width: 900px) 92vw, 48vw"
              />
            </div>
            <div className="ab-image ab-process-frame ab-process-frame--secondary" data-ab-reveal>
              <Image
                src="/images/arcticbase/editorial/form-light.jpg"
                alt="Glacial glass form"
                fill
                sizes="(max-width: 900px) 70vw, 28vw"
              />
            </div>
          </div>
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
                <span className="ab-cap-index">{String(index + 1).padStart(2, "0")}</span>
                <h3 data-ab-text>{item.title}</h3>
                <p data-ab-fade>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ab-section ab-voice" aria-labelledby="ab-voice">
        <div className="ab-shell">
          <div className="ab-voice-head">
            <p className="ab-kicker" data-ab-fade>Clients</p>
            <h2 id="ab-voice" className="ab-display ab-display--stack" data-ab-text>
              <span>Clients say</span>
              <span>about</span>
              <em>Arctic.</em>
            </h2>
          </div>
          <div className="ab-voice-rail">
            {voices.map((voice, index) => (
              <article key={voice.name} className="ab-voice-card" data-ab-reveal>
                <span className="ab-cap-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{voice.name}</h3>
                <p className="ab-voice-role">{voice.role}</p>
                <p className="ab-voice-quote">{voice.quote}</p>
                <p>{voice.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-section ab-studio-feature" aria-labelledby="ab-studio-title">
        <div className="ab-shell ab-studio-expand">
          <div className="ab-image ab-studio-media" data-ab-expand data-ab-image>
            <Image
              src="/images/arcticbase/editorial/table-light.jpg"
              alt="Studio materials on a dark worktable"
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
