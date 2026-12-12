import React, { useEffect, useRef } from "react";
import { artifacts, type Artifact } from "./data";
import type { ForgeDeparture } from "./forge-departure";
import "./orrery-chart.css";
import { WorldDetail } from "./world-detail";

export function OrreryChart({visit, registerCapture, registerCabinet, selected, onClear, onNavigate}:{
  selected: Artifact | null;
  onClear: () => void;
  onNavigate: (item: Artifact) => void;
  registerCabinet: (capture:(()=>ForgeDeparture|null)|null)=>void;
  visit:(item:Artifact)=>void;
  registerCapture:(capture:(()=>ForgeDeparture|null)|null)=>void;
}) {
  const instrument = useRef<HTMLDivElement>(null);
  const detail = selected?.id === "sky" || selected?.id === "cocktails" ? selected : null;
  useEffect(() => {
    registerCabinet(() => {
      const box = instrument.current?.getBoundingClientRect();
      if (!box) return null;
      return { centerX: box.left + box.width * .3967, centerY: box.top + box.height * .5285,
        radius: box.width * .0166, surface: null, release: () => {} };
    });
    return () => registerCabinet(null);
  }, [registerCabinet]);
  useEffect(() => {
    if (!detail) return;
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector(".cabinet-transition-owner")) onClear(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [detail, onClear]);
  const globe = useRef<HTMLSpanElement>(null);
  const near = useRef<HTMLImageElement>(null);
  const far = useRef<HTMLImageElement>(null);
  useEffect(()=>{
    registerCapture(()=>{
      const node=globe.current;
      if(!node||!far.current?.naturalWidth||!near.current?.naturalWidth)return null;
      const box=node.getBoundingClientRect();
      node.style.visibility="hidden";
      return {surface:far.current.cloneNode() as HTMLImageElement,litSurface:near.current.cloneNode() as HTMLImageElement,
        centerX:box.left+box.width/2,centerY:box.top+box.height/2,radius:box.width/2,
        release:()=>{node.style.visibility="";}};
    });
    return ()=>registerCapture(null);
  },[registerCapture]);
  const anchors=[[51.95,44.40,48,64],[43.78,38.93,28,32],[56.63,33.36,68,23],[63.18,43.12,81,43],
    [39.67,52.85,20,58],[44.58,23.68,46,14],[64.06,59.73,75,71]];
  return <div className="chart-plate" aria-label="Orrery instrument">
    <div className="chart-instrument" ref={instrument}>
      <img className="chart-case" src="/orrery/instrument.webp" alt=""/>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">{anchors.map(([x,y,lx,ly],i)=>
        <line key={i} x1={x*10} y1={y*10} x2={lx*10} y2={ly*10} stroke={artifacts[i].accent} vectorEffect="non-scaling-stroke"/>)}</svg>
      <span className="chart-forge" ref={globe}><img ref={far} src="/orrery/forge-surface.webp" alt=""/><img ref={near} hidden src="/orrery/forge-lit.webp" alt=""/></span>
      {artifacts.map((item,i)=><React.Fragment key={item.id}>
        <button className="chart-marker" tabIndex={-1} aria-hidden="true" style={{left:anchors[i][0]+"%",top:anchors[i][1]+"%"}} onClick={()=>visit(item)}/>
        <button className="chart-label" data-pattern-trigger={item.id === "patterns" ? "" : undefined}
          aria-pressed={item.id === "patterns" ? undefined : item.id === detail?.id} style={{left:anchors[i][2]+"%",top:anchors[i][3]+"%","--accent":item.accent} as React.CSSProperties} onClick={()=>visit(item)}>{item.short}</button>
      </React.Fragment>)}
    </div>
    {detail && <WorldDetail selectedArtifact={detail} onClear={onClear} followLink={(event, item) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onNavigate(item);
    }} />}
  </div>;
}
