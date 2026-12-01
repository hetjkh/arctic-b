"use client";

export function ArcticMarquee({ items }: { items: readonly string[] }) {
  const loop = [...items, ...items];

  return (
    <div className="ab-marquee" data-ab-marquee aria-hidden="true">
      <div className="ab-marquee-track">
        {loop.map((item, index) => (
          <span key={`${item}-${index}`} className="ab-marquee-item">
            {item}
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}
