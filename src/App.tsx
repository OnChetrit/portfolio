import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Menu,
  X,
} from "lucide-react";
import { profile, projects, sceneProjects, asset } from "./content";
import type { Project } from "./content";
import type { Motion } from "./Scene";
import { usePortfolioMotion } from "./usePortfolioMotion";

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

function Hero() {
  const motion = useRef<Motion>({ x: 0, y: 0, spin: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const pointer = useRef({ dragging: false, x: 0 });
  const [selected, setSelected] = useState(0);
  const [webgl] = useState(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      const supported = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      return supported;
    } catch {
      return false;
    }
  });
  const [visible, setVisible] = useState(true);
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const project = sceneProjects[selected];
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "150px" },
    );
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  function change(by: number) {
    setSelected((i) => (i + by + sceneProjects.length) % sceneProjects.length);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduced || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    motion.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    motion.current.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    e.currentTarget.style.setProperty("--mx", e.clientX - rect.left + "px");
    e.currentTarget.style.setProperty("--my", e.clientY - rect.top + "px");
    if (pointer.current.dragging) {
      motion.current.spin = Math.max(
        -0.65,
        Math.min(
          0.65,
          motion.current.spin + (e.clientX - pointer.current.x) * 0.003,
        ),
      );
      pointer.current.x = e.clientX;
    }
    e.currentTarget.style.setProperty(
      "--rx",
      7 - motion.current.y * 11 + "deg",
    );
    e.currentTarget.style.setProperty(
      "--ry",
      -13 + motion.current.x * 20 + motion.current.spin * 42 + "deg",
    );
    e.currentTarget.style.setProperty(
      "--rz",
      -3 - motion.current.x * 3 + "deg",
    );
  }
  const fallback = (
    <div className="fallback-device" aria-hidden="true">
      <img
        key={project.repo}
        className="project-swap"
        src={asset(project.image!)}
        alt=""
      />
      <i />
      <b />
    </div>
  );
  return (
    <section className="hero" id="home" aria-label="Introduction">
      <div className="hero-inner">
        <div className="hero-meta">
          <span className="index">01 / INTRO</span>
          <span>BASED IN TEL AVIV · ISRAEL</span>
          <span className="status">
            <i /> SOFTWARE DEVELOPER
          </span>
        </div>
        <div className="hero-main">
          <div className="hero-type">
            <div className="hero-kicker">
              <span className="signal" /> FRONTEND / FULLSTACK
            </div>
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
              <p>
                I build digital experiences where thoughtful design meets
                engineering. React, TypeScript, eCommerce and payments.
              </p>
              <a className="action" href="#work">
                Explore my work <ArrowDown size={20} />
              </a>
            </div>
          </div>
          <div
            className="stage"
            ref={stage}
            onPointerMove={move}
            onPointerDown={(e) => {
              if (
                e.pointerType === "mouse" &&
                (e.target as HTMLElement).closest(".scene-area")
              ) {
                pointer.current = { dragging: true, x: e.clientX };
              }
            }}
            onPointerUp={() => {
              pointer.current.dragging = false;
            }}
            onPointerLeave={(e) => {
              motion.current.x = 0;
              motion.current.y = 0;
              motion.current.spin = 0;
              pointer.current.dragging = false;
              for (const key of ["--rx", "--ry", "--rz", "--mx", "--my"])
                e.currentTarget.style.removeProperty(key);
            }}
            style={{ "--project-accent": project.color } as CSSProperties}
          >
            <div className="stage-lines" aria-hidden="true" />
            <div className="stage-top">
              <span>
                <i /> INTERACTIVE SHOWCASE
              </span>
              <span>{ready && webgl ? "WEBGL / R3F" : "CSS 3D / PREVIEW"}</span>
            </div>
            <div className="scene-area">
              <div className="stage-crosshair" aria-hidden="true">
                +
              </div>
              <div
                className={
                  "scene-fallback" + (ready && webgl ? " scene-loaded" : "")
                }
              >
                {fallback}
              </div>
              {webgl && (
                <SceneBoundary onError={() => setReady(false)}>
                  <Suspense fallback={null}>
                    <Scene
                      motion={motion}
                      project={project}
                      reduced={reduced}
                      visible={visible}
                      onReady={setReady}
                    />
                  </Suspense>
                </SceneBoundary>
              )}
              <span className="stage-note">
                {reduced ? (
                  "SELECT A PROJECT"
                ) : (
                  <>
                    <span className="pointer-hint">MOVE / DRAG TO EXPLORE</span>
                    <span className="touch-hint">
                      USE THE ARROWS TO EXPLORE
                    </span>
                  </>
                )}
              </span>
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
          <span>
            CREATIVE DEVELOPMENT <b>✳</b> PRODUCTS & EXPERIENCES
          </span>
          <a href="#work">
            SCROLL TO DISCOVER <ArrowDown size={14} />
          </a>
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
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    e.currentTarget.style.setProperty("--card-ry", `${(x - 0.5) * 16}deg`);
    e.currentTarget.style.setProperty("--card-rx", `${(0.5 - y) * 12}deg`);
    e.currentTarget.style.setProperty("--px", x * 100 + "%");
    e.currentTarget.style.setProperty(
      "--py",
      ((e.clientY - r.top) / r.height) * 100 + "%",
    );
  }
  return (
    <article
      className="project"
      data-reveal="card"
      id={"project-" + project.repo.toLowerCase()}
      style={{ "--accent": project.color } as CSSProperties}
    >
      <div
        className="project-visual"
        onPointerMove={move}
        onPointerLeave={(e) => {
          for (const key of ["--card-ry", "--card-rx", "--px", "--py"])
            e.currentTarget.style.removeProperty(key);
        }}
      >
        <span className="project-number">/{num(index + 1)}</span>
        <span className="project-kind">
          {project.type.toUpperCase()} / {project.label.toUpperCase()}
        </span>
        <ProjectGraphic project={project} />
        <a
          className="visual-link"
          href={project.live || profile.github + "/" + project.repo}
          aria-label={"Open " + project.name}
        >
          <ArrowUpRight size={27} />
        </a>
      </div>
      <div className="project-copy">
        <div>
          <span className="project-label">{project.label}</span>
          <h3>{project.name}</h3>
        </div>
        <p className="project-summary">{project.summary}</p>
        <p>{project.detail}</p>
        <div className="tags">
          {project.stack.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="project-links">
          {project.live && (
            <a className="solid-link" href={project.live}>
              Live demo <ArrowUpRight size={16} />
            </a>
          )}
          <a className="source-link" href={profile.github + "/" + project.repo}>
            {" "}
            Source code <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </article>
  );
}
function Work() {
  const [filter, setFilter] = useState<"All" | "Web" | "Mobile">("All");
  const filtered = projects.filter(
    (p) => filter === "All" || p.type === filter,
  );
  useEffect(() => {
    function handler() {
      if (location.hash.startsWith("#project-")) setFilter("All");
    }
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  return (
    <section className="work content" id="work">
      <div className="section-top" data-reveal="line">
        <span className="index">02 / SELECTED WORK</span>
        <span>PROJECT INDEX / {num(projects.length)}</span>
      </div>
      <div className="section-head" data-reveal="heading">
        <h2>
          BUILT TO
          <br />
          <em>BE USED.</em>
        </h2>
        <p>
          A selection of web and mobile applications, from real-time
          interactions to developer tools and everyday products.
        </p>
      </div>
      <div className="work-toolbar" data-reveal="line">
        <span>
          SELECT A PROJECT <ArrowDown size={14} />
        </span>
        <div role="group" aria-label="Filter projects">
          {(["All", "Web", "Mobile"] as const).map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}{" "}
              <span>
                {num(
                  f === "All"
                    ? projects.length
                    : projects.filter((p) => p.type === f).length,
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="projects">
        {filtered.map((p) => (
          <ProjectCard project={p} index={projects.indexOf(p)} key={p.repo} />
        ))}
      </div>
    </section>
  );
}
function Experience() {
  return (
    <section className="experience content" id="experience">
      <div className="section-top" data-reveal="line">
        <span className="index">03 / EXPERIENCE</span>
        <span>ENGINEERING / PRODUCT</span>
      </div>
      <div className="experience-inner">
        <h2 data-reveal="heading">
          DESIGN
          <br />
          MEETS
          <br />
          <em>LOGIC.</em>
        </h2>
        <div className="career">
          <p className="experience-intro" data-reveal="line">
            Frontend engineering with a product mindset. My experience spans
            eCommerce, payments and modern React applications.
          </p>
          <div className="career-row" data-reveal="line">
            <span>2024 — PRESENT</span>
            <div>
              <h3>10bis / Just Eat Takeaway</h3>
              <p>
                React & TypeScript, payments and funding flows, design systems
                and customer-facing interfaces.
              </p>
            </div>
          </div>
          <div className="career-row" data-reveal="line">
            <span>2022 — 2024</span>
            <div>
              <h3>Code Oasis</h3>
              <p>
                React, Next.js and Magento PWA Studio, GraphQL integrations and
                performance-oriented eCommerce interfaces.
              </p>
            </div>
          </div>
          <a className="action dark-action" href={profile.cv} download>
            Download my CV <Download size={19} />
          </a>
        </div>
      </div>
    </section>
  );
}
function Footer() {
  return (
    <footer id="contact" className="content footer">
      <div className="section-top" data-reveal="line">
        <span className="index">04 / CONTACT</span>
        <a href="#home">BACK TO TOP ↑</a>
      </div>
      <div className="contact-title" data-reveal="heading">
        <h2>
          LET'S
          <br />
          <em>BUILD.</em>
        </h2>
        <a
          href={"mailto:" + profile.email}
          className="contact-arrow"
          aria-label="Email On Chetrit"
        >
          <ArrowUpRight />
        </a>
      </div>
      <div className="contact-links" data-reveal="line">
        <a href={"mailto:" + profile.email}>
          <Mail size={20} />
          {profile.email}
        </a>
        <a href={profile.github}>
          GitHub <ArrowUpRight size={15} />
        </a>
        <a href={profile.linkedin}>
          LinkedIn <ArrowUpRight size={15} />
        </a>
        <a href={profile.cv} download>
          Resume <Download size={18} />
        </a>
      </div>
      <div className="footer-small">
        <span>© {year} ON CHETRIT</span>
        <span>MADE WITH REACT / TYPESCRIPT / R3F</span>
        <a href="#home">
          RETURN TO START <ArrowRight size={14} />
        </a>
      </div>
    </footer>
  );
}
export default function App() {
  usePortfolioMotion();
  return (
    <>
      <a className="skip" href="#work">
        Skip to projects
      </a>
      <Header />
      <main>
        <Hero />
        <div className="motion-band" aria-hidden="true">
          <div className="motion-band-track">
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i}>
                SELECTED WORK <b>✳</b> ENGINEERED TO MOVE <b>✳</b> REACT /
                TYPESCRIPT <b>✳</b>{" "}
              </span>
            ))}
          </div>
        </div>
        <Work />
        <Experience />
      </main>
      <Footer />
    </>
  );
}
