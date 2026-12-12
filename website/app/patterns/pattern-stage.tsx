"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { mountInstrument } from "./instrument";

export function PatternStage({ standalone = false, children }: { standalone?: boolean; children?: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (host.current) return mountInstrument(host.current, standalone);
  }, [standalone]);
  return (
    <div ref={host} id={standalone ? "pattern-landing" : "pattern-stage"}
      aria-hidden={standalone ? undefined : true} inert={!standalone}>
      {children}
    </div>
  );
}
