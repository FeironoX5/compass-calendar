import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DescriptionReferences } from "@web/components/DescriptionEditor/DescriptionReferences";
import { describe, expect, it, mock } from "bun:test";

describe("DescriptionReferences", () => {
  it("highlights Todoist and GitHub IDs as copy actions", async () => {
    const user = userEvent.setup();
    const writeText = mock(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <DescriptionReferences
        references={[
          {
            href: "https://app.todoist.com/app/task/6hGPQ5vWC2fPfcpX",
            id: "6hGPQ5vWC2fPfcpX",
            kind: "todoist-task",
          },
          {
            href: "https://github.com/KeepSoftwareSimple/compass-calendar/issues/217",
            id: "217",
            kind: "github-issue",
            owner: "KeepSoftwareSimple",
            repository: "compass-calendar",
          },
        ]}
      />,
    );

    expect(screen.getByText("6hGPQ5vWC2fPfcpX")).toBeTruthy();
    expect(
      screen.getByText("KeepSoftwareSimple/compass-calendar"),
    ).toBeTruthy();
    expect(screen.getByText("#217")).toBeTruthy();

    await user.click(
      screen.getByRole("button", {
        name: "Copy Todoist task ID 6hGPQ5vWC2fPfcpX",
      }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Copy GitHub issue number 217",
      }),
    );

    expect(writeText).toHaveBeenNthCalledWith(1, "6hGPQ5vWC2fPfcpX");
    expect(writeText).toHaveBeenNthCalledWith(2, "217");
  });
});
