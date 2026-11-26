import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useHearSession } from "@/lib/hear-session";
import { emptyWorkplace, loadWorkplace, type WorkplaceSnapshot } from "@/lib/workplace";

const WorkplaceContext = createContext<WorkplaceSnapshot>(emptyWorkplace());

export function WorkplaceProvider({ children }: { children: ReactNode }) {
  const { ready, session } = useHearSession();
  const [snapshot, setSnapshot] = useState<WorkplaceSnapshot>(emptyWorkplace());

  useEffect(() => {
    if (!ready || !session) return;
    let active = true;
    void loadWorkplace().then((next) => {
      if (active) setSnapshot(next);
    });
    return () => {
      active = false;
    };
  }, [ready, session]);

  return <WorkplaceContext.Provider value={snapshot}>{children}</WorkplaceContext.Provider>;
}

export function useWorkplace() {
  return useContext(WorkplaceContext);
}
