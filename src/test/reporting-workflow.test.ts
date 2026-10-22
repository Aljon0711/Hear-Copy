import { describe, expect, it } from "vitest";
import type { Case, User } from "@/lib/store";
import { canFileReport, canDraftNTE, canDraftNOD, canViewChat, visibleDocuments } from "@/lib/workflow";

const employee: User = { id: "employee", name: "Employee", email: "employee@example.test", role: "employee", dept: "Sales" };
const hr: User = { ...employee, id: "hr", role: "hr" };
const report: Case = { code: "WB-2026-0003", reporterId: "reporter", accusedId: "employee", category: "Fraud", subcategory: "Expense claims", incidentDate: "2026-10-20", incidentLocation: "Main office", description: "Expense concern", anonymous: true, status: "Under Investigation", createdAt: "2026-10-22", docs: [], log: [] };
const explanation = { id: "explanation", kind: "Explanation" as const, body: "My explanation", by: employee.id, at: "2026-10-22", status: "approved" as const };

describe("Reporting workflow", () => {
  it("allows employees to file reports", () => { expect(canFileReport(employee)).toBe(true); });
  it("allows HR to file reports", () => { expect(canFileReport(hr)).toBe(true); });
  it("keeps approvers in the review role", () => { expect(canFileReport({ ...employee, role: "approver" })).toBe(false); });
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