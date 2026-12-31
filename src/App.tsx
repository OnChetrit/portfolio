import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Pause,
  Play,
  Menu,
  X,
} from "lucide-react";
import { profile, projects, sceneProjects, asset } from "./content";
import type { Project } from "./content";
import type { Motion } from "./Scene";
import { usePortfolioMotion } from "./usePortfolioMotion";
import KineticCanvas from "./KineticCanvas";

const Scene = lazy(() => import("./Scene"));
class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
const year = new Date().getFullYear();
const num = (i: number) => String(i).padStart(2, "0");
function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Header() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<number>(0);
  const [menu, setMenu] = useState(false);
  const [closing, setClosing] = useState(false);
  const reduced = useReducedMotion();
  const links = [
    { label: "Home", href: "#home", detail: "THE INTRO" },
    { label: "Work", href: "#work", detail: "06 SELECTED PROJECTS" },
    {
      label: "Experience",
      href: "#experience",
      detail: "ENGINEERING / PRODUCT",
    },
    { label: "Contact", href: "#contact", detail: "LET'S BUILD" },
  ];
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function open() {
    if (!dialog.current || dialog.current.open) return;
    setClosing(false);
    dialog.current.showModal();
    setMenu(true);
    document.documentElement.classList.add("menu-active");
  }
  function close(href?: string) {
    if (closing || !dialog.current?.open) return;
    setClosing(true);
    function finish() {
      dialog.current?.close();
      document.documentElement.classList.remove("menu-active");
      setMenu(false);
      setClosing(false);
      if (href) {
        if (location.hash === href)
          document.getElementById(href.slice(1))?.scrollIntoView();
        else location.hash = href;
      } else trigger.current?.focus({ preventScroll: true });
    }
    if (reduced) finish();
    else timer.current = window.setTimeout(finish, 300);
  }
  return (
    <>
      <header className="header">
        <a className="mark" href="#home" aria-label="On Chetrit home">
          <span>OC</span>
          <span className="mark-dot" />
        </a>
        <div className="header-location" aria-hidden="true">
          01 / INTRO
        </div>
        <div className="header-actions">
          <a className="cv-link" href={profile.cv} download>
            Resume <Download size={16} />
          </a>
          <button
            ref={trigger}
            className="menu-button"
            aria-label="Open menu"
            aria-expanded={menu}
            aria-controls="site-menu"
            onClick={open}
          >
            <span>MENU</span>
            <Menu size={22} />
          </button>
        </div>
        <div className="page-progress" aria-hidden="true">
          <i className="page-progress-fill" />
        </div>
      </header>
      <dialog
        ref={dialog}
        id="site-menu"
        className={"menu-dialog" + (closing ? " is-closing" : "")}
        aria-labelledby="menu-heading"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => {
          document.documentElement.classList.remove("menu-active");
          setMenu(false);
          setClosing(false);
        }}
      >
        <div className="menu-shell">
          <div className="menu-top">
            <span className="menu-brand">
              OC<span>.</span>
            </span>
            <span id="menu-heading">NAVIGATION / INDEX</span>
            <button
              className="menu-close"
              aria-label="Close menu"
              onClick={() => close()}
              autoFocus
            >
              <span>CLOSE</span>
              <X size={23} />
            </button>
          </div>
          <nav className="menu-nav" aria-label="Main navigation">
            {links.map((item, i) => (
              <a
                key={item.href}
                href={item.href}
                style={{ "--menu-delay": `${i * 65 + 120}ms` } as CSSProperties}
                onClick={(e) => {
                  e.preventDefault();
                  close(item.href);
                }}
              >
                <span className="menu-number">/{num(i + 1)}</span>
                <span className="menu-word">
                  {item.label}
                  <ArrowUpRight aria-hidden="true" />
                </span>
                <span className="menu-detail">{item.detail}</span>
              </a>
            ))}
          </nav>
          <div className="menu-bottom">
            <span>ON CHETRIT / SOFTWARE DEVELOPER</span>
            <a href={profile.cv} download>
              DOWNLOAD CV <Download size={16} />
            </a>
          </div>
        </div>
      </dialog>
    </>
  );
}

function Hero({ paused, onPause }: { paused: boolean; onPause: () => void }) {
  const motion = useRef<Motion>({ x: 0, y: 0, spin: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const still = reduced || paused;
  const project = sceneProjects[selected];
  const [webgl] = useState(() => {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      const ok = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return ok;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "80px" },
    );
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  function move(e: PointerEvent<HTMLElement>) {
    if (still || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    motion.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    motion.current.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  }
  function change(by: number) {
    setSelected((i) => (i + by + sceneProjects.length) % sceneProjects.length);
  }
  return (
    <section
      className="hero"
      id="home"
      aria-label="Introduction"
      onPointerMove={move}
      onPointerLeave={() => {
        motion.current.x = 0;
        motion.current.y = 0;
      }}
    >
      <div className="hero-inner">
        <div className="hero-meta">
          <span>SOFTWARE DEVELOPER</span>
          <span className="status">
            <i /> TEL AVIV, IL
          </span>
        </div>
        <div className="hero-main">
          <div className="hero-type">
            <h1>
              <span className="hero-line">
                <span>ON</span>
              </span>
              <span className="hero-line">
                <span>
                  CHETRIT<span className="period">.</span>
                </span>
              </span>
            </h1>
            <div className="hero-desc">
              <p>Engineering thoughtful digital experiences.</p>
              <a className="action" href="#work">
                Explore work <ArrowDown size={18} />
              </a>
            </div>
          </div>
          <div
            className="stage"
            ref={stage}
            style={{ "--project-accent": project.color } as CSSProperties}
          >
            <div className="scene-area" aria-label="Animated project gallery">
              <KineticCanvas
                motion={motion}
                selected={selected}
                active={visible}
                still={still}
                showScreens={!ready || !webgl}
              />
              {webgl && (
                <SceneBoundary onError={() => setReady(false)}>
                  <Suspense fallback={null}>
                    <Scene
                      motion={motion}
                      selected={selected}
                      reduced={still}
                      visible={visible}
                      onReady={setReady}
                    />
                  </Suspense>
                </SceneBoundary>
              )}
              <div className="scene-label">
                <span className="orbit-dot" /> LIVE PROJECTS{" "}
                <span className="canvas-mode">
                  {ready && webgl ? "3D" : "CANVAS"}
                </span>
              </div>
            </div>
            <div className="stage-controls">
              <div className="stage-project">
                <span>
                  {num(selected + 1)} / {num(sceneProjects.length)}
                </span>
                <strong key={project.repo} className="project-name-swap">
                  {project.name}
                </strong>
              </div>
              <div className="stage-arrows">
                <button
                  onClick={() => change(-1)}
                  aria-label="Previous featured project"
                >
                  <ChevronLeft />
                </button>
                <button
                  onClick={() => change(1)}
                  aria-label="Next featured project"
                >
                  <ChevronRight />
                </button>
                <a
                  aria-label={"View " + project.name + " project"}
                  href={"#project-" + project.repo.toLowerCase()}
                >
                  <ArrowUpRight />
                </a>
              </div>
            </div>
            <div className="stage-progress" aria-hidden="true">
              {sceneProjects.map((p, i) => (
                <span key={p.repo} className={i === selected ? "active" : ""} />
              ))}
            </div>
          </div>
        </div>
        <div className="hero-bottom">
          <a href="#work">
            SCROLL <ArrowDown size={15} />
          </a>
          <button
            className="motion-toggle"
            aria-label={paused ? "Resume motion" : "Pause motion"}
            onClick={onPause}
            disabled={reduced}
          >
            {paused ? <Play size={13} /> : <Pause size={13} />}{" "}
            {reduced
              ? "REDUCED MOTION"
              : paused
                ? "RESUME MOTION"
                : "PAUSE MOTION"}
          </button>
          <span>PORTFOLIO / {year}</span>
        </div>
      </div>
    </section>
  );
}
function ProjectGraphic({ project }: { project: Project }) {
  if (project.image)
    return (
      <div className="project-screen">
        <img
          loading="lazy"
          src={asset(project.image)}
          alt={project.name + " interface"}
        />
      </div>
    );
  const pantry = project.graphic === "pantry",
    vinyl = project.graphic === "vinyl";
  return (
    <div
      className={
        "project-art " +
        (pantry ? "pantry-art" : vinyl ? "vinyl-art" : "kitchen-art")
      }
      aria-label={project.name + " illustrated product overview"}
    >
      <div className="art-title">
        {pantry ? "PANTRY" : vinyl ? "COVER" : "DECIDE"}
        <br />
        <i>{pantry ? "TO CART" : vinyl ? "TO COVER" : "WHAT'S NEXT"}</i>
      </div>
      <div className="mini-phone">
        <div className="phone-top">
          <span>9:41</span>
          <i />
          <span>•••</span>
        </div>
        <div className="phone-body">
          {pantry && (
            <img
              className="pantros-icon"
              src={asset("pantros-icon.webp")}
              alt="Pantros app icon"
            />
          )}
          <small>
            {pantry
              ? "PANTRY OVERVIEW"
              : vinyl
                ? "COLLECTION VIEW"
                : "MEAL IDEAS"}
          </small>
          <strong>
            {pantry
              ? "Your kitchen"
              : vinyl
                ? "Explore collection"
                : "Dinner, sorted."}
          </strong>
          <div className="phone-visual">
            {pantry || vinyl ? (
              <>
                <i />
                <i />
                <i />
                {pantry && <i />}
              </>
            ) : (
              <div className="food-disc">
                <i />
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          <div className="phone-row">
            <span>
              {pantry ? "Groceries" : vinyl ? "Collection" : "Explore meals"}
            </span>
            <b>↗</b>
          </div>
          <div className="phone-row">
            <span>
              {pantry
                ? "Shopping list"
                : vinyl
                  ? "Search & filter"
                  : "Meal history"}
            </span>
            <b>↗</b>
          </div>
        </div>
        <div className="phone-bar" />
      </div>
      <span className="art-caption">PRODUCT CONCEPT ILLUSTRATION</span>
    </div>
  );
}
function ProjectCard({ project, index }: { project: Project; index: number }) {
  function move(e: PointerEvent<HTMLDivElement>) {
    if (
      e.pointerType === "touch" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const r = e.currentTarget.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    for (const [key, val] of [
      ["--px", `${x * 100}%`],
      ["--py", `${y * 100}%`],
      ["--card-rx", `${(0.5 - y) * 10}deg`],
      ["--card-ry", `${(x - 0.5) * 14}deg`],
    ])
      e.currentTarget.style.setProperty(key, val);
  }
  return (
    <article
      className="project"
      id={"project-" + project.repo.toLowerCase()}
      data-reveal="card"
      style={{ "--accent": project.color } as CSSProperties}
    >
      <div
        className="project-visual"
        onPointerMove={move}
        onPointerLeave={(e) => {
          for (const k of ["--px", "--py", "--card-rx", "--card-ry"])
            e.currentTarget.style.removeProperty(k);
        }}
      >
        <div className="project-orbit" aria-hidden="true" />
        <span className="project-number">{num(index + 1)}.</span>
        <span className="project-kind">{project.type.toUpperCase()}</span>
        <ProjectGraphic project={project} />
        <a
          href={project.live || profile.github + "/" + project.repo}
          className="visual-link"
          aria-label={"Open " + project.name}
        >
          <ArrowUpRight size={28} />
        </a>
      </div>
      <div className="project-copy">
        <div className="project-title-row">
          <h3>{project.name}</h3>
          <span>{project.label}</span>
        </div>
        <p className="project-summary">{project.summary}</p>
        <div className="project-details">
          <span className="tech-list">{project.stack.join(" / ")}</span>
          <div className="project-links">
            {project.live && (
              <a className="solid-link" href={project.live}>
                Live demo <ArrowUpRight size={14} />
              </a>
            )}
            <a
              className="source-link"
              href={profile.github + "/" + project.repo}
            >
              Source code <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
function Work() {
  return (
    <section className="work content" id="work">
      <div className="section-top" data-reveal="line">
        <span className="index">01 / WORK</span>
        <span>{num(projects.length)} PROJECTS</span>
      </div>
      <div className="section-head" data-reveal="heading">
        <h2>
          Selected
          <br />
          <em>work.</em>
        </h2>
        <p>
          Web & mobile.
          <br />
          Made to be used.
        </p>
      </div>
      <div className="projects">
        {projects.map((p, i) => (
          <ProjectCard key={p.repo} project={p} index={i} />
        ))}
      </div>
    </section>
  );
}
function Experience() {
  return (
    <section className="experience content" id="experience">
      <div className="section-top" data-reveal="line">
        <span className="index">02 / EXPERIENCE</span>
        <span>2022 — NOW</span>
      </div>
      <div className="experience-inner">
        <h2 data-reveal="heading">
          Design
          <br />
          meets <em>code.</em>
        </h2>
        <div className="career">
          <p className="experience-intro" data-reveal="line">
            Frontend, eCommerce & payments.
          </p>
          <div className="career-row" data-reveal="line">
            <span>2024 — NOW</span>
            <div>
              <h3>10bis / Just Eat Takeaway</h3>
              <p>React, TypeScript, payments & design systems.</p>
            </div>
          </div>
          <div className="career-row" data-reveal="line">
            <span>2022 — 2024</span>
            <div>
              <h3>Code Oasis</h3>
              <p>Next.js, Magento PWA & GraphQL.</p>
            </div>
          </div>
          <a className="action dark-action" href={profile.cv} download>
            Download my CV <Download size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}
function Footer({ paused }: { paused: boolean }) {
  const motion = useRef<Motion>({ x: 0, y: 0, spin: 0 });
  const node = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  const [copied, setCopied] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setActive(entry.isIntersecting),
    );
    if (node.current) observer.observe(node.current);
    return () => observer.disconnect();
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <footer
      ref={node}
      className="content footer"
      id="contact"
      onPointerMove={(e) => {
        if (paused || reduced || e.pointerType === "touch") return;
        const r = e.currentTarget.getBoundingClientRect();
        motion.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        motion.current.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      }}
      onPointerLeave={() => {
        motion.current.x = 0;
        motion.current.y = 0;
      }}
    >
      <div className="footer-field">
        <KineticCanvas
          motion={motion}
          active={active}
          still={paused || reduced}
          showScreens={false}
          variant="footer"
        />
      </div>
      <div className="section-top" data-reveal="line">
        <span className="index">03 / CONTACT</span>
        <a href="#home">BACK TO TOP ↑</a>
      </div>
      <div className="footer-main" data-reveal="card">
        <div>
          <span className="footer-kicker">
            <i /> OPEN TO WHAT'S NEXT
          </span>
          <h2>
            Let’s
            <br />
            <em>connect.</em>
          </h2>
        </div>
        <a
          className="contact-arrow"
          href={"mailto:" + profile.email}
          aria-label="Email On Chetrit"
        >
          <ArrowUpRight />
          <span>GET IN TOUCH</span>
        </a>
      </div>
      <div className="footer-email">
        <a href={"mailto:" + profile.email}>{profile.email}</a>
        <button aria-label="Copy email address" onClick={copy}>
          <Copy size={16} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="footer-small">
        <span>© {year} ON CHETRIT</span>
        <div className="footer-links">
          <a href={profile.github}>GitHub ↗</a>
          <a href={profile.linkedin}>LinkedIn ↗</a>
          <a href={profile.cv} download>
            Resume <Download size={15} />
          </a>
        </div>
        <span>DESIGNED & BUILT IN TEL AVIV</span>
      </div>
    </footer>
  );
}
export default function App() {
  const [paused, setPaused] = useState(false);
  usePortfolioMotion(paused);
  return (
    <>
      <a className="skip" href="#work">
        Skip to projects
      </a>
      <Header />
      <main>
        <Hero paused={paused} onPause={() => setPaused((p) => !p)} />
        <Work />
        <Experience />
      </main>
      <Footer paused={paused} />
    </>
  );
}
