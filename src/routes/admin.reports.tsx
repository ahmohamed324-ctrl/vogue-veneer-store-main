import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, AlertCircle, BarChart3, Sparkles, Send } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Mistral } from "@mistralai/mistralai";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const MISTRAL_API_KEY = "JblQp6hjdkvPJjj9vpcM6jmKK6VlotrU";
const mistral = new Mistral({ apiKey: MISTRAL_API_KEY });

export const Route = createFileRoute("/admin/reports")({ component: Reports });

// Mock data for reports
const MOCK_BEST_SELLERS = [
  { id: 1, name: "Luxury Watch", quantity: 24, revenue: 59999.76 },
  { id: 2, name: "Cashmere Coat", quantity: 18, revenue: 16199.82 },
  { id: 3, name: "Leather Jacket", quantity: 15, revenue: 8999.85 },
  { id: 4, name: "Silk Evening Gown", quantity: 12, revenue: 5999.88 },
  { id: 5, name: "Designer Handbag", quantity: 10, revenue: 24999.9 },
];

const MOCK_STAGNANT = [
  { id: 6, name: "Summer Linen Shirt", lastSale: "2026-03-15" },
  { id: 7, name: "Cargo Shorts", lastSale: "2026-03-02" },
  { id: 8, name: "Beach Sandals", lastSale: "2026-02-28" },
];

const MOCK_DAILY_SALES = Array.from({ length: new Date().getDate() }, (_, i) => {
  const day = i + 1;
  return {
    day: `May ${day}`,
    sales: Math.floor(Math.random() * 1500) + 500,
  };
});

function Reports() {
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const generateInsights = async () => {
    if (loadingInsights) return;
    setLoadingInsights(true);
    setAiInsights(null);

    try {
      const systemPrompt =
        "You are Vogue Luxury Concierge, providing data-driven sales and inventory insights for the Vogue Veneer admin dashboard. Analyze the data and give concise, actionable recommendations.";
      const userPrompt = `Analyze this sales data:
      Best Sellers: ${MOCK_BEST_SELLERS.map((p) => `${p.name} (${p.quantity} sold, $${p.revenue.toFixed(2)})`).join(", ")}
      Stagnant Inventory: ${MOCK_STAGNANT.map((p) => `${p.name} (last sale: ${p.lastSale})`).join(", ")}
      
      Give a brief analysis and 2-3 actionable recommendations.`;

      const response = await mistral.chat.complete({
        model: "mistral-large-latest",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      });

      const aiText =
        response.choices?.[0]?.message?.content || "No insights available at this time.";
      setAiInsights(aiText);
    } catch (error) {
      console.error("Mistral AI error:", error);
      setAiInsights("Error fetching insights. Please try again.");
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Bar */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between gap-4"
      >
        <div>
          <h1
            className="text-3xl font-bold text-white"
            style={{ fontFamily: "Playfair Display, Georgia, serif" }}
          >
            Monthly Reports
          </h1>
          <p
            className="text-white/60 text-sm mt-1"
            style={{ fontFamily: "Inter, system-ui, sans-serif" }}
          >
            Sales performance & inventory status for{" "}
            {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
        </div>
        <Button
          onClick={generateInsights}
          disabled={loadingInsights}
          className="bg-gradient-to-br from-amber-400 to-orange-600 hover:opacity-90 text-black"
        >
          {loadingInsights ? (
            <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin mr-2" />
          ) : (
            <Sparkles className="h-4 w-4 mr-2" />
          )}
          Generate AI Insights
        </Button>
      </motion.div>

      {aiInsights && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-gradient-to-br from-amber-400/20 to-orange-600/20">
                <Sparkles className="h-5 w-5 text-amber-400" />
              </div>
              <h3
                className="text-lg font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                AI Insights
              </h3>
            </div>
            <p
              className="text-white/90 leading-relaxed"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              {aiInsights}
            </p>
          </Card>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Best Sellers */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md h-full">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-xl bg-gradient-to-br from-green-400 to-emerald-600">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <h3
                className="text-xl font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                Best Sellers
              </h3>
            </div>
            <div className="space-y-3">
              {MOCK_BEST_SELLERS.map((product, i) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-black font-bold text-sm">
                      {i + 1}
                    </span>
                    <div>
                      <p
                        className="font-medium text-white"
                        style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                      >
                        {product.name}
                      </p>
                      <p className="text-xs text-white/50">{product.quantity} units sold</p>
                    </div>
                  </div>
                  <p className="font-bold text-amber-400">${product.revenue.toFixed(2)}</p>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        {/* Stagnant Inventory */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md h-full">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-xl bg-gradient-to-br from-red-400 to-pink-600">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
              <h3
                className="text-xl font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                Low Performance
              </h3>
            </div>
            <div className="space-y-3">
              {MOCK_STAGNANT.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/5"
                >
                  <div>
                    <p
                      className="font-medium text-white"
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {product.name}
                    </p>
                    <p className="text-xs text-red-300">Last sale: {product.lastSale}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs border-amber-400/30 text-amber-400 hover:bg-amber-400/10"
                  >
                    Markdown
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Monthly Revenue Trend */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <h3
              className="text-xl font-bold text-white"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              Monthly Revenue Trend
            </h3>
          </div>
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <LineChart data={MOCK_DAILY_SALES}>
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
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="url(#lineGradient)"
                  strokeWidth={3}
                  dot={{ fill: "#fbbf24", r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
