"use client";

import Link from "next/link";
import { PatternStage } from "./patterns/pattern-stage";
import { useRouter, useSearchParams } from "next/navigation";
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { artifactPages, artifactHref, type Artifact } from "./data";
import { useCabinetTransition } from "./cabinet-transition";
import { BrandMark } from "./brand-mark";
import { OrreryChart } from "./orrery-chart";
import { useWorkshopEntrance } from "./workshop-host";
import type { ForgeDeparture } from "./forge-departure";
import type { SkySource } from "./sky-camera";
import { prepareSky } from "./sky-flight";
import { AstronomyLanding } from "./sky-landing";
import { OriginArticle, PatternsArticle } from "./content-rooms";
import { RouteArrow } from "./route-arrow";

const OrreryScene = lazy(() => import("./orrery-scene").then((module) => ({ default: module.OrreryScene })));

function openPatterns() {
  const stage = document.getElementById("pattern-stage");
  if (stage && !stage.dispatchEvent(new Event("approach", {cancelable:true}))) return;
  window.location.assign("/patterns/");
}

function SubjectLinks({ openWorkshop }: { openWorkshop?: () => void }) {
  return <nav className="subject-index" aria-label="Browse subjects">{artifactPages.map((item) => <Link key={item.id} href={artifactHref(item)} onClick={event => {
    if (item.id === "patterns" && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      event.currentTarget.closest("details")?.removeAttribute("open");
      openPatterns();
      return;
    }
    if (item.id !== "workshop" || !openWorkshop || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.currentTarget.closest("details")?.removeAttribute("open");
    openWorkshop();
  }}>{item.short}</Link>)}</nav>;
}

function SiteHeader({ quiet, setQuiet, openWorkshop }: { quiet: boolean; setQuiet: (value: boolean) => void; openWorkshop?: () => void }) {
  return <header className="lab-header orrery-header">
    <Link className="lab-brand" href="/" aria-label="Josh Pila home"><BrandMark /><span><strong>Josh Pila</strong></span></Link>
    <div className="view-controls">
      <details className="subject-menu"><summary>Explore</summary><SubjectLinks openWorkshop={openWorkshop} /></details>
      <label className="motion-switch"><input type="checkbox" checked={quiet} onChange={(event) => setQuiet(event.target.checked)} /><span aria-hidden="true" /> Reduce motion</label>
    </div>
  </header>;
}

class OrreryBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { unavailable: boolean }> {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() {
    if (this.state.unavailable) return this.props.fallback;
    return this.props.children;
  }
}

export function OrreryHome() {
  const [quiet, setQuiet] = useState(false);
  const startWorkshop = useWorkshopEntrance();
  const forge = useRef<(() => ForgeDeparture | null) | null>(null);
  const registerForge = useCallback((capture: (() => ForgeDeparture | null) | null) => { forge.current = capture; }, []);
  const openWorkshop = () => startWorkshop(forge.current, quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    try { setQuiet(localStorage.getItem("orrery-workshop-motion") === "paused"); } catch {}
  }, []);
  function updateMotion(value: boolean) {
    setQuiet(value);
    try { localStorage.setItem("orrery-workshop-motion", value ? "paused" : "running"); } catch {}
  }
  return <><main className={`site-shell concept-orrery ${quiet ? "quiet-motion" : ""}`}>
    <SiteHeader quiet={quiet} setQuiet={updateMotion} openWorkshop={openWorkshop} />
    <Orrery quiet={quiet} registerForge={registerForge} openWorkshop={openWorkshop} />
  </main><PatternStage /></>;
}

// Reading the query string opts its subtree out of prerendering, so this reader renders nothing
// and sits in its own Suspense boundary. The rest of the page is then present in the static HTML.
function SelectedWorldFromQuery({ onSelected }: { onSelected: (item: Artifact) => void }) {
  const selectedId = useSearchParams().get("selected");
  useLayoutEffect(() => {
    const item = artifactPages.find((artifact) => artifact.id === selectedId);
    if (item) onSelected(item);
  }, [selectedId, onSelected]);
  return null;
}

function Orrery({ quiet, registerForge, openWorkshop }: {
  quiet: boolean;
  registerForge: (capture: (() => ForgeDeparture | null) | null) => void;
  openWorkshop: () => void;
}) {
  const router = useRouter();
  const cabinetTransition = useCabinetTransition();
  const [selected, setSelected] = useState<Artifact | null>(null);
  const [departing, setDeparting] = useState(false);
  const skySource = useRef<SkySource | null>(null);
  const sky = useRef<ReturnType<typeof prepareSky> | null>(null);
  const registerSky = useCallback((source: SkySource | null) => { skySource.current = source; }, []);
  useEffect(() => {
    if (selected?.id !== "sky") return;
    const flight = prepareSky(() => skySource.current);
    sky.current = flight;
    return () => { sky.current = null; flight.dispose(); };
  }, [selected?.id]);
  const cabinetCapture = useRef<(() => ForgeDeparture | null) | null>(null);
  const registerCabinet = useCallback((capture: (() => ForgeDeparture | null) | null) => {
    cabinetCapture.current = capture;
  }, []);
  const departureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let arrivalTimer: ReturnType<typeof setTimeout> | null = null;
    let arrivalFrame = 0;
    if (document.body.dataset.orreryTransition === "departing") {
      arrivalFrame = requestAnimationFrame(() => {
        document.body.dataset.orreryTransition = "arriving";
        arrivalTimer = setTimeout(() => { delete document.body.dataset.orreryTransition; }, 500);
      });
    }
    return () => {
      if (departureTimer.current) clearTimeout(departureTimer.current);
      if (arrivalTimer) clearTimeout(arrivalTimer);
      if (arrivalFrame) cancelAnimationFrame(arrivalFrame);
    };
  }, []);
  useEffect(() => {
    const restore = () => {
      setDeparting(false);
      if (departureTimer.current) clearTimeout(departureTimer.current);
    };
    // React can reconnect this scene's effects with its departure state retained.
    // Reset on reactivation as well as full-document browser history restoration.
    restore();
    // Cross-site Back may restore this page from the browser's page cache.
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  const chooseWorld = (item: Artifact) => {
    if (item.id === "patterns") { openPatterns(); return; }
    if (item.id === "origin" || item.id === "workshop") {
      navigateToWorld(item);
      return;
    }
    setSelected(item);
    if (item.id === "cocktails") cabinetTransition.prepare();
  };
  const clearSelection = () => setSelected(null);
  const navigateToWorld = (item: Artifact, destination?: string) => {
    if (departing || cabinetTransition.active) return;
    if (item.id === "sky" && sky.current) {
      sky.current.open(quiet);
      return;
    }
    if (item.id === "patterns") { openPatterns(); return; }
    if (item.id === "workshop") {
      openWorkshop();
      return;
    }
    setSelected(item);
    if (item.id === "cocktails") {
      cabinetTransition.begin(cabinetCapture.current, quiet);
      return;
    }
    setDeparting(true);
    const href = destination ?? artifactHref(item);
    const navigate = () => {
      // Preserve the departing selection for browser Back as well as return links.
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.set("selected", item.id);
      window.history.replaceState(window.history.state, "", returnUrl);
      if (item.href) {
        window.location.assign(href);
      } else router.push(href);
    };
    const skipMotion = quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    departureTimer.current = setTimeout(navigate, skipMotion ? 0 : 460);
  };
  return (
    <section className={`concept-stage orrery-stage ${selected ? "orrery-engaged" : ""} ${departing ? "orrery-departing" : ""} ${cabinetTransition.active ? "orrery-cabinet-departing" : ""}`} aria-labelledby="concept-title">
      <Suspense><SelectedWorldFromQuery onSelected={setSelected} /></Suspense>
      <div className="concept-intro orrery-intro"><h1 id="concept-title">Orrery Ascendant</h1><span>Astronomy, games, recipes, and other projects.</span></div>
      <div className="orrery-viewport">
        <OrreryBoundary fallback={<OrreryChart registerCapture={registerForge} registerCabinet={registerCabinet}
          selected={selected} onClear={clearSelection} onNavigate={navigateToWorld} visit={item => {
            if (item.id === "patterns" || item.id === "sky" || item.id === "cocktails" || item.id === "workshop") chooseWorld(item);
            else window.location.assign(artifactHref(item));
          }} />}><Suspense fallback={<div className="orrery-loading" role="status">Loading Orrery…</div>}>
          <OrreryScene
            registerSky={registerSky}
            captureWorkshop={registerForge}
            selectedId={selected?.id ?? null}
            quiet={quiet}
            onSelect={chooseWorld}
            onClear={clearSelection}
            onNavigate={navigateToWorld}
            captureCabinet={registerCabinet}
          />
        </Suspense></OrreryBoundary>
      </div>
    </section>
  );
}


function ArtifactNavigation({ currentId }: { currentId: string }) {
  return (
    <header className="artifact-header">
      <Link className="artifact-brand" href="/artifact/origin" aria-label="Josh Pila, Origin"><BrandMark /></Link>
      <nav className="artifact-world-nav" aria-label="Worlds">
        {artifactPages.map((artifact) => (
          <Link key={artifact.id} className={currentId === artifact.id ? "active" : ""} href={artifactHref(artifact)} aria-current={currentId === artifact.id ? "page" : undefined}>
            {artifact.short}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function ReturnToOrrery({ item }: { item: Artifact }) {
  const router = useRouter();
  const href = `/?selected=${item.id}`;
  return <Link className="artifact-return" href={href} onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    document.body.dataset.orreryTransition = "departing";
    setTimeout(() => router.push(href), 470);
  }}>Return to Orrery <RouteArrow /></Link>;
}

export function ArtifactPage({ id }: { id: string }) {
  const item = artifactPages.find((artifact) => artifact.id === id)!;
  return (
    <main className={`artifact-page artifact-${id}`}>
      <a className="room-skip-link" href="#room-content">Skip to content</a>
      <ArtifactNavigation currentId={id} />
      {id === "origin" ? <OriginArticle returnLink={<ReturnToOrrery item={item} />} /> : id === "patterns" ? <PatternsArticle returnLink={<ReturnToOrrery item={item} />} /> : id === "sky" ? <div id="room-content" tabIndex={-1}><AstronomyLanding /></div> : id === "writing" ? (
        <article className="writing-entry" id="room-content" tabIndex={-1}>
          <p className="article-kicker">{item.eyebrow}</p>
          <h1>{item.title}</h1>
          <p className="article-deck">{item.description}</p>
          <p>Articles and presentations will be added here.</p>
          <ReturnToOrrery item={item} />
        </article>
      ) : (
        <article className="artifact-entry-shell" id="room-content" tabIndex={-1} style={{ "--entry-accent": item.accent } as React.CSSProperties}>
          <section className="artifact-entry-lead">
            <div><p>{item.eyebrow}</p><h1>{item.title}</h1></div>
            <div><p>{item.description}</p><span>{item.status}</span></div>
          </section>
          <ReturnToOrrery item={item} />
        </article>
      )}
    </main>
  );
}
