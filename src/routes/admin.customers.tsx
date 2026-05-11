import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

function AdminCustomers() {
  const { user: currentUser } = useAuth();
  const qc = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data } = await supabase.from("users").select("*");
      return data as any[];
    },
  });

  const updateRole = async (userId: string, role: string) => {
    if (userId === currentUser?.id) {
      toast.error("You cannot change your own role");
      return;
    }

    try {
      await (supabase.from("users") as any).updateRole(userId, role);
      toast.success("Role updated successfully");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    }
  };

  if (isLoading) return <div className="p-8 text-center text-zinc-400">Loading users...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Customer Management</h2>
        <p className="text-muted-foreground">
          View all registered users and manage their administrative roles.
        </p>
      </div>

      <Card className="overflow-hidden border-zinc-800 bg-zinc-950/50 backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Email</th>
                <th className="px-6 py-4 font-medium">Current Roles</th>
                <th className="px-6 py-4 font-medium">Manage Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {users?.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-900/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-zinc-100">{u.fullName || "N/A"}</div>
                    <div className="text-xs text-zinc-500 font-mono">{u.id}</div>
                  </td>
                  <td className="px-6 py-4 text-zinc-300">{u.email}</td>
                  <td className="px-6 py-4">
                    <div className="flex gap-1 flex-wrap">
                      {u.roles.map((r: string) => (
                        <span 
                          key={r} 
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            r === 'Admin' ? 'bg-amber-500/10 text-amber-500' : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Select 
                      defaultValue={u.roles.includes('Admin') ? 'Admin' : 'Customer'} 
                      onValueChange={(v) => updateRole(u.id, v)}
                      disabled={u.id === currentUser?.id}
                    >
                      <SelectTrigger className="h-8 w-32 bg-zinc-900 border-zinc-800 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-zinc-800">
                        <SelectItem value="Customer">Customer</SelectItem>
                        <SelectItem value="Admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
