import {
  REALTIME_LISTEN_TYPES,
  REALTIME_POSTGRES_CHANGES_LISTEN_EVENT,
  type RealtimeChannel,
  type RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";
import { createClient } from "./client";
import type { Database } from "./types";

type TableName = keyof Database["public"]["Tables"];
type TableRow<T extends TableName> = Database["public"]["Tables"][T]["Row"];

export type RealtimeEvent = "INSERT" | "UPDATE" | "DELETE" | "*";

export interface SubscriptionConfig<T extends TableName> {
  table: T;
  schema?: string;
  event?: RealtimeEvent;
  filter?: string;
  onInsert?: (record: TableRow<T>) => void;
  onUpdate?: (record: TableRow<T>, old: Partial<TableRow<T>>) => void;
  onDelete?: (old: Partial<TableRow<T>>) => void;
  onChange?: (payload: RealtimePostgresChangesPayload<TableRow<T>>) => void;
}

/**
 * Subscribe to Postgres Changes on a specific table.
 * Returns a cleanup function that removes the channel.
 *
 * @example
 * ```ts
 * const unsubscribe = subscribeToTable({
 *   table: "quizzes",
 *   event: "*",
 *   filter: "status=eq.live",
 *   onInsert: (quiz) => console.log("New quiz:", quiz),
 *   onUpdate: (quiz) => console.log("Updated quiz:", quiz),
 * });
 *
 * // Later:
 * unsubscribe();
 * ```
 */
export function subscribeToTable<T extends TableName>(
  config: SubscriptionConfig<T>
): () => void {
  const supabase = createClient();
  const { table, schema = "public", event = "*", filter } = config;

  const channelName = `${table}-${event}-${filter ?? "all"}-${Date.now()}`;

  const filterConfig: Record<string, string> = {
    event,
    schema,
    table,
  };

  if (filter) {
    filterConfig.filter = filter;
  }

  const channel: RealtimeChannel = supabase
    .channel(channelName)
    .on(
      REALTIME_LISTEN_TYPES.POSTGRES_CHANGES,
      filterConfig as {
        event: `${REALTIME_POSTGRES_CHANGES_LISTEN_EVENT}`;
        schema: string;
        table: string;
        filter?: string;
      },
      (payload: RealtimePostgresChangesPayload<TableRow<T>>) => {
        config.onChange?.(payload);

        switch (payload.eventType) {
          case "INSERT":
            config.onInsert?.(payload.new as TableRow<T>);
            break;
          case "UPDATE":
            config.onUpdate?.(
              payload.new as TableRow<T>,
              payload.old as Partial<TableRow<T>>
            );
            break;
          case "DELETE":
            config.onDelete?.(payload.old as Partial<TableRow<T>>);
            break;
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export interface BroadcastConfig<T extends Record<string, unknown>> {
  channelName: string;
  event: string;
  onMessage: (payload: T) => void;
}

/**
 * Subscribe to Broadcast messages on a channel.
 * Broadcast is used for ephemeral, low-latency events that don't
 * need to be persisted (e.g., "user is typing", cursor positions).
 *
 * Returns an object with `send` (to broadcast a message) and
 * `unsubscribe` (to clean up).
 */
export function subscribeToBroadcast<T extends Record<string, unknown>>(
  config: BroadcastConfig<T>
) {
  const supabase = createClient();
  const { channelName, event, onMessage } = config;

  const channel = supabase
    .channel(channelName)
    .on(REALTIME_LISTEN_TYPES.BROADCAST, { event }, (payload) => {
      onMessage(payload.payload as T);
    })
    .subscribe();

  return {
    send: (payload: T) =>
      channel.send({ type: "broadcast", event, payload }),
    unsubscribe: () => {
      supabase.removeChannel(channel);
    },
  };
}

export interface PresenceState {
  user_id: string;
  display_name: string;
  online_at: string;
  [key: string]: unknown;
}

export interface PresenceConfig {
  channelName: string;
  userState: PresenceState;
  onSync?: (state: Record<string, PresenceState[]>) => void;
  onJoin?: (key: string, currentPresences: PresenceState[], newPresences: PresenceState[]) => void;
  onLeave?: (key: string, currentPresences: PresenceState[], leftPresences: PresenceState[]) => void;
}

/**
 * Track user presence on a channel.
 * Used for features like "who's online" or "X users watching this quiz".
 *
 * Returns an object with `track` (to update presence state) and
 * `unsubscribe` (to clean up).
 */
export function subscribeToPresence(config: PresenceConfig) {
  const supabase = createClient();
  const { channelName, userState, onSync, onJoin, onLeave } = config;

  const channel = supabase.channel(channelName);

  channel.on(REALTIME_LISTEN_TYPES.PRESENCE, { event: "sync" }, () => {
    const state = channel.presenceState<PresenceState>();
    onSync?.(state as unknown as Record<string, PresenceState[]>);
  });

  if (onJoin) {
    channel.on(REALTIME_LISTEN_TYPES.PRESENCE, { event: "join" }, ({ key, currentPresences, newPresences }) => {
      onJoin(
        key,
        currentPresences as unknown as PresenceState[],
        newPresences as unknown as PresenceState[]
      );
    });
  }

  if (onLeave) {
    channel.on(REALTIME_LISTEN_TYPES.PRESENCE, { event: "leave" }, ({ key, currentPresences, leftPresences }) => {
      onLeave(
        key,
        currentPresences as unknown as PresenceState[],
        leftPresences as unknown as PresenceState[]
      );
    });
  }

  channel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await channel.track(userState);
    }
  });

  return {
    track: (state: Partial<PresenceState>) =>
      channel.track({ ...userState, ...state }),
    unsubscribe: () => {
      channel.untrack();
      supabase.removeChannel(channel);
    },
  };
}
