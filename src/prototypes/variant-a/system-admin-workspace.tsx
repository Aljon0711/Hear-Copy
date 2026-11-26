import { useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Copy,
  Database,
  Download,
  FileSignature,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Shield,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Tabs,
  Toast,
} from "./design-system";

type AdminPage =
  | "Overview"
  | "Invite HR"
  | "Reference Data / Hierarchy"
  | "Analytics & Exports"
  | "Audit Logs"
  | "Settings";
type AccountRole = "System Admin" | "HR" | "Employee" | "Approver";
type AccountStatus = "Active" | "Inactive";
type AdminAccount = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: AccountRole;
  status: AccountStatus;
};
type InviteStatus = "Pending Activation" | "Active" | "Revoked";
type AdminInvite = {
  id: string;
  name: string;
  email: string;
  role: "HR" | "Employee";
  code: string;
  status: InviteStatus;
  sentAt: string;
};
type ReferenceTab =
  "Categories" | "Subcategories" | "Departments" | "Locations" | "Sources of Knowledge";
type ReferenceItem = {
  id: string;
  label: string;
  parent?: string;
  active: boolean;
};
type AuditEntry = {
  id: string;
  action: string;
  date: string;
};
type AccountSort = "Name" | "Role" | "Department";

const adminId = "ADM-001";
const accountRoles: AccountRole[] = ["System Admin", "HR", "Employee", "Approver"];
const accountStatuses: AccountStatus[] = ["Active", "Inactive"];
const referenceTabs: ReferenceTab[] = [
  "Categories",
  "Subcategories",
  "Departments",
  "Locations",
  "Sources of Knowledge",
];
const initialAccounts: AdminAccount[] = [
  {
    id: "ADM-001",
    name: "Alex Admin",
    email: "admin@hear.demo",
    department: "IT",
    role: "System Admin",
    status: "Active",
  },
  {
    id: "HR-001",
    name: "Hannah Reyes",
    email: "hr@hear.demo",
    department: "Human Resources",
    role: "HR",
    status: "Active",
  },
  {
    id: "EMP-001",
    name: "Ethan Cruz",
    email: "ethan@hear.demo",
    department: "Sales",
    role: "Employee",
    status: "Active",
  },
  {
    id: "EMP-002",
    name: "Mia Santos",
    email: "mia@hear.demo",
    department: "Finance",
    role: "Employee",
    status: "Active",
  },
  {
    id: "EMP-003",
    name: "Leo Garcia",
    email: "leo@hear.demo",
    department: "Operations",
    role: "Employee",
    status: "Active",
  },
  {
    id: "APR-001",
    name: "Paula Lim",
    email: "approver@hear.demo",
    department: "Legal",
    role: "Approver",
    status: "Active",
  },
];
const initialInvites: AdminInvite[] = [
  {
    id: "invite-hr-001",
    name: "Alex Lee",
    email: "alex.lee@northstar.demo",
    role: "HR",
    code: "HR-INV-2026-001",
    status: "Pending Activation",
    sentAt: "Nov 25, 2026",
  },
  {
    id: "invite-hr-002",
    name: "Jordan Price",
    email: "jordan.price@northstar.demo",
    role: "HR",
    code: "HR-INV-2026-002",
    status: "Active",
    sentAt: "Nov 22, 2026",
  },
];
const initialReferences: Record<ReferenceTab, ReferenceItem[]> = {
  Categories: [
    { id: "category-fraud", label: "Fraud", active: true },
    { id: "category-harassment", label: "Harassment", active: true },
    { id: "category-safety", label: "Safety", active: true },
    { id: "category-other-fraud", label: "Other Fraud", active: true },
  ],
  Subcategories: [
    { id: "subcategory-expense", label: "Expense claims", parent: "Fraud", active: true },
    { id: "subcategory-procurement", label: "Procurement", parent: "Fraud", active: true },
    { id: "subcategory-verbal", label: "Verbal harassment", parent: "Harassment", active: true },
    { id: "subcategory-hazard", label: "Workplace hazard", parent: "Safety", active: true },
  ],
  Departments: [
    { id: "department-it", label: "IT", active: true },
    { id: "department-hr", label: "Human Resources", active: true },
    { id: "department-sales", label: "Sales", active: true },
    { id: "department-finance", label: "Finance", active: true },
    { id: "department-operations", label: "Operations", active: true },
    { id: "department-legal", label: "Legal", active: true },
  ],
  Locations: [
    { id: "location-main-office", label: "Main Office", active: true },
    { id: "location-site-b", label: "Site B", active: true },
    { id: "location-online", label: "Online Channel", active: true },
  ],
  "Sources of Knowledge": [
    { id: "source-witness", label: "Direct Witness", active: true },
    { id: "source-audit", label: "Audit Review", active: true },
    { id: "source-documents", label: "Document Discovery", active: true },
  ],
};
const initialAuditEntries: AuditEntry[] = [
  { id: "audit-1", action: "Alex Admin invited Alex Lee as an HR officer", date: "Nov 25, 2026" },
  { id: "audit-2", action: "Hannah Reyes approved NTE for WB-2026-0001", date: "Nov 24, 2026" },
  { id: "audit-3", action: "Alex Admin updated the Finance department", date: "Nov 23, 2026" },
  { id: "audit-4", action: "Alex Admin activated HR account HR-001", date: "Nov 22, 2026" },
];
type ChartDatum = { label: string; value: number };
const analyticsMonthly = [
  { month: "Jan", cases: 12 },
  { month: "Feb", cases: 14 },
  { month: "Mar", cases: 10 },
  { month: "Apr", cases: 19 },
  { month: "May", cases: 17 },
  { month: "Jun", cases: 12 },
  { month: "Jul", cases: 17 },
  { month: "Aug", cases: 14 },
  { month: "Sep", cases: 22 },
  { month: "Oct", cases: 19 },
  { month: "Nov", cases: 26 },
];
const analyticsBreakdown = {
  status: [
    { label: "Open", value: 17 },
    { label: "In review", value: 32 },
    { label: "Awaiting response", value: 18 },
    { label: "Resolved", value: 65 },
  ],
  category: [
    { label: "Fraud", value: 42 },
    { label: "Harassment", value: 35 },
    { label: "Safety", value: 28 },
    { label: "Conduct", value: 27 },
  ],
  department: [
    { label: "Operations", value: 36 },
    { label: "Finance", value: 32 },
    { label: "Sales", value: 29 },
    { label: "People", value: 24 },
  ],
};
const categoryFactors: Record<string, number> = {
  Fraud: 0.32,
  Harassment: 0.27,
  Safety: 0.21,
  Conduct: 0.2,
};

const formatToday = () =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(),
  );
const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const referenceNoun = (tab: ReferenceTab) => {
  if (tab === "Categories") return "category";
  if (tab === "Subcategories") return "subcategory";
  if (tab === "Sources of Knowledge") return "source of knowledge";
  return tab.slice(0, -1).toLowerCase();
};

export function SystemAdminWorkspace({
  accountName,
  onRoleChange,
  onExit,
}: {
  accountName: string;
  onRoleChange: (role: "HR" | "Employee" | "Approver" | "Admin") => void;
  onExit: () => void;
}) {
  const [activePage, setActivePage] = useState<AdminPage>("Overview");
  const [accounts, setAccounts] = useState(initialAccounts);
  const [invites, setInvites] = useState(initialInvites);
  const [references, setReferences] = useState(initialReferences);
  const [auditEntries, setAuditEntries] = useState(initialAuditEntries);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All roles");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sortBy, setSortBy] = useState<AccountSort>("Name");
  const [page, setPage] = useState(1);
  const [activeReferenceTab, setActiveReferenceTab] = useState<ReferenceTab>("Categories");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState("");
  const [accountToEdit, setAccountToEdit] = useState<AdminAccount | null>(null);
  const [accountToToggle, setAccountToToggle] = useState<AdminAccount | null>(null);
  const [referenceToEdit, setReferenceToEdit] = useState<ReferenceItem | null>(null);
  const [addingReference, setAddingReference] = useState(false);
  const [inviteKind, setInviteKind] = useState<"HR" | "Employee" | null>(null);
  const pageSize = 5;

  const addAudit = (action: string) => {
    setAuditEntries((current) => [
      { id: makeId("audit"), action, date: formatToday() },
      ...current,
    ]);
  };
  const notify = (message: string) => setToast(message);
  const navigate = (nextPage: AdminPage) => {
    setActivePage(nextPage);
    setMobileMenu(false);
    setNotificationsOpen(false);
    setPage(1);
  };
  const pendingHrInvites = invites.filter(
    (invite) => invite.role === "HR" && invite.status === "Pending Activation",
  ).length;
  const pendingInvites = invites.filter((invite) => invite.status === "Pending Activation").length;
  const inactiveAccountsWithoutInvite = accounts.filter(
    (account) =>
      account.status === "Inactive" &&
      !invites.some(
        (invite) => invite.email === account.email && invite.status === "Pending Activation",
      ),
  ).length;
  const pendingActions = pendingInvites + inactiveAccountsWithoutInvite;

  const filteredAccounts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return accounts
      .filter((account) => {
        const matchesQuery =
          !normalizedQuery ||
          `${account.name} ${account.email} ${account.id}`.toLowerCase().includes(normalizedQuery);
        const matchesRole = roleFilter === "All roles" || account.role === roleFilter;
        const matchesStatus = statusFilter === "All statuses" || account.status === statusFilter;
        return matchesQuery && matchesRole && matchesStatus;
      })
      .sort((left, right) =>
        left[sortBy.toLowerCase() as "name" | "role" | "department"].localeCompare(
          right[sortBy.toLowerCase() as "name" | "role" | "department"],
        ),
      );
  }, [accounts, query, roleFilter, sortBy, statusFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const visibleAccounts = filteredAccounts.slice((page - 1) * pageSize, page * pageSize);

  const toggleAccount = () => {
    if (!accountToToggle) return;
    const nextStatus: AccountStatus = accountToToggle.status === "Active" ? "Inactive" : "Active";
    setAccounts((current) =>
      current.map((account) =>
        account.id === accountToToggle.id ? { ...account, status: nextStatus } : account,
      ),
    );
    addAudit(
      `${accountName} ${nextStatus === "Active" ? "reactivated" : "deactivated"} account ${accountToToggle.id}`,
    );
    notify(`${accountToToggle.name}'s account is now ${nextStatus.toLowerCase()}.`);
    setAccountToToggle(null);
  };

  const saveAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!accountToEdit) return;
    setAccounts((current) =>
      current.map((account) =>
        account.id === accountToEdit.id ? { ...account, ...accountToEdit } : account,
      ),
    );
    addAudit(`${accountName} updated ${accountToEdit.id} account details`);
    notify(`${accountToEdit.name}'s account was updated.`);
    setAccountToEdit(null);
  };

  const sendInvite = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inviteKind) return;
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("inviteName") ?? "").trim();
    const email = String(formData.get("inviteEmail") ?? "").trim();
    const department = String(formData.get("inviteDepartment") ?? "").trim();
    if (!name || !email || (inviteKind === "Employee" && !department)) return;
    const prefix = inviteKind === "HR" ? "HR" : "EMP";
    const inviteNumber = invites.filter((invite) => invite.role === inviteKind).length + 1;
    const invite: AdminInvite = {
      id: makeId("invite"),
      name,
      email,
      role: inviteKind,
      code: `${prefix}-INV-2026-${String(inviteNumber).padStart(3, "0")}`,
      status: "Pending Activation",
      sentAt: formatToday(),
    };
    setInvites((current) => [invite, ...current]);
    if (inviteKind === "Employee") {
      const employeeNumber = accounts.filter((account) => account.role === "Employee").length + 12;
      setAccounts((current) => [
        ...current,
        {
          id: `EMP-${String(employeeNumber).padStart(3, "0")}`,
          name,
          email,
          department,
          role: "Employee",
          status: "Inactive",
        },
      ]);
    }
    addAudit(`${accountName} sent an invitation to ${name} (${inviteKind})`);
    notify(`${inviteKind} invitation sent to ${email}.`);
    setInviteKind(null);
  };

  const updateInvite = (invite: AdminInvite, action: "Resend" | "Revoke") => {
    if (action === "Revoke") {
      setInvites((current) =>
        current.map((item) =>
          item.id === invite.id ? { ...item, status: "Revoked" as const } : item,
        ),
      );
      addAudit(`${accountName} revoked ${invite.role} invitation ${invite.code}`);
      notify(`Invitation ${invite.code} revoked.`);
    } else {
      setInvites((current) =>
        current.map((item) => (item.id === invite.id ? { ...item, sentAt: formatToday() } : item)),
      );
      addAudit(`${accountName} resent ${invite.role} invitation ${invite.code}`);
      notify(`Invitation resent to ${invite.email}.`);
    }
  };

  const copyInvite = async (invite: AdminInvite) => {
    try {
      await navigator.clipboard.writeText(`https://hear.demo/invite/${invite.code}`);
      notify("Invitation link copied.");
    } catch {
      notify(`Copy unavailable. Invitation code: ${invite.code}`);
    }
  };

  const saveReference = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const label = String(formData.get("referenceLabel") ?? "").trim();
    const parent = String(formData.get("referenceParent") ?? "").trim();
    if (!label) return;
    if (referenceToEdit) {
      setReferences((current) => ({
        ...current,
        [activeReferenceTab]: current[activeReferenceTab].map((item) =>
          item.id === referenceToEdit.id
            ? {
                ...item,
                label,
                ...(activeReferenceTab === "Subcategories" ? { parent } : {}),
              }
            : item,
        ),
      }));
      addAudit(`${accountName} edited ${activeReferenceTab.toLowerCase()} "${label}"`);
      notify(`${referenceNoun(activeReferenceTab)} updated.`);
    } else {
      const newItem: ReferenceItem = {
        id: makeId("reference"),
        label,
        active: true,
        ...(activeReferenceTab === "Subcategories" ? { parent } : {}),
      };
      setReferences((current) => ({
        ...current,
        [activeReferenceTab]: [...current[activeReferenceTab], newItem],
      }));
      addAudit(`${accountName} added ${activeReferenceTab.toLowerCase()} "${label}"`);
      notify(`${referenceNoun(activeReferenceTab)} added.`);
    }
    setReferenceToEdit(null);
    setAddingReference(false);
  };

  const toggleReference = (item: ReferenceItem) => {
    const nextActive = !item.active;
    setReferences((current) => ({
      ...current,
      [activeReferenceTab]: current[activeReferenceTab].map((entry) =>
        entry.id === item.id ? { ...entry, active: nextActive } : entry,
      ),
    }));
    addAudit(
      `${accountName} ${nextActive ? "activated" : "deactivated"} ${activeReferenceTab.toLowerCase()} "${item.label}"`,
    );
    notify(`"${item.label}" is now ${nextActive ? "active" : "inactive"}.`);
  };

  const exportAnalytics = (dateRange: string, category: string) => {
    const months = dateRange === "Last 6 months" ? analyticsMonthly.slice(-6) : analyticsMonthly;
    const factor = category === "All categories" ? 1 : (categoryFactors[category] ?? 1);
    const breakdownRows = Object.entries(analyticsBreakdown).flatMap(([dimension, items]) =>
      items
        .filter(
          (item) =>
            dimension !== "category" || category === "All categories" || item.label === category,
        )
        .map((item) => [
          dimension,
          item.label,
          dimension === "category" && category !== "All categories"
            ? item.value
            : Math.round(item.value * factor),
        ]),
    );
    const rows = [
      ["Dimension", "Label", "Cases", "Date range", "Category filter"],
      ...breakdownRows.map((row) => [...row, dateRange, category]),
      ...months.map((row) => [
        "month",
        row.month,
        Math.round(row.cases * factor),
        dateRange,
        category,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "hear-system-analytics.csv";
    link.click();
    URL.revokeObjectURL(url);
    addAudit(`${accountName} exported system analytics (${dateRange}, ${category}) as CSV`);
    notify("Analytics CSV exported.");
  };

  return (
    <div className="employee-shell admin-workspace-shell">
      <header className="employee-header">
        <button className="employee-brand" onClick={onExit} aria-label="Return to Hear homepage">
          <span className="employee-brand-mark">
            <Megaphone size={19} strokeWidth={2.2} />
          </span>
          <span>
            Hear<span>.</span>
          </span>
        </button>
        <div className="employee-header-actions admin-header-actions">
          <div className="employee-notification-wrap">
            <button
              className="employee-icon-button"
              type="button"
              aria-label={`Notifications${pendingActions ? `, ${pendingActions} pending` : ""}`}
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Bell size={19} />
              {pendingActions > 0 && (
                <span className="employee-notification-dot">{pendingActions}</span>
              )}
            </button>
            {notificationsOpen && (
              <div
                className="employee-notification-popover"
                role="region"
                aria-label="Admin notifications"
              >
                <div className="employee-popover-heading">
                  <strong>Pending actions</strong>
                  <span>{pendingActions} open</span>
                </div>
                {pendingActions > 0 && (
                  <button
                    className="employee-notification-item"
                    type="button"
                    onClick={() => navigate(pendingHrInvites ? "Invite HR" : "Overview")}
                  >
                    <span className="employee-notification-item-icon">
                      <Mail size={16} />
                    </span>
                    <span>
                      <strong>
                        {pendingHrInvites
                          ? `${pendingHrInvites} pending HR invitation${pendingHrInvites === 1 ? "" : "s"}`
                          : `${pendingActions} account action${pendingActions === 1 ? "" : "s"} to review`}
                      </strong>
                      <small>
                        {pendingHrInvites ? "Review sent invitations" : "Check account status"}
                      </small>
                    </span>
                  </button>
                )}
                {pendingActions === 0 && (
                  <p className="employee-notification-empty">You’re all caught up.</p>
                )}
              </div>
            )}
          </div>
          <span className="employee-role-pill">System Admin</span>
          <span className="employee-user-id">{adminId}</span>
          <label className="role-picker admin-role-picker">
            <span className="sr-only">Preview role</span>
            <select
              value="Admin"
              onChange={(event) =>
                onRoleChange(event.target.value as "HR" | "Employee" | "Approver" | "Admin")
              }
            >
              <option value="Admin">System Admin</option>
              <option value="HR">HR</option>
              <option value="Employee">Employee</option>
              <option value="Approver">Approver</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            className="employee-account-switch"
            type="button"
            aria-label="Admin account"
            title="Admin account"
          >
            <Avatar name={accountName} size="sm" />
          </button>
          <button
            className="employee-icon-button employee-logout"
            type="button"
            onClick={onExit}
            aria-label="Return to Hear homepage"
            title="Return to Hear homepage"
          >
            <LogOut size={18} />
          </button>
        </div>
        <button
          className="employee-mobile-menu"
          type="button"
          aria-label="Open admin navigation"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={20} />
        </button>
      </header>
      <div className="employee-layout">
        <aside
          className={`employee-sidebar admin-sidebar ${mobileMenu ? "employee-sidebar-open" : ""}`}
        >
          <div className="employee-sidebar-workspace">
            <span className="employee-workspace-mark">
              <Building2 size={17} />
            </span>
            <span>
              <strong>Northstar Studio</strong>
              <small>Demo workspace</small>
            </span>
          </div>
          <p className="employee-nav-caption">ADMINISTRATION</p>
          <nav className="employee-nav" aria-label="System Admin workspace">
            <AdminNavButton
              label="Overview"
              activePage={activePage}
              onClick={navigate}
              icon={<LayoutDashboard size={18} />}
            />
            <AdminNavButton
              label="Invite HR"
              activePage={activePage}
              onClick={navigate}
              icon={<UserPlus size={18} />}
              {...(pendingHrInvites ? { count: pendingHrInvites } : {})}
            />
            <AdminNavButton
              label="Reference Data / Hierarchy"
              activePage={activePage}
              onClick={navigate}
              icon={<Database size={18} />}
            />
            <AdminNavButton
              label="Analytics & Exports"
              activePage={activePage}
              onClick={navigate}
              icon={<BarChart3 size={18} />}
            />
            <AdminNavButton
              label="Audit Logs"
              activePage={activePage}
              onClick={navigate}
              icon={<ClipboardList size={18} />}
            />
          </nav>
          <div className="employee-sidebar-footer">
            <AdminNavButton
              label="Settings"
              activePage={activePage}
              onClick={navigate}
              icon={<Settings2 size={18} />}
            />
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => notify("Help center is a demo placeholder.")}
            >
              <CircleHelp size={18} />
              <span>Help & support</span>
            </button>
            <div className="employee-sidebar-profile">
              <Avatar name={accountName} size="sm" />
              <span>
                <strong>{accountName}</strong>
                <small>System Admin · Demo workspace</small>
              </span>
              <span className="employee-profile-id">{adminId}</span>
            </div>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="employee-mobile-backdrop"
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <main className="employee-main">
          <div className="employee-page-content admin-page-content">
            {activePage === "Overview" && (
              <AdminOverview
                accounts={accounts}
                visibleAccounts={visibleAccounts}
                filteredCount={filteredAccounts.length}
                totalPages={totalPages}
                page={page}
                query={query}
                roleFilter={roleFilter}
                statusFilter={statusFilter}
                sortBy={sortBy}
                setQuery={(value) => {
                  setQuery(value);
                  setPage(1);
                }}
                setRoleFilter={(value) => {
                  setRoleFilter(value);
                  setPage(1);
                }}
                setStatusFilter={(value) => {
                  setStatusFilter(value);
                  setPage(1);
                }}
                setSortBy={setSortBy}
                setPage={setPage}
                onEdit={setAccountToEdit}
                onToggle={setAccountToToggle}
                onInvite={() => setInviteKind("Employee")}
                onNavigate={navigate}
              />
            )}
            {activePage === "Invite HR" && (
              <InviteHRPage
                invites={invites.filter((invite) => invite.role === "HR")}
                onInvite={() => setInviteKind("HR")}
                onCopy={copyInvite}
                onUpdate={updateInvite}
              />
            )}
            {activePage === "Reference Data / Hierarchy" && (
              <ReferenceDataPage
                activeTab={activeReferenceTab}
                setActiveTab={setActiveReferenceTab}
                items={references[activeReferenceTab]}
                categories={references.Categories.filter((item) => item.active).map(
                  (item) => item.label,
                )}
                onAdd={() => setAddingReference(true)}
                onEdit={setReferenceToEdit}
                onToggle={toggleReference}
              />
            )}
            {activePage === "Analytics & Exports" && <AnalyticsPage onExport={exportAnalytics} />}
            {activePage === "Audit Logs" && <AuditLogsPage entries={auditEntries} />}
            {activePage === "Settings" && (
              <AdminSettings accountName={accountName} userId={adminId} onNotify={notify} />
            )}
          </div>
        </main>
      </div>
      {accountToEdit && (
        <Modal title={`Edit ${accountToEdit.name}`} onClose={() => setAccountToEdit(null)}>
          <form className="admin-form" onSubmit={saveAccount}>
            <Input
              label="Full name"
              value={accountToEdit.name}
              onChange={(event) => setAccountToEdit({ ...accountToEdit, name: event.target.value })}
              required
            />
            <Input
              label="Department"
              value={accountToEdit.department}
              onChange={(event) =>
                setAccountToEdit({ ...accountToEdit, department: event.target.value })
              }
              required
            />
            <Select
              label="Role"
              options={accountRoles}
              value={accountToEdit.role}
              onChange={(event) =>
                setAccountToEdit({ ...accountToEdit, role: event.target.value as AccountRole })
              }
            />
            <p className="admin-form-note">User ID {accountToEdit.id} remains unchanged.</p>
            <div className="modal-actions">
              <Button variant="secondary" type="button" onClick={() => setAccountToEdit(null)}>
                Cancel
              </Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        </Modal>
      )}
      {accountToToggle && (
        <Modal
          title={`${accountToToggle.status === "Active" ? "Deactivate" : "Reactivate"} account?`}
          onClose={() => setAccountToToggle(null)}
        >
          <div className="admin-confirm-copy">
            <p>
              {accountToToggle.status === "Active"
                ? `${accountToToggle.name} will no longer be able to access this demo workspace.`
                : `${accountToToggle.name} will regain access to this demo workspace.`}
            </p>
            <p className="admin-form-note">Account ID: {accountToToggle.id}</p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setAccountToToggle(null)}>
                Cancel
              </Button>
              <Button
                variant={accountToToggle.status === "Active" ? "danger" : "primary"}
                onClick={toggleAccount}
              >
                {accountToToggle.status === "Active" ? "Deactivate account" : "Reactivate account"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {(addingReference || referenceToEdit) && (
        <Modal
          title={`${referenceToEdit ? "Edit" : "Add"} ${referenceNoun(activeReferenceTab)}`}
          onClose={() => {
            setReferenceToEdit(null);
            setAddingReference(false);
          }}
        >
          <form
            key={referenceToEdit?.id ?? "new-reference"}
            className="admin-form"
            onSubmit={saveReference}
          >
            <Input
              label="Name"
              name="referenceLabel"
              defaultValue={referenceToEdit?.label ?? ""}
              placeholder={`Enter ${referenceNoun(activeReferenceTab)} name`}
              required
            />
            {activeReferenceTab === "Subcategories" && (
              <Select
                label="Parent category"
                name="referenceParent"
                options={references.Categories.filter((item) => item.active).map(
                  (item) => item.label,
                )}
                defaultValue={
                  referenceToEdit?.parent ??
                  references.Categories.find((item) => item.active)?.label
                }
              />
            )}
            <p className="admin-form-note">
              Inactive reference values remain attached to existing case history.
            </p>
            <div className="modal-actions">
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setReferenceToEdit(null);
                  setAddingReference(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">{referenceToEdit ? "Save changes" : "Add item"}</Button>
            </div>
          </form>
        </Modal>
      )}
      {inviteKind && (
        <Modal
          title={`Invite ${inviteKind === "HR" ? "an HR officer" : "an employee"}`}
          onClose={() => setInviteKind(null)}
        >
          <form className="admin-form" onSubmit={sendInvite}>
            <Input label="Full name" name="inviteName" placeholder="Enter full name" required />
            <Input
              label="Work email"
              name="inviteEmail"
              type="email"
              placeholder="name@company.com"
              required
            />
            {inviteKind === "Employee" && (
              <Input
                label="Department"
                name="inviteDepartment"
                placeholder="e.g. Operations"
                required
              />
            )}
            <p className="admin-form-note">
              The invitation link and account activation are simulated for this prototype.
            </p>
            <div className="modal-actions">
              <Button variant="secondary" type="button" onClick={() => setInviteKind(null)}>
                Cancel
              </Button>
              <Button type="submit">
                Send invite <Mail size={15} />
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

function AdminNavButton({
  label,
  activePage,
  onClick,
  icon,
  count,
}: {
  label: AdminPage;
  activePage: AdminPage;
  onClick: (page: AdminPage) => void;
  icon: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      className={`employee-nav-item ${activePage === label ? "employee-nav-active" : ""}`}
      type="button"
      aria-current={activePage === label ? "page" : undefined}
      onClick={() => onClick(label)}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && <span className="employee-nav-count">{count}</span>}
    </button>
  );
}

function AdminPageHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="employee-page-heading admin-page-heading">
      <div>
        <div className="employee-eyebrow">
          <span /> {eyebrow}
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function AdminOverview({
  accounts,
  visibleAccounts,
  filteredCount,
  totalPages,
  page,
  query,
  roleFilter,
  statusFilter,
  sortBy,
  setQuery,
  setRoleFilter,
  setStatusFilter,
  setSortBy,
  setPage,
  onEdit,
  onToggle,
  onInvite,
  onNavigate,
}: {
  accounts: AdminAccount[];
  visibleAccounts: AdminAccount[];
  filteredCount: number;
  totalPages: number;
  page: number;
  query: string;
  roleFilter: string;
  statusFilter: string;
  sortBy: AccountSort;
  setQuery: (value: string) => void;
  setRoleFilter: (value: string) => void;
  setStatusFilter: (value: string) => void;
  setSortBy: (value: AccountSort) => void;
  setPage: (value: number) => void;
  onEdit: (account: AdminAccount) => void;
  onToggle: (account: AdminAccount) => void;
  onInvite: () => void;
  onNavigate: (page: AdminPage) => void;
}) {
  const activeCount = accounts.filter((account) => account.status === "Active").length;
  const hrCount = accounts.filter((account) => account.role === "HR").length;
  const employeeCount = accounts.filter((account) => account.role === "Employee").length;
  return (
    <>
      <AdminPageHeading
        eyebrow="SYSTEM ADMIN"
        title="Good morning, Alex"
        subtitle="Manage workspace access, shared reference data, and system activity."
        action={
          <Button onClick={onInvite}>
            <UserPlus size={16} /> Invite employee
          </Button>
        }
      />
      <div className="admin-stat-grid">
        <AdminStat
          icon={<Users size={18} />}
          label="Total accounts"
          value={accounts.length}
          tone="blue"
        />
        <AdminStat
          icon={<CheckCircle2 size={18} />}
          label="Active accounts"
          value={activeCount}
          tone="green"
        />
        <AdminStat icon={<Shield size={18} />} label="HR accounts" value={hrCount} tone="amber" />
        <AdminStat
          icon={<Activity size={18} />}
          label="Employee accounts"
          value={employeeCount}
          tone="violet"
        />
      </div>
      <Card className="admin-table-card admin-accounts-card">
        <div className="admin-section-heading">
          <div>
            <h2>All accounts</h2>
            <p>Search and manage workspace members and access.</p>
          </div>
          <Button variant="secondary" onClick={() => onNavigate("Invite HR")}>
            Invite HR
          </Button>
        </div>
        <div className="admin-table-controls">
          <label className="admin-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search accounts</span>
            <input
              aria-label="Search accounts"
              placeholder="Search name, email, or user ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <Select
            aria-label="Filter by role"
            label="Role"
            options={["All roles", ...accountRoles]}
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          />
          <Select
            aria-label="Filter by status"
            label="Status"
            options={["All statuses", ...accountStatuses]}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          />
          <Select
            aria-label="Sort accounts"
            label="Sort by"
            options={["Name", "Role", "Department"]}
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as AccountSort)}
          />
        </div>
        <DataTable label="All workspace accounts">
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col">User ID</th>
              <th scope="col">Role</th>
              <th scope="col">Department</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleAccounts.map((account) => (
              <tr key={account.id}>
                <td>
                  <span className="admin-account-cell">
                    <Avatar name={account.name} size="sm" />
                    <span>
                      <strong>{account.name}</strong>
                      <small>{account.email}</small>
                    </span>
                  </span>
                </td>
                <td>
                  <span className="admin-id-badge">{account.id}</span>
                </td>
                <td>
                  <Badge
                    tone={
                      account.role === "HR" || account.role === "System Admin" ? "blue" : "neutral"
                    }
                  >
                    {account.role}
                  </Badge>
                </td>
                <td>{account.department}</td>
                <td>
                  <Badge tone={account.status === "Active" ? "green" : "amber"}>
                    {account.status}
                  </Badge>
                </td>
                <td>
                  <div className="admin-row-actions">
                    <Button
                      variant="quiet"
                      size="sm"
                      aria-label={`Edit ${account.name}`}
                      onClick={() => onEdit(account)}
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      className={account.status === "Active" ? "admin-danger-action" : ""}
                      aria-label={`${account.status === "Active" ? "Deactivate" : "Reactivate"} ${account.name}`}
                      onClick={() => onToggle(account)}
                    >
                      {account.status === "Active" ? <X size={16} /> : <RotateCcw size={15} />}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!visibleAccounts.length && (
              <tr>
                <td colSpan={6}>
                  <EmptyState title="No accounts found">
                    Try changing the search or filters.
                  </EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </DataTable>
        <div className="admin-table-footer">
          <span>
            Showing {visibleAccounts.length ? (page - 1) * 5 + 1 : 0}–
            {Math.min(page * 5, filteredCount)} of {filteredCount} accounts
          </span>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
      </Card>
    </>
  );
}

function AdminStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "blue" | "green" | "amber" | "violet";
}) {
  return (
    <Card className="admin-stat-card">
      <span className={`admin-stat-icon admin-stat-${tone}`}>{icon}</span>
      <span className="admin-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>Across the workspace</small>
    </Card>
  );
}

function InviteHRPage({
  invites,
  onInvite,
  onCopy,
  onUpdate,
}: {
  invites: AdminInvite[];
  onInvite: () => void;
  onCopy: (invite: AdminInvite) => void;
  onUpdate: (invite: AdminInvite, action: "Resend" | "Revoke") => void;
}) {
  return (
    <>
      <AdminPageHeading
        eyebrow="WORKSPACE ACCESS"
        title="Invite HR officers"
        subtitle="Send an invitation and track its activation status."
        action={
          <Button onClick={onInvite}>
            <UserPlus size={16} /> Invite HR
          </Button>
        }
      />
      <Card className="admin-invite-card">
        <div className="admin-section-heading">
          <div>
            <h2>Invite an HR officer</h2>
            <p>New HR members receive their role after activating the invitation.</p>
          </div>
          <span className="admin-invite-mark">
            <Mail size={19} />
          </span>
        </div>
        <Button onClick={onInvite}>
          <UserPlus size={16} /> Create HR invitation
        </Button>
      </Card>
      <Card className="admin-table-card admin-invites-card">
        <div className="admin-section-heading">
          <div>
            <h2>Sent invitations</h2>
            <p>Copy a demo invitation link, resend it, or revoke access.</p>
          </div>
          <Badge tone="amber">
            {invites.filter((invite) => invite.status === "Pending Activation").length} pending
          </Badge>
        </div>
        <DataTable label="Sent HR invitations">
          <thead>
            <tr>
              <th scope="col">Invitee</th>
              <th scope="col">Invite code</th>
              <th scope="col">Status</th>
              <th scope="col">Sent</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invites.map((invite) => (
              <tr key={invite.id}>
                <td>
                  <span className="admin-account-cell">
                    <Avatar name={invite.name} size="sm" />
                    <span>
                      <strong>{invite.name}</strong>
                      <small>{invite.email}</small>
                    </span>
                  </span>
                </td>
                <td>
                  <span className="admin-id-badge">{invite.code}</span>
                </td>
                <td>
                  <Badge
                    tone={
                      invite.status === "Active"
                        ? "green"
                        : invite.status === "Revoked"
                          ? "neutral"
                          : "amber"
                    }
                  >
                    {invite.status}
                  </Badge>
                </td>
                <td>{invite.sentAt}</td>
                <td>
                  <div className="admin-invite-actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={`Copy invite link for ${invite.name}`}
                      onClick={() => onCopy(invite)}
                    >
                      <Copy size={14} /> Copy
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={invite.status === "Revoked"}
                      aria-label={`Resend invite to ${invite.name}`}
                      onClick={() => onUpdate(invite, "Resend")}
                    >
                      <RotateCcw size={14} />
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={invite.status !== "Pending Activation"}
                      aria-label={`Revoke invite for ${invite.name}`}
                      onClick={() => onUpdate(invite, "Revoke")}
                    >
                      <X size={15} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {!invites.length && (
              <tr>
                <td colSpan={5}>
                  <EmptyState title="No HR invitations yet">
                    Sent invitations will appear here.
                  </EmptyState>
                </td>
              </tr>
            )}
          </tbody>
        </DataTable>
      </Card>
    </>
  );
}

function ReferenceDataPage({
  activeTab,
  setActiveTab,
  items,
  categories,
  onAdd,
  onEdit,
  onToggle,
}: {
  activeTab: ReferenceTab;
  setActiveTab: (tab: ReferenceTab) => void;
  items: ReferenceItem[];
  categories: string[];
  onAdd: () => void;
  onEdit: (item: ReferenceItem) => void;
  onToggle: (item: ReferenceItem) => void;
}) {
  return (
    <>
      <AdminPageHeading
        eyebrow="SYSTEM CONFIGURATION"
        title="Reference data & hierarchy"
        subtitle="Manage the shared options shown in reports and case workflows."
        action={
          <Button onClick={onAdd}>
            <Plus size={16} /> Add item
          </Button>
        }
      />
      <Card className="admin-reference-card">
        <Tabs
          items={referenceTabs}
          active={activeTab}
          onChange={(tab) => setActiveTab(tab as ReferenceTab)}
        />
        <div className="admin-reference-intro">
          <div>
            <h2>{activeTab}</h2>
            <p>
              {activeTab === "Subcategories"
                ? "Each subcategory belongs to a parent category."
                : "Inactive options stay in historical case records and are hidden from new forms."}
            </p>
          </div>
          <Badge tone="blue">{items.filter((item) => item.active).length} active</Badge>
        </div>
        <div className="admin-reference-list">
          {items.map((item) => (
            <div
              className={`admin-reference-row ${!item.active ? "admin-reference-inactive" : ""}`}
              key={item.id}
            >
              <span className="admin-reference-icon">
                {activeTab === "Departments" ? (
                  <Users size={17} />
                ) : activeTab === "Locations" ? (
                  <Building2 size={17} />
                ) : (
                  <Database size={17} />
                )}
              </span>
              <span className="admin-reference-label">
                <strong>{item.label}</strong>
                {item.parent && <small>{item.parent} category</small>}
              </span>
              <Badge tone={item.active ? "green" : "neutral"}>
                {item.active ? "Active" : "Inactive"}
              </Badge>
              <Button
                variant="quiet"
                size="sm"
                aria-label={`Edit ${item.label}`}
                onClick={() => onEdit(item)}
              >
                <Pencil size={15} />
              </Button>
              <Button
                variant={item.active ? "secondary" : "quiet"}
                size="sm"
                aria-label={`${item.active ? "Deactivate" : "Activate"} ${item.label}`}
                onClick={() => onToggle(item)}
              >
                {item.active ? "Deactivate" : "Activate"}
              </Button>
            </div>
          ))}
          {!items.length && (
            <EmptyState title="No items yet">
              Add the first {activeTab.toLowerCase()} value.
            </EmptyState>
          )}
        </div>
        <p className="admin-reference-footnote">
          <Shield size={15} /> Deactivation preserves references used by existing reports.
        </p>
      </Card>
      {activeTab === "Subcategories" && categories.length === 0 && (
        <p className="admin-form-note">Add an active category before creating subcategories.</p>
      )}
    </>
  );
}

function AnalyticsPage({ onExport }: { onExport: (dateRange: string, category: string) => void }) {
  const [dateRange, setDateRange] = useState("Last 6 months");
  const [category, setCategory] = useState("All categories");
  const months = dateRange === "Last 6 months" ? analyticsMonthly.slice(-6) : analyticsMonthly;
  const categoryFactor = category === "All categories" ? 1 : (categoryFactors[category] ?? 1);
  const totalCases = months.reduce(
    (total, row) => total + Math.round(row.cases * categoryFactor),
    0,
  );
  const scaledData = (key: keyof typeof analyticsBreakdown): ChartDatum[] =>
    analyticsBreakdown[key]
      .filter(
        (item) => key !== "category" || category === "All categories" || item.label === category,
      )
      .map((item) => ({
        ...item,
        value:
          key === "category" && category !== "All categories"
            ? item.value
            : Math.round(item.value * categoryFactor),
      }));
  const monthlyCases = months.map((row) => ({
    ...row,
    cases: Math.round(row.cases * categoryFactor),
  }));
  return (
    <>
      <AdminPageHeading
        eyebrow="SYSTEM INSIGHTS"
        title="Analytics & exports"
        subtitle="A system-wide view of report trends by status, category, department, and month."
        action={
          <Button onClick={() => onExport(dateRange, category)}>
            <Download size={16} /> Export CSV
          </Button>
        }
      />
      <div className="admin-analytics-controls">
        <Select
          label="Date range"
          options={["Last 6 months", "Last 12 months", "Year to date"]}
          value={dateRange}
          onChange={(event) => setDateRange(event.target.value)}
        />
        <Select
          label="Category"
          options={["All categories", "Fraud", "Harassment", "Safety", "Conduct"]}
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        />
        <span className="admin-analytics-note">
          <CalendarDays size={15} /> Updated today · Mock data
        </span>
      </div>
      <div className="admin-analytics-summary">
        <AdminStat
          icon={<Activity size={18} />}
          label="Total reports"
          value={totalCases}
          tone="blue"
        />
        <AdminStat icon={<CheckCircle2 size={18} />} label="Resolved" value={34} tone="green" />
        <AdminStat
          icon={<CalendarDays size={18} />}
          label="Average resolution"
          value={12}
          tone="amber"
        />
      </div>
      <div className="admin-chart-grid">
        <AnalyticsChart
          title="Cases by status"
          caption={
            category === "All categories" ? "Across all categories" : `Filtered by ${category}`
          }
          data={scaledData("status")}
        />
        <AnalyticsChart
          title="Cases by category"
          caption={`Date range: ${dateRange}`}
          data={scaledData("category")}
        />
        <AnalyticsChart
          title="Cases by department"
          caption="Top reporting departments"
          data={scaledData("department")}
        />
        <Card className="admin-chart-card">
          <div className="admin-chart-heading">
            <div>
              <h2>Cases by month</h2>
              <p>Monthly report volume</p>
            </div>
            <span className="admin-chart-icon">
              <BarChart3 size={17} />
            </span>
          </div>
          <div
            className="admin-month-chart"
            role="img"
            aria-label={`Bar chart showing monthly case counts for ${dateRange.toLowerCase()}${category === "All categories" ? "" : `, ${category}`}`}
          >
            {monthlyCases.map((row) => (
              <div className="admin-month-column" key={row.month}>
                <span>{row.cases}</span>
                <div
                  style={{
                    height: `${Math.round((row.cases / Math.max(...monthlyCases.map((item) => item.cases))) * 100)}%`,
                  }}
                />
                <small>{row.month}</small>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function AnalyticsChart({
  title,
  caption,
  data,
}: {
  title: string;
  caption: string;
  data: ChartDatum[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <Card className="admin-chart-card">
      <div className="admin-chart-heading">
        <div>
          <h2>{title}</h2>
          <p>{caption}</p>
        </div>
        <span className="admin-chart-icon">
          <BarChart3 size={17} />
        </span>
      </div>
      <div className="admin-chart-total">
        <strong>{total}</strong>
        <span>reports</span>
      </div>
      <div className="admin-bar-list">
        {data.map(({ label, value }) => {
          return (
            <div className="admin-bar-row" key={label}>
              <span>{label}</span>
              <div className="admin-bar-track" role="img" aria-label={`${label}: ${value} records`}>
                <span style={{ width: `${Math.max(8, (value / max) * 100)}%` }} />
              </div>
              <strong>{value}</strong>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function AuditLogsPage({ entries }: { entries: AuditEntry[] }) {
  return (
    <>
      <AdminPageHeading
        eyebrow="GOVERNANCE"
        title="Audit logs"
        subtitle="Read-only history of administrative changes and approvals."
      />
      <Card className="admin-table-card admin-audit-card">
        <div className="admin-section-heading">
          <div>
            <h2>Administrative activity</h2>
            <p>Recent events across the demo workspace.</p>
          </div>
          <Badge tone="neutral">
            <Shield size={13} /> Read-only
          </Badge>
        </div>
        <DataTable label="System administration audit logs">
          <thead>
            <tr>
              <th scope="col">Action</th>
              <th scope="col">Date</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td>
                  <span className="admin-audit-action">
                    <span className="admin-audit-icon">
                      <Activity size={15} />
                    </span>
                    {entry.action}
                  </span>
                </td>
                <td>{entry.date}</td>
                <td>
                  <Badge tone="blue">System Admin</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        <p className="admin-audit-note">
          <Shield size={15} /> Log entries are append-only in this prototype view.
        </p>
      </Card>
    </>
  );
}

function AdminSettings({
  accountName,
  userId,
  onNotify,
}: {
  accountName: string;
  userId: string;
  onNotify: (message: string) => void;
}) {
  const sections = ["Profile", "Security", "Preferences", "eSignature"];
  const [activeSection, setActiveSection] = useState("Profile");
  return (
    <>
      <AdminPageHeading
        eyebrow="ADMIN PREFERENCES"
        title="Settings"
        subtitle="Manage your system administrator profile and workspace preferences."
      />
      <Card className="admin-settings-card">
        <Tabs items={sections} active={activeSection} onChange={setActiveSection} />
        {activeSection === "Profile" && (
          <div className="admin-settings-panel">
            <div className="admin-settings-profile">
              <Avatar name={accountName} size="lg" />
              <div>
                <h2>{accountName}</h2>
                <p>System Admin · {userId}</p>
              </div>
            </div>
            <Input label="Work email" value="admin@hear.demo" readOnly />
            <Input label="Department" value="IT" readOnly />
            <Button
              variant="secondary"
              onClick={() => onNotify("Profile settings saved in demo state.")}
            >
              Save profile
            </Button>
          </div>
        )}
        {activeSection === "Security" && (
          <div className="admin-settings-panel">
            <div className="admin-settings-info">
              <Shield size={19} />
              <div>
                <strong>Demo-only access</strong>
                <p>Authentication and security settings are not connected to a real service.</p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => onNotify("Security preferences saved in demo state.")}
            >
              Save security preferences
            </Button>
          </div>
        )}
        {activeSection === "Preferences" && (
          <div className="admin-settings-panel">
            <label className="admin-preference-row">
              <span>
                <strong>Email notifications</strong>
                <small>Receive a demo notification when an invitation needs attention.</small>
              </span>
              <input type="checkbox" defaultChecked />
            </label>
            <label className="admin-preference-row">
              <span>
                <strong>Weekly activity summary</strong>
                <small>Show a sample summary of recent system activity.</small>
              </span>
              <input type="checkbox" />
            </label>
            <Button
              variant="secondary"
              onClick={() => onNotify("Preferences saved in demo state.")}
            >
              Save preferences
            </Button>
          </div>
        )}
        {activeSection === "eSignature" && (
          <div className="admin-settings-panel">
            <div className="admin-settings-info">
              <FileSignature size={19} />
              <div>
                <strong>No eSignature configured</strong>
                <p>
                  Signature setup is represented for workflow review only; no legal signature is
                  captured.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => onNotify("eSignature setup is not connected in this prototype.")}
            >
              Set up eSignature
            </Button>
          </div>
        )}
      </Card>
    </>
  );
}
