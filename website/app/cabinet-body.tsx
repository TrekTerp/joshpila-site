import { useId, type ReactNode, type Ref } from "react";

export const CLOSED = "/cabinet-r3/cabinet-state-000.png";
export const OPEN = "/cabinet-r3/cabinet-state-120.png";
export const PLANET = "/cabinet-r3/transition-planet-k1.png";
export const GRAIN = "/cabinet-r3/transition-construction-k2.png";

export const pivot = 944;
export const center = { x: 627, y: 456 };
export const swing = 122;
export const perspective = 4200;
export const thickness = 16;
export const radius = 328;
export const leafWidth = pivot - center.x;

export function fitArtwork(width: number, height: number, open: boolean, workspace: boolean) {
  const available = workspace && width >= 900 ? width * .56 : width;
  const compact = open && (width < 900 || height < 590 || (workspace && width < 1220));
  const landscape = compact && height <= 500 && available >= 670;
  const usableHeight = compact ? (landscape ? height : Math.min(height - 195, width * .89, 480)) : height;
  const usableWidth = landscape ? available * .49 : available;
  const padding = width < 900 ? 14 : 28;
  const scale = Math.max(.1, Math.min(2, (usableWidth - padding * 2) / (open ? 870 : 710), (usableHeight - padding * 2) / 718));
  return {
    left: usableWidth / 2 - (center.x + (open ? 78 : 0)) * scale,
    top: usableHeight / 2 - center.y * scale, scale, width, height, usableHeight, usableWidth, compact, landscape,
  };
}

function Pin({ x, y, metal }: { x: number; y: number; metal: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M4 -24 H26 V24 H4" fill="#26160f" stroke="#9d6b44" />
    {[-14, 14].map(offset => <circle key={offset} cx="18" cy={offset} r="4" fill={metal} stroke="#110704" />)}
    <rect x="-11" y="-38" width="22" height="76" rx="6" fill={metal} stroke="#170b07" />
    {[-25, 25].map(offset => <rect key={offset} x="-12" y={offset-2} width="24" height="4" rx="1" fill={metal} stroke="#1e0f08" />)}
    <path d="M-8 -36 H8" stroke="#ffd796" />
  </g>;
}

// Both the approach and the working cabinet use the same physical parts. Only
// the right leaf moves. Each texture is sampled in its native 1536 × 1024 space.
export function CabinetBody({ doorRef, children }: { doorRef?: Ref<HTMLDivElement>; children?: ReactNode }) {
  const id = useId().replaceAll(":", "");
  const clip = (name: string) => `url(#${id}-${name})`;
  const picture = { href: CLOSED, width: 1536, height: 1024 };
  const face = "M627 128 A328 328 0 0 1 944 371.77 V540.23 A328 328 0 0 1 627 784 Z";
  return <>
    <svg className="cabinet-stationary-art" viewBox="0 0 1536 1024">
      <defs>
        <clipPath id={id+"-case"}><circle cx="627" cy="456" r="350" /></clipPath>
        <clipPath id={id+"-fixed"}><path d={face}/></clipPath>
        <clipPath id={id+"-strap"}><path d="M655 290 L679 276 H944 V306 H679 Z M655 621 L679 605 H944 V635 H679 Z" /></clipPath>
        <linearGradient id={id+"-leftShade"}><stop stopColor="#0f0404" stopOpacity=".18"/><stop offset="1" stopColor="#0d0504" stopOpacity=".68"/></linearGradient>
        <clipPath id={id+"-bay"}><path d={face} /></clipPath>
        <linearGradient id={id+"-bronze"} x1="0" x2="1" y1=".8" y2=".2">
          <stop stopColor="#1e1010"/><stop offset=".24" stopColor="#804323"/><stop offset=".45" stopColor="#35170a"/>
          <stop offset=".74" stopColor="#ae602a"/><stop offset=".91" stopColor="#ffbc69"/><stop offset="1" stopColor="#562208"/>
        </linearGradient>
        <radialGradient id={id+"-hoop"}>
          <stop offset=".92" stopColor="#1e0a04"/><stop offset=".94" stopColor="#391507"/>
          <stop offset=".98" stopColor="#5a2810"/><stop offset="1" stopColor="#1b0a06"/>
        </radialGradient>
      </defs>
      <circle cx="627" cy="456" r="350" fill={clip("hoop")} />
      <image {...picture} clipPath={clip("case")} opacity=".18" />
      <circle cx="627" cy="456" r="349" stroke={clip("bronze")} strokeWidth="3" fill="none" />
      <circle cx="627" cy="456" r="341" stroke="#1b0b06" strokeWidth="2" fill="none" />
      <circle cx="627" cy="456" r="332" stroke={clip("bronze")} strokeWidth="3" fill="#1d0902" />
      <g transform="translate(1254 0) scale(-1 1)">
        <g clipPath={clip("fixed")}>
          <image {...picture}/>
          <path d={face} stroke="#351407" strokeWidth="4" fill={clip("leftShade")}/>
          <path d="M630 130V782" stroke="#d68e49" strokeWidth="2"/>
        </g>
        <image {...picture} clipPath={clip("strap")} opacity=".85"/>
      </g>
      <g clipPath={clip("bay")}>
        <path d={face} fill="#130601" />
        {children}
        <path d={face} stroke="#100401" strokeWidth="9" opacity=".45" fill="none" />
        <path className="cabinet-cast-shadow" d={face} fill="#0d0402" />
      </g>
    </svg>
    <div className="cabinet-hinged-door" ref={doorRef} style={{left:center.x, top:center.y-radius, width:leafWidth, height:radius*2}}>
      <svg className="cabinet-door-face cabinet-door-outside" viewBox="627 128 317 656">
        <defs><clipPath id={id+"-leaf"}><path d={face}/><path d="M889 276H944V307H889ZM889 605H944V636H889Z"/></clipPath></defs>
        <g clipPath={clip("leaf")}>
          <image {...picture} />
          <path d={face} stroke="#431b08" strokeWidth="4" fill="none" />
          <path d="M630 130 V782" stroke="#ad5e2a" strokeWidth="2" />
          <image {...picture} clipPath={clip("strap")}/>
          <path className="cabinet-leaf-shadow" d={face} fill="#190900" />
        </g>
      </svg>
      <div className="cabinet-door-edge" style={{width:thickness, left:-thickness/2}} />
      <svg className="cabinet-door-face cabinet-door-inside" viewBox="627 128 317 656" style={{transform:`translateZ(-${thickness}px) rotateY(180deg)`}}>
        <defs>
          <clipPath id={id+"-back"}><path d={face}/></clipPath>
          <clipPath id={id+"-iron"}><path d="M654 290 L679 276 H944 V306 H679 Z M654 621 L679 605 H944 V635 H679 Z" /></clipPath>
          <linearGradient id={id+"-shade"}><stop stopColor="#a35518" stopOpacity=".05"/><stop offset="1" stopColor="#100502" stopOpacity=".75"/></linearGradient>
        </defs>
        <g transform="translate(1571 0) scale(-1 1)">
          <g clipPath={clip("back")}>
            <path d={face} fill="#57280f"/>
            <svg x="627" y="128" width="317" height="656" viewBox="992 332 202 250" preserveAspectRatio="none"><image href={OPEN} width="1536" height="1024"/></svg>
            <path d={face} fill={clip("shade")} stroke="#bd773b" strokeWidth="5"/>
            <path d="M639 135V777" stroke="#3a1709" strokeWidth="4" />
            {[473,570].map(y => <circle key={y} cx="680" cy={y} r="6" fill="#361709" stroke="#b57446" />)}
          </g>
          <image {...picture} clipPath={clip("iron")} />
        </g>
      </svg>
    </div>
    <svg className="cabinet-hardware" viewBox="0 0 1536 1024">
      <defs><linearGradient id={id+"-metal"}>
        <stop stopColor="#1a0d09"/><stop offset=".28" stopColor="#46291e"/><stop offset=".56" stopColor="#160b08"/>
        <stop offset=".83" stopColor="#ce9e76"/><stop offset="1" stopColor="#3a2519"/>
      </linearGradient></defs>
      <g transform="translate(1254 0) scale(-1 1)">
        <Pin x={pivot} y={291} metal={clip("metal")}/><Pin x={pivot} y={620} metal={clip("metal")}/>
      </g>
      <Pin x={pivot} y={291} metal={clip("metal")}/><Pin x={pivot} y={620} metal={clip("metal")}/>
    </svg>
  </>;
}
