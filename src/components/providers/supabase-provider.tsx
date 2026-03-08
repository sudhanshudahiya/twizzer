"use client";

import { createContext, useContext, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

type SupabaseContext = {
  supabase: SupabaseClient<Database>;
};

const Context = createContext<SupabaseContext | undefined>(undefined);

/**
 * Optional provider that makes the Supabase client available via
 * `useSupabase()` hook. Only needed if you prefer context over
 * direct `createClient()` calls. The realtime hooks work without
 * this provider.
 *
 * Usage: Wrap a subtree that needs direct Supabase access.
 * Not required for useRealtimeTable/useRealtimePresence/useRealtimeBroadcast.
 */
export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  // Lazily initialize on first access (client-side only via useEffect in consumers)
  const clientRef = useRef<SupabaseClient<Database> | null>(null);

  function getClient() {
    if (!clientRef.current) {
      clientRef.current = createClient();
    }
    return clientRef.current;
  }

  return (
    <Context.Provider value={{ supabase: getClient() }}>
      {children}
    </Context.Provider>
  );
}

/**
 * Access the Supabase client from any client component.
 * Must be used within a `<SupabaseProvider>`.
 */
export function useSupabase() {
  const context = useContext(Context);
  if (!context) {
    throw new Error("useSupabase must be used within a SupabaseProvider");
  }
  return context.supabase;
}
