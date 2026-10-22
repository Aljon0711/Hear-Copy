import type { Case, User } from "./store";

export const reportCategories: Record<string, string[]> = {
  Fraud: ["Expense claims", "Financial records", "Misrepresentation"],
  Harassment: ["Verbal harassment", "Sexual harassment", "Bullying"],
  Theft: ["Company property", "Funds", "Information"],
  "Safety violation": ["Unsafe conditions", "Unsafe practices", "Workplace injury"],
  "Conflict of interest": ["Undisclosed relationship", "Outside employment", "Gifts and favors"],
  Other: ["Policy violation", "Other concern"],
};

export function canFileReport(user: User) { return user.role === "employee" || user.role === "hr"; }
export function canDraftNTE(c: Case) { return c.status === "Under Investigation" && Boolean(c.reportReviewedAt) && !c.docs.some(d => d.status === "pending"); }
export function canDraftNOD(c: Case) { return c.status === "Explanation Received" && Boolean(c.explanationReviewedAt) && c.docs.some(d => d.kind === "Explanation" && d.status === "approved") && !c.docs.some(d => d.status === "pending"); }
export function canViewChat(c: Case, user: User) { return Boolean(c.chat && c.chat.participantIds.includes(user.id)); }
export function visibleDocuments(c: Case, user: User) {
  return c.docs.filter(d => user.role === "hr" || user.role === "approver" || d.by === user.id || (d.status === "approved" && (user.id !== c.accusedId || d.kind !== "Explanation" || d.by === user.id)));
}