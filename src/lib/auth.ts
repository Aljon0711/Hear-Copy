import type { Role } from "@/lib/demo-accounts";
import { getSupabase, supabaseConfigError } from "@/lib/supabase";

export type HearAccount = {
  userId: string;
  name: string;
  email: string;
  department: string;
};

const roleLabel: Record<string, Role> = {
  employee: "Employee",
  hr: "HR",
  approver: "Approver",
  admin: "Admin",
};

export async function loadAccount(): Promise<{ role: Role; account: HearAccount } | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("public_code, role, full_name, department")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (error || !data) return null;

  const role = roleLabel[data.role];
  if (!role) return null;
  return {
    role,
    account: {
      userId: data.public_code,
      name: data.full_name,
      email: userData.user.email ?? "",
      department: data.department ?? "",
    },
  };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", session: null };
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) return { error: error.message, session: null };
  const session = await loadAccount();
  if (!session) return { error: "Signed in, but this login has no Hear profile yet.", session: null };
  return { error: null, session };
}

export async function registerOrganization(input: {
  organizationName: string;
  fullName: string;
  email: string;
  password: string;
}) {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", pendingEmail: false, session: null };
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      data: {
        organization_name: input.organizationName.trim(),
        full_name: input.fullName.trim(),
      },
      ...redirectOption(),
    },
  });
  if (error) return { error: error.message, pendingEmail: false, session: null };
  if (!data.session) return { error: null, pendingEmail: true, session: null };
  const session = await loadAccount();
  if (!session) return { error: "The account was created, but the workplace profile is not ready yet.", pendingEmail: false, session: null };
  return { error: null, pendingEmail: false, session };
}

export async function joinWithInvite(input: {
  invite: string;
  fullName: string;
  department: string;
  password: string;
}) {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", pendingEmail: false, session: null };
  const invite = input.invite.trim();
  if (!invite.includes("@")) {
    return {
      error: "Enter the work email on the invitation. Hear uses that email as the login.",
      pendingEmail: false,
      session: null,
    };
  }
  const { data, error } = await supabase.auth.signUp({
    email: invite.toLowerCase(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        department: input.department.trim(),
      },
      ...redirectOption(),
    },
  });
  if (error) return { error: error.message, pendingEmail: false, session: null };
  if (!data.session) return { error: null, pendingEmail: true, session: null };
  const session = await loadAccount();
  if (!session) return { error: "The account was created, but the workplace profile is not ready yet.", pendingEmail: false, session: null };
  return { error: null, pendingEmail: false, session };
}

export async function sendPasswordReset(email: string) {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return missing ?? "Supabase is not configured.";
  const address = email.trim().toLowerCase();
  if (!address.includes("@")) return "Enter your email address above, then request a reset.";
  const redirect = redirectTo();
  const { error } = await supabase.auth.resetPasswordForEmail(
    address,
    redirect ? { redirectTo: redirect } : undefined,
  );
  return error ? error.message : null;
}

export async function trackCase(code: string, token: string) {
  const supabase = getSupabase();
  const missing = supabaseConfigError();
  if (!supabase || missing) return { error: missing ?? "Supabase is not configured.", match: null };
  const { data, error } = await supabase.rpc("track_case", {
    p_code: code.trim(),
    p_token: token.trim(),
  });
  if (error) return { error: error.message, match: null };
  const row = Array.isArray(data) ? data[0] : null;
  if (!row?.status) return { error: null, match: null };
  return { error: null, match: { status: String(row.status), summary: String(row.summary ?? "") } };
}

export async function signOutAccount() {
  const supabase = getSupabase();
  if (supabase) await supabase.auth.signOut();
}

function redirectOption() {
  const redirect = redirectTo();
  return redirect ? { emailRedirectTo: redirect } : {};
}

function redirectTo() {
  if (typeof window === "undefined") return null;
  return `${window.location.origin}/signin`;
}
