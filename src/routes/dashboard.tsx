import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Megaphone, LogOut, Search, FileText, Clock, Users, Plus, Inbox, ShieldCheck, CheckCircle2, X, UserPlus, LayoutGrid,
} from "lucide-react";
import { useStore, nextCode, patchCase, stamp, type Case, type DocKind, type Role } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { CaseChat } from "@/components/case-chat";
import { CaseDocuments } from "@/components/case-documents";
import { canFileReport, canDraftNTE, canDraftNOD, visibleDocuments, reportCategories, makeApprover, canApproveReport, canApproveNotice, matchesCase, canViewChat } from "@/lib/workflow";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Hear." },
      { name: "description", content: "Manage whistleblower reports, NTEs and NODs." },
      { property: "og:title", content: "Dashboard — Hear." },
      { property: "og:description", content: "Manage whistleblower reports, NTEs and NODs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const roleName: Record<Role, string> = { admin: "System Admin", hr: "HR", employee: "Employee", approver: "Approver" };
const statusTone: Record<string, string> = {
  "Pending Approval": "bg-warn-soft text-warn", "Under Investigation": "bg-info-soft text-accent-foreground",
  "NTE Issued": "bg-violet-soft text-foreground", "Explanation Received": "bg-info-soft text-accent-foreground",
  Closed: "bg-success-soft text-success", Rejected: "bg-muted text-muted-foreground",
};
const fmt = (s: string) => new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const input = "w-full rounded-xl border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";
const btn = "inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:opacity-90 disabled:opacity-50";
const btnGhost = "inline-flex items-center justify-center gap-2 rounded-xl bg-secondary text-secondary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-accent";

function greet() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }

function Dashboard() {
  const s = useStore();
  const nav = useNavigate();
  const [tab, setTab] = useState("home");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { if (s.ready && !s.me) nav({ to: "/" }); }, [s.ready, s.me, nav]);
  if (!s.me) return null;
  const me = s.me;

  const tabs: Record<Role, { id: string; label: string; icon: typeof Inbox }[]> = {
    admin: [{ id: "home", label: "Overview", icon: LayoutGrid }, { id: "invite", label: "Invite HR", icon: UserPlus }],
    hr: [{ id: "home", label: "Dashboard", icon: LayoutGrid }, { id: "review", label: "Review reports", icon: FileText }, { id: "new", label: "File a report", icon: Plus }, { id: "search", label: "Track by code", icon: Search }, { id: "notices", label: "Notices to me", icon: Inbox }, { id: "approvers", label: "Approver accounts", icon: UserPlus }],
    employee: [{ id: "home", label: "Dashboard", icon: LayoutGrid }, { id: "new", label: "File a report", icon: Plus }, { id: "search", label: "Track by code", icon: Search }, { id: "notices", label: "Notices to me", icon: Inbox }],
    approver: [{ id: "home", label: "Approval queue", icon: LayoutGrid }, { id: "reports", label: "My reports", icon: FileText }, { id: "new", label: "File a report", icon: Plus }, { id: "search", label: "Track by code", icon: Search }, { id: "notices", label: "Notices to me", icon: Inbox }],
  };

  const cases = s.cases;
  const pendingDocs = cases.flatMap((c) => c.docs.filter((d) => d.status === "pending").map((d) => ({ c, d })));
  const stats: Record<Role, [string, number | string, typeof Inbox, string][]> = {
    admin: [["Total users", s.users.length, Users, "bg-info-soft"], ["HR accounts", s.users.filter((u) => u.role === "hr").length, ShieldCheck, "bg-success-soft"], ["Reports", cases.length, FileText, "bg-violet-soft"]],
    hr: [["Open cases", cases.filter((c) => !["Closed", "Rejected"].includes(c.status)).length, FileText, "bg-info-soft"], ["Awaiting explanation", cases.filter((c) => c.status === "NTE Issued").length, Clock, "bg-success-soft"], ["Closed", cases.filter((c) => c.status === "Closed").length, CheckCircle2, "bg-violet-soft"]],
    employee: [["My reports", cases.filter((c) => c.reporterId === me.id).length, FileText, "bg-info-soft"], ["In progress", cases.filter((c) => c.reporterId === me.id && !["Closed", "Rejected"].includes(c.status)).length, Clock, "bg-success-soft"], ["Notices to me", cases.filter((c) => c.accusedId === me.id && c.docs.some((d) => d.status === "approved")).length, Inbox, "bg-violet-soft"]],
    approver: [["Reports to approve", cases.filter((c) => c.status === "Pending Approval").length, FileText, "bg-info-soft"], ["NTE / NOD to approve", pendingDocs.length, Clock, "bg-success-soft"], ["Closed cases", cases.filter((c) => c.status === "Closed").length, CheckCircle2, "bg-violet-soft"]],
  };

  return (
    <div className="h-dvh flex flex-col overflow-hidden">
      <header className="glass border-b border-border shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand text-brand-foreground flex items-center justify-center"><Megaphone className="h-5 w-5" /></div>
            <span className="font-bold text-lg">Hear<span className="text-primary">.</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-medium px-2.5 py-1 rounded-full bg-card">{roleName[me.role]}{me.role === "approver" && ` ${me.approverLevel ?? 1}`}</span>
            <button onClick={() => { s.logout(); nav({ to: "/" }); }} className="h-9 w-9 rounded-full bg-card flex items-center justify-center" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
            <div className="h-9 w-9 rounded-full bg-brand text-brand-foreground flex items-center justify-center text-sm font-bold">{me.name[0]}</div>
          </div>
        </div>
      </header>

      <div className="w-full max-w-7xl mx-auto px-6 flex gap-8 flex-1 min-h-0 overflow-hidden">
        <aside className="hidden md:flex flex-col w-48 shrink-0 py-8 space-y-1 overflow-y-auto overscroll-contain no-scrollbar">
          {tabs[me.role].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${tab === t.id ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:bg-card/60"}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </aside>

        <main className="flex-1 min-w-0 py-8 overflow-y-auto overscroll-contain no-scrollbar">
          <h1 className="text-2xl font-semibold mb-6">{greet()} {me.name.split(" ")[0]}!</h1>
          <div className="md:hidden flex gap-2 overflow-x-auto no-scrollbar mb-4">
            {tabs[me.role].map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={tab === t.id ? btn : btnGhost}>{t.label}</button>)}
          </div>
          <div className="space-y-5 min-w-0">
              <div className="grid sm:grid-cols-3 gap-5">
                {stats[me.role].map(([l, v, I, bg]) => (
                  <div key={l} className="card-soft p-5">
                    <div className="text-sm text-muted-foreground">{l}</div>
                    <div className="flex items-end justify-between mt-4">
                      <span className="text-4xl font-medium">{v}</span>
                      <div className={`h-11 w-11 rounded-xl ${bg} flex items-center justify-center`}><I className="h-5 w-5" /></div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card-soft p-6">
                {me.role === "admin" && (tab === "invite" ? <InviteHR /> : <UsersList />)}
                {canFileReport(me) && (
                  tab === "new" ? <NewReport onDone={(code) => { setTab("home"); setOpen(code); }} /> :
                  tab === "search" ? <TrackCode onOpen={setOpen} /> :
                  tab === "notices" ? <CaseList title="Notices addressed to me" cases={cases.filter((c) => c.accusedId === me.id && c.docs.some((d) => d.status === "approved"))} onOpen={setOpen} /> :
                  me.role === "hr" && tab === "approvers" ? <ApproverAccounts /> :
                  me.role === "approver" && tab === "home" ? <ApproverQueue onOpen={setOpen} /> :
                  me.role === "hr" ? <CaseList title={tab === "review" ? "Reports for review" : "Dashboard"} cases={cases} onOpen={setOpen} showNames /> :
                  <CaseList title={tab === "reports" ? "My reports" : "Dashboard"} cases={cases.filter((c) => c.reporterId === me.id || canViewChat(c, me))} onOpen={setOpen} showAccused />
                )}
              </div>
            <div className="lg:hidden space-y-5">
              <RightRail cases={cases} canFile={canFileReport(me)} isAdmin={me.role === "admin"} onFile={() => setTab("new")} onInvite={() => setTab("invite")} />
            </div>
          </div>
        </main>
        <aside className="hidden lg:flex flex-col w-[280px] shrink-0 py-8 space-y-5 overflow-y-auto overscroll-contain no-scrollbar">
          <RightRail cases={cases} canFile={canFileReport(me)} isAdmin={me.role === "admin"} onFile={() => setTab("new")} onInvite={() => setTab("invite")} />
        </aside>
      </div>
      {open && <CaseModal code={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function RightRail({ cases, canFile, isAdmin, onFile, onInvite }: { cases: Case[]; canFile: boolean; isAdmin: boolean; onFile: () => void; onInvite: () => void }) {
  return (
    <>
      {canFile && <Button className="h-12 w-full" onClick={onFile}><Plus className="h-4 w-4" />File a report</Button>}
      {isAdmin && <button className={`${btn} w-full py-3`} onClick={onInvite}><UserPlus className="h-4 w-4" />Invite HR</button>}
      <div className="card-soft p-5">
        <div className="font-semibold mb-3">Recent activity</div>
        <ul className="space-y-3">
          {cases.flatMap((c) => c.log.map((l) => ({ ...l, code: c.code }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7).map((l, i) => (
            <li key={i} className="text-sm"><div className="font-medium">{l.text}</div><div className="text-xs text-muted-foreground">{l.code} · {fmt(l.at)}</div></li>
          ))}
        </ul>
      </div>
    </>
  );
}

function useName() {
  const { users } = useStore();
  return (id: string) => users.find((u) => u.id === id)?.name ?? "Unknown";
}

function CaseList({ title, cases, onOpen, showNames, showAccused }: { title: string; cases: Case[]; onOpen: (c: string) => void; showNames?: boolean; showAccused?: boolean }) {
  const name = useName();
  return (
    <>
      <h2 className="font-semibold mb-4">{title}</h2>
      {cases.length === 0 && <p className="text-sm text-muted-foreground py-6">Nothing here yet.</p>}
      <div className="divide-y divide-border">
        {cases.map((c) => (
          <button key={c.code} onClick={() => onOpen(c.code)} className="w-full text-left py-4 flex items-center gap-4 hover:bg-muted/50 px-2 rounded-xl">
            <div className="flex-1 min-w-0">
              <div className="font-medium">{c.code} · {c.category}</div>
              <div className="text-sm text-muted-foreground truncate">
                {showNames ? <>Reporter: <b>{name(c.reporterId)}</b>{c.anonymous && " (anonymous)"} → Accused: <b>{name(c.accusedId)}</b></> :
                  showAccused ? <>Against {name(c.accusedId)} · {fmt(c.createdAt)}</> : c.description}
              </div>
            </div>
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg whitespace-nowrap ${statusTone[c.status]}`}>{c.status}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function NewReport({ onDone }: { onDone: (code: string) => void }) {
  const s = useStore();
  const [accused, setAccused] = useState("");
  const [category, setCategory] = useState("Fraud");
  const [subcategory, setSubcategory] = useState("Expense claims");
  const [incidentDate, setIncidentDate] = useState("");
  const [incidentLocation, setIncidentLocation] = useState("");
  const [desc, setDesc] = useState("");
  const [anon, setAnon] = useState(true);
  const me = s.me;
  if (!me || !canFileReport(me)) return null;
  const others = s.users.filter((u) => u.id !== me.id && (u.role === "employee" || u.role === "hr"));
  const valid = Boolean(accused && subcategory && incidentDate && incidentLocation.trim() && desc.trim().length >= 10);
  const submit = () => {
    if (!valid) return;
    const code = nextCode(s.cases);
    s.update((db) => ({ ...db, cases: [...db.cases, { code, reporterId: me.id, accusedId: accused, category, subcategory, incidentDate, incidentLocation: incidentLocation.trim(), description: desc.trim().slice(0, 2000), anonymous: anon, status: "Pending Approval", createdAt: stamp(), docs: [], log: [{ at: stamp(), text: "Report filed" }] }] }));
    onDone(code);
  };
  return (
    <div className="space-y-4 max-w-xl">
      <h2 className="font-semibold">File a confidential report</h2>
      <label className="block text-sm font-medium">Who are you reporting?
        <select className={`${input} mt-1`} value={accused} onChange={(e) => setAccused(e.target.value)}>
          <option value="">Select a person…</option>
          {others.map((u) => <option key={u.id} value={u.id}>{u.name} — {u.dept}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">Category
        <select className={`${input} mt-1`} value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(reportCategories[e.target.value]?.[0] ?? ""); }}>
          {Object.keys(reportCategories).map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">Subcategory<select className={`${input} mt-1`} value={subcategory} onChange={e => setSubcategory(e.target.value)}>{reportCategories[category]?.map(item => <option key={item}>{item}</option>)}</select></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Incident date<input type="date" className={`${input} mt-1`} value={incidentDate} onChange={e => setIncidentDate(e.target.value)} /></label><label className="block text-sm font-medium">Incident location<input className={`${input} mt-1`} maxLength={200} value={incidentLocation} onChange={e => setIncidentLocation(e.target.value)} placeholder="Office, site, or online channel" /></label></div>
      <label className="block text-sm font-medium">What happened?
        <textarea className={`${input} mt-1 min-h-32`} maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe dates, places and evidence…" />
      </label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Keep my identity hidden from the accused</label>
      <Button disabled={!valid} onClick={submit}>Submit report</Button>
      <p className="text-xs text-muted-foreground">You'll get a case code to track your report.</p>
    </div>
  );
}

function TrackCode({ onOpen }: { onOpen: (c: string) => void }) {
  const { cases } = useStore();
  const [q, setQ] = useState("");
  const found = cases.find((c) => c.code.toLowerCase() === q.trim().toLowerCase());
  return (
    <div className="space-y-4">
      <h2 className="font-semibold">Track a report by code</h2>
      <div className="flex gap-2">
        <input className={input} placeholder="e.g. WB-2026-0001" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {q && !found && <p className="text-sm text-muted-foreground">No report found with that code.</p>}
      {found && (
        <button onClick={() => onOpen(found.code)} className="w-full text-left rounded-xl bg-muted p-4 flex justify-between items-center">
          <div><div className="font-medium">{found.code} · {found.category}</div><div className="text-sm text-muted-foreground">Filed {fmt(found.createdAt)}</div></div>
          <span className={`text-xs font-medium px-3 py-1.5 rounded-lg ${statusTone[found.status]}`}>{found.status}</span>
        </button>
      )}
    </div>
  );
}

function ApproverQueue({ onOpen }: { onOpen: (c: string) => void }) {
  const { cases, me } = useStore();
  const [query, setQuery] = useState("");
  const name = useName();
  const reports = cases.filter(c => me && canApproveReport(c, me) && matchesCase(c, query));
  const docs = cases.filter(c => me && canApproveNotice(c, me) && matchesCase(c, query)).flatMap((c) => c.docs.filter((d) => d.status === "pending").map((d) => ({ c, d })));
  return (
    <>
      <label className="mb-5 block text-sm font-medium">Search approval queue<div className="relative mt-2"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><input type="search" className={`${input} pl-9`} aria-label="Search approval queue" placeholder="Case code, category or keywords" value={query} onChange={e => setQuery(e.target.value)} /></div></label>
      <CaseList title="Reports awaiting approval" cases={reports} onOpen={onOpen} showNames />
      <h2 className="font-semibold mt-8 mb-4">HR notices awaiting approval</h2>
      {docs.length === 0 && <p className="text-sm text-muted-foreground">Nothing pending.</p>}
      {docs.map(({ c, d }) => (
        <Button key={d.id} variant="ghost" onClick={() => onOpen(c.code)} className="h-auto w-full whitespace-normal text-left py-3 px-2 flex justify-between items-center">
          <div><div className="font-medium">{d.kind} · {c.code}</div><div className="text-sm text-muted-foreground">Drafted by {name(d.by)} for {name(c.accusedId)}</div></div>
          <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-warn-soft text-warn">Review</span>
        </Button>
      ))}
    </>
  );
}

function CaseModal({ code, onClose }: { code: string; onClose: () => void }) {
  const s = useStore();
  const name = useName();
  const me = s.me;
  const c = s.cases.find((x) => x.code === code);
  const [text, setText] = useState("");
  const [penalty, setPenalty] = useState("Written warning");
  const [caseView, setCaseView] = useState<"details" | "actions" | "timeline">("details");
  const [timelinePage, setTimelinePage] = useState(0);
  if (!c || !me) return null;
  const isHR = me.role === "hr", isApprover = me.role === "approver";
  const isAccused = me.id === c.accusedId;
  const canSeeReporter = isHR || isApprover || me.id === c.reporterId || !c.anonymous;
  const visibleDocs = visibleDocuments(c, me);
  const pending = c.docs.some((d) => d.status === "pending");
  const log = (cs: Case, t: string): Case => ({ ...cs, log: [...cs.log, { at: stamp(), text: t }] });

  const addDoc = (kind: DocKind, status: "pending" | "approved", nextStatus?: Case["status"]) => {
    if (text.trim().length < 5) return;
    if (kind === "NTE" && (!isHR || !canDraftNTE(c))) return;
    if (kind === "NOD" && (!isHR || !canDraftNOD(c))) return;
    if (kind === "Explanation" && (!isAccused || c.status !== "NTE Issued" || c.docs.some(d => d.kind === "Explanation"))) return;
    s.update((db) => patchCase(db, code, (cs) => log({ ...cs, status: nextStatus ?? cs.status, docs: [...cs.docs, { id: crypto.randomUUID(), kind, body: text.trim(), by: me.id, at: stamp(), status, penalty: kind === "NOD" ? penalty : undefined }] }, kind === "Explanation" ? "Explanation submitted" : `${kind} drafted — awaiting approval`)));
    setText("");
  };
  const decideReport = (ok: boolean) => s.update((db) => patchCase(db, code, (cs) => !canApproveReport(cs, me) ? cs : log({ ...cs, status: ok ? "Under Investigation" : "Rejected" }, ok ? "Report approved" : "Report rejected")));
  const decideDoc = (id: string, ok: boolean) => s.update((db) => patchCase(db, code, (cs) => {
    const d = cs.docs.find((x) => x.id === id);
    if (!d || d.status !== "pending" || !canApproveNotice(cs, me)) return cs;
    const status = ok ? (d.kind === "NTE" ? "NTE Issued" : d.kind === "NOD" ? "Closed" : cs.status) : cs.status;
    return log({ ...cs, status, docs: cs.docs.map((x) => (x.id === id ? { ...x, status: ok ? "approved" : "rejected" } : x)) }, `${d.kind} ${ok ? "approved and issued" : "rejected"}`);
  }));

  return (
    <div className="fixed inset-0 z-50 bg-foreground/30 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Case ${c.code}`} className="card-soft flex h-[94dvh] w-full max-w-[1500px] min-w-0 flex-col overflow-hidden p-4" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex shrink-0 items-center justify-between border-b border-border pb-2"><span className="text-sm font-semibold">Case workspace</span><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close case"><X /></Button></div>
        <div className="grid min-h-0 min-w-0 flex-1 gap-5 grid-cols-[minmax(270px,1.1fr)_minmax(240px,1fr)_minmax(280px,1fr)] overflow-x-auto no-scrollbar">
        <section className="min-h-0 min-w-0 overflow-hidden" aria-label="Case details">
        <div className="flex flex-wrap justify-between items-start gap-2">
          <div>
            <div className="text-sm text-muted-foreground">{c.category} · filed {fmt(c.createdAt)}</div>
            <h2 className="text-xl font-semibold">{c.code}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg ${statusTone[c.status]}`}>{c.status}</span>
          </div>
        </div>
        <div className="my-3 flex gap-1"><Button size="sm" variant={caseView === "details" ? "default" : "secondary"} onClick={() => setCaseView("details")}>Details</Button><Button size="sm" variant={caseView === "actions" ? "default" : "secondary"} onClick={() => setCaseView("actions")}>Review</Button><Button size="sm" variant={caseView === "timeline" ? "default" : "secondary"} onClick={() => setCaseView("timeline")}>Timeline</Button></div>
        {caseView === "details" && <>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Info label="Reported by">{canSeeReporter ? `${name(c.reporterId)}${c.anonymous ? " (anonymous)" : ""}` : "Anonymous"}</Info>
          <Info label="Person reported">{name(c.accusedId)}</Info>
          <Info label="Subcategory">{c.subcategory ?? "Not specified"}</Info>
          <Info label="Incident date">{c.incidentDate ? fmt(`${c.incidentDate}T12:00:00`) : "Not specified"}</Info>
          <Info label="Incident location">{c.incidentLocation ?? "Not specified"}</Info>
        </div>
        {!isAccused || isHR || isApprover ? <p className="mt-4 text-sm bg-muted rounded-xl p-4">{c.description}</p> : null}
        {isHR && pending && <p className="text-sm text-muted-foreground mt-4">A notice is waiting for the approver.</p>}
        </>}
        {caseView === "actions" && <>

        {canApproveReport(c, me) && (
          <div className="flex gap-2 mt-6"><Button onClick={() => decideReport(true)}>Approve report</Button><Button variant="secondary" onClick={() => decideReport(false)}>Reject report</Button></div>
        )}

        {isHR && c.status === "Under Investigation" && !c.reportReviewedAt && <ActionBox title="Review report"><Button onClick={() => s.update(db => patchCase(db, code, cs => log({ ...cs, reportReviewedAt: stamp() }, "Report reviewed by HR")))}>Mark report reviewed</Button></ActionBox>}
        {isHR && c.status === "Explanation Received" && !c.explanationReviewedAt && <ActionBox title="Review written explanation"><Button onClick={() => s.update(db => patchCase(db, code, cs => log({ ...cs, explanationReviewedAt: stamp() }, "Explanation reviewed by HR")))}>Mark explanation reviewed</Button></ActionBox>}
        {isHR && (canDraftNTE(c) || canDraftNOD(c)) && (
          <ActionBox title={c.status === "Under Investigation" ? "Draft Notice to Explain (NTE)" : "Draft Notice of Decision (NOD)"}>
            <textarea className={`${input} min-h-24`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write the notice…" />
            {c.status !== "Under Investigation" && (
              <select className={input} value={penalty} onChange={(e) => setPenalty(e.target.value)}>
                {["Cleared — no violation", "Verbal warning", "Written warning", "Suspension", "Termination"].map((p) => <option key={p}>{p}</option>)}
              </select>
            )}
            <Button disabled={text.trim().length < 5} onClick={() => addDoc(c.status === "Under Investigation" ? "NTE" : "NOD", "pending")}>Send {c.status === "Under Investigation" ? "NTE" : "NOD"} for approval</Button>
          </ActionBox>
        )}
        {isHR && pending && <p className="text-sm text-muted-foreground mt-6">A notice is waiting for the approver.</p>}
        {isHR && c.status === "NTE Issued" && <p className="mt-6 text-sm text-muted-foreground">Awaiting the reported person’s written explanation.</p>}

        {isAccused && c.status === "NTE Issued" && !c.docs.some((d) => d.kind === "Explanation") && (
          <ActionBox title="Submit your written explanation">
            <textarea className={`${input} min-h-24`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your side of the story…" />
            <Button disabled={text.trim().length < 5} onClick={() => addDoc("Explanation", "approved", "Explanation Received")}>Submit explanation</Button>
          </ActionBox>
        )}
        </>}
        {caseView !== "actions" && <><h3 className="font-semibold mt-4 mb-2">Timeline</h3>
        <ul className="space-y-2 text-xs">{c.log.slice(timelinePage * 4, timelinePage * 4 + 4).map((l, i) => <li key={i} className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span className="min-w-0 break-words">{l.text}</span><span className="shrink-0 text-muted-foreground">{fmt(l.at)}</span></li>)}</ul>
        {c.log.length > 4 && <div className="mt-3 flex items-center gap-2"><Button size="sm" variant="secondary" disabled={timelinePage === 0} onClick={() => setTimelinePage(p => p - 1)} aria-label="Previous timeline page">‹</Button><span className="text-xs text-muted-foreground">{timelinePage + 1} / {Math.ceil(c.log.length / 4)}</span><Button size="sm" variant="secondary" disabled={(timelinePage + 1) * 4 >= c.log.length} onClick={() => setTimelinePage(p => p + 1)} aria-label="Next timeline page">›</Button></div>}</>}
        </section>
        <CaseDocuments documents={visibleDocs} name={name} canApprove={canApproveNotice(c, me)} onDecide={decideDoc} />
        <CaseChat report={c} />
        </div>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return <div className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="font-medium">{children}</div></div>;
}
function ActionBox({ title, children }: { title: string; children: ReactNode }) {
  return <div className="mt-6 space-y-3 rounded-xl bg-accent/50 p-4"><div className="font-semibold text-sm">{title}</div>{children}</div>;
}

function ApproverAccounts() {
  const s = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<1 | 2>(1);
  const [message, setMessage] = useState("");
  const create = () => {
    if (!s.me) return;
    const account = makeApprover(s.me, s.users, name, email, level);
    if (!account) { setMessage("Enter a full name and a unique, valid work email."); return; }
    s.update(db => ({ ...db, users: [...db.users, account] }));
    setMessage(`${account.name} was added as Approver ${level} and can sign in through Demo account.`);
    setName(""); setEmail("");
  };
  return <div className="space-y-5"><h2 className="font-semibold">Approver accounts</h2><form className="max-w-md space-y-4" onSubmit={e => { e.preventDefault(); create(); }}><label className="block text-sm font-medium">Full name<input required minLength={2} maxLength={100} className={`${input} mt-1`} value={name} onChange={e => setName(e.target.value)} /></label><label className="block text-sm font-medium">Work email<input type="email" required maxLength={255} className={`${input} mt-1`} value={email} onChange={e => setEmail(e.target.value)} /></label><fieldset><legend className="mb-2 text-sm font-medium">Approver designation</legend><div className="flex gap-2">{([1, 2] as const).map(n => <Button key={n} type="button" variant={level === n ? "default" : "secondary"} aria-pressed={level === n} onClick={() => setLevel(n)}>Approver {n}</Button>)}</div></fieldset><Button type="submit"><UserPlus />Add approver</Button>{message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}</form><div className="divide-y divide-border">{s.users.filter(u => u.role === "approver").map(u => <div key={u.id} className="py-3"><div className="font-medium">{u.name} · Approver {u.approverLevel ?? 1}</div><p className="break-words text-sm text-muted-foreground">{u.email}</p></div>)}</div></div>;
}

function InviteHR() {
  const s = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const valid = name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(email.trim());
  const invite = () => {
    if (s.users.some((u) => u.email === email.trim())) { setMsg("That email already has an account."); return; }
    s.update((db) => ({ ...db, users: [...db.users, { id: crypto.randomUUID(), name: name.trim(), email: email.trim(), role: "hr", dept: "Human Resources" }], invites: [...db.invites, { name: name.trim(), email: email.trim(), at: stamp() }] }));
    setMsg(`${name.trim()} was invited as HR and can now sign in.`); setName(""); setEmail("");
  };
  return (
    <div className="space-y-4 max-w-md">
      <h2 className="font-semibold">Invite an HR officer</h2>
      <input className={input} placeholder="Full name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      <input className={input} placeholder="Work email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className={btn} disabled={!valid} onClick={invite}><UserPlus className="h-4 w-4" />Send invite</button>
      {msg && <p className="text-sm text-success">{msg}</p>}
      {s.invites.length > 0 && <div className="pt-4"><div className="text-sm font-medium mb-2">Sent invites</div>{s.invites.map((i) => <div key={i.email} className="text-sm text-muted-foreground">{i.name} · {i.email} · {fmt(i.at)}</div>)}</div>}
    </div>
  );
}

function UsersList() {
  const { users } = useStore();
  return (
    <>
      <h2 className="font-semibold mb-4">All accounts</h2>
      <div className="divide-y divide-border">
        {users.map((u) => (
          <div key={u.id} className="py-3 flex items-center justify-between">
            <div><div className="font-medium">{u.name}</div><div className="text-sm text-muted-foreground">{u.email} · {u.dept}</div></div>
            <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-secondary">{roleName[u.role]}</span>
          </div>
        ))}
      </div>
    </>
  );
}
