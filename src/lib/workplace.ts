import { getSupabase, supabaseConfigError } from "@/lib/supabase";

export type WorkplaceMember = {
  id: string;
  userId: string;
  name: string;
  email: string;
  department: string;
  position: string;
  role: "admin" | "hr" | "employee" | "approver";
  status: "active" | "inactive";
  approverNumber: number | null;
};

export type WorkplaceInvite = {
  id: string;
  name: string;
  email: string;
  role: "hr" | "employee" | "approver";
  code: string;
  publicCode: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  approverNumber: number | null;
  department: string;
  sentAt: string;
};

export type WorkplaceNotice = {
  kind: "NTE" | "NOD";
  title: string;
  body: string;
  issuedAt: string;
};

export type WorkplaceReport = {
  id: string;
  code: string;
  subject: string;
  category: string;
  subcategory: string;
  department: string;
  status: string;
  description: string;
  incidentDate: string;
  incidentLocation: string;
  personsInvolved: string;
  sourceOfKnowledge: string;
  createdAt: string;
  updatedAt: string;
  reporterId: string | null;
  accusedId: string | null;
  assignedApproverId: string | null;
  assignedHrId: string | null;
  investigatorId: string | null;
  rejectionRemarks: string | null;
  handoffStatus: "Awaiting acknowledgment" | "Acknowledged" | null;
  finalSummary: string | null;
  anonymous: boolean;
  notice: WorkplaceNotice | null;
};

export type WorkplaceDocument = {
  kind: "code_of_conduct" | "sanction_table";
  title: string;
  body: string;
};

export type WorkplaceAudit = {
  id: string;
  action: string;
  createdAt: string;
};

export type WorkplaceReference = {
  id: string;
  kind: "category" | "subcategory" | "department" | "location" | "source";
  label: string;
  parentLabel: string;
  active: boolean;
};

export type WorkplaceSnapshot = {
  ready: boolean;
  error: string | null;
  organizationName: string;
  members: WorkplaceMember[];
  invites: WorkplaceInvite[];
  positions: string[];
  documents: WorkplaceDocument[];
  audits: WorkplaceAudit[];
  reports: WorkplaceReport[];
  referenceItems: WorkplaceReference[];
};

const emptySnapshot: WorkplaceSnapshot = {
  ready: false,
  error: null,
  organizationName: "",
  members: [],
  invites: [],
  positions: [],
  documents: [],
  audits: [],
  reports: [],
  referenceItems: [],
};

export function emptyWorkplace(): WorkplaceSnapshot {
  return emptySnapshot;
}

export function documentText(
  documents: WorkplaceDocument[],
  title: "Code of Conduct" | "Sanction Table",
) {
  const kind = title === "Code of Conduct" ? "code_of_conduct" : "sanction_table";
  const document = documents.find((item) => item.kind === kind);
  const body = document?.body.trim();
  if (body) return body;
  if (document) return `${document.title} has no text saved yet.`;
  return "This document has not been added for your organization.";
}

export function formatWorkplaceDate(value: string) {
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function memberRoleLabel(role: WorkplaceMember["role"]) {
  if (role === "admin") return "System Admin";
  if (role === "hr") return "HR";
  if (role === "approver") return "Approver";
  return "Employee";
}

export function personOption(member: WorkplaceMember) {
  return `${member.name} — ${member.userId} · ${memberRoleLabel(member.role)}`;
}

export function approverOption(member: WorkplaceMember) {
  return `Approver #${member.approverNumber ?? ""} – ${member.name} (${member.userId})`;
}

export function memberById(members: WorkplaceMember[], id: string | null) {
  if (!id) return null;
  return members.find((member) => member.id === id) ?? null;
}

export async function loadWorkplace(): Promise<WorkplaceSnapshot> {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) {
    return { ...emptySnapshot, ready: true, error: missing ?? "Supabase is not configured." };
  }

  const [organization, profiles, emails, invites, positions, documents, audits, reports, notices, references] =
    await Promise.all([
      supabase.from("organizations").select("name").limit(1).maybeSingle(),
      supabase
        .from("profiles")
        .select("id, public_code, role, full_name, department, position, approver_number, status"),
      supabase.from("profile_private").select("profile_id, email"),
      supabase
        .from("account_invites")
        .select(
          "id, email, full_name, role, department, invite_code, public_code, approver_number, status, created_at",
        )
        .order("created_at", { ascending: false }),
      supabase.from("positions").select("label").order("label"),
      supabase.from("organization_documents").select("kind, title, body"),
      supabase.from("audit_logs").select("id, action, created_at").order("created_at", { ascending: false }),
      supabase.from("visible_reports").select("*").order("created_at", { ascending: false }),
      supabase.from("case_documents").select("case_id, kind, body, status, created_at").order("created_at", { ascending: false }),
      supabase.from("reference_items").select("id, kind, label, parent_id, active"),
    ]);

  const errors = [organization, profiles, emails, invites, positions, documents, audits, reports, notices, references]
    .map((result) => result.error?.message)
    .filter((message): message is string => Boolean(message));

  const emailByProfile = new Map(
    ((emails.data ?? []) as { profile_id: string; email: string }[]).map((row) => [row.profile_id, row.email]),
  );
  const members = ((profiles.data ?? []) as ProfileRow[]).map((row) => ({
    id: row.id,
    userId: row.public_code,
    name: row.full_name,
    email: emailByProfile.get(row.id) ?? "",
    department: row.department?.trim() || "",
    position: row.position?.trim() || "",
    role: row.role,
    status: row.status,
    approverNumber: row.approver_number,
  }));
  const referenceRows = (references.data ?? []) as ReferenceRow[];
  const referenceById = new Map(referenceRows.map((row) => [row.id, row.label]));
  const noticeByCase = new Map<string, WorkplaceNotice>();
  for (const row of (notices.data ?? []) as NoticeRow[]) {
    if (noticeByCase.has(row.case_id)) continue;
    if (row.kind !== "NTE" && row.kind !== "NOD") continue;
    if (row.status !== "approved") continue;
    noticeByCase.set(row.case_id, {
      kind: row.kind,
      title: row.kind === "NTE" ? "Notice to Explain" : "Notice of Decision",
      body: row.body,
      issuedAt: row.created_at,
    });
  }

  return {
    ready: true,
    error: errors[0] ?? null,
    organizationName: organization.data?.name?.trim() || "Workspace",
    members,
    invites: ((invites.data ?? []) as InviteRow[]).map((row) => ({
      id: row.id,
      name: row.full_name,
      email: row.email,
      role: row.role,
      code: row.invite_code,
      publicCode: row.public_code,
      status: row.status,
      approverNumber: row.approver_number,
      department: row.department?.trim() || "",
      sentAt: row.created_at,
    })),
    positions: ((positions.data ?? []) as { label: string }[]).map((row) => row.label),
    documents: ((documents.data ?? []) as WorkplaceDocument[]).map((row) => ({
      kind: row.kind,
      title: row.title,
      body: row.body ?? "",
    })),
    audits: ((audits.data ?? []) as { id: string; action: string; created_at: string }[]).map((row) => ({
      id: row.id,
      action: row.action,
      createdAt: row.created_at,
    })),
    reports: ((reports.data ?? []) as ReportRow[]).map((row) => ({
      id: row.id,
      code: row.code,
      subject: row.subject?.trim() || row.category,
      category: row.category,
      subcategory: row.subcategory,
      department: row.department,
      status: row.status,
      description: row.description ?? "",
      incidentDate: String(row.incident_date).slice(0, 10),
      incidentLocation: row.incident_location,
      personsInvolved: row.persons_involved,
      sourceOfKnowledge: row.source_of_knowledge,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      reporterId: row.reporter_id,
      accusedId: row.accused_id,
      assignedApproverId: row.assigned_approver_id,
      assignedHrId: row.assigned_hr_id,
      investigatorId: row.investigator_id,
      rejectionRemarks: row.rejection_remarks,
      handoffStatus: row.handoff_status,
      finalSummary: row.final_summary,
      anonymous: row.anonymous,
      notice: noticeByCase.get(row.id) ?? null,
    })),
    referenceItems: referenceRows.map((row) => ({
      id: row.id,
      kind: row.kind,
      label: row.label,
      parentLabel: row.parent_id ? (referenceById.get(row.parent_id) ?? "") : "",
      active: row.active,
    })),
  };
}

type ProfileRow = {
  id: string;
  public_code: string;
  role: WorkplaceMember["role"];
  full_name: string;
  department: string | null;
  position: string | null;
  approver_number: number | null;
  status: "active" | "inactive";
};

type InviteRow = {
  id: string;
  email: string;
  full_name: string;
  role: WorkplaceInvite["role"];
  department: string | null;
  invite_code: string;
  public_code: string;
  approver_number: number | null;
  status: WorkplaceInvite["status"];
  created_at: string;
};

type NoticeRow = {
  case_id: string;
  kind: string;
  body: string;
  status: string;
  created_at: string;
};

type ReferenceRow = {
  id: string;
  kind: WorkplaceReference["kind"];
  label: string;
  parent_id: string | null;
  active: boolean;
};

type ReportRow = {
  id: string;
  code: string;
  subject: string | null;
  category: string;
  subcategory: string;
  department: string;
  status: string;
  description: string | null;
  incident_date: string;
  incident_location: string;
  persons_involved: string;
  source_of_knowledge: string;
  created_at: string;
  updated_at: string;
  reporter_id: string | null;
  accused_id: string | null;
  assigned_approver_id: string | null;
  assigned_hr_id: string | null;
  investigator_id: string | null;
  rejection_remarks: string | null;
  handoff_status: WorkplaceReport["handoffStatus"];
  final_summary: string | null;
  anonymous: boolean;
};
