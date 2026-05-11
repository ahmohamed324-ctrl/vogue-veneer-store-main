import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice, type CartItemWithProduct, type Address } from "@/lib/types";
import { toast } from "sonner";
import { apiFetch } from "@/services/api";
import { CreditCard, Banknote, ShieldCheck, Loader2 } from "lucide-react";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — VOGUE VENEER" }] }),
  component: CheckoutPage,
});

type PaymentMethod = "cash" | "visa";

function CheckoutPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [selectedAddr, setSelectedAddr] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [isProcessing, setIsProcessing] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    country: "EG",
  });

  const { data: cart } = useQuery({
    queryKey: ["cart", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("cart_items")
        .select("*, product:products(*)")
        .eq("user_id", user!.id);
      return (data ?? []) as CartItemWithProduct[];
    },
  });

  const { data: addresses } = useQuery({
    queryKey: ["addresses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      return (data ?? []) as Address[];
    },
  });

  useEffect(() => {
    if (addresses?.length && !selectedAddr)
      setSelectedAddr(addresses.find((a) => a.is_default)?.id ?? addresses[0].id);
  }, [addresses, selectedAddr]);

  if (!user)
    return (
      <div className="p-8 text-center">
        <Link to="/auth" className="text-ring">
          Sign in to checkout
        </Link>
      </div>
    );

  const subtotal = cart?.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0) ?? 0;
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  const saveAddress = async () => {
    if (!form.full_name || !form.line1 || !form.city || !form.postal_code || !form.phone) {
      toast.error("Fill required fields");
      return;
    }
    const { data, error } = await supabase
      .from("addresses")
      .insert({ ...form, user_id: user.id })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    setSelectedAddr(data.id);
    setAdding(false);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };

  const createOrder = async (pm: PaymentMethod, paymentStatus: string = "pending") => {
    const addr = addresses?.find((a) => a.id === selectedAddr);

    const { data: order, error: oerr } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        subtotal,
        shipping: 0,
        tax,
        total,
        shipping_address: addr as never,
        payment_method: pm,
        payment_status: paymentStatus,
      })
      .select()
      .single();
    if (oerr || !order) {
      toast.error(oerr?.message ?? "Order failed");
      return null;
    }

    const items = cart!.map((c) => ({
      order_id: order.id,
      product_id: c.product.id,
      product_title: c.product.title,
      product_image: c.product.images?.[0] ?? null,
      unit_price: c.product.price,
      quantity: c.quantity,
    }));
    await supabase.from("order_items").insert(items);
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    await supabase.from("notifications").insert({
      user_id: user.id,
      title: "Order received",
      body: `Your order #${String(order.id).slice(0, 8)} has been placed.`,
      link: `/account/orders`,
    });

    qc.invalidateQueries();
    return order;
  };

  const placeOrder = async () => {
    if (!cart?.length) {
      toast.error("Cart is empty");
      return;
    }
    const addr = addresses?.find((a) => a.id === selectedAddr);
    if (!addr) {
      toast.error("Select a shipping address");
      return;
    }

    setIsProcessing(true);

    try {
      if (paymentMethod === "cash") {
        // ─── Cash on Delivery ─────────────────────────────────────────
        const order = await createOrder("cash", "cod");
        if (order) {
          toast.success("Order placed! Pay on delivery 💵");
          nav({ to: "/account/orders" });
        }
      } else {
        // ─── Visa / Online Payment via PayMob ─────────────────────────
        // Save pending order data to localStorage before redirecting
        const pendingOrder = {
          user_id: user.id,
          subtotal,
          shipping: 0,
          tax,
          total,
          shipping_address: addr,
          payment_method: "visa",
          cart_items: cart.map((c) => ({
            product_id: c.product.id,
            product_title: c.product.title,
            product_image: c.product.images?.[0] ?? null,
            unit_price: c.product.price,
            quantity: c.quantity,
          })),
        };
        localStorage.setItem("vogue_pending_order", JSON.stringify(pendingOrder));

        // Get user details for billing
        const nameParts = (addr.full_name || "Customer").split(" ");
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(" ") || "User";

        // Call backend to create PayMob intention
        try {
          const result = await apiFetch("/payment/create-intention", {
            method: "POST",
            body: JSON.stringify({
              amountCents: Math.round(total * 100), // Convert to cents/piasters
              currency: "EGP",
              email: user.email || "customer@example.com",
              firstName,
              lastName,
              phone: addr.phone || "+201000000000",
              items: cart.map((c) => ({
                name: c.product.title,
                amountCents: Math.round(Number(c.product.price) * c.quantity * 100),
                description: c.product.title,
                quantity: c.quantity,
              })),
            }),
          });

          if (result.checkoutUrl) {
            // Redirect to PayMob Unified Checkout
            window.location.href = result.checkoutUrl;
          } else {
            toast.error("Could not initiate payment. Please try again.");
          }
        } catch (err: any) {
          console.error("PayMob error:", err);
          // If PayMob is not configured, fall back to placing order directly
          if (err?.status === 400 && err?.body?.error?.includes("not configured")) {
            toast.error("Online payment is not configured yet. Please use Cash on Delivery.", {
              duration: 5000,
            });
          } else {
            toast.error(err?.message || "Payment failed. Please try Cash on Delivery.");
          }
          localStorage.removeItem("vogue_pending_order");
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 lg:px-6">
      <h1 className="mb-4 text-2xl font-extrabold">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {/* ─── Shipping Address ──────────────────────────────────── */}
          <Card className="p-4">
            <h2 className="mb-3 font-bold">Shipping address</h2>
            <div className="space-y-2">
              {addresses?.map((a) => (
                <label
                  key={a.id}
                  className={`flex cursor-pointer gap-3 rounded border p-3 ${selectedAddr === a.id ? "border-ring bg-accent" : ""}`}
                >
                  <input
                    type="radio"
                    name="addr"
                    checked={selectedAddr === a.id}
                    onChange={() => setSelectedAddr(a.id)}
                  />
                  <div className="text-sm">
                    <p className="font-semibold">
                      {a.full_name} <span className="text-muted-foreground">· {a.phone}</span>
                    </p>
                    <p className="text-muted-foreground">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state ?? ""} {a.postal_code},{" "}
                      {a.country}
                    </p>
                  </div>
                </label>
              ))}
            </div>
            {!adding ? (
              <Button variant="outline" className="mt-3" onClick={() => setAdding(true)}>
                + Add new address
              </Button>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {(
                  [
                    ["full_name", "Full name"],
                    ["phone", "Phone"],
                    ["line1", "Address line 1"],
                    ["line2", "Address line 2"],
                    ["city", "City"],
                    ["state", "State"],
                    ["postal_code", "Postal code"],
                    ["country", "Country"],
                  ] as const
                ).map(([k, lbl]) => (
                  <div key={k} className={k === "line1" || k === "line2" ? "col-span-2" : ""}>
                    <Label className="text-xs">{lbl}</Label>
                    <Input
                      value={form[k]}
                      onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="col-span-2 flex gap-2">
                  <Button onClick={saveAddress}>Save</Button>
                  <Button variant="outline" onClick={() => setAdding(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* ─── Payment Method ────────────────────────────────────── */}
          <Card className="p-4">
            <h2 className="mb-4 font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Payment Method
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Cash on Delivery */}
              <label
                className={`
                  group relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 p-5 
                  transition-all duration-300 hover:shadow-lg
                  ${paymentMethod === "cash"
                    ? "border-emerald-500 bg-emerald-500/10 shadow-emerald-500/20 shadow-lg"
                    : "border-white/10 bg-white/5 hover:border-white/30"
                  }
                `}
              >
                <input
                  type="radio"
                  name="payment"
                  className="sr-only"
                  checked={paymentMethod === "cash"}
                  onChange={() => setPaymentMethod("cash")}
                />
                <div
                  className={`
                    flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300
                    ${paymentMethod === "cash"
                      ? "bg-emerald-500/20 text-emerald-400 scale-110"
                      : "bg-white/10 text-white/60 group-hover:text-white/80"
                    }
                  `}
                >
                  <Banknote className="h-7 w-7" />
                </div>
                <div className="text-center">
                  <p className={`font-bold text-lg ${paymentMethod === "cash" ? "text-emerald-400" : "text-white"}`}>
                    Cash on Delivery
                  </p>
                  <p className="text-xs text-white/50 mt-1">Pay when you receive your order</p>
                </div>
                {paymentMethod === "cash" && (
                  <div className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white text-xs font-bold shadow-lg">
                    ✓
                  </div>
                )}
              </label>

              {/* Visa / Online Payment */}
              <label
                className={`
                  group relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 p-5 
                  transition-all duration-300 hover:shadow-lg
                  ${paymentMethod === "visa"
                    ? "border-blue-500 bg-blue-500/10 shadow-blue-500/20 shadow-lg"
                    : "border-white/10 bg-white/5 hover:border-white/30"
                  }
                `}
              >
                <input
                  type="radio"
                  name="payment"
                  className="sr-only"
                  checked={paymentMethod === "visa"}
                  onChange={() => setPaymentMethod("visa")}
                />
                <div
                  className={`
                    flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300
                    ${paymentMethod === "visa"
                      ? "bg-blue-500/20 text-blue-400 scale-110"
                      : "bg-white/10 text-white/60 group-hover:text-white/80"
                    }
                  `}
                >
                  <CreditCard className="h-7 w-7" />
                </div>
                <div className="text-center">
                  <p className={`font-bold text-lg ${paymentMethod === "visa" ? "text-blue-400" : "text-white"}`}>
                    Visa / Card
                  </p>
                  <p className="text-xs text-white/50 mt-1">Pay securely via PayMob</p>
                </div>
                {paymentMethod === "visa" && (
                  <div className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-blue-500 text-white text-xs font-bold shadow-lg">
                    ✓
                  </div>
                )}
              </label>
            </div>

            {/* Payment method info */}
            <div className="mt-4 rounded-lg bg-white/5 p-3 text-sm text-white/60">
              {paymentMethod === "cash" ? (
                <div className="flex items-start gap-2">
                  <Banknote className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                  <p>You will pay the full amount when your order is delivered to your address. No advance payment required.</p>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-blue-400 shrink-0" />
                  <p>You will be redirected to PayMob's secure payment page to complete your transaction. Your card details are handled securely by PayMob.</p>
                </div>
              )}
            </div>
          </Card>

          {/* ─── Order Items ───────────────────────────────────────── */}
          <Card className="p-4">
            <h2 className="mb-3 font-bold">Items ({cart?.length ?? 0})</h2>
            <div className="space-y-2">
              {cart?.map((it) => (
                <div key={it.id} className="flex items-center gap-3 text-sm">
                  <div className="h-12 w-12 bg-secondary">
                    {it.product.images?.[0] && (
                      <img
                        src={it.product.images[0]}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                  <div className="flex-1 truncate">
                    {it.product.title} × {it.quantity}
                  </div>
                  <div className="font-bold text-price">
                    {formatPrice(Number(it.product.price) * it.quantity)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* ─── Order Summary Sidebar ─────────────────────────────── */}
        <Card className="h-fit space-y-2 p-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Shipping</span>
            <span className="text-success">FREE</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax (est.)</span>
            <span>{formatPrice(tax)}</span>
          </div>
          <hr />
          <div className="flex justify-between text-lg">
            <span className="font-bold">Order total</span>
            <span className="font-bold text-price">{formatPrice(total)}</span>
          </div>

          {/* Payment method badge */}
          <div className="flex items-center justify-center gap-2 rounded-lg bg-white/5 py-2 text-sm">
            {paymentMethod === "cash" ? (
              <>
                <Banknote className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Cash on Delivery</span>
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4 text-blue-400" />
                <span className="text-blue-400 font-medium">Pay with Visa / Card</span>
              </>
            )}
          </div>

          <Button
            onClick={placeOrder}
            disabled={isProcessing || !cart?.length}
            className={`w-full text-white font-bold py-3 transition-all duration-300 ${
              paymentMethod === "cash"
                ? "bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-emerald-500/25 shadow-lg"
                : "bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 shadow-blue-500/25 shadow-lg"
            }`}
          >
            {isProcessing ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing…
              </span>
            ) : paymentMethod === "cash" ? (
              <span className="flex items-center gap-2">
                <Banknote className="h-4 w-4" />
                Place Order — Cash on Delivery
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                Pay Now — {formatPrice(total)}
              </span>
            )}
          </Button>
        </Card>
      </div>
    </div>
  );
}
