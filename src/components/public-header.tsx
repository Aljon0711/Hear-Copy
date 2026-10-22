import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return <header className="border-b border-border bg-card">
    <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-6 md:px-10">
      <Link to="/" className="flex items-center gap-2.5 text-xl font-bold"><span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Megaphone className="size-5" /></span>Hear<span className="text-primary">.</span><span className="ml-4 hidden border-l border-border pl-5 text-xs font-normal text-muted-foreground sm:block">A better workplace starts with a voice.</span></Link>
      <nav className="flex items-center gap-2"><Button asChild variant="ghost"><Link to="/signin">Sign in</Link></Button><Button asChild className="hidden sm:inline-flex"><Link to="/signup">Get started<ArrowUpRight /></Link></Button></nav>
    </div>
  </header>;
}