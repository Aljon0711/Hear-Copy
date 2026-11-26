import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  FileCheck2,
  FileText,
  Filter,
  Eye,
  EyeOff,
  LayoutDashboard,
  LockKeyhole,
  Megaphone,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings2,
  Scale,
  ShieldCheck,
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
  SearchableSelect,
  Select,
  Stepper,
  Tabs,
  Toast,
} from "./design-system";
import { EmployeeWorkspace, type EmployeeProfile } from "./employee-workspace";
import { HRWorkspace } from "./hr-workspace";
import { ApproverWorkspace } from "./approver-workspace";
import { SystemAdminWorkspace } from "./system-admin-workspace";
import {
  demoAccounts,
  type DemoAccount,
  type Role,
} from "@/lib/demo-accounts";
import { sendPasswordReset, trackCase } from "@/lib/auth";
import { useHearSession } from "@/lib/hear-session";
import type { Page } from "@/lib/prototype-nav";
import workplacePhoto from "@/assets/workplace.jpg";

type CaseStatus = "In review" | "Awaiting response" | "Resolved" | "Needs attention";
type CaseItem = {
  id: string;
  subject: string;
  category: string;
  status: CaseStatus;
  updated: string;
  initials: string;
  role: Role;
};

const initialCases: CaseItem[] = [
  {
    id: "HR-2048",
    subject: "Expense report irregularities",
    category: "Fraud",
    status: "In review",
    updated: "Today, 9:42 AM",
    initials: "JD",
    role: "HR",
  },
  {
    id: "HR-2047",
    subject: "Workplace conduct concern",
    category: "Conduct",
    status: "Awaiting response",
    updated: "Today, 8:16 AM",
    initials: "MK",
    role: "Approver",
  },
  {
    id: "HR-2046",
    subject: "Procurement process question",
    category: "Compliance",
    status: "Needs attention",
    updated: "Yesterday",
    initials: "AL",
    role: "HR",
  },
  {
    id: "HR-2045",
    subject: "Team communication concern",
    category: "Workplace",
    status: "In review",
    updated: "Yesterday",
    initials: "SR",
    role: "Employee",
  },
  {
    id: "HR-2044",
    subject: "Policy clarification request",
    category: "Compliance",
    status: "Resolved",
    updated: "Nov 24",
    initials: "TC",
    role: "HR",
  },
  {
    id: "HR-2043",
    subject: "Safety equipment follow-up",
    category: "Safety",
    status: "In review",
    updated: "Nov 23",
    initials: "LP",
    role: "Employee",
  },
];

const navItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "All reports", icon: FileText },
  { label: "My reviews", icon: FileCheck2, count: "3" },
  { label: "Conversations", icon: MessageSquareText },
];
const roleNav: Record<Role, string[]> = {
  HR: ["Overview", "All reports", "My reviews", "Conversations"],
  Employee: ["Overview", "My reports", "Conversations"],
  Approver: ["Overview", "Approval queue", "All reports"],
  Admin: ["Overview", "All reports", "People"],
};
const statusTone: Record<CaseStatus, "blue" | "green" | "amber"> = {
  "In review": "blue",
  "Awaiting response": "amber",
  Resolved: "green",
  "Needs attention": "amber",
};

function getPasswordStrength(password: string) {
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const label =
    password.length === 0 ? "Not set" : score < 2 ? "Weak" : score < 4 ? "Fair" : "Strong";
  return { score, label };
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete = "off",
  minLength,
  belowInput,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete?: string;
  minLength?: number;
  belowInput?: React.ReactNode;
}) {
  return (
    <div className="field">
      <div className="password-label-row">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
      </div>
      <div className="password-field-input">
        <input
          id={id}
          className="input"
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          minLength={minLength}
          required
        />
        <button
          className="password-field-toggle"
          type="button"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={onToggle}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {belowInput && <div className="password-field-footer">{belowInput}</div>}
    </div>
  );
}

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [role, setRole] = useState<Role>("Employee");
  const [account, setAccount] = useState(demoAccounts.Employee[0]);

  const updateRole = (nextRole: Role) => {
    setRole(nextRole);
    setAccount(demoAccounts[nextRole][0]);
  };

  useEffect(() => {
    document.title = `${page === "workspace" ? "Dashboard" : page === "signin" ? "Sign in" : page === "signup" ? "Get started" : page === "track" ? "Track a case" : "Hear."} — Hear. prototype`;
  }, [page]);

  if (page === "signup") return <SignUpPage onNavigate={setPage} />;
  if (page === "signin") return <SignInPage onNavigate={setPage} />;
  if (page === "track") return <TrackCasePage onNavigate={setPage} />;
  if (page === "workspace") {
    if (role === "Employee") {
      const profileFromAccount = (demoAccount: DemoAccount): EmployeeProfile => ({
        id: demoAccount.userId,
        name: demoAccount.name,
        email: demoAccount.email,
        department: demoAccount.department,
      });
      const employeeProfiles = demoAccounts.Employee.map(profileFromAccount);
      const activeProfile =
        employeeProfiles.find((profile) => profile.id === account.userId) ??
        profileFromAccount(demoAccounts.Employee[0]);

      return (
        <EmployeeWorkspace
          profile={activeProfile}
          profiles={employeeProfiles}
          onProfileChange={(profile) => {
            const nextAccount = demoAccounts.Employee.find(
              (demoAccount) => demoAccount.userId === profile.id,
            );
            if (nextAccount) setAccount(nextAccount);
          }}
          onExit={() => setPage("home")}
        />
      );
    }

    if (role === "HR") {
      return (
        <HRWorkspace
          accountName={account.name}
          onRoleChange={updateRole}
          onExit={() => setPage("home")}
        />
      );
    }

    if (role === "Admin") {
      return (
        <SystemAdminWorkspace
          accountName={account.name}
          onRoleChange={updateRole}
          onExit={() => setPage("home")}
        />
      );
    }

    if (role === "Approver") {
      return (
        <ApproverWorkspace
          accountName={account.name}
          onRoleChange={updateRole}
          onExit={() => setPage("home")}
        />
      );
    }

    return (
      <Dashboard
        role={role}
        accountName={account.name}
        onRoleChange={updateRole}
        onExit={() => setPage("home")}
      />
    );
  }
  return <HomePage onNavigate={setPage} />;
}

export function HomePage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  return (
    <div className="public-shell">
      <PublicHeader onNavigate={onNavigate} showAbout />
      <main>
        <section className="public-hero">
          <img
            className="public-hero-photo"
            src={workplacePhoto}
            width={1920}
            height={1024}
            alt="Colleagues having a thoughtful conversation in a bright workplace"
          />
          <div className="public-hero-copy">
            <div className="public-eyebrow">
              <span className="eyebrow-dot" /> Workplace reporting, with purpose
            </div>
            <h1 className="public-wordmark">
              Hear<span>.</span>
            </h1>
            <h2>
              Your voice matters.
              <br />
              Let it be heard.
            </h2>
            <p>
              Raise a concern. Follow its progress. Help create a workplace built on respect and
              accountability.
            </p>
            <div className="public-hero-actions">
              <Button onClick={() => onNavigate("signup")}>
                Get started <ArrowUpRight size={16} />
              </Button>
              <Button variant="secondary" onClick={() => onNavigate("signin")}>
                Sign in <ArrowRight size={15} />
              </Button>
            </div>
            <div className="public-trust-note">
              <CheckCircle2 size={16} /> A clear process. A more accountable workplace.
            </div>
          </div>
        </section>

        <section className="public-process">
          <div className="public-feature-grid">
            <FeatureCard
              number="01"
              icon={<FileText size={20} />}
              title="Speak up"
              copy="Bring workplace concerns forward with the details that matter."
            />
            <FeatureCard
              number="02"
              icon={<Search size={20} />}
              title="Stay informed"
              copy="Follow your report by its reference number, from submission to review."
            />
            <FeatureCard
              number="03"
              icon={<Scale size={20} />}
              title="Move toward resolution"
              copy="A documented process for explanations, decisions, and approvals."
            />
          </div>
        </section>
        <section className="about-section" id="about" aria-labelledby="about-heading">
          <div className="about-grid">
            <div className="about-copy">
              <div className="public-eyebrow">
                <span className="eyebrow-dot" /> ABOUT US
              </div>
              <h2 id="about-heading">A better workplace starts when people are heard.</h2>
              <p>
                Hear. is designed to give people a clear, respectful way to raise workplace
                concerns, follow progress, and understand what comes next.
              </p>
            </div>
            <aside className="about-note">
              <span>OUR PURPOSE</span>
              <h3>Make speaking up feel a little easier.</h3>
              <p>
                Bring reports, updates, and next steps together in one considered experience built
                around care and accountability.
              </p>
            </aside>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

export function SignUpPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [activeTab, setActiveTab] = useState<"organization" | "invite">("organization");
  const [organizationName, setOrganizationName] = useState("");
  const [organizationFullName, setOrganizationFullName] = useState("");
  const [organizationEmail, setOrganizationEmail] = useState("");
  const [organizationPassword, setOrganizationPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [inviteValue, setInviteValue] = useState("");
  const [inviteFullName, setInviteFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState({
    organization: false,
    confirm: false,
    invite: false,
  });
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  const { registerOrganization, joinWithInvite } = useHearSession();
  const [submitting, setSubmitting] = useState(false);
  const strength = getPasswordStrength(organizationPassword);
  const clearFeedback = () => {
    setFormError("");
    setFormNotice("");
  };
  const selectTab = (tab: "organization" | "invite") => {
    setActiveTab(tab);
    clearFeedback();
  };
  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const nextTab = activeTab === "organization" ? "invite" : "organization";
    selectTab(nextTab);
    document.getElementById(`${nextTab}-tab`)?.focus();
  };

  const handleOrganizationSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    if (organizationPassword !== confirmPassword) {
      setFormError("The passwords do not match. Please check and try again.");
      return;
    }
    setSubmitting(true);
    const result = await registerOrganization({
      organizationName,
      fullName: organizationFullName,
      email: organizationEmail,
      password: organizationPassword,
    });
    setSubmitting(false);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (result.pendingEmail) {
      setFormNotice("Account created. Confirm the email from Supabase, then sign in.");
      return;
    }
    onNavigate("workspace");
  };

  const handleInviteSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    if (!department) {
      setFormError("Choose a department to continue.");
      return;
    }
    setSubmitting(true);
    const result = await joinWithInvite({
      invite: inviteValue,
      fullName: inviteFullName,
      department,
      password: invitePassword,
    });
    setSubmitting(false);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (result.pendingEmail) {
      setFormNotice("Account created. Confirm the email from Supabase, then sign in.");
      return;
    }
    onNavigate("workspace");
  };

  return (
    <div className="public-shell">
      <PublicHeader onNavigate={onNavigate} showTrack primaryAction="signin" />
      <main className="public-subpage">
        <button className="back-link" onClick={() => onNavigate("home")}>
          <ArrowRight className="back-arrow" size={14} /> Back to Hear.
        </button>
        <div className="signup-content signup-workflow">
          <div className="public-eyebrow">
            <span className="eyebrow-dot" /> CREATE WORKSPACE
          </div>
          <h1>
            Join <span>Hear.</span>
          </h1>
          <p className="subpage-intro">
            Set up your account or register your organization to start managing workplace cases.
          </p>
          <p className="signup-prototype-note" role="note">
            This creates a real account in your Supabase project.
          </p>
          <Card className="signup-card">
            <div className="signup-tabs" role="tablist" aria-label="Choose a sign-up flow">
              <button
                id="organization-tab"
                className={`signup-tab ${activeTab === "organization" ? "signup-tab-active" : ""}`}
                type="button"
                role="tab"
                aria-selected={activeTab === "organization"}
                aria-controls="organization-panel"
                tabIndex={activeTab === "organization" ? 0 : -1}
                onKeyDown={handleTabKeyDown}
                onClick={() => selectTab("organization")}
              >
                Register an Organization
              </button>
              <button
                id="invite-tab"
                className={`signup-tab ${activeTab === "invite" ? "signup-tab-active" : ""}`}
                type="button"
                role="tab"
                aria-selected={activeTab === "invite"}
                aria-controls="invite-panel"
                tabIndex={activeTab === "invite" ? 0 : -1}
                onKeyDown={handleTabKeyDown}
                onClick={() => selectTab("invite")}
              >
                Join with Invite
              </button>
            </div>
            {activeTab === "organization" ? (
              <div
                className="signup-panel"
                id="organization-panel"
                role="tabpanel"
                aria-labelledby="organization-tab"
              >
                <form className="signup-form" onSubmit={handleOrganizationSubmit}>
                  <Input
                    label="Organization name"
                    name="organizationName"
                    placeholder="Northstar Technologies Inc."
                    autoComplete="organization"
                    value={organizationName}
                    onChange={(event) => {
                      setOrganizationName(event.target.value);
                      clearFeedback();
                    }}
                    required
                  />
                  <Input
                    label="Full name"
                    name="organizationFullName"
                    placeholder="Maria Santos"
                    autoComplete="name"
                    value={organizationFullName}
                    onChange={(event) => {
                      setOrganizationFullName(event.target.value);
                      clearFeedback();
                    }}
                    required
                  />
                  <Input
                    label="Work email"
                    name="organizationEmail"
                    type="email"
                    placeholder="maria@northstar.com"
                    autoComplete="email"
                    value={organizationEmail}
                    onChange={(event) => {
                      setOrganizationEmail(event.target.value);
                      clearFeedback();
                    }}
                    required
                  />
                  <div className="signup-password-grid">
                    <div className="signup-password-strength-wrap">
                      <PasswordField
                        id="organization-password"
                        label="Password"
                        value={organizationPassword}
                        onChange={(value) => {
                          setOrganizationPassword(value);
                          clearFeedback();
                        }}
                        visible={visiblePasswords.organization}
                        onToggle={() =>
                          setVisiblePasswords((current) => ({
                            ...current,
                            organization: !current.organization,
                          }))
                        }
                        minLength={8}
                      />
                      <div
                        className={`password-strength strength-${strength.score}`}
                        aria-live="polite"
                      >
                        <div className="password-strength-track" aria-hidden="true">
                          <span style={{ width: `${strength.score * 20}%` }} />
                        </div>
                        <span>
                          Password strength: <strong>{strength.label}</strong>
                        </span>
                      </div>
                    </div>
                    <PasswordField
                      id="confirm-password"
                      label="Confirm password"
                      value={confirmPassword}
                      onChange={(value) => {
                        setConfirmPassword(value);
                        clearFeedback();
                      }}
                      visible={visiblePasswords.confirm}
                      onToggle={() =>
                        setVisiblePasswords((current) => ({
                          ...current,
                          confirm: !current.confirm,
                        }))
                      }
                      minLength={8}
                    />
                  </div>
                  {formError && (
                    <p className="signup-form-error" role="alert">
                      {formError}
                    </p>
                  )}
                  {formNotice && (
                    <p className="signup-form-notice" role="status">
                      <CircleHelp size={17} /> {formNotice}
                    </p>
                  )}
                  <Button type="submit" className="signup-submit" disabled={submitting}>
                    Create organization &amp; account <ArrowRight size={16} />
                  </Button>
                </form>
              </div>
            ) : (
              <div
                className="signup-panel"
                id="invite-panel"
                role="tabpanel"
                aria-labelledby="invite-tab"
              >
                <form className="signup-form" onSubmit={handleInviteSubmit}>
                  <Input
                    label="Invite code or work email"
                    name="invite"
                    placeholder="Enter your invite code or work email"
                    autoComplete="off"
                    value={inviteValue}
                    onChange={(event) => {
                      setInviteValue(event.target.value);
                      clearFeedback();
                    }}
                    required
                  />
                  <Input
                    label="Full name"
                    name="inviteFullName"
                    placeholder="Your full name"
                    autoComplete="name"
                    value={inviteFullName}
                    onChange={(event) => {
                      setInviteFullName(event.target.value);
                      clearFeedback();
                    }}
                    required
                  />
                  <SearchableSelect
                    label="Department"
                    options={["Product", "Engineering", "Operations", "People", "Finance"]}
                    placeholder="Search departments"
                    value={department}
                    onChange={(nextDepartment) => {
                      setDepartment(nextDepartment);
                      clearFeedback();
                    }}
                  />
                  <PasswordField
                    id="invite-password"
                    label="Password"
                    value={invitePassword}
                    onChange={(value) => {
                      setInvitePassword(value);
                      clearFeedback();
                    }}
                    visible={visiblePasswords.invite}
                    onToggle={() =>
                      setVisiblePasswords((current) => ({
                        ...current,
                        invite: !current.invite,
                      }))
                    }
                    minLength={8}
                  />
                  {formError && (
                    <p className="signup-form-error" role="alert">
                      {formError}
                    </p>
                  )}
                  {formNotice && (
                    <p className="signup-form-notice" role="status">
                      <CircleHelp size={17} /> {formNotice}
                    </p>
                  )}
                  <Button type="submit" className="signup-submit" disabled={submitting}>
                    Complete registration <ArrowRight size={16} />
                  </Button>
                </form>
              </div>
            )}
          </Card>
          <p className="signup-signin">
            Already have an account? <button onClick={() => onNavigate("signin")}>Sign in</button>
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function SignInPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const { signIn } = useHearSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    const error = await signIn(email, password);
    setSubmitting(false);
    if (error) {
      setSignInError(error);
      return;
    }
    onNavigate("workspace");
  };

  return (
    <div className="public-shell">
      <PublicHeader onNavigate={onNavigate} showTrack />
      <main className="public-subpage signin-subpage">
        <button className="back-link" onClick={() => onNavigate("home")}>
          <ArrowRight className="back-arrow" size={14} /> Back to Hear.
        </button>
        <div className="signin-content">
          <div className="public-eyebrow">
            <span className="eyebrow-dot" /> YOUR WORKSPACE
          </div>
          <h1>
            Welcome <span>back.</span>
          </h1>
          <p className="subpage-intro">A place for your voice. A considered path forward.</p>
          <Card className="signin-card">
            <div className="signin-card-heading">
              <span className="signin-lock">
                <LockKeyhole size={17} />
              </span>
              <div>
                <h2>Sign in to Hear.</h2>
                <p>Enter your credentials to access your workspace.</p>
              </div>
            </div>
            <form className="signin-form" onSubmit={handleSignIn}>
              <Input
                label="Email address"
                name="email"
                type="email"
                placeholder="name@company.com"
                autoComplete="username"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setSignInError("");
                }}
                required
              />
              <PasswordField
                id="signin-password"
                label="Password"
                value={password}
                onChange={(value) => {
                  setPassword(value);
                  setSignInError("");
                }}
                visible={showPassword}
                onToggle={() => setShowPassword((visible) => !visible)}
                autoComplete="current-password"
                belowInput={
                  <button
                    className="forgot-password-link"
                    type="button"
                    onClick={() => setForgotPasswordOpen(true)}
                  >
                    Forgot password?
                  </button>
                }
              />
              {signInError && (
                <p className="signin-error" role="alert">
                  {signInError}
                </p>
              )}
              <Button type="submit" className="signin-submit" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign in"} <ArrowRight size={16} />
              </Button>
            </form>
          </Card>
          <p className="signup-signin">
            New to Hear.? <button onClick={() => onNavigate("signup")}>Get started</button>
          </p>
          <button className="track-case-link" onClick={() => onNavigate("track")}>
            Track a case without signing in <ArrowRight size={15} />
          </button>
        </div>
      </main>
      <PublicFooter />
      {forgotPasswordOpen && (
        <Modal title="Reset your password" onClose={() => setForgotPasswordOpen(false)}>
          <p className="reset-password-copy">
            A reset link is sent to the email address in the sign-in form.
          </p>
          {resetNotice && <p className="signup-form-notice">{resetNotice}</p>}
          <div className="modal-actions">
            <Button
              type="button"
              onClick={async () => {
                const error = await sendPasswordReset(email);
                setResetNotice(error ?? "Check that inbox for the reset link.");
              }}
            >
              Send reset link
            </Button>
            <Button type="button" variant="secondary" onClick={() => setForgotPasswordOpen(false)}>
              Close
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function TrackCasePage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [caseCode, setCaseCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [lookupResult, setLookupResult] = useState<{ status: string; summary: string } | "not-found" | null>(null);
  const [lookupError, setLookupError] = useState("");

  const handleTrackCase = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLookupError("");
    const result = await trackCase(caseCode, verificationToken);
    if (result.error) {
      setLookupResult(null);
      setLookupError(result.error);
      return;
    }
    setLookupResult(result.match ?? "not-found");
  };

  return (
    <div className="public-shell">
      <PublicHeader onNavigate={onNavigate} />
      <main className="public-subpage track-subpage">
        <button className="back-link" onClick={() => onNavigate("signin")}>
          <ArrowRight className="back-arrow" size={14} /> Back to sign in
        </button>
        <div className="track-content">
          <div className="public-eyebrow">
            <span className="eyebrow-dot" /> PRIVATE CASE LOOKUP
          </div>
          <h1>
            Track a <span>case.</span>
          </h1>
          <p className="subpage-intro">
            Enter the case code and verification token provided with your report.
          </p>
          <Card className="track-card">
            <form className="track-form" onSubmit={handleTrackCase}>
              <Input
                label="Case code"
                name="caseCode"
                placeholder="e.g. HEAR-DEMO-01"
                autoComplete="off"
                value={caseCode}
                onChange={(event) => {
                  setCaseCode(event.target.value);
                  setLookupResult(null);
                }}
                required
              />
              <Input
                label="Verification token"
                name="verificationToken"
                placeholder="Enter your verification token"
                autoComplete="off"
                value={verificationToken}
                onChange={(event) => {
                  setVerificationToken(event.target.value);
                  setLookupResult(null);
                }}
                required
              />
              <Button type="submit" className="track-submit">
                Track a case <ArrowRight size={16} />
              </Button>
            </form>
            <p className="track-demo-note">
              Use the HEAR- case code and verification token from the report. This does not use the WB- code.
            </p>
            {lookupError && (
              <p className="track-error" role="alert">
                {lookupError}
              </p>
            )}
            {lookupResult && lookupResult !== "not-found" && (
              <div className="track-result" role="status">
                <span className="track-result-label">{lookupResult.status}</span>
                <h2>{lookupResult.summary}</h2>
              </div>
            )}
            {lookupResult === "not-found" && (
              <p className="track-error" role="alert">
                No matching case found. Check the code and token, then try again.
              </p>
            )}
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicHeader({
  onNavigate,
  showAbout = false,
  showTrack = false,
  primaryAction = "signup",
}: {
  onNavigate: (page: Page) => void;
  showAbout?: boolean;
  showTrack?: boolean;
  primaryAction?: "signup" | "signin";
}) {
  return (
    <header className="public-header">
      <button className="public-brand" onClick={() => onNavigate("home")} aria-label="Hear home">
        <span className="public-brand-mark">
          <Megaphone size={20} />
        </span>
        <span>
          Hear<span>.</span>
        </span>
        <span className="public-tagline">A better workplace starts with a voice.</span>
      </button>
      {showAbout && (
        <a className="public-about-link" href="#about">
          About Us
        </a>
      )}
      <nav className="public-nav" aria-label="Public navigation">
        <button onClick={() => onNavigate(showTrack ? "track" : "signin")}>
          {showTrack ? "Track a case" : "Sign in"}
        </button>
        <Button onClick={() => onNavigate(primaryAction)}>
          {primaryAction === "signup" ? "Get started" : "Sign in"} <ArrowUpRight size={16} />
        </Button>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <span>Hear. Better workplaces, together.</span>
      <span>Demo workspace · Not for real or sensitive reports</span>
    </footer>
  );
}

export function FeatureCard({
  number,
  icon,
  title,
  copy,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  copy: string;
}) {
  return (
    <article className="public-feature-card">
      <span className="feature-icon">{icon}</span>
      <div className="feature-copy">
        <span className="feature-number">{number} /</span>
        <h3>{title}</h3>
        <p>{copy}</p>
      </div>
    </article>
  );
}

export function Dashboard({
  role,
  accountName,
  onRoleChange,
  onExit,
}: {
  role: Role;
  accountName: string;
  onRoleChange: (role: Role) => void;
  onExit: () => void;
}) {
  const [activeNav, setActiveNav] = useState("Overview");
  const [activeTab, setActiveTab] = useState("All reports");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [cases, setCases] = useState(initialCases);
  const [dialog, setDialog] = useState<"report" | CaseItem | null>(null);
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const pageSize = 5;

  const filteredCases = useMemo(() => {
    const lowerQuery = query.trim().toLowerCase();
    return cases.filter((item) => {
      const matchesQuery =
        !lowerQuery ||
        `${item.id} ${item.subject} ${item.category} ${item.status}`
          .toLowerCase()
          .includes(lowerQuery);
      const matchesTab =
        activeTab === "All reports" ||
        (activeTab === "In progress" && item.status !== "Resolved") ||
        (activeTab === "Resolved" && item.status === "Resolved");
      return matchesQuery && matchesTab;
    });
  }, [activeTab, cases, query]);
  const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
  const visibleCases = filteredCases.slice((page - 1) * pageSize, page * pageSize);

  const changeTab = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };
  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };
  const notify = (message: string) => setToast(message);
  const onCloseDialog = () => setDialog(null);
  const onCloseToast = () => setToast("");

  const currentNav = roleNav[role];
  const firstName = accountName.split(/\s+/)[0];
  const visibleNav = currentNav.map((label) => {
    const match = navItems.find((item) => item.label === label);
    if (match) return match;
    return {
      label,
      icon: label === "People" ? Users : label === "My reports" ? FileText : ShieldCheck,
    };
  });

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <button
          className="brand brand-button"
          onClick={onExit}
          aria-label="Return to Hear homepage"
        >
          <span className="brand-symbol">
            <MessageSquareText size={18} strokeWidth={2.2} />
          </span>
          <span>
            hear<span className="brand-dot">.</span>
          </span>
        </button>
        <div className="workspace-switcher">
          <span className="workspace-mark">N</span>
          <span className="workspace-copy">
            <strong>Northstar Studio</strong>
            <small>Demo workspace</small>
          </span>
          <ChevronDown size={15} className="workspace-chevron" />
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {visibleNav.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activeNav === label ? "nav-item-active" : ""}`}
              onClick={() => {
                setActiveNav(label);
                setMobileMenu(false);
              }}
            >
              <Icon size={17} strokeWidth={1.85} />
              <span>{label}</span>
              {label === "My reviews" && <span className="nav-count">3</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => notify("Help center is a demo placeholder.")}>
            <CircleHelp size={17} />
            <span>Help & support</span>
          </button>
          <button className="nav-item" onClick={() => notify("Settings are a demo placeholder.")}>
            <Settings2 size={17} />
            <span>Settings</span>
          </button>
          <div className="profile-switch">
            <Avatar name={accountName} />
            <span className="profile-copy">
              <strong>{accountName}</strong>
              <small>{role} · Demo</small>
            </span>
            <button
              aria-label="Switch demo role"
              className="profile-menu"
              onClick={() => onRoleChange(nextRole(role))}
            >
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </aside>
      {mobileMenu && (
        <button
          className="mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(true)}
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>{activeNav}</strong>
          </div>
          <div className="topbar-actions">
            <span className="role-picker-label">Preview role</span>
            <label className="role-picker">
              <span className="sr-only">Preview role</span>
              <select
                value={role}
                onChange={(event) => {
                  onRoleChange(event.target.value as Role);
                  setActiveNav("Overview");
                }}
              >
                {(["HR", "Employee", "Approver", "Admin"] as Role[]).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <button
              className="icon-quiet notification-button"
              aria-label="Notifications"
              onClick={() => notify("You're all caught up.")}
            >
              <Bell size={18} />
              <span className="notification-dot" />
            </button>
            <Avatar name={accountName} size="sm" />
          </div>
        </header>

        <div className="page-scroll">
          <div className="page-content">
            <div className="welcome-row">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-dot" /> YOUR WORKSPACE
                </div>
                <h1>
                  Good morning, {firstName} <span className="wave">✦</span>
                </h1>
                <p className="page-subtitle">A clear view of what needs your attention today.</p>
              </div>
              <Button onClick={() => setDialog("report")}>
                <Plus size={17} /> New report
              </Button>
            </div>

            <div className="stats-grid">
              <StatCard
                label={role === "Approver" ? "Awaiting approval" : "Open reports"}
                value={role === "Approver" ? "08" : "12"}
                trend="+2 this week"
                icon={<FileText size={18} />}
              />
              <StatCard
                label="Needs your attention"
                value="03"
                trend="Across 2 teams"
                icon={<Activity size={18} />}
                tone="warm"
              />
              <StatCard
                label="Resolved this month"
                value="24"
                trend="+18% from last month"
                icon={<Check size={19} />}
                tone="green"
              />
            </div>

            <div className="content-grid">
              <Card className="reports-card">
                <div className="section-heading">
                  <div>
                    <h2>{activeNav === "Overview" ? "Recent reports" : activeNav}</h2>
                    <p>Keep track of reports and their progress.</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => {
                      setActiveNav("All reports");
                      notify("Showing all reports.");
                    }}
                  >
                    View all <ArrowRight size={15} />
                  </button>
                </div>
                <div className="table-toolbar">
                  <Tabs
                    items={["All reports", "In progress", "Resolved"]}
                    active={activeTab}
                    onChange={changeTab}
                  />
                  <div className="table-tools">
                    <label className="search-field">
                      <Search size={16} />
                      <span className="sr-only">Search reports</span>
                      <input
                        value={query}
                        onChange={(event) => changeQuery(event.target.value)}
                        placeholder="Search reports"
                      />
                      {query && (
                        <button aria-label="Clear search" onClick={() => changeQuery("")}>
                          <X size={14} />
                        </button>
                      )}
                    </label>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => notify("Filters are up to date.")}
                    >
                      <Filter size={15} />
                      <span className="filter-label">Filter</span>
                      <ArrowDown size={13} />
                    </Button>
                  </div>
                </div>
                {visibleCases.length > 0 ? (
                  <>
                    <DataTable label="Recent workplace reports">
                      <thead>
                        <tr>
                          <th>REPORT</th>
                          <th>CATEGORY</th>
                          <th>STATUS</th>
                          <th>LAST UPDATED</th>
                          <th>
                            <span className="sr-only">Open report</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleCases.map((item) => (
                          <tr
                            key={item.id}
                            className="case-row"
                            onClick={() => setDialog(item)}
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") setDialog(item);
                            }}
                          >
                            <td>
                              <div className="report-cell">
                                <span className="report-icon">
                                  <FileText size={16} />
                                </span>
                                <span>
                                  <strong>{item.subject}</strong>
                                  <small>
                                    {item.id} <span className="row-dot">·</span> Updated by{" "}
                                    {item.role}
                                  </small>
                                </span>
                              </div>
                            </td>
                            <td>
                              <span className="category-text">{item.category}</span>
                            </td>
                            <td>
                              <Badge tone={statusTone[item.status]}>
                                <span className="status-dot" />
                                {item.status}
                              </Badge>
                            </td>
                            <td>
                              <span className="updated-text">{item.updated}</span>
                            </td>
                            <td>
                              <button
                                className="row-open"
                                aria-label={`View ${item.id}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setDialog(item);
                                }}
                              >
                                <ArrowRight size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </DataTable>
                    <Pagination page={page} totalPages={totalPages} onChange={setPage} />
                  </>
                ) : (
                  <EmptyState title="No reports found">
                    Try a different search, or file a new report when you are ready.
                  </EmptyState>
                )}
              </Card>

              <div className="right-column">
                <Card className="attention-card">
                  <div className="card-title-row">
                    <div className="mini-icon mini-icon-blue">
                      <Activity size={17} />
                    </div>
                    <button
                      className="more-button"
                      aria-label="More activity options"
                      onClick={() => notify("Activity menu opened.")}
                    >
                      ···
                    </button>
                  </div>
                  <h3>Action needed</h3>
                  <p className="attention-copy">3 reports need a thoughtful review from you.</p>
                  <div className="attention-preview">
                    <div className="attention-avatar-stack">
                      <Avatar name="Jordan Davis" size="sm" />
                      <Avatar name="Morgan Kim" size="sm" />
                      <Avatar name="Alex Lee" size="sm" />
                    </div>
                    <span>Across 2 teams</span>
                  </div>
                  <Button
                    variant="secondary"
                    className="full-button"
                    onClick={() => {
                      setActiveNav("My reviews");
                      notify("Review queue selected.");
                    }}
                  >
                    Review reports <ArrowRight size={15} />
                  </Button>
                </Card>

                <Card className="activity-card">
                  <div className="section-heading activity-heading">
                    <div>
                      <h2>Recent activity</h2>
                      <p>Latest updates in your workspace</p>
                    </div>
                    <button
                      className="more-button"
                      aria-label="More activity"
                      onClick={() => notify("Activity menu opened.")}
                    >
                      ···
                    </button>
                  </div>
                  <ActivityItem
                    initials="MK"
                    color="lavender"
                    title="Morgan Kim added a note"
                    detail="to HR-2048 · 18 min ago"
                  />
                  <ActivityItem
                    initials="AL"
                    color="peach"
                    title="Alex Lee updated a report"
                    detail="HR-2046 · 1 hour ago"
                  />
                  <ActivityItem
                    initials="JD"
                    color="mint"
                    title="You completed a review"
                    detail="HR-2041 · Yesterday"
                  />
                  <button
                    className="activity-link"
                    onClick={() => notify("Activity history is a demo placeholder.")}
                  >
                    View activity history <ArrowRight size={14} />
                  </button>
                </Card>

                <div className="privacy-note">
                  <ShieldCheck size={17} />
                  <span>
                    <strong>Your privacy matters.</strong> Report details are only shared with the
                    people who need to review them.
                  </span>
                </div>
              </div>
            </div>
            <footer className="page-footer">
              <span>
                Hear. <span>·</span> Demo workspace — sample data only
              </span>
              <span>Made for a more thoughtful workplace</span>
            </footer>
          </div>
        </div>
      </main>

      {dialog === "report" && (
        <ReportDialog
          onClose={onCloseDialog}
          onSubmit={(subject, category) => {
            const id = `HR-${2049 + cases.length - initialCases.length}`;
            setCases((current) => [
              {
                id,
                subject,
                category,
                status: "In review",
                updated: "Just now",
                initials: "JD",
                role,
              },
              ...current,
            ]);
            setActiveTab("All reports");
            setPage(1);
            onCloseDialog();
            notify("Your demo report has been added.");
          }}
        />
      )}
      {dialog && dialog !== "report" && <CaseDialog item={dialog} onClose={onCloseDialog} />}
      {toast && <Toast message={toast} onClose={onCloseToast} />}
    </div>
  );
}

function nextRole(role: Role): Role {
  const roles: Role[] = ["HR", "Employee", "Approver", "Admin"];
  return roles[(roles.indexOf(role) + 1) % roles.length] ?? "HR";
}

export function StatCard({
  label,
  value,
  trend,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string;
  trend: string;
  icon: React.ReactNode;
  tone?: "blue" | "warm" | "green";
}) {
  return (
    <Card className="stat-card">
      <div className={`stat-icon stat-icon-${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-bottom">
        <strong>{value}</strong>
        <span className={`stat-trend ${tone === "green" ? "trend-green" : ""}`}>{trend}</span>
      </div>
    </Card>
  );
}

export function ActivityItem({
  initials,
  color,
  title,
  detail,
}: {
  initials: string;
  color: string;
  title: string;
  detail: string;
}) {
  return (
    <div className="activity-item">
      <span className={`activity-avatar activity-${color}`}>{initials}</span>
      <div>
        <strong>{title}</strong>
        <small>{detail}</small>
      </div>
    </div>
  );
}

export function ReportDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (subject: string, category: string) => void;
}) {
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Workplace conduct");
  const [description, setDescription] = useState("");
  const canSubmit = subject.trim().length > 2 && description.trim().length > 10;
  return (
    <Modal title="Start a new report" onClose={onClose}>
      <p className="modal-description">
        Share what happened. Your report will stay in this demo workspace.
      </p>
      <form
        className="report-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) onSubmit(subject.trim(), category);
        }}
      >
        <Input
          label="What is this about?"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="A short, clear title"
          autoFocus
          maxLength={100}
        />
        <SearchableSelect
          label="Category"
          options={["Workplace conduct", "Fraud", "Safety", "Discrimination", "Compliance"]}
          value={category}
          onChange={setCategory}
        />
        <label className="field">
          <span className="field-label">Tell us a little more</span>
          <textarea
            className="input textarea"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Include the details you feel comfortable sharing."
            maxLength={1000}
          />
        </label>
        <label className="checkbox-row">
          <input type="checkbox" defaultChecked />
          <span>Keep my identity private from the person named</span>
        </label>
        <div className="form-note">
          <ShieldCheck size={16} /> This prototype uses mock data only. Do not enter real or
          sensitive information.
        </div>
        <div className="modal-actions">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            Submit report <ArrowRight size={15} />
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function CaseDialog({ item, onClose }: { item: CaseItem; onClose: () => void }) {
  return (
    <Modal title={item.subject} onClose={onClose}>
      <div className="case-modal-content">
        <div className="case-modal-meta">
          <span>{item.id}</span>
          <Badge tone={statusTone[item.status]}>
            <span className="status-dot" />
            {item.status}
          </Badge>
        </div>
        <p className="case-modal-copy">
          This is a mock case preview for the {item.category.toLowerCase()} category. Case details
          and conversation controls are represented here for design review.
        </p>
        <Stepper
          steps={["Submitted", "In review", "Resolution"]}
          current={item.status === "Resolved" ? 2 : 1}
        />
        <div className="case-meta-grid">
          <div>
            <span>Category</span>
            <strong>{item.category}</strong>
          </div>
          <div>
            <span>Last updated</span>
            <strong>{item.updated}</strong>
          </div>
        </div>
        <div className="case-modal-footer">
          <span>
            <Avatar name={item.role} size="sm" /> Updated by {item.role}
          </span>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </Modal>
  );
}
