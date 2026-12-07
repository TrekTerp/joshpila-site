"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ForgeDeparture } from "./forge-departure";

const workshopPath = "/artifact/workshop/";
type Capture = () => ForgeDeparture | null;
type Start = (capture: Capture | null, quiet: boolean) => void;
type Room = Window & {
  workshopArrival?: (frame: ForgeDeparture, done: (complete: boolean) => void) => void;
  workshopCancelFlight?: () => void;
  workshopSetRoute?: (hash: string, focus: boolean) => void;
  workshopNavigate?: (hash: string) => void;
};
const WorkshopContext = createContext<Start>(() => {});
export const useWorkshopEntrance = () => useContext(WorkshopContext);
const isWorkshop = (path: string) => path.replace(/\/$/, "") === "/artifact/workshop";

// Keep the same room mounted across the Next route change so the captured globe,
// open hatch, and focused patent plate all survive the handoff.
export function WorkshopHost({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const inside = isWorkshop(pathname);
  const frame = useRef<HTMLIFrameElement>(null);
  const launch = useRef<Capture | null>(null);
  const [phase, setPhase] = useState<"loading" | "flying" | "landed" | null>(null);
  const room = () => frame.current?.contentWindow as Room | null;

  const start = useCallback<Start>((capture, quiet) => {
    if (launch.current) return;
    if (quiet || !capture) { router.push(workshopPath); return; }
    router.prefetch(workshopPath);
    launch.current = capture;
    setPhase("loading");
  }, [router]);

  useEffect(() => {
    const sync = () => {
      if (isWorkshop(location.pathname)) room()?.workshopSetRoute?.(location.hash, true);
    };
    const cancel = () => {
      launch.current = null;
      room()?.workshopCancelFlight?.();
      setPhase(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && launch.current) cancel();
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("keydown", onKey);
      cancel();
    };
  }, [pathname]);

  function ready() {
    const child = room();
    if (!child?.workshopSetRoute) { location.assign("/workshop/" + location.hash); return; }
    child.workshopNavigate = hash => {
      if (!isWorkshop(location.pathname)) return;
      if (location.hash !== hash) history.pushState(history.state, "", workshopPath + hash);
      child.workshopSetRoute?.(hash, true);
    };
    const capture = launch.current;
    if (!capture) { child.workshopSetRoute(location.hash, false); return; }
    let globe: ForgeDeparture | null = null;
    try { globe = capture(); } catch { /* Context loss still permits an ordinary visit. */ }
    function finish(complete: boolean) {
      launch.current = null;
      setPhase(complete ? "landed" : null);
      if (complete) router.push(workshopPath, { scroll: false });
    }
    if (!globe || !child.workshopArrival) { globe?.release(); finish(true); return; }
    setPhase("flying");
    child.workshopArrival(globe, finish);
  }

  const moving = phase === "flying" || phase === "landed";
  return <WorkshopContext.Provider value={start}>
    <div style={{ display: inside ? "none" : "contents" }} inert={inside || moving}>{children}</div>
    {(inside || phase) && <iframe ref={frame} title="The Workshop" src="/workshop/" onLoad={ready}
      tabIndex={inside ? 0 : -1} aria-hidden={!inside} style={{
        position: "fixed", inset: 0, width: "100%", height: "100%", border: 0, zIndex: 1000,
        visibility: phase === "loading" && !inside ? "hidden" : "visible",
        pointerEvents: inside ? "auto" : "none", background: "transparent",
      }} />}
  </WorkshopContext.Provider>;
}
