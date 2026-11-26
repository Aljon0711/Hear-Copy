import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HRWorkspace } from "./hr-workspace";

function renderHRWorkspace() {
  render(<HRWorkspace accountName="Hannah Reyes" onRoleChange={vi.fn()} onExit={vi.fn()} />);
}

function openCase(caseCode: string) {
  fireEvent.click(screen.getByRole("button", { name: /Review reports/ }));
  fireEvent.change(screen.getByRole("textbox", { name: /Search reports/ }), {
    target: { value: caseCode },
  });
  fireEvent.click(screen.getByRole("button", { name: "View" }));
}

describe("HR workspace case conversations", () => {
  it("keeps the reporter out of group participants and separates both chat histories", () => {
    renderHRWorkspace();
    openCase("WB-2026-0002");

    fireEvent.click(screen.getByRole("tab", { name: "Group chat" }));
    const participantSelect = screen.getByRole("combobox", { name: "Add a participant" });
    expect(within(participantSelect).queryByRole("option", { name: /Mia Santos/ })).toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: "Group message" }), {
      target: { value: "Group-only update." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText("Group-only update.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Reporter–HR chat" }));
    expect(screen.queryByText("Group-only update.")).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Reply to reporter privately" }), {
      target: { value: "Private reporter follow-up." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(screen.getByText("Private reporter follow-up.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Group chat" }));
    expect(screen.getByText("Group-only update.")).toBeInTheDocument();
    expect(screen.queryByText("Private reporter follow-up.")).toBeNull();
  });

  it("requires a resolution summary before submitting a lapsed-SLA NOD", () => {
    renderHRWorkspace();
    openCase("WB-2026-0004");
    fireEvent.click(
      screen.getByRole("button", { name: "Draft NOD (Proceed without explanation)" }),
    );

    const submitButton = screen.getByRole("button", { name: "Submit for approval" });
    expect(submitButton).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Final resolution summary" }), {
      target: { value: "The review is complete and the case outcome is documented." },
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Place HR eSignature block in this draft" }),
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: "I Agree / I Approve this demo draft for review." }),
    );
    expect(submitButton).toBeEnabled();
  });
});
