import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { LogoutButton } from "@/components/logout-button";

describe("LogoutButton", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders a sign-out button", () => {
    render(<LogoutButton />);
    expect(
      screen.getByRole("button", { name: /sign out/i })
    ).toBeInTheDocument();
  });

  it("wraps button in a form that posts to /auth/logout", () => {
    const { container } = render(<LogoutButton />);
    const form = container.querySelector("form");
    expect(form).not.toBeNull();
    expect(form?.getAttribute("action")).toBe("/auth/logout");
    expect(form?.getAttribute("method")).toBe("POST");
  });
});
