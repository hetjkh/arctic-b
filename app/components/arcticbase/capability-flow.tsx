"use client";

import Image from "next/image";
import { useState } from "react";
import { disciplines } from "./data";
import { ArcticPageLink } from "./page-link";

export function CapabilityFlow() {
  const [active, setActive] = useState(0);
  const current = disciplines[active] ?? disciplines[0];

  return (
    <div className="ab-cap-flow">
      <div className="ab-cap-preview" aria-hidden="true">
        <div className="ab-cap-preview-frame is-active" key={current.id}>
          <Image
            src={current.image}
            alt=""
            fill
            sizes="(max-width: 900px) 70vw, 36vw"
            priority={active === 0}
          />
        </div>
      </div>

      <ul className="ab-cap-list">
        {disciplines.map((item, index) => (
          <li key={item.id}>
            <ArcticPageLink
              href={`/arcticbase/services#${item.id}`}
              className="ab-cap-row"
              data-cursor="Open"
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
            >
              <span className="ab-cap-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="ab-cap-copy">
                <span className="ab-cap-title">{item.title}</span>
                <span className="ab-cap-line">{item.line}</span>
              </span>
              <span className="ab-cap-arrow" aria-hidden="true" />
            </ArcticPageLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
