import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useEffect } from "react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in or create account — VOGUE VENEER" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { user, role: userRole } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (user && userRole) {
      if (userRole === "admin") {
        nav({ to: "/admin" });
      } else {
        nav({ to: "/" });
      }
    }
  }, [user, userRole, nav]);

  const [tab, setTab] = useState("signin");
  const [view, setView] = useState<"auth" | "forgot-password">("auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupRole, setSignupRole] = useState("customer");

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Welcome back", {
        style: { background: "black", color: "white", border: "1px solid rgba(251, 191, 36, 0.3)" },
        duration: 3000,
      });
      // Navigation is handled by the useEffect above when `user` state updates
    }
  };

  const sendWelcomeEmail = (userEmail: string, userName: string) => {
    const welcomeEmailContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: 'Playfair Display', Georgia, serif; background-color: #000; color: #fff; padding: 40px; }
          .container { max-width: 600px; margin: 0 auto; }
          .header { text-align: center; margin-bottom: 40px; }
          .logo { font-size: 36px; font-weight: bold; color: #fff; }
          .content { background: rgba(255,255,255,0.05); padding: 30px; border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; }
          .title { font-size: 24px; margin-bottom: 20px; }
          .message { font-size: 16px; line-height: 1.6; color: rgba(255,255,255,0.8); font-family: 'Inter', sans-serif; }
          .button { display: inline-block; margin-top: 20px; padding: 14px 32px; background: linear-gradient(90deg, #f59e0b, #ea580c); color: #000; text-decoration: none; font-weight: bold; border-radius: 8px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">VOGUE VENEER</div>
          </div>
          <div class="content">
            <h2 class="title">Welcome to Vogue Veneer, ${userName}!</h2>
            <p class="message">
              Thank you for joining our exclusive luxury fashion community. We're thrilled to have you here!
              Explore our curated collections of high-end fashion pieces designed for the discerning.
            </p>
            <a href="${window.location.origin}" class="button">Start Shopping</a>
          </div>
        </div>
      </body>
    </html>
    `;

    console.log("📧 Welcome Email Sent!");
    console.log("To:", userEmail);
    console.log("Subject:", "Welcome to Vogue Veneer");
    console.log("HTML Content:\n", welcomeEmailContent);
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const redirectUrl = window.location.origin + "/update-password";
    console.log("🔐 Sending reset email to:", email);
    console.log("🔐 Redirect URL:", redirectUrl);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });

    setLoading(false);
    if (error) {
      toast.error(error.message);
      console.error("❌ Reset password error:", error);
      return;
    }
    toast.success("Check your email for the reset link!", {
      style: { background: "black", color: "white", border: "1px solid rgba(251, 191, 36, 0.3)" },
      duration: 5000,
    });
  };

  const signUp = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await supabase.auth.signUp({
      email,
      password,
      options: { 
        emailRedirectTo: window.location.origin + "/", 
        data: { 
          full_name: name,
          role: signupRole 
        } 
      },
    });
    setLoading(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }

    // Send welcome email
    sendWelcomeEmail(email, name || "Valued Customer");

    toast.success("Account created! Welcome to Vogue Veneer.", {
      style: { background: "black", color: "white", border: "1px solid rgba(251, 191, 36, 0.3)" },
      duration: 3000,
    });
    // Navigation is handled by the useEffect above when `user` state updates
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <Card className="overflow-hidden p-0 shadow-lg">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="hidden md:block relative h-full">
            <video
              src="https://www.w3schools.com/html/mov_bbb.mp4"
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-black/45" />
            <div className="relative z-10 flex h-full items-center justify-center p-6 text-white">
              <div>
                <h2 className="mb-2 text-3xl font-semibold">Welcome to VOGUE VENEER</h2>
                <p className="text-zinc-300">
                  Create an account or sign in to access exclusive collections and a personalized
                  shopping experience.
                </p>
              </div>
            </div>
          </div>
          <div className="p-8">
            <Link to="/" className="mb-4 block text-center text-2xl font-extrabold">
              VOGUE VENEER
            </Link>

            {view === "auth" ? (
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin">Sign in</TabsTrigger>
                  <TabsTrigger value="signup">Create account</TabsTrigger>
                </TabsList>
                <TabsContent value="signin">
                  <form onSubmit={signIn} className="space-y-4">
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-transparent border-b border-zinc-700 px-0 py-2"
                      />
                    </div>
                    <div>
                      <Label>Password</Label>
                      <Input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-transparent border-b border-zinc-700 px-0 py-2"
                      />
                    </div>
                    <div className="text-right">
                      <button
                        type="button"
                        onClick={() => setView("forgot-password")}
                        className="text-sm text-zinc-400 hover:text-amber-400 transition-colors"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <Button type="submit" disabled={loading} className="w-full bg-white text-black">
                      {loading ? "Signing in…" : "Sign in"}
                    </Button>
                  </form>
                </TabsContent>
                <TabsContent value="signup">
                  <form onSubmit={signUp} className="space-y-4">
                    <div>
                      <Label>Full name</Label>
                      <Input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="bg-transparent border-b border-zinc-700 px-0 py-2"
                      />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-transparent border-b border-zinc-700 px-0 py-2"
                      />
                    </div>
                    <div>
                      <Label>Password</Label>
                      <Input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-transparent border-b border-zinc-700 px-0 py-2"
                      />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full bg-white text-black">
                      {loading ? "Creating…" : "Create account"}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            ) : (
              <div className="space-y-6">
                <h2
                  className="text-2xl font-bold text-center"
                  style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                >
                  Reset Password
                </h2>
                <p className="text-center text-sm text-zinc-400">
                  Enter your email address and we'll send you a link to reset your password.
                </p>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <Label>Email</Label>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-transparent border-b border-zinc-700 px-0 py-2"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full bg-white text-black">
                    {loading ? "Sending…" : "Send Reset Link"}
                  </Button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setView("auth")}
                      className="text-sm text-zinc-400 hover:text-amber-400 transition-colors"
                    >
                      ← Back to Login
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
