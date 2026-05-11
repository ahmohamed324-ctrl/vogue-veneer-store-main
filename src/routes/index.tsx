import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductCard } from "@/components/ProductCard";
import type { Product, Category } from "@/lib/types";
import { motion, useScroll, useTransform } from "framer-motion";
import { ChevronRight } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VOGUE VENEER — Luxury Fashion & Accessories" },
      {
        name: "description",
        content: "A curated edit of luxury fashion pieces — crafted for the discerning.",
      },
      { property: "og:title", content: "VOGUE VENEER — Luxury Fashion & Accessories" },
      {
        property: "og:description",
        content: "A curated edit of luxury fashion pieces — crafted for the discerning.",
      },
    ],
  }),
  component: Home,
});

function Hero() {
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 200]);
  const opacity = useTransform(scrollY, [0, 300], [1, 0]);

  return (
    <section className="relative h-screen w-full overflow-hidden">
      <motion.div style={{ y: y1 }} className="absolute inset-0">
        <div
          className="absolute inset-0 scale-110"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1445205170230-053b83016050?w=2000&q=80)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            animation: "kenBurns 20s ease-in-out infinite alternate",
          }}
        />
        <style>{`
          @keyframes kenBurns {
            0% { transform: scale(1) translate(0, 0); }
            100% { transform: scale(1.2) translate(-2%, -2%); }
          }
        `}</style>
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-black/80" />

      <motion.div style={{ opacity }} className="relative z-10 flex h-full items-center">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <p
              className="mb-4 text-sm font-medium tracking-[0.3em] uppercase text-white/70"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              The New Season
            </p>
            <h1
              className="mb-6 text-5xl font-bold leading-tight text-white md:text-7xl lg:text-8xl"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              VOGUE VENEER
            </h1>
            <p
              className="mx-auto mb-10 max-w-2xl text-lg text-white/80"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              A curated edit of seasonal pieces — crafted for the discerning.
            </p>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <Link
                to="/products"
                className="inline-block rounded-none border border-white/30 bg-transparent px-10 py-4 text-sm font-semibold tracking-wide uppercase text-white transition-all duration-300 hover:bg-white hover:text-black"
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
              >
                Shop Collection
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 text-white/50"
      >
        <div className="flex flex-col items-center">
          <span className="mb-2 text-xs tracking-widest uppercase">Scroll</span>
          <ChevronRight className="h-6 w-6 rotate-90" />
        </div>
      </motion.div>
    </section>
  );
}

const MOCK_PRODUCTS: Product[] = [
  {
    id: "1",
    title: "Silk Blouse",
    slug: "silk-blouse",
    price: "299",
    images: ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400"],
    featured: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "2",
    title: "Leather Jacket",
    slug: "leather-jacket",
    price: "599",
    images: ["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400"],
    featured: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "3",
    title: "Cashmere Sweater",
    slug: "cashmere-sweater",
    price: "349",
    images: ["https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400"],
    featured: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "4",
    title: "Tailored Trousers",
    slug: "tailored-trousers",
    price: "249",
    images: ["https://images.unsplash.com/photo-1542272604-787c3835535d?w=400"],
    featured: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "5",
    title: "Evening Gown",
    slug: "evening-gown",
    price: "899",
    images: ["https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400"],
    featured: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "6",
    title: "Ankle Boots",
    slug: "ankle-boots",
    price: "399",
    images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400"],
    featured: false,
    created_at: new Date().toISOString(),
  },
];

const MOCK_CATEGORIES: Category[] = [
  {
    id: "1",
    name: "Women's Fashion",
    slug: "womens-fashion",
    image_url: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800",
  },
  {
    id: "2",
    name: "Men's Fashion",
    slug: "mens-fashion",
    image_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800",
  },
  {
    id: "3",
    name: "Accessories",
    slug: "accessories",
    image_url: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=800",
  },
];

function Home() {
  const { data: featured = MOCK_PRODUCTS.filter((p) => p.featured) } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      try {
        const { data } = await supabase.from("products").select("*").eq("featured", true).limit(12);
        return (data ?? MOCK_PRODUCTS.filter((p) => p.featured)) as Product[];
      } catch {
        return MOCK_PRODUCTS.filter((p) => p.featured) as Product[];
      }
    },
  });

  const { data: latest = MOCK_PRODUCTS } = useQuery({
    queryKey: ["latest-products"],
    queryFn: async () => {
      try {
        const { data } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(12);
        return (data ?? MOCK_PRODUCTS) as Product[];
      } catch {
        return MOCK_PRODUCTS as Product[];
      }
    },
  });

  const { data: categories = MOCK_CATEGORIES } = useQuery({
    queryKey: ["categories-home"],
    queryFn: async () => {
      try {
        const { data } = await supabase.from("categories").select("*").limit(8);
        return (data ?? MOCK_CATEGORIES) as Category[];
      } catch {
        return MOCK_CATEGORIES as Category[];
      }
    },
  });

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
  };

  return (
    <div className="bg-black text-white">
      <Hero />

      {/* Collections */}
      {!!categories?.length && (
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
          className="mx-auto max-w-7xl px-6 py-24"
        >
          <motion.div variants={itemVariants} className="mb-12 text-center">
            <p
              className="mb-2 text-xs tracking-[0.3em] uppercase text-white/50"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              Discover
            </p>
            <h2
              className="text-4xl font-bold"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              Collections
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {categories.map((c, i) => (
              <motion.div
                key={c.id}
                variants={itemVariants}
                className={`group relative overflow-hidden ${i % 3 === 0 ? "md:row-span-2" : ""}`}
              >
                <Link
                  to="/products"
                  search={{ category: c.slug } as never}
                  className="block h-full"
                >
                  <div className="aspect-[4/3] h-full overflow-hidden md:aspect-auto">
                    {c.image_url ? (
                      <motion.img
                        src={c.image_url}
                        alt={c.name}
                        className="h-full w-full object-cover"
                        initial={{ scale: 1 }}
                        whileHover={{ scale: 1.08 }}
                        transition={{ duration: 0.7 }}
                      />
                    ) : (
                      <div className="h-full w-full bg-zinc-800" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute left-8 bottom-8 text-white">
                    <h3
                      className="text-2xl font-semibold"
                      style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                    >
                      {c.name}
                    </h3>
                    <div
                      className="mt-2 flex items-center text-sm text-white/80"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      Shop Now <ChevronRight className="ml-2 h-4 w-4" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Featured Products */}
      {!!featured?.length && (
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
          className="mx-auto max-w-7xl px-6 py-24"
        >
          <motion.div variants={itemVariants} className="mb-12 flex items-end justify-between">
            <div>
              <p
                className="mb-2 text-xs tracking-[0.3em] uppercase text-white/50"
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
              >
                Curated
              </p>
              <h2
                className="text-4xl font-bold"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                Featured
              </h2>
            </div>
            <Link
              to="/products"
              className="text-sm text-white/70 hover:text-white transition-colors"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              See all
            </Link>
          </motion.div>

          <motion.div
            variants={containerVariants}
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          >
            {featured.map((p) => (
              <motion.div key={p.id} variants={itemVariants}>
                <Link to="/product/$slug" params={{ slug: p.slug }} className="group block">
                  <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                    {p.images?.[0] ? (
                      <motion.img
                        src={p.images[0]}
                        alt={p.title}
                        className="h-full w-full object-cover"
                        initial={{ scale: 1 }}
                        whileHover={{ scale: 1.08 }}
                        transition={{ duration: 0.5 }}
                      />
                    ) : (
                      <div className="h-full w-full bg-zinc-800" />
                    )}
                  </div>
                  <div className="mt-4 space-y-1">
                    <p
                      className="text-sm font-medium text-white/90"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {p.title}
                    </p>
                    <p
                      className="text-sm text-white/60"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {p.price}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </motion.section>
      )}

      {/* New Arrivals */}
      {!!latest?.length && (
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
          className="mx-auto max-w-7xl px-6 pb-24"
        >
          <motion.div variants={itemVariants} className="mb-12 flex items-end justify-between">
            <div>
              <p
                className="mb-2 text-xs tracking-[0.3em] uppercase text-white/50"
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
              >
                Just In
              </p>
              <h2
                className="text-4xl font-bold"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                New Arrivals
              </h2>
            </div>
            <Link
              to="/products"
              className="text-sm text-white/70 hover:text-white transition-colors"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              See all
            </Link>
          </motion.div>

          <motion.div
            variants={containerVariants}
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          >
            {latest.map((p) => (
              <motion.div key={p.id} variants={itemVariants}>
                <Link to="/product/$slug" params={{ slug: p.slug }} className="group block">
                  <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                    {p.images?.[0] ? (
                      <motion.img
                        src={p.images[0]}
                        alt={p.title}
                        className="h-full w-full object-cover"
                        initial={{ scale: 1 }}
                        whileHover={{ scale: 1.08 }}
                        transition={{ duration: 0.5 }}
                      />
                    ) : (
                      <div className="h-full w-full bg-zinc-800" />
                    )}
                  </div>
                  <div className="mt-4 space-y-1">
                    <p
                      className="text-sm font-medium text-white/90"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {p.title}
                    </p>
                    <p
                      className="text-sm text-white/60"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {p.price}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </motion.section>
      )}
    </div>
  );
}
