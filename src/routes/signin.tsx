import { createFileRoute } from "@tanstack/react-router";
import { usePrototypeNavigate } from "@/lib/prototype-nav";
import { SignInPage } from "@/components/public-pages";

export const Route = createFileRoute("/signin")({
  head: () => ({ meta: [
    { title: "Sign in — Hear." },
    { name: "description", content: "Sign in to your Hear. workspace." },
    { property: "og:title", content: "Sign in — Hear." },
    { property: "og:description", content: "Welcome back to your workplace reporting workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SignIn,
});

function SignIn() {
  const onNavigate = usePrototypeNavigate();
  return <SignInPage onNavigate={onNavigate} />;
}
