"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Component, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { artifactPages, artifactHref, type Artifact } from "./data";
import { useCabinetTransition } from "./cabinet-transition";
import { BrandMark } from "./brand-mark";
import { AstronomyLanding } from "./sky-landing";
import { OriginArticle, PatternsArticle } from "./content-rooms";
import { RouteArrow } from "./route-arrow";

const OrreryScene = lazy(() => import("./orrery-scene").then((module) => ({ default: module.OrreryScene })));

function SubjectLinks() {
  return <nav className="subject-index" aria-label="Browse subjects">{artifactPages.map((item) => <Link key={item.id} href={artifactHref(item)}>{item.short}</Link>)}</nav>;
}

function SiteHeader({ quiet, setQuiet }: { quiet: boolean; setQuiet: (value: boolean) => void }) {
  return <header className="lab-header orrery-header">
    <Link className="lab-brand" href="/" aria-label="Josh Pila home"><BrandMark /><span><strong>Josh Pila</strong></span></Link>
    <div className="view-controls">
      <details className="subject-menu"><summary>Explore</summary><SubjectLinks /></details>
      <label className="motion-switch"><input type="checkbox" checked={quiet} onChange={(event) => setQuiet(event.target.checked)} /><span aria-hidden="true" /> Reduce motion</label>
    </div>
  </header>;
}

class OrreryBoundary extends Component<{ children: ReactNode }, { unavailable: boolean }> {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() {
    if (this.state.unavailable) return <section className="orrery-fallback" aria-label="Explore the collection"><h2>Explore the collection</h2><p>The Orrery isn’t available in this browser. All the destinations are here.</p><SubjectLinks /></section>;
    return this.props.children;
  }
}

export function OrreryHome() {
  const [quiet, setQuiet] = useState(false);
  return <main className={`site-shell concept-orrery ${quiet ? "quiet-motion" : ""}`}>
    <SiteHeader quiet={quiet} setQuiet={setQuiet} />
    <Orrery quiet={quiet} />
  </main>;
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

function Orrery({ quiet }: { quiet: boolean }) {
  const router = useRouter();
  const cabinetTransition = useCabinetTransition();
  const [selected, setSelected] = useState<Artifact | null>(null);
  const [departing, setDeparting] = useState(false);
  const [capturingCabinet, setCapturingCabinet] = useState(false);
  const departureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const beginCabinetTransition = (frame: Parameters<typeof cabinetTransition.begin>[0]) => cabinetTransition.begin(frame, { quiet });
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
      setCapturingCabinet(false);
      if (departureTimer.current) clearTimeout(departureTimer.current);
    };
    // React can reconnect this scene's effects with its departure state retained.
    // Reset on reactivation as well as full-document browser history restoration.
    restore();
    window.addEventListener("cabinet-transition-cancel", restore);
    // Cross-site Back may restore this page from the browser's page cache.
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("cabinet-transition-cancel", restore);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  const chooseWorld = (item: Artifact) => {
    if (item.id === "sky" || item.id === "origin") {
      navigateToWorld(item);
      return;
    }
    setSelected(item);
    if (item.id === "cocktails") cabinetTransition.prepare();
  };
  const clearSelection = () => setSelected(null);
  const navigateToWorld = (item: Artifact, destination?: string) => {
    if (departing) return;
    setSelected(item);
    if (item.id === "cocktails") cabinetTransition.prepare();
    setDeparting(true);
    if (item.id === "cocktails") {
      setCapturingCabinet(true);
      return;
    }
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
    <section className={`concept-stage orrery-stage ${selected ? "orrery-engaged" : ""} ${departing && !capturingCabinet ? "orrery-departing" : ""} ${capturingCabinet ? "orrery-cabinet-departing" : ""}`} aria-labelledby="concept-title">
      <Suspense><SelectedWorldFromQuery onSelected={setSelected} /></Suspense>
      <div className="concept-intro orrery-intro"><h1 id="concept-title">Orrery Ascendant</h1><span>Astronomy, games, recipes, and other projects.</span></div>
      <div className="orrery-viewport">
        <OrreryBoundary><Suspense fallback={<div className="orrery-loading" role="status">Loading Orrery…</div>}>
          <OrreryScene
            selectedId={selected?.id ?? null}
            quiet={quiet}
            onSelect={chooseWorld}
            onClear={clearSelection}
            onNavigate={navigateToWorld}
            transitionActive={capturingCabinet}
            onDepartureFrame={beginCabinetTransition}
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
            <div><p>{item.description}</p>{id !== "origin" && id !== "workshop" && <span>{item.status}</span>}</div>
          </section>
          {id === "workshop" && (
            <>
              <section className="artifact-entry-body" aria-labelledby="image-size-fitter-title">
                <h2 id="image-size-fitter-title" className="font-serif text-3xl">Image Size Fitter</h2>
                <div className="space-y-4">
                  <p>Fit an image under a file-size limit or remove its background and save a transparent cutout. Your photos stay on your device.</p>
                  <p><a className="font-semibold underline underline-offset-4" href="/workshop/image-size-fitter/">Open Image Size Fitter</a></p>
                </div>
              </section>
              <section className="artifact-entry-body" aria-labelledby="wayframe-title">
                <h2 id="wayframe-title" className="font-serif text-3xl">Wayframe</h2>
                <div className="space-y-4">
                  <p>Turn a walk or site visit into a photo map or field report. Group photos by stop, mark where you stood and what you photographed, and export a numbered PDF.</p>
                  <p><a className="font-semibold underline underline-offset-4" href="/workshop/wayframe/wayframe-personal.html">Open Wayframe</a></p>
                </div>
              </section>
              <section className="artifact-entry-body" aria-labelledby="pdf-workbench-title">
                <h2 id="pdf-workbench-title" className="font-serif text-3xl">PDF Workbench</h2>
                <div className="space-y-4">
                  <p>Combine PDFs, rearrange pages, add notes, and edit supported text. Your files stay on your device.</p>
                  <p><a className="font-semibold underline underline-offset-4" href="/workshop/pdf-workbench/PDF-Workbench.html">Open PDF Workbench</a></p>
                </div>
              </section>
            </>
          )}
          <ReturnToOrrery item={item} />
        </article>
      )}
    </main>
  );
}
