import type { Case, User } from "./store";

export const reportCategories: Record<string, string[]> = {
  Fraud: ["Expense claims", "Financial records", "Misrepresentation"],
  Harassment: ["Verbal harassment", "Sexual harassment", "Bullying"],
  Theft: ["Company property", "Funds", "Information"],
  "Safety violation": ["Unsafe conditions", "Unsafe practices", "Workplace injury"],
  "Conflict of interest": ["Undisclosed relationship", "Outside employment", "Gifts and favors"],
  Other: ["Policy violation", "Other concern"],
};

export function canFileReport(user: User) { return ["employee", "hr", "approver"].includes(user.role); }
export function canDraftNTE(c: Case) { return c.status === "Under Investigation" && Boolean(c.reportReviewedAt) && !c.docs.some(d => d.status === "pending"); }
export function canDraftNOD(c: Case) { return c.status === "Explanation Received" && Boolean(c.explanationReviewedAt) && c.docs.some(d => d.kind === "Explanation" && d.status === "approved") && !c.docs.some(d => d.status === "pending"); }
export function canViewChat(c: Case, user: User) { return Boolean(c.chat && c.chat.participantIds.includes(user.id)); }
export function canViewReporterChat(c: Case, user: User) { return user.id === c.reporterId || user.role === "hr"; }
export function canAddChatParticipant(c: Case, actor: User, candidate: User) {
  return actor.role === "hr" && c.status !== "Closed" && c.status !== "Rejected"
    && (candidate.role === "employee" || candidate.role === "hr" || candidate.id === c.accusedId || candidate.id === c.reporterId)
    && !(c.anonymous && candidate.id === c.reporterId)
    && !c.chat?.participantIds.includes(candidate.id);
}
export function makeApprover(actor: User, users: User[], name: string, email: string, level: number): User | null {
  const normalizedEmail = email.trim().toLowerCase();
  if (actor.role !== "hr" || ![1, 2].includes(level) || name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(normalizedEmail) || users.some(u => u.email.toLowerCase() === normalizedEmail)) return null;
  return { id: crypto.randomUUID(), name: name.trim(), email: normalizedEmail, role: "approver", dept: "Approvals", approverLevel: level as 1 | 2 };
}
export function canApproveReport(c: Case, user: User) { return user.role === "approver" && c.status === "Pending Approval" && c.reporterId !== user.id && c.accusedId !== user.id; }
export function canApproveNotice(c: Case, user: User) { return user.role === "approver" && c.accusedId !== user.id && c.reporterId !== user.id; }
export function matchesCase(c: Case, query: string) { return `${c.code} ${c.category} ${c.description}`.toLowerCase().includes(query.trim().toLowerCase()); }
export function visibleDocuments(c: Case, user: User) {
  return c.docs.filter(d => user.role === "hr" || user.role === "approver" || d.by === user.id || (d.status === "approved" && (user.id !== c.accusedId || d.kind !== "Explanation" || d.by === user.id)));
}