import Image from "next/image";
import Link from "next/link";
import { disciplines } from "./data";

const steps = [
  { title: "Discover", text: "We listen to your ambitions, get to know your audience and agree on what the work needs to do." },
  { title: "Create", text: "We turn the brief into sketches, stories and working prototypes, sharing ideas as they take shape." },
  { title: "Launch", text: "We bring the pieces together, check the details and get everything ready to go live." },
] as const;

const questions = [
  { question: "Can we work together on just one service?", answer: "Yes. We can take on a focused project or bring several disciplines together, depending on what you need." },
  { question: "What if I only have the beginning of an idea?", answer: "Tell us what you’re thinking and want to achieve. We can help turn that into a direction, priorities and a clear next step." },
  { question: "How do you price a project?", answer: "Once we understand the scope, deliverables and timing, we put together a proposal so you know what’s included before work begins." },
  { question: "Can you work with our existing brand or team?", answer: "Yes. We can build on your existing identity, collaborate with an in-house team or help you explore a new direction." },
] as const;

export function ArcticServicesPage() {
  return (
    <>
      <section className="ab-section ab-route-hero" aria-labelledby="ab-services-title">
        <div className="ab-shell ab-route-layout">
          <div className="ab-route-copy">
            <p className="ab-kicker">Our services</p>
            <h1 id="ab-services-title" className="ab-display ab-display--large">Creative <em>by nature.</em></h1>
            <p className="ab-lede">Web, brand, design, social and film. Five disciplines for ideas that need room to take shape.</p>
            <Link className="ab-button" href="#disciplines">Explore services</Link>
          </div>
          <div className="ab-image ab-route-art">
            <Image
              src="/images/arcticbase/editorial/design-system.webp"
              alt="Interlocking panes of violet glass and a circular metal aperture"
              fill
              sizes="(max-width: 720px) 92vw, 60vw"
            />
          </div>
        </div>
      </section>

      <section id="disciplines" className="ab-section ab-disciplines" aria-labelledby="ab-disciplines">
        <div className="ab-shell">
          <div className="ab-section-head" data-ab-reveal>
            <h2 id="ab-disciplines" className="ab-display">Our kind <em>of work.</em></h2>
            <ul className="ab-anchors" aria-label="Jump to a service">
              {disciplines.map(item => (
                <li key={item.id}><Link href={`#${item.id}`}>{item.title}</Link></li>
              ))}
            </ul>
          </div>
          <div className="ab-service-list">
            {disciplines.map(item => (
              <article id={item.id} key={item.id} className="ab-service-item" aria-labelledby={`ab-service-${item.id}`}>
                <div className="ab-image ab-service-image" data-ab-reveal>
                  <Image src={item.image} alt="" fill sizes="(max-width: 720px) 92vw, 48vw" />
                </div>
                <div className="ab-service-copy" data-ab-reveal>
                  <h3 id={`ab-service-${item.id}`}>{item.title}</h3>
                  <p className="ab-service-line">{item.line}</p>
                  <p>{item.text}</p>
                  <ul>
                    {item.offers.map(offer => <li key={offer}>{offer}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="process" className="ab-section ab-tinted" aria-labelledby="ab-process">
        <div className="ab-shell">
          <p className="ab-kicker">Process</p>
          <h2 id="ab-process" className="ab-display" data-ab-reveal>How we <em>work.</em></h2>
          <ol className="ab-editorial-grid">
            {steps.map(step => (
              <li key={step.title} data-ab-reveal><h3>{step.title}</h3><p>{step.text}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ab-section" aria-labelledby="ab-faq">
        <div className="ab-shell ab-faq">
          <h2 id="ab-faq" className="ab-display ab-display--compact" data-ab-reveal>Good <em>questions.</em></h2>
          <div>
            {questions.map(item => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
