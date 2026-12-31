import { useEffect } from "react";

/** Lightweight, native scroll choreography. Content remains readable without JS motion. */
export function usePortfolioMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    let mutation: MutationObserver | undefined;
    let observed = new Set<HTMLElement>();
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(
        "#home, #work, #experience, #contact",
      ),
    );
    const progress = document.querySelector<HTMLElement>(".page-progress-fill");
    const sectionLabel =
      document.querySelector<HTMLElement>(".header-location");
    const hero = document.querySelector<HTMLElement>(".hero");
    const band = document.querySelector<HTMLElement>(".motion-band");
    const labels = [
      "01 / INTRO",
      "02 / WORK",
      "03 / EXPERIENCE",
      "04 / CONTACT",
    ];
    let active = -1;
    function render() {
      frame = 0;
      const height = window.innerHeight;
      const y = window.scrollY;
      const range = root.scrollHeight - height;
      progress?.style.setProperty(
        "--reading-progress",
        String(range > 0 ? Math.min(1, Math.max(0, y / range)) : 0),
      );
      const next = sections.reduce(
        (index, section, i) =>
          section.getBoundingClientRect().top <= height * 0.36 ? i : index,
        0,
      );
      if (sectionLabel && next !== active) {
        active = next;
        sectionLabel.textContent = labels[next];
      }
      if (media.matches) return;
      if (hero && y < hero.offsetHeight + height) {
        const value = Math.max(0, Math.min(y / hero.offsetHeight, 1));
        hero.style.setProperty("--hero-travel", `${value * 80}px`);
        hero.style.setProperty("--hero-grid-travel", `${value * 98}px`);
      }
      if (band) {
        const rect = band.getBoundingClientRect();
        const amount = Math.max(
          0,
          Math.min(1, (height - rect.top) / (height + rect.height)),
        );
        band.style.setProperty("--band-travel", `${-amount * 32}%`);
      }
      // Move the artwork slightly faster than the card, never the text or controls.
      for (const visual of document.querySelectorAll<HTMLElement>(
        ".project-visual",
      )) {
        const rect = visual.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > height + 60) continue;
        const offset = Math.min(
          1,
          Math.max(
            -1,
            (height / 2 - rect.top - rect.height / 2) /
              ((height + rect.height) / 2),
          ),
        );
        visual.style.setProperty("--art-travel", `${offset * 30}px`);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }
    function register() {
      if (!observer) return;
      const current = new Set(
        document.querySelectorAll<HTMLElement>("[data-reveal]"),
      );
      for (const el of observed) if (!current.has(el)) observer.unobserve(el);
      for (const el of current) {
        if (observed.has(el)) continue;
        const rect = el.getBoundingClientRect();
        // Never hide an already-visible anchor target or content above the viewport.
        if (rect.top > innerHeight * 0.94) {
          el.dataset.revealState = "pending";
          observer.observe(el);
        } else {
          el.dataset.revealState = "shown";
        }
      }
      observed = current;
      schedule();
    }
    function setup() {
      observer?.disconnect();
      mutation?.disconnect();
      observed = new Set();
      root.classList.remove("motion-ready", "entrance-ready");
      document
        .querySelectorAll<HTMLElement>("[data-reveal]")
        .forEach((el) => delete el.dataset.revealState);
      if (!media.matches && "IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries)
              if (entry.isIntersecting) {
                (entry.target as HTMLElement).dataset.revealState = "shown";
                observer?.unobserve(entry.target);
              }
          },
          { rootMargin: "0px 0px -5% 0px", threshold: 0.04 },
        );
        register();
        root.classList.add("motion-ready");
        if (
          window.scrollY < 30 &&
          (!location.hash || location.hash === "#home")
        )
          root.classList.add("entrance-ready");
        const grid = document.querySelector(".projects");
        if (grid) {
          mutation = new MutationObserver(register);
          mutation.observe(grid, { childList: true });
        }
      }
      schedule();
    }
    function revealTarget() {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        if (target.matches("[data-reveal]"))
          target.dataset.revealState = "shown";
      }
      schedule();
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", revealTarget);
    media.addEventListener("change", setup);
    setup();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      mutation?.disconnect();
      root.classList.remove("motion-ready", "entrance-ready");
      document
        .querySelectorAll<HTMLElement>("[data-reveal]")
        .forEach((el) => delete el.dataset.revealState);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", revealTarget);
      media.removeEventListener("change", setup);
    };
  }, []);
}
