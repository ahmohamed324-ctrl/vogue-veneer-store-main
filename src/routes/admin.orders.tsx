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
import { formatPrice, type Order, type OrderItem, type OrderStatus } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/orders")({ component: AdminOrders });

const STATUSES: OrderStatus[] = ["received", "processing", "shipped", "delivered", "cancelled"];

function AdminOrders() {
  const qc = useQueryClient();
  const { data: orders } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      return (data ?? []) as (Order & { order_items: OrderItem[] })[];
    },
  });

  const update = async (id: string, status: OrderStatus) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Status updated");
      // React Query v5 requires object form for invalidateQueries
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
    }
  };

  return (
    <Card className="overflow-x-auto rounded-xl">
      <table className="w-full text-sm">
        <thead className="bg-secondary text-left text-xs">
          <tr>
            <th className="p-3">Order</th>
            <th>Date</th>
            <th>Items</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders?.map((o) => {
            // transformOrder already normalizes these, but fall back gracefully
            const total = (o as any).total ?? (o as any).totalAmount ?? 0;
            const date = (o as any).created_at ?? (o as any).orderDate;
            const items = (o as any).order_items ?? (o as any).orderItems ?? [];
            const status = ((o.status ?? "received") as string).toLowerCase() as OrderStatus;
            return (
              <tr key={o.id} className="border-t">
                <td className="p-3 font-mono text-xs">{String(o.id).slice(0, 8)}</td>
                <td>{date ? new Date(date).toLocaleDateString() : "—"}</td>
                <td>{items.length}</td>
                <td className="font-bold text-price">{formatPrice(total)}</td>
                <td>
                  <Select value={status} onValueChange={(v) => update(o.id, v as OrderStatus)}>
                    <SelectTrigger className="h-8 w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
