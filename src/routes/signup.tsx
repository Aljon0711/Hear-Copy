import { createFileRoute } from "@tanstack/react-router";
import { usePrototypeNavigate } from "@/lib/prototype-nav";
import { SignUpPage } from "@/components/public-pages";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [
    { title: "Get started — Hear." },
    { name: "description", content: "Create an organization or join Hear. with an invitation." },
    { property: "og:title", content: "Get started — Hear." },
    { property: "og:description", content: "Find your place in the Hear. reporting workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: GetStarted,
});

function GetStarted() {
  const onNavigate = usePrototypeNavigate();
  return <SignUpPage onNavigate={onNavigate} />;
}
