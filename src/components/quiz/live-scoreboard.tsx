"use client";

import { useRealtimeTable } from "@/hooks/use-realtime-table";
import type { QuizParticipant } from "@/lib/supabase/types";

interface LiveScoreboardProps {
  quizId: string;
  initialParticipants?: QuizParticipant[];
}

/**
 * Displays a live-updating scoreboard for a quiz.
 * Scores update in real-time as participants answer questions.
 */
export function LiveScoreboard({ quizId, initialParticipants = [] }: LiveScoreboardProps) {
  const { data: participants, isSubscribed } = useRealtimeTable({
    table: "quiz_participants",
    filter: `quiz_id=eq.${quizId}`,
    initialData: initialParticipants,
  });

  // Sort by score descending
  const ranked = [...participants].sort((a, b) => b.score - a.score);

  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Scoreboard</h3>
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            isSubscribed ? "bg-green-500" : "bg-gray-400"
          }`}
        />
      </div>

      {ranked.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No participants yet.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {ranked.map((participant, index) => (
            <li
              key={participant.id}
              className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 dark:bg-gray-900"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-200 text-xs font-bold dark:bg-gray-700">
                  {index + 1}
                </span>
                <span className="text-sm font-medium">
                  {participant.display_name}
                </span>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {participant.score} pts
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
