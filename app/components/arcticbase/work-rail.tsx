"use client";

import Image from "next/image";
import { works } from "./data";

export function WorkRail({ projects = works }: { projects?: readonly (typeof works)[number][] }) {
  return (
    <div className="ab-work-pin" data-ab-work-rail>
      <div className="ab-work-track">
        {projects.map((work, index) => (
          <article key={work.file} className="ab-work-card" data-cursor="View">
            <a href={work.href} target="_blank" rel="noreferrer">
              <div className="ab-work-media ab-image" data-ab-image>
                <Image
                  src={`/images/arcticbase/sites/${work.file}.jpg`}
                  alt=""
                  fill
                  sizes="(max-width: 720px) 85vw, 42vw"
                  priority={index < 2}
                />
                <span className="ab-work-glare" aria-hidden="true" />
              </div>
              <div className="ab-work-meta">
                <span className="ab-work-num">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{work.title}</h3>
                  <p>{work.note}</p>
                </div>
              </div>
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
