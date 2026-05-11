import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatPrice, type Product } from "@/lib/types";
import { Trash2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "Your wishlist — VOGUE VENEER" }] }),
  component: WishlistPage,
});

function WishlistPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: items } = useQuery({
    queryKey: ["wishlist", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("wishlist_items")
        .select("id, product:products(*)")
        .eq("user_id", user!.id);
      return (data ?? []) as { id: string; product: Product }[];
    },
  });

  if (!user)
    return (
      <div className="p-8 text-center">
        <Link to="/auth" className="text-ring">
          Sign in to view your wishlist
        </Link>
      </div>
    );

  const remove = async (id: string) => {
    await supabase.from("wishlist_items").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["wishlist"] });
  };

  const move = async (productId: string, wid: string) => {
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id,quantity")
      .eq("user_id", user.id)
      .eq("product_id", productId)
      .maybeSingle();
    if (existing)
      await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + 1 })
        .eq("id", existing.id);
    else
      await supabase
        .from("cart_items")
        .insert({ user_id: user.id, product_id: productId, quantity: 1 });
    await supabase.from("wishlist_items").delete().eq("id", wid);
    qc.invalidateQueries({ queryKey: ["wishlist"] });
    qc.invalidateQueries({ queryKey: ["cart-count"] });
    toast.success("Moved to cart");
  };

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 lg:px-6">
      <h1 className="mb-4 text-2xl font-extrabold">Your wishlist</h1>
      {!items?.length ? (
        <Card className="p-12 text-center text-muted-foreground">Your wishlist is empty.</Card>
      ) : (
        <Card className="divide-y">
          {items.map((it) => (
            <div key={it.id} className="flex gap-4 p-4">
              <Link
                to="/product/$slug"
                params={{ slug: it.product.slug }}
                className="h-20 w-20 shrink-0 bg-secondary"
              >
                {it.product.images?.[0] && (
                  <img src={it.product.images[0]} alt="" className="h-full w-full object-contain" />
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
                <p className="mt-1 font-bold text-price">{formatPrice(it.product.price)}</p>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  onClick={() => move(it.product.id, it.id)}
                  className="bg-cta text-cta-foreground hover:bg-cta-hover"
                >
                  <ShoppingCart className="mr-1 h-3 w-3" />
                  Move to cart
                </Button>
                <Button size="sm" variant="outline" onClick={() => remove(it.id)}>
                  <Trash2 className="mr-1 h-3 w-3" />
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
