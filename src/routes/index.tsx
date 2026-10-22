import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Megaphone, ShieldCheck, Users, UserCheck, User } from "lucide-react";
import { useStore, type Role } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — Whistle" },
      { name: "description", content: "Sign in to Whistle with a demo account: admin, HR, employee or approver." },
      { property: "og:title", content: "Sign in — Whistle" },
      { property: "og:description", content: "Confidential whistleblower reporting demo." },
    ],
  }),
  component: Login,
});

const icon: Record<Role, typeof User> = { admin: ShieldCheck, hr: Users, employee: User, approver: UserCheck };
const label: Record<Role, string> = { admin: "System Admin", hr: "HR", employee: "Employee", approver: "Approver" };

function Login() {
  const { users, login } = useStore();
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-11 w-11 rounded-xl bg-brand text-brand-foreground flex items-center justify-center"><Megaphone className="h-5 w-5" /></div>
          <span className="text-xl font-bold">Whistle</span>
        </div>
        <h1 className="text-3xl font-semibold">Welcome back</h1>
        <p className="text-muted-foreground mt-1 mb-6">Pick a demo account to sign in — no password needed.</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {users.map((u) => {
            const I = icon[u.role];
            return (
              <button key={u.id} onClick={() => { login(u.id); nav({ to: "/dashboard" }); }}
                className="card-soft p-5 text-left flex items-center gap-4 hover:-translate-y-0.5 transition">
                <div className="h-12 w-12 rounded-xl bg-accent text-accent-foreground flex items-center justify-center"><I className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-sm text-muted-foreground">{u.email}</div>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground">{label[u.role]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
