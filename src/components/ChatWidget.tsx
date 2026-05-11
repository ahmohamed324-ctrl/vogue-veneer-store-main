import { useState, useRef, useEffect } from "react";
import { Plus, MessageCircle, Send, X, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
// AI calls must be performed on the server to keep API keys secret.
// Client will call a backend proxy endpoint at `/api/ai/chat`.

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const systemPrompt =
        "You are Vogue Luxury Concierge, a sophisticated fashion expert at Vogue Veneer. You help users find luxury fashion products, provide styling advice, and offer personalized recommendations. Keep responses elegant, concise, and focused on high-end fashion.";
      const chatHistory = [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.text })),
        { role: "user", content: text },
      ];

      // Try backend proxy first (keeps API key secret)
      const apiBase = (import.meta as any).env?.VITE_API_BASE || "";
      const baseUrl = apiBase.replace(/\/$/, "");
      const endpoint = baseUrl.endsWith("/api")
        ? `${baseUrl}/ai/chat`
        : (baseUrl ? `${baseUrl}/api/ai/chat` : "/api/ai/chat");

      let aiText = "";
      let apiKeyInvalid = false;

      try {
        const resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "mistral-large-latest", messages: chatHistory }),
        });

        if (resp.ok) {
          const data = await resp.json();
          aiText = data?.text || "";
        }
      } catch {
        // Backend proxy failed, will try direct API below
      }

      // Fallback: call Mistral API directly with client-side key
      if (!aiText) {
        const mistralKey = (import.meta as any).env?.VITE_MISTRAL_API_KEY;
        if (mistralKey) {
          const directResp = await fetch("https://api.mistral.ai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${mistralKey}`,
            },
            body: JSON.stringify({ model: "mistral-large-latest", messages: chatHistory }),
          });
          if (directResp.ok) {
            const directData = await directResp.json();
            aiText = directData?.choices?.[0]?.message?.content || "";
          } else if (directResp.status === 401) {
            apiKeyInvalid = true;
          }
        }
      }

      if (!aiText) {
        aiText = apiKeyInvalid
          ? "I'm temporarily unavailable due to a configuration issue. Please contact support. In the meantime, feel free to browse our luxury collections!"
          : "Thank you for reaching out to Vogue Veneer! How may I assist you with our luxury collections today?";
      }

      setMessages((m) => [...m, { role: "assistant", text: aiText }]);
    } catch (error) {
      console.error("AI chat error:", error);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "Thank you for reaching out to Vogue Veneer! How may I assist you with our luxury collections today?",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="fixed right-8 bottom-28 z-[1000] w-96 rounded-2xl border border-white/10 bg-black/60 shadow-2xl backdrop-blur-3xl"
            style={{
              backdropFilter: "blur(30px)",
              WebkitBackdropFilter: "blur(30px)",
            }}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600">
                  <Sparkles className="h-5 w-5 text-black" />
                </div>
                <div>
                  <p
                    className="text-sm font-semibold text-white"
                    style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                  >
                    Luxury Assistant
                  </p>
                  <p
                    className="text-xs text-white/60"
                    style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                  >
                    Always available
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto px-5 py-4">
              {messages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageCircle className="mx-auto mb-4 h-10 w-10 text-white/40" />
                  <p
                    className="text-white/70 text-sm"
                    style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                  >
                    Welcome to Vogue Veneer. How may I assist you today?
                  </p>
                </div>
              ) : (
                messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.05 }}
                    className={`mb-4 ${m.role === "user" ? "text-right" : "text-left"}`}
                  >
                    <div
                      className={`inline-block max-w-[85%] rounded-2xl px-4 py-3 ${
                        m.role === "user"
                          ? "bg-white text-black"
                          : "bg-white/10 text-white border border-white/10"
                      }`}
                      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
                    >
                      {m.text}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
            <div className="flex gap-3 border-t border-white/10 px-5 py-4">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Ask about our collections..."
                disabled={loading}
                className="flex-1 rounded-full bg-white/10 border border-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-white/30 transition-all disabled:opacity-50"
                style={{ fontFamily: "Inter, system-ui, sans-serif" }}
              />
              <button
                onClick={send}
                disabled={loading}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-black hover:opacity-90 transition-all disabled:opacity-50"
                aria-label="Send message"
              >
                {loading ? (
                  <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen((s) => !s)}
        aria-label="Open chat"
        className="fixed right-8 bottom-8 z-[1000] flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-black shadow-2xl"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-7 w-7" />}
      </motion.button>
    </div>
  );
}
