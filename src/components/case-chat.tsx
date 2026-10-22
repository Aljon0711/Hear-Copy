import { useState } from "react";
import { MessageSquare, UserPlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore, patchCase, stamp, type Case } from "@/lib/store";
import { canViewChat } from "@/lib/workflow";

export function CaseChat({ report }: { report: Case }) {
  const s = useStore();
  const [message, setMessage] = useState("");
  const me = s.me;
  if (!me) return null;
  const isHR = me.role === "hr";
  const name = (id: string) => s.users.find(u => u.id === id)?.name ?? "Unknown";
  const eligible = report.status === "Explanation Received" && Boolean(report.explanationReviewedAt);
  const createChat = () => {
    if (!isHR || !eligible || report.chat) return;
    s.update(db => patchCase(db, report.code, c => ({ ...c, chat: { participantIds: [me.id, c.accusedId], messages: [] }, log: [...c.log, { at: stamp(), text: "Case group chat opened with the reported person" }] })));
  };
  if (!report.chat) return isHR && eligible ? <section className="mt-6 border-t border-border pt-5"><h3 className="font-semibold">Case group chat</h3><Button className="mt-3" variant="secondary" onClick={createChat}><UserPlus />Add reported person to group chat</Button></section> : null;
  if (!canViewChat(report, me)) return null;
  const send = () => {
    if (!message.trim() || report.status === "Closed") return;
    s.update(db => patchCase(db, report.code, c => !c.chat ? c : { ...c, chat: { ...c.chat, messages: [...c.chat.messages, { id: crypto.randomUUID(), by: me.id, body: message.trim(), at: stamp() }] } }));
    setMessage("");
  };
  return <section className="mt-6 border-t border-border pt-5"><h3 className="flex items-center gap-2 font-semibold"><MessageSquare className="size-4" />Case group chat</h3><p className="mt-2 text-xs text-muted-foreground">{report.chat.participantIds.map(name).join(" · ")}</p><div className="my-4 max-h-60 space-y-4 overflow-y-auto no-scrollbar" aria-live="polite">{report.chat.messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}{report.chat.messages.map(m => <div key={m.id} className="border-l-2 border-primary pl-3"><p className="text-xs font-semibold">{name(m.by)} <span className="font-normal text-muted-foreground">· {new Date(m.at).toLocaleString()}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{m.body}</p></div>)}</div>{report.status !== "Closed" ? <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); send(); }}><label className="flex-1 text-sm">Message<textarea aria-label="Group chat message" value={message} maxLength={2000} onChange={e => setMessage(e.target.value)} className="mt-1 min-h-20 w-full rounded-md border border-input bg-card p-3 outline-none focus:ring-2 focus:ring-ring" /></label><Button type="submit" size="icon" disabled={!message.trim()} aria-label="Send message"><Send /></Button></form> : <p className="text-sm text-muted-foreground">This case is closed.</p>}</section>;
}