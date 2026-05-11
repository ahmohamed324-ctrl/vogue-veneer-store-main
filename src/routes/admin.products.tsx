import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatPrice, type Product, type Category, type Brand } from "@/lib/types";
import { Pencil, Trash2, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/export";

export const Route = createFileRoute("/admin/products")({ component: AdminProducts });

const empty = {
  title: "",
  slug: "",
  description: "",
  price: "0",
  compare_at_price: "",
  stock: "0",
  sku: "",
  category_id: "",
  brand_id: "",
  featured: false,
  images: [] as string[],
};

function AdminProducts() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<typeof empty>(empty);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const { data: products } = useQuery({
    queryKey: ["admin-products", search],
    queryFn: async () => {
      let qb = supabase
        .from("products")
        .select("*, categories(name), brands(name)")
        .order("created_at", { ascending: false });
      if (search) qb = qb.ilike("title", `%${search}%`);
      return ((await qb).data ?? []) as (Product & {
        categories: { name: string } | null;
        brands: { name: string } | null;
      })[];
    },
  });
  const { data: cats } = useQuery({
    queryKey: ["cats-admin"],
    queryFn: async () =>
      ((await supabase.from("categories").select("*").order("name")).data as Category[]) ?? [],
  });
  const { data: brands } = useQuery({
    queryKey: ["brands-admin"],
    queryFn: async () =>
      ((await supabase.from("brands").select("*").order("name")).data as Brand[]) ?? [],
  });

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      title: p.title,
      slug: p.slug,
      description: p.description ?? "",
      price: String(p.price),
      compare_at_price: p.compare_at_price ? String(p.compare_at_price) : "",
      stock: String(p.stock),
      sku: p.sku ?? "",
      category_id: p.category_id ?? "",
      brand_id: p.brand_id ?? "",
      featured: p.featured ?? false,
      images: p.images ?? [],
    });
    setOpen(true);
  };

  const upload = async (files: FileList | null) => {
    if (!files) return;
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      const path = `${Date.now()}-${f.name}`;
      const { error } = await supabase.storage.from("product-images").upload(path, f);
      if (error) {
        toast.error(error.message);
        continue;
      }
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    setForm({ ...form, images: [...form.images, ...urls] });
  };

  const save = async () => {
    const payload = {
      title: form.title,
      slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: form.description,
      price: Number(form.price),
      compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
      stock: Number(form.stock),
      sku: form.sku || null,
      category_id: form.category_id || null,
      brand_id: form.brand_id || null,
      featured: form.featured,
      images: form.images,
      active: true,
    };
    const res = editing
      ? await supabase.from("products").update(payload).eq("id", editing.id)
      : await supabase.from("products").insert(payload);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Saved");
    setOpen(false);
    qc.invalidateQueries();
  };

  const del = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      qc.invalidateQueries();
      toast.success("Deleted");
    }
  };

  const toggleSelect = (id: string) => setSelected((s) => ({ ...s, [id]: !s[id] }));
  const selectAll = (all: boolean) => {
    const next: Record<string, boolean> = {};
    (products ?? []).forEach((p) => {
      next[p.id] = all;
    });
    setSelected(next);
  };

  const selectedIds = Object.keys(selected).filter((k) => selected[k]);

  const bulkDelete = async () => {
    if (selectedIds.length === 0) return toast("No selection");
    if (!confirm(`Delete ${selectedIds.length} products?`)) return;
    const { error } = await supabase.from("products").delete().in("id", selectedIds);
    if (error) toast.error(error.message);
    else {
      toast.success("Deleted");
      qc.invalidateQueries();
      setSelected({});
    }
  };

  const bulkExport = () => {
    const rows = (products ?? [])
      .filter((p) => selected[p.id])
      .map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        sku: p.sku,
        stock: p.stock,
        category: p.categories?.name ?? "",
        brand: p.brands?.name ?? "",
      }));
    if (rows.length === 0) return toast("No selection");
    downloadCsv("products.csv", rows);
  };

  const bulkUpdateStock = async () => {
    const v = prompt("Set stock for selected products to (number)");
    if (!v) return;
    const n = Number(v);
    if (Number.isNaN(n)) return toast.error("Invalid number");
    const { error } = await supabase.from("products").update({ stock: n }).in("id", selectedIds);
    if (error) toast.error(error.message);
    else {
      toast.success("Updated stock");
      qc.invalidateQueries();
      setSelected({});
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <div className="flex gap-2">
          <Button onClick={() => selectAll(true)} variant="ghost">
            Select all
          </Button>
          <Button onClick={() => selectAll(false)} variant="ghost">
            Clear
          </Button>
          <Button onClick={bulkDelete} variant="destructive">
            Delete selected
          </Button>
          <Button onClick={bulkUpdateStock}>Set stock</Button>
          <Button onClick={bulkExport}>Export selected</Button>
          <Button onClick={openNew}>
            <Plus className="mr-1 h-4 w-4" />
            New product
          </Button>
        </div>
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary text-left text-xs">
            <tr>
              <th className="p-3">
                <input type="checkbox" onChange={(e) => selectAll(e.target.checked)} />
              </th>
              <th>Product</th>
              <th>Category</th>
              <th>Brand</th>
              <th>Price</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products?.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={!!selected[p.id]}
                    onChange={() => toggleSelect(p.id)}
                  />
                </td>
                <td className="flex items-center gap-2 p-3">
                  {p.images?.[0] && (
                    <img
                      src={p.images[0]}
                      alt=""
                      className="h-10 w-10 bg-secondary object-contain"
                    />
                  )}
                  <span className="font-medium">{p.title}</span>
                </td>
                <td>{p.categories?.name ?? "—"}</td>
                <td>{p.brands?.name ?? "—"}</td>
                <td className="font-bold text-price">{formatPrice(p.price)}</td>
                <td>{p.stock}</td>
                <td className="text-right">
                  <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => del(p.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit product" : "New product"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <Label>Slug</Label>
              <Input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto"
              />
            </div>
            <div>
              <Label>SKU</Label>
              <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div>
              <Label>Price</Label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <Label>Compare-at price</Label>
              <Input
                type="number"
                step="0.01"
                value={form.compare_at_price}
                onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })}
              />
            </div>
            <div>
              <Label>Stock</Label>
              <Input
                type="number"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Featured
              </label>
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={form.category_id}
                onValueChange={(v) => setForm({ ...form, category_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {cats?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Brand</Label>
              <Select
                value={form.brand_id}
                onValueChange={(v) => setForm({ ...form, brand_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="—" />
                </SelectTrigger>
                <SelectContent>
                  {brands?.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="col-span-2">
              <Label>Images</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                {form.images.map((img, i) => (
                  <div key={i} className="relative h-20 w-20 bg-secondary">
                    <img src={img} alt="" className="h-full w-full object-contain" />
                    <button
                      onClick={() =>
                        setForm({ ...form, images: form.images.filter((_, j) => j !== i) })
                      }
                      className="absolute right-0 top-0 bg-destructive text-destructive-foreground"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <label className="flex h-20 w-20 cursor-pointer items-center justify-center border border-dashed">
                  <Upload className="h-5 w-5" />
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => upload(e.target.files)}
                  />
                </label>
              </div>
            </div>
          </div>
          <Button onClick={save} className="w-full bg-cta text-cta-foreground hover:bg-cta-hover">
            {editing ? "Update" : "Create"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
