import { describe, expect, it } from "vitest";
import { authenticateDemoAccount, demoAccounts } from "./demo-accounts";

const demoAccountCases = [
  ...demoAccounts.Employee.map((account) => ({ role: "Employee", account })),
  ...demoAccounts.HR.map((account) => ({ role: "HR", account })),
  ...demoAccounts.Approver.map((account) => ({ role: "Approver", account })),
  ...demoAccounts.Admin.map((account) => ({ role: "Admin", account })),
];

describe("demo role authentication", () => {
  it.each(demoAccountCases)(
    "authenticates $role account $account.email and maps it to its workspace",
    ({ role, account }) => {
      const match = authenticateDemoAccount(account.email, account.password);

      expect(match).toMatchObject({
        account: { userId: account.userId, name: account.name },
        role,
      });
    },
  );

  it("rejects unknown emails and incorrect passwords", () => {
    expect(authenticateDemoAccount("unknown@hear.demo", "employee123")).toBeNull();
    expect(authenticateDemoAccount("ethan@hear.demo", "wrong-password")).toBeNull();
  });
});
