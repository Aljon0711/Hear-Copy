import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
} from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Copy,
  FileCheck2,
  FileSignature,
  FileText,
  FileUp,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Megaphone,
  MessageSquareText,
  Paperclip,
  Scale,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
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

type ApproverPage =
  | "Approval queue"
  | "My reports"
  | "File a report"
  | "Track by code"
  | "Notices to me"
  | "Settings";
type RecordKind = "Report" | "NTE" | "NOD";
type RecordStatus = "Pending Approval" | "Approved" | "Rejected" | "Submitted to HR";
type ApproverRecord = {
  id: string;
  caseCode: string;
  kind: RecordKind;
  subject: string;
  category: string;
  subcategory: string;
  reporterId: string;
  reporterLabel: string;
  accusedId: string;
  accusedName: string;
  status: RecordStatus;
  submittedBy: string;
  submittedAt: string;
  incidentDate: string;
  location: string;
  description: string;
  evidenceNames: string[];
  rejectionReason?: string;
};
type ApproverDraft = {
  category: string;
  subcategory: string;
  department: string;
  reportedPerson: string;
  approver: string;
  incidentDate: string;
  incidentEndDate: string;
  location: string;
  personsInvolved: string;
  source: string;
  description: string;
  evidenceNames: string[];
};
type ApproverActivity = { id: string; label: string; code: string; at: string };
type SettingsTab = "Profile" | "Security" | "Preferences" | "eSignature";
type WorkspaceTab = "Details" | "Documents" | "Activity";

const approverId = "APR-001";
const approverName = "Paula Lim";
const approverEmail = "approver@hear.demo";
const approverPill = "Approver 1";
const today = new Date().toISOString().slice(0, 10);
const peopleOptions = [
  "Ethan Cruz — EMP-001 · Employee",
  "Leo Garcia — EMP-003 · Employee",
  "Mia Santos — EMP-002 · Employee",
  "Hannah Reyes — HR-001 · HR",
  "Alex Admin — ADM-001 · System Admin",
  "Maria Santos — APR-002 · Approver",
];
const approverOptions = [
  "Approver #2 – Maria Santos (APR-002)",
  "Approver #3 – Daniel Wu (APR-003)",
];
const categories = ["Fraud", "Harassment", "Discrimination", "Safety", "Conduct", "Other"];
const subcategories: Record<string, string[]> = {
  Fraud: ["Expense claims", "Procurement", "Financial records", "Other"],
  Harassment: ["Verbal harassment", "Written harassment", "Unwanted contact", "Other"],
  Discrimination: ["Unequal treatment", "Retaliation", "Other"],
  Safety: ["Workplace hazard", "Unsafe behavior", "Other"],
  Conduct: ["Policy violation", "Unprofessional conduct", "Other"],
  Other: ["Other"],
};
const departments = ["Sales", "Finance", "Operations", "People", "IT", "Legal", "Other"];
const sources = ["Direct Witness", "Audit Review", "Document Discovery", "Other"];

const initialRecords: ApproverRecord[] = [
  {
    id: "approval-report-0002",
    caseCode: "WB-2026-0002",
    kind: "Report",
    subject: "Workplace conduct concern",
    category: "Harassment",
    subcategory: "Verbal harassment",
    reporterId: "USR-003",
    reporterLabel: "Protected Reporter (USR-003)",
    accusedId: "EMP-001",
    accusedName: "Ethan Cruz",
    status: "Pending Approval",
    submittedBy: "Hannah Reyes · HR",
    submittedAt: "Nov 25, 2026",
    incidentDate: "Nov 18, 2026",
    location: "Northstar Studio office",
    description:
      "A team member raised a concern about repeated comments during a project meeting. The report is awaiting an independent review.",
    evidenceNames: ["meeting-notes.pdf"],
  },
  {
    id: "approval-conflict-0003",
    caseCode: "WB-2026-0003",
    kind: "Report",
    subject: "Restricted case assignment",
    category: "Conduct",
    subcategory: "Policy violation",
    reporterId: "USR-014",
    reporterLabel: "Protected Reporter (USR-014)",
    accusedId: approverId,
    accusedName: approverName,
    status: "Pending Approval",
    submittedBy: "Hannah Reyes · HR",
    submittedAt: "Nov 24, 2026",
    incidentDate: "Nov 20, 2026",
    location: "Northstar Studio",
    description:
      "This mock record demonstrates the conflict-of-interest guardrail for a case involving the assigned approver.",
    evidenceNames: [],
  },
  {
    id: "approval-nte-0001",
    caseCode: "WB-2026-0001",
    kind: "NTE",
    subject: "Notice to Explain",
    category: "Fraud",
    subcategory: "Expense claims",
    reporterId: "EMP-001",
    reporterLabel: "Protected Reporter (EMP-001)",
    accusedId: "EMP-003",
    accusedName: "Leo Garcia",
    status: "Pending Approval",
    submittedBy: "Hannah Reyes · HR",
    submittedAt: "Nov 26, 2026",
    incidentDate: "Nov 21, 2026",
    location: "Northstar Studio office",
    description:
      "A concern has been raised regarding expense reimbursement records. Please provide a written explanation and any supporting documents within five calendar days.",
    evidenceNames: ["expense-receipts.pdf", "approval-records.png"],
  },
  {
    id: "approver-own-report",
    caseCode: "WB-2026-0004",
    kind: "Report",
    subject: "Workplace safety concern",
    category: "Safety",
    subcategory: "Workplace hazard",
    reporterId: approverId,
    reporterLabel: approverName,
    accusedId: "EMP-002",
    accusedName: "Mia Santos",
    status: "Submitted to HR",
    submittedBy: approverName,
    submittedAt: "Nov 22, 2026",
    incidentDate: "Nov 20, 2026",
    location: "Main Office",
    description:
      "A sample report filed by the current approver for the My reports and Track by code screens.",
    evidenceNames: [],
  },
];

const initialActivities: ApproverActivity[] = [
  {
    id: "activity-1",
    label: "NTE submitted for approval",
    code: "WB-2026-0001",
    at: "Today · 9:15 AM",
  },
  {
    id: "activity-2",
    label: "Report assigned for review",
    code: "WB-2026-0002",
    at: "Yesterday · 3:40 PM",
  },
  { id: "activity-3", label: "Report approved", code: "WB-2026-0007", at: "Nov 23, 2026" },
];

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${value}T12:00:00`),
  );
const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const hasConflict = (record: ApproverRecord) =>
  record.reporterId === approverId || record.accusedId === approverId;
const statusTone = (status: RecordStatus): "blue" | "green" | "amber" | "neutral" =>
  status === "Approved"
    ? "green"
    : status === "Pending Approval"
      ? "amber"
      : status === "Rejected"
        ? "neutral"
        : "blue";

export function ApproverWorkspace({
  accountName,
  onRoleChange,
  onExit,
}: {
  accountName: string;
  onRoleChange: (role: "HR" | "Employee" | "Approver" | "Admin") => void;
  onExit: () => void;
}) {
  const [activePage, setActivePage] = useState<ApproverPage>("Approval queue");
  const [records, setRecords] = useState(initialRecords);
  const [activities, setActivities] = useState(initialActivities);
  const [query, setQuery] = useState("");
  const [trackQuery, setTrackQuery] = useState("");
  const [trackStatus, setTrackStatus] = useState("All statuses");
  const [trackSort, setTrackSort] = useState("Newest first");
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [approvalRecordId, setApprovalRecordId] = useState<string | null>(null);
  const [rejectionRecordId, setRejectionRecordId] = useState<string | null>(null);
  const [approvalConfirmed, setApprovalConfirmed] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [signatureSaved, setSignatureSaved] = useState(true);
  const [signatureSource, setSignatureSource] = useState("Saved demo signature · Paula Lim");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("Profile");
  const [reference, setReference] = useState<"Code of Conduct" | "Sanction Table" | null>(null);
  const [toast, setToast] = useState("");

  const pendingRecords = records.filter((record) => record.status === "Pending Approval");
  const pendingReports = pendingRecords.filter((record) => record.kind === "Report");
  const pendingNotices = pendingRecords.filter(
    (record) => record.kind === "NTE" || record.kind === "NOD",
  );
  const selectedRecord = records.find((record) => record.id === selectedRecordId) ?? null;
  const approvalRecord = records.find((record) => record.id === approvalRecordId) ?? null;
  const rejectionRecord = records.find((record) => record.id === rejectionRecordId) ?? null;

  const visibleQueue = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return pendingReports.filter((record) =>
      `${record.caseCode} ${record.category} ${record.subject} ${record.accusedName} ${record.reporterLabel}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [pendingReports, query]);
  const trackOptions = records.map((record) => `${record.caseCode} · ${record.kind}`);
  const matchingTracked = useMemo(() => {
    const normalized = trackQuery.trim().toLowerCase();
    const filtered = records.filter((record) => {
      const matchesQuery =
        !normalized ||
        `${record.caseCode} · ${record.kind} ${record.subject} ${record.category}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = trackStatus === "All statuses" || record.status === trackStatus;
      return matchesQuery && matchesStatus;
    });
    return filtered.sort((left, right) =>
      trackSort === "Newest first"
        ? right.submittedAt.localeCompare(left.submittedAt)
        : left.caseCode.localeCompare(right.caseCode),
    );
  }, [records, trackQuery, trackStatus, trackSort]);

  const notify = (message: string) => setToast(message);
  const navigate = (page: ApproverPage) => {
    setActivePage(page);
    setMobileMenu(false);
    setNotificationsOpen(false);
  };
  const appendActivity = (label: string, code: string) =>
    setActivities((current) => [
      { id: makeId("activity"), label, code, at: "Just now" },
      ...current,
    ]);
  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Case code ${code} copied.`);
    } catch {
      notify(`Could not copy the case code. Select and copy ${code} manually.`);
    }
  };
  const updateRecord = (recordId: string, update: Partial<ApproverRecord>) => {
    setRecords((current) =>
      current.map((record) => (record.id === recordId ? { ...record, ...update } : record)),
    );
  };
  const approve = () => {
    if (!approvalRecord || hasConflict(approvalRecord) || !signatureSaved || !approvalConfirmed) {
      return;
    }
    updateRecord(approvalRecord.id, { status: "Approved" });
    appendActivity(`${approvalRecord.kind} approved`, approvalRecord.caseCode);
    notify(`${approvalRecord.kind} for ${approvalRecord.caseCode} approved.`);
    setApprovalRecordId(null);
    setApprovalConfirmed(false);
    setSelectedRecordId(null);
  };
  const reject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rejectionRecord || hasConflict(rejectionRecord) || rejectionReason.trim().length < 10) {
      return;
    }
    updateRecord(rejectionRecord.id, {
      status: "Rejected",
      rejectionReason: rejectionReason.trim(),
    });
    appendActivity(`${rejectionRecord.kind} returned for revision`, rejectionRecord.caseCode);
    notify(`Rejection remarks sent to HR for ${rejectionRecord.caseCode}.`);
    setRejectionRecordId(null);
    setRejectionReason("");
    setSelectedRecordId(null);
  };
  const submitReport = (draft: ApproverDraft) => {
    const maxCode = records.reduce((highest, record) => {
      const number = Number(record.caseCode.slice(-4));
      return Number.isFinite(number) ? Math.max(highest, number) : highest;
    }, 0);
    const caseCode = `WB-2026-${String(maxCode + 1).padStart(4, "0")}`;
    const reported = peopleOptions.find((option) => option === draft.reportedPerson);
    const accusedName = reported?.split(" — ")[0] ?? draft.reportedPerson;
    const accusedId = reported?.split(" — ")[1]?.split(" · ")[0] ?? "USR-OTHER";
    const record: ApproverRecord = {
      id: makeId("approver-report"),
      caseCode,
      kind: "Report",
      subject: `${draft.category} concern`,
      category: draft.category,
      subcategory: draft.subcategory,
      reporterId: approverId,
      reporterLabel: accountName,
      accusedId,
      accusedName,
      status: "Submitted to HR",
      submittedBy: accountName,
      submittedAt: formatDate(today),
      incidentDate: draft.incidentEndDate
        ? `${formatDate(draft.incidentDate)} – ${formatDate(draft.incidentEndDate)}`
        : formatDate(draft.incidentDate),
      location: draft.location,
      description: draft.description,
      evidenceNames: draft.evidenceNames,
    };
    setRecords((current) => [record, ...current]);
    appendActivity("Report filed", caseCode);
    navigate("My reports");
    notify(`Mock report ${caseCode} submitted to HR.`);
  };

  return (
    <div className="employee-shell approver-workspace-shell">
      <header className="employee-header">
        <button className="employee-brand" onClick={onExit} aria-label="Return to Hear homepage">
          <span className="employee-brand-mark">
            <Megaphone size={19} strokeWidth={2.2} />
          </span>
          <span>
            Hear<span>.</span>
          </span>
        </button>
        <div className="employee-header-actions approver-header-actions">
          <div className="employee-notification-wrap">
            <button
              className="employee-icon-button"
              type="button"
              aria-label={`Notifications${pendingRecords.length ? `, ${pendingRecords.length} pending` : ""}`}
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Bell size={19} />
              {pendingRecords.length > 0 && (
                <span className="employee-notification-dot">{pendingRecords.length}</span>
              )}
            </button>
            {notificationsOpen && (
              <div
                className="employee-notification-popover"
                role="region"
                aria-label="Approver notifications"
              >
                <div className="employee-popover-heading">
                  <strong>Needs your review</strong>
                  <span>{pendingRecords.length} pending</span>
                </div>
                {pendingRecords.length ? (
                  pendingRecords.slice(0, 4).map((record) => (
                    <button
                      className="employee-notification-item"
                      key={record.id}
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        setSelectedRecordId(record.id);
                      }}
                    >
                      <span className="employee-notification-item-icon">
                        {record.kind === "Report" ? (
                          <FileText size={16} />
                        ) : (
                          <FileSignature size={16} />
                        )}
                      </span>
                      <span>
                        <strong>{record.caseCode}</strong>
                        <small>
                          {record.kind === "Report" ? "Report approval" : `${record.kind} approval`}
                        </small>
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="employee-notification-empty">You’re all caught up.</p>
                )}
              </div>
            )}
          </div>
          <span className="employee-role-pill">{approverPill}</span>
          <span className="employee-user-id">{approverId}</span>
          <label className="role-picker approver-role-picker">
            <span className="sr-only">Preview role</span>
            <select
              value="Approver"
              onChange={(event) =>
                onRoleChange(event.target.value as "HR" | "Employee" | "Approver" | "Admin")
              }
            >
              <option value="Approver">Approver</option>
              <option value="HR">HR</option>
              <option value="Employee">Employee</option>
              <option value="Admin">System Admin</option>
            </select>
            <ChevronDown size={14} />
          </label>
          <button className="employee-account-switch" type="button" aria-label="Approver account">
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
          aria-label="Open approver navigation"
          onClick={() => setMobileMenu(true)}
        >
          <Menu size={20} />
        </button>
      </header>
      <div className="employee-layout">
        <aside
          className={`employee-sidebar approver-sidebar ${mobileMenu ? "employee-sidebar-open" : ""}`}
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
          <nav className="employee-nav" aria-label="Approver workspace">
            <ApproverNavItem
              label="Approval queue"
              current={activePage}
              onClick={navigate}
              icon={<LayoutDashboard size={18} />}
              count={pendingRecords.length}
            />
            <ApproverNavItem
              label="My reports"
              current={activePage}
              onClick={navigate}
              icon={<FileText size={18} />}
            />
            <ApproverNavItem
              label="File a report"
              current={activePage}
              onClick={navigate}
              icon={<FileUp size={18} />}
            />
            <ApproverNavItem
              label="Track by code"
              current={activePage}
              onClick={navigate}
              icon={<Search size={18} />}
            />
            <ApproverNavItem
              label="Notices to me"
              current={activePage}
              onClick={navigate}
              icon={<FileSignature size={18} />}
              {...(pendingNotices.length > 0 ? { count: pendingNotices.length } : {})}
            />
          </nav>
          <p className="employee-nav-caption employee-reference-caption">REFERENCE</p>
          <nav className="employee-nav" aria-label="Reference links">
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setReference("Code of Conduct")}
            >
              <BookOpen size={18} />
              <span>Code of Conduct</span>
            </button>
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => setReference("Sanction Table")}
            >
              <Scale size={18} />
              <span>Sanction Table</span>
            </button>
          </nav>
          <div className="employee-sidebar-footer">
            <ApproverNavItem
              label="Settings"
              current={activePage}
              onClick={navigate}
              icon={<Settings2 size={18} />}
            />
            <button
              className="employee-nav-item"
              type="button"
              onClick={() => notify("Help and support is a demo placeholder.")}
            >
              <CircleHelp size={18} />
              <span>Help & support</span>
            </button>
            <div className="employee-sidebar-profile">
              <Avatar name={accountName} size="sm" />
              <span>
                <strong>{accountName}</strong>
                <small>Approver · Demo workspace</small>
              </span>
              <span className="employee-profile-id">{approverId}</span>
            </div>
          </div>
        </aside>
        {mobileMenu && (
          <button
            className="employee-mobile-backdrop"
            type="button"
            aria-label="Close approver navigation"
            onClick={() => setMobileMenu(false)}
          />
        )}
        <main className="employee-main">
          <div className="employee-page-content approver-page-content">
            {activePage === "Approval queue" && (
              <ApproverOverview
                accountName={accountName}
                records={records}
                queue={visibleQueue}
                query={query}
                activities={activities}
                onQueryChange={setQuery}
                onOpenRecord={setSelectedRecordId}
                onCopy={copyCode}
                onNavigate={navigate}
              />
            )}
            {activePage === "My reports" && (
              <ApproverRecordList
                title="My reports"
                subtitle="Reports you filed and their latest status."
                records={records.filter(
                  (record) => record.reporterId === approverId && record.kind === "Report",
                )}
                onOpen={setSelectedRecordId}
                onCopy={copyCode}
              />
            )}
            {activePage === "File a report" && <ApproverReportForm onSubmit={submitReport} />}
            {activePage === "Track by code" && (
              <ApproverTrack
                records={records}
                options={trackOptions}
                query={trackQuery}
                status={trackStatus}
                sort={trackSort}
                onQueryChange={setTrackQuery}
                onStatusChange={setTrackStatus}
                onSortChange={setTrackSort}
                onOpen={setSelectedRecordId}
                onCopy={copyCode}
              />
            )}
            {activePage === "Notices to me" && (
              <ApproverRecordList
                title="Notices to me"
                subtitle="NTE and NOD documents submitted to your approval queue."
                records={records.filter((record) => record.kind === "NTE" || record.kind === "NOD")}
                onOpen={setSelectedRecordId}
                onCopy={copyCode}
              />
            )}
            {activePage === "Settings" && (
              <ApproverSettings
                accountName={accountName}
                userId={approverId}
                active={settingsTab}
                onChange={setSettingsTab}
                signatureSaved={signatureSaved}
                signatureSource={signatureSource}
                onSaveSignature={(source) => {
                  setSignatureSaved(true);
                  setSignatureSource(source);
                  notify("Demo eSignature saved for approval previews.");
                }}
                onNotify={notify}
              />
            )}
          </div>
        </main>
      </div>
      {selectedRecord && (
        <ApproverCaseWorkspace
          record={selectedRecord}
          signatureSaved={signatureSaved}
          signatureSource={signatureSource}
          onClose={() => setSelectedRecordId(null)}
          onCopy={copyCode}
          onApprove={() => {
            if (hasConflict(selectedRecord)) {
              notify("Conflict of interest: this item cannot be approved by your account.");
              return;
            }
            setApprovalRecordId(selectedRecord.id);
            setApprovalConfirmed(false);
          }}
          onReject={() => {
            if (hasConflict(selectedRecord)) {
              notify("Conflict of interest: this item cannot be rejected by your account.");
              return;
            }
            setRejectionRecordId(selectedRecord.id);
            setRejectionReason("");
          }}
        />
      )}
      {approvalRecord && (
        <Modal title={`Approve ${approvalRecord.kind}?`} onClose={() => setApprovalRecordId(null)}>
          <div className="approver-approval-confirm">
            <p>
              You are approving <strong>{approvalRecord.kind}</strong> for{" "}
              <strong>{approvalRecord.caseCode}</strong>. This is a mock workflow action.
            </p>
            <div
              className={`approver-signature-preview ${signatureSaved ? "" : "approver-signature-missing"}`}
            >
              <FileSignature size={18} />
              <span>
                <strong>{signatureSaved ? signatureSource : "No saved eSignature"}</strong>
                <small>Signature placement preview · Not a legal signature</small>
              </span>
            </div>
            <label className="approver-approval-checkbox">
              <input
                type="checkbox"
                checked={approvalConfirmed}
                onChange={(event) => setApprovalConfirmed(event.target.checked)}
              />
              <span>I Agree / I Approve this {approvalRecord.kind} for review.</span>
            </label>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setApprovalRecordId(null)}>
                Cancel
              </Button>
              <Button onClick={approve} disabled={!signatureSaved || !approvalConfirmed}>
                Approve <Check size={15} />
              </Button>
            </div>
            {!signatureSaved && (
              <p className="approver-form-error" role="alert">
                Set up an eSignature in Settings before approving.
              </p>
            )}
          </div>
        </Modal>
      )}
      {rejectionRecord && (
        <Modal title={`Reject ${rejectionRecord.kind}`} onClose={() => setRejectionRecordId(null)}>
          <form className="approver-rejection-form" onSubmit={reject}>
            <p>
              Add clear feedback for HR to revise the submission for{" "}
              <strong>{rejectionRecord.caseCode}</strong>.
            </p>
            <label className="field">
              <span className="field-label">Reason for rejection</span>
              <textarea
                className="input approver-textarea"
                minLength={10}
                maxLength={1000}
                required
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Explain what needs to be clarified or revised."
              />
            </label>
            <div className="approver-rejection-footer">
              <span>{rejectionReason.length} / 1000 characters · Minimum 10</span>
              <div className="modal-actions">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => setRejectionRecordId(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  disabled={rejectionReason.trim().length < 10}
                >
                  Send rejection
                </Button>
              </div>
            </div>
          </form>
        </Modal>
      )}
      {reference && (
        <Modal title={reference} onClose={() => setReference(null)}>
          <div className="approver-reference-content">
            {reference === "Code of Conduct" ? <BookOpen size={24} /> : <Scale size={24} />}
            <p>
              This prototype reference link is ready for an organization-specific{" "}
              {reference.toLowerCase()} document. No official policy document is connected.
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

function ApproverNavItem({
  label,
  current,
  onClick,
  icon,
  count,
}: {
  label: ApproverPage;
  current: ApproverPage;
  onClick: (page: ApproverPage) => void;
  icon: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      className={`employee-nav-item ${current === label ? "employee-nav-active" : ""}`}
      type="button"
      aria-current={current === label ? "page" : undefined}
      onClick={() => onClick(label)}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && count > 0 && <span className="employee-nav-count">{count}</span>}
    </button>
  );
}

function ApproverHeading({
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
    <div className="employee-page-heading approver-page-heading">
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

function ApproverOverview({
  accountName,
  records,
  queue,
  query,
  activities,
  onQueryChange,
  onOpenRecord,
  onCopy,
  onNavigate,
}: {
  accountName: string;
  records: ApproverRecord[];
  queue: ApproverRecord[];
  query: string;
  activities: ApproverActivity[];
  onQueryChange: (value: string) => void;
  onOpenRecord: (id: string) => void;
  onCopy: (code: string) => void;
  onNavigate: (page: ApproverPage) => void;
}) {
  const pendingReports = records.filter(
    (record) => record.kind === "Report" && record.status === "Pending Approval",
  );
  const pendingNotices = records.filter(
    (record) =>
      (record.kind === "NTE" || record.kind === "NOD") && record.status === "Pending Approval",
  );
  const closed = records.filter((record) => record.status === "Approved").length;
  const firstName = accountName.split(/\s+/)[0] ?? "Approver";
  return (
    <>
      <ApproverHeading
        eyebrow="APPROVER WORKSPACE"
        title={`Good morning, ${firstName}!`}
        subtitle="Review reports and HR notices with a clear, documented decision path."
        action={
          <Button onClick={() => onNavigate("File a report")}>
            <FileText size={16} /> File a report
          </Button>
        }
      />
      <div className="approver-overview-grid">
        <div className="approver-overview-main">
          <div className="approver-stat-grid">
            <ApproverStat
              icon={<FileCheck2 size={18} />}
              label="Reports to approve"
              value={pendingReports.length}
              tone="blue"
            />
            <ApproverStat
              icon={<Clock3 size={18} />}
              label="NTE / NOD to approve"
              value={pendingNotices.length}
              tone="green"
            />
            <ApproverStat
              icon={<CheckCircle2 size={18} />}
              label="Approved items"
              value={closed}
              tone="violet"
            />
          </div>
          <Card className="approver-queue-card">
            <div className="approver-card-heading">
              <div>
                <h2>Search approval queue</h2>
                <p>Reporter identities are protected in the approval list.</p>
              </div>
            </div>
            <label className="approver-queue-search">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">Search approval queue</span>
              <input
                aria-label="Search approval queue"
                placeholder="Case code, category, or keywords"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
              />
            </label>
            <div className="approver-queue-section">
              <div className="approver-section-title">
                <h3>Reports awaiting approval</h3>
                <span>{pendingReports.length} items</span>
              </div>
              {queue.length ? (
                <div className="approver-queue-list">
                  {queue.map((record) => (
                    <ApproverQueueRow
                      key={record.id}
                      record={record}
                      onOpen={onOpenRecord}
                      onCopy={onCopy}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState title="No reports match">Try another case code or keyword.</EmptyState>
              )}
            </div>
            <div className="approver-queue-section">
              <div className="approver-section-title">
                <h3>HR notices awaiting approval</h3>
                <span>{pendingNotices.length} items</span>
              </div>
              {pendingNotices.length ? (
                <div className="approver-queue-list">
                  {pendingNotices.map((record) => (
                    <ApproverQueueRow
                      key={record.id}
                      record={record}
                      onOpen={onOpenRecord}
                      onCopy={onCopy}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState title="Nothing pending">
                  New HR notices will appear here when submitted.
                </EmptyState>
              )}
            </div>
          </Card>
        </div>
        <Card className="approver-activity-card">
          <div className="approver-card-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Latest updates in your approval queue.</p>
            </div>
          </div>
          <div className="approver-activity-list">
            {activities.slice(0, 5).map((activity) => (
              <div className="approver-activity-row" key={activity.id}>
                <span>
                  <Activity size={15} />
                </span>
                <div>
                  <strong>{activity.label}</strong>
                  <small>
                    {activity.code} · {activity.at}
                  </small>
                </div>
              </div>
            ))}
          </div>
          <div className="approver-privacy-note">
            <ShieldCheck size={15} />
            <span>Reporter identity stays protected while you review.</span>
          </div>
        </Card>
      </div>
    </>
  );
}

function ApproverStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  tone: "blue" | "green" | "violet";
}) {
  return (
    <Card className="approver-stat-card">
      <span className={`approver-stat-icon approver-stat-${tone}`}>{icon}</span>
      <span className="approver-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>Assigned to you</small>
    </Card>
  );
}

function ApproverQueueRow({
  record,
  onOpen,
  onCopy,
}: {
  record: ApproverRecord;
  onOpen: (id: string) => void;
  onCopy: (code: string) => void;
}) {
  const conflict = hasConflict(record);
  return (
    <article className="approver-queue-row">
      <div className="approver-queue-primary">
        <div className="approver-queue-code-line">
          <strong>{record.caseCode}</strong>
          <button
            className="approver-copy-code"
            type="button"
            aria-label={`Copy case code ${record.caseCode}`}
            onClick={() => onCopy(record.caseCode)}
          >
            <Copy size={14} />
          </button>
          <span className="approver-queue-separator">·</span>
          <strong>
            {record.kind === "Report" ? record.category : `${record.kind} · ${record.subject}`}
          </strong>
        </div>
        <p>
          Reporter: <span>{record.reporterLabel}</span> <b>→</b> Accused: {record.accusedName}
        </p>
        <small>
          {record.submittedBy} · {record.submittedAt}
        </small>
      </div>
      <div className="approver-queue-actions">
        {conflict ? (
          <Badge tone="neutral">
            <LockKeyhole size={12} /> Conflict
          </Badge>
        ) : (
          <Badge tone={statusTone(record.status)}>{record.status}</Badge>
        )}
        <Button variant="secondary" size="sm" onClick={() => onOpen(record.id)}>
          View
        </Button>
      </div>
    </article>
  );
}

function ApproverRecordList({
  title,
  subtitle,
  records,
  onOpen,
  onCopy,
}: {
  title: string;
  subtitle: string;
  records: ApproverRecord[];
  onOpen: (id: string) => void;
  onCopy: (code: string) => void;
}) {
  return (
    <>
      <ApproverHeading eyebrow="APPROVER WORKSPACE" title={title} subtitle={subtitle} />
      <Card className="approver-record-list-card">
        <div className="approver-card-heading">
          <div>
            <h2>{title}</h2>
            <p>
              {records.length} record{records.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        {records.length ? (
          <div className="approver-queue-list">
            {records.map((record) => (
              <ApproverQueueRow key={record.id} record={record} onOpen={onOpen} onCopy={onCopy} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing here yet">New reports and notices will show here.</EmptyState>
        )}
      </Card>
    </>
  );
}

function ApproverTrack({
  records,
  options,
  query,
  status,
  sort,
  onQueryChange,
  onStatusChange,
  onSortChange,
  onOpen,
  onCopy,
}: {
  records: ApproverRecord[];
  options: string[];
  query: string;
  status: string;
  sort: string;
  onQueryChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onOpen: (id: string) => void;
  onCopy: (code: string) => void;
}) {
  const filtered = records
    .filter((record) => {
      const normalized = query.trim().toLowerCase();
      const matchesQuery =
        !normalized ||
        `${record.caseCode} · ${record.kind} ${record.subject} ${record.category}`
          .toLowerCase()
          .includes(normalized);
      const matchesStatus = status === "All statuses" || record.status === status;
      return matchesQuery && matchesStatus;
    })
    .sort((left, right) =>
      sort === "Newest first"
        ? right.submittedAt.localeCompare(left.submittedAt)
        : left.caseCode.localeCompare(right.caseCode),
    );
  return (
    <>
      <ApproverHeading
        eyebrow="CASE LOOKUP"
        title="Track by code"
        subtitle="Search your reports and assigned notices without memorizing a case number."
      />
      <Card className="approver-track-card">
        <div className="approver-track-controls">
          <SearchableSelect
            label="Search reports and notices"
            options={options}
            placeholder="Search by code, category, or notice type"
            value={query}
            onChange={onQueryChange}
          />
          <Select
            label="Status"
            options={[
              "All statuses",
              "Pending Approval",
              "Approved",
              "Rejected",
              "Submitted to HR",
            ]}
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
          />
          <Select
            label="Sort"
            options={["Newest first", "Case code"]}
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
          />
        </div>
        <div className="approver-track-list-heading">
          <div>
            <h2>Your reports and notices</h2>
            <p>{filtered.length} matching records</p>
          </div>
          <span className="approver-private-label">
            <ShieldCheck size={14} /> Protected demo records
          </span>
        </div>
        <div className="approver-track-list">
          {filtered.map((record) => (
            <article className="approver-track-row" key={record.id}>
              <span className="approver-track-icon">
                {record.kind === "Report" ? <FileText size={17} /> : <FileSignature size={17} />}
              </span>
              <button
                className="approver-track-open"
                type="button"
                onClick={() => onOpen(record.id)}
              >
                <strong>
                  {record.caseCode} · {record.kind}
                </strong>
                <span>
                  {record.subject} · {record.category}
                </span>
                <small>{record.submittedAt}</small>
              </button>
              <Badge tone={statusTone(record.status)}>{record.status}</Badge>
              <button
                className="approver-copy-code"
                type="button"
                aria-label={`Copy case code ${record.caseCode}`}
                onClick={() => onCopy(record.caseCode)}
              >
                <Copy size={14} />
              </button>
              <Button variant="secondary" size="sm" onClick={() => onOpen(record.id)}>
                View
              </Button>
            </article>
          ))}
          {!filtered.length && (
            <EmptyState title="No matching records">Try another status or case code.</EmptyState>
          )}
        </div>
      </Card>
    </>
  );
}

function ApproverReportForm({ onSubmit }: { onSubmit: (draft: ApproverDraft) => void }) {
  const [reportedPerson, setReportedPerson] = useState("");
  const [category, setCategory] = useState("Fraud");
  const [subcategory, setSubcategory] = useState("Expense claims");
  const [categoryOther, setCategoryOther] = useState("");
  const [subcategoryOther, setSubcategoryOther] = useState("");
  const [department, setDepartment] = useState("Legal");
  const [departmentOther, setDepartmentOther] = useState("");
  const [approver, setApprover] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [incidentEndDate, setIncidentEndDate] = useState("");
  const [dateRange, setDateRange] = useState(false);
  const [location, setLocation] = useState("");
  const [personsInvolved, setPersonsInvolved] = useState("");
  const [source, setSource] = useState("");
  const [sourceOther, setSourceOther] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceNames, setEvidenceNames] = useState<string[]>([]);
  const [error, setError] = useState("");
  const selectedCategory = category === "Other" ? categoryOther.trim() : category;
  const selectedSubcategory = subcategory === "Other" ? subcategoryOther.trim() : subcategory;
  const selectedDepartment = department === "Other" ? departmentOther.trim() : department;
  const selectedSource = source === "Other" ? sourceOther.trim() : source;
  const validDate = Boolean(
    incidentDate &&
    incidentDate <= today &&
    (!dateRange || (incidentEndDate >= incidentDate && incidentEndDate <= today)),
  );
  const canSubmit = Boolean(
    reportedPerson &&
    approverOptions.includes(approver) &&
    selectedCategory &&
    selectedSubcategory &&
    selectedDepartment &&
    validDate &&
    location.trim() &&
    personsInvolved.trim() &&
    selectedSource &&
    description.trim().length >= 30,
  );
  const handleFiles = (event: ChangeEvent<HTMLInputElement>) =>
    setEvidenceNames(Array.from(event.target.files ?? []).map((file) => file.name));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      setError(
        "Complete the required fields, include at least 30 characters, and check incident dates.",
      );
      return;
    }
    onSubmit({
      category: selectedCategory,
      subcategory: selectedSubcategory,
      department: selectedDepartment,
      reportedPerson,
      approver,
      incidentDate,
      incidentEndDate: dateRange ? incidentEndDate : "",
      location: location.trim(),
      personsInvolved: personsInvolved.trim(),
      source: selectedSource,
      description: description.trim(),
      evidenceNames,
    });
  };

  return (
    <>
      <ApproverHeading
        eyebrow="NEW CONFIDENTIAL REPORT"
        title="File a report"
        subtitle="Share a workplace concern. Your report will be routed to HR for review."
      />
      <Card className="approver-report-card">
        <div className="approver-confidentiality-banner" role="note">
          <ShieldCheck size={19} />
          <span>
            Your identity is recorded for authorized HR/Approver review and kept confidential from
            the accused.
          </span>
        </div>
        <form className="approver-report-form" onSubmit={submit}>
          <div className="approver-report-grid">
            <SearchableSelect
              label="Who are you reporting?"
              options={peopleOptions}
              placeholder="Search name, user ID, or role"
              value={reportedPerson}
              onChange={setReportedPerson}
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
              options={categories}
              value={category}
              onChange={(value) => {
                setCategory(value);
                setSubcategory(subcategories[value]?.[0] ?? "");
                setCategoryOther("");
                setSubcategoryOther("");
              }}
            />
            <SearchableSelect
              label="Subcategory"
              options={subcategories[category] ?? []}
              value={subcategory}
              onChange={setSubcategory}
            />
            {category === "Other" && (
              <Input
                label="Specify category"
                value={categoryOther}
                onChange={(event) => setCategoryOther(event.target.value)}
                required
              />
            )}
            {subcategory === "Other" && (
              <Input
                label="Specify subcategory"
                value={subcategoryOther}
                onChange={(event) => setSubcategoryOther(event.target.value)}
                required
              />
            )}
            <SearchableSelect
              label="Department"
              options={departments}
              value={department}
              onChange={setDepartment}
            />
            {department === "Other" && (
              <Input
                label="Specify department"
                value={departmentOther}
                onChange={(event) => setDepartmentOther(event.target.value)}
                required
              />
            )}
            <div className="approver-date-field">
              <Input
                label={dateRange ? "Incident start date" : "Incident date"}
                type="date"
                max={today}
                value={incidentDate}
                onChange={(event) => setIncidentDate(event.target.value)}
                required
              />
              {dateRange && (
                <Input
                  label="Incident end date"
                  type="date"
                  min={incidentDate || undefined}
                  max={today}
                  value={incidentEndDate}
                  onChange={(event) => setIncidentEndDate(event.target.value)}
                  required
                />
              )}
              <label className="approver-check-row">
                <input
                  type="checkbox"
                  checked={dateRange}
                  onChange={(event) => {
                    setDateRange(event.target.checked);
                    setIncidentEndDate("");
                  }}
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
            <div className="approver-source-field">
              <SearchableSelect
                label="Source of knowledge"
                options={sources}
                value={source}
                onChange={setSource}
              />
              {source === "Other" && (
                <Input
                  label="Specify source"
                  value={sourceOther}
                  onChange={(event) => setSourceOther(event.target.value)}
                  required
                />
              )}
            </div>
          </div>
          <label className="field approver-description-field">
            <span className="field-label">What happened?</span>
            <textarea
              className="input approver-textarea"
              minLength={30}
              maxLength={3000}
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what happened, when it occurred, and any relevant context."
            />
            <span className="approver-character-count">
              {description.length} / 3000 characters · Minimum 30
            </span>
          </label>
          <label className="approver-evidence-dropzone">
            <input type="file" accept=".pdf,image/*" multiple onChange={handleFiles} />
            <span className="approver-upload-icon">
              <Upload size={18} />
            </span>
            <span>
              <strong>Attach evidence files</strong>
              <small>PDF or images · Optional · Mock files stay in this browser session</small>
            </span>
          </label>
          {evidenceNames.length > 0 && (
            <ul className="approver-evidence-list">
              {evidenceNames.map((fileName) => (
                <li key={fileName}>
                  <Paperclip size={13} /> {fileName}
                </li>
              ))}
            </ul>
          )}
          {error && (
            <p className="approver-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="approver-report-footer">
            <span>Prototype only · No real report is sent or saved to an account.</span>
            <Button type="submit" disabled={!canSubmit}>
              Submit report <ArrowRight size={15} />
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

function ApproverCaseWorkspace({
  record,
  signatureSaved,
  signatureSource,
  onClose,
  onCopy,
  onApprove,
  onReject,
}: {
  record: ApproverRecord;
  signatureSaved: boolean;
  signatureSource: string;
  onClose: () => void;
  onCopy: (code: string) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("Details");
  const conflict = hasConflict(record);
  const canDecide = record.status === "Pending Approval" && !conflict;
  return (
    <Modal
      title={`Case workspace · ${record.caseCode}`}
      onClose={onClose}
      className="approver-workspace-modal"
    >
      <div className="hr-case-workspace-content approver-case-workspace-content">
        <div className="hr-case-workspace-heading approver-case-workspace-heading">
          <div>
            <span>
              {record.category} ·{" "}
              {record.kind === "Report" ? "Report review" : `${record.kind} notice review`}
            </span>
            <h3>{record.subject}</h3>
          </div>
          <div className="approver-workspace-heading-actions">
            <button
              className="approver-modal-copy"
              type="button"
              onClick={() => onCopy(record.caseCode)}
            >
              <Copy size={14} /> Copy case code
            </button>
            <Badge tone={conflict ? "neutral" : statusTone(record.status)}>
              {conflict ? (
                <>
                  <LockKeyhole size={12} /> Conflict of interest
                </>
              ) : (
                record.status
              )}
            </Badge>
          </div>
        </div>
        <div
          className="hr-case-workspace-tabs approver-mobile-tabs"
          role="tablist"
          aria-label="Approver case sections"
        >
          {(["Details", "Documents", "Activity"] as WorkspaceTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? "hr-case-tab-active approver-mobile-tab-active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="approver-workspace-grid">
          <section
            className={`approver-workspace-column approver-details-column ${activeTab === "Details" ? "approver-column-active" : ""}`}
          >
            <div className="approver-column-heading">
              <FileCheck2 size={17} />
              <h3>Review</h3>
            </div>
            <div className="approver-detail-grid">
              <span>
                <small>Reported by</small>
                <strong>{record.reporterLabel}</strong>
              </span>
              <span>
                <small>Person reported</small>
                <strong>{record.accusedName}</strong>
              </span>
              <span>
                <small>Incident date</small>
                <strong>{record.incidentDate}</strong>
              </span>
              <span>
                <small>Incident location</small>
                <strong>{record.location}</strong>
              </span>
              <span>
                <small>Subcategory</small>
                <strong>{record.subcategory || "Not specified"}</strong>
              </span>
              <span>
                <small>Submitted by</small>
                <strong>{record.submittedBy}</strong>
              </span>
            </div>
            <div className="approver-review-description">
              <strong>{record.kind === "Report" ? "Report summary" : record.subject}</strong>
              <p>{record.description}</p>
            </div>
            {record.rejectionReason && (
              <div className="approver-rejection-feedback">
                <strong>Returned to HR with remarks</strong>
                <p>{record.rejectionReason}</p>
              </div>
            )}
            {conflict && (
              <div className="approver-conflict-notice" role="alert">
                <LockKeyhole size={16} />
                <span>
                  <strong>Decision unavailable</strong>
                  <small>
                    You are involved in this case. An independent approver must review it.
                  </small>
                </span>
              </div>
            )}
            {!conflict && signatureSaved && (
              <div className="approver-signature-preview">
                <FileSignature size={18} />
                <span>
                  <strong>{signatureSource}</strong>
                  <small>Saved approval signature placement</small>
                </span>
              </div>
            )}
            <div className="approver-decision-actions">
              <Button variant="danger" disabled={!canDecide} onClick={onReject}>
                Reject
              </Button>
              <Button disabled={!canDecide || !signatureSaved} onClick={onApprove}>
                Approve <Check size={15} />
              </Button>
            </div>
            {!signatureSaved && !conflict && (
              <p className="approver-form-error">
                Add a saved eSignature in Settings before approval.
              </p>
            )}
          </section>
          <section
            className={`approver-workspace-column approver-documents-column ${activeTab === "Documents" ? "approver-column-active" : ""}`}
          >
            <div className="approver-column-heading">
              <FileText size={17} />
              <h3>Documents</h3>
            </div>
            {record.kind === "NTE" || record.kind === "NOD" ? (
              <ApproverPaper record={record} />
            ) : (
              <div className="approver-document-summary">
                <div className="approver-paper-brand">
                  <span className="employee-brand-mark">
                    <Megaphone size={16} />
                  </span>
                  <strong>Hear.</strong>
                </div>
                <span className="approver-paper-kicker">CONFIDENTIAL CASE RECORD</span>
                <h4>{record.caseCode}</h4>
                <p>{record.description}</p>
              </div>
            )}
            <div className="approver-evidence-panel">
              <div className="approver-evidence-heading">
                <strong>Evidence files</strong>
                <span>{record.evidenceNames.length}</span>
              </div>
              {record.evidenceNames.length ? (
                <ul>
                  {record.evidenceNames.map((file) => (
                    <li key={file}>
                      <Paperclip size={14} />
                      <span>{file}</span>
                      <Badge tone="neutral">Attached</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No evidence attached to this record.</p>
              )}
            </div>
          </section>
          <section
            className={`approver-workspace-column approver-chat-column ${activeTab === "Activity" ? "approver-column-active" : ""}`}
          >
            <div className="approver-column-heading">
              <MessageSquareText size={17} />
              <h3>Case activity</h3>
            </div>
            <div className="approver-chat-case">
              <strong>{record.caseCode}</strong>
              <small>Activity visible to authorized reviewers.</small>
            </div>
            <div className="approver-timeline">
              <div>
                <span className="approver-timeline-dot" />
                <strong>Submitted for approval</strong>
                <small>
                  {record.submittedAt} · {record.submittedBy}
                </small>
              </div>
              {record.status !== "Pending Approval" && (
                <div>
                  <span className="approver-timeline-dot" />
                  <strong>{record.status}</strong>
                  <small>Updated by {approverName}</small>
                </div>
              )}
            </div>
            <div className="approver-chat-empty">
              <MessageSquareText size={20} />
              <strong>No case conversation</strong>
              <p>Private reporter communication stays separate from approval review.</p>
            </div>
          </section>
        </div>
        <div className="approver-workspace-footer">
          <span>
            <ShieldCheck size={14} /> Decisions are recorded in this demo only.
          </span>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ApproverPaper({ record }: { record: ApproverRecord }) {
  return (
    <article className="hr-print-document approver-paper">
      <header>
        <span className="hr-paper-brand">
          <span className="brand-symbol">
            <Megaphone size={16} />
          </span>
          <strong>Hear.</strong>
        </span>
        <span>
          <strong>Northstar Studio</strong>
          <small>People &amp; Workplace Relations</small>
        </span>
        <Badge tone={record.kind === "NTE" ? "amber" : "blue"}>{record.kind}</Badge>
      </header>
      <div className="hr-paper-content approver-paper-content">
        <small>CONFIDENTIAL EMPLOYEE NOTICE · v1</small>
        <h2>{record.kind === "NTE" ? "Notice to Explain" : "Notice of Decision"}</h2>
        <div className="hr-paper-meta">
          <span>
            <small>Case code</small>
            <strong>{record.caseCode}</strong>
          </span>
          <span>
            <small>Issued</small>
            <strong>{record.submittedAt}</strong>
          </span>
          <span>
            <small>To</small>
            <strong>{record.accusedName}</strong>
          </span>
        </div>
        <p>Dear {record.accusedName},</p>
        <p>{record.description}</p>
        <p>
          Please review the attached case documents. The approver’s decision and any required next
          steps will be recorded through the authorized workflow.
        </p>
        <div className="hr-paper-signature">
          <span>Prepared by</span>
          <strong>{record.submittedBy}</strong>
          <em>Human Resources</em>
        </div>
        <span className="hr-paper-footer">Confidential · Internal review copy</span>
      </div>
    </article>
  );
}

function ApproverSettings({
  accountName,
  userId,
  active,
  onChange,
  signatureSaved,
  signatureSource,
  onSaveSignature,
  onNotify,
}: {
  accountName: string;
  userId: string;
  active: SettingsTab;
  onChange: (tab: SettingsTab) => void;
  signatureSaved: boolean;
  signatureSource: string;
  onSaveSignature: (source: string) => void;
  onNotify: (message: string) => void;
}) {
  const tabs: SettingsTab[] = ["Profile", "Security", "Preferences", "eSignature"];
  return (
    <>
      <ApproverHeading
        eyebrow="APPROVER PREFERENCES"
        title="Settings"
        subtitle="Manage your approver profile, review preferences, and saved eSignature."
      />
      <Card className="approver-settings-card">
        <div className="approver-settings-tabs" role="tablist" aria-label="Approver settings">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active === tab}
              className={active === tab ? "approver-settings-tab-active" : ""}
              onClick={() => onChange(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
        {active === "Profile" && (
          <div className="approver-settings-panel">
            <div className="approver-profile-card">
              <Avatar name={accountName} size="lg" />
              <div>
                <strong>{accountName}</strong>
                <small>
                  {approverPill} · {userId}
                </small>
              </div>
            </div>
            <Input label="Work email" value={approverEmail} readOnly />
            <Input label="Role" value={approverPill} readOnly />
            <Button
              variant="secondary"
              onClick={() => onNotify("Profile settings saved in demo state.")}
            >
              Save profile
            </Button>
          </div>
        )}
        {active === "Security" && (
          <div className="approver-settings-panel">
            <div className="approver-settings-callout">
              <LockKeyhole size={18} />
              <span>
                <strong>Prototype access only</strong>
                <small>Sign-in and security settings are not connected to a real service.</small>
              </span>
            </div>
            <Button
              variant="secondary"
              onClick={() => onNotify("Security preferences saved in demo state.")}
            >
              Save security preferences
            </Button>
          </div>
        )}
        {active === "Preferences" && (
          <div className="approver-settings-panel">
            <label className="approver-preference-row">
              <span>
                <strong>Approval notifications</strong>
                <small>Show a badge when reports or notices need review.</small>
              </span>
              <input type="checkbox" defaultChecked />
            </label>
            <label className="approver-preference-row">
              <span>
                <strong>Weekly activity summary</strong>
                <small>Show a digest of recent approval actions.</small>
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
        {active === "eSignature" && (
          <SignatureSettings
            signatureSaved={signatureSaved}
            signatureSource={signatureSource}
            onSave={onSaveSignature}
          />
        )}
      </Card>
    </>
  );
}

function SignatureSettings({
  signatureSaved,
  signatureSource,
  onSave,
}: {
  signatureSaved: boolean;
  signatureSource: string;
  onSave: (source: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [uploadedName, setUploadedName] = useState("");
  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    context.strokeStyle = "#315d88";
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(event.clientX - rect.left, event.clientY - rect.top);
    drawing.current = true;
    canvas.setPointerCapture(event.pointerId);
  };
  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    context.lineTo(event.clientX - rect.left, event.clientY - rect.top);
    context.stroke();
    setHasDrawing(true);
  };
  const clear = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
    setUploadedName("");
  };
  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadedName(file.name);
    setHasDrawing(false);
  };
  const save = () => {
    if (hasDrawing) onSave("Drawn demo signature · Paula Lim");
    else if (uploadedName) onSave(`Uploaded demo signature · ${uploadedName}`);
  };
  return (
    <div className="approver-signature-settings">
      <div className="approver-settings-callout">
        <FileSignature size={18} />
        <span>
          <strong>{signatureSaved ? "Signature saved" : "No signature saved"}</strong>
          <small>
            Used as a placement preview when approving HR notices. Not a legal signature.
          </small>
        </span>
      </div>
      <label className="approver-signature-label">Draw signature</label>
      <canvas
        ref={canvasRef}
        className="approver-signature-canvas"
        width={600}
        height={150}
        aria-label="Signature drawing pad"
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={() => {
          drawing.current = false;
        }}
        onPointerCancel={() => {
          drawing.current = false;
        }}
      />
      <div className="approver-signature-tools">
        <Button variant="quiet" size="sm" onClick={clear}>
          <X size={14} /> Clear pad
        </Button>
        <label className="approver-signature-upload">
          <Upload size={14} /> Upload image
          <input type="file" accept="image/png,image/jpeg" onChange={handleUpload} />
        </label>
      </div>
      {uploadedName && (
        <span className="approver-signature-file">
          <Paperclip size={13} /> {uploadedName}
        </span>
      )}
      {signatureSaved && (
        <div className="approver-signature-sample">
          <span>Saved signature</span>
          <strong>{signatureSource}</strong>
        </div>
      )}
      <Button onClick={save} disabled={!hasDrawing && !uploadedName}>
        Save eSignature
      </Button>
    </div>
  );
}
