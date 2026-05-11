import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({ component: AdminUsers });

function AdminUsers() {
  const qc = useQueryClient();
  const { data: users } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, created_at")
        .order("created_at", { ascending: false });
      const { data: roles } = await supabase.from("user_roles").select("user_id, role");
      return (profiles ?? []).map((p: any) => ({
        ...p,
        roles: (roles ?? [])
          .filter((r: any) => r.user_id === p.id)
          .map((r: any) => r.role as string),
      }));
    },
  });

  const toggleAdmin = async (uid: string, isAdmin: boolean) => {
    if (isAdmin) {
      await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", "admin");
    } else {
      const { error } = await supabase.from("user_roles").insert({ user_id: uid, role: "admin" });
      if (error) {
        toast.error(error.message);
        return;
      }
    }
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    toast.success("Updated");
  };

  return (
    <Card className="overflow-x-auto rounded-xl">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left text-xs">
          <tr>
            <th className="p-3">Name</th>
            <th>Joined</th>
            <th>Roles</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users?.map((u: any) => {
            const isAdmin = (u.roles || []).includes("admin");
            return (
              <tr key={u.id} className="border-t">
                <td className="p-3">{u.full_name ?? "—"}</td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
                <td>{(u.roles || []).join(", ") || "customer"}</td>
                <td className="text-right">
                  <Button
                    size="sm"
                    variant={isAdmin ? "destructive" : "outline"}
                    onClick={() => toggleAdmin(u.id, isAdmin)}
                    className="rounded-xl"
                  >
                    {isAdmin ? "Revoke admin" : "Make admin"}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
