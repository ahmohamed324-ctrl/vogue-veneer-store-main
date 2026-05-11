import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/update-password")({
  head: () => ({ meta: [{ title: "Update Password — Vogue Veneer" }] }),
  component: UpdatePasswordPage,
});

function UpdatePasswordPage() {
  const nav = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match!");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters!");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated successfully! Redirecting to login...", {
      style: { background: "black", color: "white", border: "1px solid rgba(251, 191, 36, 0.3)" },
      duration: 5000,
    });
    setTimeout(() => {
      nav({ to: "/auth" });
    }, 3000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <Card className="overflow-hidden p-0 shadow-lg">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="hidden md:block relative h-full">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "url(https://images.unsplash.com/photo-1441997646862-408ca2c466a2?q=80&w=2000)",
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="absolute inset-0 bg-black/45" />
            <div className="relative z-10 flex h-full items-center justify-center p-6 text-white">
              <div>
                <h2
                  className="mb-2 text-3xl font-semibold"
                  style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                >
                  VOGUE VENEER
                </h2>
                <p className="text-zinc-300">
                  Update your password to continue exploring luxury fashion.
                </p>
              </div>
            </div>
          </div>
          <div className="p-8">
            <h2
              className="mb-6 text-center text-2xl font-bold"
              style={{ fontFamily: "Playfair Display, Georgia, serif" }}
            >
              Create New Password
            </h2>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <Label>New Password</Label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-transparent border-b border-zinc-700 px-0 py-2"
                />
              </div>
              <div>
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-transparent border-b border-zinc-700 px-0 py-2"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full bg-white text-black">
                {loading ? "Updating…" : "Update Password"}
              </Button>
            </form>
          </div>
        </div>
      </Card>
    </div>
  );
}
