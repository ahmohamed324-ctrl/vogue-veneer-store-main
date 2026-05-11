import { Link, useNavigate } from "@tanstack/react-router";
import {
  Search,
  ShoppingCart,
  Heart,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Package,
  MapPin,
  Bell,
  Menu,
  Upload,
  Camera,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const CATEGORIES = [
  { name: "All", slug: "" },
  { name: "Electronics", slug: "electronics" },
  { name: "Computers", slug: "computers" },
  { name: "Home", slug: "home" },
  { name: "Fashion", slug: "fashion" },
  { name: "Books", slug: "books" },
  { name: "Sports", slug: "sports" },
  { name: "Toys", slug: "toys" },
  { name: "Beauty", slug: "beauty" },
  { name: "Deals", slug: "deals" },
];

const isAdminEmail = (email?: string | null) => {
  if (!email) return false;
  return (
    email === "ahmohamed666@gmail.com" ||
    email === "kamalkamal585812@gmail.com" ||
    email.endsWith("@admin.com") ||
    email.includes("admin")
  );
};

export function Header() {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const isAdmin = role === "admin" || isAdminEmail(user?.email);
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);
  const [searchImage, setSearchImage] = useState<string | null>(null);

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/60 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="text-lg font-semibold tracking-tight text-white hover:opacity-80 transition-opacity"
            style={{ fontFamily: "Playfair Display, Georgia, serif" }}
          >
            <span className="text-3xl font-bold tracking-wider">VOGUE VENEER</span>
          </Link>
          <nav
            className="hidden gap-8 text-sm font-medium text-white/80 md:flex"
            style={{ fontFamily: "Inter, system-ui, sans-serif" }}
          >
            <Link to="/products" className="hover:text-white transition-colors">
              Shop
            </Link>
            <Link to="/products?category=fashion" className="hover:text-white transition-colors">
              Collections
            </Link>
            <Link to="/about" className="hover:text-white transition-colors">
              About
            </Link>
            {isAdmin && (
              <Link to="/admin" className="text-amber-400 hover:text-amber-300 transition-colors">
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div
          className="flex items-center gap-6"
          style={{ fontFamily: "Inter, system-ui, sans-serif" }}
        >
          <Dialog open={isVisualSearchOpen} onOpenChange={setIsVisualSearchOpen}>
            <DialogTrigger asChild>
              <button className="text-white/70 hover:text-white transition-colors hidden sm:inline flex items-center gap-2">
                <Camera className="h-5 w-5" />
                <span className="text-sm">Visual Search</span>
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle
                  className="flex items-center gap-2"
                  style={{ fontFamily: "Playfair Display, Georgia, serif" }}
                >
                  <Camera className="h-5 w-5" />
                  Search by Image
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Upload an outfit photo</label>
                  <div className="flex items-center gap-4">
                    <label className="flex-1 cursor-pointer rounded-lg border border-dashed border-border p-6 text-center hover:bg-muted/50 transition-colors">
                      <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload or drag and drop
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              setSearchImage(event.target?.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                    {searchImage && (
                      <img
                        src={searchImage}
                        alt="Search"
                        className="h-24 w-24 object-cover rounded-lg"
                      />
                    )}
                  </div>
                </div>
                <Button
                  className="w-full gap-2"
                  onClick={() => {
                    toast.info("Visual search is coming soon! For now, browse our collections.");
                    setIsVisualSearchOpen(false);
                    navigate({ to: "/products" });
                  }}
                >
                  <Search className="h-4 w-4" />
                  Find Similar Items
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Link
            to="/wishlist"
            className="text-white/70 hover:text-white transition-colors hidden sm:inline flex items-center gap-2"
          >
            <Heart className="h-5 w-5" />
            <span className="text-sm">Wishlist</span>
          </Link>
          <Link
            to="/cart"
            className="text-white hover:text-white/80 transition-colors flex items-center gap-2"
          >
            <ShoppingCart className="h-5 w-5" />
            <span className="text-sm">Cart</span>
          </Link>
          {user ? (
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate({ to: "/account/profile" })}
                className="text-sm text-white/80 hover:text-white transition-colors flex items-center gap-2"
              >
                <UserIcon className="h-5 w-5" />
                {user.email?.split("@")[0]}
              </button>
              <button
                onClick={() => signOut()}
                className="text-sm text-white/60 hover:text-white transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link to="/auth" className="text-sm text-white hover:text-white/80 transition-colors">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </motion.header>
  );
}
