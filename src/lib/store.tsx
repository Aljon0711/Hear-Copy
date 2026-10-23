import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Role = "admin" | "hr" | "employee" | "approver";
export type User = { id: string; name: string; email: string; role: Role; dept: string; approverLevel?: 1 | 2 };
export type DocKind = "NTE" | "Explanation" | "NOD";
export type Doc = {
  id: string; kind: DocKind; body: string; by: string; at: string;
  status: "pending" | "approved" | "rejected"; penalty?: string | undefined;
};
export type CaseStatus = "Pending Approval" | "Under Investigation" | "NTE Issued" | "Explanation Received" | "Closed" | "Rejected";
export type Case = {
  code: string; reporterId: string; accusedId: string; category: string; description: string;
  anonymous: boolean; status: CaseStatus; createdAt: string; docs: Doc[]; log: { at: string; text: string }[];
  subcategory?: string; incidentDate?: string; incidentLocation?: string;
  reportReviewedAt?: string; explanationReviewedAt?: string;
  chat?: { participantIds: string[]; messages: { id: string; by: string; body: string; at: string }[] };
  reporterChat?: { participantIds: string[]; messages: { id: string; by: string; body: string; at: string }[] };
};
export type Invite = { email: string; name: string; at: string };

export const DEMO_USERS: User[] = [
  { id: "u1", name: "Alex Admin", email: "admin@demo.com", role: "admin", dept: "IT" },
  { id: "u2", name: "Hannah Reyes", email: "hr@demo.com", role: "hr", dept: "Human Resources" },
  { id: "u3", name: "Ethan Cruz", email: "ethan@demo.com", role: "employee", dept: "Sales" },
  { id: "u4", name: "Mia Santos", email: "mia@demo.com", role: "employee", dept: "Finance" },
  { id: "u5", name: "Leo Garcia", email: "leo@demo.com", role: "employee", dept: "Operations" },
  { id: "u6", name: "Paula Lim", email: "approver@demo.com", role: "approver", dept: "Legal", approverLevel: 1 },
];

const now = () => new Date().toISOString();
const seedCases: Case[] = [
  {
    code: "WB-2026-0001", reporterId: "u3", accusedId: "u5", category: "Fraud",
    description: "Suspected falsified expense reimbursements for October trips.", anonymous: true,
    status: "NTE Issued", createdAt: "2026-10-12T09:00:00Z",
    docs: [{ id: "d1", kind: "NTE", body: "You are directed to explain in writing within 5 days the alleged falsified expense claims.", by: "u2", at: "2026-10-14T09:00:00Z", status: "approved" }],
    log: [{ at: "2026-10-12T09:00:00Z", text: "Report filed" }, { at: "2026-10-13T09:00:00Z", text: "Report approved" }, { at: "2026-10-14T09:00:00Z", text: "NTE approved and issued" }],
  },
  {
    code: "WB-2026-0002", reporterId: "u4", accusedId: "u3", category: "Harassment",
    description: "Repeated inappropriate comments during team meetings.", anonymous: false,
    status: "Pending Approval", createdAt: "2026-10-20T09:00:00Z", docs: [],
    log: [{ at: "2026-10-20T09:00:00Z", text: "Report filed" }],
  },
];

type DB = { users: User[]; cases: Case[]; invites: Invite[] };
type Ctx = DB & {
  me: User | null; login: (id: string) => void; logout: () => void;
  update: (fn: (db: DB) => DB) => void; ready: boolean;
};
const C = createContext<Ctx | null>(null);
const KEY = "wb-db-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>({ users: DEMO_USERS, cases: seedCases, invites: [] });
  const [meId, setMeId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw) setDb(JSON.parse(raw));
    setMeId(localStorage.getItem("wb-me"));
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(db)); }, [db, ready]);
  const me = db.users.find((u) => u.id === meId) ?? null;
  return (
    <C.Provider value={{
      ...db, me, ready,
      login: (id) => { localStorage.setItem("wb-me", id); setMeId(id); },
      logout: () => { localStorage.removeItem("wb-me"); setMeId(null); },
      update: (fn) => setDb((d) => fn(d)),
    }}>{children}</C.Provider>
  );
}
export function useStore() {
  const store = useContext(C);
  if (!store) throw new Error("StoreProvider is required");
  return store;
}

export const stamp = now;
export function nextCode(cases: Case[]) {
  return `WB-2026-${String(cases.length + 1).padStart(4, "0")}`;
}
export function patchCase(db: DB, code: string, fn: (c: Case) => Case): DB {
  return { ...db, cases: db.cases.map((c) => (c.code === code ? fn(c) : c)) };
}
