import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/ProductCard";
import type { Product, Category, Brand } from "@/lib/types";
import { z } from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useState, useMemo } from "react";

const search = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  sort: z.enum(["new", "price_asc", "price_desc", "rating"]).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const Route = createFileRoute("/products")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "All products — VOGUE VENEER" },
      {
        name: "description",
        content: "Browse our full catalog of luxury fashion pieces with filters by category, brand, price and rating.",
      },
    ],
  }),
  component: Products,
});

function Products() {
  const { q, category, brand, sort } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [price, setPrice] = useState<[number, number]>([0, 2000]);

  const { data: cats } = useQuery({
    queryKey: ["all-cats"],
    queryFn: async () =>
      ((await supabase.from("categories").select("*").order("name")).data as Category[]) ?? [],
  });
  const { data: brands } = useQuery({
    queryKey: ["all-brands"],
    queryFn: async () =>
      ((await supabase.from("brands").select("*").order("name")).data as Brand[]) ?? [],
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ["products", q, category, brand, sort, price[0], price[1]],
    queryFn: async () => {
      let qb = supabase
        .from("products")
        .select("*, categories(slug), brands(slug)")
        .eq("active", true);
      if (q) qb = qb.ilike("title", `%${q}%`);
      if (category) {
        const cat = cats?.find((c) => c.slug === category);
        if (cat) qb = qb.eq("category_id", cat.id);
      }
      if (brand) {
        const b = brands?.find((x) => x.slug === brand);
        if (b) qb = qb.eq("brand_id", b.id);
      }
      qb = qb.gte("price", price[0]).lte("price", price[1]);
      switch (sort) {
        case "price_asc":
          qb = qb.order("price", { ascending: true });
          break;
        case "price_desc":
          qb = qb.order("price", { ascending: false });
          break;
        case "rating":
          qb = qb.order("rating", { ascending: false });
          break;
        default:
          qb = qb.order("created_at", { ascending: false });
      }
      const { data } = await qb.limit(60);
      return (data ?? []) as Product[];
    },
    enabled: !!cats && !!brands,
  });

  const title = useMemo(() => {
    if (q) return `Results for "${q}"`;
    if (category) return cats?.find((c) => c.slug === category)?.name ?? "Products";
    if (brand) return brands?.find((b) => b.slug === brand)?.name ?? "Products";
    return "All products";
  }, [q, category, brand, cats, brands]);

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 lg:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <Select
          value={sort ?? "new"}
          onValueChange={(v) =>
            navigate({
              search: (s: Record<string, unknown>) => ({ ...s, sort: v }) as never,
              replace: true,
            })
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="new">Newest</SelectItem>
            <SelectItem value="price_asc">Price: low to high</SelectItem>
            <SelectItem value="price_desc">Price: high to low</SelectItem>
            <SelectItem value="rating">Top rated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Filters */}
        <aside className="space-y-6 rounded border bg-card p-4 shadow-[var(--shadow-card)]">
          <div>
            <h3 className="mb-2 text-sm font-bold">Categories</h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  to="/products"
                  search={{ q } as never}
                  className={!category ? "font-semibold text-ring" : ""}
                >
                  All
                </Link>
              </li>
              {cats?.map((c) => (
                <li key={c.id}>
                  <Link
                    to="/products"
                    search={{ category: c.slug, q } as never}
                    className={category === c.slug ? "font-semibold text-ring" : ""}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold">Brands</h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link
                  to="/products"
                  search={{ category, q } as never}
                  className={!brand ? "font-semibold text-ring" : ""}
                >
                  All
                </Link>
              </li>
              {brands?.map((b) => (
                <li key={b.id}>
                  <Link
                    to="/products"
                    search={{ brand: b.slug, category, q } as never}
                    className={brand === b.slug ? "font-semibold text-ring" : ""}
                  >
                    {b.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold">Price</h3>
            <Slider
              value={price}
              onValueChange={(v) => setPrice(v as [number, number])}
              min={0}
              max={2000}
              step={10}
            />
            <div className="mt-2 text-xs text-muted-foreground">
              ${price[0]} – ${price[1]}
            </div>
          </div>
        </aside>

        {/* Grid */}
        <div>
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded bg-muted" />
              ))}
            </div>
          ) : products?.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="rounded border bg-card p-12 text-center text-muted-foreground">
              No products found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
