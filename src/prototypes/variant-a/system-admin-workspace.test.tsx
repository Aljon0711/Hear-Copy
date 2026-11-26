import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SystemAdminWorkspace } from "./system-admin-workspace";

function renderSystemAdmin() {
  render(<SystemAdminWorkspace accountName="Alex Admin" onRoleChange={vi.fn()} onExit={vi.fn()} />);
}

describe("System Admin workspace", () => {
  it("searches accounts by unique ID and confirms deactivation before changing status", () => {
    renderSystemAdmin();
    fireEvent.change(screen.getByRole("textbox", { name: "Search accounts" }), {
      target: { value: "EMP-001" },
    });

    expect(screen.getByText("Ethan Cruz")).toBeInTheDocument();
    expect(screen.queryByText("Mia Santos")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Deactivate Ethan Cruz" }));
    expect(screen.getByRole("dialog", { name: "Deactivate account?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate account" }));

    const accountRow = screen.getByText("Ethan Cruz").closest("tr");
    expect(accountRow).not.toBeNull();
    expect(within(accountRow as HTMLTableRowElement).getByText("Inactive")).toBeInTheDocument();
  });

  it("adds a pending HR invite and exposes its code in the sent invitations list", () => {
    renderSystemAdmin();
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "System Admin workspace" })).getByRole(
        "button",
        { name: /Invite HR/ },
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Create HR invitation" }));

    fireEvent.change(screen.getByRole("textbox", { name: "Full name" }), {
      target: { value: "Grace Lee" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Work email" }), {
      target: { value: "grace.lee@northstar.demo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send invite" }));

    expect(screen.getByText("Grace Lee")).toBeInTheDocument();
    expect(screen.getByText("HR-INV-2026-003")).toBeInTheDocument();
    const inviteRow = screen.getByText("Grace Lee").closest("tr");
    expect(inviteRow).not.toBeNull();
    expect(
      within(inviteRow as HTMLTableRowElement).getByText("Pending Activation"),
    ).toBeInTheDocument();
  });

  it("deactivates reference data without deleting its record and adds an audit entry", () => {
    renderSystemAdmin();
    fireEvent.click(screen.getByRole("button", { name: "Reference Data / Hierarchy" }));
    fireEvent.click(screen.getByRole("button", { name: "Deactivate Other Fraud" }));

    const referenceRow = screen.getByText("Other Fraud").closest(".admin-reference-row");
    expect(referenceRow).not.toBeNull();
    expect(within(referenceRow as HTMLElement).getByText("Inactive")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Audit Logs" }));
    expect(screen.getByText(/deactivated categories "Other Fraud"/)).toBeInTheDocument();
  });

  it("applies date-range and category filters to the analytics charts", () => {
    renderSystemAdmin();
    fireEvent.click(screen.getByRole("button", { name: "Analytics & Exports" }));

    const statusChart = screen
      .getByRole("heading", { name: "Cases by status" })
      .closest(".admin-chart-card");
    expect(statusChart).not.toBeNull();
    const totalSummary = screen.getByText("Total reports").closest(".admin-stat-card");
    expect(totalSummary).not.toBeNull();
    expect(within(totalSummary as HTMLElement).getByText("110")).toBeInTheDocument();
    const openStatus = within(statusChart as HTMLElement)
      .getByText("Open")
      .closest(".admin-bar-row");
    expect(within(openStatus as HTMLElement).getByText("17")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Date range" }), {
      target: { value: "Last 12 months" },
    });
    expect(within(totalSummary as HTMLElement).getByText("182")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Category" }), {
      target: { value: "Fraud" },
    });
    const filteredOpenStatus = within(statusChart as HTMLElement)
      .getByText("Open")
      .closest(".admin-bar-row");
    expect(within(filteredOpenStatus as HTMLElement).getByText("5")).toBeInTheDocument();
  });
});
