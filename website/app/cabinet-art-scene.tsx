"use client";

/* eslint-disable @next/next/no-img-element -- Registered 2.5D frames must share their exact source coordinate system. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useId, type RefObject } from "react";
import { glassTextures, GLASS_SLOT, GLASS_START, GLASSES_PER_SHELF } from "./cabinet-years";
import { useCocktailYears } from "./cocktail-years-context";
import { useCabinetTransition } from "./cabinet-transition";

import { CabinetBody, fitArtwork, CLOSED, OPEN, center, radius, pivot, perspective, swing, thickness } from "./cabinet-body";

type CabinetArtSceneProps = {
  openSide: CabinetDoorSide | null;
  workspaceOpen: boolean;
  yearOffset: number;
  quiet: boolean;
  overlayRef: RefObject<HTMLDivElement | null>;
  activeTarget: string | null;
  onCabinetReady: (ready: boolean) => void;
};

export type CabinetDoorSide = "cooking" | "cocktails";

export const cabinetDoorRegistry = {
  cooking: { hinge: "left", openable: false, artwork: "reserved" },
  cocktails: { hinge: "right", openable: true, artwork: "registered-r3" },
} as const satisfies Record<CabinetDoorSide, { hinge: "left" | "right"; openable: boolean; artwork: string }>;

const ART_WIDTH = 1536;
const ART_HEIGHT = 1024;
type LocalLayout = ReturnType<typeof fitArtwork>;

export function CabinetArtScene({ openSide, workspaceOpen, yearOffset, quiet, overlayRef, activeTarget, onCabinetReady }: CabinetArtSceneProps) {
  const adventYears = useCocktailYears();
  const mountRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<HTMLDivElement>(null);
  const clipId = useId().replaceAll(":", "");
  const animationFrame = useRef(0);
  const progress = useRef(0);
  const ready = useRef(false);
  const [assetsState, setAssetsState] = useState<"loading" | "ready" | "error">("loading");
  const [layout, setLayout] = useState<LocalLayout>(() => fitArtwork(1, 1, false, false));
  const currentLayout = useRef(layout);
  const { arrived } = useCabinetTransition();

  const applyProgress = useCallback((value: number) => {
    const bounded = Math.max(0, Math.min(1, value));
    progress.current = bounded;
    const angle = bounded * swing;
    if (doorRef.current) doorRef.current.style.transform = `rotateY(${angle}deg)`;
    artRef.current?.style.setProperty("--leaf-shade", String(.52 * Math.sin(angle * Math.PI / 180)));
    artRef.current?.style.setProperty("--cast-shadow", String(Math.max(0, .92 - bounded * 1.2)));
    const nextReady = bounded >= 0.985;
    if (nextReady !== ready.current) {
      ready.current = nextReady;
      onCabinetReady(nextReady);
    }
  }, [onCabinetReady]);

  useEffect(() => {
    let cancelled = false;
    const sources = [CLOSED, OPEN];
    void Promise.all(sources.map((source) => {
      const image = new Image();
      image.src = source;
      return image.decode();
    })).then(() => {
      if (!cancelled) setAssetsState("ready");
    }).catch(() => {
      if (!cancelled) setAssetsState("error");
    });
    return () => { cancelled = true; };
  }, []);

  useLayoutEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      const target = fitArtwork(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight), !!openSide, workspaceOpen);
      const from = currentLayout.current;
      if (from.width === target.width && from.height === target.height && from.left === target.left && from.top === target.top && from.scale === target.scale && from.compact === target.compact) return;
      if (from.width <= 1 || quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        currentLayout.current = target;
        setLayout(target);
        return;
      }
      const started = performance.now();
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - started) / 420));
        const eased = t * t * (3 - 2 * t);
        const next = { ...target, left: from.left + (target.left - from.left) * eased, top: from.top + (target.top - from.top) * eased, scale: from.scale + (target.scale - from.scale) * eased };
        currentLayout.current = next;
        setLayout(next);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(update);
    observer.observe(mount);
    update();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [workspaceOpen, quiet, openSide]);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const point = (name: string, x: number, y: number) => {
      overlay.style.setProperty(`--anchor-${name}-x`, `${layout.left + x * layout.scale}px`);
      overlay.style.setProperty(`--anchor-${name}-y`, `${layout.top + y * layout.scale}px`);
    };
    point("cooking", 475, 405);
    point("cocktails", 790, 405);
    // Project the back face about the same axis as the CSS hinge.
    const angle = swing * Math.PI / 180;
    const doorPoints = Array.from({length: 41}, (_,i) => {
      const theta = -Math.PI/2 + i*Math.PI/40;
      const dx = Math.min(0, center.x + radius*Math.cos(theta) - pivot);
      const depth = -Math.sin(angle)*dx - thickness*Math.cos(angle);
      const scale = perspective / (perspective-depth);
      return {
        x: pivot + (Math.cos(angle)*dx - thickness*Math.sin(angle))*scale,
        y: center.y + radius*Math.sin(theta)*scale,
      };
    });
    const left=Math.min(...doorPoints.map(p=>p.x)),right=Math.max(...doorPoints.map(p=>p.x));
    const top=Math.min(...doorPoints.map(p=>p.y)),bottom=Math.max(...doorPoints.map(p=>p.y));
    overlay.style.setProperty('--door-close-left',`${layout.left+left*layout.scale}px`);
    overlay.style.setProperty('--door-close-top',`${layout.top+top*layout.scale}px`);
    overlay.style.setProperty('--door-close-width',`${(right-left)*layout.scale}px`);
    overlay.style.setProperty('--door-close-height',`${(bottom-top)*layout.scale}px`);
    overlay.style.setProperty('--door-close-shape',`polygon(${doorPoints.map(p=>`${100*(p.x-left)/(right-left)}% ${100*(p.y-top)/(bottom-top)}%`).join(',')})`);
    point("backstory", 731, 205);
    point("advent", 782, 363);
    point("recipes", 761, 550);
    adventYears.forEach(({ year, left, right }) => {
      point(`glass-${year}`, (left + right) / 2 - yearOffset * GLASS_SLOT, 436);
      overlay.style.setProperty(`--glass-${year}-width`, `${(right - left) * layout.scale}px`);
    });
    overlay.style.setProperty("--glass-height", `${92 * layout.scale}px`);
    point("glass-pager", 780, 525);
    overlay.style.setProperty("--shelf-label-width", `${Math.min(186, 240 * layout.scale)}px`);
    overlay.style.setProperty("--shelf-label-size", `${Math.max(12, Math.min(16, 15 * layout.scale))}px`);
    overlay.dataset.compact = String(layout.compact);
    overlay.style.setProperty("--story-width", `${Math.min(160, 166 * layout.scale)}px`);
    overlay.style.setProperty("--controls-top", layout.landscape ? `${layout.height/2 - 90}px` : `${layout.usableHeight}px`);
    overlay.style.setProperty("--controls-center", `${layout.landscape ? layout.usableWidth*(.74/.49) : layout.usableWidth/2}px`);
    overlay.style.setProperty("--controls-width", `${Math.min(510, layout.usableWidth*.96)}px`);
  }, [layout, overlayRef, yearOffset, adventYears]);

  useEffect(() => {
    if (assetsState !== "loading" && layout.width > 1) arrived();
  }, [assetsState, layout.width, arrived]);

  useEffect(() => {
    cancelAnimationFrame(animationFrame.current);
    const target = assetsState === "ready" && openSide === "cocktails" && cabinetDoorRegistry.cocktails.openable ? 1 : 0;
    const start = progress.current;
    const reduced = quiet || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || Math.abs(target - start) < 0.001) {
      applyProgress(target);
      return;
    }
    const started = performance.now();
    const duration = 650 * Math.abs(target - start);
    const animate = (now: number) => {
      const elapsed = Math.min(1, (now - started) / Math.max(1, duration));
      const eased = elapsed < 0.5 ? 2 * elapsed * elapsed : 1 - Math.pow(-2 * elapsed + 2, 2) / 2;
      applyProgress(start + (target - start) * eased);
      if (elapsed < 1) animationFrame.current = requestAnimationFrame(animate);
    };
    animationFrame.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame.current);
  }, [applyProgress, assetsState, openSide, quiet]);

  useEffect(() => () => {
    cancelAnimationFrame(animationFrame.current);
    ready.current = false;
    onCabinetReady(false);
  }, [onCabinetReady]);

  const artStyle = {
    visibility: assetsState === "ready" && layout.width > 1 ? "visible" as const : "hidden" as const,
    width: `${ART_WIDTH}px`,
    height: `${ART_HEIGHT}px`,
    transform: `translate3d(${layout.left}px, ${layout.top}px, 0) scale(${layout.scale})`,
  };

  return <>
    <div className={`cabinet-art-scene ${openSide === "cocktails" ? "cabinet-art-open" : "cabinet-art-closed"} ${workspaceOpen ? "cabinet-workspace-open" : ""} ${activeTarget ? `cabinet-target-${activeTarget}` : ""}`} data-open-side={openSide ?? "none"} ref={mountRef} aria-hidden="true">
      <div className="cabinet-art-root" ref={artRef} style={artStyle}>
        <CabinetBody doorRef={doorRef}>
        <svg width="1536" height="1024" viewBox="0 0 1536 1024" aria-hidden="true">
          <defs>
            <clipPath id={`${clipId}-glass-shelf`}><rect x="640" y="390" width="285" height="86" /></clipPath>
            <linearGradient id={`${clipId}-glass-wall`} x1="630" x2="925" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stopColor="#0e0300" /><stop offset=".25" stopColor="#120501" /><stop offset=".55" stopColor="#140500" /><stop offset=".88" stopColor="#1d0900" /><stop offset="1" stopColor="#0c0400" /></linearGradient>
            <linearGradient id={`${clipId}-wall-feather`} x1="0" x2="0" y1="390" y2="474" gradientUnits="userSpaceOnUse"><stop stopColor="black" /><stop offset=".08" stopColor="white" /><stop offset=".95" stopColor="white" /><stop offset="1" stopColor="black" /></linearGradient>
            <mask id={`${clipId}-wall-mask`}><rect x="630" y="390" width="295" height="84" fill={`url(#${clipId}-wall-feather)`} /></mask>
            {glassTextures.map((texture, index) => <clipPath key={index} id={`${clipId}-glass-${index}`}><path d={texture.outline} /></clipPath>)}
            <clipPath id={`${clipId}-ingredients`}><rect x="636" y="565" width="278" height="132" /></clipPath>
          </defs>
          <g>
            <image href={OPEN} width="1536" height="1024" />
            <path d="M630 390 H925 V474 H630 Z" fill={`url(#${clipId}-glass-wall)`} mask={`url(#${clipId}-wall-mask)`} />
            <g clipPath={`url(#${clipId}-glass-shelf)`}>
              <g className="cabinet-glass-strip" style={{ transform: `translateX(${-yearOffset * GLASS_SLOT}px)` }}>
                {adventYears.map(({ year }, index) => {
                  const textureIndex = ((year - 2020) % GLASSES_PER_SHELF + GLASSES_PER_SHELF) % GLASSES_PER_SHELF;
                  const texture = glassTextures[textureIndex];
                  return <svg key={year} x={GLASS_START + index * GLASS_SLOT} y="390" width={GLASS_SLOT} height="86" viewBox={`${texture.left} 390 ${texture.right - texture.left} 86`} preserveAspectRatio="xMidYMax meet">
                    <image clipPath={`url(#${clipId}-glass-${textureIndex})`} href={OPEN} width="1536" height="1024" />
                  </svg>;
                })}
              </g>
            </g>
            <path d="M628 554 H962 V790 H628 Z" fill="#170802" />
            <g transform="translate(89 90) scale(.86)">
              <image clipPath={`url(#${clipId}-ingredients)`} href={OPEN} width="1536" height="1024" />
            </g>
            <path d="M628 688 H903 V703 H628Z" fill="#48200d" stroke="#270e04" strokeWidth="2" />
            <path d="M628 688 H903" stroke="#a75f30" strokeWidth="2" />
          </g>
        </svg>
        </CabinetBody>
      </div>
    </div>
    {assetsState !== "ready" && <div className={`cabinet-art-status ${assetsState === "error" ? "error" : ""}`} role={assetsState === "error" ? "alert" : "status"}>{assetsState === "error" ? <>Cabinet artwork unavailable. <a href="/cocktails/index.html">Visit the cocktail archive</a></> : "Preparing the cabinet…"}</div>}
  </>;
}
