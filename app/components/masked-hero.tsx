"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import Image from "./travel-image";
import { Arrow } from "./icons";
import { Cta } from "./about-cta";
import { EnquiryButton } from "./site-controls";
import { MotionVideo } from "./motion-video";
import "./masked-hero.css";

export type MaskedHeroLine = string | { text: string; accent?: boolean };

type Action = { label: string; href: string } | { label: string; service: string; destination?: string };

type Media =
  | { video: string; poster?: string }
  | { image: string; alt: string; position?: string };

function Line({ children }: { children: ReactNode }) {
  return <span className="au-line"><span>{children}</span></span>;
}

function ActionControl({ action, ghost }: { action: Action; ghost?: boolean }) {
  const inner = <><span>{action.label}</span><span className="au-cta-dot"><Arrow /></span></>;
  if (ghost) return <span className="au-cta au-cta-light">{inner}</span>;
  if ("href" in action) return <Cta href={action.href}>{action.label}</Cta>;
  return <EnquiryButton className="au-cta" service={action.service} destination={action.destination} icon={false}>{inner}</EnquiryButton>;
}

function HeroCopy({ id, eyebrow, lines, sub, text, action, back, ghost }: {
  id: string;
  eyebrow: string;
  lines: MaskedHeroLine[];
  sub?: string;
  text: string;
  action: Action;
  back?: { href: string; label: string };
  ghost?: boolean;
}) {
  const Title = ghost ? "p" : "h1";
  return <div className="j-shell au-hero-inner">
    <div className="au-hero-top">
      {back ? ghost
        ? <span className="au-hero-back"><Arrow back />{back.label}</span>
        : <Link className="au-hero-back" href={back.href}><Arrow back />{back.label}</Link>
        : null}
      <span className="j-eyebrow au-hero-eyebrow">{eyebrow}</span>
    </div>
    <Title id={ghost ? undefined : id} className="au-hero-title">
      {lines.map(line => {
        const value = typeof line === "string" ? line : line.text;
        const accent = typeof line === "string" ? false : line.accent;
        return <Line key={value}>{accent ? <em>{value}</em> : value}</Line>;
      })}
      {sub ? <span className="au-line au-hero-sub"><span>{sub}</span></span> : null}
    </Title>
    <div className="au-hero-aside">
      <p>{text}</p>
      <ActionControl action={action} ghost={ghost} />
    </div>
  </div>;
}

/** About-style header: the picture or video opens out of the map, and the pill button fills on hover. */
export function MaskedHero({ id, eyebrow, lines, sub, text, action, media, tags, back, settle = "bottom" }: {
  id: string;
  eyebrow: string;
  lines: MaskedHeroLine[];
  sub?: string;
  text: string;
  action: Action;
  media: Media;
  tags?: string[];
  back?: { href: string; label: string };
  settle?: "bottom";
}) {
  const hero = useRef<HTMLElement>(null);
  const copy = { id, eyebrow, lines, sub, text, action, back };

  useEffect(() => {
    const section = hero.current;
    if (!section) return;
    gsap.registerPlugin(ScrollTrigger);
    const q = <T extends Element = HTMLElement>(selector: string) => Array.from(section.querySelectorAll<T>(selector));
    const one = <T extends Element = HTMLElement>(selector: string) => section.querySelector<T>(selector);
    const page = section.closest<HTMLElement>(".journey-page, .about-page, .home-page, .partnership-page, .corporate-page");
    const settleBottom = settle === "bottom";
    const mediaQuery = gsap.matchMedia(section);

    mediaQuery.add({
      desktop: "(min-width: 992px) and (min-height: 640px)",
      mobile: "(max-width: 991px)",
      motion: "(prefers-reduced-motion: no-preference)",
    }, context => {
      if (!context.conditions?.motion) {
        section.querySelector("video")?.pause();
        return;
      }
      const desktop = Boolean(context.conditions.desktop);
      const cleanups: (() => void)[] = [];
      const lineCount = one(".au-hero-title")?.querySelectorAll(".au-line").length || 1;
      // Safari often ignores mask repaints when only --map changes; write mask-size directly.
      const paintMask = (targets: gsap.TweenTarget) => {
        gsap.utils.toArray<HTMLElement>(targets).forEach(el => {
          const map = Math.max(1, Number(gsap.getProperty(el, "--map")) || 1);
          const size = desktop ? `auto ${90 * map}%` : `${95 * map}% auto`;
          el.style.setProperty("-webkit-mask-size", size);
          el.style.setProperty("mask-size", size);
        });
      };

      if (context.conditions.mobile) {
        const photo = one(".au-hero-photo");
        const video = one<HTMLVideoElement>("video");
        if (photo) {
          // iPhone: avoid rewriting mask-size every frame (main lag source).
          // Registered --map + CSS mask-size is enough; scrub eases touch jitter.
          const distance = () => Math.min(section.clientHeight * .55, window.innerHeight * .55);
          gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: distance,
              scrub: .55,
              invalidateOnRefresh: true,
            },
          }).fromTo(photo, { "--map": 1 }, { "--map": 34, ease: "none", duration: 1 }, 0);

          // Snap text colors once — don't tween CSS vars across the whole page each frame.
          const light = ScrollTrigger.create({
            trigger: section,
            start: "top top",
            end: () => `+=${Math.min(section.clientHeight * .1, window.innerHeight * .1)}`,
            onEnter: () => {
              section.classList.add("is-mobile-lit");
              page?.classList.add("is-mobile-hero-lit");
            },
            onLeaveBack: () => {
              section.classList.remove("is-mobile-lit");
              page?.classList.remove("is-mobile-hero-lit");
            },
          });
          cleanups.push(() => {
            light.kill();
            section.classList.remove("is-mobile-lit");
            page?.classList.remove("is-mobile-hero-lit");
          });

          // Free GPU while the mask is expanding on scroll.
          if (video) {
            const syncVideo = ScrollTrigger.create({
              trigger: section,
              start: "top top",
              end: distance,
              onUpdate: self => {
                if (self.progress > .03 && self.progress < .97) video.pause();
                else if (!document.hidden) video.play().catch(() => {});
              },
              onLeave: () => { if (!document.hidden) video.play().catch(() => {}); },
              onLeaveBack: () => { if (!document.hidden) video.play().catch(() => {}); },
            });
            cleanups.push(() => syncVideo.kill());
          }
        }

        // Lighter entrance — transforms only, shorter on phones.
        gsap.from(q(".au-hero-title .au-line > span"), { yPercent: 100, duration: .7, stagger: index => (index % lineCount) * .04, ease: "power2.out", force3D: true, delay: .04 });
        gsap.from(q(".au-hero-eyebrow, .au-hero-aside"), { y: 12, opacity: 0, duration: .55, stagger: index => (index % 3) * .04, ease: "power2.out", force3D: true, delay: .12 });
        gsap.from(q(".au-hero-photo-inner > *"), { scale: 1.1, duration: 1.05, ease: "power2.out", force3D: true });
      } else {
        gsap.from(q(".au-hero-title .au-line > span"), { yPercent: 105, duration: .9, stagger: index => (index % lineCount) * .05, ease: "power3.out", force3D: true, delay: .05 });
        // Animate the aside container on entrance. Its children are positioned
        // by the scroll timeline; sharing transforms lets a late entrance frame
        // overwrite their settled positions after a direct jump to the form.
        gsap.from(q(".au-hero-eyebrow, .au-hero-aside"), { y: 18, opacity: 0, duration: .75, stagger: index => (index % 3) * .05, ease: "power2.out", force3D: true, delay: .18 });
        gsap.from(q(".au-hero-photo-inner > *"), { scale: 1.3, duration: 1.8, ease: "power3.out" });
      }

      const heroInner = one(".au-hero-photo-inner");
      const shell = one(".au-hero-inner");
      if (heroInner && shell && desktop && page) {
        const settledTitleScale = page.classList.contains("corporate-page") ? 1.04 : .86;
        const travellers = q(settleBottom ? ".au-hero-top, .au-hero-title .au-line" : ".au-hero-top, .au-hero-title .au-line, .au-hero-aside p");
        const ctas = q(".au-hero-aside .au-cta");
        const copyBits = q(".au-hero-aside p");
        // Align each piece to the hero’s right edge — using the aside width left
        // narrower CTAs centred under the copy instead of flush right.
        const edgeShift = (element: HTMLElement) => {
          const inset = Math.max(32, section.clientWidth * 0.04);
          const xNow = Number(gsap.getProperty(element, "x")) || 0;
          const fromHero = element.getBoundingClientRect().left - xNow - section.getBoundingClientRect().left;
          return section.clientWidth - element.offsetWidth - inset - fromHero;
        };
        // Reveal finishes first, then hold — next chapter must not tear over mid-animation.
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "+=240%",
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            refreshPriority: page.classList.contains("home-page") ? 4 : 0,
            // Refresh restores timeline progress with tween callbacks suppressed.
            // Repaint the Safari mask longhands to match the restored --map value.
            onRefresh: () => paintMask(q(".au-hero-photo, .au-hero-ghost")),
            onToggle: self => section.classList.toggle("is-pinned", self.isActive),
          },
        })
          .fromTo(q(".au-hero-photo, .au-hero-ghost"), { "--map": 1 }, {
            "--map": 34,
            ease: "power2.in",
            duration: 1,
            onUpdate: () => paintMask(q(".au-hero-photo, .au-hero-ghost")),
          }, 0)
          .fromTo(page, { "--hero-fg": "#3d2d20" }, { "--hero-fg": "#fff8e9", ease: "none", duration: .25 }, .3)
          .fromTo(heroInner, { scale: 1.16 }, { scale: 1, ease: "none", duration: 1 }, 0)
          .fromTo(one(".au-hero-shade"), { opacity: .35 }, { opacity: 1, ease: "none", duration: 1 }, 0)
          .fromTo(q(".au-hero-title"), { scale: .74 }, { scale: settleBottom ? settledTitleScale : 1, ease: "power2.inOut", duration: .7 }, .28)
          .fromTo(travellers, { x: 0 }, {
            x: (_, element: HTMLElement) => -element.offsetLeft + shell.clientWidth * 0.08,
            ease: "power2.inOut",
            duration: .7,
            stagger: .03,
          }, .28)
          .fromTo(ctas, { x: 0 }, { x: (_, element: HTMLElement) => edgeShift(element), ease: "power2.inOut", duration: .75 }, .32)
          .to(one(".au-hero-scroll"), { opacity: 0, duration: .15 }, 0);

        if (settleBottom) {
          const bottomInset = () => Math.max(40, section.clientHeight * .065);
          timeline.fromTo(q(".au-hero-title"), { x: 0, y: 0 }, {
            x: () => -(1 - settledTitleScale) * shell.clientWidth / 2,
            y: (_, element: HTMLElement) => section.clientHeight - bottomInset() - element.offsetTop - element.offsetHeight * (1 + settledTitleScale) / 2,
            ease: "power2.inOut", duration: .7,
          }, .28)
            .fromTo(copyBits, { x: 0, y: 0 }, {
              x: (_, element: HTMLElement) => edgeShift(element),
              y: -12, ease: "power2.inOut", duration: .75,
            }, .32)
            .set(copyBits, { textAlign: "right" }, .9)
            .fromTo(one(".au-hero-rise"), { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, ease: "power2.out", duration: .65 }, .35);
        }

        timeline.to({}, { duration: .7 });

        const xTo = gsap.quickTo(heroInner, "x", { duration: 1, ease: "power3" });
        const yTo = gsap.quickTo(heroInner, "y", { duration: 1, ease: "power3" });
        const drift = (event: PointerEvent) => {
          const box = section.getBoundingClientRect();
          xTo(((event.clientX - box.left) / box.width - .5) * -28);
          yTo(((event.clientY - box.top) / box.height - .5) * -18);
        };
        section.addEventListener("pointermove", drift);
        cleanups.push(() => section.removeEventListener("pointermove", drift));
      }

      const heroCta = one(".au-hero-inner .au-cta");
      const ghostCta = one(".au-hero-ghost .au-cta");
      if (heroCta && ghostCta) {
        const on = () => ghostCta.classList.add("is-hover");
        const off = () => ghostCta.classList.remove("is-hover");
        heroCta.addEventListener("pointerenter", on);
        heroCta.addEventListener("pointerleave", off);
        heroCta.addEventListener("focus", on);
        heroCta.addEventListener("blur", off);
        cleanups.push(() => {
          heroCta.removeEventListener("pointerenter", on);
          heroCta.removeEventListener("pointerleave", off);
          heroCta.removeEventListener("focus", on);
          heroCta.removeEventListener("blur", off);
        });
      }

      return () => cleanups.forEach(cleanup => cleanup());
    });

    return () => mediaQuery.revert();
  }, [id, settle]);

  return <section className={`au-hero s-hero${settle === "bottom" ? " au-hero-settle-bottom" : ""}`} id="top" aria-labelledby={id} ref={hero}>
    <div className="au-hero-photo">
      <div className="au-hero-photo-inner">
        {"video" in media
          ? <>
              {/* High-res still for LCP — video has no poster attr so the webp is not double-fetched. */}
              <Image src={media.poster ?? "/images/journey/hero.webp"} alt="" fill preload sizes="(max-width: 767px) 100vw, 100vw" quality={95} aria-hidden />
              <MotionVideo priority src={media.video} />
            </>
          : <Image src={media.image} alt={media.alt} fill preload sizes="(max-width: 767px) 100vw, 100vw" quality={95} style={media.position ? { objectPosition: media.position } : undefined} />}
      </div>
      <div className="au-hero-shade" />
    </div>
    {settle === "bottom" ? <div className="au-hero-rise" aria-hidden="true" /> : null}
    <HeroCopy {...copy} />
    <div className="au-hero-ghost" aria-hidden="true" inert><HeroCopy {...copy} ghost /></div>
    <span className="au-hero-scroll" aria-hidden="true"><span />Scroll</span>
    {tags ? <div className="au-ribbon"><div className="au-marquee-track">{[0, 1].map(copyIndex => <ul key={copyIndex} aria-hidden={copyIndex ? true : undefined}>{tags.map(tag => <li key={tag}>{tag}</li>)}</ul>)}</div></div> : null}
  </section>;
}
