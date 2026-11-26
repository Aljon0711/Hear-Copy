export type Role = "HR" | "Employee" | "Approver" | "Admin";

export type DemoAccount = {
  userId: string;
  name: string;
  email: string;
  password: string;
  department: string;
  detail: string;
};

type NonEmptyDemoAccounts = [DemoAccount, ...DemoAccount[]];

const demoRoles: Role[] = ["Employee", "HR", "Approver", "Admin"];

export const demoAccounts: Record<Role, NonEmptyDemoAccounts> = {
  Employee: [
    {
      userId: "EMP-001",
      name: "Ethan Cruz",
      email: "ethan@hear.demo",
      password: "employee123",
      department: "Sales",
      detail: "Sales · Employee",
    },
    {
      userId: "EMP-002",
      name: "Mia Santos",
      email: "mia@hear.demo",
      password: "employee123",
      department: "Finance",
      detail: "Finance · Employee",
    },
    {
      userId: "EMP-003",
      name: "Leo Garcia",
      email: "leo@hear.demo",
      password: "demoemployee123",
      department: "Operations",
      detail: "Operations · Employee",
    },
  ],
  HR: [
    {
      userId: "HR-001",
      name: "Hannah Reyes",
      email: "hr@hear.demo",
      password: "hr123",
      department: "People",
      detail: "People team · HR",
    },
  ],
  Approver: [
    {
      userId: "APR-001",
      name: "Paula Lim",
      email: "approver@hear.demo",
      password: "approver123",
      department: "Legal",
      detail: "Legal · Approver",
    },
  ],
  Admin: [
    {
      userId: "ADM-001",
      name: "Alex Admin",
      email: "admin@hear.demo",
      password: "admin123",
      department: "IT",
      detail: "Workspace admin",
    },
  ],
};

export function authenticateDemoAccount(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  for (const role of demoRoles) {
    const account = demoAccounts[role].find((item) => item.email.toLowerCase() === normalizedEmail);
    if (account && password === account.password) return { role, account };
  }
  return null;
}
