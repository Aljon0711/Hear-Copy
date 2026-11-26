import { useMemo, useState, useId, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CircleHelp,
  ClipboardCheck,
  Copy,
  FileSignature,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PenLine,
  Printer,
  Scale,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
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

export type EmployeeProfile = {
  id: string;
  name: string;
  email: string;
  department: string;
};

type Activity = {
  id: string;
  text: string;
  at: string;
  visibleTo: string[];
};

type EmployeeCaseStatus = "Pending review" | "In progress" | "NTE issued" | "Closed";

type EmployeeNotice = {
  kind: "NTE" | "NOD";
  title: string;
  body: string;
  issuedAt: string;
  dueAt?: string;
};

type EmployeeCase = {
  code: string;
  reporterId: string;
  accusedId: string;
  accusedName: string;
  category: string;
  subcategory: string;
  status: EmployeeCaseStatus;
  createdAt: string;
  incidentDate: string;
  location: string;
  personsInvolved: string;
  sourceOfKnowledge: string;
  description: string;
  approver: string;
  evidenceNames: string[];
  notice?: EmployeeNotice;
  activities: Activity[];
};

type EmployeePage = "Dashboard" | "File a report" | "Track by code" | "Notices to me" | "Settings";
type SettingsSection = "Profile" | "Security" | "Preferences" | "eSignature";
type ReportDraft = Omit<
  EmployeeCase,
  "code" | "reporterId" | "status" | "createdAt" | "notice" | "activities"
>;

const employeeDirectory = [
  { id: "EMP-001", name: "Ethan Cruz", role: "Employee", department: "Sales" },
  { id: "EMP-003", name: "Leo Garcia", role: "Employee", department: "Operations" },
  { id: "EMP-002", name: "Mia Santos", role: "Employee", department: "Finance" },
  { id: "HR-001", name: "Hannah Reyes", role: "HR", department: "People" },
  { id: "APR-002", name: "Maria Santos", role: "Approver", department: "Legal" },
  { id: "APR-001", name: "Paula Lim", role: "Approver", department: "Legal" },
  { id: "ADM-001", name: "Alex Admin", role: "System Admin", department: "IT" },
];

const approverOptions = [
  "Approver #2 – Maria Santos (APR-002)",
  "Approver #1 – Paula Lim (APR-001)",
];

const categoryOptions = ["Fraud", "Harassment", "Discrimination", "Safety", "Conduct", "Other"];
const subcategoryOptions: Record<string, string[]> = {
  Fraud: ["Expense claims", "Procurement", "Financial records", "Other"],
  Harassment: ["Verbal harassment", "Written harassment", "Unwanted contact", "Other"],
  Discrimination: ["Unequal treatment", "Retaliation", "Other"],
  Safety: ["Workplace hazard", "Unsafe behavior", "Other"],
  Conduct: ["Policy violation", "Unprofessional conduct", "Other"],
  Other: ["Other"],
};
const departmentOptions = ["Sales", "Finance", "Operations", "People", "IT", "Legal", "Other"];
const knowledgeOptions = ["Direct observation", "Reported to me", "Document or record", "Other"];
const DAY_MS = 24 * 60 * 60 * 1000;
const sampleNteIssuedAt = new Date(Date.now() - DAY_MS).toISOString();
const sampleNteDueAt = new Date(new Date(sampleNteIssuedAt).getTime() + 5 * DAY_MS).toISOString();
const sampleNodIssuedAt = new Date(Date.now() - 2 * DAY_MS).toISOString();

const initialEmployeeCases: EmployeeCase[] = [
  {
    code: "WB-2026-0001",
    reporterId: "EMP-001",
    accusedId: "EMP-003",
    accusedName: "Leo Garcia",
    category: "Fraud",
    subcategory: "Expense claims",
    status: "NTE issued",
    createdAt: "2026-10-12T09:00:00",
    incidentDate: "2026-10-08",
    location: "Northstar Studio office",
    personsInvolved: "Leo Garcia",
    sourceOfKnowledge: "Document or record",
    description:
      "I noticed inconsistencies in several expense reimbursements submitted for October trips. I can provide the related receipts and approval records for review.",
    approver: "Approver #2 – Maria Santos (APR-002)",
    evidenceNames: [],
    notice: {
      kind: "NTE",
      title: "Notice to Explain",
      body: "A concern has been raised regarding expense reimbursement records. Please provide a written explanation and any supporting documents within the response period.",
      issuedAt: sampleNteIssuedAt,
      dueAt: sampleNteDueAt,
    },
    activities: [
      {
        id: "wb1-reported",
        text: "Your report was submitted",
        at: "2026-10-12T09:00:00",
        visibleTo: ["EMP-001"],
      },
      {
        id: "wb1-review",
        text: "Your report is being reviewed",
        at: "2026-10-13T14:30:00",
        visibleTo: ["EMP-001"],
      },
      {
        id: "wb1-notice",
        text: "A Notice to Explain was issued to you",
        at: sampleNteIssuedAt,
        visibleTo: ["EMP-003"],
      },
    ],
  },
  {
    code: "WB-2026-0002",
    reporterId: "EMP-002",
    accusedId: "EMP-001",
    accusedName: "Ethan Cruz",
    category: "Harassment",
    subcategory: "Verbal harassment",
    status: "Pending review",
    createdAt: "2026-10-20T09:00:00",
    incidentDate: "2026-10-18",
    location: "Northstar Studio office",
    personsInvolved: "Not shared",
    sourceOfKnowledge: "Direct observation",
    description: "Private demo report that is not visible to other employees.",
    approver: "Approver #1 – Paula Lim (APR-001)",
    evidenceNames: [],
    activities: [
      {
        id: "wb2-reported",
        text: "Your report was submitted",
        at: "2026-10-20T09:00:00",
        visibleTo: ["EMP-002"],
      },
    ],
  },
  {
    code: "WB-2026-0003",
    reporterId: "EMP-003",
    accusedId: "EMP-002",
    accusedName: "Mia Santos",
    category: "Conduct",
    subcategory: "Policy violation",
    status: "Closed",
    createdAt: new Date(Date.now() - 20 * DAY_MS).toISOString(),
    incidentDate: "2026-10-30",
    location: "Northstar Studio office",
    personsInvolved: "Mia Santos",
    sourceOfKnowledge: "Direct observation",
    description: "A sample case closed with a Notice of Decision for the employee demo.",
    approver: "Approver #1 – Paula Lim (APR-001)",
    evidenceNames: [],
    notice: {
      kind: "NOD",
      title: "Notice of Decision",
      body: "After review of the available information and your response, the case is closed. This sample decision is for prototype demonstration only.",
      issuedAt: sampleNodIssuedAt,
    },
    activities: [
      {
        id: "wb3-reported",
        text: "Your report was submitted",
        at: new Date(Date.now() - 20 * DAY_MS).toISOString(),
        visibleTo: ["EMP-003"],
      },
      {
        id: "wb3-decision",
        text: "A Notice of Decision was issued to you",
        at: sampleNodIssuedAt,
        visibleTo: ["EMP-002"],
      },
    ],
  },
];

const employeeNav: { label: EmployeePage; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "File a report", icon: FileText },
  { label: "Track by code", icon: Search },
  { label: "Notices to me", icon: FileSignature },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function getStatus(item: EmployeeCase, profile: EmployeeProfile): EmployeeCaseStatus {
  if (item.accusedId === profile.id && item.notice?.kind === "NTE") return "NTE issued";
  if (item.accusedId === profile.id && item.notice?.kind === "NOD") return "Closed";
  if (item.status === "NTE issued") return "In progress";
  return item.status;
}

function statusTone(status: EmployeeCaseStatus): "blue" | "green" | "amber" {
  if (status === "Closed") return "green";
  if (status === "NTE issued" || status === "Pending review") return "amber";
  return "blue";
}

function getSlaLabel(dueAt: string) {
  const daysLeft = Math.ceil((new Date(dueAt).getTime() - Date.now()) / DAY_MS);
  if (daysLeft > 0) return `${daysLeft} day${daysLeft === 1 ? "" : "s"} left to explain`;
  if (daysLeft === 0) return "Due today";
  const overdueDays = Math.abs(daysLeft);
  return `${overdueDays} day${overdueDays === 1 ? "" : "s"} overdue`;
}

function SlaBadge({ dueAt }: { dueAt: string }) {
  return (
    <span className="employee-sla-badge">
      <Clock3 size={13} />
      {getSlaLabel(dueAt)}
    </span>
  );
}

function localDateValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function EmployeeWorkspace({
  profile,
  profiles,
  onProfileChange,
  onExit,
}: {
  profile: EmployeeProfile;
  profiles: EmployeeProfile[];
  onProfileChange: (profile: EmployeeProfile) => void;
  onExit: () => void;
}) {
  const [activePage, setActivePage] = useState<EmployeePage>("Dashboard");
  const [cases, setCases] = useState(initialEmployeeCases);
  const [selectedCase, setSelectedCase] = useState<EmployeeCase | null>(null);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [resource, setResource] = useState<"Code of Conduct" | "Sanction Table" | null>(null);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("Profile");
  const [explanationCase, setExplanationCase] = useState<EmployeeCase | null>(null);
  const [explanation, setExplanation] = useState("");
  const [explanationEvidence, setExplanationEvidence] = useState<string[]>([]);
  const [signatureAttached, setSignatureAttached] = useState(true);
  const [previewNotice, setPreviewNotice] = useState<EmployeeCase | null>(null);
  const [submittedExplanations, setSubmittedExplanations] = useState<string[]>([]);

  const visibleCases = useMemo(
    () =>
      cases.filter(
        (item) =>
          item.reporterId === profile.id || (item.accusedId === profile.id && Boolean(item.notice)),
      ),
    [cases, profile.id],
  );
  const myReports = useMemo(
    () => cases.filter((item) => item.reporterId === profile.id),
    [cases, profile.id],
  );
  const notices = useMemo(
    () => visibleCases.filter((item) => item.accusedId === profile.id && item.notice),
    [profile.id, visibleCases],
  );
  const pendingNotices = notices.filter(
    (item) =>
      item.notice?.kind === "NTE" &&
      item.notice.dueAt &&
      !submittedExplanations.includes(item.code),
  );
  const recentActivities = useMemo(
    () =>
      visibleCases
        .flatMap((item) =>
          item.activities
            .filter((activity) => activity.visibleTo.includes(profile.id))
            .map((activity) => ({ ...activity, caseCode: item.code })),
        )
        .sort((left, right) => right.at.localeCompare(left.at))
        .slice(0, 5),
    [profile.id, visibleCases],
  );

  const notify = (message: string) => setToast(message);
  const changePage = (page: EmployeePage) => {
    setActivePage(page);
    setMobileMenu(false);
    setNotificationsOpen(false);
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

  const switchEmployee = () => {
    if (profiles.length < 2) return;
    const currentIndex = profiles.findIndex((item) => item.id === profile.id);
    const nextProfile = profiles[(currentIndex + 1) % profiles.length];
    if (!nextProfile) return;
    onProfileChange(nextProfile);
    notify(`Switched to ${nextProfile.name} · Demo account`);
  };

  const submitReport = (draft: ReportDraft) => {
    const code = `WB-2026-${String(cases.length + 1).padStart(4, "0")}`;
    const now = new Date().toISOString();
    const newCase: EmployeeCase = {
      ...draft,
      code,
      reporterId: profile.id,
      status: "Pending review",
      createdAt: now,
      activities: [
        {
          id: `${code}-reported`,
          text: "Your report was submitted",
          at: now,
          visibleTo: [profile.id],
        },
      ],
    };
    setCases((current) => [newCase, ...current]);
    changePage("Dashboard");
    notify(`Report submitted · ${code}. This is prototype-only data.`);
  };

  const submitExplanation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!explanationCase || explanation.trim().length < 10 || !signatureAttached) return;
    setSubmittedExplanations((current) => [...current, explanationCase.code]);
    closeExplanation();
    notify(`Written explanation submitted for ${explanationCase.code} · Demo only.`);
  };

  const closeExplanation = () => {
    setExplanationCase(null);
    setExplanation("");
    setExplanationEvidence([]);
    setSignatureAttached(true);
  };

  const handleExplanationEvidence = (event: ChangeEvent<HTMLInputElement>) => {
    setExplanationEvidence(Array.from(event.target.files ?? []).map((file) => file.name));
  };

  return (
    <div className="employee-shell">
      <header className="employee-header">
        <button className="employee-brand" onClick={onExit} aria-label="Return to Hear homepage">
          <span className="employee-brand-mark">
            <Megaphone size={19} strokeWidth={2.2} />
          </span>
          <span>
            Hear<span>.</span>
          </span>
        </button>
        <div className="employee-header-actions">
          <div className="employee-notification-wrap">
            <button
              className="employee-icon-button"
              type="button"
              aria-label={`Notifications${pendingNotices.length ? `, ${pendingNotices.length} pending` : ""}`}
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Bell size={19} />
              {pendingNotices.length > 0 && (
                <span className="employee-notification-dot">{pendingNotices.length}</span>
              )}
            </button>
            {notificationsOpen && (
              <div className="employee-notification-popover">
                <div className="employee-popover-heading">
                  <strong>Notifications</strong>
                  {pendingNotices.length > 0 && <span>{pendingNotices.length} pending</span>}
                </div>
                {pendingNotices.length ? (
                  pendingNotices.map((item) => (
                    <button
                      className="employee-notification-item"
                      key={item.code}
                      onClick={() => changePage("Notices to me")}
                    >
                      <span className="employee-notification-item-icon">
                        <FileSignature size={16} />
                      </span>
                      <span>
                        <strong>Notice to Explain</strong>
                        <small>{item.code} · Written explanation requested</small>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="employee-notification-empty">You’re all caught up.</p>
                )}
              </div>
            )}
          </div>
          <span className="employee-role-pill">Employee</span>
          <span className="employee-user-id">{profile.id}</span>
          <button
            className="employee-account-switch"
            type="button"
            onClick={switchEmployee}
            aria-label={`Switch demo employee from ${profile.name}`}
            title="Switch demo employee"
          >
            <Avatar name={profile.name} size="sm" />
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
          aria-label="Open employee navigation"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={20} />
        </button>
      </header>

      <div className="employee-layout">
        <aside className={`employee-sidebar ${mobileMenu ? "employee-sidebar-open" : ""}`}>
          <div className="employee-sidebar-workspace">
            <span className="employee-workspace-mark">N</span>
            <span>
              <strong>Northstar Studio</strong>
              <small>Demo workspace</small>
            </span>
          </div>
          <p className="employee-nav-caption">WORKSPACE</p>
          <nav className="employee-nav" aria-label="Employee workspace">
            {employeeNav.map(({ label, icon: Icon }) => (
              <button
                className={`employee-nav-item ${activePage === label ? "employee-nav-active" : ""}`}
                key={label}
                type="button"
                aria-current={activePage === label ? "page" : undefined}
                onClick={() => changePage(label)}
              >
                <Icon size={18} strokeWidth={1.85} />
                <span>{label}</span>
                {label === "Notices to me" && pendingNotices.length > 0 && (
                  <span className="employee-nav-count">{pendingNotices.length}</span>
                )}
              </button>
            ))}
          </nav>
          <p className="employee-nav-caption employee-reference-caption">REFERENCE</p>
          <nav className="employee-nav" aria-label="Reference links">
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setResource("Code of Conduct")}
            >
              <BookOpen size={18} strokeWidth={1.85} />
              <span>Code of Conduct</span>
            </button>
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setResource("Sanction Table")}
            >
              <Scale size={18} strokeWidth={1.85} />
              <span>Sanction Table</span>
            </button>
          </nav>
          <div className="employee-sidebar-footer">
            <button
              className={`employee-nav-item ${activePage === "Settings" ? "employee-nav-active" : ""}`}
              type="button"
              aria-current={activePage === "Settings" ? "page" : undefined}
              onClick={() => {
                setSettingsSection("Profile");
                changePage("Settings");
              }}
            >
              <Settings2 size={18} strokeWidth={1.85} />
              <span>Settings</span>
            </button>
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => notify("Help and support is a demo placeholder.")}
            >
              <CircleHelp size={18} strokeWidth={1.85} />
              <span>Help & support</span>
            </button>
            <div className="employee-sidebar-profile">
              <Avatar name={profile.name} size="sm" />
              <span>
                <strong>{profile.name}</strong>
                <small>{profile.department} · Employee</small>
              </span>
              <span className="employee-profile-id">{profile.id}</span>
            </div>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="employee-mobile-backdrop"
            type="button"
            aria-label="Close employee navigation"
            onClick={() => setMobileMenu(false)}
          />
        )}

        <main className="employee-main">
          <div className="employee-page-content">
            {activePage === "Dashboard" && (
              <EmployeeOverview
                profile={profile}
                reports={myReports}
                casesForView={visibleCases}
                pendingNoticeCount={pendingNotices.length}
                submittedCodes={submittedExplanations}
                activities={recentActivities}
                onNavigate={changePage}
                onOpenCase={setSelectedCase}
                onCopyCode={copyCode}
              />
            )}
            {activePage === "File a report" && (
              <EmployeeReportForm key={profile.id} profile={profile} onSubmit={submitReport} />
            )}
            {activePage === "Track by code" && (
              <EmployeeTrackView
                cases={visibleCases}
                profile={profile}
                onOpenCase={setSelectedCase}
                onCopyCode={copyCode}
              />
            )}
            {activePage === "Notices to me" && (
              <EmployeeNotices
                notices={notices}
                submittedCodes={submittedExplanations}
                onOpenCase={setSelectedCase}
                onSubmitExplanation={setExplanationCase}
                onViewPrint={setPreviewNotice}
              />
            )}
            {activePage === "Settings" && (
              <EmployeeSettings
                profile={profile}
                active={settingsSection}
                onChange={setSettingsSection}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>

      {selectedCase && (
        <EmployeeCaseModal
          key={selectedCase.code}
          item={selectedCase}
          profile={profile}
          onClose={() => setSelectedCase(null)}
          onCopyCode={copyCode}
          onViewPrint={setPreviewNotice}
        />
      )}
      {explanationCase && explanationCase.notice && (
        <Modal title="Submit written explanation" onClose={closeExplanation}>
          <form className="employee-explanation-form" onSubmit={submitExplanation}>
            <p>
              Your response for <strong>{explanationCase.code}</strong> is a local demo entry only.
            </p>
            <label className="field">
              <span className="field-label">Your explanation</span>
              <textarea
                className="input employee-textarea"
                value={explanation}
                maxLength={2000}
                minLength={10}
                required
                onChange={(event) => setExplanation(event.target.value)}
                placeholder="Share your response and any relevant context."
              />
            </label>
            <EvidenceUpload
              label="Supporting evidence (PDF or images, optional)"
              files={explanationEvidence}
              onChange={handleExplanationEvidence}
            />
            <label className="employee-signature-attachment">
              <input
                type="checkbox"
                checked={signatureAttached}
                onChange={(event) => setSignatureAttached(event.target.checked)}
              />
              <span className="employee-signature-attachment-copy">
                <strong>Attach demo eSignature</strong>
                <small>Signature preview only · Not a legally binding signature</small>
              </span>
              <span className="employee-signature-script">{profile.name}</span>
            </label>
            <div className="employee-form-footer">
              <span>
                {explanation.length} / 2000 characters · Minimum 10 · {explanationEvidence.length}{" "}
                attachment{explanationEvidence.length === 1 ? "" : "s"}
              </span>
              <Button type="submit" disabled={explanation.trim().length < 10 || !signatureAttached}>
                Submit explanation <ArrowRight size={15} />
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {previewNotice?.notice && (
        <EmployeeNoticePreviewModal
          item={previewNotice}
          onClose={() => setPreviewNotice(null)}
          onPrint={() => window.print()}
        />
      )}
      {resource && (
        <Modal title={resource} onClose={() => setResource(null)}>
          <div className="employee-resource-preview">
            <BookOpen size={23} />
            <p>
              This reference link is available in the prototype, but no organization-specific{" "}
              {resource.toLowerCase()} document is connected.
            </p>
            <Button variant="secondary" onClick={() => setResource(null)}>
              Close
            </Button>
          </div>
        </Modal>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

function EmployeeOverview({
  profile,
  reports,
  casesForView,
  pendingNoticeCount,
  submittedCodes,
  activities,
  onNavigate,
  onOpenCase,
  onCopyCode,
}: {
  profile: EmployeeProfile;
  reports: EmployeeCase[];
  casesForView: EmployeeCase[];
  pendingNoticeCount: number;
  submittedCodes: string[];
  activities: (Activity & { caseCode: string })[];
  onNavigate: (page: EmployeePage) => void;
  onOpenCase: (item: EmployeeCase) => void;
  onCopyCode: (code: string) => void;
}) {
  const openCount = reports.filter((item) => item.status !== "Closed").length;
  const closedCount = reports.filter((item) => item.status === "Closed").length;

  return (
    <>
      <div className="employee-page-heading">
        <div>
          <div className="employee-eyebrow">
            <span /> EMPLOYEE WORKSPACE
          </div>
          <h1>Good morning, {profile.name.split(/\s+/)[0]}!</h1>
          <p>A clear view of your reports and any actions that need your attention.</p>
        </div>
        <Button onClick={() => onNavigate("File a report")}>
          <FileText size={17} /> File a report
        </Button>
      </div>
      <div className="employee-overview-grid">
        <div className="employee-overview-main">
          <div className="employee-stats-grid">
            <Card className="employee-stat-card">
              <span className="employee-stat-icon employee-stat-blue">
                <FileText size={18} />
              </span>
              <span className="employee-stat-label">Open reports</span>
              <strong>{openCount}</strong>
              <small>Reports you filed that are still active</small>
            </Card>
            <Card className="employee-stat-card">
              <span className="employee-stat-icon employee-stat-amber">
                <FileSignature size={18} />
              </span>
              <span className="employee-stat-label">Awaiting explanation</span>
              <strong>{pendingNoticeCount}</strong>
              <small>Submit a written response when requested</small>
            </Card>
            <Card className="employee-stat-card">
              <span className="employee-stat-icon employee-stat-green">
                <CheckCircle2 size={18} />
              </span>
              <span className="employee-stat-label">Closed reports</span>
              <strong>{closedCount}</strong>
              <small>Reports marked complete</small>
            </Card>
          </div>
          <Card className="employee-reports-card">
            <div className="employee-card-heading">
              <div>
                <h2>My reports & notices</h2>
                <p>Reports you filed and notices addressed to you are shown here.</p>
              </div>
              <button
                className="employee-text-link"
                type="button"
                onClick={() => onNavigate("Track by code")}
              >
                Track a case <ArrowRight size={15} />
              </button>
            </div>
            {casesForView.length ? (
              <div className="employee-case-list">
                {casesForView.map((item) => {
                  const status = getStatus(item, profile);
                  const isNotice = item.accusedId === profile.id && Boolean(item.notice);
                  const hasPendingNte =
                    isNotice &&
                    item.notice?.kind === "NTE" &&
                    item.notice.dueAt &&
                    !submittedCodes.includes(item.code);
                  return (
                    <article className="employee-case-row" key={item.code}>
                      <button
                        className="employee-case-open-area"
                        type="button"
                        aria-label={`Open ${item.code} ${item.category}`}
                        onClick={() => onOpenCase(item)}
                      >
                        <span className="employee-case-row-icon">
                          {isNotice ? <FileSignature size={18} /> : <FileText size={18} />}
                        </span>
                        <span className="employee-case-row-main">
                          <span className="employee-case-code-line">
                            <strong>{item.code}</strong>
                          </span>
                          <span>
                            {item.category} <span>·</span>{" "}
                            {isNotice ? "Notice to you" : `Against ${item.accusedName}`}
                          </span>
                          <small>Filed {formatDate(item.createdAt)}</small>
                        </span>
                        <span className="employee-case-tags">
                          <Badge tone={statusTone(status)}>
                            <span
                              className={`employee-status-dot employee-status-${statusTone(status)}`}
                            />
                            {status}
                          </Badge>
                          {hasPendingNte && item.notice?.dueAt && (
                            <SlaBadge dueAt={item.notice.dueAt} />
                          )}
                        </span>
                      </button>
                      <button
                        className="employee-copy-button"
                        type="button"
                        aria-label={`Copy case code ${item.code}`}
                        onClick={() => onCopyCode(item.code)}
                      >
                        <Copy size={14} />
                      </button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="employee-view-button"
                        onClick={() => onOpenCase(item)}
                      >
                        View
                      </Button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState title="No reports or notices yet">
                Reports you file and notices addressed to you will appear here.
              </EmptyState>
            )}
          </Card>
        </div>
        <Card className="employee-activity-card">
          <div className="employee-card-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Updates on reports and notices available to you.</p>
            </div>
          </div>
          {activities.length ? (
            <ol className="employee-activity-list">
              {activities.map((activity) => (
                <li key={activity.id}>
                  <span className="employee-activity-marker" />
                  <button
                    className="employee-activity-content"
                    type="button"
                    onClick={() => {
                      const item = casesForView.find((record) => record.code === activity.caseCode);
                      if (item) onOpenCase(item);
                      else onNavigate("Notices to me");
                    }}
                  >
                    <strong>{activity.text}</strong>
                    <span>{activity.caseCode}</span>
                    <small>{formatDateTime(activity.at)}</small>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Nothing here yet">
              Activity appears when there is an update to a report or notice available to you.
            </EmptyState>
          )}
          <div className="employee-activity-privacy">
            <ShieldCheck size={16} />
            <span>Private to your employee workspace</span>
          </div>
        </Card>
      </div>
    </>
  );
}

function EmployeeReportForm({
  profile,
  onSubmit,
}: {
  profile: EmployeeProfile;
  onSubmit: (draft: ReportDraft) => void;
}) {
  const [accused, setAccused] = useState("");
  const [category, setCategory] = useState("Fraud");
  const [subcategory, setSubcategory] = useState("Expense claims");
  const [categoryOther, setCategoryOther] = useState("");
  const [subcategoryOther, setSubcategoryOther] = useState("");
  const [department, setDepartment] = useState(profile.department);
  const [departmentOther, setDepartmentOther] = useState("");
  const [approver, setApprover] = useState("");
  const [incidentStart, setIncidentStart] = useState("");
  const [incidentEnd, setIncidentEnd] = useState("");
  const [isDateRange, setIsDateRange] = useState(false);
  const [location, setLocation] = useState("");
  const [personsInvolved, setPersonsInvolved] = useState("");
  const [sourceOfKnowledge, setSourceOfKnowledge] = useState("");
  const [sourceOther, setSourceOther] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceNames, setEvidenceNames] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const today = localDateValue();
  const personOptions = employeeDirectory
    .filter((item) => item.id !== profile.id)
    .map((item) => `${item.name} — ${item.id} · ${item.role}`);
  const categoryValue = category === "Other" ? categoryOther.trim() : category.trim();
  const subcategoryValue = subcategory === "Other" ? subcategoryOther.trim() : subcategory.trim();
  const selectedPerson = employeeDirectory.find(
    (item) => `${item.name} — ${item.id} · ${item.role}` === accused,
  );
  const sourceValue = sourceOfKnowledge === "Other" ? sourceOther.trim() : sourceOfKnowledge;
  const departmentValue = department === "Other" ? departmentOther.trim() : department;
  const dateIsValid =
    Boolean(incidentStart) &&
    (!isDateRange ||
      (Boolean(incidentEnd) && incidentEnd >= incidentStart && incidentEnd <= today));
  const formIsValid = Boolean(
    selectedPerson &&
    approverOptions.includes(approver) &&
    categoryValue &&
    subcategoryValue &&
    departmentValue &&
    departmentOptions.includes(department) &&
    dateIsValid &&
    location.trim() &&
    personsInvolved.trim() &&
    knowledgeOptions.includes(sourceOfKnowledge) &&
    sourceValue &&
    description.trim().length >= 10,
  );

  const handleEvidence = (event: ChangeEvent<HTMLInputElement>) => {
    setEvidenceNames(Array.from(event.target.files ?? []).map((file) => file.name));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formIsValid || !selectedPerson) {
      setFormError("Complete the required fields and check the incident dates before submitting.");
      return;
    }
    onSubmit({
      accusedId: selectedPerson.id,
      accusedName: selectedPerson.name,
      category: categoryValue,
      subcategory: subcategoryValue,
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
      <div className="employee-page-heading employee-form-heading">
        <div>
          <div className="employee-eyebrow">
            <span /> NEW CONFIDENTIAL REPORT
          </div>
          <h1>File a report</h1>
          <p>Share what happened. Required fields help route your report for review.</p>
        </div>
      </div>
      <Card className="employee-report-card">
        <div className="employee-confidentiality-banner" role="note">
          <ShieldCheck size={19} />
          <span>
            Your identity is recorded for HR/Approver review, but remains hidden from the accused.
          </span>
        </div>
        <form className="employee-report-form" onSubmit={handleSubmit}>
          <div className="employee-report-grid">
            <SearchableSelect
              label="Who are you reporting?"
              options={personOptions}
              placeholder="Search name, user ID, or role"
              value={accused}
              onChange={setAccused}
            />
            <SearchableSelect
              label="Approver"
              options={approverOptions}
              placeholder="Search approvers"
              value={approver}
              onChange={setApprover}
            />
            <SearchableSelect
              label="Category"
              options={categoryOptions}
              placeholder="Search categories"
              value={category}
              onChange={(nextCategory) => {
                setCategory(nextCategory);
                setSubcategory(subcategoryOptions[nextCategory]?.[0] ?? "");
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
                placeholder="Describe the category"
                required
              />
            )}
            {subcategory === "Other" && (
              <Input
                label="Specify subcategory"
                value={subcategoryOther}
                onChange={(event) => setSubcategoryOther(event.target.value)}
                placeholder="Describe the subcategory"
                required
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
                placeholder="Enter department"
                required
              />
            )}
            <div className="employee-date-field">
              <Input
                label={isDateRange ? "Incident start date" : "Incident date"}
                type="date"
                max={today}
                value={incidentStart}
                onChange={(event) => {
                  setIncidentStart(event.target.value);
                  if (incidentEnd && event.target.value > incidentEnd) setIncidentEnd("");
                }}
                required
              />
              {isDateRange && (
                <Input
                  label="Incident end date"
                  type="date"
                  min={incidentStart || undefined}
                  max={today}
                  value={incidentEnd}
                  onChange={(event) => setIncidentEnd(event.target.value)}
                  required
                />
              )}
              <label className="employee-check-row">
                <input
                  type="checkbox"
                  checked={isDateRange}
                  onChange={(event) => {
                    setIsDateRange(event.target.checked);
                    setIncidentEnd("");
                  }}
                />
                <span>This incident occurred over a date range</span>
              </label>
            </div>
            <Input
              label="Incident location"
              placeholder="Office, site, or online channel"
              maxLength={200}
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              required
            />
            <Input
              label="Persons involved"
              placeholder="Names or roles, if known"
              value={personsInvolved}
              onChange={(event) => setPersonsInvolved(event.target.value)}
              required
            />
            <div className="employee-source-field">
              <SearchableSelect
                label="Source of knowledge"
                options={knowledgeOptions}
                placeholder="Search how you learned about this"
                value={sourceOfKnowledge}
                onChange={setSourceOfKnowledge}
              />
              {sourceOfKnowledge === "Other" && (
                <Input
                  label="Specify source"
                  value={sourceOther}
                  onChange={(event) => setSourceOther(event.target.value)}
                  placeholder="Describe your source"
                  required
                />
              )}
            </div>
          </div>
          <label className="field employee-description-field">
            <span className="field-label">What happened?</span>
            <textarea
              className="input employee-textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what happened, when it occurred, and any relevant context."
              minLength={10}
              maxLength={2000}
              required
            />
            <span className="employee-character-count">
              {description.length} characters · Minimum 10 · Maximum 2,000
            </span>
          </label>
          <EvidenceUpload
            label="Evidence files (PDF or images, optional)"
            files={evidenceNames}
            onChange={handleEvidence}
          />
          {formError && (
            <p className="employee-form-error" role="alert">
              {formError}
            </p>
          )}
          <div className="employee-report-actions">
            <p>Prototype demo only · No report or attachment is sent to a server.</p>
            <Button type="submit" disabled={!formIsValid}>
              Submit confidential report <ArrowRight size={16} />
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

function EvidenceUpload({
  label,
  files,
  onChange,
}: {
  label: string;
  files: string[];
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const inputId = useId();
  return (
    <div className="employee-evidence-field">
      <span className="field-label">{label}</span>
      <label className="employee-upload-dropzone" htmlFor={inputId}>
        <input
          id={inputId}
          type="file"
          accept="application/pdf,image/*"
          multiple
          onChange={onChange}
        />
        <span className="employee-upload-icon">
          <Upload size={19} />
        </span>
        <span>
          <strong>Choose files to attach</strong>
          <small>Files stay in this browser demo; nothing is uploaded.</small>
        </span>
      </label>
      {files.length > 0 && (
        <ul className="employee-evidence-list">
          {files.map((fileName, index) => (
            <li key={`${fileName}-${index}`}>
              <ClipboardCheck size={14} />
              {fileName}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmployeeTrackView({
  cases,
  profile,
  onOpenCase,
  onCopyCode,
}: {
  cases: EmployeeCase[];
  profile: EmployeeProfile;
  onOpenCase: (item: EmployeeCase) => void;
  onCopyCode: (code: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sortOrder, setSortOrder] = useState("Newest first");
  const filteredCases = useMemo(() => {
    const search = query.trim().toLowerCase();
    return cases
      .filter((item) => {
        const status = getStatus(item, profile);
        const matchesSearch =
          !search ||
          `${item.code} ${item.category} ${item.subcategory}`.toLowerCase().includes(search);
        const matchesStatus = statusFilter === "All statuses" || status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((left, right) =>
        sortOrder === "Oldest first"
          ? left.createdAt.localeCompare(right.createdAt)
          : right.createdAt.localeCompare(left.createdAt),
      );
  }, [cases, profile, query, sortOrder, statusFilter]);
  const requestedCode = query.match(/WB-\d{4}-\d{4}/i)?.[0].toUpperCase();
  const isRestrictedCode =
    Boolean(requestedCode) && !cases.some((item) => item.code === requestedCode);

  return (
    <>
      <div className="employee-page-heading employee-form-heading">
        <div>
          <div className="employee-eyebrow">
            <span /> CASE LOOKUP
          </div>
          <h1>Track by code</h1>
          <p>Search reports and notices available to your employee account.</p>
        </div>
      </div>
      <Card className="employee-track-card">
        <div className="employee-track-search">
          <SearchableSelect
            label="Search or select a case"
            options={cases.map((item) => `${item.code} · ${item.category}`)}
            placeholder="e.g. WB-2026-0001"
            value={query}
            onChange={setQuery}
          />
          <Select
            label="Status"
            options={["All statuses", "In progress", "Pending review", "NTE issued", "Closed"]}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          />
          <Select
            label="Sort"
            options={["Newest first", "Oldest first"]}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
          />
        </div>
        <div className="employee-track-list-heading">
          <div>
            <h2>Your reports and notices</h2>
            <p>
              {filteredCases.length} item{filteredCases.length === 1 ? "" : "s"} available
            </p>
          </div>
          <span className="employee-private-label">
            <ShieldCheck size={15} /> Private to you
          </span>
        </div>
        {filteredCases.length ? (
          <div className="employee-track-list">
            {filteredCases.map((item) => {
              const status = getStatus(item, profile);
              return (
                <article className="employee-track-row" key={item.code}>
                  <div className="employee-case-row-icon">
                    {item.accusedId === profile.id ? (
                      <FileSignature size={18} />
                    ) : (
                      <FileText size={18} />
                    )}
                  </div>
                  <div className="employee-track-row-main">
                    <strong>{item.code}</strong>
                    <span>
                      {item.category} ·{" "}
                      {item.accusedId === profile.id ? "Notice to you" : "Your report"}
                    </span>
                    <small>Updated {formatDate(item.createdAt)}</small>
                  </div>
                  <Badge tone={statusTone(status)}>{status}</Badge>
                  <button
                    className="employee-copy-button"
                    type="button"
                    aria-label={`Copy case code ${item.code}`}
                    onClick={() => onCopyCode(item.code)}
                  >
                    <Copy size={15} />
                  </button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="employee-view-button"
                    onClick={() => onOpenCase(item)}
                  >
                    View
                  </Button>
                </article>
              );
            })}
          </div>
        ) : isRestrictedCode ? (
          <div className="employee-restricted-state" role="status">
            <ShieldCheck size={22} />
            <div>
              <h3>Restricted access</h3>
              <p>
                This case code is unavailable to your account. For privacy, case details and status
                are not shown.
              </p>
            </div>
          </div>
        ) : (
          <EmptyState title={cases.length ? "No matching cases" : "Nothing to track yet"}>
            {cases.length
              ? "Try another code or status filter."
              : "Reports you file and notices addressed to you will appear here."}
          </EmptyState>
        )}
      </Card>
    </>
  );
}

function EmployeeNotices({
  notices,
  submittedCodes,
  onOpenCase,
  onSubmitExplanation,
  onViewPrint,
}: {
  notices: EmployeeCase[];
  submittedCodes: string[];
  onOpenCase: (item: EmployeeCase) => void;
  onSubmitExplanation: (item: EmployeeCase) => void;
  onViewPrint: (item: EmployeeCase) => void;
}) {
  return (
    <>
      <div className="employee-page-heading employee-form-heading">
        <div>
          <div className="employee-eyebrow">
            <span /> EMPLOYEE NOTICES
          </div>
          <h1>Notices to me</h1>
          <p>Review formal notices addressed to you and respond when requested.</p>
        </div>
      </div>
      {notices.length ? (
        <div className="employee-notice-list">
          {notices.map((item) => {
            const notice = item.notice;
            if (!notice) return null;
            const submitted = notice.kind === "NTE" && submittedCodes.includes(item.code);
            const needsExplanation = notice.kind === "NTE" && !submitted;
            return (
              <article className="employee-notice-document" key={item.code}>
                <div className="employee-notice-document-header">
                  <div className="employee-notice-brand">
                    <span className="employee-notice-mark">
                      <Megaphone size={19} />
                    </span>
                    <strong>Hear.</strong>
                  </div>
                  <div className="employee-notice-organization">
                    <strong>Northstar Studio</strong>
                    <span>People & Workplace Relations</span>
                  </div>
                  <Badge tone={submitted ? "green" : needsExplanation ? "amber" : "blue"}>
                    {submitted
                      ? "Explanation submitted"
                      : needsExplanation
                        ? "Action required"
                        : "Decision issued"}
                  </Badge>
                </div>
                <div className="employee-notice-document-body">
                  <span className="employee-notice-kicker">
                    FORMAL EMPLOYEE NOTICE · {notice.kind}
                  </span>
                  <h2>{notice.title}</h2>
                  <div className="employee-notice-meta">
                    <span>
                      <small>Case code</small>
                      <strong>{item.code}</strong>
                    </span>
                    <span>
                      <small>{notice.kind === "NTE" ? "Issued" : "Decision date"}</small>
                      <strong>{formatDate(notice.issuedAt)}</strong>
                    </span>
                    <span>
                      <small>{notice.kind === "NTE" ? "Response due" : "Notice type"}</small>
                      <strong>
                        {notice.kind === "NTE" && notice.dueAt
                          ? formatDate(notice.dueAt)
                          : notice.kind}
                      </strong>
                    </span>
                  </div>
                  {needsExplanation && notice.dueAt && <SlaBadge dueAt={notice.dueAt} />}
                  <p className="employee-notice-salutation">Dear {item.accusedName},</p>
                  <p className="employee-notice-copy">{notice.body}</p>
                  {notice.kind === "NTE" ? (
                    <p className="employee-notice-copy">
                      Please submit your written explanation by the response date above. This
                      prototype document is sample content for demonstration only.
                    </p>
                  ) : (
                    <p className="employee-notice-copy">
                      This Notice of Decision closes the sample case. Contact your HR team through
                      the appropriate workplace process if you have questions.
                    </p>
                  )}
                  <div className="employee-notice-signature">
                    <strong>Hear. · People & Workplace Relations</strong>
                    <span className="employee-notice-signature-mark">Hear.</span>
                    <small>Northstar Studio · Demo workspace · Sample document</small>
                  </div>
                </div>
                <div className="employee-notice-actions">
                  <span>
                    <ShieldCheck size={15} /> Demo document · Visible only to you and authorized
                    reviewers.
                  </span>
                  <div>
                    <Button variant="secondary" onClick={() => onViewPrint(item)}>
                      View / Print
                    </Button>
                    <Button variant="secondary" onClick={() => onOpenCase(item)}>
                      View case
                    </Button>
                    {notice.kind === "NTE" && (
                      <Button disabled={submitted} onClick={() => onSubmitExplanation(item)}>
                        {submitted ? "Explanation submitted" : "Submit Written Explanation"}
                        {!submitted && <ArrowRight size={15} />}
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Card className="employee-notices-empty">
          <EmptyState title="Nothing here yet">
            Notices issued to you will appear here. If you are asked to respond, you can submit a
            written explanation from the notice.
          </EmptyState>
        </Card>
      )}
    </>
  );
}

function EmployeeSettings({
  profile,
  active,
  onChange,
  onNotify,
}: {
  profile: EmployeeProfile;
  active: SettingsSection;
  onChange: (section: SettingsSection) => void;
  onNotify: (message: string) => void;
}) {
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [inAppNotifications, setInAppNotifications] = useState(true);
  const sections: SettingsSection[] = ["Profile", "Security", "Preferences", "eSignature"];

  return (
    <>
      <div className="employee-page-heading employee-form-heading">
        <div>
          <div className="employee-eyebrow">
            <span /> ACCOUNT
          </div>
          <h1>Settings</h1>
          <p>Manage your profile, security, preferences, and eSignature setup.</p>
        </div>
      </div>
      <div className="employee-settings-layout">
        <nav className="employee-settings-nav" aria-label="Settings sections">
          {sections.map((section) => (
            <button
              className={active === section ? "employee-settings-tab-active" : ""}
              key={section}
              type="button"
              aria-current={active === section ? "page" : undefined}
              onClick={() => onChange(section)}
            >
              {section === "Profile" && <Users size={17} />}
              {section === "Security" && <ShieldCheck size={17} />}
              {section === "Preferences" && <Settings2 size={17} />}
              {section === "eSignature" && <PenLine size={17} />}
              {section}
            </button>
          ))}
        </nav>
        <Card className="employee-settings-card">
          {active === "Profile" && (
            <>
              <div className="employee-settings-title">
                <h2>Profile information</h2>
                <p>Your demo profile details are shown below.</p>
              </div>
              <div className="employee-profile-summary">
                <Avatar name={profile.name} size="lg" />
                <div>
                  <strong>{profile.name}</strong>
                  <span>{profile.id} · Employee</span>
                </div>
              </div>
              <div className="employee-settings-details">
                <span>
                  <small>Work email</small>
                  <strong>{profile.email}</strong>
                </span>
                <span>
                  <small>Department</small>
                  <strong>{profile.department}</strong>
                </span>
              </div>
            </>
          )}
          {active === "Security" && (
            <div className="employee-settings-title">
              <h2>Security</h2>
              <p>
                This is a demo-only workspace. Sign-in is not connected to production authentication
                and does not protect real case data.
              </p>
              <div className="employee-settings-callout">
                <ShieldCheck size={18} />
                <span>
                  Passwords, MFA, and account recovery are not configured in this prototype.
                </span>
              </div>
            </div>
          )}
          {active === "Preferences" && (
            <>
              <div className="employee-settings-title">
                <h2>Preferences</h2>
                <p>Choose how this demo workspace displays notifications.</p>
              </div>
              <label className="employee-preference-row">
                <span>
                  <strong>Email notifications</strong>
                  <small>Demo preference only; no email is sent.</small>
                </span>
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(event) => setEmailNotifications(event.target.checked)}
                />
              </label>
              <label className="employee-preference-row">
                <span>
                  <strong>In-app notifications</strong>
                  <small>Show notice reminders in the workspace.</small>
                </span>
                <input
                  type="checkbox"
                  checked={inAppNotifications}
                  onChange={(event) => setInAppNotifications(event.target.checked)}
                />
              </label>
            </>
          )}
          {active === "eSignature" && (
            <>
              <div className="employee-settings-title">
                <h2>eSignature</h2>
                <p>Set up an eSignature for future acknowledgment and document workflows.</p>
              </div>
              <div className="employee-signature-status">
                <span className="employee-signature-icon">
                  <PenLine size={20} />
                </span>
                <span>
                  <strong>Not set up</strong>
                  <small>No signature is saved in this prototype.</small>
                </span>
                <Button
                  variant="secondary"
                  onClick={() => onNotify("eSignature setup is a demo placeholder.")}
                >
                  Set up eSignature
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}

function EmployeeCaseModal({
  item,
  profile,
  onClose,
  onCopyCode,
  onViewPrint,
}: {
  item: EmployeeCase;
  profile: EmployeeProfile;
  onClose: () => void;
  onCopyCode: (code: string) => void;
  onViewPrint: (item: EmployeeCase) => void;
}) {
  const [activeTab, setActiveTab] = useState<"Details" | "Documents" | "Chat">("Details");
  const caseTabs = ["Details", "Documents", "Chat"] as const;
  const isAccused = item.accusedId === profile.id;
  const status = getStatus(item, profile);
  const tabId = (tab: string) => `case-${item.code}-${tab.toLowerCase()}`;

  return (
    <Modal title={`Case ${item.code}`} onClose={onClose}>
      <div className="employee-case-modal-content">
        <div className="employee-case-modal-heading">
          <div>
            <span>{isAccused ? "Notice to you" : item.category}</span>
            <h3>{item.code}</h3>
          </div>
          <Badge tone={statusTone(status)}>{status}</Badge>
        </div>
        <button className="employee-modal-copy" type="button" onClick={() => onCopyCode(item.code)}>
          <Copy size={14} /> Copy case code
        </button>
        <div className="employee-case-tabs" role="tablist" aria-label="Case workspace sections">
          {caseTabs.map((tab, index) => (
            <button
              type="button"
              role="tab"
              id={`${tabId(tab)}-tab`}
              aria-controls={`${tabId(tab)}-panel`}
              aria-selected={activeTab === tab}
              className={activeTab === tab ? "employee-case-tab-active" : ""}
              key={tab}
              onClick={() => setActiveTab(tab)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                event.preventDefault();
                const nextIndex =
                  (index + (event.key === "ArrowRight" ? 1 : caseTabs.length - 1)) %
                  caseTabs.length;
                const nextTab = caseTabs[nextIndex] ?? caseTabs[0];
                setActiveTab(nextTab);
                document.getElementById(`${tabId(nextTab)}-tab`)?.focus();
              }}
            >
              {tab}
            </button>
          ))}
        </div>
        {caseTabs.map((tab) => (
          <section
            className="employee-case-tab-panel"
            id={`${tabId(tab)}-panel`}
            role="tabpanel"
            aria-labelledby={`${tabId(tab)}-tab`}
            hidden={activeTab !== tab}
            key={tab}
          >
            {tab === "Details" &&
              (isAccused ? (
                <div className="employee-case-private-notice">
                  <FileSignature size={19} />
                  <div>
                    <strong>{item.notice?.title ?? "Employee notice"}</strong>
                    <p>{item.notice?.body}</p>
                    {item.notice?.kind === "NTE" && item.notice.dueAt && (
                      <>
                        <small>Response due {formatDate(item.notice.dueAt)}</small>
                        <SlaBadge dueAt={item.notice.dueAt} />
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="employee-case-modal-details">
                    <span>
                      <small>Person reported</small>
                      <strong>{item.accusedName}</strong>
                    </span>
                    <span>
                      <small>Filed</small>
                      <strong>{formatDate(item.createdAt)}</strong>
                    </span>
                    <span>
                      <small>Incident date</small>
                      <strong>{item.incidentDate}</strong>
                    </span>
                    <span>
                      <small>Location</small>
                      <strong>{item.location}</strong>
                    </span>
                  </div>
                  <div className="employee-case-description">
                    <strong>Your report</strong>
                    <p>{item.description}</p>
                  </div>
                </>
              ))}
            {tab === "Documents" &&
              (isAccused && item.notice ? (
                <div className="employee-case-document-card">
                  <div>
                    <Badge tone={item.notice.kind === "NTE" ? "amber" : "blue"}>
                      {item.notice.kind}
                    </Badge>
                    <h4>{item.notice.title}</h4>
                    <p>{item.notice.body}</p>
                    {item.notice.kind === "NTE" && item.notice.dueAt && (
                      <SlaBadge dueAt={item.notice.dueAt} />
                    )}
                  </div>
                  <Button variant="secondary" onClick={() => onViewPrint(item)}>
                    View / Print
                  </Button>
                </div>
              ) : item.evidenceNames.length > 0 && !isAccused ? (
                <div className="employee-case-document-card">
                  <div>
                    <h4>Your submitted evidence</h4>
                    <ul className="employee-evidence-list">
                      {item.evidenceNames.map((fileName, index) => (
                        <li key={`${fileName}-${index}`}>{fileName}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <EmptyState title="No documents available">
                  Documents will appear here when they are shared with your account.
                </EmptyState>
              ))}
            {tab === "Chat" && (
              <EmptyState title="No case chat messages">
                This demo case has no conversation attached. Case conversations are limited to
                authorized participants.
              </EmptyState>
            )}
          </section>
        ))}
        <div className="employee-case-modal-footer">
          <ShieldCheck size={15} />
          <span>
            Your identity and report details are handled according to the demo visibility rules.
          </span>
        </div>
      </div>
    </Modal>
  );
}

function EmployeeNoticePreviewModal({
  item,
  onClose,
  onPrint,
}: {
  item: EmployeeCase;
  onClose: () => void;
  onPrint: () => void;
}) {
  const notice = item.notice;
  if (!notice) return null;

  return (
    <Modal
      title={`View / Print ${notice.kind}`}
      className="employee-notice-preview-modal"
      onClose={onClose}
    >
      <article className="employee-notice-print-paper">
        <header className="employee-notice-print-header">
          <div className="employee-notice-brand">
            <span className="employee-notice-mark">
              <Megaphone size={18} />
            </span>
            <strong>Hear.</strong>
          </div>
          <div>
            <strong>Northstar Studio</strong>
            <span>People & Workplace Relations</span>
          </div>
        </header>
        <div className="employee-notice-print-body">
          <span className="employee-notice-kicker">FORMAL EMPLOYEE NOTICE · {notice.kind}</span>
          <h2>{notice.title}</h2>
          <div className="employee-notice-print-meta">
            <span>
              <small>Case code</small>
              <strong>{item.code}</strong>
            </span>
            <span>
              <small>To</small>
              <strong>{item.accusedName}</strong>
            </span>
            <span>
              <small>{notice.kind === "NTE" ? "Response due" : "Decision date"}</small>
              <strong>
                {formatDate(notice.kind === "NTE" && notice.dueAt ? notice.dueAt : notice.issuedAt)}
              </strong>
            </span>
          </div>
          {notice.kind === "NTE" && notice.dueAt && <SlaBadge dueAt={notice.dueAt} />}
          <p>Dear {item.accusedName},</p>
          <p>{notice.body}</p>
          <p>
            {notice.kind === "NTE"
              ? "Please provide a written response by the date above. This is sample prototype content only."
              : "This sample decision closes the demo case. This is prototype content only."}
          </p>
          <div className="employee-notice-print-signature">
            <span>Respectfully,</span>
            <strong>Hear. · People & Workplace Relations</strong>
            <small>Northstar Studio · Demo workspace</small>
          </div>
        </div>
      </article>
      <div className="employee-notice-preview-actions">
        <span>Sample document · Not an official or legally binding notice.</span>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button onClick={onPrint}>
          <Printer size={15} /> Print
        </Button>
      </div>
    </Modal>
  );
}
