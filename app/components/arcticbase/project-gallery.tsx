import Image from "next/image";
import type { works } from "./data";

export function ProjectGallery({
  projects,
  featured = false,
}: {
  projects: readonly (typeof works)[number][];
  featured?: boolean;
}) {
  return (
    <div className={`ab-project-grid${featured ? " ab-project-grid--featured" : ""}`}>
      {projects.map((work, index) => (
        <article key={work.file} className="ab-project" data-ab-reveal>
          <a href={work.href}>
            <div className="ab-image ab-project-image">
              <Image
                src={`/images/arcticbase/sites/${work.file}.jpg`}
                alt=""
                fill
                sizes={featured && index === 0 ? "92vw" : "(max-width: 720px) 92vw, 46vw"}
              />
            </div>
            <div className="ab-project-caption">
              <h3>{work.title}</h3>
              <p>{work.note}</p>
            </div>
          </a>
        </article>
      ))}
    </div>
  );
}
