import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatPrice, type CartItemWithProduct } from "@/lib/types";
import { Trash2, Minus, Plus } from "lucide-react";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Your cart — VOGUE VENEER" }] }),
  component: CartPage,
});

function CartPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();

  const { data: items, isLoading } = useQuery({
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

  if (!user)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-xl font-bold">Sign in to view your cart</h1>
        <Link to="/auth" className="mt-4 inline-block rounded bg-cta px-4 py-2 text-cta-foreground">
          Sign in
        </Link>
      </div>
    );

  const updateQty = async (id: string, qty: number) => {
    if (qty <= 0) {
      await supabase.from("cart_items").delete().eq("id", id);
    } else {
      await supabase.from("cart_items").update({ quantity: qty }).eq("id", id);
    }
    qc.invalidateQueries({ queryKey: ["cart"] });
    qc.invalidateQueries({ queryKey: ["cart-count"] });
  };

  const subtotal = items?.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0) ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 lg:px-6">
      <h1 className="mb-4 text-2xl font-extrabold">Shopping cart</h1>
      {isLoading ? (
        <p>Loading…</p>
      ) : !items?.length ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Link to="/products" search={{} as never} className="mt-4 inline-block text-ring">
            Continue shopping →
          </Link>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Card className="divide-y">
            {items.map((it) => (
              <div key={it.id} className="flex gap-4 p-4">
                <Link
                  to="/product/$slug"
                  params={{ slug: it.product.slug }}
                  className="h-24 w-24 shrink-0 overflow-hidden bg-secondary"
                >
                  {it.product.images?.[0] && (
                    <img
                      src={it.product.images[0]}
                      alt={it.product.title}
                      className="h-full w-full object-contain"
                    />
                  )}
                </Link>
                <div className="flex-1">
                  <Link
                    to="/product/$slug"
                    params={{ slug: it.product.slug }}
                    className="font-medium hover:text-ring"
                  >
                    {it.product.title}
                  </Link>
                  <p className="mt-1 text-sm text-success">In stock</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => updateQty(it.id, it.quantity - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm">{it.quantity}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => updateQty(it.id, it.quantity + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => updateQty(it.id, 0)}>
                      <Trash2 className="mr-1 h-3 w-3" />
                      Remove
                    </Button>
                  </div>
                </div>
                <div className="text-right text-lg font-bold text-price">
                  {formatPrice(Number(it.product.price) * it.quantity)}
                </div>
              </div>
            ))}
          </Card>
          <Card className="h-fit space-y-3 p-4">
            <div className="flex justify-between text-sm">
              <span>Subtotal ({items.length} items)</span>
              <span className="font-bold">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Shipping</span>
              <span className="text-success">FREE</span>
            </div>
            <hr />
            <div className="flex justify-between text-lg">
              <span className="font-bold">Total</span>
              <span className="font-bold text-price">{formatPrice(subtotal)}</span>
            </div>
            <Button
              onClick={() => nav({ to: "/checkout" })}
              className="w-full bg-cta text-cta-foreground hover:bg-cta-hover"
            >
              Proceed to checkout
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
