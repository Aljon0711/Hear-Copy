import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/public-pages";
import { usePrototypeNavigate } from "@/lib/prototype-nav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hear." },
      { name: "description", content: "Raise workplace concerns, track reports, and support a fair review process with Hear." },
      { property: "og:title", content: "Hear." },
      { property: "og:description", content: "Your voice matters. A clear path from workplace concerns to resolution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  const onNavigate = usePrototypeNavigate();
  return <HomePage onNavigate={onNavigate} />;
}
