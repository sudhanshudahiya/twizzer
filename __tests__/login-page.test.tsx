import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import LoginPage from "@/app/auth/login/page";

// Mock the Supabase client
const mockSignInWithOAuth = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithOAuth: mockSignInWithOAuth,
    },
  }),
}));

describe("LoginPage", () => {
  beforeEach(() => {
    mockSignInWithOAuth.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the login page with Twitter sign-in button", () => {
    render(<LoginPage />);

    expect(screen.getByText("Welcome to Twizzer")).toBeInTheDocument();
    expect(
      screen.getByText("Sign in with your Twitter account to get started")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in with twitter/i })
    ).toBeInTheDocument();
  });

  it("calls signInWithOAuth with twitter provider when button is clicked", async () => {
    mockSignInWithOAuth.mockResolvedValue({ error: null });

    render(<LoginPage />);
    const button = screen.getByRole("button", {
      name: /sign in with twitter/i,
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: "twitter",
        options: {
          redirectTo: expect.stringContaining("/auth/callback"),
        },
      });
    });
  });

  it("shows error message when OAuth fails", async () => {
    mockSignInWithOAuth.mockResolvedValue({
      error: { message: "OAuth provider error" },
    });

    render(<LoginPage />);
    const button = screen.getByRole("button", {
      name: /sign in with twitter/i,
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("OAuth provider error")).toBeInTheDocument();
    });
  });

  it("shows loading state when sign-in is in progress", async () => {
    // Make signInWithOAuth never resolve to keep loading state
    mockSignInWithOAuth.mockReturnValue(new Promise(() => {}));

    render(<LoginPage />);
    const button = screen.getByRole("button", {
      name: /sign in with twitter/i,
    });

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText("Connecting...")).toBeInTheDocument();
    });
  });
});
