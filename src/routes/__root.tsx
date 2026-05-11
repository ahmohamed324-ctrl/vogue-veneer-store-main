import {
  Outlet,
  Link,
  createRootRoute,
  HeadContent,
  Scripts,
  useNavigate,
} from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { Providers } from "@/lib/providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChatWidget } from "@/components/ChatWidget";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";


function NotFoundComponent() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h1 className="text-7xl font-extrabold">404</h1>
      <p className="mt-2 text-muted-foreground">We couldn't find that page.</p>
      <Link
        to="/"
        className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        Back to home
      </Link>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "VOGUE VENEER — Luxury Fashion & Accessories" },
      {
        name: "description",
        content:
          "Discover luxury fashion, accessories, and timeless pieces at VOGUE VENEER. Premium quality, elegant designs, and fast shipping.",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const nav = useNavigate();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      console.log("🔐 Auth event:", event);
      if (event === "PASSWORD_RECOVERY") {
        console.log("🔐 Redirecting to update password...");
        nav({ to: "/update-password" });
      }
    });

    // Check URL hash on initial load
    if (
      window.location.hash.includes("access_token") ||
      window.location.hash.includes("type=recovery")
    ) {
      console.log("🔐 Found recovery token in URL, redirecting...");
      nav({ to: "/update-password" });
    }

    return () => subscription.unsubscribe();
  }, [nav]);

  return (
    <Providers>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
        <ChatWidget />
      </div>
    </Providers>
  );
}
