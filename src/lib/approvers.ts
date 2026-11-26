import { getSupabase, supabaseConfigError } from "@/lib/supabase";

export type ApproverDirectoryEntry = {
  userId: string;
  name: string;
  email: string;
  number: number;
  state: "active" | "inactive" | "pending";
};

type ApproverDirectoryRow = {
  public_code: string;
  approver_number: number;
  full_name: string;
  email: string;
  state: string;
};

type ApproverInviteRow = {
  public_code: string;
  approver_number: number;
  full_name: string;
  email: string;
  status: string;
};

export async function listApproverAccounts(): Promise<{
  error: string | null;
  approvers: ApproverDirectoryEntry[];
}> {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", approvers: [] };

  const { data, error } = await supabase.rpc("list_approver_accounts");
  if (error) return { error: error.message, approvers: [] };

  const rows = Array.isArray(data) ? (data as ApproverDirectoryRow[]) : [];
  return {
    error: null,
    approvers: rows
      .map(mapDirectoryRow)
      .sort((left, right) => left.number - right.number),
  };
}

export async function inviteApprover(fullName: string, email: string): Promise<{
  error: string | null;
  approver: ApproverDirectoryEntry | null;
}> {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", approver: null };

  const { data, error } = await supabase.rpc("invite_approver", {
    p_full_name: fullName.trim(),
    p_email: email.trim(),
  });
  if (error) return { error: error.message, approver: null };

  const row = (Array.isArray(data) ? data[0] : data) as ApproverInviteRow | null;
  if (!row?.public_code || row.approver_number == null) {
    return { error: "The approver was saved, but the new account details were not returned.", approver: null };
  }

  return {
    error: null,
    approver: {
      userId: row.public_code,
      name: row.full_name,
      email: row.email,
      number: row.approver_number,
      state: row.status === "pending" ? "pending" : "active",
    },
  };
}

function mapDirectoryRow(row: ApproverDirectoryRow): ApproverDirectoryEntry {
  const state = row.state === "active" || row.state === "inactive" ? row.state : "pending";
  return {
    userId: row.public_code,
    name: row.full_name,
    email: row.email,
    number: row.approver_number,
    state,
  };
}
