import { vi } from "vitest";

type ChannelCallback = (payload: unknown) => void;
type SubscribeCallback = (status: string) => void;

interface MockChannelSubscription {
  event: string;
  config: Record<string, unknown>;
  callback: ChannelCallback;
}

/**
 * Mock Supabase Realtime Channel for testing.
 */
export function createMockChannel() {
  const subscriptions: MockChannelSubscription[] = [];
  let subscribeCallback: SubscribeCallback | null = null;
  let presenceState: Record<string, unknown[]> = {};

  const channel = {
    on: vi.fn((event: string, config: Record<string, unknown>, callback: ChannelCallback) => {
      subscriptions.push({ event, config, callback });
      return channel;
    }),
    subscribe: vi.fn((callback?: SubscribeCallback) => {
      if (callback) {
        subscribeCallback = callback;
        // Simulate immediate subscription
        setTimeout(() => callback("SUBSCRIBED"), 0);
      }
      return channel;
    }),
    unsubscribe: vi.fn(),
    send: vi.fn().mockResolvedValue("ok"),
    track: vi.fn().mockResolvedValue("ok"),
    untrack: vi.fn().mockResolvedValue("ok"),
    presenceState: vi.fn(() => presenceState),

    // Test helpers
    _subscriptions: subscriptions,
    _simulateEvent: (event: string, payload: unknown) => {
      subscriptions
        .filter((s) => s.event === event)
        .forEach((s) => s.callback(payload));
    },
    _simulatePostgresChange: (payload: unknown) => {
      subscriptions
        .filter((s) => s.event === "postgres_changes")
        .forEach((s) => s.callback(payload));
    },
    _simulateBroadcast: (payload: unknown) => {
      subscriptions
        .filter((s) => s.event === "broadcast")
        .forEach((s) => s.callback(payload));
    },
    _simulatePresenceSync: (state: Record<string, unknown[]>) => {
      presenceState = state;
      subscriptions
        .filter((s) => s.event === "presence" && (s.config as { event?: string }).event === "sync")
        .forEach((s) => s.callback({}));
    },
    _simulatePresenceJoin: (payload: unknown) => {
      subscriptions
        .filter((s) => s.event === "presence" && (s.config as { event?: string }).event === "join")
        .forEach((s) => s.callback(payload));
    },
    _simulatePresenceLeave: (payload: unknown) => {
      subscriptions
        .filter((s) => s.event === "presence" && (s.config as { event?: string }).event === "leave")
        .forEach((s) => s.callback(payload));
    },
  };

  return channel;
}

export type MockChannel = ReturnType<typeof createMockChannel>;

/**
 * Create a mock Supabase client with channel support.
 */
export function createMockSupabaseClient() {
  const channels: Map<string, MockChannel> = new Map();

  const client = {
    channel: vi.fn((name: string) => {
      const ch = createMockChannel();
      channels.set(name, ch);
      return ch;
    }),
    removeChannel: vi.fn((channel: MockChannel) => {
      channel.unsubscribe();
    }),
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },

    // Test helpers
    _channels: channels,
    _getChannel: (name: string) => channels.get(name),
  };

  return client;
}

export type MockSupabaseClient = ReturnType<typeof createMockSupabaseClient>;
