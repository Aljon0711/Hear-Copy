import { useState } from "react";
import { MessageSquare, UserPlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, patchCase, stamp, type Case } from "@/lib/store";
import { canViewChat, canViewReporterChat, canAddChatParticipant } from "@/lib/workflow";

export function CaseChat({ report }: { report: Case }) {
  const s = useStore();
  const [message, setMessage] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const me = s.me;
  if (!me) return null;
  const isHR = me.role === "hr";
  const name = (id: string) => s.users.find(u => u.id === id)?.name ?? "Unknown";
  const eligible = !["Closed", "Rejected"].includes(report.status);
  const createChat = () => {
    if (!isHR || !eligible || report.chat) return;
    s.update(db => patchCase(db, report.code, c => ({ ...c, chat: { participantIds: [me.id], messages: [] }, log: [...c.log, { at: stamp(), text: "Case group chat opened by HR" }] })));
  };
  if (!report.chat) return isHR && eligible ? <section className="mt-6 border-t border-border pt-5"><h3 className="font-semibold">Case group chat</h3><Button className="mt-3" variant="secondary" onClick={createChat}><UserPlus />Open case group chat</Button></section> : null;
  if (!canViewChat(report, me)) return null;
  const candidates = s.users.filter(u => canAddChatParticipant(report, me, u));
  const addParticipant = () => {
    const candidate = s.users.find(u => u.id === selectedId);
    if (!candidate || !canAddChatParticipant(report, me, candidate)) return;
    s.update(db => patchCase(db, report.code, c => !c.chat ? c : { ...c, chat: { ...c.chat, participantIds: [...new Set([...c.chat.participantIds, candidate.id])] }, log: [...c.log, { at: stamp(), text: "HR added a case chat participant" }] }));
    setSelectedId("");
  };
  const send = () => {
    if (!message.trim() || report.status === "Closed") return;
    s.update(db => patchCase(db, report.code, c => !c.chat ? c : { ...c, chat: { ...c.chat, messages: [...c.chat.messages, { id: crypto.randomUUID(), by: me.id, body: message.trim(), at: stamp() }] } }));
    setMessage("");
  };
  return <section className="mt-6 border-t border-border pt-5"><h3 className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4" />Case group chat</h3><p className="mt-2 text-xs text-muted-foreground">{report.chat.participantIds.map(name).join(" · ")}</p>
    {isHR && eligible && <div className="mt-4 space-y-2"><label className="block text-sm">Add participant<select aria-label="Add chat participant" className="mt-1 w-full rounded-md border border-input bg-card p-2" value={selectedId} onChange={e => setSelectedId(e.target.value)}><option value="">Select a person…</option>{candidates.map(u => <option key={u.id} value={u.id}>{u.name}{u.id === report.accusedId ? " — Person reported" : u.id === report.reporterId ? " — Reporter" : ""}</option>)}</select></label><Button variant="secondary" disabled={!selectedId} onClick={addParticipant}><UserPlus />Add participant</Button>{report.anonymous && <p className="text-xs text-muted-foreground">The anonymous reporter stays in the private HR conversation.</p>}</div>}
    <div className="my-4 max-h-60 space-y-4 overflow-y-auto no-scrollbar" aria-live="polite">{report.chat.messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}{report.chat.messages.map(m => <div key={m.id} className="border-l-2 border-primary pl-3"><p className="text-xs font-semibold">{name(m.by)} <span className="font-normal text-muted-foreground">· {new Date(m.at).toLocaleString()}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p></div>)}</div>{eligible ? <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send(); }}><label className="flex-1 text-sm">Message<textarea aria-label="Group chat message" value={message} maxLength={2000} onChange={e => setMessage(e.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-input bg-card p-3 outline-none focus:ring-2 focus:ring-ring" /></label><Button type="submit" size="icon" disabled={!message.trim()} aria-label="Send group message"><Send /></Button></form> : <p className="text-sm text-muted-foreground">This case is closed.</p>}</section>;
}

export function ReporterChat({ report }: { report: Case }) {
  const s = useStore();
  const [message, setMessage] = useState("");
  const me = s.me;
  if (!me || !canViewReporterChat(report, me)) return null;
  const closed = ["Closed", "Rejected"].includes(report.status);
  const send = () => {
    if (!message.trim() || closed) return;
    s.update(db => patchCase(db, report.code, c => {
      const participantIds = [...new Set([c.reporterId, ...db.users.filter(u => u.role === "hr").map(u => u.id)])];
      return { ...c, reporterChat: { participantIds, messages: [...(c.reporterChat?.messages ?? []), { id: crypto.randomUUID(), by: me.id, body: message.trim(), at: stamp() }] } };
    }));
    setMessage("");
  };
  return <section className="mt-6 border-t border-border pt-5" aria-label="Private reporter and HR chat"><h3 className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4" />Reporter & HR</h3><p className="mt-2 text-xs text-muted-foreground">Private conversation · Reporter and HR only</p><div className="my-4 max-h-60 space-y-4 overflow-y-auto no-scrollbar" aria-live="polite">{!report.reporterChat?.messages.length && <p className="text-sm text-muted-foreground">No messages yet.</p>}{report.reporterChat?.messages.map(m => <div key={m.id} className="border-l-2 border-primary pl-3"><p className="text-xs font-semibold">{s.users.find(u => u.id === m.by)?.name ?? "Unknown"}<span className="font-normal text-muted-foreground"> · {new Date(m.at).toLocaleString()}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p></div>)}</div>{closed ? <p className="text-sm text-muted-foreground">This case is closed.</p> : <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send(); }}><label className="min-w-0 flex-1 text-sm">Message<textarea aria-label="Private HR message" className="mt-1 min-h-20 w-full rounded-md border border-input bg-card p-3 outline-none focus:ring-2 focus:ring-ring" maxLength={2000} value={message} onChange={e => setMessage(e.target.value)} /></label><Button type="submit" size="icon" aria-label="Send private message" disabled={!message.trim()}><Send /></Button></form>}</section>;
}