import { createFileRoute } from "@tanstack/react-router";
import { usePrototypeNavigate } from "@/lib/prototype-nav";
import { TrackCasePage } from "@/components/public-pages";

export const Route = createFileRoute("/track")({
  head: () => ({ meta: [
    { title: "Track a case — Hear." },
    { name: "description", content: "Look up a Hear. case with its code and verification token." },
    { property: "og:title", content: "Track a case — Hear." },
    { property: "og:description", content: "Follow a workplace report by its reference." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Track,
});

function Track() {
  const onNavigate = usePrototypeNavigate();
  return <TrackCasePage onNavigate={onNavigate} />;
}
