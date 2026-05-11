import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Role = "admin" | "customer";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  role: Role | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshRole: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdminEmail = (email?: string | null) => {
    if (!email) return false;
    return (
      email === "ahmohamed666@gmail.com" ||
      email === "kamalkamal585812@gmail.com" ||
      email.endsWith("@admin.com") ||
      email.includes("admin")
    );
  };

  const fetchRole = async (uid: string, email?: string) => {
    if (email === "kamalkamal585812@gmail.com" || isAdminEmail(email)) {
      setRole("admin");
      return;
    }
    // Check role from localStorage first (set during login)
    try {
      const userStr = localStorage.getItem('vogue_user');
      if (userStr) {
        const stored = JSON.parse(userStr);
        if (stored.role) {
          setRole(stored.role.toLowerCase() === 'admin' ? 'admin' : 'customer');
          return;
        }
      }
    } catch {}
    try {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", uid);
      if (data?.some((r) => r.role === "admin")) setRole("admin");
      else if (data && data.length > 0) setRole("customer");
      else setRole("customer");
    } catch (err) {
      console.error("Role fetch error:", err);
      setRole("customer");
    }
  };

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, sess) => {
      const session = sess as any;
      if (_event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setRole(null);
        setLoading(false);
        return;
      }
      // SIGNED_IN: session may be the full session or just a session-like object
      const userObj = session?.user ?? null;
      setSession(session);
      setUser(userObj);
      if (userObj) {
        if (isAdminEmail(userObj.email)) {
          setRole("admin");
        } else {
          setTimeout(() => fetchRole(userObj.id, userObj.email), 0);
        }
      } else {
        setRole(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session: sess } }) => {
      const session = sess as any;
      const userObj = session?.user ?? null;
      setSession(session);
      setUser(userObj);
      if (userObj) {
        if (isAdminEmail(userObj.email)) {
          setRole("admin");
        } else {
          fetchRole(userObj.id, userObj.email);
        }
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setRole(null);
  };

  const refreshRole = async () => {
    if (user) {
      if (isAdminEmail(user.email)) {
        setRole("admin");
      } else {
        await fetchRole(user.id, user.email);
      }
    }
  };

  return (
    <Ctx.Provider value={{ user, session, role, loading, signOut, refreshRole }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
