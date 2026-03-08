import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the @supabase/ssr module
const mockCreateBrowserClient = vi.fn(() => ({
  auth: {
    getUser: vi.fn(),
    signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
  },
}));

const mockCreateServerClient = vi.fn(() => ({
  auth: {
    getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    exchangeCodeForSession: vi.fn(),
    signOut: vi.fn(),
  },
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: mockCreateBrowserClient,
  createServerClient: mockCreateServerClient,
}));

describe("Supabase Browser Client", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    mockCreateBrowserClient.mockClear();
    mockCreateServerClient.mockClear();
  });

  it("creates a browser client with correct env vars", async () => {
    const { createClient } = await import("@/lib/supabase/client");
    createClient();

    expect(mockCreateBrowserClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "test-anon-key"
    );
  });
});

describe("Supabase Middleware", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    mockCreateServerClient.mockClear();
  });

  it("creates a server client with correct env vars in middleware", async () => {
    // We need to mock next/server for the middleware module
    vi.mock("next/server", () => ({
      NextResponse: {
        next: vi.fn(() => ({
          cookies: {
            set: vi.fn(),
          },
        })),
        redirect: vi.fn(() => ({
          cookies: { set: vi.fn() },
        })),
      },
    }));

    const { updateSession } = await import("@/lib/supabase/middleware");

    const mockRequest = {
      cookies: {
        getAll: vi.fn(() => []),
        set: vi.fn(),
      },
      nextUrl: {
        pathname: "/",
        clone: vi.fn(() => ({ pathname: "/" })),
      },
      headers: new Headers(),
    } as unknown as import("next/server").NextRequest;

    await updateSession(mockRequest);

    expect(mockCreateServerClient).toHaveBeenCalledWith(
      "https://test.supabase.co",
      "test-anon-key",
      expect.objectContaining({
        cookies: expect.objectContaining({
          getAll: expect.any(Function),
          setAll: expect.any(Function),
        }),
      })
    );
  });
});
