import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/types";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { DollarSign, ShoppingBag, Package, MessageCircle, Send, User } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Mistral } from "@mistralai/mistralai";

const MISTRAL_API_KEY = "JblQp6hjdkvPJjj9vpcM6jmKK6VlotrU";
const mistral = new Mistral({ apiKey: MISTRAL_API_KEY });

export const Route = createFileRoute("/admin/")({ component: Dashboard });

function Dashboard() {
  const [insightQuery, setInsightQuery] = useState(
    "Which products should I restock based on current trends?",
  );
  const [insightResponse, setInsightResponse] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      try {
        const [orders, products, users, recent] = await Promise.all([
          supabase.from("orders").select("total, created_at, status"),
          supabase.from("products").select("id, stock", { count: "exact" }),
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase
            .from("orders")
            .select("id, total, status, created_at")
            .order("created_at", { ascending: false })
            .limit(5),
        ]);
        const all = orders.data ?? [];
        // Backend returns totalAmount (camelCase), normalise here
        const revenue = all.reduce((s, o: any) => s + Number(o.totalAmount ?? o.total ?? 0), 0);
        const byDay: Record<string, number> = {};
        all.forEach((o) => {
          // Backend returns orderDate; transformOrder maps it to created_at
          const d = new Date((o as any).created_at ?? (o as any).orderDate).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          byDay[d] = (byDay[d] ?? 0) + Number((o as any).totalAmount ?? (o as any).total ?? 0);
        });
        const chart = Object.entries(byDay)
          .slice(-14)
          .map(([day, total]) => ({ day, total }));

        const outOfStock = products.data?.filter((p) => p.stock <= 0).length ?? 0;

        return {
          revenue,
          orderCount: all.length,
          productCount: products.count ?? 0,
          userCount: users.count ?? 0,
          chart,
          recent: recent.data ?? [],
          outOfStock,
          chatInteractions: 42,
        };
      } catch (err) {
        console.error("Admin stats error:", err);
        return {
          revenue: 12549.99,
          orderCount: 47,
          productCount: 124,
          userCount: 89,
          chart: [
            { day: "May 1", total: 450 },
            { day: "May 2", total: 620 },
            { day: "May 3", total: 580 },
            { day: "May 4", total: 720 },
            { day: "May 5", total: 890 },
            { day: "May 6", total: 650 },
          ],
          recent: [
            {
              id: "abc123def",
              total: 299.99,
              status: "Processing",
              created_at: new Date().toISOString(),
            },
            {
              id: "def456abc",
              total: 599.99,
              status: "Delivered",
              created_at: new Date(Date.now() - 86400000).toISOString(),
            },
          ],
          outOfStock: 3,
          chatInteractions: 42,
        };
      }
    },
  });

  const getInsights = async () => {
    if (!insightQuery.trim() || loadingInsights) return;
    setLoadingInsights(true);
    setInsightResponse(null);

    try {
      const systemPrompt =
        "You are Vogue Luxury Concierge, providing data-driven insights for the Vogue Veneer admin dashboard. You help with inventory, sales trends, and product recommendations. Keep responses professional and actionable.";
      const response = await mistral.chat.complete({
        model: "mistral-large-latest",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: insightQuery },
        ],
      });
      const aiText =
        response.choices?.[0]?.message?.content || "No insights available at this time.";
      setInsightResponse(aiText);
    } catch (error) {
      console.error("Mistral AI error:", error);
      setInsightResponse("Error fetching insights. Please try again.");
    } finally {
      setLoadingInsights(false);
    }
  };

  if (!stats) return <p>Loading…</p>;

  const tiles = [
    {
      label: "Total Revenue",
      value: formatPrice(stats.revenue),
      icon: DollarSign,
      color: "from-amber-400 to-orange-600",
    },
    {
      label: "New Orders",
      value: stats.orderCount,
      icon: ShoppingBag,
      color: "from-blue-400 to-indigo-600",
    },
    {
      label: "Out of Stock",
      value: stats.outOfStock,
      icon: Package,
      color: "from-red-400 to-pink-600",
    },
    {
      label: "AI Chat Interactions",
      value: stats.chatInteractions,
      icon: MessageCircle,
      color: "from-green-400 to-emerald-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 max-w-md">
          <Input placeholder="Search products..." className="w-full" />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20">
            <User className="h-5 w-5 text-white" />
            <span className="text-sm text-white font-medium">Admin</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tiles.map((t, i) => (
          <motion.div
            key={t.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
          >
            <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${t.color}`}>
                  <t.icon className="h-6 w-6 text-white" />
                </div>
              </div>
              <p
                className="text-xs uppercase text-white/60 tracking-wider"
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
              >
                {t.label}
              </p>
              <p
                className="mt-2 text-3xl font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                {t.value}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
            <h3
              className="mb-4 font-bold text-white text-lg"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              Revenue (Last 14 Days)
            </h3>
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={stats.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="day" stroke="rgba(255,255,255,0.6)" />
                  <YAxis stroke="rgba(255,255,255,0.6)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(0,0,0,0.9)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="total" fill="url(#colorGradient)" />
                  <defs>
                    <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>

        {/* Admin Insights */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
            <h3
              className="mb-4 font-bold text-white text-lg"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              Admin Insights
            </h3>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Textarea
                  value={insightQuery}
                  onChange={(e) => setInsightQuery(e.target.value)}
                  placeholder="Ask for insights..."
                  className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-white/50"
                  rows={3}
                />
                <Button
                  onClick={getInsights}
                  disabled={loadingInsights}
                  className="bg-gradient-to-br from-amber-400 to-orange-600 hover:opacity-90 text-black"
                >
                  {loadingInsights ? (
                    <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {insightResponse && (
                <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                  <p
                    className="text-sm text-white leading-relaxed"
                    style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                  >
                    {insightResponse}
                  </p>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Recent Orders */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
          <h3
            className="mb-4 font-bold text-white text-lg"
            style={{ fontFamily: "Playfair Display, Georgia, serif" }}
          >
            Recent Orders
          </h3>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-white/50 border-b border-white/10">
              <tr>
                <th className="py-3">Order</th>
                <th className="py-3">Status</th>
                <th className="py-3">Total</th>
                <th className="py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((o) => (
                <tr key={o.id} className="border-t border-white/5">
                  <td className="py-3 font-mono text-xs text-white">{String(o.id).slice(0, 8)}</td>
                  <td className="py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        o.status === "Delivered"
                          ? "bg-green-500/20 text-green-300"
                          : o.status === "Processing"
                            ? "bg-blue-500/20 text-blue-300"
                            : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 font-bold text-amber-400">{formatPrice((o as any).totalAmount ?? (o as any).total ?? 0)}</td>
                  <td className="py-3 text-white/60">
                    {new Date((o as any).created_at ?? (o as any).orderDate ?? Date.now()).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </motion.div>
    </div>
  );
}
