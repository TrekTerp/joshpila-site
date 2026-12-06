import type { ReactNode } from "react";
import "./workshop-landing.css";

const tools = [
  {
    id: "staff-and-verse", title: "Staff & Verse", image: "/workshop/staff-and-verse/paper-wings.webp",
    description: "Write notes and lyrics, hear your arrangement, and print a full score or individual parts. Open MusicXML files and transpose the music into a new key.",
    href: "/workshop/staff-and-verse/",
  },
  {
    id: "federation-shipyard", title: "Federation Shipyard",
    image: "/workshop/federation-shipyard/plates/galaxy.webp",
    description: "Build a Starfleet kitbash in 3D. Mix saucers, hulls, and nacelles from different ships, tweak their proportions, and export your design.",
    href: "/workshop/federation-shipyard/",
  },
  {
    id: "image-size-fitter", title: "Image Size Fitter", image: "/workshop/art/print.webp",
    description: "Fit a photo under an upload limit, or remove its background and save a transparent cutout.",
    href: "/workshop/image-size-fitter/",
  },
  {
    id: "wayframe", title: "Wayframe", image: "/workshop/art/map.webp",
    description: "Turn a walk or site visit into a photo map. Mark where you stood, pinpoint what you photographed, and export a field report.",
    href: "/workshop/wayframe/wayframe-personal.html",
  },
  {
    id: "pdf-workbench", title: "PDF Workbench", image: "/workshop/art/pages.webp",
    description: "Combine PDFs, put pages in order, add notes, and edit supported text right in your browser.",
    href: "/workshop/pdf-workbench/PDF-Workbench.html",
  },
  {
    id: "folio", title: "Folio", image: "/workshop/folio/folio.svg",
    description: "Read, navigate, and visually edit Markdown. Open a project folder, follow its outline, and download your revised notes.",
    href: "/workshop/folio/",
  },
];

export function WorkshopLanding({ returnLink }: { returnLink: ReactNode }) {
  return <article className="workshop-room" id="room-content" tabIndex={-1}>
    <div className="room-return-top">{returnLink}</div>
    <header className="workshop-cover">
      <img src="/workshop/art/bench.webp" width="1680" height="560" alt="" fetchPriority="high" />
      <div className="workshop-cover-copy">
        <h1>Workshop</h1>
        <p>Tools I built for sheet music, starship design, photos, field notes, and documents.</p>
      </div>
    </header>
    <section className="workshop-shelf" aria-labelledby="workshop-tools">
      <h2 id="workshop-tools">On the bench</h2>
      <div className="workshop-tools">
        {tools.map(tool => <article className="workshop-tool" key={tool.id} data-tool={tool.id}>
          <img className="workshop-plate" src={tool.image} alt="" width="555" height="560" />
          <div className="workshop-tool-copy">
            <h3 id={`${tool.id}-title`}>{tool.title}</h3>
            <p>{tool.description}</p>
            <a href={tool.href}>Open {tool.title}</a>
          </div>
        </article>)}
      </div>
    </section>
  </article>;
}
