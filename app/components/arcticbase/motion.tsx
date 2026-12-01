"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function ArcticMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".ab-site");
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];
    const q = <T extends Element = HTMLElement>(selector: string) =>
      Array.from(root.querySelectorAll<T>(selector));

    const alreadyVisible = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.9 && rect.bottom > 0;
    };

    if (reduced) {
      q("[data-ab-text], [data-ab-reveal], [data-ab-image], [data-ab-fade]").forEach(el => {
        el.classList.add("ab-revealed");
      });
      return;
    }

    // Line-mask text reveals (React Bits / Naya style).
    q("[data-ab-text]").forEach(element => {
      if (alreadyVisible(element)) {
        element.classList.add("ab-revealed");
        return;
      }
      const split = SplitText.create(element, {
        type: "lines,words",
        mask: "lines",
        autoSplit: true,
        onSplit(self) {
          self.masks.forEach(mask => {
            const node = mask as HTMLElement;
            node.style.paddingBottom = ".12em";
            node.style.marginBottom = "-.12em";
          });
          return gsap.from(self.lines, {
            yPercent: 110,
            opacity: 0,
            duration: 1,
            stagger: 0.07,
            ease: "power3.out",
            force3D: true,
            scrollTrigger: { trigger: element, start: "top 88%", once: true },
          });
        },
      });
      cleanups.push(() => split.revert());
    });

    // Soft fade / rise for supporting copy and chrome.
    q("[data-ab-reveal], [data-ab-fade]").forEach(element => {
      if (alreadyVisible(element) || element.closest("[data-ab-text]")) {
        element.classList.add("ab-revealed");
        return;
      }
      gsap.from(element, {
        y: 28,
        opacity: 0,
        duration: 0.85,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: element, start: "top 90%", once: true },
      });
    });

    // Clip-path image reveals + subtle scale settle.
    q("[data-ab-image]").forEach(frame => {
      if (alreadyVisible(frame)) {
        frame.classList.add("ab-revealed");
        return;
      }
      const image = frame.querySelector("img");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: frame, start: "top 92%", once: true },
      });
      timeline.fromTo(
        frame,
        { clipPath: "inset(18% 12% 18% 12% round 18px)" },
        { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1.35, ease: "power3.out", clearProps: "clipPath" },
        0,
      );
      if (image) {
        timeline.from(
          image,
          { scale: 1.18, duration: 1.55, ease: "power2.out", clearProps: "transform" },
          0,
        );
      }
    });

    // Parallax drift on marked media.
    q("[data-ab-parallax]").forEach(frame => {
      const image = frame.querySelector("img") ?? frame;
      gsap.fromTo(
        image,
        { yPercent: -8 },
        {
          yPercent: 8,
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    });

    // Scroll-expand media (React Bits Scroll Expand).
    q("[data-ab-expand]").forEach(frame => {
      gsap.fromTo(
        frame,
        { clipPath: "inset(12% 18% 12% 18% round 40px)", scale: 0.92 },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            start: "top 85%",
            end: "top 25%",
            scrub: true,
          },
        },
      );
      const image = frame.querySelector("img");
      if (image) {
        gsap.fromTo(
          image,
          { scale: 1.2 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top 85%",
              end: "top 25%",
              scrub: true,
            },
          },
        );
      }
    });

    // Capability index draw + stagger.
    q(".ab-cap-row").forEach((row, index) => {
      gsap.from(row, {
        y: 36,
        opacity: 0,
        duration: 0.7,
        delay: Math.min(index * 0.05, 0.25),
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: row, start: "top 92%", once: true },
      });
    });

    // Horizontal work rail (pinned scrub).
    q("[data-ab-work-rail]").forEach(pin => {
      const track = pin.querySelector<HTMLElement>(".ab-work-track");
      if (!track) return;
      const cards = Array.from(track.children) as HTMLElement[];
      if (cards.length < 2) return;

      const measure = () => Math.max(0, track.scrollWidth - pin.clientWidth);
      const tween = gsap.to(track, {
        x: () => -measure(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top+=72",
          end: () => `+=${measure() + window.innerHeight * 0.35}`,
          scrub: 0.65,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      cards.forEach(card => {
        gsap.from(card, {
          y: 40,
          opacity: 0.35,
          duration: 0.8,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: pin, start: "top 80%", once: true },
        });
      });

      cleanups.push(() => tween.scrollTrigger?.kill());
    });

    // Marquee velocity reacts lightly to scroll direction.
    q("[data-ab-marquee]").forEach(marquee => {
      const track = marquee.querySelector<HTMLElement>(".ab-marquee-track");
      if (!track) return;
      const tween = gsap.to(track, {
        xPercent: -50,
        duration: 28,
        ease: "none",
        repeat: -1,
      });
      ScrollTrigger.create({
        trigger: marquee,
        start: "top bottom",
        end: "bottom top",
        onUpdate(self) {
          tween.timeScale(1 + Math.abs(self.getVelocity()) / 1800);
        },
      });
      cleanups.push(() => tween.kill());
    });

    // Glare follows pointer on work cards.
    const glareCleanups: Array<() => void> = [];
    q(".ab-work-card, .ab-principle").forEach(card => {
      const glare = card.querySelector<HTMLElement>(".ab-work-glare, .ab-principle-glare");
      if (!glare) return;
      const move = (event: PointerEvent) => {
        const rect = card.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        glare.style.setProperty("--gx", `${x}%`);
        glare.style.setProperty("--gy", `${y}%`);
      };
      card.addEventListener("pointermove", move);
      glareCleanups.push(() => card.removeEventListener("pointermove", move));
    });
    cleanups.push(...glareCleanups);

    // Focus accessibility: snap unfinished entrances in.
    const onFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      ScrollTrigger.getAll().forEach(trigger => {
        const node = trigger.trigger;
        if (node instanceof HTMLElement && node.contains(target)) {
          trigger.animation?.progress(1);
        }
      });
    };
    root.addEventListener("focusin", onFocus);
    cleanups.push(() => root.removeEventListener("focusin", onFocus));

    const refresh = () => ScrollTrigger.refresh();
    requestAnimationFrame(refresh);
    window.addEventListener("load", refresh);
    cleanups.push(() => window.removeEventListener("load", refresh));

    return () => {
      cleanups.forEach(fn => fn());
      ScrollTrigger.getAll().forEach(trigger => {
        const node = trigger.trigger;
        if (node && root.contains(node)) trigger.kill();
      });
    };
  }, [pathname]);

  return null;
}
