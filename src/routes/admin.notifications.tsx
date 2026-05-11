import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Bell, Mail, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/notifications")({ component: NotificationsSettings });

function NotificationsSettings() {
  const [settings, setSettings] = useState({
    welcomeEmails: true,
    orderConfirmations: true,
    shippingUpdates: true,
    restockAlerts: false,
  });

  const [saving, setSaving] = useState(false);

  const saveSettings = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    toast.success("Notification settings saved!", {
      style: { background: "black", color: "white", border: "1px solid rgba(251, 191, 36, 0.3)" },
      duration: 5000,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1
          className="text-3xl font-bold text-white"
          style={{ fontFamily: "Playfair Display, Georgia, serif" }}
        >
          Notification Settings
        </h1>
        <p
          className="text-white/60 text-sm mt-1"
          style={{ fontFamily: "Inter, system-ui, sans-serif" }}
        >
          Manage email notifications for your store
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Email Notifications */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <h3
                className="text-xl font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                Email Notifications
              </h3>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="welcome-emails" className="text-white font-medium">
                    Welcome Emails
                  </Label>
                  <p className="text-xs text-white/50 mt-1">Send to new users upon sign-up</p>
                </div>
                <Switch
                  id="welcome-emails"
                  checked={settings.welcomeEmails}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, welcomeEmails: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="order-confirmations" className="text-white font-medium">
                    Order Confirmations
                  </Label>
                  <p className="text-xs text-white/50 mt-1">Send immediately after purchase</p>
                </div>
                <Switch
                  id="order-confirmations"
                  checked={settings.orderConfirmations}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, orderConfirmations: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="shipping-updates" className="text-white font-medium">
                    Shipping Updates
                  </Label>
                  <p className="text-xs text-white/50 mt-1">Notify customers when order ships</p>
                </div>
                <Switch
                  id="shipping-updates"
                  checked={settings.shippingUpdates}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, shippingUpdates: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="restock-alerts" className="text-white font-medium">
                    Restock Alerts
                  </Label>
                  <p className="text-xs text-white/50 mt-1">
                    Notify when out-of-stock items return
                  </p>
                </div>
                <Switch
                  id="restock-alerts"
                  checked={settings.restockAlerts}
                  onCheckedChange={(checked) =>
                    setSettings((s) => ({ ...s, restockAlerts: checked }))
                  }
                />
              </div>
            </div>
          </Card>
        </motion.div>

        {/* In-App Notifications */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="p-6 bg-black/40 border-white/10 backdrop-blur-md">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600">
                <Bell className="h-6 w-6 text-white" />
              </div>
              <h3
                className="text-xl font-bold text-white"
                style={{ fontFamily: "Playfair Display, Georgia, serif" }}
              >
                In-App Alerts
              </h3>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex items-start gap-3">
                <Check className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium text-sm">Low Stock Warnings</p>
                  <p className="text-xs text-white/50 mt-1">
                    Get notified when products are running low
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex items-start gap-3">
                <Check className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium text-sm">New Order Alerts</p>
                  <p className="text-xs text-white/50 mt-1">
                    Instant notification when a new order is placed
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex items-start gap-3">
                <Check className="h-5 w-5 text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium text-sm">Daily Sales Summary</p>
                  <p className="text-xs text-white/50 mt-1">Quick overview of daily performance</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="flex justify-end"
      >
        <Button
          onClick={saveSettings}
          disabled={saving}
          className="bg-gradient-to-br from-amber-400 to-orange-600 hover:opacity-90 text-black"
        >
          {saving ? (
            <div className="h-4 w-4 border-2 border-black border-t-transparent rounded-full animate-spin mr-2" />
          ) : null}
          Save Settings
        </Button>
      </motion.div>
    </div>
  );
}
