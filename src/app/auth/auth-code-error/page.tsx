import Link from "next/link";

export default function AuthCodeErrorPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <div className="w-full max-w-sm space-y-6 rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Authentication Error
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Something went wrong during the sign-in process. Please try again.
          </p>
        </div>

        <Link
          href="/auth/login"
          className="block w-full rounded-lg bg-black px-4 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          Try Again
        </Link>
      </div>
    </div>
  );
}
