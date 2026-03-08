import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import AuthCodeErrorPage from "@/app/auth/auth-code-error/page";

describe("AuthCodeErrorPage", () => {
  it("renders error message and try-again link", () => {
    render(<AuthCodeErrorPage />);

    expect(screen.getByText("Authentication Error")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Something went wrong during the sign-in process. Please try again."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /try again/i })).toHaveAttribute(
      "href",
      "/auth/login"
    );
  });
});
