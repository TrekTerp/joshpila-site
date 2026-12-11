"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ForgeDeparture } from "./forge-departure";
import { CabinetBody, CLOSED, OPEN, PLANET, GRAIN, center, fitArtwork } from "./cabinet-body";

type Capture = () => ForgeDeparture | null;
type Run = { frame: ForgeDeparture; phase: "loading" | "zoom" | "waiting" | "release" };
type Transition = {
  active: boolean;
  prepare: () => void;
  begin: (capture: Capture | null, quiet: boolean) => void;
  arrived: () => void;
};
const Context = createContext<Transition>({ active: false, prepare() {}, begin() {}, arrived() {} });
export const useCabinetTransition = () => useContext(Context);
const destination = "/study/cabinet/";
const sources = [CLOSED, OPEN, PLANET, GRAIN];

function loadArt() {
  return Promise.all(sources.map(async src => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }));
}

function Approach({ run, skip, finish }: { run: Run; skip: () => void; finish: () => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const globe = useRef<HTMLDivElement>(null);
  const { frame, phase } = run;
  const [target, setTarget] = useState(() => fitArtwork(1, 1, false, false));
  useLayoutEffect(() => {
    const box = mount.current!;
    const update = () => {
      const bounds = box.getBoundingClientRect();
      const fit = fitArtwork(box.clientWidth, box.clientHeight, false, false);
      setTarget({ ...fit, left: fit.left + bounds.left, top: fit.top + bounds.top });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    if (frame.surface) globe.current!.replaceChildren(frame.surface);
    return () => observer.disconnect();
  }, [frame]);
  const scale = frame.radius / 350;
  const start = { left:frame.centerX - center.x * scale, top:frame.centerY - center.y * scale, scale };
  const pose = phase === "loading" ? start : target;
  return <div className={`cabinet-transition-owner transition-${phase} motion-study study-cabinet section-overview`} role="dialog" aria-label="Approaching Cooking and Cocktails" aria-modal="true">
    <div className="cabinet-transition-backdrop" aria-hidden="true">
      <div className="motion-stage"><div className="study-starfield" /><div className="cabinet-art-scene" ref={mount} /></div>
    </div>
    <div className="cabinet-transition-art" aria-hidden="true"
      style={{ transform: `translate3d(${pose.left}px,${pose.top}px,0) scale(${pose.scale})` }}
      onTransitionEnd={e => { if (e.target === e.currentTarget && e.propertyName === "transform" && phase === "zoom") finish(); }}>
      <div ref={globe} className="cabinet-source" />
      <img className={frame.surface ? "cabinet-planet" : "cabinet-planet chart-planet"} src={PLANET} alt="" />
      <img className="cabinet-grain" src={GRAIN} alt="" />
      <div className="cabinet-final"><CabinetBody /></div>
    </div>
    {(phase === "loading" || phase === "zoom") && <button autoFocus className="cabinet-transition-skip" onClick={skip}>Skip approach</button>}
  </div>;
}

export function CabinetTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [run, setRun] = useState<Run | null>(null);
  const preload = useRef<ReturnType<typeof loadArt> | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const focusTarget = useRef<"destination" | "origin" | null>(null);
  // Focus only after React has removed inert from the underlying page.
  useLayoutEffect(() => {
    if (run || !focusTarget.current) return;
    const target = focusTarget.current === "origin" ? origin.current :
      document.querySelector<HTMLElement>(".cabinet-art-status a, .cocktail-door-control");
    focusTarget.current = null;
    target?.focus({ preventScroll:true });
  }, [run]);
  const prepare = useCallback(() => {
    if (!preload.current) {
      preload.current = loadArt();
      void preload.current.catch(() => { preload.current = null; });
    }
    router.prefetch(destination);
  }, [router]);

  const navigate = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("selected","cocktails");
    window.history.replaceState(window.history.state, "", url);
    router.push(destination);
  }, [router]);
  const begin = useCallback((capture: Capture | null, quiet: boolean) => {
    if (run) return;
    if (!capture || quiet || matchMedia("(prefers-reduced-motion: reduce)").matches) return navigate();
    let frame;
    try { frame = capture(); } catch { return navigate(); }
    if (!frame) return navigate();
    origin.current = document.activeElement as HTMLElement;
    prepare();
    setRun({ frame, phase:"loading" });
  }, [run, navigate, prepare]);
  const finish = useCallback(() => {
    setRun(current => current && { ...current, phase:"waiting" });
    navigate();
  }, [navigate]);
  const arrived = useCallback(() => {
    setRun(current => current?.phase === "waiting" ? { ...current, phase:"release" } : current);
  }, []);
  const frame = run?.frame;
  useEffect(() => {
    if (!frame) return;
    const restore = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const cancel = () => setRun(null);
    window.addEventListener("popstate", cancel);
    return () => {
      frame.release();
      document.body.style.overflow = restore;
      window.removeEventListener("popstate", cancel);
    };
  }, [frame]);
  useEffect(() => {
    if (!run) return;
    const { phase } = run;
    let raf = 0;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || phase === "waiting" || phase === "release") return;
      focusTarget.current = "origin";
      setRun(null);
    };
    window.addEventListener("keydown", escape);
    if (phase === "loading") {
      timer = setTimeout(finish, 2400);
      void preload.current?.then(() => {
        if (cancelled) return;
        raf = requestAnimationFrame(() => {
          raf = requestAnimationFrame(() => setRun({ ...run, phase:"zoom" }));
        });
      }).catch(() => { if (!cancelled) finish(); });
    } else if (phase === "zoom") {
      // Failsafe for a suppressed transitionend (e.g. an OS motion change).
      timer = setTimeout(finish, 1800);
    } else {
      timer = setTimeout(() => {
        if (phase === "release") focusTarget.current = "destination";
        else if (location.pathname.replace(/\/$/,"") !== "/study/cabinet") location.assign(destination);
        setRun(null);
      }, phase === "release" ? 220 : 4000);
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", escape);
    };
  }, [run, finish]);
  useEffect(() => {
    if (pathname !== "/" && pathname.replace(/\/$/, "") !== "/study/cabinet") setRun(null);
  }, [pathname]);
  const value = useMemo(() => ({active: !!run, prepare, begin, arrived}), [run, prepare, begin, arrived]);
  return <Context.Provider value={value}>
    <div style={{display:"contents"}} inert={!!run}>{children}</div>
    {run && <Approach run={run} skip={finish} finish={finish} />}
  </Context.Provider>;
}
