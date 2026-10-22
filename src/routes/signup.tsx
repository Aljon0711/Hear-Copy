import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [
    { title: "Get started — Whistle" },
    { name: "description", content: "Get started with the Whistle demo or learn about workspace invitations." },
    { property: "og:title", content: "Get started — Whistle" },
    { property: "og:description", content: "Find your place in the Whistle workplace reporting workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SignUp,
});

function SignUp() {
  return <div className="public-page min-h-screen bg-public-surface"><PublicHeader /><main className="mx-auto max-w-[500px] px-6 py-16 md:py-20"><Link to="/" className="inline-flex items-center gap-2 text-xs text-muted-foreground"><ArrowLeft className="size-3.5" />Back to Whistle</Link><p className="mt-10 text-xs font-semibold uppercase tracking-widest text-primary">Join your workspace</p><h1 className="mt-4 text-4xl font-semibold leading-tight">A better workplace<br />starts with you<span className="text-primary">.</span></h1><p className="mt-5 text-sm leading-7 text-muted-foreground">Whistle is currently a demo workspace. Public account registration is not enabled.</p><div className="my-8 border-y border-border py-7"><Mail className="mb-4 size-6 text-primary" /><h2 className="font-semibold">Looking for HR access?</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">Your system administrator can invite HR from their workspace. Demo invitations do not send an email.</p></div><Button asChild className="h-12 w-full"><Link to="/signin">Continue with a demo account<ArrowUpRight className="ml-auto" /></Link></Button><p className="mt-5 text-center text-xs text-muted-foreground">Already have access? <Link to="/signin" className="font-semibold text-primary">Sign in</Link></p></main></div>;
}