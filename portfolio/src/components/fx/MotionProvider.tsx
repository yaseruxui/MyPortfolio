"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { useRouter, usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/env";
import { localizeHref, stripLocale } from "@/i18n/localize";
import { curtainOut } from "@/lib/entrance";

/** how long the curtain may stay down before we assume the new page never ran its entrance */
const CURTAIN_FAILSAFE_MS = 8000;

interface MotionContextValue {
  scrollTo: (target: string | number | HTMLElement, opts?: object) => void;
  /** navigate to a locale-agnostic href (e.g. "/work/meetx", "/#work") */
  navigate: (href: string) => void;
  /** toggle between ar/en on the current page, with the curtain */
  switchLocale: () => void;
  /** play the curtain cover, then run `action` */
  cover: (action: () => void) => void;
  getLenis: () => Lenis | null;
}

const MotionContext = createContext<MotionContextValue | null>(null);

export function useMotion(): MotionContextValue {
  const ctx = useContext(MotionContext);
  if (!ctx) throw new Error("useMotion must be used within <MotionProvider>");
  return ctx;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const lenisRef = useRef<Lenis | null>(null);
  const navigatingRef = useRef(false);
  /** true from cover() until the route it pushed has mounted */
  const coveredRef = useRef(false);

  /* ---- Lenis smooth scroll + gsap ticker (ported from core.js) ---- */
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const html = document.documentElement;
    const lenis = new Lenis({ lerp: 0.085 });
    lenisRef.current = lenis;

    let lastY = 0;
    lenis.on("scroll", () => {
      const y =
        (lenis as unknown as { animatedScroll?: number }).animatedScroll ??
        window.scrollY;
      // scroll-up drives the bottom fade: only while scrolling up, and not
      // near the top (so it never covers the hero on first load)
      if (y > lastY + 2) {
        html.classList.add("scroll-down");
        html.classList.remove("scroll-up");
      } else if (y < lastY - 2) {
        html.classList.remove("scroll-down");
        html.classList.toggle("scroll-up", y > 120);
      }
      lastY = y;
    });

    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    // import ScrollTrigger side-effect + bind update
    import("gsap/ScrollTrigger").then(({ ScrollTrigger }) => {
      lenis.on("scroll", ScrollTrigger.update);
      ScrollTrigger.refresh();
    });

    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const getLenis = useCallback(() => lenisRef.current, []);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, opts: object = {}) => {
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(target as never, { duration: 1.6, ...opts });
      else if (typeof target === "number")
        window.scrollTo({ top: target, behavior: "smooth" });
      else if (typeof target !== "string") target.scrollIntoView?.();
    },
    [],
  );

  /* ---- page-transition curtain cover (replaces full-reload leave()) ---- */
  const curtain = () => document.querySelector<HTMLElement>(".curtain");
  const mark = () => document.querySelector<HTMLElement>(".curtain__mark");

  const failsafeRef = useRef<number | undefined>(undefined);

  const cover = useCallback((action: () => void) => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    coveredRef.current = true;
    try {
      sessionStorage.setItem("transition", "1");
    } catch {}
    lenisRef.current?.stop();

    // The new page's useEntrance() lifts the curtain and clears the
    // "transition" flag. If that never happens (the route didn't change, the
    // page has no entrance, a chunk failed to load…) the curtain would cover
    // the site forever, so lift it ourselves after a grace period.
    window.clearTimeout(failsafeRef.current);
    failsafeRef.current = window.setTimeout(() => {
      let pending = false;
      try {
        pending = sessionStorage.getItem("transition") === "1";
        sessionStorage.removeItem("transition");
      } catch {}
      if (!pending) return;
      navigatingRef.current = false;
      lenisRef.current?.start();
      if (!prefersReducedMotion()) curtainOut();
    }, CURTAIN_FAILSAFE_MS);

    if (prefersReducedMotion()) {
      action();
      return;
    }
    gsap
      .timeline()
      .set(curtain(), { clipPath: "inset(100% 0% 0% 0%)" })
      .to(curtain(), {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.9,
        ease: "expo.inOut",
      })
      .from(
        mark(),
        { y: 30, opacity: 0, duration: 0.5, ease: "power3.out" },
        "-=0.35",
      )
      .add(action, "+=0.1");
  }, []);

  const navigate = useCallback(
    (href: string) => {
      const [path, hash] = href.split("#");
      // Already on this page (e.g. the header logo clicked on the home page):
      // router.push() wouldn't remount anything, so no entrance would ever
      // lift the curtain — it stayed down as a black screen. Just scroll.
      if ((path || "/") === stripLocale(pathname)) {
        const target = hash ? document.getElementById(hash) : null;
        scrollTo(target ?? 0);
        return;
      }
      cover(() => router.push(localizeHref(href, locale)));
    },
    [cover, router, locale, pathname, scrollTo],
  );

  const switchLocale = useCallback(() => {
    const next = locale === "ar" ? "en" : "ar";
    const bare = stripLocale(pathname);
    cover(() => router.push(localizeHref(bare, next)));
  }, [cover, router, locale, pathname]);

  // Reset the navigation guard once the new route has mounted.
  // The curtain *uncover* + intro are owned by each page via useEntrance().
  useEffect(() => {
    navigatingRef.current = false;
  });

  // Browser back/forward never goes through cover(): no "transition" flag is
  // set, so the arriving page won't lift the curtain. Drop any pending flag on
  // popstate (a cover() interrupted by Back) …
  useEffect(() => {
    const onPop = () => {
      coveredRef.current = false;
      try {
        sessionStorage.removeItem("transition");
      } catch {}
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // … and on every route change that didn't come through cover(), make sure
  // the curtain is up and scrolling works, whatever state the previous page
  // left them in. This is the catch-all for every navigation path.
  useEffect(() => {
    // arrived through cover(): the page's useEntrance() plays the uncover
    if (coveredRef.current) {
      coveredRef.current = false;
      return;
    }
    const c = curtain();
    if (c) {
      gsap.killTweensOf([c, mark()]);
      gsap.set(c, { clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set(mark(), { clearProps: "transform,opacity" });
    }
    document.documentElement.classList.remove("has-curtain");
    window.clearTimeout(failsafeRef.current);
    navigatingRef.current = false;
    lenisRef.current?.start();
  }, [pathname]);

  // Delegated smooth-scroll for same-page hash links (core.js initLinks).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || !href.startsWith("#") || href === "#") return;
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      e.preventDefault();
      scrollTo(target);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [scrollTo]);

  return (
    <MotionContext.Provider
      value={{ scrollTo, navigate, switchLocale, cover, getLenis }}
    >
      {children}
    </MotionContext.Provider>
  );
}
