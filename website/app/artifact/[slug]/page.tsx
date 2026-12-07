import { AstronomyRouteBridge } from "../../astronomy-route-bridge";
import { sectionMetadata } from "../../section-metadata";
import { notFound } from "next/navigation";
import { RedirectClient } from "../../static-pages";
import { artifactPages } from "../../data";
import { ArtifactPage } from "../../prototype-lab";

export default async function CalmArtifactPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artifact = artifactPages.find((artifact) => artifact.id === slug);
  if (!artifact) notFound();
  if (slug === "workshop") return <noscript><a href="/workshop/">Open The Workshop</a></noscript>;
  if (slug === "sky") return <AstronomyRouteBridge fallback="/astronomy/" />;
  if (slug === "patterns") return <RedirectClient href="/patterns/" />;
  if (artifact.href) return <RedirectClient href={artifact.href}/>;
  return <ArtifactPage id={slug} />;
}

export function generateStaticParams(){return artifactPages.map(a=>({slug:a.id}));}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artifact = artifactPages.find(item => item.id === slug);
  const icon = slug === "sky" ? "astronomy" : slug === "origin" ? "home" : slug;
  return artifact ? { ...sectionMetadata(icon, artifact.title), description: artifact.description, ...(slug === "sky" || slug === "patterns" ? { alternates: { canonical: `https://www.joshpila.com/${slug === "sky" ? "astronomy" : "patterns"}/` } } : {}) } : {};
}
