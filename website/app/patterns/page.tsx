import { PatternStage } from "./pattern-stage";
import { ArtifactPage } from "../prototype-lab";
import { sectionMetadata } from "../section-metadata";

export const metadata = {
  ...sectionMetadata("patterns", "Patterns"),
  description: "Design repeating paisleys, experiment with ciphers, run Monte Carlo simulations, explore magic squares and Conway’s Life, shape particle streams, and trace paths to 6174.",
  alternates: { canonical: "https://www.joshpila.com/patterns/" },
};

export default function PatternsPage() {
  // Keep the existing catalogue as the accessible no-script fallback.
  return <PatternStage standalone><ArtifactPage id="patterns" /></PatternStage>;
}
