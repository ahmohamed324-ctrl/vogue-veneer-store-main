import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { type Notification } from "@/lib/types";

export const Route = createFileRoute("/account/notifications")({ component: NotificationsPage });

function NotificationsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: notifs } = useQuery({
    queryKey: ["notifs", user?.id],
    enabled: !!user,
    queryFn: async () =>
      ((
        await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", user!.id)
          .order("created_at", { ascending: false })
      ).data as Notification[]) ?? [],
  });

  const markAll = async () => {
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    qc.invalidateQueries();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Notifications</h2>
        <Button variant="outline" size="sm" onClick={markAll}>
          Mark all as read
        </Button>
      </div>
      {!notifs?.length ? (
        <Card className="p-12 text-center text-muted-foreground">No notifications.</Card>
      ) : (
        notifs.map((n) => (
          <Card key={n.id} className={`p-4 ${!n.read ? "border-l-4 border-l-ring" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{n.title}</p>
                <p className="text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
              {n.link && (
                <Link to={n.link} className="text-xs text-ring">
                  View →
                </Link>
              )}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
