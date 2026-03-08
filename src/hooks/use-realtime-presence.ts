"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { subscribeToPresence, type PresenceState } from "@/lib/supabase/realtime";

interface UseRealtimePresenceOptions {
  /** Channel name for the presence subscription */
  channelName: string;
  /** Current user's presence state */
  userState: PresenceState;
  /** Whether to enable the subscription (useful for conditional activation) */
  enabled?: boolean;
}

interface UseRealtimePresenceReturn {
  /** Map of all currently present users, keyed by their presence key */
  presenceState: Record<string, PresenceState[]>;
  /** Flattened list of all online users */
  onlineUsers: PresenceState[];
  /** Number of online users */
  onlineCount: number;
  /** Update the current user's tracked state */
  updatePresence: (state: Partial<PresenceState>) => void;
}

/**
 * React hook for tracking user presence on a Supabase Realtime channel.
 *
 * Use this for features like "X users watching this quiz" or
 * showing who's currently participating in a live quiz session.
 *
 * @example
 * ```tsx
 * function QuizLobby({ quizId, userId }: { quizId: string; userId: string }) {
 *   const { onlineUsers, onlineCount } = useRealtimePresence({
 *     channelName: `quiz-${quizId}-presence`,
 *     userState: {
 *       user_id: userId,
 *       display_name: "Player 1",
 *       online_at: new Date().toISOString(),
 *     },
 *   });
 *
 *   return (
 *     <div>
 *       <p>{onlineCount} players online</p>
 *       <ul>
 *         {onlineUsers.map(u => <li key={u.user_id}>{u.display_name}</li>)}
 *       </ul>
 *     </div>
 *   );
 * }
 * ```
 */
export function useRealtimePresence(
  options: UseRealtimePresenceOptions
): UseRealtimePresenceReturn {
  const { channelName, userState, enabled = true } = options;
  const [presenceState, setPresenceState] = useState<Record<string, PresenceState[]>>({});
  const trackRef = useRef<((state: Partial<PresenceState>) => void) | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const { track, unsubscribe } = subscribeToPresence({
      channelName,
      userState,
      onSync: (state) => {
        setPresenceState(state);
      },
    });

    trackRef.current = track;

    return () => {
      trackRef.current = null;
      unsubscribe();
    };
    // We intentionally only re-subscribe when channelName changes.
    // userState changes are handled via updatePresence / track.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, enabled]);

  const updatePresence = useCallback((state: Partial<PresenceState>) => {
    trackRef.current?.(state);
  }, []);

  const onlineUsers = Object.values(presenceState).flat();
  const onlineCount = onlineUsers.length;

  return { presenceState, onlineUsers, onlineCount, updatePresence };
}
