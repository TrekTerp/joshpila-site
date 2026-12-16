// The same full-viewport document is used here and inside the moving Orrery.
// Keep its typography, SVG references and photograph isolated from site styles.
export function AstronomyLanding() {
  return <article className="astronomy-landing">
    <iframe title="Sky · Astronomy" src="/astronomy/sky/" style={{position:"fixed", inset:0, width:"100%",height:"100%",border:0,background:"#04070d"}} />
    <noscript>
      <a href="/astronomy/gallery/">Photo gallery</a>
      <a href="/skywatcher/">SkyWatcher</a>
      <a href="/?selected=sky">Return to Orrery</a>
    </noscript>
  </article>;
}
