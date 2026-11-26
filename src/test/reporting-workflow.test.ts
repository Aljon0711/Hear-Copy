import { describe, expect, it } from "vitest";
import type { Case, User } from "@/lib/store";
import { canFileReport, canDraftNTE, canDraftNOD, canViewChat, visibleDocuments, canViewReporterChat, canAddChatParticipant, makeApprover, canApproveReport, canApproveNotice, matchesCase } from "@/lib/workflow";

const employee: User = { id: "employee", name: "Employee", email: "employee@example.test", role: "employee", dept: "Sales" };
const hr: User = { ...employee, id: "hr", role: "hr" };
const report: Case = { code: "WB-2026-0003", reporterId: "reporter", accusedId: "employee", category: "Fraud", subcategory: "Expense claims", incidentDate: "2026-10-20", incidentLocation: "Main office", description: "Expense concern", anonymous: true, status: "Under Investigation", createdAt: "2026-10-22", docs: [], log: [] };
const explanation = { id: "explanation", kind: "Explanation" as const, body: "My explanation", by: employee.id, at: "2026-10-22", status: "approved" as const };

describe("Reporting workflow", () => {
  it("allows employees to file reports", () => { expect(canFileReport(employee)).toBe(true); });
  it("allows HR to file reports", () => { expect(canFileReport(hr)).toBe(true); });
  it("allows approvers to file reports", () => { expect(canFileReport({ ...employee, role: "approver" })).toBe(true); });
  it("lets HR create an Approver 1 account", () => { expect(makeApprover(hr, [], "First Approver", "first@example.test", 1)).toMatchObject({ role: "approver", approverLevel: 1 }); });
  it("lets HR create an Approver 2 account", () => { expect(makeApprover(hr, [], "Second Approver", "second@example.test", 2)).toMatchObject({ role: "approver", approverLevel: 2 }); });
  it("restricts approver creation to HR", () => { expect(makeApprover(employee, [], "Approver", "new@example.test", 1)).toBeNull(); });
  it("rejects invalid approver designations", () => { expect(makeApprover(hr, [], "Approver", "new@example.test", 3)).toBeNull(); });
  it("does not create duplicate emails", () => { expect(makeApprover(hr, [employee], "Approver", employee.email.toUpperCase(), 1)).toBeNull(); });
  it("searches the approval queue by code and category", () => { expect(matchesCase(report, "0003")).toBe(true); expect(matchesCase(report, "fraud")).toBe(true); expect(matchesCase(report, "harassment")).toBe(false); });
  it("keeps reporter-HR chat private from the reported person and other employees", () => {
    expect(canViewReporterChat(report, { ...employee, id: "reporter" })).toBe(true);
    expect(canViewReporterChat(report, hr)).toBe(true);
    expect(canViewReporterChat(report, employee)).toBe(false);
    expect(canViewReporterChat(report, { ...employee, id: "other" })).toBe(false);
  });
  it("allows HR to explicitly add the reported person to group chat", () => { expect(canAddChatParticipant(report, hr, employee)).toBe(true); });
  it("allows HR to add another employee as a participant", () => { expect(canAddChatParticipant(report, hr, { ...employee, id: "another" })).toBe(true); });
  it("allows a named reporter to join group chat", () => { expect(canAddChatParticipant({ ...report, anonymous: false }, hr, { ...employee, id: "reporter" })).toBe(true); });
  it("does not expose an anonymous reporter through group membership", () => { expect(canAddChatParticipant(report, hr, { ...employee, id: "reporter" })).toBe(false); });
  it("only HR manages chat membership", () => { expect(canAddChatParticipant(report, employee, { ...employee, id: "another" })).toBe(false); });
  it("prevents duplicate participants", () => { expect(canAddChatParticipant({ ...report, chat: { participantIds: [employee.id], messages: [] } }, hr, employee)).toBe(false); });
  it("prevents self-approval of approver-filed reports and notices", () => {
    const approver = { ...employee, id: "reporter", role: "approver" as const };
    const pending = { ...report, status: "Pending Approval" as const };
    expect(canApproveReport(pending, approver)).toBe(false);
    expect(canApproveNotice(pending, approver)).toBe(false);
    expect(canApproveReport(pending, { ...approver, id: "other-approver" })).toBe(true);
  });
  it("requires HR report review before NTE", () => {
    expect(canDraftNTE(report)).toBe(false);
    expect(canDraftNTE({ ...report, reportReviewedAt: "2026-10-22" })).toBe(true);
  });
  it("requires a submitted and reviewed explanation before NOD", () => {
    expect(canDraftNOD({ ...report, status: "NTE Issued" })).toBe(false);
    expect(canDraftNOD({ ...report, status: "Explanation Received", docs: [explanation] })).toBe(false);
    expect(canDraftNOD({ ...report, status: "Explanation Received", explanationReviewedAt: "2026-10-22", docs: [explanation] })).toBe(true);
    expect(canDraftNOD({ ...report, status: "Explanation Received", explanationReviewedAt: "2026-10-22" })).toBe(false);
  });
  it("retains approver review before notices reach the employee", () => {
    const nte = { ...explanation, id: "nte", kind: "NTE" as const, by: hr.id, status: "pending" as const };
    expect(visibleDocuments({ ...report, docs: [nte] }, employee)).toHaveLength(0);
    expect(visibleDocuments({ ...report, docs: [nte] }, hr)).toHaveLength(1);
    expect(visibleDocuments({ ...report, docs: [{ ...nte, status: "approved" }] }, employee)).toHaveLength(1);
  });
  it("does not draft another notice while approval is pending", () => {
    expect(canDraftNTE({ ...report, reportReviewedAt: "2026-10-22", docs: [{ ...explanation, kind: "NTE", status: "pending" }] })).toBe(false);
  });
  it("includes HR and the reported person in case chat but not the anonymous reporter", () => {
    const c = { ...report, chat: { participantIds: [hr.id, employee.id], messages: [] } };
    expect(canViewChat(c, hr)).toBe(true);
    expect(canViewChat(c, employee)).toBe(true);
    expect(canViewChat(c, { ...employee, id: "reporter" })).toBe(false);
    expect(canViewChat(c, { ...employee, id: "unrelated" })).toBe(false);
  });
});