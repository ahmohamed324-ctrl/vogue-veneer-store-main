import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { type Address } from "@/lib/types";
import { toast } from "sonner";
import { Trash2, Star } from "lucide-react";

export const Route = createFileRoute("/account/addresses")({ component: AddressesPage });

function AddressesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postal_code: "",
    country: "US",
  });

  const { data: addresses } = useQuery({
    queryKey: ["addresses", user?.id],
    enabled: !!user,
    queryFn: async () =>
      ((
        await supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user!.id)
          .order("created_at", { ascending: false })
      ).data as Address[]) ?? [],
  });

  const save = async () => {
    if (!user) return;
    if (!form.full_name || !form.line1 || !form.city || !form.postal_code || !form.phone) {
      toast.error("Fill required fields");
      return;
    }
    const { error } = await supabase.from("addresses").insert({ ...form, user_id: user.id });
    if (error) toast.error(error.message);
    else {
      toast.success("Address added");
      setAdding(false);
      setForm({
        full_name: "",
        phone: "",
        line1: "",
        line2: "",
        city: "",
        state: "",
        postal_code: "",
        country: "US",
      });
      qc.invalidateQueries({ queryKey: ["addresses"] });
    }
  };
  const remove = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };
  const setDefault = async (id: string) => {
    if (!user) return;
    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
    await supabase.from("addresses").update({ is_default: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Addresses</h2>
        {!adding && <Button onClick={() => setAdding(true)}>+ Add address</Button>}
      </div>
      {adding && (
        <Card className="grid grid-cols-2 gap-3 p-4">
          {(
            [
              ["full_name", "Full name"],
              ["phone", "Phone"],
              ["line1", "Address line 1"],
              ["line2", "Address line 2"],
              ["city", "City"],
              ["state", "State"],
              ["postal_code", "Postal code"],
              ["country", "Country"],
            ] as const
          ).map(([k, lbl]) => (
            <div key={k} className={k === "line1" || k === "line2" ? "col-span-2" : ""}>
              <Label className="text-xs">{lbl}</Label>
              <Input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </div>
          ))}
          <div className="col-span-2 flex gap-2">
            <Button onClick={save}>Save</Button>
            <Button variant="outline" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}
      {addresses?.map((a) => (
        <Card key={a.id} className="flex items-start justify-between p-4">
          <div className="text-sm">
            <p className="font-semibold">
              {a.full_name} {a.is_default && <Badge>Default</Badge>}
            </p>
            <p className="text-muted-foreground">{a.phone}</p>
            <p className="text-muted-foreground">
              {a.line1}
              {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state ?? ""} {a.postal_code},{" "}
              {a.country}
            </p>
          </div>
          <div className="flex gap-2">
            {!a.is_default && (
              <Button size="sm" variant="outline" onClick={() => setDefault(a.id)}>
                <Star className="mr-1 h-3 w-3" />
                Default
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => remove(a.id)}>
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-1 rounded bg-success px-2 py-0.5 text-xs text-success-foreground">
      {children}
    </span>
  );
}
