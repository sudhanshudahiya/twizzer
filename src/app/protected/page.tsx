import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/logout-button";

export default async function ProtectedPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Welcome to Twizzer
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            You&apos;re signed in and ready to go.
          </p>
        </div>

        <div className="space-y-3 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
          <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Your Profile
          </h2>
          <div className="space-y-1 text-sm">
            <p className="text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                Email:
              </span>{" "}
              {user.email ?? "N/A"}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                Provider:
              </span>{" "}
              {user.app_metadata?.provider ?? "unknown"}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                Twitter Handle:
              </span>{" "}
              {user.user_metadata?.preferred_username ??
                user.user_metadata?.user_name ??
                "N/A"}
            </p>
          </div>
        </div>

        <LogoutButton />
      </div>
    </div>
  );
}
