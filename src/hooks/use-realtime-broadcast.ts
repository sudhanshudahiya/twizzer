"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { subscribeToBroadcast } from "@/lib/supabase/realtime";

interface UseRealtimeBroadcastOptions<T extends Record<string, unknown>> {
  /** Channel name for the broadcast subscription */
  channelName: string;
  /** Event name to listen for */
  event: string;
  /** Callback when a message is received */
  onMessage: (payload: T) => void;
  /** Whether to enable the subscription */
  enabled?: boolean;
}

interface UseRealtimeBroadcastReturn<T extends Record<string, unknown>> {
  /** Send a broadcast message to all subscribers */
  send: (payload: T) => Promise<void>;
  /** Whether the subscription is active */
  isSubscribed: boolean;
}

/**
 * React hook for Supabase Realtime Broadcast.
 *
 * Broadcast is ideal for ephemeral, high-frequency events that
 * don't need to be persisted in the database. Examples:
 * - Quiz host advancing to the next question
 * - Timer synchronization
 * - "User is typing" indicators
 *
 * @example
 * ```tsx
 * // Quiz host sends "next question" events
 * const { send } = useRealtimeBroadcast<{ questionIndex: number }>({
 *   channelName: `quiz-${quizId}`,
 *   event: "next-question",
 *   onMessage: ({ questionIndex }) => setCurrentQuestion(questionIndex),
 * });
 *
 * // Advance to next question
 * send({ questionIndex: 3 });
 * ```
 */
export function useRealtimeBroadcast<T extends Record<string, unknown>>(
  options: UseRealtimeBroadcastOptions<T>
): UseRealtimeBroadcastReturn<T> {
  const { channelName, event, onMessage, enabled = true } = options;
  const [isSubscribed, setIsSubscribed] = useState(false);
  const sendRef = useRef<((payload: T) => Promise<unknown>) | null>(null);
  const onMessageRef = useRef(onMessage);

  // Keep callback ref fresh without re-subscribing
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled) return;

    const { send: broadcastSend, unsubscribe } = subscribeToBroadcast<T>({
      channelName,
      event,
      onMessage: (payload) => onMessageRef.current(payload),
    });

    sendRef.current = broadcastSend;
    setIsSubscribed(true);

    return () => {
      sendRef.current = null;
      setIsSubscribed(false);
      unsubscribe();
    };
  }, [channelName, event, enabled]);

  const send = useCallback(async (payload: T) => {
    if (sendRef.current) {
      await sendRef.current(payload);
    }
  }, []);

  return { send, isSubscribed };
}
