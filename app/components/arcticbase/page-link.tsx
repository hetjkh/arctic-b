"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, type ComponentProps } from "react";

let requestedScroll: { pathname: string; anchor?: string } | undefined;

export function ArcticPageLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href" | "scroll" | "onNavigate"> & { href: string }) {
  const pathname = usePathname();
  const [target, anchor] = href.split("#");
  const changesPage = Boolean(target && target !== pathname);

  return (
    <Link
      {...props}
      href={href}
      scroll={!changesPage}
      onNavigate={() => {
        requestedScroll = changesPage ? { pathname: target, anchor } : undefined;
        if (!changesPage && !anchor) window.scrollTo({ top: 0, behavior: "instant" });
      }}
    />
  );
}

export function ArcticPageScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const clearRequest = () => { requestedScroll = undefined; };
    window.addEventListener("popstate", clearRequest);
    return () => {
      clearRequest();
      window.removeEventListener("popstate", clearRequest);
    };
  }, []);

  useLayoutEffect(() => {
    // Cross-page links own their scroll once the destination content has committed.
    const destination = requestedScroll;
    requestedScroll = undefined;
    if (destination?.pathname !== pathname) return;

    const target = destination.anchor ? document.getElementById(destination.anchor) : null;
    if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
