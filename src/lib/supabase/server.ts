import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component; proxy.ts handles cookie refresh.
          }
        },
      },
    }
  );
}

export async function requireSuperAdmin() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return { supabase, isAdmin: false as const, userId: null, email: null };
  }

  const claims = data.claims as {
    sub?: string;
    email?: string;
    app_metadata?: { role?: string };
  };

  if (claims.app_metadata?.role !== "super_admin") {
    return { supabase, isAdmin: false as const, userId: null, email: null };
  }

  return {
    supabase,
    isAdmin: true as const,
    userId: claims.sub ?? null,
    email: claims.email ?? null,
  };
}
