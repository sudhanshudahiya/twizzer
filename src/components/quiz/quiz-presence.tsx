"use client";

import { useRealtimePresence } from "@/hooks/use-realtime-presence";

interface QuizPresenceProps {
  quizId: string;
  userId: string;
  displayName: string;
}

/**
 * Shows how many users are currently viewing/participating
 * in a quiz session. Updates in real-time as users join and leave.
 */
export function QuizPresence({ quizId, userId, displayName }: QuizPresenceProps) {
  const { onlineUsers, onlineCount } = useRealtimePresence({
    channelName: `quiz-${quizId}-presence`,
    userState: {
      user_id: userId,
      display_name: displayName,
      online_at: new Date().toISOString(),
    },
  });

  return (
    <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" />
        <span className="text-sm font-medium">
          {onlineCount} {onlineCount === 1 ? "player" : "players"} online
        </span>
      </div>

      {onlineUsers.length > 0 && (
        <ul className="mt-3 space-y-1">
          {onlineUsers.map((user) => (
            <li
              key={user.user_id}
              className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400"
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
              {user.display_name}
              {user.user_id === userId && (
                <span className="text-xs text-gray-400">(you)</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
