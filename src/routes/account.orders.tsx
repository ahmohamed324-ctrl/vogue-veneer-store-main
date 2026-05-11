import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { formatPrice, type Order, type OrderItem, type OrderStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { CheckCircle2, Package, Truck, ShoppingBag, XCircle, CreditCard, Banknote } from "lucide-react";

export const Route = createFileRoute("/account/orders")({ component: OrdersPage });

const STATUS_STEPS: OrderStatus[] = ["received", "processing", "shipped", "delivered"];

const STATUS_ICONS: Record<OrderStatus, React.ReactNode> = {
  received: <ShoppingBag className="h-5 w-5" />,
  processing: <Package className="h-5 w-5" />,
  shipped: <Truck className="h-5 w-5" />,
  delivered: <CheckCircle2 className="h-5 w-5" />,
  cancelled: <XCircle className="h-5 w-5" />,
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  received: "Order Received",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function OrdersPage() {
  const { user } = useAuth();
  const { data: orders } = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return (data ?? []) as (Order & { order_items: OrderItem[] })[];
    },
  });

  const getStatusIndex = (status: OrderStatus) => STATUS_STEPS.indexOf(status);

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold" style={{ fontFamily: "Playfair Display, Georgia, serif" }}>
        Your Orders
      </h2>
      {!orders?.length ? (
        <Card className="p-12 text-center text-muted-foreground">
          You haven't placed any orders yet.{" "}
          <Link to="/products" search={{} as never} className="text-ring">
            Start shopping →
          </Link>
        </Card>
      ) : (
        orders.map((order, idx) => (
          <motion.div
            key={order.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
          >
            <Card className="overflow-hidden border-white/10 bg-white/5 backdrop-blur-xl">
              {/* Order Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6">
                <div>
                  <p className="text-sm text-white/60">Order Placed</p>
                  <p className="text-lg font-semibold text-white">
                    {new Date(order.created_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white/60">Total</p>
                  <p className="text-2xl font-bold text-white">{formatPrice(order.total || (order as any).totalAmount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white/60">Order #</p>
                  <p className="font-mono text-lg text-white">
                    {String(order.id).slice(0, 8).toUpperCase()}
                  </p>
                </div>
                <Badge
                  className={`
                    ${
                      order.status === "delivered"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : order.status === "shipped"
                          ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                          : order.status === "processing"
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : order.status === "cancelled"
                              ? "bg-red-500/20 text-red-400 border border-red-500/30"
                              : "bg-white/10 text-white/80 border border-white/20"
                    }
                    px-4 py-2 text-sm font-semibold
                  `}
                >
                  {STATUS_LABELS[order.status]}
                </Badge>
                {/* Payment Method Badge */}
                {(order as any).payment_method && (
                  <Badge
                    className={`
                      ${(order as any).payment_method === "visa"
                        ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                        : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      }
                      px-3 py-2 text-sm font-semibold flex items-center gap-1.5
                    `}
                  >
                    {(order as any).payment_method === "visa" ? (
                      <><CreditCard className="h-3.5 w-3.5" /> Visa</>
                    ) : (
                      <><Banknote className="h-3.5 w-3.5" /> Cash</>
                    )}
                  </Badge>
                )}
              </div>

              {/* Order Items */}
              <div className="border-b border-white/10 p-6">
                <h3 className="mb-4 text-sm font-semibold text-white/70">Items</h3>
                <div className="space-y-3">
                  {((order as any).order_items || (order as any).orderItems || []).map((item: any) => (
                    <div key={item.id} className="flex items-center gap-4">
                      {(item.product_image || item.productImageUrl) && (
                        <img
                          src={item.product_image || item.productImageUrl}
                          alt={item.product_title || item.productName}
                          className="h-20 w-20 rounded-lg object-cover bg-white/5"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-white">{item.product_title || item.productName}</p>
                        <p className="text-sm text-white/60">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-bold text-white">
                        {formatPrice(Number(item.unit_price || item.price) * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timeline */}
              {order.status !== "cancelled" && (
                <div className="p-6">
                  <h3 className="mb-6 text-sm font-semibold text-white/70">Delivery Timeline</h3>
                  <div className="relative">
                    {/* Timeline Line */}
                    <div className="absolute left-6 top-0 h-full w-0.5 bg-white/10" />

                    <div className="space-y-8">
                      {STATUS_STEPS.map((status, stepIdx) => {
                        const currentIdx = getStatusIndex(order.status);
                        const isCompleted = stepIdx <= currentIdx;
                        const isCurrent = stepIdx === currentIdx;

                        return (
                          <div key={status} className="relative flex items-start gap-6">
                            {/* Status Dot */}
                            <div
                              className={`
                              relative z-10 flex h-12 w-12 items-center justify-center rounded-full
                              ${isCompleted ? "bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30" : "bg-white/10 text-white/40"}
                              ${isCurrent ? "ring-4 ring-purple-500/20" : ""}
                            `}
                            >
                              {STATUS_ICONS[status]}
                            </div>

                            {/* Status Content */}
                            <div className="flex-1 pt-2">
                              <p
                                className={`text-lg font-semibold ${isCompleted ? "text-white" : "text-white/40"}`}
                              >
                                {STATUS_LABELS[status]}
                              </p>
                              {isCurrent && status === "shipped" && (
                                <p className="mt-1 text-sm text-purple-300">
                                  Your style upgrade has reached Cairo! Get ready to shine.
                                </p>
                              )}
                              {isCurrent && status === "delivered" && (
                                <p className="mt-1 text-sm text-emerald-300">
                                  Enjoy your new luxury piece!
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </motion.div>
        ))
      )}
    </div>
  );
}
