import React, { useEffect, useRef } from "react";
import { artifacts, type Artifact } from "./data";
import type { ForgeDeparture } from "./forge-departure";
import "./orrery-chart.css";

export function OrreryChart({visit, registerCapture}:{
  visit:(item:Artifact)=>void;
  registerCapture:(capture:(()=>ForgeDeparture|null)|null)=>void;
}) {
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
    <div className="chart-instrument">
      <img className="chart-case" src="/orrery/instrument.webp" alt=""/>
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">{anchors.map(([x,y,lx,ly],i)=>
        <line key={i} x1={x*10} y1={y*10} x2={lx*10} y2={ly*10} stroke={artifacts[i].accent} vectorEffect="non-scaling-stroke"/>)}</svg>
      <span className="chart-forge" ref={globe}><img ref={far} src="/orrery/forge-surface.webp" alt=""/><img ref={near} hidden src="/orrery/forge-lit.webp" alt=""/></span>
      {artifacts.map((item,i)=><React.Fragment key={item.id}>
        <button className="chart-marker" tabIndex={-1} aria-hidden="true" style={{left:anchors[i][0]+"%",top:anchors[i][1]+"%"}} onClick={()=>visit(item)}/>
        <button className="chart-label" style={{left:anchors[i][2]+"%",top:anchors[i][3]+"%","--accent":item.accent} as React.CSSProperties} onClick={()=>visit(item)}>{item.short}</button>
      </React.Fragment>)}
    </div>
  </div>;
}
