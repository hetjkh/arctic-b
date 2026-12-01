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
    ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];
    const q = <T extends Element = HTMLElement>(selector: string) =>
      Array.from(root.querySelectorAll<T>(selector));

    const alreadyVisible = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
    };

    if (reduced) {
      q("[data-ab-text], [data-ab-reveal], [data-ab-image], [data-ab-fade]").forEach(el => {
        el.classList.add("ab-revealed");
      });
      return;
    }

    // Line-only text reveals — avoid word splits and autoSplit resize churn.
    q("[data-ab-text]").forEach(element => {
      if (alreadyVisible(element)) {
        element.classList.add("ab-revealed");
        return;
      }
      const split = SplitText.create(element, {
        type: "lines",
        mask: "lines",
        autoSplit: false,
        onSplit(self) {
          self.masks.forEach(mask => {
            const node = mask as HTMLElement;
            node.style.paddingBottom = ".1em";
            node.style.marginBottom = "-.1em";
          });
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 0.7,
            stagger: 0.05,
            ease: "power3.out",
            force3D: true,
            scrollTrigger: { trigger: element, start: "top 90%", once: true, fastScrollEnd: true },
          });
        },
      });
      cleanups.push(() => split.revert());
    });

    q("[data-ab-reveal], [data-ab-fade]").forEach(element => {
      if (alreadyVisible(element) || element.closest("[data-ab-text]")) {
        element.classList.add("ab-revealed");
        return;
      }
      gsap.from(element, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: element, start: "top 92%", once: true, fastScrollEnd: true },
      });
    });

    q("[data-ab-image]").forEach(frame => {
      if (alreadyVisible(frame)) {
        frame.classList.add("ab-revealed");
        return;
      }
      const image = frame.querySelector("img");
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: frame, start: "top 94%", once: true, fastScrollEnd: true },
      });
      timeline.fromTo(
        frame,
        { clipPath: "inset(12% 8% 12% 8%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power3.out", clearProps: "clipPath" },
        0,
      );
      if (image) {
        timeline.from(
          image,
          { scale: 1.08, duration: 1.05, ease: "power2.out", clearProps: "transform" },
          0,
        );
      }
    });

    // Soft parallax only on desktop — scrubbed transforms are expensive on mobile.
    if (matchMedia("(min-width: 900px)").matches) {
      q("[data-ab-parallax]").forEach(frame => {
        const image = frame.querySelector("img") ?? frame;
        gsap.fromTo(
          image,
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.4,
            },
          },
        );
      });

      q("[data-ab-expand]").forEach(frame => {
        gsap.fromTo(
          frame,
          { clipPath: "inset(8% 12% 8% 12%)", scale: 0.96 },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top 80%",
              end: "top 30%",
              scrub: 0.35,
            },
          },
        );
      });
    }

    q(".ab-cap-row").forEach((row, index) => {
      gsap.from(row, {
        y: 22,
        opacity: 0,
        duration: 0.5,
        delay: Math.min(index * 0.04, 0.16),
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: row, start: "top 94%", once: true, fastScrollEnd: true },
      });
    });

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
          end: () => `+=${measure() + window.innerHeight * 0.25}`,
          scrub: true,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          fastScrollEnd: true,
        },
      });

      gsap.from(cards, {
        y: 24,
        opacity: 0.4,
        duration: 0.55,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: pin, start: "top 85%", once: true, fastScrollEnd: true },
      });

      cleanups.push(() => tween.scrollTrigger?.kill());
    });

    q("[data-ab-marquee]").forEach(marquee => {
      const track = marquee.querySelector<HTMLElement>(".ab-marquee-track");
      if (!track) return;
      const tween = gsap.to(track, {
        xPercent: -50,
        duration: 36,
        ease: "none",
        repeat: -1,
      });
      ScrollTrigger.create({
        trigger: marquee,
        start: "top bottom",
        end: "bottom top",
        onEnter: () => tween.play(),
        onEnterBack: () => tween.play(),
        onLeave: () => tween.pause(),
        onLeaveBack: () => tween.pause(),
      });
      if (marquee.getBoundingClientRect().bottom < 0 || marquee.getBoundingClientRect().top > window.innerHeight) {
        tween.pause();
      }
      cleanups.push(() => tween.kill());
    });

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
    window.addEventListener("load", refresh, { once: true });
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
