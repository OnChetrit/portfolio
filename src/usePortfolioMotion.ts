import { useEffect, useRef } from "react";

/** Ease toward scroll targets on animation frames; never hijack native scrolling. */
export function usePortfolioMotion(paused: boolean) {
  const initialHash = useRef(false);
  useEffect(() => {
    const root = document.documentElement,
      media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(
        "#home,#work,#experience,#contact",
      ),
    );
    const visuals = Array.from(
      document.querySelectorAll<HTMLElement>(".project-visual"),
    );
    const hero = document.querySelector<HTMLElement>(".hero"),
      progress = document.querySelector<HTMLElement>(".page-progress-fill"),
      label = document.querySelector<HTMLElement>(".header-location");
    const labels = [
      "00 / INTRO",
      "01 / WORK",
      "02 / EXPERIENCE",
      "03 / CONTACT",
    ];
    const current = visuals.map(() => 0),
      targets = visuals.map(() => 0);
    let heroCurrent = 0,
      heroTarget = 0,
      frame = 0,
      last = 0,
      active = -1,
      dirty = true;
    let observer: IntersectionObserver | undefined;
    function isStill() {
      return paused || media.matches;
    }
    function render(now: number) {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const h = innerHeight,
        y = scrollY;
      if (dirty) {
        dirty = false;
        const range = root.scrollHeight - h;
        progress?.style.setProperty(
          "--reading-progress",
          String(range > 0 ? Math.min(1, Math.max(0, y / range)) : 0),
        );
        const next = sections.reduce(
          (i, section, j) =>
            section.getBoundingClientRect().top <= h * 0.36 ? j : i,
          0,
        );
        if (label && next !== active) {
          active = next;
          label.textContent = labels[next];
        }
        heroTarget = hero
          ? Math.min(1, Math.max(0, y / hero.offsetHeight)) * 130
          : 0;
        for (let i = 0; i < visuals.length; i++) {
          const rect = visuals[i].getBoundingClientRect();
          targets[i] =
            Math.max(
              -1,
              Math.min(
                1,
                (h / 2 - rect.top - rect.height / 2) / ((h + rect.height) / 2),
              ),
            ) * 44;
        }
      }
      if (isStill()) {
        hero?.style.setProperty("--hero-travel", "0px");
        visuals.forEach((v) => v.style.setProperty("--art-travel", "0px"));
        return;
      }
      const k = 1 - Math.exp(-dt * 5.7);
      heroCurrent += (heroTarget - heroCurrent) * k;
      hero?.style.setProperty("--hero-travel", `${heroCurrent.toFixed(2)}px`);
      let moving = Math.abs(heroTarget - heroCurrent) > 0.08;
      for (let i = 0; i < visuals.length; i++) {
        current[i] += (targets[i] - current[i]) * k;
        visuals[i].style.setProperty(
          "--art-travel",
          `${current[i].toFixed(2)}px`,
        );
        moving ||= Math.abs(targets[i] - current[i]) > 0.08;
      }
      if (moving) frame = requestAnimationFrame(render);
    }
    function schedule() {
      dirty = true;
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(render);
      }
    }
    function revealTarget() {
      const target = document.getElementById(location.hash.slice(1));
      if (target?.matches("[data-reveal]"))
        target.dataset.revealState = "shown";
      schedule();
    }
    function setup() {
      observer?.disconnect();
      root.classList.remove("motion-ready");
      const items = document.querySelectorAll<HTMLElement>("[data-reveal]");
      if (!isStill() && "IntersectionObserver" in window) {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries)
              if (entry.isIntersecting) {
                (entry.target as HTMLElement).dataset.revealState = "shown";
                observer?.unobserve(entry.target);
              }
          },
          { rootMargin: "0px 0px -3% 0px", threshold: 0.035 },
        );
        items.forEach((el) => {
          if (el.dataset.revealState === "shown") return;
          if (el.getBoundingClientRect().top > innerHeight * 0.96) {
            el.dataset.revealState = "pending";
            observer?.observe(el);
          } else el.dataset.revealState = "shown";
        });
        root.classList.add("motion-ready");
      } else items.forEach((el) => (el.dataset.revealState = "shown"));
      schedule();
    }
    if (
      !isStill() &&
      scrollY < 20 &&
      (!location.hash || location.hash === "#home")
    )
      root.classList.add("entrance-ready");
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", revealTarget);
    media.addEventListener("change", setup);
    setup();
    // Direct anchor URLs still work after the React tree mounts.
    if (!initialHash.current) {
      initialHash.current = true;
      if (location.hash) {
        const target = document.getElementById(location.hash.slice(1));
        if (target)
          requestAnimationFrame(() =>
            target.scrollIntoView({ behavior: "instant" }),
          );
      }
    }
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      root.classList.remove("motion-ready");
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", revealTarget);
      media.removeEventListener("change", setup);
    };
  }, [paused]);
}
