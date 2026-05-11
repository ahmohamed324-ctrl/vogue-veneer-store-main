import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { RatingStars } from "@/components/RatingStars";
import { formatPrice, type Product, type Review } from "@/lib/types";
import { ProductCard } from "@/components/ProductCard";
import { toast } from "sonner";
import { Heart, ShoppingCart, Truck, ShieldCheck, Undo2, Sparkles, Upload } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getAIStylistAdvice } from "@/lib/mistral";

export const Route = createFileRoute("/product/$slug")({
  component: ProductDetail,
});

function ProductDetail() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("*, categories(name,slug), brands(name,slug)")
        .eq("slug", slug)
        .maybeSingle();
      return data as
        | (Product & {
            categories: { name: string; slug: string } | null;
            brands: { name: string; slug: string } | null;
          })
        | null;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ["reviews", product?.id],
    enabled: !!product?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", product!.id)
        .order("created_at", { ascending: false });
      return (data ?? []) as Review[];
    },
  });

  const { data: related } = useQuery({
    queryKey: ["related", product?.category_id, product?.id],
    enabled: !!product?.category_id,
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("category_id", product!.category_id!)
        .neq("id", product!.id)
        .limit(6);
      return (data ?? []) as Product[];
    },
  });

  if (isLoading) return <div className="mx-auto max-w-7xl p-8">Loading…</div>;
  if (!product) return <div className="mx-auto max-w-7xl p-8">Product not found.</div>;

  const images = product.images?.length ? product.images : [];

  const addToCart = async () => {
    if (!user) {
      nav({ to: "/auth" });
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
        .update({ quantity: existing.quantity + qty })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("cart_items")
        .insert({ user_id: user.id, product_id: product.id, quantity: qty });
    }
    qc.invalidateQueries({ queryKey: ["cart-count"] });
    toast.success("Added to cart");
  };

  const buyNow = async () => {
    await addToCart();
    nav({ to: "/checkout" });
  };

  const addToWishlist = async () => {
    if (!user) {
      nav({ to: "/auth" });
      return;
    }
    const { error } = await supabase
      .from("wishlist_items")
      .insert({ user_id: user.id, product_id: product.id });
    if (error && error.code !== "23505") toast.error(error.message);
    else toast.success("Saved to wishlist");
  };

  const discount =
    product.compare_at_price && Number(product.compare_at_price) > Number(product.price)
      ? Math.round((1 - Number(product.price) / Number(product.compare_at_price)) * 100)
      : 0;

  const handleGetAiAdvice = async () => {
    if (!product) return;
    setIsLoadingAi(true);
    try {
      const productInfo = `${product.title} - ${product.description || ""}`;
      const advice = await getAIStylistAdvice(productInfo);
      setAiAdvice(advice);
    } catch (error) {
      toast.error("Failed to get AI advice");
      console.error(error);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setUserPhoto(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 lg:px-6">
      {/* Breadcrumb */}
      <nav className="mb-4 text-xs text-muted-foreground">
        <Link to="/">Home</Link>{" "}
        {product.categories && (
          <>
            {" "}
            /{" "}
            <Link to="/products" search={{ category: product.categories.slug } as never}>
              {product.categories.name}
            </Link>
          </>
        )}{" "}
        / <span>{product.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_2fr_320px]">
        {/* Gallery */}
        <div className="flex gap-3">
          <div className="flex flex-col gap-2">
            {images.map((img, i) => (
              <button
                key={i}
                onMouseEnter={() => setActiveImg(i)}
                className={`h-12 w-12 overflow-hidden border ${i === activeImg ? "border-ring" : "border-border"}`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="flex flex-1 items-center justify-center bg-card p-4">
            {images[activeImg] ? (
              <img
                src={images[activeImg]}
                alt={product.title}
                className="max-h-[420px] w-full object-contain"
              />
            ) : (
              <div className="text-muted-foreground">No image</div>
            )}
          </div>
        </div>

        {/* Info */}
        <div>
          {product.brands && (
            <Link
              to="/products"
              search={{ brand: product.brands.slug } as never}
              className="text-sm text-ring"
            >
              {product.brands.name}
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">{product.title}</h1>
          <div className="mt-2">
            <RatingStars value={Number(product.rating ?? 0)} count={product.review_count ?? 0} />
          </div>
          <hr className="my-3" />
          <div className="flex items-baseline gap-3">
            {!!discount && (
              <span className="rounded bg-deal px-2 py-0.5 text-xs font-bold text-destructive-foreground">
                -{discount}%
              </span>
            )}
            <span className="text-3xl font-bold text-price">{formatPrice(product.price)}</span>
            {product.compare_at_price &&
              Number(product.compare_at_price) > Number(product.price) && (
                <span className="text-sm text-muted-foreground line-through">
                  {formatPrice(product.compare_at_price)}
                </span>
              )}
          </div>
          <p className="mt-4 whitespace-pre-line text-sm">{product.description}</p>

          {!!product.specs && Object.keys(product.specs as object).length > 0 && (
            <>
              <h3 className="mt-6 text-base font-bold">Specifications</h3>
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {Object.entries(product.specs as Record<string, string>).map(([k, v]) => (
                    <tr key={k} className="border-b">
                      <td className="py-2 pr-4 font-semibold capitalize text-muted-foreground">
                        {k}
                      </td>
                      <td className="py-2">{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>

        {/* Buy box */}
        <Card className="h-fit space-y-3 p-4">
          <div className="text-2xl font-bold text-price">{formatPrice(product.price)}</div>
          <p className="text-xs">
            <Truck className="mr-1 inline h-3 w-3" /> FREE delivery{" "}
            <span className="font-semibold">tomorrow</span>
          </p>
          {product.stock > 0 ? (
            <p className="text-base font-semibold text-success">
              In Stock — {product.stock} available
            </p>
          ) : (
            <p className="text-base font-semibold text-destructive">Out of stock</p>
          )}
          <div className="flex items-center gap-2">
            <label className="text-sm">Qty</label>
            <select
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="rounded border bg-background px-2 py-1 text-sm"
            >
              {Array.from({ length: Math.min(10, Math.max(1, product.stock)) }).map((_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </div>
          <Button
            onClick={addToCart}
            disabled={product.stock <= 0}
            className="w-full bg-cta text-cta-foreground hover:bg-cta-hover"
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            Add to Cart
          </Button>
          <Button
            onClick={buyNow}
            disabled={product.stock <= 0}
            className="w-full"
            variant="default"
          >
            Buy Now
          </Button>
          <Button onClick={addToWishlist} variant="outline" className="w-full">
            <Heart className="mr-2 h-4 w-4" />
            Add to Wishlist
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="secondary" className="w-full gap-2">
                <Sparkles className="h-4 w-4" />
                AI Stylist & Virtual Try-On
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle
                  className="flex items-center gap-2"
                  style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                >
                  <Sparkles className="h-5 w-5" />
                  Vogue Veneer AI Stylist
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Upload your photo (optional)
                    </label>
                    <div className="flex items-center gap-4">
                      <label className="flex-1 cursor-pointer rounded-lg border border-dashed border-border p-4 text-center hover:bg-muted/50 transition-colors">
                        <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">
                          Click to upload or drag and drop
                        </p>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoUpload}
                        />
                      </label>
                      {userPhoto && (
                        <img
                          src={userPhoto}
                          alt="User"
                          className="h-24 w-24 object-cover rounded-lg"
                        />
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={handleGetAiAdvice}
                    disabled={isLoadingAi}
                    className="w-full gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isLoadingAi ? "Getting advice..." : "Get AI Styling Advice"}
                  </Button>
                  {aiAdvice && (
                    <Card className="p-4 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border-purple-500/20">
                      <p className="text-sm">{aiAdvice}</p>
                    </Card>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <hr />
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5" /> Secure transaction
            </li>
            <li className="flex items-center gap-2">
              <Undo2 className="h-3.5 w-3.5" /> 30-day returns
            </li>
          </ul>
        </Card>
      </div>

      {/* Reviews */}
      <section className="mt-10">
        <h2 className="mb-3 text-xl font-bold">Customer reviews</h2>
        <ReviewSection productId={product.id} reviews={reviews ?? []} />
      </section>

      {/* Related */}
      {!!related?.length && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Related products</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewSection({ productId, reviews }: { productId: string; reviews: Review[] }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const submit = async () => {
    if (!user) {
      toast.error("Sign in to write a review");
      return;
    }
    const { error } = await supabase
      .from("reviews")
      .upsert(
        { product_id: productId, user_id: user.id, rating, comment },
        { onConflict: "product_id,user_id" },
      );
    if (error) {
      toast.error(error.message);
      return;
    }
    setComment("");
    qc.invalidateQueries({ queryKey: ["reviews", productId] });
    toast.success("Review posted");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <Card className="h-fit p-4">
        <h3 className="mb-2 text-sm font-bold">Write a review</h3>
        <div className="mb-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setRating(n)}
              className={n <= rating ? "text-rating" : "text-muted-foreground"}
              aria-label={`${n} stars`}
            >
              ★
            </button>
          ))}
        </div>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you think?"
          maxLength={1000}
        />
        <Button onClick={submit} className="mt-2 w-full" size="sm">
          Submit
        </Button>
      </Card>
      <div className="space-y-3">
        {reviews.length === 0 && (
          <p className="text-sm text-muted-foreground">No reviews yet. Be the first!</p>
        )}
        {reviews.map((r) => (
          <Card key={r.id} className="p-4">
            <RatingStars value={r.rating} />
            <p className="mt-2 text-sm">{r.comment}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {new Date(r.created_at).toLocaleDateString()}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
