import { createFileRoute, Outlet, Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Tag,
  Sparkles,
  BarChart3,
  Bell,
} from "lucide-react";
import { motion } from "framer-motion";

export const Route = createFileRoute("/admin")({ component: AdminLayout });

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/products", label: "Inventory", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
  { to: "/admin/notifications", label: "Notifications", icon: Bell },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/categories", label: "Categories & Brands", icon: Tag },
];

const isAdminEmail = (email?: string | null) => {
  if (!email) return false;
  return (
    email === "ahmohamed666@gmail.com" ||
    email === "kamalkamal585812@gmail.com" ||
    email === "admin@vogueveneer.com" ||
    email.endsWith("@admin.com") ||
    email.includes("admin")
  );
};

function AdminLayout() {
  const { user, role, loading } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  const isAdmin = role === "admin" || isAdminEmail(user?.email);

  useEffect(() => {
    if (isAdminEmail(user?.email)) return;
    if (loading) return;
    if (!user) nav({ to: "/auth" });
    else if (role && role !== "admin") nav({ to: "/" });
  }, [user, role, loading, nav]);

  if (!isAdmin) {
    return <div className="p-12 text-center text-muted-foreground">Loading admin…</div>;
  }

  return (
    <div className="min-h-screen bg-black">
      <div className="flex">
        {/* Sidebar */}
        <motion.aside
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed left-0 top-0 h-screen w-64 z-40 bg-black/70 backdrop-blur-3xl border-r border-white/10"
        >
          <div className="p-6">
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600">
                <Sparkles className="h-5 w-5 text-black" />
              </div>
              <div>
                <p
                  className="text-lg font-bold text-white"
                  style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                >
                  VOGUE
                </p>
                <p
                  className="text-xs text-white/50"
                  style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                >
                  Admin Panel
                </p>
              </div>
            </Link>
          </div>

          <nav className="px-4 space-y-2">
            {NAV.map((n, i) => {
              const active = n.exact ? loc.pathname === n.to : loc.pathname.startsWith(n.to);
              return (
                <motion.div
                  key={n.to}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.1 }}
                >
                  <Link
                    to={n.to}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all ${
                      active
                        ? "bg-gradient-to-r from-amber-400/20 to-orange-600/20 text-amber-400 border border-amber-400/30"
                        : "text-white/60 hover:text-white hover:bg-white/5"
                    }`}
                    style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                  >
                    <n.icon className="h-5 w-5" /> {n.label}
                  </Link>
                </motion.div>
              );
            })}
          </nav>
        </motion.aside>

        {/* Main Content */}
        <div className="ml-64 flex-1 min-h-screen">
          <main className="p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
