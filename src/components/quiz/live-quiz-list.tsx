"use client";

import { useRealtimeTable } from "@/hooks/use-realtime-table";
import type { Quiz } from "@/lib/supabase/types";

interface LiveQuizListProps {
  initialQuizzes?: Quiz[];
}

/**
 * Displays a live-updating list of active quizzes.
 * New quizzes appear automatically, and status changes
 * are reflected in real-time without page refresh.
 */
export function LiveQuizList({ initialQuizzes = [] }: LiveQuizListProps) {
  const { data: quizzes, isSubscribed } = useRealtimeTable({
    table: "quizzes",
    filter: "status=eq.live",
    initialData: initialQuizzes,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold">Live Quizzes</h2>
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            isSubscribed ? "bg-green-500" : "bg-gray-400"
          }`}
          title={isSubscribed ? "Connected" : "Disconnected"}
        />
      </div>

      {quizzes.length === 0 ? (
        <p className="text-gray-500">No live quizzes at the moment.</p>
      ) : (
        <ul className="space-y-2">
          {quizzes.map((quiz) => (
            <li
              key={quiz.id}
              className="rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900"
            >
              <h3 className="font-medium">{quiz.title}</h3>
              {quiz.description && (
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {quiz.description}
                </p>
              )}
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                  Live
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
