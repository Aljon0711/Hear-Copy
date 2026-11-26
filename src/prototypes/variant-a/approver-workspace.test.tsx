import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApproverWorkspace } from "./approver-workspace";

function renderApprover() {
  render(<ApproverWorkspace accountName="Paula Lim" onRoleChange={vi.fn()} onExit={vi.fn()} />);
}

function openQueueRecord(caseCode: string) {
  const row = screen.getByText(caseCode).closest(".approver-queue-row");
  expect(row).not.toBeNull();
  fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "View" }));
}

describe("Approver workspace", () => {
  it("masks reporter identity and blocks decisions on a conflicted case", () => {
    renderApprover();

    expect(screen.getByText("Protected Reporter (USR-003)")).toBeInTheDocument();
    openQueueRecord("WB-2026-0003");

    const workspace = screen.getByRole("dialog", {
      name: "Case workspace · WB-2026-0003",
    });
    expect(within(workspace).getByText("Conflict of interest")).toBeInTheDocument();
    expect(within(workspace).getByRole("button", { name: "Approve" })).toBeDisabled();
    expect(within(workspace).getByRole("button", { name: "Reject" })).toBeDisabled();
  });

  it("requires confirmation and a saved-signature acknowledgement before approval", () => {
    renderApprover();
    openQueueRecord("WB-2026-0001");

    const workspace = screen.getByRole("dialog", {
      name: "Case workspace · WB-2026-0001",
    });
    fireEvent.click(within(workspace).getByRole("button", { name: "Approve" }));

    const confirmation = screen.getByRole("dialog", { name: "Approve NTE?" });
    const approveButton = within(confirmation).getByRole("button", { name: "Approve" });
    expect(approveButton).toBeDisabled();

    fireEvent.click(
      within(confirmation).getByRole("checkbox", {
        name: "I Agree / I Approve this NTE for review.",
      }),
    );
    expect(approveButton).toBeEnabled();
    fireEvent.click(approveButton);

    expect(screen.getByText("NTE for WB-2026-0001 approved.")).toBeInTheDocument();
  });

  it("requires rejection remarks before returning a notice to HR", () => {
    renderApprover();
    openQueueRecord("WB-2026-0002");

    const workspace = screen.getByRole("dialog", {
      name: "Case workspace · WB-2026-0002",
    });
    fireEvent.click(within(workspace).getByRole("button", { name: "Reject" }));

    const rejection = screen.getByRole("dialog", { name: "Reject Report" });
    const sendButton = within(rejection).getByRole("button", { name: "Send rejection" });
    expect(sendButton).toBeDisabled();

    fireEvent.change(within(rejection).getByLabelText("Reason for rejection"), {
      target: { value: "Please clarify the incident date and supporting context." },
    });
    expect(sendButton).toBeEnabled();
    fireEvent.click(sendButton);

    expect(screen.getByText("Rejection remarks sent to HR for WB-2026-0002.")).toBeInTheDocument();
  });
});
