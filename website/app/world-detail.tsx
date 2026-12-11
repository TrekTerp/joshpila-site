import type { MouseEvent, Ref } from "react";
import { artifactHref, type Artifact } from "./data";

export function WorldDetail({ selectedArtifact, onClear, followLink, detailRef }: {
  selectedArtifact: Artifact;
  onClear: () => void;
  followLink: (event: MouseEvent<HTMLAnchorElement>, item: Artifact, destination?: string) => void;
  detailRef?: Ref<HTMLElement>;
}) {
  return (
    <aside ref={detailRef} className="orrery-world-detail visible" aria-live="polite">
      <button className="orrery-detail-close" type="button" onClick={onClear} aria-label="Close details">×</button>
      <p>{selectedArtifact.short}</p>
      <h2>{selectedArtifact.title}</h2>
      <p>{selectedArtifact.description}</p>
      <a
        href={artifactHref(selectedArtifact)}
        onClick={(event) => followLink(event, selectedArtifact)}
      >Open {selectedArtifact.collections ? selectedArtifact.title : selectedArtifact.short}</a>
      {selectedArtifact.collections ? (
        <nav className="orrery-collection-links" aria-label="Game collections">
          {selectedArtifact.collections.map(({ label, href }) => (
            <a key={href} href={href} onClick={(event) => followLink(event, selectedArtifact, href)}>{label}</a>
          ))}
        </nav>
      ) : <small>{selectedArtifact.status}</small>}
    </aside>
  );
}
