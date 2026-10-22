import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Megaphone, LogOut, Search, FileText, Clock, Users, Plus, Inbox, ShieldCheck, CheckCircle2, X, UserPlus, LayoutGrid,
} from "lucide-react";
import { useStore, nextCode, patchCase, stamp, type Case, type DocKind, type Role } from "@/lib/store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Whistle" },
      { name: "description", content: "Manage whistleblower reports, NTEs and NODs." },
      { property: "og:title", content: "Dashboard — Whistle" },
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
    hr: [{ id: "home", label: "All reports", icon: LayoutGrid }],
    employee: [{ id: "home", label: "My reports", icon: LayoutGrid }, { id: "new", label: "File a report", icon: Plus }, { id: "search", label: "Track by code", icon: Search }, { id: "notices", label: "Notices to me", icon: Inbox }],
    approver: [{ id: "home", label: "Approval queue", icon: LayoutGrid }],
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
    <div className="min-h-screen">
      <header className="glass border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand text-brand-foreground flex items-center justify-center"><Megaphone className="h-5 w-5" /></div>
            <span className="font-bold text-lg">Whistle</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-medium px-2.5 py-1 rounded-full bg-card">{roleName[me.role]}</span>
            <button onClick={() => { s.logout(); nav({ to: "/" }); }} className="h-9 w-9 rounded-full bg-card flex items-center justify-center" aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
            <div className="h-9 w-9 rounded-full bg-brand text-brand-foreground flex items-center justify-center text-sm font-bold">{me.name[0]}</div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 flex gap-8">
        <aside className="hidden md:block w-48 shrink-0 space-y-1 pt-14">
          {tabs[me.role].map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${tab === t.id ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:bg-card/60"}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </aside>

        <main className="flex-1 min-w-0">
          <h1 className="text-2xl font-semibold mb-6">{greet()} {me.name.split(" ")[0]}!</h1>
          <div className="md:hidden flex gap-2 overflow-x-auto mb-4">
            {tabs[me.role].map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={tab === t.id ? btn : btnGhost}>{t.label}</button>)}
          </div>
          <div className="grid lg:grid-cols-[1fr_280px] gap-5">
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
                {me.role === "hr" && <CaseList title="All reports" cases={cases} onOpen={setOpen} showNames />}
                {me.role === "approver" && <ApproverQueue onOpen={setOpen} />}
                {me.role === "employee" && (
                  tab === "new" ? <NewReport onDone={(code) => { setTab("home"); setOpen(code); }} /> :
                  tab === "search" ? <TrackCode onOpen={setOpen} /> :
                  tab === "notices" ? <CaseList title="Notices addressed to me" cases={cases.filter((c) => c.accusedId === me.id && c.docs.some((d) => d.status === "approved"))} onOpen={setOpen} /> :
                  <CaseList title="My reports" cases={cases.filter((c) => c.reporterId === me.id)} onOpen={setOpen} showAccused />
                )}
              </div>
            </div>
            <aside className="space-y-5">
              {me.role === "employee" && <button className={`${btn} w-full py-3`} onClick={() => setTab("new")}><Plus className="h-4 w-4" />File a report</button>}
              {me.role === "admin" && <button className={`${btn} w-full py-3`} onClick={() => setTab("invite")}><UserPlus className="h-4 w-4" />Invite HR</button>}
              <div className="card-soft p-5">
                <div className="font-semibold mb-3">Recent activity</div>
                <ul className="space-y-3">
                  {cases.flatMap((c) => c.log.map((l) => ({ ...l, code: c.code }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7).map((l, i) => (
                    <li key={i} className="text-sm"><div className="font-medium">{l.text}</div><div className="text-xs text-muted-foreground">{l.code} · {fmt(l.at)}</div></li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </main>
      </div>
      {open && <CaseModal code={open} onClose={() => setOpen(null)} />}
    </div>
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
  const [desc, setDesc] = useState("");
  const [anon, setAnon] = useState(true);
  const others = s.users.filter((u) => u.id !== s.me!.id && u.role === "employee");
  const submit = () => {
    const code = nextCode(s.cases);
    s.update((db) => ({ ...db, cases: [...db.cases, { code, reporterId: s.me!.id, accusedId: accused, category, description: desc.trim().slice(0, 2000), anonymous: anon, status: "Pending Approval", createdAt: stamp(), docs: [], log: [{ at: stamp(), text: "Report filed" }] }] }));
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
        <select className={`${input} mt-1`} value={category} onChange={(e) => setCategory(e.target.value)}>
          {["Fraud", "Harassment", "Theft", "Safety violation", "Conflict of interest", "Other"].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium">What happened?
        <textarea className={`${input} mt-1 min-h-32`} maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe dates, places and evidence…" />
      </label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Keep my identity hidden from the accused</label>
      <button className={btn} disabled={!accused || desc.trim().length < 10} onClick={submit}>Submit report</button>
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
  const { cases } = useStore();
  const name = useName();
  const reports = cases.filter((c) => c.status === "Pending Approval");
  const docs = cases.flatMap((c) => c.docs.filter((d) => d.status === "pending").map((d) => ({ c, d })));
  return (
    <>
      <CaseList title="Employee reports awaiting approval" cases={reports} onOpen={onOpen} showNames />
      <h2 className="font-semibold mt-8 mb-4">HR notices awaiting approval</h2>
      {docs.length === 0 && <p className="text-sm text-muted-foreground">Nothing pending.</p>}
      {docs.map(({ c, d }) => (
        <button key={d.id} onClick={() => onOpen(c.code)} className="w-full text-left py-3 px-2 flex justify-between items-center hover:bg-muted/50 rounded-xl">
          <div><div className="font-medium">{d.kind} · {c.code}</div><div className="text-sm text-muted-foreground">Drafted by {name(d.by)} for {name(c.accusedId)}</div></div>
          <span className="text-xs font-medium px-3 py-1.5 rounded-lg bg-warn-soft text-warn">Review</span>
        </button>
      ))}
    </>
  );
}

function CaseModal({ code, onClose }: { code: string; onClose: () => void }) {
  const s = useStore();
  const name = useName();
  const me = s.me!;
  const c = s.cases.find((x) => x.code === code);
  const [text, setText] = useState("");
  const [penalty, setPenalty] = useState("Written warning");
  if (!c) return null;
  const isHR = me.role === "hr", isApprover = me.role === "approver";
  const isAccused = me.id === c.accusedId;
  const canSeeReporter = isHR || isApprover || me.id === c.reporterId || !c.anonymous;
  const visibleDocs = c.docs.filter((d) => d.status === "approved" || isHR || isApprover || d.by === me.id);
  const pending = c.docs.some((d) => d.status === "pending");
  const log = (cs: Case, t: string): Case => ({ ...cs, log: [...cs.log, { at: stamp(), text: t }] });

  const addDoc = (kind: DocKind, status: "pending" | "approved", nextStatus?: Case["status"]) => {
    if (text.trim().length < 5) return;
    s.update((db) => patchCase(db, code, (cs) => log({ ...cs, status: nextStatus ?? cs.status, docs: [...cs.docs, { id: crypto.randomUUID(), kind, body: text.trim(), by: me.id, at: stamp(), status, penalty: kind === "NOD" ? penalty : undefined }] }, kind === "Explanation" ? "Explanation submitted" : `${kind} drafted — awaiting approval`)));
    setText("");
  };
  const decideReport = (ok: boolean) => s.update((db) => patchCase(db, code, (cs) => log({ ...cs, status: ok ? "Under Investigation" : "Rejected" }, ok ? "Report approved" : "Report rejected")));
  const decideDoc = (id: string, ok: boolean) => s.update((db) => patchCase(db, code, (cs) => {
    const d = cs.docs.find((x) => x.id === id)!;
    const status = ok ? (d.kind === "NTE" ? "NTE Issued" : d.kind === "NOD" ? "Closed" : cs.status) : cs.status;
    return log({ ...cs, status, docs: cs.docs.map((x) => (x.id === id ? { ...x, status: ok ? "approved" : "rejected" } : x)) }, `${d.kind} ${ok ? "approved and issued" : "rejected"}`);
  }));

  return (
    <div className="fixed inset-0 z-50 bg-foreground/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="card-soft w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start gap-4">
          <div>
            <div className="text-sm text-muted-foreground">{c.category} · filed {fmt(c.createdAt)}</div>
            <h2 className="text-xl font-semibold">{c.code}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg ${statusTone[c.status]}`}>{c.status}</span>
            <button onClick={onClose} className="h-8 w-8 rounded-full bg-muted flex items-center justify-center" aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-5 text-sm">
          <Info label="Reported by">{canSeeReporter ? `${name(c.reporterId)}${c.anonymous ? " (anonymous)" : ""}` : "Anonymous"}</Info>
          <Info label="Person reported">{name(c.accusedId)}</Info>
        </div>
        {!isAccused || isHR || isApprover ? <p className="mt-4 text-sm bg-muted rounded-xl p-4">{c.description}</p> : null}

        <h3 className="font-semibold mt-6 mb-2">Documents</h3>
        {visibleDocs.length === 0 && <p className="text-sm text-muted-foreground">No documents yet.</p>}
        <div className="space-y-3">
          {visibleDocs.map((d) => (
            <div key={d.id} className="rounded-xl border border-border p-4">
              <div className="flex justify-between text-sm">
                <span className="font-semibold">{d.kind === "NTE" ? "Notice to Explain" : d.kind === "NOD" ? "Notice of Decision" : "Written Explanation"}</span>
                <span className="text-muted-foreground">{d.status} · {fmt(d.at)}</span>
              </div>
              <p className="text-sm mt-2 whitespace-pre-wrap">{d.body}</p>
              {d.penalty && <p className="text-sm mt-2"><b>Decision:</b> {d.penalty}</p>}
              <p className="text-xs text-muted-foreground mt-2">By {name(d.by)}</p>
              {isApprover && d.status === "pending" && (
                <div className="flex gap-2 mt-3"><button className={btn} onClick={() => decideDoc(d.id, true)}>Approve</button><button className={btnGhost} onClick={() => decideDoc(d.id, false)}>Reject</button></div>
              )}
            </div>
          ))}
        </div>

        {isApprover && c.status === "Pending Approval" && (
          <div className="flex gap-2 mt-6"><button className={btn} onClick={() => decideReport(true)}>Approve report</button><button className={btnGhost} onClick={() => decideReport(false)}>Reject report</button></div>
        )}

        {isHR && !pending && (c.status === "Under Investigation" || c.status === "Explanation Received" || c.status === "NTE Issued") && (
          <ActionBox title={c.status === "Under Investigation" ? "Draft Notice to Explain (NTE)" : "Draft Notice of Decision (NOD)"}>
            <textarea className={`${input} min-h-24`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write the notice…" />
            {c.status !== "Under Investigation" && (
              <select className={input} value={penalty} onChange={(e) => setPenalty(e.target.value)}>
                {["Cleared — no violation", "Verbal warning", "Written warning", "Suspension", "Termination"].map((p) => <option key={p}>{p}</option>)}
              </select>
            )}
            <button className={btn} onClick={() => addDoc(c.status === "Under Investigation" ? "NTE" : "NOD", "pending")}>Send for approval</button>
          </ActionBox>
        )}
        {isHR && pending && <p className="text-sm text-muted-foreground mt-6">A notice is waiting for the approver.</p>}

        {isAccused && c.status === "NTE Issued" && !c.docs.some((d) => d.kind === "Explanation") && (
          <ActionBox title="Submit your written explanation">
            <textarea className={`${input} min-h-24`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Your side of the story…" />
            <button className={btn} onClick={() => addDoc("Explanation", "approved", "Explanation Received")}>Submit explanation</button>
          </ActionBox>
        )}

        <h3 className="font-semibold mt-6 mb-2">Timeline</h3>
        <ul className="space-y-2 text-sm">{c.log.map((l, i) => <li key={i} className="flex justify-between"><span>{l.text}</span><span className="text-muted-foreground">{fmt(l.at)}</span></li>)}</ul>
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
