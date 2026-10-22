import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, FileText, Search, Scale, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/public-header";
import workplace from "@/assets/workplace.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Whistle — Workplace Reporting" },
      { name: "description", content: "Raise workplace concerns, track reports, and support a fair review process with Whistle." },
      { property: "og:title", content: "Whistle — Workplace Reporting" },
      { property: "og:description", content: "Your voice matters. A clear path from workplace concerns to resolution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return <div className="public-page min-h-screen bg-card">
    <PublicHeader />
    <main>
      <section className="workplace-hero relative isolate overflow-hidden">
        <img src={workplace} width={1920} height={1024} alt="Colleagues having a thoughtful conversation in a bright workplace" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" />
        <div className="hero-wash absolute inset-0 -z-10" />
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <div className="max-w-lg">
            <p className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Workplace reporting, with purpose</p>
            <h1 className="text-6xl font-semibold md:text-7xl">Whistle<span className="text-primary">.</span></h1>
            <h2 className="mt-5 max-w-sm text-3xl font-medium leading-tight md:text-4xl">Your voice matters.<br />Let it be heard.</h2>
            <p className="mt-6 max-w-sm text-base leading-7 text-muted-foreground">Raise a concern. Follow its progress. Help create a workplace built on respect and accountability.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg" className="h-12"><Link to="/signup">Get started<ArrowUpRight /></Link></Button><Button asChild size="lg" variant="outline" className="h-12 bg-card/80"><Link to="/signin">Sign in<ArrowRight /></Link></Button></div>
            <p className="mt-7 flex items-center gap-2 text-xs text-muted-foreground"><Check className="size-4 text-success" />A clear process. A more accountable workplace.</p>
          </div>
        </div>
      </section>
      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-11 md:grid-cols-3 md:px-10">
          {[{ icon: FileText, n: "01", title: "Speak up", copy: "Bring workplace concerns forward with the details that matter." }, { icon: Search, n: "02", title: "Stay informed", copy: "Follow your report by its reference number, from submission to review." }, { icon: Scale, n: "03", title: "Move toward resolution", copy: "A documented process for explanations, decisions, and approvals." }].map(({ icon: Icon, n, title, copy }) => <div key={n} className="flex gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><Icon className="size-5" /></span><div><p className="mb-2 text-xs text-muted-foreground">{n} /</p><h3 className="font-semibold">{title}</h3><p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">{copy}</p></div></div>)}
        </div>
      </section>
    </main>
    <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-7 text-xs text-muted-foreground md:px-10"><span>Whistle · Better workplaces, together.</span><span>Demo workspace · Not for real or sensitive reports</span></footer>
  </div>;
}
