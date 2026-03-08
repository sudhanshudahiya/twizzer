import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMockSupabaseClient, type MockSupabaseClient } from "./mocks/supabase";

// Mock the @supabase/ssr module to return our mock client
let mockClient: MockSupabaseClient;

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => mockClient,
}));

// Import after mock is set up
import { subscribeToTable, subscribeToBroadcast, subscribeToPresence } from "@/lib/supabase/realtime";

describe("subscribeToTable", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    // Reset the singleton in the client module
    vi.resetModules();
  });

  it("creates a channel and subscribes to postgres_changes", async () => {
    // Re-import to get fresh module with reset singleton
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onInsert = vi.fn();
    freshSubscribe({
      table: "quizzes",
      event: "*",
      onInsert,
    });

    expect(mockClient.channel).toHaveBeenCalled();
    const channelName = mockClient.channel.mock.calls[0][0];
    expect(channelName).toContain("quizzes");

    const channel = Array.from(mockClient._channels.values())[0];
    expect(channel.on).toHaveBeenCalledWith(
      "postgres_changes",
      expect.objectContaining({
        event: "*",
        schema: "public",
        table: "quizzes",
      }),
      expect.any(Function)
    );
    expect(channel.subscribe).toHaveBeenCalled();
  });

  it("calls onInsert callback for INSERT events", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onInsert = vi.fn();
    freshSubscribe({
      table: "quizzes",
      event: "*",
      onInsert,
    });

    const channel = Array.from(mockClient._channels.values())[0];
    channel._simulatePostgresChange({
      eventType: "INSERT",
      new: { id: "1", title: "Test Quiz", status: "live" },
      old: {},
    });

    expect(onInsert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1", title: "Test Quiz" })
    );
  });

  it("calls onUpdate callback for UPDATE events", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onUpdate = vi.fn();
    freshSubscribe({
      table: "quizzes",
      event: "*",
      onUpdate,
    });

    const channel = Array.from(mockClient._channels.values())[0];
    channel._simulatePostgresChange({
      eventType: "UPDATE",
      new: { id: "1", title: "Updated Quiz", status: "live" },
      old: { id: "1", title: "Old Quiz" },
    });

    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1", title: "Updated Quiz" }),
      expect.objectContaining({ id: "1", title: "Old Quiz" })
    );
  });

  it("calls onDelete callback for DELETE events", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onDelete = vi.fn();
    freshSubscribe({
      table: "quizzes",
      event: "*",
      onDelete,
    });

    const channel = Array.from(mockClient._channels.values())[0];
    channel._simulatePostgresChange({
      eventType: "DELETE",
      new: {},
      old: { id: "1" },
    });

    expect(onDelete).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1" })
    );
  });

  it("calls onChange callback for all events", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onChange = vi.fn();
    freshSubscribe({
      table: "quizzes",
      event: "*",
      onChange,
    });

    const channel = Array.from(mockClient._channels.values())[0];
    const payload = {
      eventType: "INSERT",
      new: { id: "1" },
      old: {},
    };
    channel._simulatePostgresChange(payload);

    expect(onChange).toHaveBeenCalledWith(payload);
  });

  it("returns an unsubscribe function that removes the channel", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    const unsubscribe = freshSubscribe({
      table: "quizzes",
      event: "*",
    });

    unsubscribe();
    expect(mockClient.removeChannel).toHaveBeenCalled();
  });

  it("passes filter to channel config when provided", async () => {
    const { subscribeToTable: freshSubscribe } = await import("@/lib/supabase/realtime");

    freshSubscribe({
      table: "quizzes",
      event: "*",
      filter: "status=eq.live",
    });

    const channel = Array.from(mockClient._channels.values())[0];
    expect(channel.on).toHaveBeenCalledWith(
      "postgres_changes",
      expect.objectContaining({
        filter: "status=eq.live",
      }),
      expect.any(Function)
    );
  });
});

describe("subscribeToBroadcast", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    vi.resetModules();
  });

  it("creates a channel and subscribes to broadcast events", async () => {
    const { subscribeToBroadcast: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onMessage = vi.fn();
    freshSubscribe({
      channelName: "quiz-123",
      event: "quiz-control",
      onMessage,
    });

    expect(mockClient.channel).toHaveBeenCalledWith("quiz-123");
    const channel = mockClient._channels.get("quiz-123")!;
    expect(channel.on).toHaveBeenCalledWith(
      "broadcast",
      { event: "quiz-control" },
      expect.any(Function)
    );
  });

  it("calls onMessage when a broadcast is received", async () => {
    const { subscribeToBroadcast: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onMessage = vi.fn();
    freshSubscribe({
      channelName: "quiz-123",
      event: "quiz-control",
      onMessage,
    });

    const channel = mockClient._channels.get("quiz-123")!;
    channel._simulateBroadcast({
      payload: { type: "next_question", questionIndex: 2 },
    });

    expect(onMessage).toHaveBeenCalledWith({
      type: "next_question",
      questionIndex: 2,
    });
  });

  it("returns send and unsubscribe functions", async () => {
    const { subscribeToBroadcast: freshSubscribe } = await import("@/lib/supabase/realtime");

    const result = freshSubscribe({
      channelName: "quiz-123",
      event: "quiz-control",
      onMessage: vi.fn(),
    });

    expect(result.send).toBeDefined();
    expect(result.unsubscribe).toBeDefined();

    await result.send({ type: "test" } as Record<string, unknown>);
    const channel = mockClient._channels.get("quiz-123")!;
    expect(channel.send).toHaveBeenCalledWith({
      type: "broadcast",
      event: "quiz-control",
      payload: { type: "test" },
    });
  });
});

describe("subscribeToPresence", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    vi.resetModules();
  });

  it("creates a channel and subscribes to presence events", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onSync = vi.fn();
    freshSubscribe({
      channelName: "quiz-123-presence",
      userState: {
        user_id: "user-1",
        display_name: "Player 1",
        online_at: new Date().toISOString(),
      },
      onSync,
    });

    expect(mockClient.channel).toHaveBeenCalledWith("quiz-123-presence");
    const channel = mockClient._channels.get("quiz-123-presence")!;
    expect(channel.on).toHaveBeenCalledWith(
      "presence",
      { event: "sync" },
      expect.any(Function)
    );
  });

  it("calls onSync when presence state syncs", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onSync = vi.fn();
    freshSubscribe({
      channelName: "quiz-123-presence",
      userState: {
        user_id: "user-1",
        display_name: "Player 1",
        online_at: new Date().toISOString(),
      },
      onSync,
    });

    const channel = mockClient._channels.get("quiz-123-presence")!;
    const state = {
      "user-1": [{ user_id: "user-1", display_name: "Player 1" }],
      "user-2": [{ user_id: "user-2", display_name: "Player 2" }],
    };
    channel._simulatePresenceSync(state);

    expect(onSync).toHaveBeenCalledWith(state);
  });

  it("returns track and unsubscribe functions", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const result = freshSubscribe({
      channelName: "quiz-123-presence",
      userState: {
        user_id: "user-1",
        display_name: "Player 1",
        online_at: new Date().toISOString(),
      },
    });

    expect(result.track).toBeDefined();
    expect(result.unsubscribe).toBeDefined();
  });

  it("tracks user state on subscription", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const userState = {
      user_id: "user-1",
      display_name: "Player 1",
      online_at: "2024-01-01T00:00:00Z",
    };

    freshSubscribe({
      channelName: "quiz-123-presence",
      userState,
    });

    const channel = mockClient._channels.get("quiz-123-presence")!;
    expect(channel.subscribe).toHaveBeenCalled();
  });

  it("calls onJoin when a user joins", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onJoin = vi.fn();
    freshSubscribe({
      channelName: "quiz-123-presence",
      userState: {
        user_id: "user-1",
        display_name: "Player 1",
        online_at: new Date().toISOString(),
      },
      onJoin,
    });

    const channel = mockClient._channels.get("quiz-123-presence")!;
    channel._simulatePresenceJoin({
      key: "user-2",
      currentPresences: [],
      newPresences: [{ user_id: "user-2", display_name: "Player 2" }],
    });

    expect(onJoin).toHaveBeenCalledWith(
      "user-2",
      [],
      [{ user_id: "user-2", display_name: "Player 2" }]
    );
  });

  it("calls onLeave when a user leaves", async () => {
    const { subscribeToPresence: freshSubscribe } = await import("@/lib/supabase/realtime");

    const onLeave = vi.fn();
    freshSubscribe({
      channelName: "quiz-123-presence",
      userState: {
        user_id: "user-1",
        display_name: "Player 1",
        online_at: new Date().toISOString(),
      },
      onLeave,
    });

    const channel = mockClient._channels.get("quiz-123-presence")!;
    channel._simulatePresenceLeave({
      key: "user-2",
      currentPresences: [],
      leftPresences: [{ user_id: "user-2", display_name: "Player 2" }],
    });

    expect(onLeave).toHaveBeenCalledWith(
      "user-2",
      [],
      [{ user_id: "user-2", display_name: "Player 2" }]
    );
  });
});
