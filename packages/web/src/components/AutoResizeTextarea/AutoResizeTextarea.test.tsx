import { render, screen } from "@web/__tests__/__mocks__/mock.render";
import { AutoResizeTextarea } from "./AutoResizeTextarea";
import { afterEach, describe, expect, it } from "bun:test";
import "@testing-library/jest-dom";

afterEach(() => {
  Reflect.deleteProperty(HTMLTextAreaElement.prototype, "scrollHeight");
});

describe("AutoResizeTextarea", () => {
  it("grows to its wrapped content height when the value changes", () => {
    let scrollHeight = 42;
    Object.defineProperty(HTMLTextAreaElement.prototype, "scrollHeight", {
      configurable: true,
      get: () => scrollHeight,
    });

    const { rerender } = render(
      <AutoResizeTextarea
        aria-label="Title"
        onChange={() => {}}
        value="First line"
      />,
    );
    const textarea = screen.getByRole("textbox", { name: "Title" });

    expect(textarea).toHaveStyle({ height: "42px" });
    expect(textarea).toHaveClass(
      "overflow-hidden",
      "whitespace-pre-wrap",
      "break-words",
    );

    scrollHeight = 84;
    rerender(
      <AutoResizeTextarea
        aria-label="Title"
        onChange={() => {}}
        value={"First line\nSecond line"}
      />,
    );

    expect(textarea).toHaveStyle({ height: "84px" });
  });
});
