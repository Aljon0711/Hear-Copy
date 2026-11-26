import { useEffect, useRef, useState } from "react";
import { MessageSquare, UserPlus, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, patchCase, stamp, type Case } from "@/lib/store";
import { canViewChat, canViewReporterChat, canAddChatParticipant } from "@/lib/workflow";

export function CaseChat({ report }: { report: Case }) {
  const s = useStore();
  const [message, setMessage] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [adding, setAdding] = useState(false);
  const [mode, setMode] = useState<"private" | "group">("private");
  const end = useRef<HTMLDivElement>(null);
  const me = s.me;
  const privateAccess = Boolean(me && canViewReporterChat(report, me));
  const groupAccess = Boolean(me && canViewChat(report, me));
  const group = mode === "group" ? groupAccess : !privateAccess && groupAccess;
  const messages = group ? report.chat?.messages ?? [] : report.reporterChat?.messages ?? [];
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [messages.length, group]);
  if (!me) return null;
  const isHR = me.role === "hr";
  const eligible = !["Closed", "Rejected"].includes(report.status);
  const name = (id: string) => s.users.find(u => u.id === id)?.name ?? "Unknown";
  const candidates = s.users.filter(u => canAddChatParticipant(report, me, u));
  const addParticipant = () => {
    const candidate = s.users.find(u => u.id === selectedId);
    if (!candidate || !canAddChatParticipant(report, me, candidate)) return;
    s.update(db => patchCase(db, report.code, c => {
      if (!canAddChatParticipant(c, me, candidate)) return c;
      const ids = c.chat?.participantIds ?? [me.id, ...(!c.anonymous ? [c.reporterId] : [])];
      return { ...c, chat: { participantIds: [...new Set([...ids, me.id, candidate.id])], messages: c.chat?.messages ?? [] }, log: [...c.log, { at: stamp(), text: c.chat ? "HR added a case chat participant" : "Case group chat opened by HR" }] };
    }));
    setSelectedId(""); setAdding(false); setMode("group"); setMessage("");
  };
  const send = () => {
    if (!message.trim() || !eligible) return;
    const body = message.trim();
    s.update(db => patchCase(db, report.code, c => {
      if (["Closed", "Rejected"].includes(c.status)) return c;
      const next = { id: crypto.randomUUID(), by: me.id, body, at: stamp() };
      if (group) return !c.chat || !canViewChat(c, me) ? c : { ...c, chat: { ...c.chat, messages: [...c.chat.messages, next] } };
      if (!canViewReporterChat(c, me)) return c;
      return { ...c, reporterChat: { participantIds: [...new Set([c.reporterId, ...db.users.filter(u => u.role === "hr").map(u => u.id)])], messages: [...(c.reporterChat?.messages ?? []), next] } };
    }));
    setMessage("");
  };
  return <section aria-label="Case chat" className="flex h-full min-h-0 min-w-0 flex-col border-l border-border pl-5">
    <header className="shrink-0 border-b border-border pb-3">
      <div className="flex items-center justify-between gap-2"><h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold"><MessageSquare className="size-4 shrink-0" />{report.code}</h3>{isHR && eligible && <Button variant="ghost" size="icon" aria-label={adding ? "Cancel adding person" : "Add person to chat"} title="Add person to chat" onClick={() => setAdding(!adding)}>{adding ? <X /> : <UserPlus />}</Button>}</div>
      {privateAccess && groupAccess && <div className="mt-2 flex gap-1"><Button size="sm" variant={!group ? "default" : "secondary"} onClick={() => { setMode("private"); setMessage(""); }}>Reporter & HR</Button><Button size="sm" variant={group ? "default" : "secondary"} onClick={() => { setMode("group"); setMessage(""); }}>Group</Button></div>}
      <p className="mt-2 break-words text-xs text-muted-foreground">{group ? report.chat?.participantIds.map(name).join(" · ") : privateAccess ? "Private · Reporter & HR" : "No conversation available"}</p>
      {adding && <div className="mt-3 space-y-2"><label className="block text-xs">Add person<select aria-label="Add chat participant" className="mt-1 w-full rounded-md border border-input bg-card p-2 text-sm" value={selectedId} onChange={e => setSelectedId(e.target.value)}><option value="">Select a person…</option>{candidates.map(u => <option key={u.id} value={u.id}>{u.name}{u.id === report.accusedId ? " — Person reported" : ""}</option>)}</select></label><Button size="sm" disabled={!selectedId} onClick={addParticipant}><UserPlus />Add participant</Button>{report.anonymous && <p className="text-xs text-muted-foreground">The anonymous reporter’s private messages stay separate.</p>}</div>}
    </header>
    <div aria-label="Chat messages" aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain no-scrollbar py-4">
      {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      {messages.map(m => <div key={m.id} className={`flex ${m.by === me.id ? "justify-end" : "justify-start"}`}><div className={`max-w-[95%] rounded-md p-3 ${m.by === me.id ? "bg-accent" : "bg-muted"}`}><p className="text-xs font-semibold">{name(m.by)}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p><p className="mt-2 text-xs text-muted-foreground">{new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p></div></div>)}<div ref={end} />
    </div>
    <footer className="shrink-0 border-t border-border pt-3">{eligible && (privateAccess || groupAccess) ? <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send(); }}><label className="min-w-0 flex-1"><span className="sr-only">Message</span><input aria-label="Chat message" placeholder="Message…" value={message} maxLength={2000} onChange={e => setMessage(e.target.value)} className="h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" /></label><Button type="submit" size="icon" className="size-11" disabled={!message.trim()} aria-label="Send message"><Send /></Button></form> : <p className="text-sm text-muted-foreground">{eligible ? "You are not a chat participant." : "This case is closed."}</p>}</footer>
  </section>;
}
