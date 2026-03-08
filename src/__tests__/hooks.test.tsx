import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { createMockSupabaseClient, type MockSupabaseClient } from "./mocks/supabase";

let mockClient: MockSupabaseClient;

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => mockClient,
}));

describe("useRealtimeTable", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    vi.resetModules();
  });

  it("initializes with provided initial data", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");
    const initialData = [
      {
        id: "1",
        title: "Quiz 1",
        description: null,
        status: "live" as const,
        created_by: "user-1",
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];

    const { result } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData,
      })
    );

    expect(result.current.data).toEqual(initialData);
    expect(result.current.isSubscribed).toBe(true);
  });

  it("adds new records on INSERT events", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");

    const { result } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData: [],
      })
    );

    const channel = Array.from(mockClient._channels.values())[0];

    act(() => {
      channel._simulatePostgresChange({
        eventType: "INSERT",
        new: {
          id: "2",
          title: "New Quiz",
          description: null,
          status: "live",
          created_by: "user-1",
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-01T00:00:00Z",
        },
        old: {},
      });
    });

    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0]).toMatchObject({ id: "2", title: "New Quiz" });
  });

  it("updates existing records on UPDATE events", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");
    const initialData = [
      {
        id: "1",
        title: "Old Title",
        description: null,
        status: "live" as const,
        created_by: "user-1",
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];

    const { result } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData,
      })
    );

    const channel = Array.from(mockClient._channels.values())[0];

    act(() => {
      channel._simulatePostgresChange({
        eventType: "UPDATE",
        new: {
          id: "1",
          title: "New Title",
          description: null,
          status: "live",
          created_by: "user-1",
          created_at: "2024-01-01T00:00:00Z",
          updated_at: "2024-01-02T00:00:00Z",
        },
        old: { id: "1" },
      });
    });

    expect(result.current.data).toHaveLength(1);
    expect(result.current.data[0]).toMatchObject({ id: "1", title: "New Title" });
  });

  it("removes records on DELETE events", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");
    const initialData = [
      {
        id: "1",
        title: "Quiz to delete",
        description: null,
        status: "live" as const,
        created_by: "user-1",
        created_at: "2024-01-01T00:00:00Z",
        updated_at: "2024-01-01T00:00:00Z",
      },
    ];

    const { result } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData,
      })
    );

    const channel = Array.from(mockClient._channels.values())[0];

    act(() => {
      channel._simulatePostgresChange({
        eventType: "DELETE",
        new: {},
        old: { id: "1" },
      });
    });

    expect(result.current.data).toHaveLength(0);
  });

  it("prevents duplicate inserts", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");
    const existing = {
      id: "1",
      title: "Existing Quiz",
      description: null,
      status: "live" as const,
      created_by: "user-1",
      created_at: "2024-01-01T00:00:00Z",
      updated_at: "2024-01-01T00:00:00Z",
    };

    const { result } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData: [existing],
      })
    );

    const channel = Array.from(mockClient._channels.values())[0];

    act(() => {
      channel._simulatePostgresChange({
        eventType: "INSERT",
        new: existing, // Same record again
        old: {},
      });
    });

    expect(result.current.data).toHaveLength(1);
  });

  it("cleans up subscription on unmount", async () => {
    const { useRealtimeTable } = await import("@/hooks/use-realtime-table");

    const { unmount } = renderHook(() =>
      useRealtimeTable({
        table: "quizzes",
        initialData: [],
      })
    );

    unmount();

    expect(mockClient.removeChannel).toHaveBeenCalled();
  });
});

describe("useRealtimePresence", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    vi.resetModules();
  });

  it("initializes with empty presence state", async () => {
    const { useRealtimePresence } = await import("@/hooks/use-realtime-presence");

    const { result } = renderHook(() =>
      useRealtimePresence({
        channelName: "quiz-123-presence",
        userState: {
          user_id: "user-1",
          display_name: "Player 1",
          online_at: new Date().toISOString(),
        },
      })
    );

    expect(result.current.onlineUsers).toEqual([]);
    expect(result.current.onlineCount).toBe(0);
  });

  it("updates presence state on sync", async () => {
    const { useRealtimePresence } = await import("@/hooks/use-realtime-presence");

    const { result } = renderHook(() =>
      useRealtimePresence({
        channelName: "quiz-123-presence",
        userState: {
          user_id: "user-1",
          display_name: "Player 1",
          online_at: new Date().toISOString(),
        },
      })
    );

    const channel = mockClient._channels.get("quiz-123-presence")!;

    act(() => {
      channel._simulatePresenceSync({
        "user-1": [{ user_id: "user-1", display_name: "Player 1" }],
        "user-2": [{ user_id: "user-2", display_name: "Player 2" }],
      });
    });

    expect(result.current.onlineCount).toBe(2);
    expect(result.current.onlineUsers).toHaveLength(2);
  });

  it("does not subscribe when disabled", async () => {
    const { useRealtimePresence } = await import("@/hooks/use-realtime-presence");

    renderHook(() =>
      useRealtimePresence({
        channelName: "quiz-123-presence",
        userState: {
          user_id: "user-1",
          display_name: "Player 1",
          online_at: new Date().toISOString(),
        },
        enabled: false,
      })
    );

    expect(mockClient.channel).not.toHaveBeenCalled();
  });
});

describe("useRealtimeBroadcast", () => {
  beforeEach(() => {
    mockClient = createMockSupabaseClient();
    vi.resetModules();
  });

  it("subscribes to broadcast channel", async () => {
    const { useRealtimeBroadcast } = await import("@/hooks/use-realtime-broadcast");

    renderHook(() =>
      useRealtimeBroadcast({
        channelName: "quiz-123-broadcast",
        event: "quiz-control",
        onMessage: vi.fn(),
      })
    );

    expect(mockClient.channel).toHaveBeenCalledWith("quiz-123-broadcast");
  });

  it("calls onMessage when broadcast is received", async () => {
    const { useRealtimeBroadcast } = await import("@/hooks/use-realtime-broadcast");

    const onMessage = vi.fn();
    renderHook(() =>
      useRealtimeBroadcast({
        channelName: "quiz-123-broadcast",
        event: "quiz-control",
        onMessage,
      })
    );

    const channel = mockClient._channels.get("quiz-123-broadcast")!;

    act(() => {
      channel._simulateBroadcast({
        payload: { type: "next_question", questionIndex: 1 },
      });
    });

    expect(onMessage).toHaveBeenCalledWith({
      type: "next_question",
      questionIndex: 1,
    });
  });

  it("provides a send function", async () => {
    const { useRealtimeBroadcast } = await import("@/hooks/use-realtime-broadcast");

    const { result } = renderHook(() =>
      useRealtimeBroadcast({
        channelName: "quiz-123-broadcast",
        event: "quiz-control",
        onMessage: vi.fn(),
      })
    );

    expect(result.current.send).toBeDefined();
    expect(result.current.isSubscribed).toBe(true);
  });

  it("does not subscribe when disabled", async () => {
    const { useRealtimeBroadcast } = await import("@/hooks/use-realtime-broadcast");

    const { result } = renderHook(() =>
      useRealtimeBroadcast({
        channelName: "quiz-123-broadcast",
        event: "quiz-control",
        onMessage: vi.fn(),
        enabled: false,
      })
    );

    expect(mockClient.channel).not.toHaveBeenCalled();
    expect(result.current.isSubscribed).toBe(false);
  });
});
