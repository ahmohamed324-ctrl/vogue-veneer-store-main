import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { RatingStars } from "@/components/RatingStars";
import { formatPrice, type Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const addToCart = async () => {
    if (!user) {
      toast.error("Please sign in to add to cart");
      return;
    }
    const { data: existing } = await supabase
      .from("cart_items")
      .select("id,quantity")
      .eq("user_id", user.id)
      .eq("product_id", product.id)
      .maybeSingle();
    if (existing) {
      await supabase
        .from("cart_items")
        .update({ quantity: existing.quantity + 1 })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("cart_items")
        .insert({ user_id: user.id, product_id: product.id, quantity: 1 });
    }
    qc.invalidateQueries({ queryKey: ["cart-count"] });
    qc.invalidateQueries({ queryKey: ["cart"] });
    toast.success("Added to cart");
  };

  const addToWishlist = async () => {
    if (!user) {
      toast.error("Please sign in");
      return;
    }
    const { error } = await supabase
      .from("wishlist_items")
      .insert({ user_id: user.id, product_id: product.id });
    if (error && error.code !== "23505") toast.error(error.message);
    else toast.success("Saved to wishlist");
    qc.invalidateQueries({ queryKey: ["wishlist"] });
  };

  const discount =
    product.compare_at_price && Number(product.compare_at_price) > Number(product.price)
      ? Math.round((1 - Number(product.price) / Number(product.compare_at_price)) * 100)
      : 0;

  return (
    <Card className="group relative flex h-full flex-col gap-2 overflow-hidden p-3 transition hover:shadow-[var(--shadow-card-hover)]">
      <button
        onClick={addToWishlist}
        className="absolute right-2 top-2 z-10 rounded-full bg-background/80 p-1.5 opacity-0 transition group-hover:opacity-100"
        aria-label="Add to wishlist"
      >
        <Heart className="h-4 w-4" />
      </button>
      <Link to="/product/$slug" params={{ slug: product.slug }} className="block">
        <div className="flex aspect-[3/4] items-center justify-center overflow-hidden bg-secondary">
          {product.images?.[0] ? (
            <img
              src={product.images[0]}
              alt={product.title}
              className="h-full w-full object-cover transition group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="text-xs text-muted-foreground">No image</div>
          )}
        </div>
      </Link>
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="line-clamp-2 text-sm font-medium leading-tight hover:text-ring"
      >
        {product.title}
      </Link>
      <RatingStars value={Number(product.rating ?? 0)} count={product.review_count ?? 0} />
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-bold text-price">{formatPrice(product.price)}</span>
        {!!discount && (
          <>
            <span className="text-xs text-muted-foreground line-through">
              {formatPrice(product.compare_at_price!)}
            </span>
            <span className="rounded bg-deal px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
              -{discount}%
            </span>
          </>
        )}
      </div>
      {product.stock > 0 ? (
        <span className="text-xs text-success">In stock</span>
      ) : (
        <span className="text-xs text-destructive">Out of stock</span>
      )}
      <Button
        size="sm"
        className="mt-auto bg-cta text-cta-foreground hover:bg-cta-hover"
        onClick={addToCart}
        disabled={product.stock <= 0}
      >
        Add to cart
      </Button>
    </Card>
  );
}
