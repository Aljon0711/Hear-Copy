import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, ArrowLeft, LockKeyhole } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { Button } from "@/components/ui/button";
import { useStore, type Role } from "@/lib/store";

export const Route = createFileRoute("/signin")({
  head: () => ({ meta: [
    { title: "Sign in — Whistle Workspace" },
    { name: "description", content: "Enter the Whistle demo workspace as an employee, HR officer, system admin, or approver." },
    { property: "og:title", content: "Sign in — Whistle Workspace" },
    { property: "og:description", content: "Welcome back to your workplace reporting workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SignIn,
});

const roles: { value: Role; label: string }[] = [{ value: "employee", label: "Employee" }, { value: "hr", label: "HR" }, { value: "admin", label: "System Admin" }, { value: "approver", label: "Approver" }];

function SignIn() {
  const { users, login } = useStore();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("employee");
  const [selectedId, setSelectedId] = useState("u3");
  const accounts = users.filter(user => user.role === role);
  const selected = accounts.find(user => user.id === selectedId) ?? accounts[0];
  const roleLabel = roles.find(item => item.value === role)?.label ?? "Employee";
  return <div className="public-page min-h-screen bg-public-surface">
    <PublicHeader />
    <main className="mx-auto w-full max-w-[500px] px-6 pb-16 pt-12 md:pt-20">
      <Link to="/" className="mb-10 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"><ArrowLeft className="size-3.5" />Back to Whistle</Link>
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Whistle workspace</p>
      <h1 className="mt-4 text-4xl font-semibold leading-tight md:text-5xl">Welcome<br />back<span className="text-primary">.</span></h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">A place for your voice. A path to resolution.</p>
      <form className="mt-8" onSubmit={event => { event.preventDefault(); if (!selected) return; login(selected.id); navigate({ to: "/dashboard" }); }}>
        <fieldset><legend className="mb-3 text-sm font-medium">Your role</legend><div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-secondary p-1 sm:grid-cols-4">{roles.map(item => <Button key={item.value} type="button" variant={role === item.value ? "default" : "ghost"} className="h-10 px-2 text-xs shadow-none" aria-pressed={role === item.value} onClick={() => { setRole(item.value); setSelectedId(users.find(user => user.role === item.value)?.id ?? ""); }}>{item.label}</Button>)}</div></fieldset>
        <label className="mt-6 block text-sm font-medium" htmlFor="demo-account">Demo account</label>
        <select id="demo-account" className="mt-2 h-12 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" value={selected?.id ?? ""} onChange={event => setSelectedId(event.target.value)}>{accounts.map(user => <option key={user.id} value={user.id}>{user.name} · {user.dept}</option>)}</select>
        <label htmlFor="work-email" className="mt-5 block text-sm font-medium">Work email</label>
        <input id="work-email" type="email" readOnly value={selected?.email ?? ""} className="mt-2 h-12 w-full rounded-md border border-input bg-card px-3 text-sm text-muted-foreground" />
        <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Password-free access for demo accounts</div>
        <Button type="submit" disabled={!selected} className="mt-7 h-12 w-full">Sign in as {roleLabel.toLowerCase()}<ArrowUpRight className="ml-auto" /></Button>
      </form>
      <div className="mt-7 border-t border-border pt-5"><p className="text-xs leading-5 text-muted-foreground">Demo workspace only. Changes stay in this browser; please don’t submit real or sensitive information.</p><p className="mt-5 text-sm text-muted-foreground">New to Whistle? <Link to="/signup" className="font-semibold text-primary">Get started<ArrowUpRight className="ml-1 inline size-3.5" /></Link></p></div>
    </main>
  </div>;
}