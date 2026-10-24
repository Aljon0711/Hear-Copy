import { useState } from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Doc, DocKind } from "@/lib/store";

export function CaseDocuments({ documents, name, canApprove, onDecide }: { documents: Doc[]; name: (id: string) => string; canApprove: boolean; onDecide: (id: string, ok: boolean) => void }) {
  const [kind, setKind] = useState<DocKind>("NTE");
  const [selectedId, setSelectedId] = useState("");
  const [page, setPage] = useState(0);
  const available = documents.filter(d => d.kind === kind);
  const selected = available.find(d => d.id === selectedId) ?? available.at(-1);
  const pages = selected?.body.match(/[\s\S]{1,600}/g) ?? [];
  return <section aria-label="Case documents" className="min-h-0 min-w-0 overflow-hidden border-l border-border pl-5">
    <h3 className="flex items-center gap-2 font-semibold"><FileText className="size-4" />Documents</h3>
    <div className="mt-4 flex flex-wrap gap-1" aria-label="Document type">
      {(["NTE", "NOD", "Explanation"] as const).map(item => <Button key={item} size="sm" variant={kind === item ? "default" : "secondary"} aria-pressed={kind === item} onClick={() => { setKind(item); setSelectedId(""); setPage(0); }}>{item}</Button>)}
    </div>
    {available.length > 1 && <label className="mt-4 block text-xs text-muted-foreground">Version<select aria-label="Document version" className="mt-1 w-full rounded-md border border-input bg-card p-2 text-foreground" value={selected?.id ?? ""} onChange={e => setSelectedId(e.target.value)}>{available.map((d, i) => <option key={d.id} value={d.id}>Version {i + 1} · {d.status}</option>)}</select></label>}
    {selected ? <article className="mt-5 break-words" aria-label="Selected document">
      <h4 className="font-semibold">{selected.kind === "NTE" ? "Notice to Explain" : selected.kind === "NOD" ? "Notice of Decision" : "Written Explanation"}</h4>
      <p className="mt-2 text-xs text-muted-foreground capitalize">{selected.status} · {new Date(selected.at).toLocaleDateString()}</p>
      <p className="mt-5 whitespace-pre-wrap text-sm leading-6">{pages[Math.min(page, pages.length - 1)]}</p>
      {pages.length > 1 && <div className="mt-3 flex items-center gap-2"><Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(p => p - 1)} aria-label="Previous document page">‹</Button><span className="text-xs">{Math.min(page + 1, pages.length)} / {pages.length}</span><Button size="sm" variant="secondary" disabled={page + 1 >= pages.length} onClick={() => setPage(p => p + 1)} aria-label="Next document page">›</Button></div>}
      {selected.penalty && <p className="mt-4 text-sm"><b>Decision:</b> {selected.penalty}</p>}
      <p className="mt-4 text-xs text-muted-foreground">By {name(selected.by)}</p>
      {canApprove && selected.status === "pending" && <div className="mt-5 flex flex-wrap gap-2"><Button onClick={() => onDecide(selected.id, true)}>Approve {selected.kind}</Button><Button variant="secondary" onClick={() => onDecide(selected.id, false)}>Reject {selected.kind}</Button></div>}
    </article> : <p className="mt-5 text-sm text-muted-foreground">No {kind === "Explanation" ? "written explanation" : kind} yet.</p>}
  </section>;
}