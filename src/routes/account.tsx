import { createFileRoute, Outlet, Link, useLocation } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { User, Package, MapPin, Bell } from "lucide-react";

export const Route = createFileRoute("/account")({
  component: AccountLayout,
});

const NAV = [
  { to: "/account/profile", label: "Profile", icon: User },
  { to: "/account/orders", label: "Orders", icon: Package },
  { to: "/account/addresses", label: "Addresses", icon: MapPin },
  { to: "/account/notifications", label: "Notifications", icon: Bell },
];

function AccountLayout() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (!loading && !user) nav({ to: "/auth" });
  }, [user, loading, nav]);
  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-3 py-6 lg:px-6">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="rounded border bg-card p-2">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className={`flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-accent ${loc.pathname === n.to ? "bg-accent font-semibold" : ""}`}
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </aside>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
