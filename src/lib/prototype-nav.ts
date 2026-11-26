import { useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";

export type Page = "home" | "signup" | "signin" | "track" | "workspace";

const path = {
  home: "/",
  signup: "/signup",
  signin: "/signin",
  track: "/track",
  workspace: "/dashboard",
} as const;

export function usePrototypeNavigate() {
  const navigate = useNavigate();
  return useCallback((page: Page) => {
    void navigate({ to: path[page] });
  }, [navigate]);
}
