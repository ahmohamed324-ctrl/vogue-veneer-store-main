import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const requireAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    const missing = [
      ...(!SUPABASE_URL ? ["SUPABASE_URL"] : []),
      ...(!SUPABASE_PUBLISHABLE_KEY ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    const message = `Missing Supabase environment variable(s): ${missing.join(", ")}.`;
    console.error(`[Supabase] ${message}`);
    throw new Response(message, { status: 500 });
  }

  const request = getRequest();

  if (!request?.headers) {
    throw new Response("Unauthorized: No request headers available", { status: 401 });
  }

  const authHeader = request.headers.get("authorization");

  if (!authHeader) {
    throw new Response("Unauthorized: No authorization header provided", { status: 401 });
  }

  if (!authHeader.startsWith("Bearer ")) {
    throw new Response("Unauthorized: Only Bearer tokens are supported", { status: 401 });
  }

  const token = authHeader.replace("Bearer ", "");
  if (!token) {
    throw new Response("Unauthorized: No token provided", { status: 401 });
  }

  const supabase = createClient<Database>(SUPABASE_URL!, SUPABASE_PUBLISHABLE_KEY!, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: claimsRes, error: claimsErr } = await supabase.auth.getClaims(token);
  if (claimsErr || !claimsRes?.claims) {
    throw new Response("Unauthorized: Invalid token", { status: 401 });
  }

  const userId = claimsRes.claims.sub;
  if (!userId) {
    throw new Response("Unauthorized: No user ID found in token", { status: 401 });
  }

  const { data: roles, error: roleErr } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .limit(1);
  if (roleErr) {
    console.error("[Supabase] role lookup error", roleErr);
    throw new Response("Forbidden: Unable to verify user role", { status: 403 });
  }

  const isAdmin = roles?.some((r) => r.role === "admin");
  if (!isAdmin) {
    throw new Response("Forbidden: Admins only", { status: 403 });
  }

  return next({
    context: {
      supabase,
      userId,
      claims: claimsRes.claims,
    },
  });
});
