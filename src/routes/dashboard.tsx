import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ApproverWorkspace } from "@/components/approver-workspace";
import { EmployeeWorkspace, type EmployeeProfile } from "@/components/employee-workspace";
import { HRWorkspace } from "@/components/hr-workspace";
import { SystemAdminWorkspace } from "@/components/system-admin-workspace";
import { useHearSession } from "@/lib/hear-session";
import { usePrototypeNavigate } from "@/lib/prototype-nav";
import { WorkplaceProvider } from "@/lib/workplace-context";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Hear." },
      { name: "description", content: "Your Hear. workspace." },
      { property: "og:title", content: "Dashboard — Hear." },
      { property: "og:description", content: "Your Hear. workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Workspace,
});

function profileFromAccount(account: { userId: string; name: string; email: string; department: string }): EmployeeProfile {
  return { id: account.userId, name: account.name, email: account.email, department: account.department };
}

function Workspace() {
  const onNavigate = usePrototypeNavigate();
  const { ready, session, setRole, signOut } = useHearSession();
  useEffect(() => {
    if (ready && !session) onNavigate("signin");
  }, [ready, session, onNavigate]);
  if (!ready || !session) return null;
  const exit = () => {
    signOut();
    onNavigate("home");
  };
  const workspace = (() => {
    if (session.role === "Employee") {
      const profile = profileFromAccount(session.account);
      return <EmployeeWorkspace profile={profile} profiles={[profile]} onProfileChange={() => undefined} onExit={exit} />;
    }
    if (session.role === "HR") return <HRWorkspace accountName={session.account.name} onRoleChange={setRole} onExit={exit} />;
    if (session.role === "Admin") return <SystemAdminWorkspace accountName={session.account.name} onRoleChange={setRole} onExit={exit} />;
    return <ApproverWorkspace accountName={session.account.name} onRoleChange={setRole} onExit={exit} />;
  })();
  return <WorkplaceProvider>{workspace}</WorkplaceProvider>;
}
