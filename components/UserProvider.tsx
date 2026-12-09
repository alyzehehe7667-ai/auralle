"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type User = { id: string; email: string; name: string; role?: "user" | "admin"; status?: "active" | "suspended"; isAdmin?: boolean } | null;
type Ctx = { user: User; loading: boolean; db: boolean; refresh: () => Promise<void>; setUser: (u: User) => void };

const UserContext = createContext<Ctx>({ user: null, loading: true, db: true, refresh: async () => {}, setUser: () => {} });

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [db, setDb] = useState(true);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user ?? null);
      setDb(Boolean(data.db));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return <UserContext.Provider value={{ user, loading, db, refresh, setUser }}>{children}</UserContext.Provider>;
}

export const useUser = () => useContext(UserContext);
