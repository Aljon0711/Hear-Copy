import { useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Copy,
  Download,
  FileCheck2,
  FileSignature,
  FileText,
  Forward,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Megaphone,
  MessageSquareText,
  Plus,
  Printer,
  Search,
  Settings2,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SearchableSelect,
  Select,
  Toast,
} from "./design-system";

type HRStatus =
  | "In review"
  | "NTE Issued"
  | "Pending Approval"
  | "Awaiting response"
  | "Resolved"
  | "Needs attention";
type HRPage =
  | "Overview"
  | "Review reports"
  | "File a report"
  | "Track by code"
  | "Notices to me"
  | "Organization & Members"
  | "Analytics / Stats"
  | "Settings";
type HRPreviewRole = "HR" | "Employee" | "Approver" | "Admin";
type HRCase = {
  code: string;
  subject: string;
  category: string;
  subcategory: string;
  department: string;
  status: HRStatus;
  reporterName: string;
  accusedName: string;
  reportDate: string;
  updatedAt: string;
  incidentDate: string;
  location: string;
  personsInvolved: string;
  sourceOfKnowledge: string;
  description: string;
  approver: string;
  evidenceNames: string[];
  assignedHr: string;
  investigator: string;
  issuedAt?: string;
  dueAt?: string;
  conflictHrId?: string;
  rejectionRemarks?: string;
  forwardedTo?: string;
  handoffStatus?: "Awaiting acknowledgment" | "Acknowledged";
  finalSummary?: string;
};
type OrgMember = {
  userId: string;
  name: string;
  email: string;
  role: HRPreviewRole;
  department: string;
  position: string;
};
type ApproverAccount = {
  userId: string;
  name: string;
  email: string;
  number: number;
};
type HRChatMessage = {
  id: string;
  author: string;
  content: string;
  timestamp: string;
  outgoing: boolean;
};
type ReportDraft = Omit<
  HRCase,
  | "code"
  | "status"
  | "reportDate"
  | "updatedAt"
  | "assignedHr"
  | "investigator"
  | "issuedAt"
  | "dueAt"
  | "conflictHrId"
  | "rejectionRemarks"
  | "forwardedTo"
  | "handoffStatus"
  | "finalSummary"
>;

const DAY_MS = 24 * 60 * 60 * 1000;
const dateOffset = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();
const today = new Date().toISOString().slice(0, 10);
const sampleNteIssuedAt = dateOffset(-1);
const sampleNteDueAt = dateOffset(4);
const sampleLapsedIssuedAt = dateOffset(-8);
const sampleLapsedDueAt = dateOffset(-3);

const initialHRCases: HRCase[] = [
  {
    code: "WB-2026-0001",
    subject: "Expense report irregularities",
    category: "Fraud",
    subcategory: "Expense claims",
    department: "Sales",
    status: "NTE Issued",
    reporterName: "Ethan Cruz (Identity Confidential)",
    accusedName: "Leo Garcia",
    reportDate: "2026-11-25",
    updatedAt: sampleNteIssuedAt,
    incidentDate: "2026-11-21",
    location: "Northstar Studio office",
    personsInvolved: "Leo Garcia",
    sourceOfKnowledge: "Document or record",
    description:
      "I noticed inconsistencies in several expense reimbursements. I can provide the related receipts and approval records for review.",
    approver: "Approver #2 – Maria Santos (APR-002)",
    evidenceNames: ["expense-receipts.pdf"],
    assignedHr: "Alex Lee · HR-002",
    investigator: "Hannah Reyes · HR-001",
    issuedAt: sampleNteIssuedAt,
    dueAt: sampleNteDueAt,
  },
  {
    code: "WB-2026-0002",
    subject: "Workplace conduct concern",
    category: "Harassment",
    subcategory: "Verbal harassment",
    department: "Operations",
    status: "Pending Approval",
    reporterName: "Mia Santos (Identity Confidential)",
    accusedName: "Ethan Cruz",
    reportDate: "2026-11-24",
    updatedAt: dateOffset(-1),
    incidentDate: "2026-11-18",
    location: "Northstar Studio office",
    personsInvolved: "Ethan Cruz and two witnesses",
    sourceOfKnowledge: "Direct observation",
    description:
      "A team member raised a concern about repeated comments during a project meeting. The report is awaiting the next review step.",
    approver: "Approver #1 – Paula Lim (APR-001)",
    evidenceNames: [],
    assignedHr: "Hannah Reyes · HR-001",
    investigator: "Alex Lee · HR-002",
    rejectionRemarks:
      "Please clarify the incident timeline and include a clear response deadline before resubmitting the notice.",
  },
  {
    code: "WB-2026-0003",
    subject: "Restricted case assignment",
    category: "Conduct",
    subcategory: "Policy violation",
    department: "People",
    status: "In review",
    reporterName: "Hannah Reyes (Identity Confidential)",
    accusedName: "A named employee",
    reportDate: "2026-11-23",
    updatedAt: dateOffset(-2),
    incidentDate: "2026-11-20",
    location: "Northstar Studio",
    personsInvolved: "Confidential",
    sourceOfKnowledge: "Reported to HR",
    description: "This mock record demonstrates the conflict-of-interest guardrail.",
    approver: "Approver #2 – Maria Santos (APR-002)",
    evidenceNames: [],
    assignedHr: "Alex Lee · HR-002",
    investigator: "Alex Lee · HR-002",
    conflictHrId: "HR-001",
  },
  {
    code: "WB-2026-0004",
    subject: "Missed response deadline",
    category: "Safety",
    subcategory: "Workplace hazard",
    department: "Facilities",
    status: "Awaiting response",
    reporterName: "Jordan Davis (Identity Confidential)",
    accusedName: "A named employee",
    reportDate: "2026-11-18",
    updatedAt: sampleLapsedIssuedAt,
    incidentDate: "2026-11-12",
    location: "Northstar Studio warehouse",
    personsInvolved: "Confidential",
    sourceOfKnowledge: "Direct observation",
    description: "A sample NTE case whose five-day explanation window has elapsed.",
    approver: "Approver #2 – Maria Santos (APR-002)",
    evidenceNames: [],
    assignedHr: "Hannah Reyes · HR-001",
    investigator: "Alex Lee · HR-002",
    issuedAt: sampleLapsedIssuedAt,
    dueAt: sampleLapsedDueAt,
  },
  {
    code: "WB-2026-0005",
    subject: "Procurement documentation review",
    category: "Compliance",
    subcategory: "Procurement",
    department: "Finance",
    status: "Resolved",
    reporterName: "Morgan Kim (Identity Confidential)",
    accusedName: "A named employee",
    reportDate: "2026-11-15",
    updatedAt: dateOffset(-5),
    incidentDate: "2026-11-10",
    location: "Online",
    personsInvolved: "Confidential",
    sourceOfKnowledge: "Document or record",
    description: "A closed sample case for analytics and filtering demonstrations.",
    approver: "Approver #1 – Paula Lim (APR-001)",
    evidenceNames: ["purchase-order.pdf"],
    assignedHr: "Alex Lee · HR-002",
    investigator: "Hannah Reyes · HR-001",
    finalSummary: "Documentation was reviewed and the concern was resolved.",
  },
  {
    code: "WB-2026-0006",
    subject: "Retaliation concern",
    category: "Harassment",
    subcategory: "Retaliation",
    department: "Sales",
    status: "In review",
    reporterName: "Sam Rivera (Identity Confidential)",
    accusedName: "A named employee",
    reportDate: "2026-11-09",
    updatedAt: dateOffset(-7),
    incidentDate: "2026-11-07",
    location: "Northstar Studio office",
    personsInvolved: "Confidential",
    sourceOfKnowledge: "Reported to HR",
    description: "A sample report currently being reviewed by an authorized HR officer.",
    approver: "Approver #2 – Maria Santos (APR-002)",
    evidenceNames: [],
    assignedHr: "Hannah Reyes · HR-001",
    investigator: "Alex Lee · HR-002",
  },
  {
    code: "WB-2026-0007",
    subject: "Workplace equipment follow-up",
    category: "Safety",
    subcategory: "Unsafe behavior",
    department: "Facilities",
    status: "Needs attention",
    reporterName: "Taylor Chen (Identity Confidential)",
    accusedName: "A named employee",
    reportDate: "2026-11-02",
    updatedAt: dateOffset(-12),
    incidentDate: "2026-10-30",
    location: "Northstar Studio",
    personsInvolved: "Confidential",
    sourceOfKnowledge: "Direct observation",
    description: "A sample record requiring an HR follow-up.",
    approver: "Approver #1 – Paula Lim (APR-001)",
    evidenceNames: [],
    assignedHr: "Hannah Reyes · HR-001",
    investigator: "Alex Lee · HR-002",
  },
];

const hrDirectory = [
  { userId: "EMP-001", name: "Ethan Cruz", role: "Employee", department: "Sales" },
  { userId: "EMP-003", name: "Leo Garcia", role: "Employee", department: "Operations" },
  { userId: "EMP-002", name: "Mia Santos", role: "Employee", department: "Finance" },
  { userId: "HR-001", name: "Hannah Reyes", role: "HR", department: "People" },
  { userId: "HR-002", name: "Alex Lee", role: "HR", department: "People" },
  { userId: "APR-002", name: "Maria Santos", role: "Approver", department: "Legal" },
  { userId: "APR-001", name: "Paula Lim", role: "Approver", department: "Legal" },
  { userId: "ADM-001", name: "Alex Admin", role: "Admin", department: "IT" },
];

const initialMembers: OrgMember[] = [
  {
    userId: "HR-001",
    name: "Hannah Reyes",
    email: "hr@hear.demo",
    role: "HR",
    department: "People",
    position: "HR Administrator",
  },
  {
    userId: "HR-002",
    name: "Alex Lee",
    email: "alex@hear.demo",
    role: "HR",
    department: "People",
    position: "Investigator",
  },
  {
    userId: "EMP-001",
    name: "Ethan Cruz",
    email: "ethan@hear.demo",
    role: "Employee",
    department: "Sales",
    position: "Sales Associate",
  },
  {
    userId: "EMP-003",
    name: "Leo Garcia",
    email: "leo@hear.demo",
    role: "Employee",
    department: "Operations",
    position: "Operations Associate",
  },
  {
    userId: "APR-002",
    name: "Maria Santos",
    email: "maria@northstar.demo",
    role: "Approver",
    department: "Legal",
    position: "Approver",
  },
  {
    userId: "APR-001",
    name: "Paula Lim",
    email: "approver@hear.demo",
    role: "Approver",
    department: "Legal",
    position: "Approver",
  },
];

const initialApprovers: ApproverAccount[] = [
  { userId: "APR-001", name: "Paula Lim", email: "approver@hear.demo", number: 1 },
  { userId: "APR-002", name: "Maria Santos", email: "maria@northstar.demo", number: 2 },
];
const initialPositions = [
  "HR Administrator",
  "Investigator",
  "People Partner",
  "Sales Associate",
  "Operations Associate",
];
const reportCategories = ["Fraud", "Harassment", "Discrimination", "Safety", "Conduct", "Other"];
const subcategoryOptions: Record<string, string[]> = {
  Fraud: ["Expense claims", "Procurement", "Financial records", "Other"],
  Harassment: ["Verbal harassment", "Written harassment", "Retaliation", "Other"],
  Discrimination: ["Unequal treatment", "Retaliation", "Other"],
  Safety: ["Workplace hazard", "Unsafe behavior", "Other"],
  Conduct: ["Policy violation", "Unprofessional conduct", "Other"],
  Other: ["Other"],
};
const departmentOptions = [
  "Sales",
  "Operations",
  "Finance",
  "People",
  "Legal",
  "Facilities",
  "IT",
  "Other",
];
const knowledgeOptions = ["Direct observation", "Reported to me", "Document or record", "Other"];
const hrOfficerOptions = ["Hannah Reyes · HR-001", "Alex Lee · HR-002"];
const caseParticipantOptions = [
  "Leo Garcia · Employee",
  "Ethan Cruz · Employee",
  "Mia Santos · Employee",
  "Maria Santos · Approver #2",
  "Paula Lim · Approver #1",
  "Alex Lee · HR-002",
  "Hannah Reyes · HR-001",
];
const hrNavItems: { label: HRPage; icon: typeof LayoutDashboard }[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Review reports", icon: FileCheck2 },
  { label: "File a report", icon: Plus },
  { label: "Track by code", icon: Search },
  { label: "Notices to me", icon: FileSignature },
  { label: "Organization & Members", icon: Building2 },
  { label: "Analytics / Stats", icon: Activity },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function getDaysRemaining(dueAt: string) {
  return Math.ceil((new Date(dueAt).getTime() - Date.now()) / DAY_MS);
}

function isSlaLapsed(item: HRCase) {
  return Boolean(item.dueAt && getDaysRemaining(item.dueAt) <= 0);
}

function getSlaText(dueAt: string) {
  const days = getDaysRemaining(dueAt);
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} left to explain`;
  if (days === 0) return "Due today";
  return `SLA Lapsed · ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} overdue`;
}

function hrStatusTone(status: HRStatus): "blue" | "green" | "amber" | "neutral" {
  if (status === "Resolved") return "green";
  if (status === "NTE Issued" || status === "Pending Approval" || status === "Needs attention") {
    return "amber";
  }
  if (status === "Awaiting response") return "neutral";
  return "blue";
}

function HRStatusBadge({ status }: { status: HRStatus }) {
  return (
    <Badge tone={hrStatusTone(status)}>
      <span className="status-dot" />
      {status}
    </Badge>
  );
}

function HRSLABadge({ dueAt }: { dueAt: string }) {
  return (
    <span className={`hr-sla-pill ${getDaysRemaining(dueAt) <= 0 ? "hr-sla-lapsed" : ""}`}>
      <Clock3 size={13} />
      {getSlaText(dueAt)}
    </span>
  );
}

export function HRWorkspace({
  accountName,
  onRoleChange,
  onExit,
}: {
  accountName: string;
  onRoleChange: (role: HRPreviewRole) => void;
  onExit: () => void;
}) {
  const [activePage, setActivePage] = useState<HRPage>("Overview");
  const [cases, setCases] = useState(initialHRCases);
  const [selectedCase, setSelectedCase] = useState<HRCase | null>(null);
  const [members, setMembers] = useState(initialMembers);
  const [approvers, setApprovers] = useState(initialApprovers);
  const [positions, setPositions] = useState(initialPositions);
  const [membersTab, setMembersTab] = useState("Members");
  const [settingsTab, setSettingsTab] = useState("Profile");
  const [reference, setReference] = useState<"Code of Conduct" | "Sanction Table" | null>(null);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const hrId = accountName === "Alex Lee" ? "HR-002" : "HR-001";
  const isPendingAction = (item: HRCase) =>
    item.status === "Pending Approval" ||
    item.status === "Needs attention" ||
    ((item.status === "NTE Issued" || item.status === "Awaiting response") &&
      item.dueAt !== undefined &&
      !isSlaLapsed(item));
  const pendingCount = cases.filter(isPendingAction).length;

  const notify = (message: string) => setToast(message);
  const updateCase = (updated: HRCase) => {
    setCases((current) => current.map((item) => (item.code === updated.code ? updated : item)));
    setSelectedCase(updated);
  };
  const copyCode = async (code: string) => {
    if (!navigator.clipboard?.writeText) {
      notify(`Clipboard is unavailable. Case code: ${code}`);
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      notify(`Case code ${code} copied.`);
    } catch {
      notify(`Could not copy the case code. Select and copy ${code} manually.`);
    }
  };
  const openCase = (item: HRCase) => {
    if (item.conflictHrId === hrId) {
      notify("Assigned to another authorized HR officer.");
      return;
    }
    setSelectedCase(item);
  };
  const onSubmitReport = (draft: ReportDraft) => {
    const highestNumber = cases.reduce((highest, item) => {
      const number = Number(item.code.slice(-4));
      return Number.isFinite(number) ? Math.max(highest, number) : highest;
    }, 0);
    const code = `WB-2026-${String(highestNumber + 1).padStart(4, "0")}`;
    const created: HRCase = {
      ...draft,
      code,
      status: "In review",
      reportDate: today,
      updatedAt: new Date().toISOString(),
      assignedHr: `${accountName} · ${hrId}`,
      investigator: `${accountName} · ${hrId}`,
    };
    setCases((current) => [created, ...current]);
    setActivePage("Review reports");
    notify(`Mock report ${code} created in this prototype.`);
  };

  const showNotifications = () => setNotificationsOpen((open) => !open);
  const navTo = (page: HRPage) => {
    setActivePage(page);
    setMobileMenu(false);
    setNotificationsOpen(false);
  };

  return (
    <div className="employee-shell hr-workspace-shell">
      <header className="employee-header hr-header">
        <button className="employee-brand" onClick={onExit} aria-label="Return to Hear homepage">
          <span className="employee-brand-mark">
            <Megaphone size={19} strokeWidth={2.2} />
          </span>
          <span>
            Hear<span>.</span>
          </span>
        </button>
        <div className="employee-header-actions hr-header-actions">
          <div className="employee-notification-wrap hr-notification-wrap">
            <button
              className="employee-icon-button"
              type="button"
              aria-label={`Notifications${pendingCount ? `, ${pendingCount} pending` : ""}`}
              aria-expanded={notificationsOpen}
              onClick={showNotifications}
            >
              <Bell size={19} />
              {pendingCount > 0 && (
                <span className="employee-notification-dot hr-notification-badge">
                  {pendingCount}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <div className="hr-notification-panel" role="region" aria-label="Pending HR actions">
                <strong>Pending actions</strong>
                {cases.filter(isPendingAction).length ? (
                  cases
                    .filter(isPendingAction)
                    .slice(0, 4)
                    .map((item) => (
                      <button
                        type="button"
                        key={item.code}
                        onClick={() => {
                          setNotificationsOpen(false);
                          openCase(item);
                        }}
                      >
                        <span>{item.code}</span>
                        <small>{item.status}</small>
                      </button>
                    ))
                ) : (
                  <small className="hr-notification-clear">You’re all caught up.</small>
                )}
              </div>
            )}
          </div>
          <span className="employee-role-pill hr-role-pill">HR</span>
          <span className="employee-user-id hr-user-id">{hrId}</span>
          <label className="role-picker hr-role-picker">
            <span className="sr-only">Preview role</span>
            <select
              value="HR"
              onChange={(event) => onRoleChange(event.target.value as HRPreviewRole)}
            >
              {(["HR", "Employee", "Approver", "Admin"] as HRPreviewRole[]).map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            className="employee-account-switch"
            type="button"
            onClick={() => onRoleChange("Employee")}
            aria-label="Switch demo account"
            title="Switch demo account"
          >
            <Avatar name={accountName} size="sm" />
            <ChevronDown size={14} />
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
          aria-label="Open HR navigation"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={20} />
        </button>
      </header>

      <div className="employee-layout">
        <aside
          className={`employee-sidebar hr-sidebar ${mobileMenu ? "employee-sidebar-open" : ""}`}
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
          <p className="employee-nav-caption">WORKSPACE</p>
          <nav className="employee-nav hr-main-nav" aria-label="HR workspace">
            {hrNavItems.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                className={`employee-nav-item ${activePage === label ? "employee-nav-active" : ""}`}
                aria-current={activePage === label ? "page" : undefined}
                onClick={() => navTo(label)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span>{label}</span>
                {label === "Review reports" && (
                  <span className="employee-nav-count">{pendingCount}</span>
                )}
              </button>
            ))}
          </nav>
          <p className="employee-nav-caption employee-reference-caption">REFERENCE</p>
          <nav className="employee-nav" aria-label="Reference links">
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setReference("Code of Conduct")}
            >
              <FileText size={18} strokeWidth={1.85} />
              <span>Code of Conduct</span>
            </button>
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setReference("Sanction Table")}
            >
              <ShieldCheck size={18} strokeWidth={1.85} />
              <span>Sanction Table</span>
            </button>
          </nav>
          <div className="employee-sidebar-footer">
            <button
              className={`employee-nav-item ${activePage === "Settings" ? "employee-nav-active" : ""}`}
              type="button"
              aria-current={activePage === "Settings" ? "page" : undefined}
              onClick={() => navTo("Settings")}
            >
              <Settings2 size={18} strokeWidth={1.85} />
              <span>Settings</span>
            </button>
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => notify("Help center is a demo placeholder.")}
            >
              <CircleHelp size={18} strokeWidth={1.85} />
              <span>Help & support</span>
            </button>
            <div className="employee-sidebar-profile">
              <Avatar name={accountName} size="sm" />
              <span>
                <strong>{accountName}</strong>
                <small>HR · Demo workspace</small>
              </span>
              <span className="employee-profile-id">{hrId}</span>
            </div>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="employee-mobile-backdrop"
            type="button"
            aria-label="Close HR navigation"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <main className="employee-main">
          <div className="employee-page-content hr-page-content">
            {activePage === "Overview" && (
              <HROverview
                cases={cases}
                hrId={hrId}
                onNavigate={navTo}
                onOpenCase={openCase}
                onCopyCode={copyCode}
                accountName={accountName}
              />
            )}
            {activePage === "Review reports" && (
              <HRReviewReports
                cases={cases}
                hrId={hrId}
                onOpenCase={openCase}
                onCopyCode={copyCode}
              />
            )}
            {activePage === "File a report" && (
              <HRReportForm
                accountName={accountName}
                hrId={hrId}
                approvers={approvers}
                onSubmit={onSubmitReport}
              />
            )}
            {activePage === "Track by code" && (
              <HRTrackView cases={cases} hrId={hrId} onOpenCase={openCase} onCopyCode={copyCode} />
            )}
            {activePage === "Notices to me" && (
              <HRNotices cases={cases} hrId={hrId} onOpenCase={openCase} onNotify={notify} />
            )}
            {activePage === "Organization & Members" && (
              <HROrganization
                members={members}
                setMembers={setMembers}
                approvers={approvers}
                setApprovers={setApprovers}
                positions={positions}
                setPositions={setPositions}
                activeTab={membersTab}
                setActiveTab={setMembersTab}
                onNotify={notify}
              />
            )}
            {activePage === "Analytics / Stats" && <HRAnalytics cases={cases} onNotify={notify} />}
            {activePage === "Settings" && (
              <HRSettings
                accountName={accountName}
                hrId={hrId}
                activeTab={settingsTab}
                setActiveTab={setSettingsTab}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>
      {selectedCase && (
        <HRCaseWorkspace
          item={selectedCase}
          hrId={hrId}
          onClose={() => setSelectedCase(null)}
          onUpdate={updateCase}
          onNotify={notify}
        />
      )}
      {reference && (
        <Modal title={reference} onClose={() => setReference(null)}>
          <div className="hr-reference-content">
            <ShieldCheck size={25} />
            <p>
              This prototype reference link is ready for an organization-specific{" "}
              {reference.toLowerCase()}
              document. No official policy document is connected.
            </p>
            <Button variant="secondary" onClick={() => setReference(null)}>
              Close
            </Button>
          </div>
        </Modal>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

function HRPageHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="welcome-row hr-welcome-row">
      <div>
        <div className="eyebrow">
          <span className="eyebrow-dot" /> {eyebrow}
        </div>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function HROverview({
  cases,
  hrId,
  onNavigate,
  onOpenCase,
  onCopyCode,
  accountName,
}: {
  cases: HRCase[];
  hrId: string;
  onNavigate: (page: HRPage) => void;
  onOpenCase: (item: HRCase) => void;
  onCopyCode: (code: string) => void;
  accountName: string;
}) {
  const openCount = cases.filter((item) => item.status !== "Resolved").length;
  const awaitingCount = cases.filter(
    (item) => item.status === "NTE Issued" || item.status === "Awaiting response",
  ).length;
  const closedCount = cases.filter((item) => item.status === "Resolved").length;
  const recentCases = cases.slice(0, 4);

  return (
    <>
      <HRPageHeading
        eyebrow="HR WORKSPACE"
        title={`Good morning, ${accountName.split(/\s+/)[0]}`}
        subtitle="Review reports, coordinate case work, and follow up on pending actions."
        action={
          <Button onClick={() => onNavigate("File a report")}>
            <Plus size={16} /> File a report
          </Button>
        }
      />
      <div className="stats-grid hr-stats-grid">
        <StatTile label="Open cases" value={openCount} icon={<FileText size={18} />} />
        <StatTile
          label="Awaiting explanation"
          value={awaitingCount}
          icon={<Clock3 size={18} />}
          tone="warm"
        />
        <StatTile
          label="Closed"
          value={closedCount}
          icon={<CheckCircle2 size={18} />}
          tone="green"
        />
      </div>
      <div className="content-grid hr-content-grid">
        <Card className="reports-card hr-reports-card">
          <div className="section-heading">
            <div>
              <h2>Reports for review</h2>
              <p>Reporter identity is confidential outside authorized HR review.</p>
            </div>
            <button
              className="text-button"
              type="button"
              onClick={() => onNavigate("Review reports")}
            >
              Review all <ArrowRight size={15} />
            </button>
          </div>
          <HRCaseRows
            cases={recentCases}
            hrId={hrId}
            onOpenCase={onOpenCase}
            onCopyCode={onCopyCode}
          />
        </Card>
        <Card className="activity-card hr-activity-card">
          <div className="section-heading activity-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Latest updates in your workspace</p>
            </div>
          </div>
          {cases.slice(0, 4).map((item) => (
            <button
              type="button"
              className="hr-activity-row"
              key={item.code}
              onClick={() => {
                if (item.conflictHrId !== hrId) onOpenCase(item);
              }}
            >
              <span className="hr-activity-icon">
                <Activity size={15} />
              </span>
              <span>
                <strong>
                  {item.status === "NTE Issued" ? "Notice to Explain issued" : item.status}
                </strong>
                <small>
                  {item.code} · {formatDate(item.reportDate)}
                </small>
              </span>
            </button>
          ))}
          <div className="hr-privacy-note">
            <ShieldCheck size={16} />
            <span>Reporter identity stays within authorized HR review.</span>
          </div>
        </Card>
      </div>
    </>
  );
}

function StatTile({
  label,
  value,
  icon,
  tone = "blue",
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone?: "blue" | "warm" | "green";
}) {
  return (
    <Card className="stat-card hr-stat-card">
      <div className={`stat-icon stat-icon-${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-bottom">
        <strong>{value}</strong>
        <span className="stat-trend">Across the organization</span>
      </div>
    </Card>
  );
}

function HRCaseRows({
  cases,
  hrId,
  onOpenCase,
  onCopyCode,
}: {
  cases: HRCase[];
  hrId: string;
  onOpenCase: (item: HRCase) => void;
  onCopyCode: (code: string) => void;
}) {
  if (!cases.length) {
    return (
      <EmptyState title="No reports found">
        Adjust your filters or check back when a report is submitted.
      </EmptyState>
    );
  }

  return (
    <div className="hr-case-list">
      {cases.map((item) => {
        const conflict = item.conflictHrId === hrId;
        return (
          <article
            className={`hr-case-row ${conflict ? "hr-case-row-locked" : ""}`}
            key={item.code}
          >
            <div className="hr-case-row-main">
              <strong>
                {item.code} · {conflict ? "Confidential assignment" : item.subject}
              </strong>
              <span>
                {conflict
                  ? "Assigned to another authorized HR officer"
                  : `Reporter: ${item.reporterName} → Accused: ${item.accusedName}`}
              </span>
              {!conflict && (
                <small>
                  {item.category} · {item.department} · {formatDate(item.reportDate)}
                </small>
              )}
            </div>
            {conflict ? (
              <span className="hr-conflict-lock">
                <LockKeyhole size={15} /> Assigned elsewhere
              </span>
            ) : (
              <div className="hr-case-row-actions">
                <HRStatusBadge status={item.status} />
                {item.dueAt &&
                  (item.status === "NTE Issued" || item.status === "Awaiting response") && (
                    <HRSLABadge dueAt={item.dueAt} />
                  )}
                <button
                  type="button"
                  className="hr-copy-code"
                  aria-label={`Copy case code ${item.code}`}
                  onClick={() => onCopyCode(item.code)}
                >
                  <Copy size={15} />
                </button>
                <Button variant="secondary" size="sm" onClick={() => onOpenCase(item)}>
                  View
                </Button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function HRReviewReports({
  cases,
  hrId,
  onOpenCase,
  onCopyCode,
}: {
  cases: HRCase[];
  hrId: string;
  onOpenCase: (item: HRCase) => void;
  onCopyCode: (code: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [department, setDepartment] = useState("All departments");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("Newest first");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const categoryFilters = [...new Set(cases.map((item) => item.category))];
  const departmentFilters = [...new Set(cases.map((item) => item.department))];
  const filteredCases = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return cases
      .filter((item) => {
        const conflict = item.conflictHrId === hrId;
        const searchText = conflict
          ? item.code
          : `${item.code} ${item.subject} ${item.category} ${item.department} ${item.status} ${item.reporterName} ${item.accusedName}`;
        return (
          (!normalizedQuery || searchText.toLowerCase().includes(normalizedQuery)) &&
          (status === "All statuses" || item.status === status) &&
          (category === "All categories" || item.category === category) &&
          (department === "All departments" || item.department === department) &&
          (!fromDate || item.reportDate >= fromDate) &&
          (!toDate || item.reportDate <= toDate)
        );
      })
      .sort((left, right) =>
        sort === "Newest first"
          ? right.reportDate.localeCompare(left.reportDate)
          : left.reportDate.localeCompare(right.reportDate),
      );
  }, [cases, category, department, fromDate, hrId, query, sort, status, toDate]);
  const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const pageCases = filteredCases.slice((page - 1) * pageSize, page * pageSize);
  const updateFilter = (callback: () => void) => {
    callback();
    setPage(1);
  };

  return (
    <>
      <HRPageHeading
        eyebrow="CASE MANAGEMENT"
        title="Reports for review"
        subtitle="Filter and prioritize reports routed to your HR workspace."
      />
      <Card className="hr-review-card">
        <div className="hr-review-controls">
          <label className="search-field hr-review-search">
            <Search size={16} />
            <span className="sr-only">Search reports</span>
            <input
              value={query}
              onChange={(event) => updateFilter(() => setQuery(event.target.value))}
              placeholder="Search reports or case codes"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => updateFilter(() => setQuery(""))}
              >
                <X size={14} />
              </button>
            )}
          </label>
          <Select
            label="Status"
            options={["All statuses", ...new Set(cases.map((item) => item.status))]}
            value={status}
            onChange={(event) => updateFilter(() => setStatus(event.target.value))}
          />
          <Select
            label="Category"
            options={["All categories", ...categoryFilters]}
            value={category}
            onChange={(event) => updateFilter(() => setCategory(event.target.value))}
          />
          <Select
            label="Department"
            options={["All departments", ...departmentFilters]}
            value={department}
            onChange={(event) => updateFilter(() => setDepartment(event.target.value))}
          />
          <label className="field">
            <span className="field-label">From date</span>
            <input
              className="input"
              type="date"
              value={fromDate}
              onChange={(event) => updateFilter(() => setFromDate(event.target.value))}
            />
          </label>
          <label className="field">
            <span className="field-label">To date</span>
            <input
              className="input"
              type="date"
              value={toDate}
              onChange={(event) => updateFilter(() => setToDate(event.target.value))}
            />
          </label>
          <Select
            label="Sort"
            options={["Newest first", "Oldest first"]}
            value={sort}
            onChange={(event) => updateFilter(() => setSort(event.target.value))}
          />
        </div>
        <div className="hr-review-summary">
          <span>
            {filteredCases.length} report{filteredCases.length === 1 ? "" : "s"} found
          </span>
          <span>Reporter identities are confidential.</span>
        </div>
        <HRCaseRows cases={pageCases} hrId={hrId} onOpenCase={onOpenCase} onCopyCode={onCopyCode} />
        <div className="hr-pagination">
          <span>
            Page {page} of {totalPages}
          </span>
          <div>
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

function HRTrackView({
  cases,
  hrId,
  onOpenCase,
  onCopyCode,
}: {
  cases: HRCase[];
  hrId: string;
  onOpenCase: (item: HRCase) => void;
  onCopyCode: (code: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [sort, setSort] = useState("Newest first");
  const options = cases.map((item) => `${item.code} · ${item.category}`);
  const visibleCases = cases
    .filter((item) => {
      const conflict = item.conflictHrId === hrId;
      const caseQuery = query.split(" · ")[0]?.trim().toLowerCase() ?? "";
      return (
        (!caseQuery ||
          (conflict
            ? item.code.toLowerCase()
            : `${item.code} ${item.category} ${item.subject}`.toLowerCase()
          ).includes(caseQuery)) &&
        (status === "All statuses" || item.status === status)
      );
    })
    .sort((left, right) =>
      sort === "Newest first"
        ? right.reportDate.localeCompare(left.reportDate)
        : left.reportDate.localeCompare(right.reportDate),
    );

  return (
    <>
      <HRPageHeading
        eyebrow="CASE LOOKUP"
        title="Track by code"
        subtitle="Search and open reports available to your authorized HR account."
      />
      <Card className="hr-track-card">
        <div className="hr-track-controls">
          <SearchableSelect
            label="Search or select a case"
            options={options}
            placeholder="e.g. WB-2026-0001"
            value={query}
            onChange={setQuery}
          />
          <Select
            label="Status"
            options={["All statuses", ...new Set(cases.map((item) => item.status))]}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          />
          <Select
            label="Sort"
            options={["Newest first", "Oldest first"]}
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          />
        </div>
        <div className="hr-review-summary">
          <span>
            {visibleCases.length} report{visibleCases.length === 1 ? "" : "s"} available
          </span>
          <span>
            <ShieldCheck size={15} /> HR access
          </span>
        </div>
        <HRCaseRows
          cases={visibleCases}
          hrId={hrId}
          onOpenCase={onOpenCase}
          onCopyCode={onCopyCode}
        />
      </Card>
    </>
  );
}

function HRNotices({
  cases,
  hrId,
  onOpenCase,
  onNotify,
}: {
  cases: HRCase[];
  hrId: string;
  onOpenCase: (item: HRCase) => void;
  onNotify: (message: string) => void;
}) {
  const notices = cases.filter(
    (item) =>
      item.conflictHrId !== hrId &&
      (item.status === "NTE Issued" ||
        item.status === "Awaiting response" ||
        item.status === "Resolved"),
  );
  return (
    <>
      <HRPageHeading
        eyebrow="WORKPLACE NOTICES"
        title="Notices to me"
        subtitle="Review notices, response deadlines, and case outcomes."
      />
      <Card className="hr-notice-list">
        {notices.length ? (
          notices.map((item) => (
            <article className="hr-notice-row" key={item.code}>
              <span className="hr-notice-icon">
                <FileSignature size={19} />
              </span>
              <div>
                <strong>
                  {item.status === "Resolved" ? "Notice of Decision" : "Notice to Explain"}
                </strong>
                <span>
                  {item.code} · {item.category} · {item.department}
                </span>
                {item.dueAt && item.status !== "Resolved" && <HRSLABadge dueAt={item.dueAt} />}
              </div>
              <Button variant="secondary" size="sm" onClick={() => onOpenCase(item)}>
                View case
              </Button>
              <button
                type="button"
                className="hr-copy-code"
                onClick={() => onNotify(`Notice ${item.code} is a demo document.`)}
                aria-label={`Open notice ${item.code}`}
              >
                <ArrowRight size={15} />
              </button>
            </article>
          ))
        ) : (
          <EmptyState title="No notices yet">
            Notices from your HR cases will appear here.
          </EmptyState>
        )}
      </Card>
    </>
  );
}

function HRReportForm({
  accountName,
  hrId,
  approvers,
  onSubmit,
}: {
  accountName: string;
  hrId: string;
  approvers: ApproverAccount[];
  onSubmit: (draft: ReportDraft) => void;
}) {
  const [person, setPerson] = useState("");
  const [category, setCategory] = useState("Fraud");
  const [subcategory, setSubcategory] = useState("Expense claims");
  const [categoryOther, setCategoryOther] = useState("");
  const [subcategoryOther, setSubcategoryOther] = useState("");
  const [department, setDepartment] = useState("People");
  const [departmentOther, setDepartmentOther] = useState("");
  const [approver, setApprover] = useState("");
  const [incidentStart, setIncidentStart] = useState("");
  const [incidentEnd, setIncidentEnd] = useState("");
  const [isDateRange, setIsDateRange] = useState(false);
  const [location, setLocation] = useState("");
  const [personsInvolved, setPersonsInvolved] = useState("");
  const [source, setSource] = useState("");
  const [sourceOther, setSourceOther] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceNames, setEvidenceNames] = useState<string[]>([]);
  const [error, setError] = useState("");
  const peopleOptions = hrDirectory
    .filter((item) => item.userId !== hrId)
    .map((item) => `${item.name} — ${item.userId} · ${item.role}`);
  const approverOptions = approvers.map(
    (item) => `Approver #${item.number} – ${item.name} (${item.userId})`,
  );
  const selectedPerson = hrDirectory.find(
    (item) => `${item.name} — ${item.userId} · ${item.role}` === person,
  );
  const categoryValue = category === "Other" ? categoryOther.trim() : category;
  const subcategoryValue = subcategory === "Other" ? subcategoryOther.trim() : subcategory;
  const departmentValue = department === "Other" ? departmentOther.trim() : department;
  const sourceValue = source === "Other" ? sourceOther.trim() : source;
  const dateIsValid =
    Boolean(incidentStart) &&
    incidentStart <= today &&
    (!isDateRange ||
      (Boolean(incidentEnd) && incidentEnd >= incidentStart && incidentEnd <= today));
  const isValid = Boolean(
    selectedPerson &&
    approverOptions.includes(approver) &&
    categoryValue &&
    subcategoryValue &&
    departmentValue &&
    dateIsValid &&
    location.trim() &&
    personsInvolved.trim() &&
    sourceValue &&
    description.trim().length >= 10,
  );
  const handleEvidence = (event: ChangeEvent<HTMLInputElement>) => {
    setEvidenceNames(Array.from(event.target.files ?? []).map((file) => file.name));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValid || !selectedPerson) {
      setError("Complete the required fields and use valid incident dates.");
      return;
    }
    onSubmit({
      subject: `${categoryValue} concern`,
      category: categoryValue,
      subcategory: subcategoryValue,
      department: departmentValue,
      reporterName: `${accountName} (Identity Confidential)`,
      accusedName: selectedPerson.name,
      incidentDate: isDateRange ? `${incidentStart} – ${incidentEnd}` : incidentStart,
      location: location.trim(),
      personsInvolved: personsInvolved.trim(),
      sourceOfKnowledge: sourceValue,
      description: description.trim(),
      approver,
      evidenceNames,
    });
  };

  return (
    <>
      <HRPageHeading
        eyebrow="NEW CONFIDENTIAL REPORT"
        title="File a report"
        subtitle="Share a concern with the required details for HR review."
      />
      <Card className="hr-report-card">
        <div className="hr-confidential-banner">
          <ShieldCheck size={19} />
          <span>
            Your identity is recorded for authorized HR review and kept confidential from the
            accused.
          </span>
        </div>
        <form className="hr-report-form" onSubmit={submit}>
          <div className="hr-report-grid">
            <SearchableSelect
              label="Who are you reporting?"
              options={peopleOptions}
              placeholder="Search name, user ID, or role"
              value={person}
              onChange={setPerson}
            />
            <SearchableSelect
              label="Approver"
              options={approverOptions}
              placeholder="Search approver number or name"
              value={approver}
              onChange={setApprover}
            />
            <SearchableSelect
              label="Category"
              options={reportCategories}
              placeholder="Search categories"
              value={category}
              onChange={(value) => {
                setCategory(value);
                setSubcategory(subcategoryOptions[value]?.[0] ?? "");
                setCategoryOther("");
                setSubcategoryOther("");
              }}
            />
            <SearchableSelect
              label="Subcategory"
              options={subcategoryOptions[category] ?? []}
              placeholder="Search subcategories"
              value={subcategory}
              onChange={setSubcategory}
            />
            {category === "Other" && (
              <Input
                label="Specify category"
                value={categoryOther}
                onChange={(event) => setCategoryOther(event.target.value)}
              />
            )}
            {subcategory === "Other" && (
              <Input
                label="Specify subcategory"
                value={subcategoryOther}
                onChange={(event) => setSubcategoryOther(event.target.value)}
              />
            )}
            <SearchableSelect
              label="Department"
              options={departmentOptions}
              placeholder="Search departments"
              value={department}
              onChange={setDepartment}
            />
            {department === "Other" && (
              <Input
                label="Specify department"
                value={departmentOther}
                onChange={(event) => setDepartmentOther(event.target.value)}
              />
            )}
            <div className="hr-date-range-field">
              <label className="field">
                <span className="field-label">Incident date</span>
                <input
                  className="input"
                  type="date"
                  max={today}
                  value={incidentStart}
                  onChange={(event) => setIncidentStart(event.target.value)}
                  required
                />
              </label>
              {isDateRange && (
                <label className="field">
                  <span className="field-label">End date</span>
                  <input
                    className="input"
                    type="date"
                    min={incidentStart || undefined}
                    max={today}
                    value={incidentEnd}
                    onChange={(event) => setIncidentEnd(event.target.value)}
                    required
                  />
                </label>
              )}
              <label className="hr-check-row">
                <input
                  type="checkbox"
                  checked={isDateRange}
                  onChange={(event) => setIsDateRange(event.target.checked)}
                />
                <span>This incident occurred over a date range</span>
              </label>
            </div>
            <Input
              label="Incident location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Office, site, or online channel"
              required
            />
            <Input
              label="Persons involved"
              value={personsInvolved}
              onChange={(event) => setPersonsInvolved(event.target.value)}
              placeholder="Names or roles, if known"
              required
            />
            <div className="hr-source-field">
              <SearchableSelect
                label="Source of knowledge"
                options={knowledgeOptions}
                placeholder="Search how you learned about this"
                value={source}
                onChange={setSource}
              />
              {source === "Other" && (
                <Input
                  label="Specify source"
                  value={sourceOther}
                  onChange={(event) => setSourceOther(event.target.value)}
                />
              )}
            </div>
          </div>
          <label className="field hr-description-field">
            <span className="field-label">What happened?</span>
            <textarea
              className="input textarea"
              minLength={10}
              maxLength={2000}
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what happened, when it occurred, and any relevant context."
            />
            <small className="hr-character-count">
              {description.length} / 2000 characters · Minimum 10
            </small>
          </label>
          <label className="field hr-evidence-field">
            <span className="field-label">Evidence files (PDF or images, optional)</span>
            <span className="hr-upload-zone">
              <FileText size={19} />
              <span>Choose files to attach · Files stay in this browser demo</span>
              <input type="file" accept=".pdf,image/*" multiple onChange={handleEvidence} />
            </span>
            {evidenceNames.length > 0 && (
              <small className="hr-upload-names">{evidenceNames.join(", ")}</small>
            )}
          </label>
          {error && (
            <p className="hr-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="hr-form-footer">
            <span>Prototype only · Nothing is sent to a server.</span>
            <Button type="submit" disabled={!isValid}>
              Submit confidential report <ArrowRight size={15} />
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

function HROrganization({
  members,
  setMembers,
  approvers,
  setApprovers,
  positions,
  setPositions,
  activeTab,
  setActiveTab,
  onNotify,
}: {
  members: OrgMember[];
  setMembers: (update: (current: OrgMember[]) => OrgMember[]) => void;
  approvers: ApproverAccount[];
  setApprovers: (update: (current: ApproverAccount[]) => ApproverAccount[]) => void;
  positions: string[];
  setPositions: (update: (current: string[]) => string[]) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onNotify: (message: string) => void;
}) {
  const tabs = ["Members", "Positions", "Approver accounts"];
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<HRPreviewRole>("Employee");
  const [memberDepartment, setMemberDepartment] = useState("Operations");
  const [newPosition, setNewPosition] = useState("");
  const [approverName, setApproverName] = useState("");
  const [approverEmail, setApproverEmail] = useState("");

  const addMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prefix = memberRole === "Approver" ? "APR" : memberRole === "HR" ? "HR" : "EMP";
    const sequence = members.filter((member) => member.role === memberRole).length + 1;
    const userId =
      prefix === "EMP"
        ? `EMP-2026-${String(sequence + 13).padStart(3, "0")}`
        : `${prefix}-${String(sequence + (prefix === "HR" ? 1 : 0)).padStart(4, "0")}`;
    setMembers((current) => [
      ...current,
      {
        userId,
        name: memberName.trim(),
        email: memberEmail.trim(),
        role: memberRole,
        department: memberDepartment,
        position: memberRole === "Approver" ? "Approver" : "Unassigned",
      },
    ]);
    setMemberName("");
    setMemberEmail("");
    onNotify(`${memberName.trim()} invited to the demo organization.`);
  };

  const addPosition = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newPosition.trim()) return;
    setPositions((current) => [...current, newPosition.trim()]);
    onNotify(`Position "${newPosition.trim()}" created.`);
    setNewPosition("");
  };

  const addApprover = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const number = approvers.length + 1;
    const newApprover: ApproverAccount = {
      userId: `APR-2026-${String(number).padStart(3, "0")}`,
      name: approverName.trim(),
      email: approverEmail.trim(),
      number,
    };
    setApprovers((current) => [...current, newApprover]);
    setMembers((current) => [
      ...current,
      {
        userId: newApprover.userId,
        name: newApprover.name,
        email: newApprover.email,
        role: "Approver",
        department: "Legal",
        position: "Approver",
      },
    ]);
    onNotify(`${newApprover.name} added as Approver #${number} · ${newApprover.userId}.`);
    setApproverName("");
    setApproverEmail("");
  };

  return (
    <>
      <HRPageHeading
        eyebrow="ORGANIZATION ADMINISTRATION"
        title="Organization & Members"
        subtitle="Manage invitations, positions, and automatically numbered approver accounts."
      />
      <div className="hr-subtabs" role="tablist" aria-label="Organization sections">
        {tabs.map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={activeTab === tab ? "hr-subtab-active" : ""}
            key={tab}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {activeTab === "Members" && (
        <div className="hr-organization-grid">
          <Card className="hr-panel-card">
            <div className="hr-panel-heading">
              <div>
                <h2>Invite a member</h2>
                <p>New accounts receive a generated User ID in this local demo.</p>
              </div>
              <UserPlus size={19} />
            </div>
            <form className="hr-stacked-form" onSubmit={addMember}>
              <Input
                label="Full name"
                value={memberName}
                onChange={(event) => setMemberName(event.target.value)}
                required
              />
              <Input
                label="Work email"
                type="email"
                value={memberEmail}
                onChange={(event) => setMemberEmail(event.target.value)}
                required
              />
              <Select
                label="Role"
                options={["Employee", "HR", "Approver"]}
                value={memberRole}
                onChange={(event) => setMemberRole(event.target.value as HRPreviewRole)}
              />
              <SearchableSelect
                label="Department"
                options={departmentOptions.filter((item) => item !== "Other")}
                value={memberDepartment}
                onChange={setMemberDepartment}
              />
              <Button type="submit">
                <UserPlus size={15} /> Invite member
              </Button>
            </form>
          </Card>
          <Card className="hr-panel-card hr-members-panel">
            <div className="hr-panel-heading">
              <div>
                <h2>Organization members</h2>
                <p>{members.length} active demo accounts</p>
              </div>
              <Users size={19} />
            </div>
            <div className="hr-member-list">
              {members.map((member) => (
                <div className="hr-member-row" key={member.userId}>
                  <Avatar name={member.name} size="sm" />
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {member.email} · {member.userId}
                    </small>
                  </span>
                  <Badge tone={member.role === "HR" ? "blue" : "neutral"}>{member.role}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
      {activeTab === "Positions" && (
        <div className="hr-organization-grid">
          <Card className="hr-panel-card">
            <div className="hr-panel-heading">
              <div>
                <h2>Create a position</h2>
                <p>Positions can be assigned to organization members.</p>
              </div>
              <Plus size={19} />
            </div>
            <form className="hr-inline-form" onSubmit={addPosition}>
              <Input
                label="Position title"
                value={newPosition}
                onChange={(event) => setNewPosition(event.target.value)}
                placeholder="e.g. Regional HR Partner"
                required
              />
              <Button type="submit">
                <Plus size={15} /> Create position
              </Button>
            </form>
            <ul className="hr-position-list">
              {positions.map((position) => (
                <li key={position}>{position}</li>
              ))}
            </ul>
          </Card>
          <Card className="hr-panel-card hr-members-panel">
            <div className="hr-panel-heading">
              <div>
                <h2>Assign positions</h2>
                <p>Updates are local to this prototype session.</p>
              </div>
              <Building2 size={19} />
            </div>
            <div className="hr-assignment-list">
              {members
                .filter((member) => member.role !== "Approver")
                .map((member) => (
                  <label className="hr-assignment-row" key={member.userId}>
                    <span>
                      <strong>{member.name}</strong>
                      <small>{member.userId}</small>
                    </span>
                    <Select
                      label={`Position for ${member.name}`}
                      options={["Unassigned", ...positions]}
                      value={member.position}
                      onChange={(event) =>
                        setMembers((current) =>
                          current.map((item) =>
                            item.userId === member.userId
                              ? { ...item, position: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
            </div>
          </Card>
        </div>
      )}
      {activeTab === "Approver accounts" && (
        <div className="hr-organization-grid">
          <Card className="hr-panel-card">
            <div className="hr-panel-heading">
              <div>
                <h2>Add an approver</h2>
                <p>Approver numbers are assigned automatically in order.</p>
              </div>
              <UserPlus size={19} />
            </div>
            <form className="hr-stacked-form" onSubmit={addApprover}>
              <Input
                label="Full name"
                value={approverName}
                onChange={(event) => setApproverName(event.target.value)}
                required
              />
              <Input
                label="Work email"
                type="email"
                value={approverEmail}
                onChange={(event) => setApproverEmail(event.target.value)}
                required
              />
              <div className="hr-auto-assignment-note">
                <CheckCircle2 size={16} />
                <span>
                  Next approver number: <strong>Approver #{approvers.length + 1}</strong>
                </span>
              </div>
              <Button type="submit">
                <UserPlus size={15} /> Add approver
              </Button>
            </form>
          </Card>
          <Card className="hr-panel-card hr-members-panel">
            <div className="hr-panel-heading">
              <div>
                <h2>Approver directory</h2>
                <p>Unique User IDs are shown alongside each automatic designation.</p>
              </div>
              <ShieldCheck size={19} />
            </div>
            <div className="hr-member-list">
              {approvers.map((approver) => (
                <div className="hr-member-row" key={approver.userId}>
                  <Avatar name={approver.name} size="sm" />
                  <span>
                    <strong>
                      {approver.name} · Approver #{approver.number}
                    </strong>
                    <small>
                      {approver.email} · {approver.userId}
                    </small>
                  </span>
                  <Badge tone="blue">Active</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function HRAnalytics({
  cases,
  onNotify,
}: {
  cases: HRCase[];
  onNotify: (message: string) => void;
}) {
  const exportCsv = () => {
    const columns = [
      "Case code",
      "Status",
      "Category",
      "Department",
      "Report date",
      "Reporter",
      "Accused",
    ];
    const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const rows = cases.map((item) =>
      [
        item.code,
        item.status,
        item.category,
        item.department,
        item.reportDate,
        item.reporterName,
        item.accusedName,
      ]
        .map(quote)
        .join(","),
    );
    const blob = new Blob([[columns.map(quote).join(","), ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hear-hr-case-analytics-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
    onNotify("Analytics CSV exported from mock data.");
  };
  const statusCounts = [...new Set(cases.map((item) => item.status))].map((label) => ({
    label,
    count: cases.filter((item) => item.status === label).length,
  }));
  const categoryCounts = [...new Set(cases.map((item) => item.category))].map((label) => ({
    label,
    count: cases.filter((item) => item.category === label).length,
  }));
  const departmentCounts = [...new Set(cases.map((item) => item.department))].map((label) => ({
    label,
    count: cases.filter((item) => item.department === label).length,
  }));
  const monthCounts = [...new Set(cases.map((item) => item.reportDate.slice(0, 7)))]
    .sort()
    .map((month) => ({
      label: new Intl.DateTimeFormat("en", { month: "short", year: "numeric" }).format(
        new Date(`${month}-01`),
      ),
      count: cases.filter((item) => item.reportDate.startsWith(month)).length,
    }));

  return (
    <>
      <HRPageHeading
        eyebrow="ORGANIZATION INSIGHTS"
        title="Analytics / Stats"
        subtitle="Explore mock case distribution and export a local CSV snapshot."
        action={
          <Button variant="secondary" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </Button>
        }
      />
      <div className="hr-analytics-grid">
        <HRChartCard title="Cases by status" rows={statusCounts} />
        <HRChartCard title="Cases by category" rows={categoryCounts} />
        <HRChartCard title="Cases by department" rows={departmentCounts} />
        <HRChartCard title="Cases by month" rows={monthCounts} />
      </div>
      <p className="hr-data-note">
        <ShieldCheck size={15} /> Analytics are calculated from prototype mock data only.
      </p>
    </>
  );
}

function HRChartCard({ title, rows }: { title: string; rows: { label: string; count: number }[] }) {
  const maximum = Math.max(1, ...rows.map((row) => row.count));
  return (
    <Card className="hr-chart-card">
      <h2>{title}</h2>
      <div className="hr-chart-rows">
        {rows.map((row) => (
          <div className="hr-chart-row" key={row.label}>
            <span>{row.label}</span>
            <span className="hr-chart-track">
              <span style={{ width: `${Math.max(8, (row.count / maximum) * 100)}%` }} />
            </span>
            <strong>{row.count}</strong>
          </div>
        ))}
      </div>
    </Card>
  );
}

function HRSettings({
  accountName,
  hrId,
  activeTab,
  setActiveTab,
  onNotify,
}: {
  accountName: string;
  hrId: string;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onNotify: (message: string) => void;
}) {
  const tabs = ["Profile", "Security", "Preferences", "eSignature"];
  return (
    <>
      <HRPageHeading
        eyebrow="ACCOUNT"
        title="Settings"
        subtitle="Manage your HR profile, security notes, preferences, and eSignature preview."
      />
      <div className="hr-settings-layout">
        <nav className="hr-settings-nav" aria-label="HR settings sections">
          {tabs.map((tab) => (
            <button
              type="button"
              className={activeTab === tab ? "hr-settings-active" : ""}
              key={tab}
              aria-current={activeTab === tab ? "page" : undefined}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "Profile" && <Users size={16} />}
              {tab === "Security" && <LockKeyhole size={16} />}
              {tab === "Preferences" && <Settings2 size={16} />}
              {tab === "eSignature" && <FileSignature size={16} />}
              {tab}
            </button>
          ))}
        </nav>
        <Card className="hr-panel-card hr-settings-card">
          {activeTab === "Profile" && (
            <>
              <h2>Profile information</h2>
              <p>Your demo HR identity and organization details.</p>
              <div className="hr-settings-summary">
                <Avatar name={accountName} size="lg" />
                <span>
                  <strong>{accountName}</strong>
                  <small>{hrId} · HR Administrator · Northstar Studio</small>
                </span>
              </div>
              <div className="hr-settings-detail-grid">
                <span>
                  <small>Work email</small>
                  <strong>{accountName === "Alex Lee" ? "alex@hear.demo" : "hr@hear.demo"}</strong>
                </span>
                <span>
                  <small>Department</small>
                  <strong>People</strong>
                </span>
              </div>
            </>
          )}
          {activeTab === "Security" && (
            <>
              <h2>Security</h2>
              <p>
                This prototype does not connect to production authentication or real case records.
              </p>
              <div className="hr-settings-callout">
                <LockKeyhole size={18} /> Password, MFA, and account recovery settings are
                placeholders in this demo.
              </div>
            </>
          )}
          {activeTab === "Preferences" && (
            <>
              <h2>Notification preferences</h2>
              <p>These controls are local demonstration preferences; no email is sent.</p>
              <label className="hr-preference-row">
                <span>
                  <strong>Email notifications</strong>
                  <small>Mock preference only</small>
                </span>
                <input type="checkbox" defaultChecked />
              </label>
              <label className="hr-preference-row">
                <span>
                  <strong>In-app notifications</strong>
                  <small>Show pending review actions</small>
                </span>
                <input type="checkbox" defaultChecked />
              </label>
            </>
          )}
          {activeTab === "eSignature" && (
            <>
              <h2>eSignature</h2>
              <p>
                Prepare a demo signature preview for notice drafting and approval acknowledgment.
              </p>
              <div className="hr-signature-preview">
                <FileSignature size={21} />
                <span>
                  <strong>{accountName}</strong>
                  <small>Preview only · Not legally binding</small>
                </span>
                <span className="hr-signature-script">{accountName}</span>
              </div>
              <Button
                variant="secondary"
                onClick={() => onNotify("HR eSignature preview saved for this demo session.")}
              >
                Save demo signature
              </Button>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

function HRCaseWorkspace({
  item,
  hrId,
  onClose,
  onUpdate,
  onNotify,
}: {
  item: HRCase;
  hrId: string;
  onClose: () => void;
  onUpdate: (item: HRCase) => void;
  onNotify: (message: string) => void;
}) {
  const [activeTab, setActiveTab] = useState("Details");
  const [draftKind, setDraftKind] = useState<"NTE" | "NOD" | null>(null);
  const [draftVersion, setDraftVersion] = useState("v1");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [draftResolutionSummary, setDraftResolutionSummary] = useState("");
  const [signaturePlaced, setSignaturePlaced] = useState(false);
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardTo, setForwardTo] = useState("");
  const [handoffConfirmed, setHandoffConfirmed] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [finalSummary, setFinalSummary] = useState("");
  const reporterName = item.reporterName.replace(/ \(Identity Confidential\)$/, "");
  const [participants, setParticipants] = useState(() =>
    [`${item.accusedName} · Employee`, item.assignedHr, item.approver].filter(
      (participant) => !participant.startsWith(`${reporterName} ·`),
    ),
  );
  const [participantToAdd, setParticipantToAdd] = useState("");
  const [groupMessage, setGroupMessage] = useState("");
  const [privateMessage, setPrivateMessage] = useState("");
  const [privateMessages, setPrivateMessages] = useState<HRChatMessage[]>([
    {
      id: "reporter-note",
      author: "Reporter · Identity confidential",
      content:
        "Thank you for confirming the report was received. I can provide more context if needed.",
      timestamp: "Yesterday · 3:12 PM",
      outgoing: false,
    },
    {
      id: "hr-private-reply",
      author: "HR team",
      content: "We have received the information and will follow up through this private channel.",
      timestamp: "Today · 9:05 AM",
      outgoing: true,
    },
  ]);
  const [groupMessages, setGroupMessages] = useState<HRChatMessage[]>([
    {
      id: "hr-group-note",
      author: "HR team",
      content: "Case review is underway. Please share case-related updates in this group.",
      timestamp: "Today · 9:20 AM",
      outgoing: true,
    },
  ]);
  const isLapsed = isSlaLapsed(item);
  const newDraft = (kind: "NTE" | "NOD") => {
    setDraftKind(kind);
    setDraftVersion("v1");
    setDraftTitle(kind === "NTE" ? "Notice to Explain" : "Notice of Decision");
    setDraftResolutionSummary(item.finalSummary ?? "");
    setDraftBody(
      kind === "NTE"
        ? `A concern regarding ${item.category.toLowerCase()} has been raised. Please provide a written explanation and any supporting information within five calendar days.`
        : "After review of the available information and response period, the case is ready for a decision.",
    );
    setSignaturePlaced(false);
    setApprovalConfirmed(false);
    setActiveTab("Documents");
  };
  const saveDraft = () => {
    if (!draftKind || !signaturePlaced || !approvalConfirmed) return;
    if (draftKind === "NOD" && !isLapsed) return;
    if (draftKind === "NOD" && draftResolutionSummary.trim().length < 20) {
      onNotify("Add a final resolution summary before preparing a NOD.");
      return;
    }
    onNotify(`${draftKind} ${draftVersion} saved as a local draft.`);
  };
  const submitForApproval = () => {
    if (!draftKind || !signaturePlaced || !approvalConfirmed) return;
    if (draftKind === "NOD" && !isLapsed) return;
    if (draftKind === "NOD" && draftResolutionSummary.trim().length < 20) {
      onNotify("Add a final resolution summary before submitting a NOD.");
      return;
    }
    onUpdate({
      ...item,
      status: "Pending Approval",
      ...(draftKind === "NOD" ? { finalSummary: draftResolutionSummary.trim() } : {}),
      rejectionRemarks: "",
      updatedAt: new Date().toISOString(),
    });
    onNotify(`${draftKind} ${draftVersion} sent for demo approval.`);
    setDraftKind(null);
  };
  const reviseAndResubmit = () => {
    onUpdate({
      ...item,
      status: "Pending Approval",
      rejectionRemarks: "",
      updatedAt: new Date().toISOString(),
    });
    onNotify("Revised notice resubmitted to the demo approver.");
  };
  const forwardCase = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!forwardTo || !handoffConfirmed) return;
    onUpdate({
      ...item,
      forwardedTo: forwardTo,
      handoffStatus: "Awaiting acknowledgment",
      assignedHr: forwardTo,
      updatedAt: new Date().toISOString(),
    });
    setForwardOpen(false);
    setForwardTo("");
    setHandoffConfirmed(false);
    onNotify(`Case forwarded to ${forwardTo}; acknowledgment is pending.`);
  };
  const closeCase = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (finalSummary.trim().length < 20) return;
    onUpdate({
      ...item,
      status: "Resolved",
      finalSummary: finalSummary.trim(),
      updatedAt: new Date().toISOString(),
    });
    setCloseOpen(false);
    onNotify(`Case ${item.code} closed with a final resolution summary.`);
  };
  const sendMessage = (isPrivate: boolean) => {
    const message = isPrivate ? privateMessage : groupMessage;
    if (!message.trim()) return;
    const sentMessage: HRChatMessage = {
      id: `${Date.now()}`,
      author: "HR team",
      content: message.trim(),
      timestamp: "Just now",
      outgoing: true,
    };
    if (isPrivate) setPrivateMessages((current) => [...current, sentMessage]);
    else setGroupMessages((current) => [...current, sentMessage]);
    onNotify(`${isPrivate ? "Private reporter-HR" : "Group"} message added to this local demo.`);
    if (isPrivate) setPrivateMessage("");
    else setGroupMessage("");
  };
  const addParticipant = () => {
    if (!participantToAdd || participants.includes(participantToAdd)) return;
    setParticipants((current) => [...current, participantToAdd]);
    setParticipantToAdd("");
  };
  const availableParticipants = caseParticipantOptions.filter(
    (option) =>
      !participants.includes(option) &&
      !option.startsWith(`${reporterName} ·`) &&
      !option.includes("Reporter"),
  );
  const confirmDisabled =
    !draftKind ||
    !draftTitle.trim() ||
    draftBody.trim().length < 10 ||
    !signaturePlaced ||
    !approvalConfirmed ||
    (draftKind === "NOD" && (!isLapsed || draftResolutionSummary.trim().length < 20));

  return (
    <>
      <Modal
        title={`Case workspace · ${item.code}`}
        className="hr-case-workspace-modal"
        onClose={onClose}
      >
        <div className="hr-case-workspace-content">
          <div className="hr-case-workspace-heading">
            <div>
              <span>
                {item.category} · {item.department}
              </span>
              <h3>{item.subject}</h3>
            </div>
            <HRStatusBadge status={item.status} />
          </div>
          <div className="hr-case-workspace-tabs" role="tablist" aria-label="HR case sections">
            {["Details", "Documents", "Reporter–HR chat", "Group chat"].map((tab) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                className={activeTab === tab ? "hr-case-tab-active" : ""}
                key={tab}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          {activeTab === "Details" && (
            <div className="hr-case-details-panel">
              <div className="hr-case-information">
                <div className="hr-case-meta-grid">
                  <span>
                    <small>Case code</small>
                    <strong>{item.code}</strong>
                  </span>
                  <span>
                    <small>Reporter</small>
                    <strong>{item.reporterName}</strong>
                  </span>
                  <span>
                    <small>Accused</small>
                    <strong>{item.accusedName}</strong>
                  </span>
                  <span>
                    <small>Incident date</small>
                    <strong>{item.incidentDate}</strong>
                  </span>
                  <span>
                    <small>Location</small>
                    <strong>{item.location}</strong>
                  </span>
                  <span>
                    <small>Approver</small>
                    <strong>{item.approver}</strong>
                  </span>
                </div>
                <div className="hr-case-description">
                  <strong>Report details</strong>
                  <p>{item.description}</p>
                  {item.evidenceNames.length > 0 && (
                    <span className="hr-case-evidence">
                      Evidence: {item.evidenceNames.join(", ")}
                    </span>
                  )}
                </div>
                {item.dueAt && item.status !== "Resolved" && (
                  <div className="hr-sla-detail">
                    <span>
                      <strong>5-day explanation SLA</strong>
                      <small>Due {formatDate(item.dueAt)}</small>
                    </span>
                    <HRSLABadge dueAt={item.dueAt} />
                  </div>
                )}
                {item.rejectionRemarks && (
                  <div className="hr-rejection-panel">
                    <strong>Approver rejection feedback</strong>
                    <p>{item.rejectionRemarks}</p>
                    <Button size="sm" onClick={reviseAndResubmit}>
                      Revise &amp; Resubmit
                    </Button>
                  </div>
                )}
                {item.handoffStatus && (
                  <div className="hr-handoff-state">
                    <Forward size={16} />
                    <span>
                      Forwarded to {item.forwardedTo} · {item.handoffStatus}
                    </span>
                    {item.handoffStatus === "Awaiting acknowledgment" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          onUpdate({ ...item, handoffStatus: "Acknowledged" });
                          onNotify("Case handoff acknowledgment recorded in the demo.");
                        }}
                      >
                        Mark acknowledged
                      </Button>
                    )}
                  </div>
                )}
              </div>
              <aside className="hr-case-controls">
                <div>
                  <Select
                    label="Assigned HR officer"
                    options={hrOfficerOptions}
                    value={item.assignedHr}
                    onChange={(event) => onUpdate({ ...item, assignedHr: event.target.value })}
                  />
                  <Select
                    label="Investigator"
                    options={hrOfficerOptions}
                    value={item.investigator}
                    onChange={(event) => onUpdate({ ...item, investigator: event.target.value })}
                  />
                </div>
                <div className="hr-case-action-stack">
                  <Button variant="secondary" onClick={() => setForwardOpen(true)}>
                    <Forward size={15} /> Forward case
                  </Button>
                  <Button variant="secondary" onClick={() => newDraft("NTE")}>
                    <FileSignature size={15} /> Draft NTE
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={!isLapsed}
                    title={
                      isLapsed
                        ? "Prepare a NOD after the response deadline"
                        : "Available when the 5-day SLA has lapsed"
                    }
                    onClick={() => newDraft("NOD")}
                  >
                    <FileCheck2 size={15} /> Draft NOD (Proceed without explanation)
                  </Button>
                  {!isLapsed && item.dueAt && (
                    <small className="hr-action-hint">
                      NOD without explanation unlocks when the SLA lapses.
                    </small>
                  )}
                  {item.status !== "Resolved" ? (
                    <Button variant="danger" onClick={() => setCloseOpen(true)}>
                      Close case
                    </Button>
                  ) : (
                    <div className="hr-final-summary">
                      <strong>Final resolution</strong>
                      <p>{item.finalSummary}</p>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          )}
          {activeTab === "Documents" && (
            <div className="hr-documents-panel">
              {draftKind ? (
                <>
                  <div className="hr-document-toolbar">
                    <div>
                      <strong>{draftKind} document draft</strong>
                      <small>Live preview · Demo-only drafting</small>
                    </div>
                    <Select
                      label="Version"
                      options={["v1", "v2"]}
                      value={draftVersion}
                      onChange={(event) => setDraftVersion(event.target.value)}
                    />
                  </div>
                  <div className="hr-document-editor-layout">
                    <div className="hr-document-editor">
                      <Input
                        label="Document title"
                        value={draftTitle}
                        onChange={(event) => setDraftTitle(event.target.value)}
                      />
                      <label className="field">
                        <span className="field-label">Document text</span>
                        <textarea
                          className="input textarea"
                          value={draftBody}
                          onChange={(event) => setDraftBody(event.target.value)}
                          maxLength={5000}
                        />
                      </label>
                      {draftKind === "NOD" && (
                        <label className="field">
                          <span className="field-label">Final resolution summary</span>
                          <textarea
                            className="input textarea hr-nod-summary"
                            value={draftResolutionSummary}
                            onChange={(event) => setDraftResolutionSummary(event.target.value)}
                            minLength={20}
                            maxLength={2000}
                            placeholder="Summarize the outcome for the notice."
                          />
                        </label>
                      )}
                      <label className="hr-check-row">
                        <input
                          type="checkbox"
                          checked={signaturePlaced}
                          onChange={(event) => setSignaturePlaced(event.target.checked)}
                        />
                        <span>Place HR eSignature block in this draft</span>
                      </label>
                      <label className="hr-check-row hr-approval-check">
                        <input
                          type="checkbox"
                          checked={approvalConfirmed}
                          onChange={(event) => setApprovalConfirmed(event.target.checked)}
                        />
                        <span>I Agree / I Approve this demo draft for review.</span>
                      </label>
                      <small className="hr-demo-caveat">
                        Preview only · This is not a legally binding signature or notice.
                      </small>
                      <div className="hr-document-actions">
                        <Button variant="secondary" onClick={() => window.print()}>
                          <Printer size={15} /> Print
                        </Button>
                        <Button variant="secondary" disabled={confirmDisabled} onClick={saveDraft}>
                          Save draft
                        </Button>
                        <Button disabled={confirmDisabled} onClick={submitForApproval}>
                          Submit for approval <ArrowRight size={15} />
                        </Button>
                      </div>
                    </div>
                    <article className="hr-print-document">
                      <header>
                        <span className="hr-paper-brand">
                          <span className="brand-symbol">
                            <MessageSquareText size={16} />
                          </span>
                          <strong>Hear.</strong>
                        </span>
                        <span>
                          <strong>Northstar Studio</strong>
                          <small>People &amp; Workplace Relations</small>
                        </span>
                      </header>
                      <div className="hr-paper-content">
                        <small>
                          {draftKind === "NTE" ? "NOTICE TO EXPLAIN" : "NOTICE OF DECISION"} ·{" "}
                          {draftVersion.toUpperCase()}
                        </small>
                        <h2>{draftTitle || "Draft title"}</h2>
                        <div className="hr-paper-meta">
                          <span>
                            <small>Case</small>
                            <strong>{item.code}</strong>
                          </span>
                          <span>
                            <small>To</small>
                            <strong>{item.accusedName}</strong>
                          </span>
                          <span>
                            <small>Issued</small>
                            <strong>{formatDate(new Date().toISOString())}</strong>
                          </span>
                        </div>
                        <p>Dear {item.accusedName},</p>
                        <p>{draftBody || "Draft body text will appear here as you edit."}</p>
                        {draftKind === "NOD" && draftResolutionSummary.trim() && (
                          <p>
                            <strong>Final resolution:</strong> {draftResolutionSummary}
                          </p>
                        )}
                        {draftKind === "NTE" && (
                          <p>
                            Please provide your written explanation within five calendar days of
                            receiving this notice.
                          </p>
                        )}
                        <div className="hr-paper-signature">
                          <span>Respectfully,</span>
                          <strong>People &amp; Workplace Relations</strong>
                          {signaturePlaced && <em>{hrId} · Demo eSignature</em>}
                        </div>
                        <small className="hr-paper-footer">
                          DEMO DOCUMENT · NOT AN OFFICIAL NOTICE
                        </small>
                      </div>
                    </article>
                  </div>
                </>
              ) : (
                <>
                  <div className="hr-document-list-heading">
                    <div>
                      <h4>Case documents</h4>
                      <p>Draft a notice and review its live paper-style preview.</p>
                    </div>
                    <div className="hr-document-actions">
                      <Button variant="secondary" onClick={() => newDraft("NTE")}>
                        <Plus size={15} /> Draft NTE
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={!isLapsed}
                        onClick={() => newDraft("NOD")}
                      >
                        <Plus size={15} /> Draft NOD
                      </Button>
                    </div>
                  </div>
                  {item.issuedAt && (
                    <div className="hr-existing-document">
                      <FileSignature size={18} />
                      <span>
                        <strong>Notice to Explain · v1</strong>
                        <small>Issued {formatDate(item.issuedAt)} · 5-day SLA</small>
                      </span>
                      {item.dueAt && <HRSLABadge dueAt={item.dueAt} />}
                      <Button variant="secondary" size="sm" onClick={() => newDraft("NTE")}>
                        Revise draft
                      </Button>
                    </div>
                  )}
                  {item.status === "Resolved" && (
                    <div className="hr-existing-document">
                      <FileCheck2 size={18} />
                      <span>
                        <strong>Notice of Decision</strong>
                        <small>{item.finalSummary}</small>
                      </span>
                      <Badge tone="green">Closed</Badge>
                    </div>
                  )}
                  {!item.issuedAt && item.status !== "Resolved" && (
                    <EmptyState title="No notices issued yet">
                      Create an NTE to request an employee response.
                    </EmptyState>
                  )}
                  {!isLapsed && item.dueAt && (
                    <p className="hr-action-hint">
                      Draft NOD without explanation becomes available after the five-day SLA lapses.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          {activeTab === "Reporter–HR chat" && (
            <div className="hr-chat-panel hr-private-chat-panel">
              <div className="hr-chat-heading">
                <div>
                  <h4>Private reporter–HR conversation</h4>
                  <p>Only authorized HR staff and the reporter can access this thread.</p>
                </div>
                <Badge tone="blue">
                  <LockKeyhole size={12} /> Private
                </Badge>
              </div>
              <div className="hr-chat-history">
                {privateMessages.map((message) => (
                  <div
                    className={`hr-chat-message ${message.outgoing ? "hr-chat-message-outgoing" : ""}`}
                    key={message.id}
                  >
                    <strong>{message.author}</strong>
                    <p>{message.content}</p>
                    <small>{message.timestamp}</small>
                  </div>
                ))}
              </div>
              <div className="hr-chat-composer">
                <Input
                  label="Reply to reporter privately"
                  value={privateMessage}
                  onChange={(event) => setPrivateMessage(event.target.value)}
                  placeholder="Write a confidential reply…"
                />
                <Button onClick={() => sendMessage(true)} disabled={!privateMessage.trim()}>
                  <ArrowRight size={15} /> Send
                </Button>
              </div>
            </div>
          )}
          {activeTab === "Group chat" && (
            <div className="hr-chat-panel">
              <div className="hr-chat-heading">
                <div>
                  <h4>Case group chat</h4>
                  <p>
                    Only listed participants can read group messages. Reporter identity is not
                    included.
                  </p>
                </div>
                <Badge tone="neutral">
                  <Users size={12} /> Participants only
                </Badge>
              </div>
              <div className="hr-participant-controls">
                <div className="hr-participant-list">
                  {participants.map((participant) => (
                    <span className="hr-participant-chip" key={participant}>
                      {participant}
                      <button
                        type="button"
                        aria-label={`Remove ${participant} from group chat`}
                        onClick={() =>
                          setParticipants((current) =>
                            current.filter((entry) => entry !== participant),
                          )
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="hr-add-participant">
                  <Select
                    label="Add a participant"
                    options={["Select participant", ...availableParticipants]}
                    value={participantToAdd || "Select participant"}
                    onChange={(event) =>
                      setParticipantToAdd(
                        event.target.value === "Select participant" ? "" : event.target.value,
                      )
                    }
                  />
                  <Button variant="secondary" onClick={addParticipant} disabled={!participantToAdd}>
                    <Plus size={15} /> Add participant
                  </Button>
                </div>
              </div>
              <div className="hr-chat-history">
                {groupMessages.map((message) => (
                  <div
                    className={`hr-chat-message ${message.outgoing ? "hr-chat-message-outgoing" : ""}`}
                    key={message.id}
                  >
                    <strong>{message.author}</strong>
                    <p>{message.content}</p>
                    <small>{message.timestamp}</small>
                  </div>
                ))}
              </div>
              <div className="hr-chat-composer">
                <Input
                  label="Group message"
                  value={groupMessage}
                  onChange={(event) => setGroupMessage(event.target.value)}
                  placeholder="Message case participants…"
                />
                <Button onClick={() => sendMessage(false)} disabled={!groupMessage.trim()}>
                  <ArrowRight size={15} /> Send
                </Button>
              </div>
            </div>
          )}
          <div className="hr-case-modal-footer">
            <ShieldCheck size={15} /> Demo workflow only · Case actions and messages are not sent to
            a server.
          </div>
        </div>
      </Modal>
      {forwardOpen && (
        <Modal
          title="Forward case"
          className="hr-small-modal"
          onClose={() => setForwardOpen(false)}
        >
          <form className="hr-stacked-form" onSubmit={forwardCase}>
            <p>
              Transfer this case to another authorized HR officer. The receiver must acknowledge the
              handoff.
            </p>
            <Select
              label="Forward to"
              options={hrOfficerOptions.filter((option) => option !== item.assignedHr)}
              value={forwardTo}
              onChange={(event) => setForwardTo(event.target.value)}
            />
            <label className="hr-check-row">
              <input
                type="checkbox"
                checked={handoffConfirmed}
                onChange={(event) => setHandoffConfirmed(event.target.checked)}
              />
              <span>I confirm this demo handoff and request recipient acknowledgment.</span>
            </label>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setForwardOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!forwardTo || !handoffConfirmed}>
                Forward case
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {closeOpen && (
        <Modal title="Close case" className="hr-small-modal" onClose={() => setCloseOpen(false)}>
          <form className="hr-stacked-form" onSubmit={closeCase}>
            <p>Provide a final resolution summary before closing this case.</p>
            <label className="field">
              <span className="field-label">Final resolution summary</span>
              <textarea
                className="input textarea"
                minLength={20}
                maxLength={2000}
                required
                value={finalSummary}
                onChange={(event) => setFinalSummary(event.target.value)}
                placeholder="Summarize the review outcome and resolution…"
              />
            </label>
            <small className="hr-character-count">
              {finalSummary.length} / 2000 · Minimum 20 characters
            </small>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={() => setCloseOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={finalSummary.trim().length < 20}>
                Close case
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
