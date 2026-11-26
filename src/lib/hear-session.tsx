import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  joinWithInvite,
  loadAccount,
  registerOrganization,
  signInWithEmail,
  signOutAccount,
  type HearAccount,
} from "@/lib/auth";
import type { Role } from "@/lib/demo-accounts";
import { getSupabase } from "@/lib/supabase";

type Session = { role: Role; account: HearAccount };

type HearSession = {
  ready: boolean;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  registerOrganization: (input: {
    organizationName: string;
    fullName: string;
    email: string;
    password: string;
  }) => Promise<{ error: string | null; pendingEmail: boolean }>;
  joinWithInvite: (input: {
    invite: string;
    fullName: string;
    department: string;
    password: string;
  }) => Promise<{ error: string | null; pendingEmail: boolean }>;
  setRole: (role: Role) => void;
  setAccount: (account: HearAccount) => void;
  signOut: () => void;
};

const HearSessionContext = createContext<HearSession | null>(null);

export function HearSessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setReady(true);
      return;
    }
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session ? await loadAccount() : null);
      setReady(true);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!next) {
        setSession(null);
        return;
      }
      void loadAccount().then((account) => {
        if (active) setSession(account);
      });
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <HearSessionContext.Provider value={{
      ready,
      session,
      signIn: async (email, password) => {
        const result = await signInWithEmail(email, password);
        if (result.session) setSession(result.session);
        return result.error;
      },
      registerOrganization: async (input) => {
        const result = await registerOrganization(input);
        if (result.session) setSession(result.session);
        return { error: result.error, pendingEmail: result.pendingEmail };
      },
      joinWithInvite: async (input) => {
        const result = await joinWithInvite(input);
        if (result.session) setSession(result.session);
        return { error: result.error, pendingEmail: result.pendingEmail };
      },
      setRole: () => undefined,
      setAccount: () => undefined,
      signOut: () => {
        setSession(null);
        void signOutAccount();
      },
    }}>{children}</HearSessionContext.Provider>
  );
}

export function useHearSession() {
  const session = useContext(HearSessionContext);
  if (!session) throw new Error("HearSessionProvider is required");
  return session;
}
