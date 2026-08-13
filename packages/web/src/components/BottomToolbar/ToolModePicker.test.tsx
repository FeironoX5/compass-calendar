import userEvent from "@testing-library/user-event";
import { cleanup, render, screen } from "@web/__tests__/__mocks__/mock.render";
import { ToolModePicker } from "./ToolModePicker";
import { afterEach, describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

afterEach(() => {
  cleanup();
});

describe("ToolModePicker", () => {
  it("shows Edit, Multiselect, and Zone with Edit initially selected", () => {
    render(<ToolModePicker />);

    expect(
      screen.getByRole("group", { name: "Calendar tools" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Multiselect" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Zone" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("changes only the visible selected mode", async () => {
    const user = userEvent.setup();
    render(<ToolModePicker />);

    await user.click(screen.getByRole("button", { name: "Multiselect" }));

    expect(screen.getByRole("button", { name: "Edit" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Multiselect" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
