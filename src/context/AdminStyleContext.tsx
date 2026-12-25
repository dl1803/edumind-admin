"use client";

import { createContext, useContext, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const AdminStyleContext = createContext(false);

export function AdminStyleProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const enabled = /^\/(?:students(?:\/[^/]+)?|settings)\/?$/.test(pathname ?? "");
  return <AdminStyleContext.Provider value={enabled}>{children}</AdminStyleContext.Provider>;
}

export function useAdminTokens() {
  return useContext(AdminStyleContext);
}
