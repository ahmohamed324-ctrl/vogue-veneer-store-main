import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/reviews")({ component: AdminReviews });

function AdminReviews() {
  const qc = useQueryClient();
  const { data: reviews } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () =>
      (
        await supabase
          .from("reviews")
          .select("*, products(title)")
          .order("created_at", { ascending: false })
      ).data ?? [],
  });

  const approve = async (id: string) => {
    const { error } = await supabase.from("reviews").update({ approved: true }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Approved");
      qc.invalidateQueries({ queryKey: ["admin-reviews"] });
    }
  };

  const del = async (id: string) => {
    if (!confirm("Delete review?")) return;
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["admin-reviews"] });
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Reviews</h2>
      <Card>
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-xs">
            <tr>
              <th className="p-3">Product</th>
              <th>Rating</th>
              <th>Text</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reviews?.map((r: any) => (
              <tr key={r.id} className="border-t">
                <td className="p-3">{r.products?.title ?? "—"}</td>
                <td>{r.rating}</td>
                <td>{r.text}</td>
                <td className="text-right">
                  <Button size="icon" variant="ghost" onClick={() => approve(r.id)}>
                    Approve
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => del(r.id)}>
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
