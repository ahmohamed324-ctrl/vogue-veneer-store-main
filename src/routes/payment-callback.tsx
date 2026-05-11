import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Loader2, ShoppingBag } from "lucide-react";

export const Route = createFileRoute("/payment-callback")({
  head: () => ({ meta: [{ title: "Payment Result — VOGUE VENEER" }] }),
  component: PaymentCallbackPage,
});

function PaymentCallbackPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const processCallback = async () => {
      // Read PayMob query parameters
      const params = new URLSearchParams(window.location.search);
      const success = params.get("success");
      const txnId = params.get("id");
      const pending = params.get("pending");
      const hmac = params.get("hmac");

      // Determine if payment was successful
      const isSuccess = success === "true";
      const isPending = pending === "true";

      if (isSuccess || isPending) {
        // Retrieve pending order from localStorage
        const pendingOrderStr = localStorage.getItem("vogue_pending_order");
        if (!pendingOrderStr) {
          setStatus("error");
          setMessage("No pending order found. Your payment may have been processed — please check your orders.");
          return;
        }

        try {
          const pendingOrder = JSON.parse(pendingOrderStr);

          // Create the order
          const { data: order, error: oerr } = await supabase
            .from("orders")
            .insert({
              user_id: pendingOrder.user_id,
              subtotal: pendingOrder.subtotal,
              shipping: pendingOrder.shipping,
              tax: pendingOrder.tax,
              total: pendingOrder.total,
              shipping_address: pendingOrder.shipping_address as never,
              payment_method: "visa",
              payment_status: isPending ? "pending" : "paid",
              transaction_id: txnId || undefined,
            })
            .select()
            .single();

          if (oerr || !order) {
            throw new Error(oerr?.message || "Failed to create order");
          }

          // Create order items
          const items = pendingOrder.cart_items.map((c: any) => ({
            order_id: order.id,
            product_id: c.product_id,
            product_title: c.product_title,
            product_image: c.product_image,
            unit_price: c.unit_price,
            quantity: c.quantity,
          }));
          await supabase.from("order_items").insert(items);

          // Clear cart
          if (pendingOrder.user_id) {
            await supabase.from("cart_items").delete().eq("user_id", pendingOrder.user_id);
          }

          // Create notification
          await supabase.from("notifications").insert({
            user_id: pendingOrder.user_id,
            title: isPending ? "Payment pending" : "Payment successful",
            body: isPending
              ? `Your payment for order #${String(order.id).slice(0, 8)} is being processed.`
              : `Your order #${String(order.id).slice(0, 8)} has been paid successfully! 🎉`,
            link: `/account/orders`,
          });

          // Clean up
          localStorage.removeItem("vogue_pending_order");
          qc.invalidateQueries();

          setStatus("success");
          setMessage(
            isPending
              ? "Your payment is being processed. We'll confirm your order shortly."
              : "Your payment was successful! Your order is being prepared."
          );

          toast.success(isPending ? "Payment processing…" : "Payment successful! 🎉");
        } catch (err: any) {
          console.error("Order creation error:", err);
          setStatus("error");
          setMessage(err.message || "Failed to create order after payment.");
        }
      } else {
        // Payment failed or was cancelled
        localStorage.removeItem("vogue_pending_order");
        setStatus("error");
        setMessage("Payment was not completed. You were not charged. Please try again.");
      }
    };

    processCallback();
  }, []);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-12">
      <Card className="w-full overflow-hidden border-white/10 bg-white/5 backdrop-blur-xl">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-4 p-12 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-500/20">
              <Loader2 className="h-10 w-10 animate-spin text-blue-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">Processing Payment...</h2>
            <p className="text-white/60">Please wait while we confirm your payment.</p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-4 p-12 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 shadow-lg shadow-emerald-500/20">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">Payment Successful!</h2>
            <p className="text-white/60">{message}</p>
            <div className="mt-4 flex flex-col gap-3 w-full">
              <Button
                onClick={() => nav({ to: "/account/orders" })}
                className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 text-white font-bold py-3 shadow-lg shadow-emerald-500/25"
              >
                <ShoppingBag className="mr-2 h-4 w-4" />
                View My Orders
              </Button>
              <Button
                variant="outline"
                onClick={() => nav({ to: "/products", search: {} as never })}
                className="w-full"
              >
                Continue Shopping
              </Button>
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4 p-12 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20 shadow-lg shadow-red-500/20">
              <XCircle className="h-10 w-10 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white">Payment Failed</h2>
            <p className="text-white/60">{message}</p>
            <div className="mt-4 flex flex-col gap-3 w-full">
              <Button
                onClick={() => nav({ to: "/checkout" })}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold py-3 shadow-lg shadow-blue-500/25"
              >
                Try Again
              </Button>
              <Button
                variant="outline"
                onClick={() => nav({ to: "/" })}
                className="w-full"
              >
                Go Home
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
